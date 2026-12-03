import json
import unittest

import server


def call(name, arguments):
    resp = server.handle({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                          "params": {"name": name, "arguments": arguments}})
    return resp["result"]


class ServerTests(unittest.TestCase):
    def setUp(self):
        server.SESSIONS.clear()

    def test_initialize(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {}})
        self.assertEqual(resp["result"]["serverInfo"]["name"], "surfrider-mcp")
        self.assertIn("tools", resp["result"]["capabilities"])

    def test_notification_has_no_response(self):
        self.assertIsNone(server.handle({"jsonrpc": "2.0", "method": "notifications/initialized"}))

    def test_tools_list(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        names = {t["name"] for t in resp["result"]["tools"]}
        self.assertEqual(names, {"get_spot_conditions", "log_surf_session", "export_surfrider_report"})

    def test_spot_conditions(self):
        res = call("get_spot_conditions", {"spot": "Lacanau-Océan"})
        self.assertFalse(res["isError"])
        data = json.loads(res["content"][0]["text"])
        self.assertEqual(data["zone"], "Gironde")

    def test_unknown_spot_is_tool_error(self):
        res = call("get_spot_conditions", {"spot": "Nulle part"})
        self.assertTrue(res["isError"])

    def test_log_session_then_report(self):
        call("log_surf_session", {"spot": "Hossegor-La Graviere", "duree_minutes": 90,
                                  "pratiquants": 12, "dechets_observes": 3,
                                  "produits_utilises": ["Crème solaire", "déodorant"]})
        call("log_surf_session", {"spot": "Hossegor-La Graviere", "duree_minutes": 30,
                                  "pratiquants": 4, "dechets_observes": 1,
                                  "produits_utilises": ["crème solaire"]})
        report = json.loads(call("export_surfrider_report", {"zone": "Landes"})["content"][0]["text"])
        self.assertEqual(report["nombre_sessions"], 2)
        self.assertEqual(report["duree_totale_minutes"], 120)
        self.assertEqual(report["dechets_observes_total"], 4)
        self.assertEqual(report["produits_utilises"]["crème solaire"], 2)
        self.assertEqual(report["moyenne_pratiquants"], 8.0)

    def test_rejects_bad_types(self):
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": "90"})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": True})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": 0})["isError"])
        self.assertTrue(call("log_surf_session", {"spot": "Lacanau-Océan", "duree_minutes": 10,
                                                  "produits_utilises": "crème"})["isError"])
        self.assertEqual(server.SESSIONS, [])

    def test_unknown_method(self):
        resp = server.handle({"jsonrpc": "2.0", "id": 9, "method": "nope"})
        self.assertEqual(resp["error"]["code"], -32601)


if __name__ == "__main__":
    unittest.main()
