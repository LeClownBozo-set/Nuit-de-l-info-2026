"""Site Surfrider minimal : page publique + API JSON utilisée par le serveur MCP.

Bibliothèque standard uniquement.
- Conditions réelles : Open-Meteo (houle, vent). La marée n'est pas fournie par cette source.
- Écriture en deux temps : prévisualisation (code de confirmation) puis validation.
- Sessions en mémoire.
shortcut: sessions non persistées, cache de conditions en mémoire, une seule clé API partagée, brancher une base et des comptes ensuite.
"""

import hmac
import json
import os
import secrets
import time
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.parse import unquote, urlparse, parse_qs

HERE = Path(__file__).parent
API_TOKEN = os.environ.get("SURFRIDER_API_TOKEN", "")

SPOT_ZONES = {
    "Hossegor-La Graviere": "Landes",
    "Lacanau-Océan": "Gironde",
    "Biarritz-Grande Plage": "Pays basque",
}
# Coordonnées approximatives des spots, utilisées pour interroger Open-Meteo.
SPOT_COORDS = {
    "Hossegor-La Graviere": (43.67, -1.44),
    "Lacanau-Océan": (45.00, -1.20),
    "Biarritz-Grande Plage": (43.48, -1.56),
}
PRODUITS_AUTORISES = {"crème solaire", "déodorant", "parfum", "maquillage", "essence", "autre"}
CODE_TTL_S = 300
CACHE_TTL_S = 600

SESSIONS = []
PENDING = {}   # code -> (données de session, expiration)
_CACHE = {}    # nom du spot -> (horodatage, conditions)


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def _fetch_json(url):
    try:
        with urllib.request.urlopen(url, timeout=8) as resp:
            return json.loads(resp.read())
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ApiError(503, f"source de conditions indisponible : {exc}")


def fetch_live(nom):
    """Houle (Open-Meteo marine) et vent (Open-Meteo prévision). Pas de marée dans cette source."""
    lat, lon = SPOT_COORDS[nom]
    marine = _fetch_json(f"https://marine-api.open-meteo.com/v1/marine?latitude={lat}&longitude={lon}"
                         "&current=wave_height,wave_period,wave_direction&timezone=auto")["current"]
    meteo = _fetch_json(f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
                        "&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto")["current"]
    return {
        "houle_m": marine["wave_height"],
        "periode_houle_s": marine["wave_period"],
        "direction_houle_deg": marine["wave_direction"],
        "vent_kmh": meteo["wind_speed_10m"],
        "direction_vent_deg": meteo["wind_direction_10m"],
        "maree": None,
        "source": "Open-Meteo (marine et prévision)",
        "mesure_a": marine["time"],
    }


# Remplaçable dans les tests.
FETCH = fetch_live


def get_conditions(nom):
    now = time.time()
    if nom in _CACHE and now - _CACHE[nom][0] < CACHE_TTL_S:
        return _CACHE[nom][1]
    data = FETCH(nom)
    _CACHE[nom] = (now, data)
    return data


def resolve_spot(name):
    """Nom exact, puis insensible à la casse, puis fragment unique."""
    if not isinstance(name, str) or not name.strip() or len(name) > 100:
        raise ApiError(400, "'spot' doit être une chaîne non vide de 100 caractères au plus")
    name = name.strip()
    if name in SPOT_ZONES:
        return name
    needle = name.casefold()
    matches = [s for s in SPOT_ZONES if s.casefold() == needle] or [s for s in SPOT_ZONES if needle in s.casefold()]
    if len(matches) == 1:
        return matches[0]
    raise ApiError(404, f"spot inconnu ou ambigu : {name}. Spots disponibles : {', '.join(SPOT_ZONES)}")


def _int(data, key, minimum, maximum, default=0):
    value = data.get(key, default)
    if value is None or isinstance(value, bool) or not isinstance(value, int) or not minimum <= value <= maximum:
        raise ApiError(400, f"'{key}' doit être un entier entre {minimum} et {maximum}")
    return value


def validate_session(data):
    if not isinstance(data, dict):
        raise ApiError(400, "corps JSON attendu")
    spot = resolve_spot(data.get("spot"))
    produits_bruts = data.get("produits_utilises", [])
    if not isinstance(produits_bruts, list) or len(produits_bruts) > 10:
        raise ApiError(400, "'produits_utilises' doit être une liste de 10 éléments au plus")
    produits = []
    for p in produits_bruts:
        norm = p.strip().casefold() if isinstance(p, str) else ""
        if norm not in PRODUITS_AUTORISES:
            raise ApiError(400, f"produit non autorisé : {str(p)[:40]!r}. Choix : {', '.join(sorted(PRODUITS_AUTORISES))}")
        produits.append(norm)
    return {
        "spot": spot,
        "zone": SPOT_ZONES[spot],
        "duree_minutes": _int(data, "duree_minutes", 1, 1440, default=None),
        "baigneurs": _int(data, "baigneurs", 0, 500),
        "pratiquants": _int(data, "pratiquants", 0, 500),
        "bateaux": _int(data, "bateaux", 0, 500),
        "dechets_observes": _int(data, "dechets_observes", 0, 500),
        "produits_utilises": produits,
    }


def resume(s):
    produits = ", ".join(s["produits_utilises"]) or "aucun"
    return (f"{s['spot']} ({s['zone']}) : {s['duree_minutes']} min, {s['pratiquants']} pratiquants, "
            f"{s['baigneurs']} baigneurs, {s['bateaux']} bateaux, {s['dechets_observes']} déchets, produits : {produits}")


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
            return 200, {"spots": [{"nom": s, "zone": z} for s, z in SPOT_ZONES.items()]}, None
        if path.startswith("/api/spots/") and path.endswith("/conditions"):
            spot = resolve_spot(unquote(path[len("/api/spots/"):-len("/conditions")]))
            conditions = get_conditions(spot)
            dechets = sum(s["dechets_observes"] for s in SESSIONS if s["spot"] == spot)
            return 200, {"spot": spot, "zone": SPOT_ZONES[spot], **conditions, "dechets_signales_total": dechets}, None
        if path == "/api/sessions":
            return 200, {"sessions": SESSIONS}, None
        if path == "/api/report":
            zone = query.get("zone", [""])[0].strip()
            if not zone or len(zone) > 100:
                raise ApiError(400, "paramètre 'zone' requis (100 caractères au plus)")
            return 200, report(zone), None
        raise ApiError(404, "route inconnue")

    def _authorized(self):
        expected = f"Bearer {API_TOKEN}"
        return hmac.compare_digest(self.headers.get("Authorization", ""), expected)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length > 16_384:
            raise ApiError(413, "corps trop volumineux")
        try:
            return json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            raise ApiError(400, "JSON invalide")

    def _route_post(self, url):
        path = url.path
        if path not in ("/api/sessions/preview", "/api/sessions/confirm"):
            raise ApiError(404, "route inconnue")
        if not self._authorized():
            raise ApiError(401, "jeton API manquant ou invalide")
        data = self._read_json()
        if path == "/api/sessions/preview":
            session = validate_session(data)
            code = secrets.token_urlsafe(8)
            PENDING[code] = (session, time.time() + CODE_TTL_S)
            return 200, {"code": code, "resume": resume(session), "expire_dans_s": CODE_TTL_S,
                         "instruction": "Montrer ce résumé à la personne et ne confirmer qu'après son accord explicite."}, None
        code = data.get("code") if isinstance(data, dict) else None
        if not isinstance(code, str) or code not in PENDING:
            raise ApiError(404, "code de confirmation inconnu ou déjà utilisé")
        session, expire = PENDING.pop(code)
        if time.time() > expire:
            raise ApiError(410, "code expiré, refaire la prévisualisation")
        session = {"id": len(SESSIONS) + 1,
                   "date": datetime.now(timezone.utc).isoformat(timespec="minutes"), **session}
        SESSIONS.append(session)
        return 201, {"enregistree": True, "session": session}, None

    def _dispatch(self, fn):
        try:
            status, payload, content_type = fn()
        except ApiError as exc:
            self._send(exc.status, {"error": str(exc)})
            return
        if content_type:
            self._send(status, payload, content_type)
        else:
            self._send(status, payload)

    def do_GET(self):
        self._dispatch(lambda: self._route_get(urlparse(self.path)))

    def do_POST(self):
        self._dispatch(lambda: self._route_post(urlparse(self.path)))

    def log_message(self, fmt, *args):
        pass


def make_server(port=0, host="127.0.0.1"):
    if not API_TOKEN:
        raise RuntimeError("définir SURFRIDER_API_TOKEN avant de lancer le site")
    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    server = make_server(port)
    print(f"Site Surfrider sur http://127.0.0.1:{server.server_address[1]}")
    server.serve_forever()
