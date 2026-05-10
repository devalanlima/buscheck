# ============================================================
# BUS 867 MONITOR - Backend FastAPI
# Trabalho Acadêmico de Extensão - IA no Transporte Público RJ
# ============================================================

import httpx
import math
import time
from datetime import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Bus 867 Monitor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

LINE_NAME = "867 - Campo Grande ↔ Barra de Guaratiba"
LINE_IDS  = {"867", "SN867"}
AVERAGE_SPEED_KMH = 25.0

# Waypoints da rota (usados apenas para guiar a simulação offline)
ROUTE = [
    (-22.9014, -43.5556),  # Terminal Campo Grande
    (-22.9116, -43.5653),  # Est. Monteiro
    (-22.9341, -43.5764),  # Est. Magarça
    (-22.9702, -43.5886),  # Est. Mato Alto
    (-22.9943, -43.5963),  # BRT Mato Alto
    (-22.9928, -43.5976),  # Est. Matriz
    (-22.9887, -43.5533),  # Est. Ilha
    (-23.0095, -43.5399),  # BRT Ilha de Guaratiba
    (-23.0085, -43.5406),  # Est. Roberto Burle Marx
    (-23.0159, -43.5190),  # Av. das Américas
    (-23.0675, -43.5679),  # Ponto Final
]

# Cache para modo offline
_last_valid_buses: list = []
_last_fetch_time: float = 0


def haversine(lat1, lon1, lat2, lon2) -> float:
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    return R * 2 * math.asin(math.sqrt(a))


def next_waypoint(lat, lon) -> tuple:
    """Retorna o próximo waypoint da rota a partir da posição atual."""
    nearest_idx = min(range(len(ROUTE)), key=lambda i: haversine(lat, lon, ROUTE[i][0], ROUTE[i][1]))
    next_idx = min(nearest_idx + 1, len(ROUTE) - 1)
    return ROUTE[next_idx]


def simulate_buses(last_buses: list) -> list:
    """
    Modo offline: avança cada ônibus em direção ao próximo waypoint
    com base no tempo decorrido desde o último dado real.
    """
    elapsed_min = (time.time() - _last_fetch_time) / 60
    distance_km = AVERAGE_SPEED_KMH * elapsed_min
    simulated = []

    for bus in last_buses:
        lat, lon = bus["lat"], bus["lon"]
        target_lat, target_lon = next_waypoint(lat, lon)

        total_dist = haversine(lat, lon, target_lat, target_lon)
        if total_dist > 0:
            frac = min(distance_km / total_dist, 1.0)
            lat = lat + (target_lat - lat) * frac
            lon = lon + (target_lon - lon) * frac

        simulated.append({**bus, "lat": lat, "lon": lon, "simulated": True})

    return simulated


async def fetch_buses() -> list:
    """Busca ônibus da linha 867 na API do SPPO, filtrando apenas os recentes (3 min)."""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get("https://dados.mobilidade.rio/gps/sppo")
            resp.raise_for_status()
            data = resp.json()

        veiculos = data if isinstance(data, list) else data.get("veiculos", [])

        agora_ms  = time.time() * 1000
        JANELA_MS = 3 * 60 * 1000  # 3 minutos

        recentes = [
            v for v in veiculos
            if str(v.get("linha", "")).strip() in LINE_IDS
            and (agora_ms - int(v.get("datahora", 0))) <= JANELA_MS
        ]

        # Deduplica: um registro por ordem, o mais recente
        por_ordem: dict = {}
        for v in recentes:
            ordem = str(v.get("ordem", "?"))
            if ordem not in por_ordem or int(v["datahora"]) > int(por_ordem[ordem]["datahora"]):
                por_ordem[ordem] = v

        result = []
        for v in por_ordem.values():
            try:
                result.append({
                    "ordem":     str(v.get("ordem", "?")),
                    "lat":       float(str(v["latitude"]).replace(",", ".")),
                    "lon":       float(str(v["longitude"]).replace(",", ".")),
                    "speed":     float(str(v.get("velocidade", AVERAGE_SPEED_KMH)).replace(",", ".")),
                    "simulated": False,
                })
            except (KeyError, ValueError):
                continue

        return result

    except Exception:
        return []


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/buses")
async def get_buses():
    global _last_valid_buses, _last_fetch_time

    buses = await fetch_buses()

    if buses:
        _last_valid_buses = buses
        _last_fetch_time  = time.time()
        simulated = False
    elif _last_valid_buses:
        buses     = simulate_buses(_last_valid_buses)
        simulated = True
    else:
        # Sem nenhum dado ainda: coloca dois ônibus simulados na rota
        buses = [
            {"ordem": "SIM-01", "lat": ROUTE[0][0],  "lon": ROUTE[0][1],  "speed": 20, "simulated": True},
            {"ordem": "SIM-02", "lat": ROUTE[5][0],  "lon": ROUTE[5][1],  "speed": 18, "simulated": True},
        ]
        simulated = True

    return {
        "line":       LINE_NAME,
        "simulated":  simulated,
        "count":      len(buses),
        "updated_at": datetime.now().isoformat(),
        "buses": [
            {"ordem": b["ordem"], "lat": b["lat"], "lon": b["lon"], "speed_kmh": round(b["speed"], 1)}
            for b in buses
        ],
    }


@app.get("/status")
async def get_status():
    return {"status": "ok", "line": LINE_NAME, "time": datetime.now().isoformat()}