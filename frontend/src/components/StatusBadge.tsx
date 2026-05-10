"use client";

// Indicador visual de status (online / simulação / offline)
interface Props {
  online: boolean;
  simulated: boolean;
}

export default function StatusBadge({ online, simulated }: Props) {
  if (!online) {
    return (
      <span className="badge badge-offline">
        <span className="dot dot-offline" /> Conexão perdida
      </span>
    );
  }
  if (simulated) {
    return (
      <span className="badge badge-sim">
        <span className="dot dot-sim" /> Modo simulação
      </span>
    );
  }
  return (
    <span className="badge badge-online">
      <span className="dot dot-online" /> Online — dados ao vivo
    </span>
  );
}
