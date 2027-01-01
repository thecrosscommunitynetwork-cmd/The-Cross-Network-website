# Checks every outside link on the Magpye Map site and prints the ones that are broken.
# Run by .github/workflows/link-check.yml on GitHub's computers (this sandbox can't reach most sites).
import concurrent.futures as cf, sys, time, urllib.request, urllib.error, json, urllib.parse
UA = {'User-Agent': 'Mozilla/5.0 (compatible; MagpyeMapLinkCheck/1.0)'}
urls = [u.strip() for u in open(sys.argv[1]) if u.strip()]
wiki = [u for u in urls if u.startswith('https://en.wikipedia.org/wiki/')]
other = [u for u in urls if u not in wiki]
bad = []
# Wikipedia: ask its API about 50 titles at a time (faster and kinder than fetching each page)
for i in range(0, len(wiki), 50):
    chunk = wiki[i:i + 50]
    titles = {urllib.parse.unquote(u.split('/wiki/', 1)[1].split('#')[0]).replace('_', ' '): u for u in chunk}
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': '|'.join(titles), 'redirects': 1})
    d = json.load(urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q, headers=UA), timeout=30))
    norm = {n['from']: n['to'] for n in d['query'].get('normalized', [])}
    for p in d['query']['pages'].values():
        if 'missing' in p or 'invalid' in p:
            orig = next((t for t in titles if norm.get(t, t) == p.get('title')), p.get('title'))
            bad.append(('404', titles.get(orig, p.get('title'))))
    time.sleep(1)
def check(u):
    for method in ('HEAD', 'GET'):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA, method=method), timeout=25)
            return None if r.status < 400 else (str(r.status), u)
        except urllib.error.HTTPError as e:
            if method == 'HEAD' and e.code in (403, 405, 400, 429, 501): continue
            return (str(e.code), u)
        except Exception as e:
            if method == 'HEAD': continue
            return ('ERR ' + type(e).__name__, u)
with cf.ThreadPoolExecutor(8) as ex:
    bad += [r for r in ex.map(check, other) if r]
print('CHECKED', len(urls), 'BROKEN', len(bad))
for code, u in sorted(bad): print('BAD', code, u)
