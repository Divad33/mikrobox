import { Network, RefreshCw } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { Loader, ErrorBox } from "../components/Loader";

interface Lease {
  ".id": string;
  address: string;
  "mac-address"?: string;
  "client-id"?: string;
  "host-name"?: string;
  comment?: string;
  status?: string;
  server?: string;
  dynamic?: string;
  disabled?: string;
}

export function DHCPPage() {
  const q = useRouterQuery<Lease[]>(
    ["/ip/dhcp-server/lease/print"],
    (rows) => rows as unknown as Lease[],
    { intervalMs: 5000 },
  );

  return (
    <div className="flex flex-col gap-3 max-w-md mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Network size={20} className="text-accent-glow" />
          Clientes DHCP
        </h2>
        <button className="btn-ghost text-sm flex items-center gap-1" onClick={q.refresh}>
          <RefreshCw size={14} className={q.loading ? "animate-spin" : ""} />
          Refrescar
        </button>
      </div>

      {q.loading && !q.data && <Loader />}
      {q.error && !q.data && <ErrorBox message={q.error} onRetry={q.refresh} />}

      {q.data && q.data.length === 0 && (
        <div className="card text-white/60 text-sm">No hay leases registrados.</div>
      )}

      {(q.data ?? []).map((l) => (
        <div key={l[".id"]} className="card">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="font-semibold">{l["host-name"] || "(sin nombre)"}</div>
            <div className="flex gap-1">
              {l.status === "bound" && <span className="pill-ok">bound</span>}
              {l.status === "waiting" && <span className="pill-warn">waiting</span>}
              {l.status === "offered" && <span className="pill bg-accent/20 text-accent-glow">offered</span>}
              {l.dynamic === "true" && <span className="pill bg-white/10 text-white/60">D</span>}
              {l.disabled === "true" && <span className="pill-err">off</span>}
            </div>
          </div>
          <div className="font-mono text-sm mt-1">{l.address}</div>
          <div className="text-xs text-white/50 font-mono">{l["mac-address"]}</div>
          {l.server && (
            <div className="text-xs text-white/40 mt-1">server: {l.server}</div>
          )}
          {l.comment && (
            <div className="text-xs italic text-white/50 mt-0.5">{l.comment}</div>
          )}
        </div>
      ))}
    </div>
  );
}
