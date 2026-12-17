"""Fetch a complete official public-holiday year. No credentials in outputs/files.
Run only with an approved portal service key in KASI_SERVICE_KEY environment.
Current year must succeed. Keep prior valid years if next year is not yet published.

The portal sits on a Korean network that intermittently drops TCP connections from
GitHub's runners for several minutes at a time (DNS resolves, then connect times out).
So the current year is retried for up to REFRESH_WINDOW_SECONDS before giving up, and
every failure prints a redacted reason so an expired key and a network stall read
differently in the workflow log.
"""
import datetime as dt
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ENDPOINT = 'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo'
HOST = 'apis.data.go.kr'
TIMEOUT_SECONDS = 12
REFRESH_WINDOW_SECONDS = 360
RETRY_WAITS = (10, 20, 30, 45, 60)
MAX_ATTEMPTS = 14


def redact(text, key):
    """Remove anything that could carry the service key before printing."""
    text = str(text)
    if key:
        for variant in {key, urllib.parse.quote(key, safe=''), urllib.parse.quote_plus(key)}:
            if variant:
                text = text.replace(variant, '***')
    return text[:300]


def describe(exc, key):
    if isinstance(exc, urllib.error.HTTPError):
        return 'HTTPError status=%s' % exc.code
    if isinstance(exc, (TimeoutError, socket.timeout)):
        return 'Timeout'
    return '%s: %s' % (type(exc).__name__, redact(exc, key))


def auth_reason(body, key):
    """Pull the portal's reason code out of an error response (contains no key)."""
    try:
        root = ET.fromstring(body)
    except Exception:
        return ''
    parts = []
    for tag in ('errMsg', 'returnAuthMsg', 'returnReasonCode'):
        value = root.findtext('.//' + tag)
        if value:
            parts.append('%s=%s' % (tag, value.strip()))
    return redact(' '.join(parts), key)


def diagnose_network():
    """Say whether DNS and TCP to the portal work from this machine."""
    try:
        infos = socket.getaddrinfo(HOST, 443, proto=socket.IPPROTO_TCP)
        addresses = sorted({info[4][0] for info in infos})
        print('diag dns ok addresses=%s' % ','.join(addresses), file=sys.stderr)
    except Exception as exc:
        print('diag dns failed %s' % type(exc).__name__, file=sys.stderr)
        return
    for family, label in ((socket.AF_INET, 'ipv4'), (socket.AF_INET6, 'ipv6')):
        try:
            infos = socket.getaddrinfo(HOST, 443, family, socket.SOCK_STREAM)
            if not infos:
                continue
            with socket.socket(family, socket.SOCK_STREAM) as sock:
                sock.settimeout(8)
                started = time.monotonic()
                sock.connect(infos[0][4][:2])
                ms = int((time.monotonic() - started) * 1000)
            print('diag tcp %s connect ok ms=%d' % (label, ms), file=sys.stderr)
        except Exception as exc:
            print('diag tcp %s connect failed %s' % (label, describe(exc, '')), file=sys.stderr)


def parse_year(xml, year):
    root = ET.fromstring(xml)
    if root.findtext('./header/resultCode') != '00':
        raise ValueError('Official holiday request did not succeed')
    total = int(root.findtext('./body/totalCount', '-1'))
    items = root.findall('./body/items/item')
    if len(items) != total or not 1 <= total <= 100:
        raise ValueError('Incomplete holiday year, keep previous file')
    bydate = {}
    for item in items:
        if item.findtext('isHoliday') != 'Y':
            continue
        raw = item.findtext('locdate', '')
        date = dt.datetime.strptime(raw, '%Y%m%d').date()
        if date.year != year or len(raw) != 8:
            raise ValueError('Holiday date outside requested year')
        name = item.findtext('dateName', '').strip()
        if not name or len(name) > 100:
            raise ValueError('Invalid holiday name')
        bydate.setdefault(date.isoformat(), set()).add(name)
    if not bydate:
        raise ValueError('No public holidays in successful year')
    return [{'date': date, 'name': ' · '.join(sorted(names))} for date, names in sorted(bydate.items())]


def fetch_year(key, year, deadline):
    query = urllib.parse.urlencode({'serviceKey': urllib.parse.unquote(key), 'solYear': year, 'numOfRows': 100, 'pageNo': 1})
    request = urllib.request.Request(ENDPOINT + '?' + query, headers={'User-Agent': 'boy7902-holiday-refresh/1.0'})
    last = None
    attempt = 0
    while True:
        attempt += 1
        started = time.monotonic()
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
                body = response.read(1000000)
            ms = int((time.monotonic() - started) * 1000)
            rows = parse_year(body, year)
            print('holiday fetch year=%d attempt=%d status=ok ms=%d rows=%d' % (year, attempt, ms, len(rows)))
            return rows
        except ValueError as exc:
            # A valid response that does not validate: retrying the same request will not help.
            print('holiday fetch year=%d attempt=%d status=invalid ms=%d reason=%s' %
                  (year, attempt, int((time.monotonic() - started) * 1000), redact(exc, key)), file=sys.stderr)
            raise
        except Exception as exc:
            ms = int((time.monotonic() - started) * 1000)
            detail = describe(exc, key)
            if isinstance(exc, urllib.error.HTTPError):
                try:
                    reason = auth_reason(exc.read(10000), key)
                except Exception:
                    reason = ''
                if reason:
                    detail += ' ' + reason
            print('holiday fetch year=%d attempt=%d status=failed ms=%d %s' % (year, attempt, ms, detail), file=sys.stderr)
            last = exc
            # An authorization or quota answer will not change on a retry; only
            # network trouble and server-side 5xx/429 are worth another attempt.
            if isinstance(exc, urllib.error.HTTPError) and exc.code < 500 and exc.code != 429:
                raise ValueError('Holiday fetch rejected for year %d (%s)' % (year, detail)) from None
            if attempt >= MAX_ATTEMPTS:
                break
            wait = RETRY_WAITS[min(attempt, len(RETRY_WAITS)) - 1]
            if time.monotonic() + wait + TIMEOUT_SECONDS > deadline:
                break
            time.sleep(wait)
    raise ValueError('Holiday fetch did not succeed for year %d after %d attempts (%s)' % (year, attempt, describe(last, key)))


def main():
    key = os.environ.get('KASI_SERVICE_KEY', '')
    if not key:
        raise ValueError('KASI_SERVICE_KEY is required; previous data retained')
    started = time.monotonic()
    deadline = started + REFRESH_WINDOW_SECONDS
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    years = [now.year, now.year + 1]
    target = Path(sys.argv[1] if len(sys.argv) > 1 else 'data/kr-holidays.json')
    data = {}
    try:
        old = json.loads(target.read_text(encoding='utf-8'))
        for y, rows in old.get('years', {}).items():
            if y.isdigit() and now.year - 1 <= int(y) <= now.year + 1 and isinstance(rows, list) and rows:
                data[y] = rows
    except Exception:
        pass
    for year in years:
        try:
            data[str(year)] = fetch_year(key, year, deadline)
        except Exception as exc:
            if year == now.year:
                diagnose_network()
                raise ValueError('Current-year holiday refresh failed (%s); previous data retained' % redact(exc, key)) from None
            print('Next-year update unavailable; retaining any previous validated next-year list', file=sys.stderr)
    result = {'version': 1, 'country': 'KR', 'source': 'https://www.data.go.kr/data/15012690/openapi.do', 'checkedAt': now.isoformat(), 'years': data}
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=target.parent, delete=False) as out:
        json.dump(result, out, ensure_ascii=False, indent=2)
        out.write('\n')
        temp = out.name
    os.replace(temp, target)
    print('Official holiday data validated and saved for %s in %ds' % (', '.join(sorted(data)), int(time.monotonic() - started)))


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        # Specific reason first (redacted), then the stable message the workflow log
        # already showed, so an expired key and a network stall read differently.
        print('reason: %s' % redact(exc, os.environ.get('KASI_SERVICE_KEY', '')), file=sys.stderr)
        print('Holiday refresh failed. Previous data unchanged. Check service authorization and upstream availability.', file=sys.stderr)
        sys.exit(1)
