"""Build the Wigan base map layer for sidequest/map.html from OpenStreetMap data.

Usage:
  python3 sidequest/basemap/build.py <osm-folder>

<osm-folder> holds q.json (lines.overpass), q2.json (areas.overpass)
and q3.json (stations, bus station, police and other services), saved from the
Overpass queries in sidequest/basemap/*.overpass.

The result replaces the text between /*BASEMAP*/ and /*ENDBASEMAP*/ in map.html.
Map data (c) OpenStreetMap contributors, available under the ODbL.
"""
import json, math, re, sys, os

Z, TS = 16, 256
def wx(lng): return (lng + 180) / 360 * TS * 2 ** Z
def wy(lat):
    s = math.sin(math.radians(lat))
    return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * TS * 2 ** Z

ROAD = {'motorway': 'm', 'motorway_link': 'm', 'trunk': 't', 'trunk_link': 't', 'primary': 'p', 'primary_link': 'p',
        'secondary': 's', 'secondary_link': 's', 'tertiary': 'e', 'unclassified': 'r', 'residential': 'r',
        'living_street': 'r', 'pedestrian': 'r'}
WATER = {'river': 'v', 'canal': 'c', 'stream': 'k'}
TOL = {'m': 2, 't': 2, 'p': 2, 's': 2, 'e': 2.5, 'r': 3, 'l': 2, 'v': 3, 'c': 2, 'k': 4, 'w': 3, 'g': 4, 'f': 4}

def simplify(pts, tol):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop(); (x1, y1), (x2, y2) = pts[a], pts[b]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, bi = 0, -1
        for i in range(a + 1, b):
            x, y = pts[i]; d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if (dx or dy) else math.hypot(x - x1, y - y1)
            if d > best: best, bi = d, i
        if best > tol: keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]

def enc(pts):
    """Integer world pixels, delta encoded, as a flat list."""
    out, px, py = [], 0, 0
    for x, y in pts:
        x, y = round(x), round(y); out += [x - px, y - py]; px, py = x, y
    return out

def proj(geom): return [(wx(g['lon']), wy(g['lat'])) for g in geom]

def rings(ways):
    """Join open member ways into closed rings."""
    segs = [list(w) for w in ways if len(w) > 1]; out = []
    while segs:
        r = segs.pop(0)
        while r[0] != r[-1]:
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]; break
                if s[-1] == r[-1]: r += s[::-1][1:]; break
            else: break
            segs.pop(i)
        out.append(r)
    return out

def load(folder, name):
    with open(os.path.join(folder, name)) as f: return json.load(f)['elements']

def build(folder):
    lines, areas, names, pois = [], [], {}, []
    for e in load(folder, 'q.json'):
        t = e.get('tags', {}); g = e.get('geometry')
        if e['type'] != 'way' or not g: continue
        c = ROAD.get(t.get('highway')) or ('l' if t.get('railway') == 'rail' else WATER.get(t.get('waterway')))
        if not c: continue
        pts = simplify(proj(g), TOL[c])
        if pts[-1][0] < pts[0][0]: pts = pts[::-1]  # left to right, so labels read upright
        nm = t.get('name', '')
        lines.append([c, nm] + enc(pts))
        if nm and c in 'mtpservc':
            L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))
            if L > names.get((c, nm), (0,))[0]: names[(c, nm)] = (L, len(lines) - 1)
    for e in load(folder, 'q2.json'):
        t = e.get('tags', {})
        c = 'w' if t.get('natural') == 'water' else 'f' if t.get('landuse') == 'forest' or t.get('natural') == 'wood' else 'g'
        if e['type'] == 'way' and e.get('geometry'): rs = [proj(e['geometry'])]
        elif e['type'] == 'relation': rs = rings([proj(m['geometry']) for m in e.get('members', []) if m.get('geometry')])
        else: continue
        for r in rs:
            r = simplify(r, TOL[c])
            if len(r) < 4: continue
            A = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2
            if A < 400 and c != 'w': continue  # drop tiny areas (under ~800 m2)
            areas.append([c] + enc(r))
    KIND = {'station': 'train', 'bus_station': 'bus', 'police': 'police', 'hospital': 'hospital', 'fire_station': 'fire',
            'library': 'library', 'townhall': 'townhall', 'toilets': 'toilets'}
    seen = set()
    for e in load(folder, 'q3.json'):
        t = e.get('tags', {}); k = KIND.get(t.get('railway')) or KIND.get(t.get('amenity'))
        if t.get('railway') == 'station': k = 'train'
        lat = e.get('lat', e.get('center', {}).get('lat')); lng = e.get('lon', e.get('center', {}).get('lon'))
        if not k or lat is None: continue
        nm = t.get('name', '')
        if k == 'hospital' and t.get('healthcare') not in (None, 'hospital'): continue
        key = (k, nm or str(round(lat, 3)) + str(round(lng, 3)))
        if key in seen: continue
        seen.add(key); pois.append([k, nm, round(wx(lng)), round(wy(lat))])
    labels = sorted(i for _, i in names.values())
    return {'l': lines, 'a': areas, 'n': labels, 'p': pois}

if __name__ == '__main__':
    folder = sys.argv[1]
    data = build(folder)
    js = json.dumps(data, separators=(',', ':'), ensure_ascii=False)
    here = os.path.dirname(os.path.abspath(__file__)); page = os.path.join(here, '..', 'map.html')
    s = open(page, encoding='utf-8').read()
    s2, n = re.subn(r'/\*BASEMAP\*/.*?/\*ENDBASEMAP\*/', lambda m: '/*BASEMAP*/' + js + '/*ENDBASEMAP*/', s, flags=re.S)
    assert n == 1, 'marker not found'
    open(page, 'w', encoding='utf-8').write(s2)
    print('lines', len(data['l']), 'areas', len(data['a']), 'labels', len(data['n']), 'places', len(data['p']), 'bytes', len(js))
