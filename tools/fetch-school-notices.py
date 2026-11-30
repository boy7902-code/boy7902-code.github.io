"""Read only public notice titles/dates/links; keep last good file on failure."""
import datetime as dt
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

SOURCE = 'https://www.goeyi.kr/eojeong-e/na/ntt/selectNttList.do?bbsId=14080&mi=22366'
DETAIL = 'https://www.goeyi.kr/eojeong-e/na/ntt/selectNttInfo.do?mi=22366&bbsId=14080&nttSn='

class Notices(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.title = False
        self.skip = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'tr':
            self.row = {'text': [], 'title': [], 'id': ''}
        if self.row is not None and tag == 'a' and 'nttInfoBtn' in a.get('class', ''):
            self.row['id'] = a.get('data-id', '')
            self.title = True
        if self.title and tag == 'span' and 'sr-only' in a.get('class', ''):
            self.skip += 1
    def handle_endtag(self, tag):
        if tag == 'span' and self.skip:
            self.skip -= 1
        if tag == 'a':
            self.title = False
        if tag == 'tr' and self.row is not None:
            r = self.row
            date = re.search(r'\b(20\d{2})\.(\d{2})\.(\d{2})\b', ' '.join(r['text']))
            title = ' '.join(' '.join(r['title']).split())
            if r['id'].isdigit() and date and title:
                ymd = '-'.join(date.groups())
                dt.date.fromisoformat(ymd)
                self.rows.append({'title': title[:250], 'date': ymd, 'url': DETAIL + r['id']})
            self.row = None
    def handle_data(self, data):
        if self.row is not None:
            self.row['text'].append(data)
            if self.title and not self.skip:
                self.row['title'].append(data)

def refresh(path):
    req = urllib.request.Request(SOURCE, headers={'User-Agent': 'SchoolNoticeReader/1.0'})
    with urllib.request.urlopen(req, timeout=30) as res:
        text = res.read(2_000_000).decode('utf-8')
    parser = Notices()
    parser.feed(text)
    items = list({r['url']: r for r in parser.rows}.values())
    items.sort(key=lambda r: (r['date'], int(r['url'].split('=')[-1])), reverse=True)
    if not items:
        raise ValueError('No valid notices parsed; previous data kept')
    payload = {'source': SOURCE, 'checkedAt': dt.datetime.now(dt.timezone.utc).isoformat(), 'items': items[:8]}
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix('.tmp')
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(target)
    print(f'Validated {len(payload["items"])} public notices')

if __name__ == '__main__':
    try:
        refresh(sys.argv[1])
    except Exception as exc:
        print(f'::warning::School notice refresh failed ({type(exc).__name__}); keeping previous data')
        if not Path(sys.argv[1]).exists():
            raise SystemExit(1)
