import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location('phase5_tls', pathlib.Path(__file__).with_name('activate-https.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class TlsConfigurationTests(unittest.TestCase):
    def test_uses_issued_cert_and_modern_tls(self):
        config = module.tls_config('example-demo.duckdns.org')
        self.assertIn('listen 443 ssl;', config)
        self.assertIn('ssl_protocols TLSv1.2 TLSv1.3;', config)
        self.assertIn('/etc/letsencrypt/live/showtime-phase5-api/fullchain.pem', config)
        self.assertIn('ssl_session_tickets off;', config)

    def test_preserves_api_path_and_upgrade_headers(self):
        config = module.tls_config('example-demo.duckdns.org')
        self.assertIn('proxy_pass http://127.0.0.1:4000;', config)
        self.assertNotIn('proxy_pass http://127.0.0.1:4000/;', config)
        self.assertIn('proxy_set_header Upgrade $http_upgrade;', config)
        self.assertIn('proxy_set_header Connection $showtime_phase5_connection;', config)
        self.assertIn('proxy_set_header X-Forwarded-Proto $scheme;', config)

    def test_retains_challenge_and_canonical_redirect(self):
        config = module.tls_config('example-demo.duckdns.org')
        self.assertIn('location ^~ /.well-known/acme-challenge/', config)
        self.assertIn('return 308 https://example-demo.duckdns.org$request_uri;', config)

    def test_local_probe_preserves_real_hostname_verification(self):
        args = module.curl_args('example-demo.duckdns.org', '/health')
        self.assertIn('example-demo.duckdns.org:443:127.0.0.1', args)
        self.assertIn('https://example-demo.duckdns.org/health', args)
        self.assertNotIn('--insecure', args)
        self.assertNotIn('-k', args)

    def test_invalid_hostname_or_probe_injection_rejected(self):
        with self.assertRaises(RuntimeError):
            module.tls_config('example-demo.duckdns.org; injected')
        with self.assertRaises(RuntimeError):
            module.curl_args('example-demo.duckdns.org', '/health\r\nInjected: value')


if __name__ == '__main__':
    unittest.main()
