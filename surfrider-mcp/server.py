"""Serveur MCP du site Surfrider : défi « IA qu'à demander ».

Deux transports :
- stdio (par défaut) : `python3 server.py`
- HTTP (Streamable, POST JSON-RPC sur /mcp) : `python3 server.py --http 8010`

Les outils n'ont aucune donnée propre : ils appellent l'API du site (surfrider-site/app.py).
Aucune dépendance externe.
"""

import hmac
import json
import os
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import quote

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "surfrider-mcp", "version": "0.3.0"}

SITE_URL = os.environ.get("SURFRIDER_SITE_URL", "http://127.0.0.1:8000")
SITE_TOKEN = os.environ.get("SURFRIDER_API_TOKEN", "")
# Jeton exigé des clients qui se connectent en HTTP à ce serveur.
MCP_HTTP_TOKEN = os.environ.get("MCP_HTTP_TOKEN", "")
ALLOWED_ORIGINS = ("http://127.0.0.1", "http://localhost")


def api(method, path, body=None):
    """Appelle l'API du site. Lève ValueError avec un message lisible en cas d'échec."""
    if not SITE_TOKEN:
        raise ValueError("SURFRIDER_API_TOKEN non défini côté serveur MCP")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        SITE_URL + path,
        method=method,
        data=data,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {SITE_TOKEN}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read())
    except HTTPError as exc:
        with exc:
            try:
                message = json.loads(exc.read()).get("error", str(exc))
            except (json.JSONDecodeError, AttributeError):
                message = str(exc)
        raise ValueError(message)
    except URLError as exc:
        raise ValueError(f"site Surfrider injoignable ({SITE_URL}) : {exc.reason}")


def _text(args, key):
    value = args.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"'{key}' doit être une chaîne non vide")
    return value.strip()


def list_spots(args):
    return api("GET", "/api/spots")


def get_spot_conditions(args):
    return api("GET", f"/api/spots/{quote(_text(args, 'spot'))}/conditions")


def preview_surf_session(args):
    prev = api("POST", "/api/sessions/preview", args)
    return {
        **prev,
        "etape_suivante": "Présente le résumé à la personne. N'appelle confirm_surf_session "
                          "qu'après son accord explicite (« oui », « enregistre »).",
    }


def confirm_surf_session(args):
    return api("POST", "/api/sessions/confirm", {"code": _text(args, "code")})


def export_surfrider_report(args):
    return api("GET", f"/api/report?zone={quote(_text(args, 'zone'))}")


TOOLS = {
    "list_spots": {
        "fn": list_spots,
        "description": "Liste les spots connus (nom, zone). À appeler si le nom du spot est incertain.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    "get_spot_conditions": {
        "fn": get_spot_conditions,
        "description": "Houle, vent et direction sur un spot (source Open-Meteo, marée non disponible). Lecture seule.",
        "inputSchema": {
            "type": "object",
            "properties": {"spot": {"type": "string", "description": "Nom du spot (une partie du nom suffit)"}},
            "required": ["spot"],
        },
    },
    "preview_surf_session": {
        "fn": preview_surf_session,
        "description": "ÉTAPE 1 : prépare l'enregistrement d'une session et renvoie un résumé et un code. N'enregistre rien.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "spot": {"type": "string"},
                "duree_minutes": {"type": "integer", "minimum": 1, "maximum": 1440},
                "baigneurs": {"type": "integer", "minimum": 0, "maximum": 500},
                "pratiquants": {"type": "integer", "minimum": 0, "maximum": 500},
                "bateaux": {"type": "integer", "minimum": 0, "maximum": 500},
                "dechets_observes": {"type": "integer", "minimum": 0, "maximum": 500},
                "produits_utilises": {
                    "type": "array",
                    "maxItems": 10,
                    "items": {"type": "string", "enum": ["crème solaire", "déodorant", "parfum", "maquillage", "essence", "autre"]},
                },
            },
            "required": ["spot", "duree_minutes"],
        },
    },
    "confirm_surf_session": {
        "fn": confirm_surf_session,
        "description": "ÉTAPE 2 : enregistre la session prévisualisée. À appeler uniquement après l'accord explicite de la personne. Le code expire après 5 minutes.",
        "inputSchema": {
            "type": "object",
            "properties": {"code": {"type": "string", "description": "Code renvoyé par preview_surf_session"}},
            "required": ["code"],
        },
    },
    "export_surfrider_report": {
        "fn": export_surfrider_report,
        "description": "Synthèse statistique d'une zone (sessions, durée, déchets, produits). Lecture seule.",
        "inputSchema": {
            "type": "object",
            "properties": {"zone": {"type": "string"}},
            "required": ["zone"],
        },
    },
}


def _result(req_id, result):
    return {"jsonrpc": "2.0", "id": req_id, "result": result}


def _error(req_id, code, msg):
    return {"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": msg}}


def handle(message):
    """Traite un message JSON-RPC. Renvoie la réponse, ou None pour une notification."""
    method = message.get("method")
    req_id = message.get("id")

    if method == "initialize":
        return _result(req_id, {
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": {"tools": {}},
            "serverInfo": SERVER_INFO,
        })
    if "id" not in message:
        return None
    if method == "ping":
        return _result(req_id, {})
    if method == "tools/list":
        tools = [
            {"name": name, "description": t["description"], "inputSchema": t["inputSchema"]}
            for name, t in TOOLS.items()
        ]
        return _result(req_id, {"tools": tools})
    if method == "tools/call":
        params = message.get("params") or {}
        name = params.get("name")
        args = params.get("arguments") or {}
        if name not in TOOLS:
            return _error(req_id, -32602, f"outil inconnu : {name}")
        if not isinstance(args, dict):
            return _error(req_id, -32602, "'arguments' doit être un objet")
        try:
            payload = TOOLS[name]["fn"](args)
            return _result(req_id, {
                "content": [{"type": "text", "text": json.dumps(payload, ensure_ascii=False, indent=2)}],
                "isError": False,
            })
        except ValueError as exc:
            return _result(req_id, {"content": [{"type": "text", "text": str(exc)}], "isError": True})
    return _error(req_id, -32601, f"méthode non supportée : {method}")


def main_stdio():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            message = json.loads(line)
        except json.JSONDecodeError:
            response = _error(None, -32700, "JSON invalide")
        else:
            response = handle(message)
        if response is not None:
            sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            sys.stdout.flush()


class HttpHandler(BaseHTTPRequestHandler):
    """Transport HTTP : un POST /mcp = un message JSON-RPC, réponse JSON."""

    def _send(self, status, payload=None):
        body = b"" if payload is None else json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        if payload is not None:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/mcp":
            return self._send(404, _error(None, -32600, "route inconnue : utiliser /mcp"))
        origin = self.headers.get("Origin")
        if origin and not origin.startswith(ALLOWED_ORIGINS):
            return self._send(403, _error(None, -32600, "origine refusée"))
        if not MCP_HTTP_TOKEN or not hmac.compare_digest(
                self.headers.get("Authorization", ""), f"Bearer {MCP_HTTP_TOKEN}"):
            return self._send(401, _error(None, -32600, "jeton MCP manquant ou invalide"))
        length = int(self.headers.get("Content-Length", 0))
        if length > 65_536:
            return self._send(413, _error(None, -32600, "requête trop volumineuse"))
        try:
            message = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._send(400, _error(None, -32700, "JSON invalide"))
        if not isinstance(message, dict):
            return self._send(400, _error(None, -32600, "un message JSON-RPC objet est attendu"))
        response = handle(message)
        if response is None:
            return self._send(202)
        self._send(200, response)

    def do_GET(self):
        self._send(405, _error(None, -32600, "POST uniquement"))

    def log_message(self, fmt, *args):
        pass


def main_http(port):
    if not MCP_HTTP_TOKEN:
        raise SystemExit("définir MCP_HTTP_TOKEN pour le transport HTTP")
    server = ThreadingHTTPServer(("127.0.0.1", port), HttpHandler)
    print(f"MCP Surfrider sur http://127.0.0.1:{server.server_address[1]}/mcp", file=sys.stderr)
    server.serve_forever()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--http":
        main_http(int(sys.argv[2]))
    else:
        main_stdio()
