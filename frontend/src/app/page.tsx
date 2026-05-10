"use client";

import StatusBadge from "@/components/StatusBadge";
import type { BusData } from "@/lib/api";
import { checkStatus, fetchBuses } from "@/lib/api";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

const BusMap = dynamic(() => import("@/components/BusMap"), { ssr: false });

const REFRESH_INTERVAL = 15_000;

export default function Home() {
  const [data, setData] = useState<BusData | null>(null);
  const [online, setOnline] = useState(true);
  const [lastUpdate, setLastUpdate] = useState("");
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL / 1000);

  const refresh = useCallback(async () => {
    const isOnline = await checkStatus();
    setOnline(isOnline);
    try {
      const buses = await fetchBuses();
      setData(buses);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR"));
    } catch {
      // mantém dados anteriores
    }
    setCountdown(REFRESH_INTERVAL / 1000);
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const tick = setInterval(
      () => setCountdown((c) => Math.max(0, c - 1)),
      1000,
    );
    return () => clearInterval(tick);
  }, []);

  return (
    <main className="container">
      <header className="header">
        <div className="header-top">
          <div>
            <h1 className="title">🚌 Linha 867</h1>
            <p className="subtitle">Campo Grande ↔ Barra de Guaratiba</p>
          </div>
          <StatusBadge online={online} simulated={data?.simulated ?? false} />
        </div>
        <div className="update-bar">
          <span>Atualizado: {lastUpdate || "—"}</span>
          <span className="countdown">próxima em {countdown}s</span>
        </div>
        <button className="refresh-btn" onClick={refresh}>
          ↺ Atualizar agora
        </button>
      </header>

      {data && (
        <div className="bus-count-bar">
          <span>🚌 {data.count} ônibus na linha agora</span>
          {data.simulated && <span className="sim-tag">simulação</span>}
        </div>
      )}

      <section className="section">
        <h2 className="section-title">📍 Posição em tempo real</h2>
        {data ? (
          <>
            <BusMap buses={data.buses} simulated={data.simulated} />
            <p className="map-legend">
              {data.simulated
                ? "🟡 Posições simuladas com base nos últimos dados conhecidos"
                : "🟠 Posições ao vivo · atualiza a cada 15s"}
            </p>
          </>
        ) : (
          <div className="loading">Carregando mapa… ⏳</div>
        )}
      </section>

      {data && data.buses.length > 0 && (
        <section className="section">
          <h2 className="section-title">⚡ Veículos em operação</h2>
          <div className="buses-grid">
            {data.buses.map((bus) => (
              <div key={bus.ordem} className="bus-card">
                <span className="bus-ordem">{bus.ordem}</span>
                <span className="bus-speed">{bus.speed_kmh} km/h</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="footer">
        Trabalho acadêmico de extensão — IA no Transporte Público RJ
      </footer>
    </main>
  );
}
