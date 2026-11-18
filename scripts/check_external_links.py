"""Opt-in network check; do not make CI depend on remote site availability."""
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        url = a.get('href', '')
        if tag == 'a' and urlsplit(url).scheme == 'https': self.urls.add(url)

links = Links()
for page in Path('dist').rglob('*.html'): links.feed(page.read_text())
assert links.urls, 'Build first'

def check(url):
    request = Request(url, method='HEAD', headers={'User-Agent': 'Portfolio-link-verification/1.0'})
    try:
        with urlopen(request, timeout=20) as response: return url, response.status
    except (HTTPError, URLError, TimeoutError) as error:
        return url, str(error)

with ThreadPoolExecutor(max_workers=3) as pool: results = list(pool.map(check, sorted(links.urls)))
failed = [(url, status) for url, status in results if not isinstance(status, int) or not 200 <= status < 400]
for url, status in failed: print(f'UNVERIFIED: {status} {url}')
print(f'{len(results) - len(failed)}/{len(results)} external HTTPS links returned success')
raise SystemExit(bool(failed))
