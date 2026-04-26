import { useMemo } from "react";
import { RefreshCw, ScrollText } from "lucide-react";
import { useRouterQuery } from "../hooks/useRouterQuery";
import { Loader, ErrorBox } from "../components/Loader";

interface LogRow {
  ".id": string;
  time?: string;
  topics?: string;
  message?: string;
}

function topicColor(topics: string | undefined): string {
  if (!topics) return "text-white/60";
  if (/error|critical/i.test(topics)) return "text-err";
  if (/warning/i.test(topics)) return "text-warn";
  if (/dhcp|wireless|firewall/i.test(topics)) return "text-accent-glow";
  return "text-white/60";
}

export function LogsPage() {
  const q = useRouterQuery<LogRow[]>(
    ["/log/print"],
    (rows) => rows as unknown as LogRow[],
    { intervalMs: 3000 },
  );

  const logs = useMemo(() => (q.data ? [...q.data].reverse() : []), [q.data]);

  return (
    <div className="flex flex-col gap-3 max-w-md mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <ScrollText size={20} className="text-accent-glow" />
          Logs
        </h2>
        <button className="btn-ghost text-sm flex items-center gap-1" onClick={q.refresh}>
          <RefreshCw size={14} className={q.loading ? "animate-spin" : ""} />
          Refrescar
        </button>
      </div>

      {q.loading && !q.data && <Loader />}
      {q.error && !q.data && <ErrorBox message={q.error} onRetry={q.refresh} />}

      <div className="card font-mono text-xs leading-relaxed">
        {logs.length === 0 ? (
          <div className="text-white/50">Sin entradas.</div>
        ) : (
          <div className="flex flex-col gap-1">
            {logs.map((l) => (
              <div key={l[".id"]} className="flex gap-2">
                <span className="text-white/40 shrink-0">{l.time ?? ""}</span>
                <span className={`${topicColor(l.topics)} shrink-0`}>
                  [{l.topics ?? "?"}]
                </span>
                <span className="text-white/85 break-words">{l.message ?? ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
