#!/usr/bin/env python3
"""VM-only DNS + HTTP certificate-challenge preparation. No API proxy or certificate issuance."""
import ipaddress
import json
import os
import pathlib
import re
import socket
import subprocess
import sys
import time
import urllib.request


def normalize_hostname(value):
    host = value.strip().lower()
    if not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.duckdns\.org', host):
        raise RuntimeError('Paste only the full DuckDNS hostname, without https:// or a path.')
    return host


def validate_dns(ip, ipv4, ipv6):
    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        raise RuntimeError('VM external IPv4 could not be read.') from None
    if address.version != 4 or not address.is_global:
        raise RuntimeError('Expected a public VM IPv4 address.')
    if set(ipv4) != {str(address)}:
        raise RuntimeError('DNS IPv4 does not match this VM yet. Check DuckDNS Current IP and allow DNS to update.')
    if ipv6:
        raise RuntimeError('An IPv6 DNS record is present. Clear it in DuckDNS before this IPv4-only setup.')


def http_config(host):
    host = normalize_hostname(host)
    return f'''# ShowTime Phase 5 HTTP certificate challenge only.
server {{
    listen 80;
    server_name {host};
    server_tokens off;
    location ^~ /.well-known/acme-challenge/ {{
        root /var/www/showtime-acme;
        default_type text/plain;
        try_files $uri =404;
    }}
    location / {{ return 404; }}
}}
'''


def main():
    os.umask(0o077)
    root = pathlib.Path('/opt/showtime-phase5')
    private = root / 'private'
    if os.geteuid() != 0 or not private.is_dir():
        raise RuntimeError('Run with sudo on the prepared Phase 5 VM.')
    host = normalize_hostname(sys.stdin.readline())
    host_file = private / 'https-host'
    if host_file.exists() and host_file.read_text().strip() != host:
        raise RuntimeError('An existing HTTPS hostname differs. Preserve settings and review the change first.')
    site = pathlib.Path('/etc/nginx/sites-available/showtime-phase5')
    enabled = pathlib.Path('/etc/nginx/sites-enabled/showtime-phase5')
    if not site.parent.is_dir() or not enabled.parent.is_dir():
        raise RuntimeError('Expected Ubuntu Nginx installation was not found.')
    if site.is_symlink():
        raise RuntimeError('Existing ShowTime available-site file is a symlink; review before updating.')
    previous = site.read_bytes() if site.exists() else None
    if previous and re.search(rb'listen\s+[^;]*443\b', previous):
        raise RuntimeError('HTTPS is already configured. Do not replace it with the bootstrap HTTP site.')
    if enabled.is_symlink():
        if enabled.resolve() != site:
            raise RuntimeError('Existing ShowTime Nginx link points elsewhere; review without overwriting it.')
    elif enabled.exists():
        raise RuntimeError('Existing ShowTime Nginx entry is not a symlink; review without overwriting it.')

    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    print('Checking hostname against this VM external IPv4...', flush=True)
    request = urllib.request.Request(
        'http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip',
        headers={'Metadata-Flavor': 'Google'})
    try:
        with opener.open(request, timeout=10) as response:
            external_ip = response.read(128).decode().strip()
    except Exception:
        raise RuntimeError('Cannot read this VM external IPv4 from metadata.') from None
    try:
        ipv4 = {entry[4][0] for entry in socket.getaddrinfo(host, 80, socket.AF_INET, socket.SOCK_STREAM)}
    except socket.gaierror:
        ipv4 = set()
    try:
        ipv6 = {entry[4][0] for entry in socket.getaddrinfo(host, 80, socket.AF_INET6, socket.SOCK_STREAM)}
    except socket.gaierror:
        ipv6 = set()
    validate_dns(external_ip, ipv4, ipv6)

    challenge = pathlib.Path('/var/www/showtime-acme/.well-known/acme-challenge')
    challenge.mkdir(parents=True, exist_ok=True, mode=0o755)
    # umask is private by default; explicitly permit Nginx traversal/read only.
    for directory in [challenge.parent.parent, challenge.parent, challenge]:
        directory.chmod(0o755)
    probe = challenge / 'showtime-ready'
    probe.write_text('showtime-acme-ready\n')
    probe.chmod(0o644)
    site.write_text(http_config(host))
    site.chmod(0o644)
    created_link = not enabled.is_symlink()
    if created_link:
        enabled.symlink_to(site)
    log_path = private / 'https-setup.log'
    def run(args):
        result = subprocess.run(args, capture_output=True, text=True, timeout=30)
        with log_path.open('a') as log:
            log.write(result.stdout + '\n' + result.stderr + '\n')
        log_path.chmod(0o600)
        return result.returncode == 0
    def restore():
        if previous is None:
            site.unlink(missing_ok=True)
        else:
            site.write_bytes(previous)
        if created_link:
            enabled.unlink(missing_ok=True)
    if not run(['nginx', '-t']):
        restore()
        raise RuntimeError('Nginx config validation failed. Previous site restored; private log retained.')
    active = subprocess.run(['systemctl', 'is-active', '--quiet', 'nginx'], capture_output=True).returncode == 0
    if not run(['systemctl', 'reload' if active else 'start', 'nginx']):
        restore()
        raise RuntimeError('Nginx activation failed. Previous site restored; private log retained.')
    probe_ok = False
    for _ in range(5):
        request = urllib.request.Request('http://127.0.0.1/.well-known/acme-challenge/showtime-ready', headers={'Host': host})
        try:
            with opener.open(request, timeout=3) as response:
                probe_ok = response.read(128).decode().strip() == 'showtime-acme-ready'
        except Exception:
            probe_ok = False
        if probe_ok:
            break
        time.sleep(0.5)
    if not probe_ok:
        raise RuntimeError('Local Nginx challenge probe failed; do not request a certificate yet.')
    host_file.write_text(host + '\n')
    host_file.chmod(0o600)
    (root / 'http-verification.json').write_text(json.dumps({
        'dnsMatchesVm': True, 'ipv6Absent': True, 'nginxConfigValid': True,
        'localChallengeProbe': True, 'externalProbePending': True,
        'certificateIssued': False, 'publicApiEnabled': False,
    }, indent=2) + '\n')
    print('PASS: DNS matches VM; local HTTP challenge path works.')
    print('Next: check this path from your Mac before requesting HTTPS certificate.')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError) as error:
        message = str(error) if isinstance(error, RuntimeError) else 'Local HTTP preparation failed; preserve settings and inspect privately.'
        print('FAIL: ' + message, file=sys.stderr)
        raise SystemExit(1)
