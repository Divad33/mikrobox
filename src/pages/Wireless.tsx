import { RefreshCw, Wifi } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { Loader, ErrorBox } from "../components/Loader";

interface WifiIface {
  ".id": string;
  name: string;
  ssid?: string;
  "mac-address"?: string;
  band?: string;
  frequency?: string;
  mode?: string;
  disabled: string;
  running: string;
  comment?: string;
}

interface Registration {
  ".id": string;
  interface: string;
  "mac-address": string;
  "signal-strength"?: string;
  "tx-rate"?: string;
  "rx-rate"?: string;
  uptime?: string;
  ap?: string;
  comment?: string;
}

function signalLevel(signal: string | undefined): {
  pct: number;
  color: string;
} {
  if (!signal) return { pct: 0, color: "bg-white/20" };
  const dbm = parseInt(signal, 10);
  // Map -90 dBm → 0%, -50 dBm → 100%
  const pct = Math.max(0, Math.min(100, ((dbm + 90) / 40) * 100));
  const color = pct > 66 ? "bg-ok" : pct > 33 ? "bg-warn" : "bg-err";
  return { pct, color };
}

export function WirelessPage() {
  const ifacesQ = useRouterQuery<WifiIface[]>(
    ["/interface/wireless/print"],
    (rows) => rows as unknown as WifiIface[],
    { intervalMs: 8000 },
  );

  const regsQ = useRouterQuery<Registration[]>(
    ["/interface/wireless/registration-table/print"],
    (rows) => rows as unknown as Registration[],
    { intervalMs: 4000 },
  );

  const noWifi =
    ifacesQ.error &&
    /no such command/i.test(ifacesQ.error || "") &&
    !ifacesQ.data;

  if (noWifi) {
    return (
      <div className="card text-white/60 text-sm">
        Este router no parece tener interfaces wireless gestionables vía API
        (puede ser una instalación CHR o un modelo cableado).
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-md mx-auto">
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Wifi size={20} className="text-accent-glow" />
            Wireless
          </h2>
          <button
            className="btn-ghost text-sm flex items-center gap-1"
            onClick={() => {
              void ifacesQ.refresh();
              void regsQ.refresh();
            }}
          >
            <RefreshCw
              size={14}
              className={ifacesQ.loading || regsQ.loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        {ifacesQ.loading && !ifacesQ.data && <Loader />}
        {ifacesQ.error && !ifacesQ.data && (
          <ErrorBox message={ifacesQ.error} onRetry={ifacesQ.refresh} />
        )}

        <div className="flex flex-col gap-2">
          {(ifacesQ.data ?? []).map((w) => (
            <div key={w[".id"]} className="card">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-semibold">{w.ssid || w.name}</div>
                {w.disabled === "true" ? (
                  <span className="pill-warn">deshabilitada</span>
                ) : w.running === "true" ? (
                  <span className="pill-ok">activa</span>
                ) : (
                  <span className="pill-err">caída</span>
                )}
              </div>
              <div className="text-xs text-white/50 font-mono mt-1">
                {w.name} · {w.band ?? "—"} · {w.frequency ?? "—"} MHz
              </div>
              <div className="text-xs text-white/40 mt-0.5 font-mono">
                {w["mac-address"]}
              </div>
              {w.comment && (
                <div className="text-xs italic text-white/40 mt-0.5">
                  {w.comment}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-sm uppercase tracking-wider text-white/50 mb-2">
          Clientes conectados
        </h3>

        {regsQ.loading && !regsQ.data && <Loader />}
        {regsQ.error && !regsQ.data && (
          <ErrorBox message={regsQ.error} onRetry={regsQ.refresh} />
        )}
        {regsQ.data && regsQ.data.length === 0 && (
          <div className="card text-white/50 text-sm">Sin clientes wireless.</div>
        )}

        <div className="flex flex-col gap-2">
          {(regsQ.data ?? []).map((c) => {
            const sig = signalLevel(c["signal-strength"]);
            return (
              <div key={c[".id"]} className="card">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-sm">{c["mac-address"]}</div>
                  <div className="text-xs text-white/60 font-mono">
                    {c["signal-strength"] ?? "?"} dBm
                  </div>
                </div>
                <div className="text-xs text-white/50 mt-1">
                  iface: <span className="font-mono">{c.interface}</span>
                  {c.uptime && ` · uptime ${c.uptime}`}
                </div>
                <div className="mt-2">
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${sig.color} transition-all`}
                      style={{ width: `${sig.pct}%` }}
                    />
                  </div>
                </div>
                {(c["tx-rate"] || c["rx-rate"]) && (
                  <div className="text-xs text-white/50 font-mono mt-1">
                    TX {c["tx-rate"] ?? "—"} · RX {c["rx-rate"] ?? "—"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
