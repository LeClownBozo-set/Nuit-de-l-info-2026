"""Serveur MCP (stdio) du site Surfrider : défi « IA qu'à demander ».

Les outils ne gardent aucune donnée : ils appellent l'API HTTP du site
(surfrider-site/app.py). Une session enregistrée par l'assistant apparaît donc sur le site.
Aucune dépendance externe : JSON-RPC implémenté directement sur stdin/stdout.
"""

import json
import os
import sys
import urllib.request
from urllib.error import HTTPError, URLError
from urllib.parse import quote

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "surfrider-mcp", "version": "0.2.0"}

# Adresse et jeton du site, configurables par variables d'environnement.
SITE_URL = os.environ.get("SURFRIDER_SITE_URL", "http://127.0.0.1:8000")
API_TOKEN = os.environ.get("SURFRIDER_API_TOKEN", "demo-token")


def api(method, path, body=None):
    """Appelle l'API du site. Lève ValueError avec un message lisible en cas d'échec."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        SITE_URL + path,
        method=method,
        data=data,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {API_TOKEN}"},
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


def list_spots(args):
    return api("GET", "/api/spots")


def get_spot_conditions(args):
    spot = args.get("spot")
    if not isinstance(spot, str) or not spot.strip():
        raise ValueError("'spot' doit être une chaîne non vide")
    return api("GET", f"/api/spots/{quote(spot.strip())}/conditions")


def log_surf_session(args):
    return api("POST", "/api/sessions", args)


def export_surfrider_report(args):
    zone = args.get("zone")
    if not isinstance(zone, str) or not zone.strip():
        raise ValueError("'zone' doit être une chaîne non vide")
    return api("GET", f"/api/report?zone={quote(zone.strip())}")


TOOLS = {
    "list_spots": {
        "fn": list_spots,
        "description": "Liste les spots connus (nom et zone). À appeler avant log_surf_session si le nom du spot est incertain.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    "get_spot_conditions": {
        "fn": get_spot_conditions,
        "description": "Houle, marée, vent et derniers signalements de pollution sur un spot.",
        "inputSchema": {
            "type": "object",
            "properties": {"spot": {"type": "string", "description": "Nom du spot (une partie du nom suffit)"}},
            "required": ["spot"],
        },
    },
    "log_surf_session": {
        "fn": log_surf_session,
        "description": "Enregistre une session de surf sur le site Surfrider, à partir d'un débrief déjà structuré par l'assistant.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "spot": {"type": "string"},
                "duree_minutes": {"type": "integer", "minimum": 1},
                "baigneurs": {"type": "integer", "minimum": 0},
                "pratiquants": {"type": "integer", "minimum": 0},
                "bateaux": {"type": "integer", "minimum": 0},
                "dechets_observes": {"type": "integer", "minimum": 0},
                "produits_utilises": {"type": "array", "items": {"type": "string"}, "description": "ex. crème solaire, déodorant, essence"},
            },
            "required": ["spot", "duree_minutes"],
        },
    },
    "export_surfrider_report": {
        "fn": export_surfrider_report,
        "description": "Synthèse statistique exportable d'une zone (sessions, durée, déchets, produits) pour l'association.",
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
        try:
            payload = TOOLS[name]["fn"](args)
            return _result(req_id, {
                "content": [{"type": "text", "text": json.dumps(payload, ensure_ascii=False, indent=2)}],
                "isError": False,
            })
        except ValueError as exc:
            return _result(req_id, {"content": [{"type": "text", "text": str(exc)}], "isError": True})
    return _error(req_id, -32601, f"méthode non supportée : {method}")


def main():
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


if __name__ == "__main__":
    main()
