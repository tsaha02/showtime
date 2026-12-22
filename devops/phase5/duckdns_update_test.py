import importlib.util
import contextlib
import json
import pathlib
import stat
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('phase5_dns', pathlib.Path(__file__).with_name('duckdns-update.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class DnsAutomationTests(unittest.TestCase):
    def test_token_format_errors_never_echo_input(self):
        for token in ['', 'short', 'https://private.invalid/token', 'x' * 20 + '\ninjected']:
            with self.subTest(token=token), self.assertRaises(RuntimeError) as error:
                module.normalize_token(token)
            if token:
                self.assertNotIn(token, str(error.exception))

    def test_private_token_is_not_rotated_on_repeated_install(self):
        token = 'synthetic-test-token-' + 'x' * 20
        with tempfile.TemporaryDirectory() as directory:
            file = pathlib.Path(directory) / 'token'
            module.save_token(file, token)
            self.assertEqual(stat.S_IMODE(file.stat().st_mode), 0o600)
            module.save_token(file, token)
            with self.assertRaises(RuntimeError):
                module.save_token(file, 'different-synthetic-token-' + 'y' * 20)
            self.assertEqual(file.read_text().strip(), token)

    def test_service_reads_token_from_file_not_command_line(self):
        service = module.unit_files()['showtime-duckdns.service']
        self.assertIn('duckdns-update.py update', service)
        self.assertNotIn('Environment=', service)
        self.assertNotIn('token=', service)
        self.assertIn('Before=nginx.service certbot.service', service)

    def test_request_exception_does_not_expose_token_url(self):
        token = 'synthetic-private-token-' + 'x' * 20
        class BrokenOpener:
            def open(self, *args, **kwargs):
                raise OSError('sensitive URL containing ' + token)
        with patch.object(module.urllib.request, 'build_opener', return_value=BrokenOpener()):
            with self.assertRaises(RuntimeError) as error:
                module.update('example-demo.duckdns.org', token)
        self.assertNotIn(token, str(error.exception))

    def test_success_records_no_hostname_ip_or_token(self):
        token = 'synthetic-private-token-' + 'x' * 20
        class Response:
            def __init__(self, body): self.body = body
            def read(self, size): return self.body
        class FakeOpener:
            def open(self, request, **kwargs):
                if isinstance(request, str):
                    self.assert_https = request.startswith('https://www.duckdns.org/update?')
                    return contextlib.nullcontext(Response(b'OK'))
                return contextlib.nullcontext(Response(b'8.8.8.8'))
        opener = FakeOpener()
        def resolve(host, port, family, *args):
            if family == module.socket.AF_INET6:
                raise module.socket.gaierror()
            return [(None, None, None, None, ('8.8.8.8', port))]
        with tempfile.TemporaryDirectory() as directory, \
             patch.object(module, 'ROOT', pathlib.Path(directory)), \
             patch.object(module.urllib.request, 'build_opener', return_value=opener), \
             patch.object(module.socket, 'getaddrinfo', side_effect=resolve):
            module.update('example-demo.duckdns.org', token)
            data = (pathlib.Path(directory) / 'dns-verification.json').read_text()
            self.assertTrue(json.loads(data)['dnsMatchesVm'])
            self.assertTrue(opener.assert_https)
            for private in [token, 'example-demo.duckdns.org', '8.8.8.8']:
                self.assertNotIn(private, data)


if __name__ == '__main__':
    unittest.main()
