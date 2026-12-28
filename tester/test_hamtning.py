"""Kör: python3 tester/test_hamtning.py  -  provar hämtningen mot en låtsasserver med källornas format."""
import http.server, importlib.util, json, os, re, subprocess, sys, tempfile, threading, urllib.parse
HAR = os.path.dirname(os.path.abspath(__file__))
SKRIPT = os.path.join(HAR, "..", "skript", "hamta_data.py")
spec = importlib.util.spec_from_file_location("h", SKRIPT); h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)

LAG = """Jordabalk (1970:994)\r\n\r\nSFS nr:  1970:994\r\nÄndrad:  t.o.m. SFS 2026:1498\r\n\r\n\r\n1 kap. Fastighet\r\n\r\n1 § Text som hänvisar till\r\n2 kap. 7 § här.\r\n\r\n1 a § Text.\r\n2 § Tätt inpå utan tom rad.\r\n\r\n39 § har upphävts genom lag (1984:678).\r\n\r\n10 Kap. Bostadsarrende\r\n\r\n1 § A.\r\n\r\n2 § B enligt\r\n1 § första stycket.\r\n\r\n/Kapitlet upphör att gälla U:2027-01-01/\r\n11 kap. Om annat\r\n\r\n1 § C.\r\n\r\nÖvergångsbestämmelser\r\n\r\n12 kap. Ska inte med\r\n\r\n1 § D.\r\n"""
assert h.tolka_lag(LAG) == ("1:1,1a,2,39;10:1,2;11:1", "1:39", ""), h.tolka_lag(LAG)
assert h.tolka_lag("X\nUpphävd: 2018-07-01\n\n1 § A.\n\n2 § B.\n\n3 § C.\n") == ("1-3", "", "2018-07-01")
assert h.talintervall([3, 1, 2, 7]) == "1-3,7"

def post(i):
    return {"gruppKorrelationsnummer": f"g{i}", "domstol": {"domstolKod": "HDO"}, "typ": "PREJUDIKAT", "avgorandedatum": f"2026-01-{i % 28 + 1:02d}", "benamning": "”Fall”",
            "malNummerLista": [f"T {i}-25"], "referatNummerLista": [f"NJA 2020 s. {i + 1}", f"NJA 2020:{i + 1}"], "sammanfattning": "Text </script> " + str(i),
            "rattsomradeLista": [], "nyckelordLista": [], "lagrumLista": [{"referens": "x", "sfsNummer": "1970:994"}]}
class S(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query))
        if "publiceringar" in u.path:
            p = int(q["page"]); ut = json.dumps([post(i) for i in range(p * 100, min(p * 100 + 100, 230))])
        elif "dokumentlista" in u.path:
            alla = [{"beteckning": f"{q['rm']}:{n}", "titel": f"Lag ({q['rm']}:{n})\n", "undertitel": "t.o.m. SFS 2020:1", "sokdata": {"statusrad": "Författningen är upphävd" if n == 1 else ""}} for n in range(1, 251)] if q["rm"] == "1970" else []
            alla += [{"beteckning": "1970:994", "titel": "Jordabalk (1970:994)", "undertitel": "", "sokdata": None}] if q["rm"] == "1970" else []
            p = int(q["p"]); bit = alla[(p - 1) * 200:p * 200]; d = {"@sidor": str(-(-len(alla) // 200))}
            if bit: d["dokument"] = bit
            ut = json.dumps({"dokumentlista": d})
        else: ut = LAG
        b = ut.encode(); self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), S); threading.Thread(target=srv.serve_forever, daemon=True).start()
bas = f"http://127.0.0.1:{srv.server_port}"
with tempfile.TemporaryDirectory() as t:
    os.makedirs(t + "/skript"); os.makedirs(t + "/data"); open(t + "/skript/hamta_data.py", "w").write(open(SKRIPT).read())
    env = {**os.environ, "RIKSDAGEN": bas, "DOMSTOL": bas, "PAUS": "0", "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1"}
    r = subprocess.run([sys.executable, t + "/skript/hamta_data.py"], env=env, capture_output=True, text=True)
    assert r.returncode and not os.listdir(t + "/data"), "ofullständiga svar ska inte skrivas"
    r = subprocess.run([sys.executable, t + "/skript/hamta_data.py"], env={**env, "MINST": "100"}, capture_output=True, text=True); assert r.returncode == 0, r.stderr
    las = lambda f: json.loads(re.sub(r"^//.*\n", "", open(f"{t}/data/{f}").read()).split(" = ", 1)[1].rstrip(";\n").replace("<\\/", "</"))
    L, R, A = las("lagar.js"), las("rattsfall.js"), las("avgoranden.js")
    assert len(L["lagar"]) == 251 and L["lagar"]["1970:1"][2] == "ja" and L["lagar"]["1970:994"][3].startswith("1:1,1a")
    assert R["serier"]["NJA s"]["2020"] == "1-230" and len(A["poster"]) == 230 and A["poster"][0]["namn"] == "Fall"
    assert "</script" not in open(t + "/data/avgoranden.js").read()
print("Hämtningen fungerar mot låtsasservern")
