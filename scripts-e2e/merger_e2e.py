"""Merger resolution + end of game, end to end against the real database."""
import json
import subprocess
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar

BASE = "http://localhost:3000"
PSQL = ["/usr/local/opt/postgresql@18/bin/psql", "-d", "acquire", "-tAc"]
sql = lambda q: subprocess.run(PSQL + [q], capture_output=True, text=True).stdout.strip()

ok = fail = 0
def check(label, cond, detail=""):
    global ok, fail
    print(f"  {'PASS' if cond else 'FAIL'}  {label}" + (f" — {detail}" if detail else ""))
    if cond: ok += 1
    else: fail += 1


class C:
    def __init__(self):
        self.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))

    def r(self, m, p, body=None, form=None):
        d, h = None, {"accept": "application/json"}
        if form is not None:
            d = urllib.parse.urlencode(form).encode()
            h["content-type"] = "application/x-www-form-urlencoded"
        elif body is not None:
            d = json.dumps(body).encode()
            h["content-type"] = "application/json"
        try:
            with self.o.open(urllib.request.Request(BASE + p, data=d, headers=h, method=m)) as x:
                t = x.read().decode()
                return x.status, (json.loads(t) if t.strip().startswith(("{", "[")) else t)
        except urllib.error.HTTPError as e:
            t = e.read().decode()
            return e.code, (json.loads(t) if t.strip().startswith(("{", "[")) else t)

    def login(self, email, pw):
        _, c = self.r("GET", "/api/auth/csrf")
        self.r("POST", "/api/auth/callback/credentials", form={
            "csrfToken": c["csrfToken"], "email": email, "password": pw,
            "redirect": "false", "json": "true"})


a, b = C(), C()
for cl, name in ((a, "alpha"), (b, "beta")):
    cl.r("POST", "/api/auth/register", {"name": f"Merge {name}", "email": f"m.{name}@example.com",
                                        "password": "hunter2hunter2", "confirmPassword": "hunter2hunter2"})
    cl.login(f"m.{name}@example.com", "hunter2hunter2")

_, res = a.r("POST", "/api/games", {"name": "Merger e2e", "maxPlayers": 2, "openHoldings": True})
gid, code = res["data"]["id"], res["data"]["joinCode"]
b.r("POST", "/api/games/join", {"joinCode": code})
a.r("POST", f"/api/games/{gid}/start")

pa = sql(f"select id from players where \"gameId\"='{gid}' and seat=0")
pb = sql(f"select id from players where \"gameId\"='{gid}' and seat=1")
host_user = sql("select id from users where email='m.alpha@example.com'")

# Board: Weave 3 tiles (3E,4E,2E) vs Fern 2 tiles (6E,7E); 5E joins them.
sql(f"update tiles set location='BAG', \"holderId\"=null, \"corporationId\"=null, \"isHeadquarters\"=false where \"gameId\"='{gid}'")
sql(f"update tiles set location='BOARD', \"corporationId\"='weave' where \"gameId\"='{gid}' and label in ('2E','3E','4E')")
sql(f"update tiles set location='BOARD', \"corporationId\"='fern' where \"gameId\"='{gid}' and label in ('6E','7E')")
sql(f"update tiles set \"isHeadquarters\"=true where \"gameId\"='{gid}' and label in ('3E','6E')")
sql(f"update game_corporations set \"isActive\"=true, \"hqTileId\"=(select id from tiles where \"gameId\"='{gid}' and label='3E') where \"gameId\"='{gid}' and \"corporationId\"='weave'")
sql(f"update game_corporations set \"isActive\"=true, \"hqTileId\"=(select id from tiles where \"gameId\"='{gid}' and label='6E') where \"gameId\"='{gid}' and \"corporationId\"='fern'")
# Both players hold Fern stock so bonuses and disposal have something to do.
sql(f"insert into stock_holdings (id,\"gameId\",\"playerId\",\"corporationId\",shares) values "
    f"('sh1','{gid}','{pa}','fern',4),('sh2','{gid}','{pb}','fern',2),('sh3','{gid}','{pa}','weave',3)")
# Give the current player 5E.
sql(f"update games set \"currentPlayerId\"='{pa}' where id='{gid}'")
sql(f"update turns set \"playerId\"='{pa}' where \"gameId\"='{gid}' and \"endedAt\" is null")
sql(f"update tiles set location='HAND', \"holderId\"='{pa}' where \"gameId\"='{gid}' and label in ('5E','1A','10J','1J','9A','10A')")
sql(f"update tiles set location='HAND', \"holderId\"='{pb}' where \"gameId\"='{gid}' and label in ('1B','2B','3B','4B','5B','6B')")

print("\n=== A. Merger: place the joining tile ===")
money_before_a = int(sql(f"select money from players where id='{pa}'"))
s, res = a.r("POST", f"/api/games/{gid}/turns/place-tile", {"tile": "5E"})
check("place-tile reports MERGE with the larger survivor", s == 200 and res["data"]["outcome"] == "MERGE",
      json.dumps(res.get("data", res)))
check("survivor decided automatically (3 tiles vs 2)", res["data"]["status"] == "AWAITING_PAYOUT",
      res["data"]["status"])

print("\n=== B. Pay the stockholder bonuses ===")
s, res = b.r("POST", f"/api/games/{gid}/mergers/payout")
check("only the mergemaker may pay", s == 403 and res["error"]["messageKey"] == "errors.mergemakerOnly",
      res["error"]["messageKey"])
s, res = a.r("POST", f"/api/games/{gid}/mergers/payout")
check("mergemaker pays the bonuses", s == 200, json.dumps(res.get("data", res)))
# Fern was 2 tiles, tier 2 → row 1 → primary 3000 / secondary 2200
rows = sql(f"select p.rank||':'||p.amount from merger_payouts p join merger_defuncts d on d.id=p.\"defunctId\" "
           f"join mergers m on m.id=d.\"mergerId\" where m.\"gameId\"='{gid}' order by p.amount desc")
check("bonuses follow the info card (Fern @2 tiles → 3000/2200)", rows.split() == ["PRIMARY:3000", "SECONDARY:2200"], rows.split())
money_after_a = int(sql(f"select money from players where id='{pa}'"))
check("primary holder credited", money_after_a == money_before_a + 3000, f"{money_before_a} → {money_after_a}")

print("\n=== C. Keep / sell / trade the defunct stock ===")
_, st = a.r("GET", f"/api/games/{gid}")
check("game still blocked until disposal finishes", st["data"]["game"]["phase"] == "MERGER_PENDING",
      st["data"]["game"]["phase"])
defunct_id = sql(f"select d.id from merger_defuncts d join mergers m on m.id=d.\"mergerId\" where m.\"gameId\"='{gid}'")

s, res = b.r("POST", f"/api/games/{gid}/mergers/disposal", {"defunctId": defunct_id, "keep": 2, "sell": 0, "trade": 0})
check("mergemaker goes first — beta is refused", s == 403 and res["error"]["messageKey"] == "errors.notYourDisposalTurn",
      res["error"]["messageKey"])
s, res = a.r("POST", f"/api/games/{gid}/mergers/disposal", {"defunctId": defunct_id, "keep": 0, "sell": 1, "trade": 1})
check("an odd trade is rejected", s == 422 or (s == 409 and "trade" in json.dumps(res)), json.dumps(res)[:80])
s, res = a.r("POST", f"/api/games/{gid}/mergers/disposal", {"defunctId": defunct_id, "keep": 1, "sell": 1, "trade": 0})
check("disposal must cover every share (4 held)", s == 409 and res["error"]["messageKey"] == "errors.disposalMustCoverAllShares",
      res["error"]["messageKey"])

money_pre = int(sql(f"select money from players where id='{pa}'"))
s, res = a.r("POST", f"/api/games/{gid}/mergers/disposal", {"defunctId": defunct_id, "keep": 0, "sell": 2, "trade": 2})
check("mergemaker sells 2 and trades 2", s == 200, json.dumps(res.get("data", res)))
money_post = int(sql(f"select money from players where id='{pa}'"))
check("sale credited at the Fern price ($300 × 2)", money_post == money_pre + 600, f"{money_pre} → {money_post}")
weave = sql(f"select shares from stock_holdings where \"playerId\"='{pa}' and \"corporationId\"='weave'")
check("2 defunct shares became 1 survivor share (3 → 4)", weave == "4", weave)
fern_a = sql(f"select shares from stock_holdings where \"playerId\"='{pa}' and \"corporationId\"='fern'")
check("defunct holding cleared", fern_a == "0", fern_a)

s, res = b.r("POST", f"/api/games/{gid}/mergers/disposal", {"defunctId": defunct_id, "keep": 2, "sell": 0, "trade": 0})
check("second player keeps their 2 shares", s == 200, json.dumps(res.get("data", res)))

print("\n=== D. Merger completes and play resumes ===")
_, st = a.r("GET", f"/api/games/{gid}")
g = st["data"]["game"]
check("phase resumed at BUY_STOCKS", g["phase"] == "BUY_STOCKS", g["phase"])
check("no merger pending any more", st["data"]["pendingMerger"] is None)
sizes = {c["id"]: c["size"] for c in st["data"]["corporations"]}
check("Weave absorbed Fern + the merging tile (3+2+1 = 6)", sizes.get("weave") == 6, json.dumps(sizes))
check("Fern is off the board", "fern" not in sizes, json.dumps(sizes))
hq = sql(f"select count(*) from tiles where \"gameId\"='{gid}' and \"isHeadquarters\"=true")
check("only the survivor keeps a headquarters", hq == "1", hq)
avail = len(st["data"]["availableCorporations"])
check("Fern's headquarters returned to the tray (6 available)", avail == 6, str(avail))

s, res = a.r("POST", f"/api/games/{gid}/turns/skip-buying")
check("the turn can now continue", s == 200, json.dumps(res.get("data", res)))
s, res = a.r("POST", f"/api/games/{gid}/turns/draw-tile")
check("and end normally", s == 200, json.dumps(res.get("data", res)))

print("\n=== E. End of game ===")
s, res = a.r("GET", f"/api/games/{gid}/end-conditions")
check("cannot end yet (Weave is 6 tiles)", res["data"]["canEnd"] is False, json.dumps(res["data"]))
s, res = b.r("POST", f"/api/games/{gid}/end")
check("announcing too early is refused", s == 409 and res["error"]["messageKey"] == "errors.cannotEndYet",
      res["error"]["messageKey"])

# Grow Weave to 12 tiles so every active corporation is safe.
sql(f"update tiles set location='BOARD', \"corporationId\"='weave' where \"gameId\"='{gid}' and label in "
    f"('1E','8E','9E','10E','1F','2F')")
_, res = b.r("GET", f"/api/games/{gid}/end-conditions")
check("all corporations safe → the game may end", res["data"]["allSafe"] is True and res["data"]["canEnd"] is True,
      json.dumps(res["data"]))

turn_owner = sql(f"select \"currentPlayerId\" from games where id='{gid}'")
ender = a if turn_owner == pa else b
other = b if turn_owner == pa else a
s, res = other.r("POST", f"/api/games/{gid}/end")
check("only the player whose turn it is may announce", s == 403 and res["error"]["messageKey"] == "errors.notYourTurn",
      res["error"]["messageKey"])

s, res = ender.r("POST", f"/api/games/{gid}/end")
check("the end is announced", s == 200, json.dumps(res.get("data", res)))

s, res = a.r("GET", f"/api/games/{gid}/end")
data = res["data"]
check("final scoring is readable", s == 200 and len(data["scores"]) == 2, json.dumps(data["scores"]))
check("scores are ranked 1..n", [x["rank"] for x in data["scores"]] == [1, 2], str([x["rank"] for x in data["scores"]]))
totals_ok = all(x["total"] == x["cash"] + x["bonusTotal"] + x["salesTotal"] for x in data["scores"])
check("total = cash + bonuses + stock sales", totals_ok, json.dumps(data["scores"]))
check("worthless defunct stock listed", "fern" in data["worthless"], json.dumps(data["worthless"]))
status = sql(f"select status from games where id='{gid}'")
check("game marked COMPLETED", status == "COMPLETED", status)
s, res = ender.r("POST", f"/api/games/{gid}/end")
check("cannot end twice", s == 409, res["error"]["messageKey"] if isinstance(res, dict) else str(res))

# clean up
sql(f"delete from games where id='{gid}'")
sql("delete from users where email in ('m.alpha@example.com','m.beta@example.com')")
print(f"\n=== {ok} passed, {fail} failed ===")
raise SystemExit(1 if fail else 0)
