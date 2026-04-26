import { Globe2, RefreshCw, Route } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { Loader, ErrorBox } from "../components/Loader";

interface AddressRow {
  ".id": string;
  address: string;
  network?: string;
  interface: string;
  disabled: string;
  dynamic: string;
  comment?: string;
}

interface RouteRow {
  ".id": string;
  "dst-address": string;
  gateway?: string;
  distance?: string;
  active?: string;
  static?: string;
  dynamic?: string;
  disabled?: string;
}

export function IPsPage() {
  const addrQ = useRouterQuery<AddressRow[]>(
    ["/ip/address/print"],
    (rows) => rows as unknown as AddressRow[],
    { intervalMs: 6000 },
  );
  const routeQ = useRouterQuery<RouteRow[]>(
    ["/ip/route/print"],
    (rows) => rows as unknown as RouteRow[],
    { intervalMs: 8000 },
  );

  return (
    <div className="flex flex-col gap-4 max-w-md mx-auto">
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Globe2 size={20} className="text-accent-glow" />
            Direcciones IP
          </h2>
          <button className="btn-ghost text-sm flex items-center gap-1" onClick={addrQ.refresh}>
            <RefreshCw size={14} className={addrQ.loading ? "animate-spin" : ""} />
          </button>
        </div>

        {addrQ.loading && !addrQ.data && <Loader />}
        {addrQ.error && !addrQ.data && <ErrorBox message={addrQ.error} onRetry={addrQ.refresh} />}

        <div className="flex flex-col gap-2">
          {(addrQ.data ?? []).map((a) => (
            <div key={a[".id"]} className="card py-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-mono text-sm">{a.address}</div>
                <div className="flex gap-1">
                  {a.dynamic === "true" && <span className="pill bg-white/10 text-white/60">D</span>}
                  {a.disabled === "true" && <span className="pill-warn">off</span>}
                </div>
              </div>
              <div className="text-xs text-white/50 mt-1">
                interface: <span className="font-mono">{a.interface}</span>
              </div>
              {a.comment && (
                <div className="text-xs italic text-white/40 mt-0.5 truncate">{a.comment}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Route size={20} className="text-accent-glow" />
            Rutas
          </h2>
          <button className="btn-ghost text-sm flex items-center gap-1" onClick={routeQ.refresh}>
            <RefreshCw size={14} className={routeQ.loading ? "animate-spin" : ""} />
          </button>
        </div>

        {routeQ.loading && !routeQ.data && <Loader />}
        {routeQ.error && !routeQ.data && <ErrorBox message={routeQ.error} onRetry={routeQ.refresh} />}

        <div className="flex flex-col gap-2">
          {(routeQ.data ?? []).map((r) => (
            <div key={r[".id"]} className="card py-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-mono text-sm">{r["dst-address"]}</div>
                <div className="flex gap-1">
                  {r.active === "true" && <span className="pill-ok">A</span>}
                  {r.dynamic === "true" && <span className="pill bg-white/10 text-white/60">D</span>}
                  {r.static === "true" && <span className="pill bg-accent/20 text-accent-glow">S</span>}
                  {r.disabled === "true" && <span className="pill-warn">X</span>}
                </div>
              </div>
              <div className="text-xs text-white/50 mt-1 font-mono">
                {r.gateway ? `→ ${r.gateway}` : "—"}
                {r.distance && ` · dist ${r.distance}`}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
