"""Walk five consecutive turns and assert the round only ticks after every seat plays.

The walk joins the table mid-game, so it can start on any seat. Assertions are
written against where the round boundary actually falls, not against seat 0.
"""
import json
import urllib.error
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar

BASE = "http://localhost:3000"
NAMES = ["liz", "charlie", "courtney", "amanda"]


class C:
    def __init__(self):
        self.j = CookieJar()
        self.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.j))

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
                return x.status, json.loads(t) if t.strip().startswith(("{", "[")) else t
        except urllib.error.HTTPError as e:
            t = e.read().decode()
            return e.code, json.loads(t) if t.strip().startswith(("{", "[")) else t

    def login(self, email, pw):
        _, c = self.r("GET", "/api/auth/csrf")
        self.r("POST", "/api/auth/callback/credentials", form={
            "csrfToken": c["csrfToken"], "email": email, "password": pw,
            "redirect": "false", "json": "true"})


clients = {}
for name in NAMES:
    c = C()
    c.login(f"{name}@saxon.city", "acquire123")
    clients[name] = c

_, games = clients["liz"].r("GET", "/api/games")
gid = next(g["id"] for g in games["data"] if g["joinCode"] == "SAXON1")

ok = fail = 0
def check(label, cond, detail=""):
    global ok, fail
    print(f"  {'PASS' if cond else 'FAIL'}  {label}" + (f" — {detail}" if detail else ""))
    if cond: ok += 1
    else: fail += 1

rounds = []
for step in range(5):
    # whoever's turn it is takes a full turn
    holder = None
    for name, client in clients.items():
        _, p = client.r("GET", f"/api/games/{gid}")
        if p["data"]["me"]["isMyTurn"]:
            holder, state = name, p["data"]
            break
    rounds.append((state["game"]["round"], holder))
    client = clients[holder]

    playable = [t for t in state["me"]["hand"] if t["effect"] in ("NOTHING", "GROW")]
    if not playable:
        print(f"  (turn {step}: {holder} has only founding/merging tiles — stopping walk)")
        break
    tile = playable[0]
    s, res = client.r("POST", f"/api/games/{gid}/turns/place-tile", {"tile": tile["label"]})
    if s != 200:
        print(f"  (turn {step}: place failed {res})"); break
    client.r("POST", f"/api/games/{gid}/turns/skip-buying")
    s, res = client.r("POST", f"/api/games/{gid}/turns/draw-tile")
    if s != 200:
        print(f"  (turn {step}: draw failed {res})"); break

print("  round per turn:", rounds)
seq = [r for r, _ in rounds]
order = [h for _, h in rounds]

# The walk starts wherever the game already is, not necessarily at seat 0, so
# the round boundary can fall anywhere in the window. The rule is the same
# either way: the counter ticks by one exactly when play wraps back to seat 0
# and stays put on every other turn.
steps = [
    (order[i], seq[i] - seq[i - 1], 1 if order[i] == NAMES[0] else 0)
    for i in range(1, len(seq))
]
wrong = [f"{who}: +{got} want +{want}" for who, got, want in steps if got != want]
check("round ticks by one only when play wraps to the first seat", not wrong,
      "; ".join(wrong) or str(seq))
crossed = any(w for _, _, w in steps)
check("the window did cross a round boundary", crossed,
      "" if crossed else f"seats {order} never reached {NAMES[0]}")

start = NAMES.index(order[0])
expected = [NAMES[(start + i) % len(NAMES)] for i in range(len(order))]
check("play rotates through the seats to the left", order == expected, str(order))

print(f"\n=== {ok} passed, {fail} failed ===")
raise SystemExit(1 if fail else 0)
