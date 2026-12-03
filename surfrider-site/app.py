"""Site Surfrider minimal : page publique, comptes, confirmation, API JSON pour le serveur MCP.

Bibliothèque standard uniquement.
- Conditions réelles : Open-Meteo (houle, vent). Marée : non disponible (voir fetch_tide).
- Préparation d'une session : API, jeton partagé (serveur MCP). N'enregistre rien.
- Confirmation : seule une personne connectée à un compte peut confirmer ou annuler,
  depuis la page du site. Le jeton MCP ne suffit pas.
- Persistance : fichier JSON (SURFRIDER_DATA, par défaut data.json), écriture atomique.
shortcut: pas de limitation des tentatives de connexion, sessions de connexion en mémoire, un seul rôle, brancher une base et une vraie gestion des comptes ensuite.
"""

import getpass
import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import tempfile
import time
import urllib.request
from datetime import datetime, timezone
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.parse import quote, unquote, urlparse, parse_qs
from zoneinfo import ZoneInfo

HERE = Path(__file__).parent
API_TOKEN = os.environ.get("SURFRIDER_API_TOKEN", "")
DATA_FILE = Path(os.environ.get("SURFRIDER_DATA", HERE / "data.json"))
# Mettre SURFRIDER_HTTPS=1 derrière un reverse proxy en HTTPS : le cookie devient Secure.
SECURE_COOKIE = os.environ.get("SURFRIDER_HTTPS") == "1"

SPOT_ZONES = {
    "Hossegor-La Graviere": "Landes",
    "Lacanau-Océan": "Gironde",
    "Biarritz-Grande Plage": "Pays basque",
}
# Coordonnées approximatives des spots, utilisées pour interroger les sources de conditions.
SPOT_COORDS = {
    "Hossegor-La Graviere": (43.67, -1.44),
    "Lacanau-Océan": (45.00, -1.20),
    "Biarritz-Grande Plage": (43.48, -1.56),
}
PRODUITS_AUTORISES = {"crème solaire", "déodorant", "parfum", "maquillage", "essence", "autre"}
CONFIRMATION_TTL_S = 900
CONNEXION_TTL_S = 8 * 3600
CACHE_TTL_S = 600
COOKIE = "surfrider_session"
PBKDF2_ITERATIONS = 200_000

SESSIONS = []
PENDING = {}   # id -> {"session": {...}, "expire": horodatage}
USERS = {}     # nom -> {"salt": hex, "hash": hex}
LOGINS = {}    # jeton de session -> {"user": nom, "expire": horodatage}
FAILED_LOGINS = {}  # nom -> {"n": échecs, "jusqua": horodatage de fin de verrou}
MAX_ESSAIS_LOGIN = 5
VERROU_LOGIN_S = 300
_CACHE = {}    # nom du spot -> (horodatage, conditions)


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


# ---------- persistance ----------

def load():
    if not DATA_FILE.exists():
        return
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    SESSIONS[:] = data.get("sessions", [])
    PENDING.clear()
    PENDING.update(data.get("pending", {}))
    USERS.clear()
    USERS.update(data.get("users", {}))


def save():
    """Écriture atomique : un fichier temporaire puis remplacement."""
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=DATA_FILE.parent, prefix=".data-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump({"sessions": SESSIONS, "pending": PENDING, "users": USERS}, f, ensure_ascii=False, indent=2)
    os.replace(tmp, DATA_FILE)


# ---------- comptes ----------

def _hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS).hex()


def create_user(nom, password):
    if not re.fullmatch(r"[a-z0-9_-]{3,32}", nom or ""):
        raise ValueError("nom : 3 à 32 caractères, minuscules, chiffres, - ou _")
    if len(password) < 12:
        raise ValueError("mot de passe : 12 caractères minimum")
    if nom in USERS:
        raise ValueError("ce compte existe déjà")
    salt = os.urandom(16)
    USERS[nom] = {"salt": salt.hex(), "hash": _hash(password, salt)}
    save()


def verify_login(nom, password):
    user = USERS.get(nom) if isinstance(nom, str) else None
    if user is None or not isinstance(password, str):
        return False
    return hmac.compare_digest(_hash(password, bytes.fromhex(user["salt"])), user["hash"])


# ---------- conditions ----------

def _fetch_json(url):
    try:
        with urllib.request.urlopen(url, timeout=8) as resp:
            return json.loads(resp.read())
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ApiError(503, f"source indisponible : {type(exc).__name__}")


def fetch_live(nom):
    """Houle et vent : Open-Meteo. Marée : voir fetch_tide."""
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
        "maree": fetch_tide(nom),
        "source": "Open-Meteo (marine et prévision)",
        "mesure_a": marine["time"],
    }


TIDE_URL = "https://www.worldtides.info/api/v3?extremes&lat={lat}&lon={lon}&length=172800&key={key}"
TIDE_TYPES = {"High": "haute", "Low": "basse"}


def fetch_tide(nom):
    """Quatre prochaines marées hautes et basses (WorldTides). Ne lève jamais : en cas d'échec, renvoie « indisponible »."""
    key = os.environ.get("SURFRIDER_TIDE_API_KEY", "")
    if not key:
        return {"indisponible": "clé SURFRIDER_TIDE_API_KEY non définie"}
    lat, lon = SPOT_COORDS[nom]
    try:
        data = _fetch_json(TIDE_URL.format(lat=lat, lon=lon, key=quote(key)))
    except ApiError:
        return {"indisponible": "fournisseur de marées injoignable"}
    if data.get("status") != 200 or not isinstance(data.get("extremes"), list):
        return {"indisponible": "réponse inattendue du fournisseur de marées"}
    paris = ZoneInfo("Europe/Paris")
    try:
        prochaines = []
        for e in data["extremes"][:4]:
            heure = datetime.strptime(e["date"], "%Y-%m-%dT%H:%M%z").astimezone(paris)
            prochaines.append({"type": TIDE_TYPES.get(e["type"], e["type"]),
                               "heure": heure.strftime("%d/%m %H:%M"),
                               "hauteur_m": float(e["height"])})
    except (KeyError, TypeError, ValueError):
        return {"indisponible": "réponse inattendue du fournisseur de marées"}
    return {"prochaines": prochaines, "source": "WorldTides"}


# Remplaçable dans les tests.
FETCH = fetch_live


def get_conditions(nom):
    now = time.time()
    if nom in _CACHE and now - _CACHE[nom][0] < CACHE_TTL_S:
        return _CACHE[nom][1]
    data = FETCH(nom)
    _CACHE[nom] = (now, data)
    return data


# ---------- validation ----------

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


# ---------- HTTP ----------

class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, content_type="application/json; charset=utf-8"):
        body = payload.encode() if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        for name, value in self._extra_headers:
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def _page(self, name):
        return 200, (HERE / name).read_text(encoding="utf-8"), "text/html; charset=utf-8"

    def _current_user(self):
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        jar = SimpleCookie()
        try:
            jar.load(raw)
        except CookieError:
            return None
        morsel = jar.get(COOKIE)
        if morsel is None:
            return None
        entry = LOGINS.get(morsel.value)
        if entry is None or time.time() > entry["expire"]:
            LOGINS.pop(morsel.value, None)
            return None
        return entry["user"]

    def _require_user(self):
        user = self._current_user()
        if user is None:
            raise ApiError(401, "connexion requise")
        return user

    def _check_origin(self):
        scheme = "https" if SECURE_COOKIE else "http"
        origin = self.headers.get("Origin")
        if origin and origin != f"{scheme}://{self.headers.get('Host', '')}":
            raise ApiError(403, "origine refusée")

    def _pending_entry(self, pid):
        entry = PENDING.get(pid)
        if entry is None:
            raise ApiError(404, "confirmation inconnue ou déjà traitée")
        if time.time() > entry["expire"]:
            PENDING.pop(pid, None)
            save()
            raise ApiError(410, "confirmation expirée, refaire la préparation")
        return entry

    def _route_get(self, url):
        path, query = url.path, parse_qs(url.query)
        if path == "/":
            return self._page("index.html")
        if path == "/connexion":
            return self._page("connexion.html")
        if path == "/style.css":
            return 200, (HERE / "style.css").read_text(encoding="utf-8"), "text/css; charset=utf-8"
        if path.startswith("/confirmer/"):
            return self._page("confirmer.html")
        if path == "/api/spots":
            return 200, {"spots": [{"nom": s, "zone": z} for s, z in SPOT_ZONES.items()]}, None
        if path.startswith("/api/spots/") and path.endswith("/conditions"):
            spot = resolve_spot(unquote(path[len("/api/spots/"):-len("/conditions")]))
            conditions = get_conditions(spot)
            dechets = sum(s["dechets_observes"] for s in SESSIONS if s["spot"] == spot)
            return 200, {"spot": spot, "zone": SPOT_ZONES[spot], **conditions, "dechets_signales_total": dechets}, None
        if path.startswith("/api/pending/"):
            self._require_user()
            pid = unquote(path[len("/api/pending/"):])
            entry = self._pending_entry(pid)
            return 200, {"id": pid, "resume": resume(entry["session"]),
                         "expire_dans_s": int(entry["expire"] - time.time())}, None
        if path == "/api/sessions":
            return 200, {"sessions": SESSIONS}, None
        if path == "/api/report":
            zone = query.get("zone", [""])[0].strip()
            if not zone or len(zone) > 100:
                raise ApiError(400, "paramètre 'zone' requis (100 caractères au plus)")
            return 200, report(zone), None
        raise ApiError(404, "route inconnue")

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
        # Préparation : clients qui ont le jeton (serveur MCP). N'écrit aucune session.
        if path == "/api/sessions/preview":
            if not hmac.compare_digest(self.headers.get("Authorization", ""), f"Bearer {API_TOKEN}"):
                raise ApiError(401, "jeton API manquant ou invalide")
            session = validate_session(self._read_json())
            pid = secrets.token_urlsafe(12)
            PENDING[pid] = {"session": session, "expire": time.time() + CONFIRMATION_TTL_S}
            save()
            host = self.headers.get("Host", "127.0.0.1")
            scheme = "https" if SECURE_COOKIE else "http"
            return 200, {"id": pid, "resume": resume(session), "expire_dans_s": CONFIRMATION_TTL_S,
                         "lien_confirmation": f"{scheme}://{host}/confirmer/{pid}",
                         "instruction": "La personne doit se connecter à son compte puis confirmer elle-même. "
                                        "Ne fais aucune autre action pour la confirmer."}, None
        # Connexion : un compte humain. Le jeton MCP ne donne jamais de session.
        if path == "/api/login":
            self._check_origin()
            data = self._read_json()
            nom = data.get("nom") if isinstance(data, dict) else None
            password = data.get("mot_de_passe") if isinstance(data, dict) else None
            cle = nom if isinstance(nom, str) else ""
            essais = FAILED_LOGINS.get(cle, {"n": 0, "jusqua": 0.0})
            if essais["jusqua"] and time.time() >= essais["jusqua"]:
                essais = {"n": 0, "jusqua": 0.0}  # verrou terminé : on repart de zéro
            if essais["jusqua"] and time.time() < essais["jusqua"]:
                raise ApiError(429, "trop de tentatives, réessaie dans quelques minutes")
            if not verify_login(nom, password):
                n = essais["n"] + 1
                FAILED_LOGINS[cle] = {"n": n, "jusqua": time.time() + VERROU_LOGIN_S if n >= MAX_ESSAIS_LOGIN else 0.0}
                raise ApiError(401, "identifiants incorrects")
            FAILED_LOGINS.pop(cle, None)
            token = secrets.token_urlsafe(32)
            LOGINS[token] = {"user": nom, "expire": time.time() + CONNEXION_TTL_S}
            self._extra_headers.append(("Set-Cookie", _cookie(token, CONNEXION_TTL_S)))
            return 200, {"connecte": True, "utilisateur": nom}, None
        if path == "/api/logout":
            self._check_origin()
            token = self._cookie_value()
            LOGINS.pop(token, None)
            self._extra_headers.append(("Set-Cookie", _cookie("", 0)))
            return 200, {"deconnecte": True}, None
        # Confirmation : seulement pour une personne connectée, depuis le site.
        if path.startswith("/api/pending/") and path.endswith("/confirm"):
            self._require_user()
            self._check_origin()
            pid = unquote(path[len("/api/pending/"):-len("/confirm")])
            entry = self._pending_entry(pid)
            del PENDING[pid]
            session = {"id": len(SESSIONS) + 1,
                       "date": datetime.now(timezone.utc).isoformat(timespec="minutes"), **entry["session"]}
            SESSIONS.append(session)
            save()
            return 201, {"enregistree": True, "session": session}, None
        raise ApiError(404, "route inconnue")

    def _route_delete(self, url):
        path = url.path
        if path.startswith("/api/pending/"):
            self._require_user()
            self._check_origin()
            pid = unquote(path[len("/api/pending/"):])
            self._pending_entry(pid)
            del PENDING[pid]
            save()
            return 200, {"annulee": True}, None
        raise ApiError(404, "route inconnue")

    def _cookie_value(self):
        jar = SimpleCookie()
        try:
            jar.load(self.headers.get("Cookie", ""))
        except CookieError:
            return ""
        return jar[COOKIE].value if COOKIE in jar else ""

    def _dispatch(self, fn):
        self._extra_headers = []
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

    def do_DELETE(self):
        self._dispatch(lambda: self._route_delete(urlparse(self.path)))

    def log_message(self, fmt, *args):
        pass


def _cookie(value, max_age):
    parts = [f"{COOKIE}={value}", "Path=/", "HttpOnly", "SameSite=Strict", f"Max-Age={max_age}"]
    if SECURE_COOKIE:
        parts.append("Secure")
    return "; ".join(parts)


def make_server(port=0, host="127.0.0.1"):
    if not API_TOKEN:
        raise RuntimeError("définir SURFRIDER_API_TOKEN avant de lancer le site")
    load()
    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--creer-utilisateur":
        load()
        try:
            create_user(sys.argv[2], getpass.getpass("Mot de passe (12 caractères minimum) : "))
        except ValueError as exc:
            raise SystemExit(f"erreur : {exc}")
        print(f"Compte « {sys.argv[2]} » créé.")
    else:
        port = int(os.environ.get("PORT", 8000))
        server = make_server(port)
        print(f"Site Surfrider sur http://127.0.0.1:{server.server_address[1]} (données : {DATA_FILE})")
        server.serve_forever()
