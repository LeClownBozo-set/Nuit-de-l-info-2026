"""Serveur MCP (stdio) pour l'application Surfrider : défi « IA qu'à demander ».

Aucune dépendance externe : le protocole JSON-RPC 2.0 de MCP est implémenté
directement sur stdin/stdout. Les données sont en mémoire (démo).
shortcut: données de spots fictives et sessions non persistées, brancher une vraie API houle/marée et une base ensuite.
"""

import json
import sys
from datetime import datetime, timezone

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "surfrider-mcp", "version": "0.1.0"}

# Spots de démonstration : zone + conditions simulées.
SPOTS = {
    "Hossegor-La Graviere": {"zone": "Landes", "houle_m": 1.8, "maree": "montante", "vent_kmh": 14, "signalements": ["déchets plastiques"]},
    "Lacanau-Océan": {"zone": "Gironde", "houle_m": 1.2, "maree": "descendante", "vent_kmh": 22, "signalements": []},
    "Biarritz-Grande Plage": {"zone": "Pays basque", "houle_m": 2.1, "maree": "basse", "vent_kmh": 18, "signalements": ["pollution bactérienne possible"]},
}

SESSIONS = []


def _err(msg):
    raise ValueError(msg)


def _check_str(args, key):
    value = args.get(key)
    if not isinstance(value, str) or not value.strip():
        _err(f"'{key}' doit être une chaîne non vide")
    return value.strip()


def _check_int(args, key, default=0, minimum=0):
    value = args.get(key, default)
    if isinstance(value, bool) or not isinstance(value, int) or value < minimum:
        _err(f"'{key}' doit être un entier >= {minimum}")
    return value


def get_spot_conditions(args):
    spot = _check_str(args, "spot")
    if spot not in SPOTS:
        _err(f"spot inconnu : {spot}. Spots disponibles : {', '.join(SPOTS)}")
    data = SPOTS[spot]
    return {"spot": spot, **data}


def log_surf_session(args):
    spot = _check_str(args, "spot")
    if spot not in SPOTS:
        _err(f"spot inconnu : {spot}")
    duree = _check_int(args, "duree_minutes", minimum=1)
    baigneurs = _check_int(args, "baigneurs")
    pratiquants = _check_int(args, "pratiquants")
    bateaux = _check_int(args, "bateaux")
    dechets = _check_int(args, "dechets_observes")
    produits = args.get("produits_utilises", [])
    if not isinstance(produits, list) or not all(isinstance(p, str) for p in produits):
        _err("'produits_utilises' doit être une liste de chaînes")

    session = {
        "id": len(SESSIONS) + 1,
        "spot": spot,
        "zone": SPOTS[spot]["zone"],
        "date": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "duree_minutes": duree,
        "baigneurs": baigneurs,
        "pratiquants": pratiquants,
        "bateaux": bateaux,
        "dechets_observes": dechets,
        "produits_utilises": [p.strip().lower() for p in produits if p.strip()],
    }
    SESSIONS.append(session)
    return {"enregistree": True, "session": session}


def export_surfrider_report(args):
    zone = _check_str(args, "zone")
    sessions = [s for s in SESSIONS if s["zone"].lower() == zone.lower()]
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


TOOLS = {
    "get_spot_conditions": {
        "fn": get_spot_conditions,
        "description": "Houle, marée, vent et derniers signalements de pollution sur un spot.",
        "inputSchema": {
            "type": "object",
            "properties": {"spot": {"type": "string", "description": "Nom exact du spot"}},
            "required": ["spot"],
        },
    },
    "log_surf_session": {
        "fn": log_surf_session,
        "description": "Enregistre une session de surf à partir d'un débrief en langage naturel déjà structuré par l'assistant.",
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
        "description": "Synthèse statistique exportable d'une zone pour l'association.",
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
    is_notification = "id" not in message

    if method == "initialize":
        return _result(req_id, {
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": {"tools": {}},
            "serverInfo": SERVER_INFO,
        })
    if is_notification:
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
