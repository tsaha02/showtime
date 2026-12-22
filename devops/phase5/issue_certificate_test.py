import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location('phase5_cert', pathlib.Path(__file__).with_name('issue-certificate.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CertificatePreparationTests(unittest.TestCase):
    def test_explicit_terms_acceptance_required(self):
        with self.assertRaises(RuntimeError):
            module.certificate_command('example-demo.duckdns.org', '', False)

    def test_webroot_request_preserves_nginx_and_pins_ca(self):
        args = module.certificate_command('example-demo.duckdns.org', '', True)
        self.assertEqual(args[1], 'certonly')
        self.assertIn('--webroot', args)
        self.assertIn('--keep-until-expiring', args)
        self.assertIn('--agree-tos', args)
        self.assertIn('https://acme-v02.api.letsencrypt.org/directory', args)
        self.assertNotIn('--nginx', args)

    def test_no_email_compatibility_flag_only_when_supported(self):
        flag = '--register-unsafely-without-email'
        self.assertIn(flag, module.certificate_command('example-demo.duckdns.org', flag, True))
        self.assertNotIn(flag, module.certificate_command('example-demo.duckdns.org', '', True))

    def test_wrong_or_additional_certificate_names_fail(self):
        module.validate_san('X509v3 Subject Alternative Name:\n DNS:example-demo.duckdns.org', 'example-demo.duckdns.org')
        for value in ['DNS:other.duckdns.org', 'DNS:*.duckdns.org',
                      'DNS:example-demo.duckdns.org, DNS:other.duckdns.org']:
            with self.subTest(value=value), self.assertRaises(RuntimeError):
                module.validate_san(value, 'example-demo.duckdns.org')


if __name__ == '__main__':
    unittest.main()
