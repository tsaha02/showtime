import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location('phase5_http', pathlib.Path(__file__).with_name('prepare-http.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class HttpPreparationTests(unittest.TestCase):
    def test_normalizes_single_duckdns_hostname(self):
        self.assertEqual(module.normalize_hostname(' Example-Demo.duckdns.org\n'), 'example-demo.duckdns.org')

    def test_rejects_urls_other_domains_and_config_injection(self):
        for host in ['https://example-demo.duckdns.org', 'example-demo.duckdns.org/path',
                     'other.example', 'nested.example-demo.duckdns.org', '-bad.duckdns.org',
                     'bad-.duckdns.org', 'x' * 64 + '.duckdns.org',
                     'example-demo.duckdns.org; proxy_pass http://example.invalid;',
                     'example-demo.duckdns.org\nserver_name injected;']:
            with self.subTest(host=host), self.assertRaises(RuntimeError):
                module.normalize_hostname(host)

    def test_matching_public_ipv4_with_no_ipv6_passes(self):
        module.validate_dns('8.8.8.8', {'8.8.8.8'}, set())

    def test_wrong_or_ambiguous_dns_and_stale_ipv6_fail(self):
        for ipv4, ipv6 in [(set(), set()), ({'1.1.1.1'}, set()),
                           ({'8.8.8.8', '1.1.1.1'}, set()),
                           ({'8.8.8.8'}, {'2001:4860:4860::8888'})]:
            with self.subTest(ipv4=ipv4), self.assertRaises(RuntimeError):
                module.validate_dns('8.8.8.8', ipv4, ipv6)

    def test_nonpublic_or_invalid_metadata_addresses_fail(self):
        for ip in ['127.0.0.1', '10.0.0.1', '::1', 'invalid']:
            with self.subTest(ip=ip), self.assertRaises(RuntimeError):
                module.validate_dns(ip, {ip}, set())

    def test_bootstrap_exposes_challenge_only_not_backend(self):
        config = module.http_config('example-demo.duckdns.org')
        self.assertIn('location ^~ /.well-known/acme-challenge/', config)
        self.assertIn('location / { return 404; }', config)
        self.assertNotIn('proxy_pass', config)
        self.assertNotIn('listen 443', config)


if __name__ == '__main__':
    unittest.main()
