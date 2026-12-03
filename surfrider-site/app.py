"""Site Surfrider minimal : page publique + API JSON utilisée par le serveur MCP.

Bibliothèque standard uniquement. Les données sont en mémoire (démo).
shortcut: données de spots fictives, sessions non persistées, conditions simulées, brancher une vraie API houle/marée et une base.
"""

import json
import os
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse, parse_qs

HERE = Path(__file__).parent
API_TOKEN = os.environ.get("SURFRIDER_API_TOKEN", "demo-token")

SPOTS = {
    "Hossegor-La Graviere": {"zone": "Landes", "houle_m": 1.8, "maree": "montante", "vent_kmh": 14, "signalements": ["déchets plastiques"]},
    "Lacanau-Océan": {"zone": "Gironde", "houle_m": 1.2, "maree": "descendante", "vent_kmh": 22, "signalements": []},
    "Biarritz-Grande Plage": {"zone": "Pays basque", "houle_m": 2.1, "maree": "basse", "vent_kmh": 18, "signalements": ["pollution bactérienne possible"]},
}
SESSIONS = []


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def resolve_spot(name):
    """Nom exact, puis insensible à la casse, puis fragment unique."""
    if not isinstance(name, str) or not name.strip():
        raise ApiError(400, "'spot' doit être une chaîne non vide")
    name = name.strip()
    if name in SPOTS:
        return name
    needle = name.casefold()
    matches = [s for s in SPOTS if s.casefold() == needle] or [s for s in SPOTS if needle in s.casefold()]
    if len(matches) == 1:
        return matches[0]
    raise ApiError(404, f"spot inconnu ou ambigu : {name}. Spots disponibles : {', '.join(SPOTS)}")


def _int(data, key, minimum=0, default=0):
    value = data.get(key, default)
    if value is None or isinstance(value, bool) or not isinstance(value, int) or value < minimum:
        raise ApiError(400, f"'{key}' doit être un entier >= {minimum}")
    return value


def validate_session(data):
    if not isinstance(data, dict):
        raise ApiError(400, "corps JSON attendu")
    spot = resolve_spot(data.get("spot"))
    produits = data.get("produits_utilises", [])
    if not isinstance(produits, list) or not all(isinstance(p, str) for p in produits):
        raise ApiError(400, "'produits_utilises' doit être une liste de chaînes")
    return {
        "id": len(SESSIONS) + 1,
        "spot": spot,
        "zone": SPOTS[spot]["zone"],
        "date": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "duree_minutes": _int(data, "duree_minutes", minimum=1, default=None),
        "baigneurs": _int(data, "baigneurs"),
        "pratiquants": _int(data, "pratiquants"),
        "bateaux": _int(data, "bateaux"),
        "dechets_observes": _int(data, "dechets_observes"),
        "produits_utilises": [p.strip().lower() for p in produits if p.strip()],
    }


def report(zone):
    sessions = [s for s in SESSIONS if s["zone"].casefold() == zone.casefold()]
    produits = {}
    for s in sessions:
        for p in s["produits_utilises"]:
            produits[p] = produits.get(p, 0) + 1
    n = len(sessions)
    return {
        "zone": zone,
        "nombre_sessions": n,
        "duree_totale_minutes": sum(s["duree_minutes"] for s in sessions),
        "moyenne_pratiquants": round(sum(s["pratiquants"] for s in sessions) / n, 1) if n else 0,
        "dechets_observes_total": sum(s["dechets_observes"] for s in sessions),
        "produits_utilises": produits,
    }


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, content_type="application/json; charset=utf-8"):
        body = payload.encode() if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _route_get(self, url):
        path, query = url.path, parse_qs(url.query)
        if path == "/":
            return 200, (HERE / "index.html").read_text(encoding="utf-8"), "text/html; charset=utf-8"
        if path == "/api/spots":
            return 200, {"spots": [{"nom": s, "zone": d["zone"]} for s, d in SPOTS.items()]}, None
        if path.startswith("/api/spots/") and path.endswith("/conditions"):
            name = unquote(path[len("/api/spots/"):-len("/conditions")])
            spot = resolve_spot(name)
            return 200, {"spot": spot, **SPOTS[spot]}, None
        if path == "/api/sessions":
            return 200, {"sessions": SESSIONS}, None
        if path == "/api/report":
            zone = query.get("zone", [""])[0].strip()
            if not zone:
                raise ApiError(400, "paramètre 'zone' requis")
            return 200, report(zone), None
        raise ApiError(404, "route inconnue")

    def _authorized(self):
        return self.headers.get("Authorization") == f"Bearer {API_TOKEN}"

    def do_GET(self):
        self._dispatch(lambda: self._route_get(urlparse(self.path)))

    def do_POST(self):
        def run():
            if urlparse(self.path).path != "/api/sessions":
                raise ApiError(404, "route inconnue")
            if not self._authorized():
                raise ApiError(401, "jeton API manquant ou invalide")
            length = int(self.headers.get("Content-Length", 0))
            try:
                data = json.loads(self.rfile.read(length) or b"{}")
            except json.JSONDecodeError:
                raise ApiError(400, "JSON invalide")
            session = validate_session(data)
            SESSIONS.append(session)
            return 201, {"enregistree": True, "session": session}, None
        self._dispatch(run)

    def _dispatch(self, fn):
        try:
            result = fn()
        except ApiError as exc:
            self._send(exc.status, {"error": str(exc)})
            return
        status, payload, content_type = result
        if content_type:
            self._send(status, payload, content_type)
        else:
            self._send(status, payload)

    def log_message(self, fmt, *args):
        pass  # silence les logs par défaut


def make_server(port=0, host="127.0.0.1"):
    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    server = make_server(port)
    print(f"Site Surfrider sur http://127.0.0.1:{server.server_address[1]}")
    server.serve_forever()
