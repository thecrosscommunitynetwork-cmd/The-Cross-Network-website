"""Area names for the Wigan map (towns, suburbs, villages, neighbourhoods) from OpenStreetMap.

Usage:
  python3 sidequest/basemap/areas.py <places.json>

<places.json> is an Overpass JSON result (or an Alexandria openstreetmap-org places/search_elements
result) for node["place"]["name"] in the bbox 53.47,-2.74,53.60,-2.41.
The result replaces the text between /*AREAS*/ and /*ENDAREAS*/ in map.html as
[name, tier, worldX, worldY] with tier 0 town, 1 suburb or village, 2 smaller.
Map data (c) OpenStreetMap contributors, available under the ODbL.
"""
import json, math, os, re, sys
Z, TS = 16, 256
wx = lambda lng: (lng + 180) / 360 * TS * 2 ** Z
def wy(lat):
    s = math.sin(math.radians(lat)); return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * TS * 2 ** Z
TIER = {'city': 0, 'town': 0, 'suburb': 1, 'village': 1, 'quarter': 2, 'neighbourhood': 2, 'hamlet': 2, 'locality': 2}

def elements(d):
    if 'elements' in d: return d['elements']
    for a in d.get('data', {}).get('alexandria', []):
        if a.get('capability') == 'places/search_elements': return a['data']['elements']
    raise SystemExit('no elements found')

if __name__ == '__main__':
    els = elements(json.load(open(sys.argv[1])))
    out, seen = [], []
    for e in sorted(els, key=lambda e: TIER.get(e['tags'].get('place'), 9)):
        t = e['tags']; tier = TIER.get(t.get('place')); nm = t.get('name')
        if tier is None or not nm or e.get('lat') is None: continue
        x, y = round(wx(e['lon'])), round(wy(e['lat']))
        if any(n == nm and abs(x - a) + abs(y - b) < 1500 for n, a, b in seen): continue
        seen.append((nm, x, y)); out.append([nm, tier, x, y])
    js = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    page = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'map.html')
    s = open(page, encoding='utf-8').read()
    s2, n = re.subn(r'/\*AREAS\*/.*?/\*ENDAREAS\*/', lambda m: '/*AREAS*/' + js + '/*ENDAREAS*/', s, flags=re.S)
    assert n == 1, 'marker not found'
    open(page, 'w', encoding='utf-8').write(s2)
    print('areas', len(out), 'bytes', len(js))
