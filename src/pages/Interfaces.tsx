import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Cable, Power, RefreshCw } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { useSession } from "../state/SessionContext";
import { Loader, ErrorBox } from "../components/Loader";

interface Iface {
  ".id": string;
  name: string;
  type: string;
  running: string;
  disabled: string;
  "rx-byte"?: string;
  "tx-byte"?: string;
  "mac-address"?: string;
  comment?: string;
}

function bytes(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

function bps(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0 b/s";
  const units = ["b/s", "Kb/s", "Mb/s", "Gb/s"];
  let i = 0;
  let v = n * 8;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

export function InterfacesPage() {
  const { client } = useSession();
  const [busy, setBusy] = useState<string | null>(null);

  const q = useRouterQuery<Iface[]>(
    ["/interface/print", "=stats="],
    (rows) => rows as unknown as Iface[],
    { intervalMs: 2000 },
  );

  // Compute per-interface rx/tx rates by remembering the last sample.
  const lastRef = useRef<Map<string, { rx: number; tx: number; t: number }>>(
    new Map(),
  );
  const [rates, setRates] = useState<
    Map<string, { rx: number; tx: number }>
  >(new Map());

  useEffect(() => {
    if (!q.data) return;
    const now = Date.now();
    const newRates = new Map<string, { rx: number; tx: number }>();
    const next = new Map<string, { rx: number; tx: number; t: number }>();
    for (const iface of q.data) {
      const id = iface[".id"] ?? iface.name;
      const rx = parseInt(iface["rx-byte"] ?? "0", 10);
      const tx = parseInt(iface["tx-byte"] ?? "0", 10);
      const prev = lastRef.current.get(id);
      if (prev && now > prev.t) {
        const dt = (now - prev.t) / 1000;
        newRates.set(id, {
          rx: Math.max(0, (rx - prev.rx) / dt),
          tx: Math.max(0, (tx - prev.tx) / dt),
        });
      }
      next.set(id, { rx, tx, t: now });
    }
    lastRef.current = next;
    setRates(newRates);
  }, [q.data]);

  const toggle = async (iface: Iface) => {
    if (!client) return;
    setBusy(iface[".id"]);
    try {
      const cmd =
        iface.disabled === "true" ? "/interface/enable" : "/interface/disable";
      await client.send([cmd, `=numbers=${iface[".id"]}`]);
      await q.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  };

  if (q.loading && !q.data) return <Loader label="Cargando interfaces..." />;
  if (q.error && !q.data) return <ErrorBox message={q.error} onRetry={q.refresh} />;

  return (
    <div className="flex flex-col gap-3 max-w-md mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Cable size={20} className="text-accent-glow" />
          Interfaces
        </h2>
        <button
          className="btn-ghost flex items-center gap-2 text-sm"
          onClick={q.refresh}
        >
          <RefreshCw size={14} className={q.loading ? "animate-spin" : ""} />
          Refrescar
        </button>
      </div>

      {(q.data ?? []).map((iface) => {
        const id = iface[".id"] ?? iface.name;
        const r = rates.get(id);
        const running = iface.running === "true";
        const disabled = iface.disabled === "true";

        return (
          <div key={id} className="card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="font-semibold truncate">{iface.name}</div>
                  {disabled ? (
                    <span className="pill-warn">deshabilitada</span>
                  ) : running ? (
                    <span className="pill-ok">activa</span>
                  ) : (
                    <span className="pill-err">caída</span>
                  )}
                </div>
                <div className="text-xs text-white/50 font-mono mt-0.5">
                  {iface.type}
                  {iface["mac-address"] && ` · ${iface["mac-address"]}`}
                </div>
                {iface.comment && (
                  <div className="text-xs text-white/40 mt-0.5 italic truncate">
                    {iface.comment}
                  </div>
                )}
              </div>
              <button
                className="btn-ghost p-2"
                onClick={() => toggle(iface)}
                disabled={busy === id}
                aria-label={disabled ? "Habilitar" : "Deshabilitar"}
              >
                <Power size={16} className={disabled ? "text-err" : "text-ok"} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <div className="text-xs text-white/50 flex items-center gap-1">
                  <ArrowDown size={12} /> RX
                </div>
                <div className="font-mono text-sm">
                  {bps(r?.rx ?? 0)}
                </div>
                <div className="text-xs text-white/40">
                  {bytes(parseInt(iface["rx-byte"] ?? "0", 10))}
                </div>
              </div>
              <div>
                <div className="text-xs text-white/50 flex items-center gap-1">
                  <ArrowUp size={12} /> TX
                </div>
                <div className="font-mono text-sm">
                  {bps(r?.tx ?? 0)}
                </div>
                <div className="text-xs text-white/40">
                  {bytes(parseInt(iface["tx-byte"] ?? "0", 10))}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
