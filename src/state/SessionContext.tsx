import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { RouterOSClient } from "../lib/routeros/client";
import {
  getActiveClient,
  setActiveClient,
} from "../lib/connection";
import type { SavedProfile } from "../lib/connection";

export interface SessionState {
  profile: SavedProfile | null;
  connected: boolean;
  connecting: boolean;
  error: string | null;
  connect: (
    profile: SavedProfile,
    password: string,
  ) => Promise<void>;
  disconnect: () => Promise<void>;
  client: RouterOSClient | null;
}

const Ctx = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<SavedProfile | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [client, setClient] = useState<RouterOSClient | null>(getActiveClient());

  useEffect(() => {
    return () => {
      const c = getActiveClient();
      if (c) {
        c.close().catch(() => undefined);
        setActiveClient(null);
      }
    };
  }, []);

  const connect = useCallback(
    async (p: SavedProfile, password: string) => {
      setConnecting(true);
      setError(null);
      const newClient = new RouterOSClient();
      try {
        await newClient.connect({
          host: p.host,
          port: p.port,
          username: p.username,
          password,
        });
        setActiveClient(newClient);
        setClient(newClient);
        setProfile(p);
        setConnected(true);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Error desconocido";
        setError(msg);
        setConnected(false);
        await newClient.close().catch(() => undefined);
        throw e;
      } finally {
        setConnecting(false);
      }
    },
    [],
  );

  const disconnect = useCallback(async () => {
    const c = getActiveClient();
    if (c) {
      await c.close().catch(() => undefined);
    }
    setActiveClient(null);
    setClient(null);
    setConnected(false);
    setProfile(null);
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      profile,
      connected,
      connecting,
      error,
      connect,
      disconnect,
      client,
    }),
    [profile, connected, connecting, error, connect, disconnect, client],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession must be used within SessionProvider");
  return v;
}
