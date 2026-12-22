#!/usr/bin/env python3
"""Enable the dedicated Nginx TLS proxy after certificate issuance; no Vercel changes."""
import fcntl
import importlib.util
import json
import os
import pathlib
import subprocess
import sys
import time

spec = importlib.util.spec_from_file_location('phase5_certificate', pathlib.Path(__file__).with_name('issue-certificate.py'))
certificate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(certificate)


def tls_config(host):
    host = certificate.http.normalize_hostname(host)
    return f'''# ShowTime Phase 5 TLS API proxy.
map $http_upgrade $showtime_phase5_connection {{
    default upgrade;
    '' close;
}}
server {{
    listen 80;
    server_name {host};
    server_tokens off;
    location ^~ /.well-known/acme-challenge/ {{
        root /var/www/showtime-acme;
        default_type text/plain;
        try_files $uri =404;
    }}
    location / {{ return 308 https://{host}$request_uri; }}
}}
server {{
    listen 443 ssl;
    server_name {host};
    server_tokens off;
    if ($host != {host}) {{ return 421; }}
    ssl_certificate /etc/letsencrypt/live/showtime-phase5-api/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/showtime-phase5-api/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:ShowTimePhase5TLS:1m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;
    location / {{
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $showtime_phase5_connection;
        proxy_read_timeout 75s;
        proxy_send_timeout 75s;
        proxy_connect_timeout 5s;
        proxy_cache off;
        proxy_redirect off;
    }}
}}
'''


def curl_args(host, route, tls=True):
    host = certificate.http.normalize_hostname(host)
    if not route.startswith('/') or '\r' in route or '\n' in route:
        raise RuntimeError('Invalid probe path.')
    scheme, port = ('https', 443) if tls else ('http', 80)
    return ['curl', '--silent', '--show-error', '--noproxy', '*', '--max-time', '20',
            '--resolve', f'{host}:{port}:127.0.0.1', f'{scheme}://{host}{route}']


def main():
    os.umask(0o077)
    root = pathlib.Path('/opt/showtime-phase5')
    private = root / 'private'
    if os.geteuid() != 0 or not (private / 'https-host').is_file():
        raise RuntimeError('Run with sudo on the prepared Phase 5 VM.')
    lock = (root / '.prepare.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX)
    host = certificate.http.normalize_hostname((private / 'https-host').read_text())
    issued = json.loads((root / 'certificate-verification.json').read_text())
    if not issued.get('certificateIssued') or not issued.get('hostnameMatched'):
        raise RuntimeError('Verified certificate issuance is required first.')
    site = pathlib.Path('/etc/nginx/sites-available/showtime-phase5')
    enabled = pathlib.Path('/etc/nginx/sites-enabled/showtime-phase5')
    if site.is_symlink() or not site.is_file() or not enabled.is_symlink() or enabled.resolve() != site:
        raise RuntimeError('Expected dedicated Nginx bootstrap site not found; preserve other sites.')
    original = site.read_bytes()
    receipt = {'nginxTlsActivated': False, 'certificateVerified': False, 'localHttpsReads': False,
               'httpRedirectChecked': False, 'socketPollingHandshake': False,
               'externalHttpsPending': True, 'websocketAndLiveDeliveryPending': True,
               'renewalTested': False, 'vercelChanged': False, 'passed': False}
    changed = False
    log_path = private / 'tls-activation.log'
    with log_path.open('w') as log:
        log_path.chmod(0o600)
        def run(args, step, timeout=30):
            try:
                result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
            except (OSError, subprocess.TimeoutExpired):
                raise RuntimeError(step + ' could not complete; private diagnostics stay on VM.') from None
            log.write(result.stdout + '\n' + result.stderr + '\n'); log.flush()
            if result.returncode:
                raise RuntimeError(step + ' failed; inspect private diagnostics, preserving data/certificates.')
            return result.stdout
        try:
            cert = '/etc/letsencrypt/live/showtime-phase5-api/fullchain.pem'
            certificate.validate_san(run(['openssl', 'x509', '-in', cert, '-noout', '-ext', 'subjectAltName'], 'Certificate SAN check'), host)
            run(['openssl', 'x509', '-in', cert, '-noout', '-checkend', '86400'], 'Certificate expiry check')
            receipt['certificateVerified'] = True
            direct = json.loads(run(['curl', '--fail', '--silent', '--show-error', '--noproxy', '*',
                '--max-time', '10', 'http://127.0.0.1:4000/health'], 'Loopback API prerequisite'))
            if direct.get('ok') is not True:
                raise RuntimeError('Loopback API is not ready; Nginx config unchanged.')
            site.write_text(tls_config(host)); site.chmod(0o644); changed = True
            run(['nginx', '-t'], 'Nginx certificate/key/config validation')
            run(['systemctl', 'reload', 'nginx'], 'Nginx TLS reload')
            print('Checking certificate-trusted HTTPS routing locally...', flush=True)
            healthy = False
            for _ in range(5):
                try:
                    healthy = json.loads(run(curl_args(host, '/health') + ['--fail'], 'Trusted TLS health probe')).get('ok') is True
                    if healthy:
                        break
                except (RuntimeError, ValueError):
                    pass
                time.sleep(0.5)
            if not healthy:
                raise RuntimeError('Trusted HTTPS health probe failed after reload.')
            movies = json.loads(run(curl_args(host, '/api/movies?bookable=true') + ['--fail'], 'HTTPS database read')).get('movies', [])
            if not isinstance(movies, list) or len(movies) < 3:
                raise RuntimeError('HTTPS bookable catalog did not match the fixture.')
            headers = run(curl_args(host, '/health', tls=False) + ['--dump-header', '-', '--output', '/dev/null'], 'HTTP redirect probe')
            lines = headers.replace('\r', '').splitlines()
            if not lines or ' 308 ' not in lines[0] or f'location: https://{host}/health' not in [line.lower() for line in lines]:
                raise RuntimeError('HTTP to HTTPS redirect check failed.')
            handshake = run(curl_args(host, '/socket.io/?EIO=4&transport=polling') + ['--fail'], 'Socket.IO polling handshake')
            if not handshake.startswith('0') or not json.loads(handshake[1:]).get('sid'):
                raise RuntimeError('Socket.IO polling handshake invalid.')
            hook = pathlib.Path('/etc/letsencrypt/renewal-hooks/deploy/showtime-nginx-reload')
            hook.parent.mkdir(parents=True, exist_ok=True)
            hook.write_text('#!/bin/sh\nset -eu\n/usr/sbin/nginx -t\n/bin/systemctl reload nginx\n')
            hook.chmod(0o700)
            receipt.update({'nginxTlsActivated': True, 'localHttpsReads': True,
                'httpRedirectChecked': True, 'socketPollingHandshake': True,
                'renewalReloadHookPrepared': True, 'passed': True})
            print('PASS: Nginx HTTPS active; trusted certificate, API reads and HTTP redirect checked.')
            print('PASS: Socket.IO polling handshake works; WebSocket/live delivery tests remain.')
            print('Next: external Mac HTTPS check, then renewal/DNS/Vercel integration checks.')
        except (RuntimeError, ValueError, OSError) as error:
            receipt['error'] = str(error) if isinstance(error, RuntimeError) else 'Local TLS response/config could not be read.'
            if changed:
                site.write_bytes(original)
                rollback = subprocess.run(['nginx', '-t'], capture_output=True).returncode == 0
                if rollback:
                    rollback = subprocess.run(['systemctl', 'reload', 'nginx'], capture_output=True).returncode == 0
                receipt['previousSiteRestored'] = rollback
            print('FAIL: ' + receipt['error'], file=sys.stderr)
            print('Preserve certificates/data; review private TLS log. Vercel is unchanged.', file=sys.stderr)
        finally:
            (root / 'tls-verification.json').write_text(json.dumps(receipt, indent=2) + '\n')
    return 0 if receipt['passed'] else 1


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, ValueError) as error:
        print('FAIL: ' + (str(error) if isinstance(error, RuntimeError) else
            'Local TLS prerequisites could not be read; preserve settings.'), file=sys.stderr)
        raise SystemExit(1)
