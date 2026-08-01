"""Walk four consecutive turns and assert the round only ticks after every seat plays."""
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
check("round is constant across four consecutive turns", len(set(seq[:4])) == 1, str(seq[:4]))
if len(seq) >= 5:
    check("round ticks by exactly 1 after every seat has played",
          seq[4] == seq[0] + 1, str(seq))
order = [h for _, h in rounds]
start = NAMES.index(order[0])
expected = [NAMES[(start + i) % len(NAMES)] for i in range(len(order))]
check("play rotates through the seats to the left", order == expected, str(order))

print(f"\n=== {ok} passed, {fail} failed ===")
raise SystemExit(1 if fail else 0)
