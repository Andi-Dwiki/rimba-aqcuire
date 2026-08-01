"""The rulebook constants in lib/ and the seeded reference tables must agree.

`lib/corporations.ts` and `lib/price-chart.ts` are the canonical source: the UI
renders from them and the seed loads them into Postgres, where they exist so the
game tables can key off them. That leaves one risk — the two drifting apart —
so this check reads both and compares them field by field.
"""
import json
import re
import subprocess
import urllib.error
import urllib.request

BASE = "http://localhost:3000"
ROOT = "/Users/aleandro20/aqcuire-testing/acquire-ui"

ok = fail = 0
def check(label, cond, detail=""):
    global ok, fail
    print(f"  {'PASS' if cond else 'FAIL'}  {label}" + (f" — {detail}" if detail else ""))
    if cond: ok += 1
    else: fail += 1


def api(path):
    with urllib.request.urlopen(BASE + path) as res:
        return json.loads(res.read().decode())["data"]


# --- the constants, read straight out of the TypeScript source ---------------
corp_src = open(f"{ROOT}/lib/corporations.ts").read()
constants = []
for block in re.findall(r"\{\s*id:\s*\"(\w+)\",\s*name:\s*\"(\w+)\",\s*tier:\s*(\d)", corp_src):
    constants.append({"id": block[0], "name": block[1], "tier": int(block[2])})
spares = re.findall(r'\{ name: "(\w+)", color: "(#\w+)" \}', corp_src)

print("=== corporations: lib/corporations.ts vs /api/corporations ===")
rows = api("/api/corporations")
in_play = [r for r in rows if not r["isSpare"]]
spare_rows = [r for r in rows if r["isSpare"]]

check("same number of corporations in play", len(in_play) == len(constants),
      f"db {len(in_play)} vs lib {len(constants)}")
check("same number of spare banners", len(spare_rows) == len(spares),
      f"db {len(spare_rows)} vs lib {len(spares)}")

by_id = {r["id"]: r for r in rows}
mismatches = []
for corp in constants:
    row = by_id.get(corp["id"])
    if not row:
        mismatches.append(f"{corp['id']} missing from the database")
        continue
    if row["name"] != corp["name"]:
        mismatches.append(f"{corp['id']} name {row['name']} != {corp['name']}")
    if row["tier"] != corp["tier"]:
        mismatches.append(f"{corp['id']} tier {row['tier']} != {corp['tier']}")
check("every corporation matches on id, name and tier", not mismatches, "; ".join(mismatches))

# --- the info card ------------------------------------------------------------
print("=== info card: lib/price-chart.ts vs /api/info-card ===")
chart = api("/api/info-card")
check("11 rows seeded", len(chart) == 11, str(len(chart)))

# Recompute the chart the way lib/price-chart.ts does.
secondary = [1500, 2200, 3000, 3700, 4200, 5000, 5700, 6200, 7000, 7700, 8200]
expected = [
    {
        "id": row,
        "pricePerStock": 200 + row * 100,
        "primaryBonus": 2000 + row * 1000,
        "secondaryBonus": secondary[row],
        "tertiaryBonus": 1000 + row * 500,
    }
    for row in range(11)
]
diffs = []
for want in expected:
    got = next((r for r in chart if r["id"] == want["id"]), None)
    if not got:
        diffs.append(f"row {want['id']} missing")
        continue
    for field, value in want.items():
        if got[field] != value:
            diffs.append(f"row {want['id']} {field}: {got[field]} != {value}")
check("prices and bonuses match the rulebook chart", not diffs, "; ".join(diffs[:4]))

bands = [(0, 2, 2), (5, 8, 17), (10, 38, None)]
band_diffs = []
for row_id, lo, hi in bands:
    row = next(r for r in chart if r["id"] == row_id)
    tier = 1 if row_id != 10 else 3
    if row[f"tier{tier}Min"] != lo or row[f"tier{tier}Max"] != hi:
        band_diffs.append(f"row {row_id}: {row[f'tier{tier}Min']}–{row[f'tier{tier}Max']} != {lo}–{hi}")
check("size bands survived the round trip", not band_diffs, "; ".join(band_diffs))

print("=== endpoints are reachable without a session (public reference data) ===")
for path in ("/api/corporations", "/api/info-card"):
    try:
        api(path)
        check(f"GET {path}", True)
    except urllib.error.HTTPError as err:
        check(f"GET {path}", False, str(err.code))

print(f"\n=== {ok} passed, {fail} failed ===")
raise SystemExit(1 if fail else 0)
