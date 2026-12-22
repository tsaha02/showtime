#!/usr/bin/env python3
"""Request a certificate with learner-explicit terms acceptance; no Nginx TLS activation."""
import importlib.util
import json
import os
import pathlib
import re
import socket
import subprocess
import sys
import urllib.request

spec = importlib.util.spec_from_file_location('phase5_http', pathlib.Path(__file__).with_name('prepare-http.py'))
http = importlib.util.module_from_spec(spec)
spec.loader.exec_module(http)


def certificate_command(host, help_text, accepted):
    if not accepted:
        raise RuntimeError('Explicit --accept-terms is required for the Let\'s Encrypt Subscriber Agreement.')
    host = http.normalize_hostname(host)
    args = ['certbot', 'certonly', '--webroot', '--webroot-path', '/var/www/showtime-acme',
            '--cert-name', 'showtime-phase5-api', '--domain', host, '--non-interactive',
            '--agree-tos', '--keep-until-expiring', '--preferred-challenges', 'http',
            '--server', 'https://acme-v02.api.letsencrypt.org/directory', '--max-log-backups', '3']
    # Ubuntu package versions may still require this flag for no-email accounts.
    if '--register-unsafely-without-email' in help_text:
        args.append('--register-unsafely-without-email')
    return args


def validate_san(text, host):
    names = set(re.findall(r'\bDNS:([^,\s]+)', text))
    if names != {http.normalize_hostname(host)}:
        raise RuntimeError('Certificate DNS names do not match the saved hostname.')


def main():
    if sys.argv[1:] != ['--accept-terms']:
        raise RuntimeError('Run with --accept-terms only after accepting the Let\'s Encrypt Subscriber Agreement.')
    os.umask(0o077)
    root = pathlib.Path('/opt/showtime-phase5')
    private = root / 'private'
    if os.geteuid() != 0 or not (private / 'https-host').is_file():
        raise RuntimeError('Run with sudo on the VM after HTTP preparation.')
    host = http.normalize_hostname((private / 'https-host').read_text())
    readiness = json.loads((root / 'http-verification.json').read_text())
    if not readiness.get('nginxConfigValid') or not readiness.get('localChallengeProbe'):
        raise RuntimeError('HTTP readiness check is not complete.')
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    request = urllib.request.Request(
        'http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip',
        headers={'Metadata-Flavor': 'Google'})
    try:
        with opener.open(request, timeout=10) as response:
            ip = response.read(128).decode().strip()
        ipv4 = {item[4][0] for item in socket.getaddrinfo(host, 80, socket.AF_INET, socket.SOCK_STREAM)}
        try:
            ipv6 = {item[4][0] for item in socket.getaddrinfo(host, 80, socket.AF_INET6, socket.SOCK_STREAM)}
        except socket.gaierror:
            ipv6 = set()
    except Exception:
        raise RuntimeError('Current VM IPv4/DNS check could not complete. No certificate requested.') from None
    http.validate_dns(ip, ipv4, ipv6)
    log_path = private / 'certificate-issue.log'
    with log_path.open('w') as log:
        log_path.chmod(0o600)
        def run(args, step, timeout=30):
            try:
                result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
            except (OSError, subprocess.TimeoutExpired):
                raise RuntimeError(step + ' could not complete; private diagnostics stay on VM.') from None
            log.write(result.stdout + '\n' + result.stderr + '\n'); log.flush()
            if result.returncode:
                raise RuntimeError(step + ' failed. Do not repeat certificate requests blindly; inspect privately.')
            return result.stdout
        help_text = run(['certbot', '--help', 'all'], 'Certbot capability check')
        print('Requesting/checking the hostname certificate with Let\'s Encrypt...', flush=True)
        run(certificate_command(host, help_text, True), 'Certificate request', timeout=300)
        cert = pathlib.Path('/etc/letsencrypt/live/showtime-phase5-api/fullchain.pem')
        key = cert.with_name('privkey.pem')
        if not cert.is_file() or not key.is_file():
            raise RuntimeError('Expected certificate files are missing.')
        san = run(['openssl', 'x509', '-in', str(cert), '-noout', '-ext', 'subjectAltName'], 'Certificate hostname check')
        validate_san(san, host)
        run(['openssl', 'x509', '-in', str(cert), '-noout', '-checkend', '86400'], 'Certificate expiry check')
        expiry = run(['openssl', 'x509', '-in', str(cert), '-noout', '-enddate'], 'Certificate expiry read').strip()
    (root / 'certificate-verification.json').write_text(json.dumps({
        'certificateIssued': True, 'hostnameMatched': True, 'validNext24Hours': True,
        'expiry': expiry, 'nginxTlsActivated': False, 'renewalTested': False,
    }, indent=2) + '\n')
    print('PASS: Certificate issued; hostname and expiry checked.')
    print('Nginx HTTPS activation and renewal testing are next; Vercel is unchanged.')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, ValueError) as error:
        print('FAIL: ' + (str(error) if isinstance(error, RuntimeError) else
              'Local certificate settings could not be read; preserve files and inspect privately.'), file=sys.stderr)
        raise SystemExit(1)
