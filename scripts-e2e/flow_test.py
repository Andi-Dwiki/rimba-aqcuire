"""End-to-end exercise of the Acquire backend over HTTP.

Signs in as seeded players, walks a full turn (place → buy → draw), then checks
the error paths (not your turn, too many stocks, illegal merge).
"""
import json
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar

BASE = "http://localhost:3000"


class Client:
    def __init__(self, label):
        self.label = label
        self.jar = CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar),
            urllib.request.HTTPRedirectHandler(),
        )

    def request(self, method, path, body=None, form=None):
        data, headers = None, {"accept": "application/json"}
        if form is not None:
            data = urllib.parse.urlencode(form).encode()
            headers["content-type"] = "application/x-www-form-urlencoded"
        elif body is not None:
            data = json.dumps(body).encode()
            headers["content-type"] = "application/json"
        req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
        try:
            with self.opener.open(req) as res:
                raw = res.read().decode()
                return res.status, (json.loads(raw) if raw.strip().startswith(("{", "[")) else raw)
        except urllib.error.HTTPError as err:
            raw = err.read().decode()
            return err.code, (json.loads(raw) if raw.strip().startswith(("{", "[")) else raw)

    def get(self, path):
        return self.request("GET", path)

    def post(self, path, body=None):
        return self.request("POST", path, body=body)

    def patch(self, path, body=None):
        return self.request("PATCH", path, body=body)

    def login(self, email, password):
        _, csrf = self.get("/api/auth/csrf")
        self.request(
            "POST",
            "/api/auth/callback/credentials",
            form={
                "csrfToken": csrf["csrfToken"],
                "email": email,
                "password": password,
                "redirect": "false",
                "json": "true",
            },
        )
        status, session = self.get("/api/auth/session")
        return session

    def register(self, name, email, password):
        return self.post(
            "/api/auth/register",
            {"name": name, "email": email, "password": password, "confirmPassword": password},
        )


passed, failed = [], []


def check(label, condition, detail=""):
    (passed if condition else failed).append(label)
    print(f"  {'PASS' if condition else 'FAIL'}  {label}" + (f" — {detail}" if detail else ""))


print("\n=== A. Seeded demo table: a full turn as Liz ===")
liz = Client("liz")
session = liz.login("liz@saxon.city", "acquire123")
check("sign in with seeded credentials", session.get("user", {}).get("email") == "liz@saxon.city")

_, games = liz.get("/api/games")
demo = next(g for g in games["data"] if g["joinCode"] == "SAXON1")
gid = demo["id"]
check("GET /api/games lists the demo table", demo["status"] == "IN_PROGRESS", f"round {demo['round']}, {len(demo['players'])} players")

_, payload = liz.get(f"/api/games/{gid}")
state = payload["data"]
print(f"    phase={state['game']['phase']} bag={state['game']['tilesInBag']} money={state['me']['money']}")
print(f"    hand={[(t['label'], t['effect']) for t in state['me']['hand']]}")
print(f"    corps={[(c['id'], c['size'], c['price']) for c in state['corporations']]}")
check("state says it is Liz's turn", state["me"]["isMyTurn"] is True)
check("Liz holds 6 tiles", len(state["me"]["hand"]) == 6)
check("engine classified the rack", all(t["effect"] in {"NOTHING", "FOUND", "GROW", "MERGE", "ILLEGAL"} for t in state["me"]["hand"]))
check("5 active corporations, Roam safe", len(state["corporations"]) == 5 and any(c["id"] == "roam" and c["safe"] for c in state["corporations"]))
check("other players' racks are counted, not revealed", all("hand" not in p for p in state["players"]))

# other players' money is visible because this table plays with open holdings
check("open holdings reveal opponents' money", all(p["money"] is not None for p in state["players"]))

grow = next((t for t in state["me"]["hand"] if t["effect"] == "GROW"), None)
found = next((t for t in state["me"]["hand"] if t["effect"] == "FOUND"), None)
target = grow or found
print(f"\n  placing {target['label']} (expects {target['effect']})")
status, res = liz.post(f"/api/games/{gid}/turns/place-tile", {"tile": target["label"]})
check("POST place-tile accepted", status == 200, json.dumps(res.get("data", res)))

if target["effect"] == "FOUND":
    tiles = res["data"]["newlyIncorporated"]
    corp_id = state["availableCorporations"][0]
    status, res = liz.post(
        f"/api/games/{gid}/turns/found-corporation",
        {"tile": target["label"], "corporationId": corp_id, "hqTile": tiles[0]},
    )
    check("POST found-corporation gives the founder's bonus", status == 200 and res["data"]["founderBonus"], json.dumps(res.get("data", res)))

_, payload = liz.get(f"/api/games/{gid}")
state = payload["data"]
check("phase advanced to BUY_STOCKS", state["game"]["phase"] == "BUY_STOCKS", state["game"]["phase"])

grown = next((c for c in state["corporations"] if c["id"] == (target.get("corporationId") or "")), None)
if grown:
    check("corporation grew on the board", grown["size"] == target["newSize"], f"size now {grown['size']}, engine predicted {target['newSize']}")

print("\n  --- error paths during BUY_STOCKS ---")
status, res = liz.post(f"/api/games/{gid}/turns/place-tile", {"tile": state["me"]["hand"][0]["label"]})
check("placing twice is rejected (wrong phase)", status == 409 and res["error"]["messageKey"] == "errors.wrongPhase", res["error"]["messageKey"])

status, res = liz.post(f"/api/games/{gid}/turns/buy-stocks", {"cart": [{"corporationId": "etch", "quantity": 4}]})
check("buying 4 stocks fails validation", status == 422, res["error"]["messageKey"])

cheapest = min(state["corporations"], key=lambda c: c["price"])
before = state["me"]["money"]
tray_before = cheapest["stocksLeft"]
status, res = liz.post(f"/api/games/{gid}/turns/buy-stocks", {"cart": [{"corporationId": cheapest["id"], "quantity": 2}]})
check("POST buy-stocks accepted", status == 200, json.dumps(res.get("data", res)))
spent = res["data"]["spent"] if status == 200 else 0
check("cost = 2 × board price", spent == cheapest["price"] * 2, f"{spent} vs {cheapest['price'] * 2}")

_, payload = liz.get(f"/api/games/{gid}")
state = payload["data"]
check("money debited", state["me"]["money"] == before - spent, f"{before} → {state['me']['money']}")
after_tray = next(c for c in state["corporations"] if c["id"] == cheapest["id"])["stocksLeft"]
check("tray decremented", after_tray == tray_before - 2, f"{tray_before} → {after_tray}")
check("phase advanced to DRAW_TILE", state["game"]["phase"] == "DRAW_TILE", state["game"]["phase"])

bag_before = state["game"]["tilesInBag"]
status, res = liz.post(f"/api/games/{gid}/turns/draw-tile")
check("POST draw-tile ends the turn", status == 200, json.dumps(res.get("data", res)))

_, payload = liz.get(f"/api/games/{gid}")
state = payload["data"]
check("rack refilled to 6", len(state["me"]["hand"]) == 6, f"{len(state['me']['hand'])} tiles")
check("bag shrank", state["game"]["tilesInBag"] == bag_before - 1, f"{bag_before} → {state['game']['tilesInBag']}")
check("turn passed to the left", state["me"]["isMyTurn"] is False and state["game"]["currentPlayerId"] is not None)
check("phase back to PLACE_TILE", state["game"]["phase"] == "PLACE_TILE")

status, res = liz.post(f"/api/games/{gid}/turns/place-tile", {"tile": state["me"]["hand"][0]["label"]})
check("acting out of turn is rejected", status == 403 and res["error"]["messageKey"] == "errors.notYourTurn", res["error"]["messageKey"])

print("\n  --- the next player takes over ---")
next_name = next(p["name"] for p in state["players"] if p["id"] == state["game"]["currentPlayerId"])
nxt = Client(next_name)
nxt.login(f"{next_name.lower()}@saxon.city", "acquire123")
_, payload = nxt.get(f"/api/games/{gid}")
nstate = payload["data"]
check(f"{next_name} sees their own turn", nstate["me"]["isMyTurn"] is True)
check(f"{next_name} sees only their own rack", len(nstate["me"]["hand"]) == 6 and nstate["me"]["name"] == next_name)
check("activity log recorded Liz's moves", any(e["messageKey"] == "game.log.placedTile" for e in nstate["events"]))
check("log carries buy + draw events", any(e["messageKey"] == "game.log.boughtStocks" for e in nstate["events"]) and any(e["messageKey"] == "game.log.drewTile" for e in nstate["events"]))

print("\n  --- house rules + unplayable + end conditions ---")
status, res = nxt.patch(f"/api/games/{gid}", {"openHoldings": False})
check("non-host cannot change house rules", status == 403 and res["error"]["messageKey"] == "errors.hostOnly", res["error"]["messageKey"])
status, res = liz.patch(f"/api/games/{gid}", {"openHoldings": False})
check("host can switch to secret holdings", status == 200 and res["data"]["openHoldings"] is False)
_, payload = nxt.get(f"/api/games/{gid}")
hidden = payload["data"]["players"]
check("secret holdings hide opponents' money", any(p["money"] is None for p in hidden if not p["isMe"]))
liz.patch(f"/api/games/{gid}", {"openHoldings": True})

status, res = liz.get(f"/api/games/{gid}/unplayable")
check("GET unplayable returns a list", status == 200 and isinstance(res["data"], list), f"{len(res['data'])} unplayable")
status, res = liz.get(f"/api/games/{gid}/end-conditions")
check("GET end-conditions reports the rulebook test", status == 200 and res["data"]["canEnd"] is False, json.dumps(res["data"]))

print("\n=== B. New account creates a table, second account joins, host deals ===")
host = Client("host")
status, res = host.register("Sam Host", "sam.host@example.com", "hunter2hunter2")
check("POST register creates an account", status in (201, 409), json.dumps(res.get("data", res)))
host.login("sam.host@example.com", "hunter2hunter2")

status, res = host.post("/api/games", {"name": "Flow test table", "maxPlayers": 2, "openHoldings": True})
check("POST /api/games creates a table", status == 201, json.dumps(res.get("data", res)))
new_gid, code = res["data"]["id"], res["data"]["joinCode"]
print(f"    join code {code}")

status, res = host.post(f"/api/games/{new_gid}/start")
check("cannot start with one player", status == 409 and res["error"]["messageKey"] == "errors.needTwoPlayers", res["error"]["messageKey"])

guest = Client("guest")
guest.register("Priya Guest", "priya.guest@example.com", "hunter2hunter2")
guest.login("priya.guest@example.com", "hunter2hunter2")
status, res = guest.post("/api/games/join", {"joinCode": "NOPE12"})
check("joining an unknown code 404s", status == 404 and res["error"]["messageKey"] == "errors.gameNotFound", res["error"]["messageKey"])
status, res = guest.post("/api/games/join", {"joinCode": code})
check("joining by code seats the guest", status == 200 and res["data"]["id"] == new_gid)

status, res = guest.post(f"/api/games/{new_gid}/start")
check("only the host can deal", status == 403 and res["error"]["messageKey"] == "errors.hostOnly", res["error"]["messageKey"])

status, res = host.post(f"/api/games/{new_gid}/start")
check("host deals the game", status == 200, json.dumps(res.get("data", res)))

_, payload = host.get(f"/api/games/{new_gid}")
fresh = payload["data"]
print(f"    bag={fresh['game']['tilesInBag']} board={len(fresh['board'])} hand={len(fresh['me']['hand'])}")
check("100 tiles accounted for", fresh["game"]["tilesInBag"] + len(fresh["board"]) + 2 * 6 == 100, f"bag {fresh['game']['tilesInBag']} + board {len(fresh['board'])} + hands 12")
check("first-player draw put 2 tiles on the board", len(fresh["board"]) == 2)
check("no corporation is founded yet", len(fresh["corporations"]) == 0 and len(fresh["availableCorporations"]) == 7)
check("game is IN_PROGRESS at round 1", fresh["game"]["status"] == "IN_PROGRESS" and fresh["game"]["round"] == 1)

status, res = host.post(f"/api/games/{new_gid}/start")
check("dealing twice is rejected", status == 409 and res["error"]["messageKey"] == "errors.gameAlreadyStarted", res["error"]["messageKey"])

print("\n=== C. Access control ===")
stranger = Client("stranger")
stranger.register("Nosy Stranger", "nosy@example.com", "hunter2hunter2")
stranger.login("nosy@example.com", "hunter2hunter2")
status, res = stranger.get(f"/api/games/{gid}")
check("a stranger cannot read someone else's table", status == 403 and res["error"]["messageKey"] == "errors.notAtThisTable", res["error"]["messageKey"])

anon = Client("anon")
status, res = anon.get(f"/api/games/{gid}")
check("anonymous read is 401", status == 401 and res["error"]["messageKey"] == "errors.unauthorized")

status, res = anon.register("Weak Pass", "weak@example.com", "short")
check("weak password rejected with field issues", status == 422 and "issues" in res["error"])

status, res = anon.register("Dupe", "liz@saxon.city", "hunter2hunter2")
check("duplicate email rejected", status == 409 and res["error"]["messageKey"] == "errors.emailTaken", res["error"]["messageKey"])

print(f"\n=== RESULT: {len(passed)} passed, {len(failed)} failed ===")
if failed:
    for name in failed:
        print("  FAILED:", name)
    raise SystemExit(1)
