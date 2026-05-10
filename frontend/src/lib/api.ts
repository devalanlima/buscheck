export interface BusVehicle {
  ordem: string;
  lat: number;
  lon: number;
  speed_kmh: number;
}

export interface BusData {
  line: string;
  simulated: boolean;
  count: number;
  updated_at: string;
  buses: BusVehicle[];
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function fetchBuses(): Promise<BusData> {
  const res = await fetch(`${API}/buses`, { cache: "no-store" });
  if (!res.ok) throw new Error("Falha ao buscar ônibus");
  return res.json();
}

export async function checkStatus(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/status`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}