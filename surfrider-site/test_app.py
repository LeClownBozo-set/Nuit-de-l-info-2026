import json
import threading
import unittest
import urllib.request
from urllib.error import HTTPError

import app


class SiteApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = app.make_server(0)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def setUp(self):
        app.SESSIONS.clear()

    def request(self, method, path, body=None, token=app.API_TOKEN):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, method=method, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                return resp.status, resp.read()
        except HTTPError as exc:
            with exc:
                return exc.code, exc.read()

    def test_home_page(self):
        status, body = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn(b"Suivi des spots", body)

    def test_spots_and_conditions(self):
        status, body = self.request("GET", "/api/spots")
        self.assertEqual(status, 200)
        self.assertIn("Lacanau-Océan", [s["nom"] for s in json.loads(body)["spots"]])
        status, body = self.request("GET", "/api/spots/Biarritz/conditions")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["zone"], "Pays basque")

    def test_post_session_then_listed(self):
        status, body = self.request("POST", "/api/sessions",
                                    {"spot": "Lacanau", "duree_minutes": 45, "produits_utilises": ["Crème solaire"]})
        self.assertEqual(status, 201)
        status, body = self.request("GET", "/api/sessions")
        session = json.loads(body)["sessions"][0]
        self.assertEqual(session["zone"], "Gironde")
        self.assertEqual(session["pratiquants"], 0)  # champ optionnel absent -> 0
        self.assertEqual(session["produits_utilises"], ["crème solaire"])

    def test_post_requires_token(self):
        status, _ = self.request("POST", "/api/sessions", {"spot": "Lacanau", "duree_minutes": 10}, token=None)
        self.assertEqual(status, 401)
        self.assertEqual(app.SESSIONS, [])

    def test_post_rejects_invalid_body(self):
        status, _ = self.request("POST", "/api/sessions", {"spot": "Lacanau"})  # durée manquante
        self.assertEqual(status, 400)
        status, _ = self.request("POST", "/api/sessions", {"spot": "Lacanau", "duree_minutes": 10, "baigneurs": -1})
        self.assertEqual(status, 400)
        self.assertEqual(app.SESSIONS, [])

    def test_report_requires_zone(self):
        status, _ = self.request("GET", "/api/report")
        self.assertEqual(status, 400)
        status, body = self.request("GET", "/api/report?zone=Landes")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["nombre_sessions"], 0)


if __name__ == "__main__":
    unittest.main()
