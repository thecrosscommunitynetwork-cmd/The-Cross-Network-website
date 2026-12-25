"""Finds where each live camera is, from OpenStreetMap (named stations, piers, landmarks).
Reads geo-queries.json ([{k, f (Overpass filter), box [lat1,lng1,lat2,lng2]}]) and writes geo.json
({k: [[lat, lng, name], ...]}). Run on GitHub's servers by .github/workflows/cams-geo.yml when the session
can't reach Overpass. Only reads public map data."""
import json
import os
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
           "https://overpass.kumi.systems/api/interpreter"]


def ask(query: str):
    for attempt in range(6):
        url = SERVERS[attempt % len(SERVERS)]
        try:
            data = urllib.parse.urlencode({"data": query}).encode()
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "MagpyeMapCams/1.0"})
            return json.loads(urllib.request.urlopen(req, timeout=60).read())["elements"]
        except Exception as err:  # retry on any network or server error
            print("retry", attempt, url, err, flush=True)
            time.sleep(5)
    return None


def main() -> None:
    queries = json.load(open(os.path.join(HERE, "geo-queries.json")))
    out = {}
    for item in queries:
        box = ",".join(str(x) for x in item["box"])
        els = ask("[out:json][timeout:25];%s(%s);out center 4;" % (item["f"], box))
        if els is None:
            print(item["k"], "ERROR", flush=True)
            continue
        out[item["k"]] = [[e.get("lat") or e.get("center", {}).get("lat"), e.get("lon") or e.get("center", {}).get("lon"),
                           e.get("tags", {}).get("name", "")] for e in els]
        print(item["k"], len(out[item["k"]]), flush=True)
        time.sleep(1)
    json.dump(out, open(os.path.join(HERE, "geo.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
