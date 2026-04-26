import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../state/SessionContext";

export interface UseRouterQueryOptions {
  /** Refresh interval in ms. Set to 0 or undefined to disable polling. */
  intervalMs?: number;
  /** Disable the query (e.g., while not connected). */
  enabled?: boolean;
}

export interface RouterQueryResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Run a RouterOS API query and optionally poll it on an interval.
 *
 * The `command` argument is the words array sent to the router, e.g.
 * `["/system/resource/print"]` or `["/interface/print", "?disabled=false"]`.
 */
export function useRouterQuery<T = Record<string, string>[]>(
  command: string[] | null,
  transform?: (rows: Record<string, string>[]) => T,
  options: UseRouterQueryOptions = {},
): RouterQueryResult<T> {
  const { client, connected } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);

  const cmdKey = command ? command.join("\u0001") : null;

  const run = useCallback(async () => {
    if (!client || !connected || !command || inflight.current) return;
    inflight.current = true;
    setLoading(true);
    setError(null);
    try {
      const rows = await client.query(command);
      const value = (transform ? transform(rows) : (rows as unknown)) as T;
      setData(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
      inflight.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, connected, cmdKey]);

  useEffect(() => {
    if (!cmdKey) return;
    if (options.enabled === false) return;
    run();
    if (options.intervalMs && options.intervalMs > 0) {
      const id = window.setInterval(run, options.intervalMs);
      return () => window.clearInterval(id);
    }
  }, [cmdKey, options.intervalMs, options.enabled, run]);

  return { data, loading, error, refresh: run };
}
