"""Finds Wigan borough community groups and heritage places that publish their own contact details on
OpenStreetMap (museums, community and arts centres, places of worship, charities, clubs, sports centres,
historic places). Run on GitHub's servers by .github/workflows/leads-osm.yml when the Claude session can't
reach Overpass. Writes leads.json, which the workflow hands back as a private download kept for one day:
it is never saved into git, because this repository is public. Only reads public map data."""
import json
import os
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
           "https://overpass.kumi.systems/api/interpreter"]
QUERY = """[out:json][timeout:120];
area["name"="Wigan"]["admin_level"="8"]->.a;
(
 nwr(area.a)["tourism"="museum"];
 nwr(area.a)["amenity"~"^(community_centre|arts_centre)$"];
 nwr(area.a)["amenity"="place_of_worship"]["website"];
 nwr(area.a)["office"~"^(charity|ngo|association)$"];
 nwr(area.a)["club"];
 nwr(area.a)["leisure"="sports_centre"]["website"];
 nwr(area.a)["historic"]["website"];
);
out tags center;"""
KEEP = ("name", "website", "contact:website", "email", "contact:email", "phone", "contact:phone", "facebook",
        "contact:facebook", "addr:street", "addr:city", "addr:postcode", "tourism", "amenity", "office", "club",
        "leisure", "historic", "religion", "sport", "operator")


def ask(query: str) -> list | None:
    for attempt in range(6):
        url = SERVERS[attempt % len(SERVERS)]
        try:
            data = urllib.parse.urlencode({"data": query}).encode()
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "TCCNLocalGroups/1.0"})
            return json.loads(urllib.request.urlopen(req, timeout=150).read())["elements"]
        except Exception as err:  # retry on any network or server error
            print("retry", attempt, url, err, flush=True)
            time.sleep(10)
    return None


def main() -> None:
    els = ask(QUERY)
    if els is None:
        raise SystemExit("Overpass did not answer")
    out = []
    for e in els:
        t = e.get("tags", {})
        if not t.get("name"):
            continue
        row = {k: t[k] for k in KEEP if k in t}
        row["osm"] = "%s/%s" % (e["type"], e["id"])
        row["lat"] = e.get("lat") or e.get("center", {}).get("lat")
        row["lng"] = e.get("lon") or e.get("center", {}).get("lon")
        out.append(row)
    json.dump(out, open(os.path.join(HERE, "leads.json"), "w"), indent=1)
    print("found", len(out), flush=True)


if __name__ == "__main__":
    main()
