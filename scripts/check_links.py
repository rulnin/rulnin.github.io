"""Validate the production artifact: routes, fragments, SEO, sitemap, and assets."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import xml.etree.ElementTree as ET

root = Path('dist').resolve()
site = 'https://rulnin.github.io'
pages = sorted(root.rglob('*.html'))
assert pages, 'Build the site before checking links'

class Document(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.refs, self.ids, self.meta = [], set(), {}
        self.title, self.canonical, self.h1 = '', [], 0
        self.in_title = self.in_json = False
        self.json_text, self.structured = '', []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, f'Duplicate id: {a["id"]}'
            self.ids.add(a['id'])
        if tag == 'h1': self.h1 += 1
        if tag == 'title': self.in_title = True
        if tag == 'meta': self.meta[a.get('name', a.get('property'))] = a.get('content')
        if tag == 'link' and a.get('rel') == 'canonical': self.canonical.append(a.get('href'))
        if tag == 'script':
            assert a.get('type') == 'application/ld+json', 'Unexpected client runtime in static output'
            self.in_json, self.json_text = True, ''
        for key in ('href', 'src'):
            if key in a: self.refs.append(a[key])
        if tag == 'img':
            assert a.get('alt'), 'Missing image alt text'
            assert a.get('width') and a.get('height'), 'Images must reserve layout space'

    def handle_data(self, data):
        if self.in_title: self.title += data
        if self.in_json: self.json_text += data

    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False
        if tag == 'script' and self.in_json:
            self.structured.append(json.loads(self.json_text))
            self.in_json = False

docs = {p: Document(p.read_text()) for p in pages}
errors, count, titles, descriptions, urls = [], 0, set(), set(), set()
for page, doc in docs.items():
    route = '/' + page.relative_to(root).as_posix().removesuffix('index.html')
    assert doc.title and doc.title not in titles, f'Missing or duplicate title in {page}'
    titles.add(doc.title)
    assert doc.h1 == 1, f'Expected one primary heading in {page}'
    for name in ('description', 'viewport', 'og:title', 'og:description', 'og:url', 'og:image', 'twitter:card'):
        assert doc.meta.get(name), f'Missing {name} in {page}'
    assert doc.meta['description'] not in descriptions, f'Duplicate description in {page}'
    descriptions.add(doc.meta['description'])
    assert doc.canonical == [site + route], f'Incorrect canonical in {page}: {doc.canonical}'
    assert doc.meta['og:url'] == site + route, f'Incorrect Open Graph URL in {page}'
    image = urlsplit(doc.meta['og:image'])
    assert image.netloc == 'rulnin.github.io' and (root / image.path.lstrip('/')).is_file(), 'Social image must exist locally'
    assert image.path.endswith('.png'), 'Social image must use a widely supported PNG asset'
    if page.name == '404.html':
        assert doc.meta.get('robots') == 'noindex, follow', '404 must not be indexed'
    else:
        urls.add(site + route)
        assert doc.structured and doc.structured[0]['@type'] == 'Person', 'Missing person metadata'
    for ref in doc.refs:
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            assert url.scheme in ('https', 'mailto'), f'Unsafe or insecure link: {ref}'
            continue
        path = unquote(url.path)
        target = root / path.lstrip('/') if path.startswith('/') else page.parent / path
        target = target.resolve()
        if not path: target = page
        if target.is_dir(): target /= 'index.html'
        count += 1
        if not target.is_relative_to(root) or not target.exists():
            errors.append(f'{page.relative_to(root)}: missing {ref}')
        elif url.fragment and target in docs and unquote(url.fragment) not in docs[target].ids:
            errors.append(f'{page.relative_to(root)}: missing fragment {ref}')
assert not errors, '\n'.join(errors)
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
index = ET.parse(root / 'sitemap-index.xml')
sitemap_urls = set()
for location in index.findall('.//s:loc', ns):
    sitemap = root / urlsplit(location.text).path.lstrip('/')
    sitemap_urls.update(loc.text for loc in ET.parse(sitemap).findall('.//s:loc', ns))
assert sitemap_urls == urls, f'Sitemap differs from indexable routes: {sitemap_urls ^ urls}'
assert 'Sitemap: ' + site + '/sitemap-index.xml' in (root / 'robots.txt').read_text()
assert (root / '404.html').is_file() and (root / '.nojekyll').is_file()
assert not list(root.rglob('*.js')), 'No browser runtime is expected'
assert not list(root.rglob('*.map')), 'Do not publish source maps'
size = sum(p.stat().st_size for p in root.rglob('*') if p.is_file())
assert size < 1024 * 1024, f'Static payload exceeds 1 MiB budget: {size}'
print(f'PASS: {len(pages)} pages, {count} local references, sitemap, metadata, static assets; {size:,} bytes total')
