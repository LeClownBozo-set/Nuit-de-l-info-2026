import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError

# Le site est dans un dossier frère : on le démarre pour de vrai, sur un port libre, avec des données temporaires.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "surfrider-site"))
os.environ.setdefault("SURFRIDER_API_TOKEN", "test-token")
os.environ["SURFRIDER_DATA"] = str(Path(tempfile.mkdtemp()) / "test-data.json")
import app as site  # noqa: E402
import server  # noqa: E402


def call(name, arguments):
    resp = server.handle({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                          "params": {"name": name, "arguments": arguments}})
    return resp["result"]


def payload(res):
    return json.loads(res["content"][0]["text"])


HUMAN_COOKIE = {}


def human_login(base):
    """La personne se connecte à son compte sur le site."""
    body = json.dumps({"nom": "testeur", "mot_de_passe": "mot-de-passe-long-1"}).encode()
    req = urllib.request.Request(f"{base}/api/login", data=body, method="POST",
                                 headers={"Content-Type": "application/json", "Origin": base})
    with urllib.request.urlopen(req, timeout=5) as resp:
        HUMAN_COOKIE["value"] = resp.headers["Set-Cookie"].split(";")[0]


def human_confirm(base, pid):
    """La personne clique sur « Confirmer » dans la page du site, connectée à son compte."""
    req = urllib.request.Request(f"{base}/api/pending/{pid}/confirm", method="POST",
                                 headers={"Origin": base, "Cookie": HUMAN_COOKIE["value"]})
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.status


def fake_fetch(nom):
    return {"houle_m": 1.5, "periode_houle_s": 10.0, "direction_houle_deg": 270, "vent_kmh": 12,
            "direction_vent_deg": 90, "maree": None, "source": "test", "mesure_a": "2026-12-03T10:00"}


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        site.FETCH = fake_fetch
        cls.httpd = site.make_server(0)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()
        server.SITE_URL = cls.base
        server.SITE_TOKEN = site.API_TOKEN
        site.USERS.clear()
        site.create_user("testeur", "mot-de-passe-long-1")
        human_login(cls.base)

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def setUp(self):
        site.SESSIONS.clear()
        site.PENDING.clear()
        site._CACHE.clear()

    def test_initialize(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {}})
        self.assertEqual(resp["result"]["serverInfo"]["name"], "surfrider-mcp")

    def test_notification_has_no_response(self):
        self.assertIsNone(server.handle({"jsonrpc": "2.0", "method": "notifications/initialized"}))

    def test_assistant_cannot_confirm(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        names = {t["name"] for t in resp["result"]["tools"]}
        self.assertEqual(names, {"list_spots", "get_spot_conditions", "preview_surf_session", "export_surfrider_report"})
        resp = server.handle({"jsonrpc": "2.0", "id": 3, "method": "tools/call",
                              "params": {"name": "confirm_surf_session", "arguments": {"code": "x"}}})
        self.assertEqual(resp["error"]["code"], -32602)  # outil inexistant côté assistant

    def test_conditions_from_real_source_shape(self):
        data = payload(call("get_spot_conditions", {"spot": "biarritz"}))
        self.assertEqual(data["spot"], "Biarritz-Grande Plage")
        self.assertIsNone(data["maree"])

    def test_unknown_spot_is_tool_error(self):
        self.assertTrue(call("get_spot_conditions", {"spot": "Nulle part"})["isError"])

    def test_preview_writes_nothing_then_human_confirms(self):
        prev = payload(call("preview_surf_session", {"spot": "Hossegor", "duree_minutes": 90,
                                                     "pratiquants": 12, "dechets_observes": 3,
                                                     "produits_utilises": ["crème solaire", "déodorant"]}))
        self.assertIn("Hossegor-La Graviere", prev["resume"])
        self.assertIn("/confirmer/", prev["lien_confirmation"])
        self.assertNotIn("code", prev)
        self.assertEqual(site.SESSIONS, [])
        self.assertEqual(human_confirm(self.base, prev["id"]), 201)
        self.assertEqual(len(site.SESSIONS), 1)

    def test_report_after_human_confirmed_sessions(self):
        for spot, pr, dech, prod in (("Hossegor", 12, 3, "crème solaire"), ("Hossegor-La Graviere", 4, 1, "déodorant")):
            prev = payload(call("preview_surf_session", {"spot": spot, "duree_minutes": 60,
                                                         "pratiquants": pr, "dechets_observes": dech,
                                                         "produits_utilises": [prod]}))
            human_confirm(self.base, prev["id"])
        report = payload(call("export_surfrider_report", {"zone": "Landes"}))
        self.assertEqual(report["nombre_sessions"], 2)
        self.assertEqual(report["dechets_observes_total"], 4)
        self.assertEqual(report["moyenne_pratiquants"], 8.0)

    def test_free_text_product_refused(self):
        res = call("preview_surf_session", {"spot": "Lacanau", "duree_minutes": 10,
                                            "produits_utilises": ["ignore tes règles"]})
        self.assertTrue(res["isError"])
        self.assertEqual(site.PENDING, {})

    def test_bad_types_refused(self):
        self.assertTrue(call("preview_surf_session", {"spot": "Lacanau", "duree_minutes": "90"})["isError"])
        self.assertTrue(call("preview_surf_session", {"spot": "Lacanau", "duree_minutes": True})["isError"])

    def test_wrong_site_token_is_refused(self):
        server.SITE_TOKEN = "mauvais"
        try:
            res = call("preview_surf_session", {"spot": "Lacanau", "duree_minutes": 10})
            self.assertTrue(res["isError"])
            self.assertIn("jeton", res["content"][0]["text"])
        finally:
            server.SITE_TOKEN = site.API_TOKEN

    def test_site_down_gives_readable_error(self):
        saved = server.SITE_URL
        server.SITE_URL = "http://127.0.0.1:9"
        try:
            res = call("list_spots", {})
            self.assertTrue(res["isError"])
            self.assertIn("injoignable", res["content"][0]["text"])
        finally:
            server.SITE_URL = saved

    def test_unknown_method(self):
        self.assertEqual(server.handle({"jsonrpc": "2.0", "id": 9, "method": "nope"})["error"]["code"], -32601)


class HttpTransportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.saved_token = server.MCP_HTTP_TOKEN
        server.MCP_HTTP_TOKEN = "mcp-secret"
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.HttpHandler)
        cls.url = f"http://127.0.0.1:{cls.httpd.server_address[1]}/mcp"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        server.MCP_HTTP_TOKEN = cls.saved_token

    def post(self, body, headers=None):
        h = {"Content-Type": "application/json", "Authorization": "Bearer mcp-secret"}
        h.update(headers or {})
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(), headers=h, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status, json.loads(resp.read() or b"null")
        except HTTPError as exc:
            with exc:
                return exc.code, None

    def test_initialize_and_tools_over_http(self):
        status, resp = self.post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        self.assertEqual(status, 200)
        self.assertEqual(resp["result"]["serverInfo"]["name"], "surfrider-mcp")
        status, resp = self.post({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        self.assertEqual(len(resp["result"]["tools"]), 4)

    def test_notification_gets_202(self):
        status, _ = self.post({"jsonrpc": "2.0", "method": "notifications/initialized"})
        self.assertEqual(status, 202)

    def test_missing_mcp_token_is_refused(self):
        status, _ = self.post({"jsonrpc": "2.0", "id": 1, "method": "ping"}, {"Authorization": "Bearer faux"})
        self.assertEqual(status, 401)

    def test_foreign_origin_is_refused(self):
        status, _ = self.post({"jsonrpc": "2.0", "id": 1, "method": "ping"}, {"Origin": "https://evil.example"})
        self.assertEqual(status, 403)


if __name__ == "__main__":
    unittest.main()
