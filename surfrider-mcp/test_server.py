import json
import sys
import threading
import unittest
from pathlib import Path

# Le site est dans un dossier frère : on le démarre pour de vrai, sur un port libre.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "surfrider-site"))
import app as site  # noqa: E402
import server  # noqa: E402


def call(name, arguments):
    resp = server.handle({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                          "params": {"name": name, "arguments": arguments}})
    return resp["result"]


def payload(res):
    return json.loads(res["content"][0]["text"])


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = site.make_server(0)
        port = cls.httpd.server_address[1]
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()
        server.SITE_URL = f"http://127.0.0.1:{port}"
        server.API_TOKEN = site.API_TOKEN

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def setUp(self):
        site.SESSIONS.clear()

    def test_initialize(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {}})
        self.assertEqual(resp["result"]["serverInfo"]["name"], "surfrider-mcp")
        self.assertIn("tools", resp["result"]["capabilities"])

    def test_notification_has_no_response(self):
        self.assertIsNone(server.handle({"jsonrpc": "2.0", "method": "notifications/initialized"}))

    def test_tools_list(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        names = {t["name"] for t in resp["result"]["tools"]}
        self.assertEqual(names, {"list_spots", "get_spot_conditions", "log_surf_session", "export_surfrider_report"})

    def test_list_spots(self):
        names = [s["nom"] for s in payload(call("list_spots", {}))["spots"]]
        self.assertIn("Hossegor-La Graviere", names)

    def test_partial_and_case_insensitive_spot_name(self):
        self.assertEqual(payload(call("get_spot_conditions", {"spot": "hossegor"}))["spot"], "Hossegor-La Graviere")

    def test_spot_conditions(self):
        res = call("get_spot_conditions", {"spot": "Lacanau-Océan"})
        self.assertFalse(res["isError"])
        self.assertEqual(payload(res)["zone"], "Gironde")

    def test_unknown_or_ambiguous_spot_is_tool_error(self):
        self.assertTrue(call("get_spot_conditions", {"spot": "Nulle part"})["isError"])
        self.assertTrue(call("get_spot_conditions", {"spot": "a"})["isError"])

    def test_log_session_is_visible_on_site_and_in_report(self):
        for args in (
            {"spot": "Hossegor", "duree_minutes": 90, "pratiquants": 12,
             "dechets_observes": 3, "produits_utilises": ["Crème solaire", "déodorant"]},
            {"spot": "Hossegor-La Graviere", "duree_minutes": 30, "pratiquants": 4,
             "dechets_observes": 1, "produits_utilises": ["crème solaire"]},
        ):
            res = call("log_surf_session", args)
            self.assertFalse(res["isError"], res["content"][0]["text"])
        self.assertEqual(len(site.SESSIONS), 2)  # données bien côté site
        report = payload(call("export_surfrider_report", {"zone": "Landes"}))
        self.assertEqual(report["nombre_sessions"], 2)
        self.assertEqual(report["duree_totale_minutes"], 120)
        self.assertEqual(report["dechets_observes_total"], 4)
        self.assertEqual(report["produits_utilises"]["crème solaire"], 2)
        self.assertEqual(report["moyenne_pratiquants"], 8.0)

    def test_rejects_bad_types_and_stores_nothing(self):
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": "90"})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": True})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": 0})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": 10,
                                                  "produits_utilises": "crème"})["isError"])
        self.assertEqual(site.SESSIONS, [])

    def test_wrong_token_is_refused(self):
        server.API_TOKEN = "mauvais"
        try:
            res = call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": 10})
            self.assertTrue(res["isError"])
            self.assertIn("jeton", res["content"][0]["text"])
        finally:
            server.API_TOKEN = site.API_TOKEN
        self.assertEqual(site.SESSIONS, [])

    def test_site_down_gives_readable_error(self):
        server.SITE_URL = "http://127.0.0.1:9"  # port fermé
        try:
            res = call("list_spots", {})
            self.assertTrue(res["isError"])
            self.assertIn("injoignable", res["content"][0]["text"])
        finally:
            server.SITE_URL = f"http://127.0.0.1:{self.httpd.server_address[1]}"

    def test_unknown_method(self):
        self.assertEqual(server.handle({"jsonrpc": "2.0", "id": 9, "method": "nope"})["error"]["code"], -32601)


if __name__ == "__main__":
    unittest.main()
