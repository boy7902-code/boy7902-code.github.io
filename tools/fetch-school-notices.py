"""Read only public notice titles/dates/links; keep last good file on failure."""
import datetime as dt
import json
import os
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

SOURCE = os.environ.get('SCHOOL_NOTICE_LIST_URL', '').strip()
DETAIL = os.environ.get('SCHOOL_NOTICE_DETAIL_PREFIX', '').strip()
TARGET_GRADE = os.environ.get('SCHOOL_TARGET_GRADE', '1').strip() or '1'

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

class BodyText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.depth = 0
        self.parts = []
        self.images = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'div':
            if self.depth:
                self.depth += 1
            elif 'bbsV_cont' in a.get('class', '').split():
                self.depth = 1
        if self.depth:
            if tag in ('p', 'br', 'tr', 'li'):
                self.parts.append('\n')
            if tag in ('td', 'th'):
                self.parts.append(' | ')
            if tag == 'img':
                self.images += 1
                if a.get('alt'):
                    self.parts.append(a['alt'])
    def handle_endtag(self, tag):
        if tag == 'div' and self.depth:
            self.depth -= 1
        if self.depth and tag in ('p', 'tr', 'li'):
            self.parts.append('\n')
    def handle_data(self, text):
        if self.depth:
            self.parts.append(text)
    def text(self):
        lines = [re.sub(r'[^\S\n]+', ' ', x).strip() for x in ''.join(self.parts).splitlines()]
        return '\n'.join(x for x in lines if x)[:12000]

def relevance(title, body):
    text = title + '\n' + body
    grade_re = rf'{re.escape(TARGET_GRADE)}\s*학년'
    if re.search(r'중등|고등|중학교|고등학교|교원|교직원', title) and not re.search(rf'초등|{grade_re}|전교생|전학년', title):
        return 'other', '다른 학교급·교직원 대상'
    grades = re.findall(r'([1-6])\s*학년', text)
    if grades and TARGET_GRADE not in grades and not re.search(r'전교생|전학년|전체\s*학년|모든\s*학년', text):
        return 'other', '다른 학년 대상'
    if re.search(r'전교생|전학년|전체\s*학년|모든\s*학년', text):
        return 'related', '전교생 대상'
    if re.search(grade_re, text):
        return 'related', f'{TARGET_GRADE}학년 언급'
    if re.search(r'거주|이용하는|희망자|해당.*학생', body) and not re.search(rf'전교생|전학년|{grade_re}', body):
        return 'unknown', '특정 대상만 해당, 확인 필요'
    if re.search(r'급식|식단|안전|예방|학부모|방과후|돌봄', title):
        return 'related', '가정·학교생활 안내'
    return 'unknown', '대상 확인 필요'

def summarize(body):
    """Extract up to three source lines, without guessing dates or audience."""
    choices = []
    for index, raw in enumerate(body.splitlines()):
        line = re.sub(r'^\s*(?:[□○●•]|\d+[.)])\s*', '', raw).strip()
        if not line or len(line) > 240:
            continue
        if re.search(r'준비물|신청.*(?:기한|마감|기간)|(?:접수|제출).*(?:기한|마감|기간)|마감\s*[:：]', line):
            priority = 0
        elif re.search(r'^(?:일시|일정|행사\s*기간|설문\s*기간|운영\s*기간|기간)\s*[:：]', line):
            priority = 1
        elif re.search(r'^(?:대상|설문\s*대상|참여\s*대상)\s*[:：]', line):
            priority = 2
        elif re.search(r'^(?:장소|신청\s*방법)\s*[:：]', line):
            priority = 3
        elif re.search(r'\d{1,2}\s*월\s*\d{1,2}\s*일', line) and re.search(r'기한|마감|까지', line):
            priority = 1
        else:
            continue
        if line not in [x[2] for x in choices]:
            choices.append((priority, index, line))
    return [line for _, _, line in sorted(choices)[:3]]

def refresh(path):
    if not SOURCE or not DETAIL:
        print('::notice::SCHOOL_NOTICE_LIST_URL/SCHOOL_NOTICE_DETAIL_PREFIX not set; keeping existing notices file')
        return
    req = urllib.request.Request(SOURCE, headers={'User-Agent': 'SchoolNoticeReader/1.0'})
    with urllib.request.urlopen(req, timeout=30) as res:
        text = res.read(2_000_000).decode('utf-8')
    parser = Notices()
    parser.feed(text)
    items = list({r['url']: r for r in parser.rows}.values())
    items.sort(key=lambda r: (r['date'], int(r['url'].split('=')[-1])), reverse=True)
    if not items:
        raise ValueError('No valid notices parsed; previous data kept')
    previous = {}
    try:
        previous = {x['url']: x for x in json.loads(Path(path).read_text(encoding='utf-8'))['items']}
    except (OSError, ValueError, KeyError, TypeError):
        pass
    for item in items[:8]:
        old = previous.get(item['url'], {})
        try:
            req = urllib.request.Request(item['url'], headers={'User-Agent':'SchoolNoticeReader/1.0'})
            with urllib.request.urlopen(req, timeout=20) as res:
                page = res.read(2_000_000).decode('utf-8')
            parser = BodyText(); parser.feed(page)
            item.update(body=parser.text(), bodyVersion=1, hasImages=bool(parser.images))
        except Exception as exc:
            item['body'] = old.get('body', '')
            item['bodyStale'] = True
            print(f'::warning::Notice body unavailable ({type(exc).__name__})')
        item['summary'] = summarize(item.get('body', ''))
        item['relevance'], item['reason'] = relevance(item['title'], item.get('body', ''))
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
