"use client";

import type { BusVehicle } from "@/lib/api";
import { useEffect, useRef } from "react";

interface Props {
  buses: BusVehicle[];
  simulated: boolean;
}

export default function BusMap({ buses, simulated }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const markersRef = useRef<unknown[]>([]);

  useEffect(() => {
    import("leaflet").then((L) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;

      if (!mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current).setView([-22.98, -43.56], 12);
      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '\u00a9 <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);
    });

    return () => {
      if (mapInstanceRef.current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (mapInstanceRef.current as any).remove();
        mapInstanceRef.current = null;
        markersRef.current = [];
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      const map = mapInstanceRef.current as ReturnType<typeof L.map>;

      // Remove marcadores antigos
      markersRef.current.forEach((m) =>
        (m as ReturnType<typeof L.marker>).remove(),
      );
      markersRef.current = [];

      // Laranja = dados ao vivo, amarelo = simulacao
      const color = simulated ? "#eab308" : "#f97316";

      buses.forEach((bus) => {
        // Icone: circulo colorido + label escura embaixo (sem emoji para evitar encoding)
        const icon = L.divIcon({
          html: [
            '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">',
            '<div style="',
            "width:18px;height:18px;border-radius:50%;",
            "background:" + color + ";border:2px solid white;",
            'box-shadow:0 2px 6px rgba(0,0,0,0.6);">',
            "</div>",
            '<div style="',
            "background:rgba(0,0,0,0.78);color:#fff;",
            "font-size:9px;font-weight:700;line-height:1.3;",
            "padding:1px 5px;border-radius:3px;",
            "max-width:58px;overflow:hidden;",
            'text-overflow:ellipsis;white-space:nowrap;">',
            bus.ordem,
            "</div>",
            "</div>",
          ].join(""),
          className: "",
          iconSize: [62, 34],
          iconAnchor: [31, 9],
        });

        const popup =
          "<b>" +
          bus.ordem +
          "</b><br/>" +
          bus.speed_kmh +
          " km/h" +
          (simulated ? "<br/><i>posicao simulada</i>" : "");

        const marker = L.marker([bus.lat, bus.lon], { icon })
          .addTo(map)
          .bindPopup(popup);

        markersRef.current.push(marker);
      });
    });
  }, [buses, simulated]);

  return (
    <div
      ref={mapRef}
      style={{
        height: "420px",
        width: "100%",
        borderRadius: "12px",
        zIndex: 0,
      }}
    />
  );
}
