import { useState } from "react";
import { Cpu, HardDrive, Power, RefreshCw, Timer } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { useSession } from "../state/SessionContext";
import { Loader, ErrorBox } from "../components/Loader";

interface Resource {
  uptime: string;
  version: string;
  "board-name": string;
  "cpu-load": string;
  "free-memory": string;
  "total-memory": string;
  "free-hdd-space": string;
  "total-hdd-space": string;
  "architecture-name": string;
  platform: string;
}

interface Identity {
  name: string;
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

function pct(used: number, total: number): number {
  if (!total) return 0;
  return Math.max(0, Math.min(100, ((total - used) / total) * 100));
}

function Bar({ value, color = "bg-accent" }: { value: number; color?: string }) {
  return (
    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} transition-all`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function DashboardPage() {
  const { client } = useSession();
  const [rebooting, setRebooting] = useState(false);
  const [rebootError, setRebootError] = useState<string | null>(null);

  const resourceQuery = useRouterQuery<Resource | null>(
    ["/system/resource/print"],
    (rows) => (rows[0] as unknown as Resource) ?? null,
    { intervalMs: 4000 },
  );

  const identityQuery = useRouterQuery<Identity | null>(
    ["/system/identity/print"],
    (rows) => (rows[0] as unknown as Identity) ?? null,
  );

  const onReboot = async () => {
    if (!client) return;
    if (!confirm("¿Reiniciar el router? Perderás conexión por unos minutos."))
      return;
    setRebooting(true);
    setRebootError(null);
    try {
      await client.send(["/system/reboot"]);
    } catch (e) {
      setRebootError(e instanceof Error ? e.message : "Error");
    } finally {
      setRebooting(false);
    }
  };

  if (resourceQuery.loading && !resourceQuery.data) {
    return <Loader label="Cargando información del sistema..." />;
  }

  if (resourceQuery.error && !resourceQuery.data) {
    return (
      <ErrorBox message={resourceQuery.error} onRetry={resourceQuery.refresh} />
    );
  }

  const r = resourceQuery.data;
  if (!r) return null;

  const cpu = parseInt(r["cpu-load"] || "0", 10);
  const totalMem = parseInt(r["total-memory"] || "0", 10);
  const freeMem = parseInt(r["free-memory"] || "0", 10);
  const totalDisk = parseInt(r["total-hdd-space"] || "0", 10);
  const freeDisk = parseInt(r["free-hdd-space"] || "0", 10);

  const memUsedPct = pct(freeMem, totalMem);
  const diskUsedPct = pct(freeDisk, totalDisk);

  return (
    <div className="flex flex-col gap-4 max-w-md mx-auto">
      <div className="card">
        <div className="text-xs text-white/50 uppercase tracking-wider">
          Identidad
        </div>
        <div className="text-2xl font-bold">{identityQuery.data?.name ?? "—"}</div>
        <div className="text-sm text-white/60 mt-1">
          {r["board-name"]} · RouterOS {r.version}
        </div>
        <div className="text-xs text-white/40 mt-1 font-mono">
          {r.platform} / {r["architecture-name"]}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Cpu size={18} className="text-accent-glow" />
            <span className="font-medium">CPU</span>
          </div>
          <span className="font-mono">{cpu}%</span>
        </div>
        <Bar
          value={cpu}
          color={cpu > 80 ? "bg-err" : cpu > 50 ? "bg-warn" : "bg-accent"}
        />
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <HardDrive size={18} className="text-accent-glow" />
            <span className="font-medium">Memoria</span>
          </div>
          <span className="font-mono text-sm">
            {bytes(totalMem - freeMem)} / {bytes(totalMem)}
          </span>
        </div>
        <Bar value={memUsedPct} />
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <HardDrive size={18} className="text-accent-glow" />
            <span className="font-medium">Disco</span>
          </div>
          <span className="font-mono text-sm">
            {bytes(totalDisk - freeDisk)} / {bytes(totalDisk)}
          </span>
        </div>
        <Bar value={diskUsedPct} />
      </div>

      <div className="card">
        <div className="flex items-center gap-2">
          <Timer size={18} className="text-accent-glow" />
          <span className="font-medium">Uptime</span>
          <span className="ml-auto font-mono text-sm">{r.uptime}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          className="btn-ghost flex items-center justify-center gap-2"
          onClick={resourceQuery.refresh}
          disabled={resourceQuery.loading}
        >
          <RefreshCw
            size={16}
            className={resourceQuery.loading ? "animate-spin" : ""}
          />
          Refrescar
        </button>
        <button
          className="btn flex items-center justify-center gap-2 bg-err/20 hover:bg-err/30 text-err"
          onClick={onReboot}
          disabled={rebooting}
        >
          <Power size={16} />
          {rebooting ? "Reiniciando..." : "Reiniciar"}
        </button>
      </div>

      {rebootError && <ErrorBox message={rebootError} />}
    </div>
  );
}
