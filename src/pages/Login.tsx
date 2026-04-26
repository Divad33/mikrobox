import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Plus, Router, Trash2 } from "lucide-react";
import { useSession } from "../state/SessionContext";
import {
  getLastProfileId,
  loadProfiles,
  removeProfile,
  setLastProfile,
  upsertProfile,
} from "../lib/connection";
import type { SavedProfile } from "../lib/connection";

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function LoginPage() {
  const { connect, connecting, error: sessionError } = useSession();
  const navigate = useNavigate();

  const [profiles, setProfiles] = useState<SavedProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string | "new">("new");

  const [name, setName] = useState("Mi MikroTik");
  const [host, setHost] = useState("192.168.88.1");
  const [port, setPort] = useState(8728);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const all = await loadProfiles();
      setProfiles(all);
      const last = await getLastProfileId();
      if (last && all.some((p) => p.id === last)) {
        setSelectedId(last);
      } else if (all.length > 0) {
        setSelectedId(all[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedId === "new") {
      setName("Mi MikroTik");
      setHost("192.168.88.1");
      setPort(8728);
      setUsername("admin");
      setPassword("");
      setRemember(false);
      return;
    }
    const p = profiles.find((x) => x.id === selectedId);
    if (!p) return;
    setName(p.name);
    setHost(p.host);
    setPort(p.port);
    setUsername(p.username);
    setPassword(p.password ?? "");
    setRemember(p.rememberPassword);
  }, [selectedId, profiles]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const profile: SavedProfile = {
      id: selectedId === "new" ? newId() : selectedId,
      name: name.trim() || host,
      host: host.trim(),
      port: Number(port) || 8728,
      username: username.trim(),
      password: remember ? password : undefined,
      rememberPassword: remember,
      lastUsed: Date.now(),
    };

    try {
      await connect(profile, password);
      await upsertProfile(profile);
      await setLastProfile(profile.id);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "No se pudo conectar");
    }
  };

  const onDelete = async (id: string) => {
    const remaining = await removeProfile(id);
    setProfiles(remaining);
    setSelectedId(remaining[0]?.id ?? "new");
  };

  const errorMsg = localError ?? sessionError;

  return (
    <div className="min-h-full p-6 max-w-md mx-auto flex flex-col gap-6">
      <div className="flex items-center gap-3 pt-6">
        <div className="bg-accent/20 text-accent-glow p-3 rounded-2xl">
          <Router size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">MikroBox</h1>
          <p className="text-white/50 text-sm">Administra tu MikroTik</p>
        </div>
      </div>

      {profiles.length > 0 && (
        <div className="card">
          <div className="text-xs text-white/50 mb-2">Perfiles guardados</div>
          <div className="flex flex-col gap-2">
            {profiles.map((p) => (
              <div
                key={p.id}
                className={`flex items-center gap-2 p-2 rounded-xl border ${
                  selectedId === p.id
                    ? "border-accent bg-accent/10"
                    : "border-white/5 bg-white/5"
                }`}
              >
                <button
                  type="button"
                  className="flex-1 text-left"
                  onClick={() => setSelectedId(p.id)}
                >
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-white/50 font-mono">
                    {p.username}@{p.host}:{p.port}
                  </div>
                </button>
                <button
                  type="button"
                  className="p-2 rounded-lg hover:bg-white/10 text-white/60"
                  onClick={() => onDelete(p.id)}
                  aria-label="Eliminar perfil"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className={`flex items-center gap-2 p-2 rounded-xl border border-dashed ${
                selectedId === "new"
                  ? "border-accent text-accent-glow"
                  : "border-white/20 text-white/60"
              }`}
              onClick={() => setSelectedId("new")}
            >
              <Plus size={16} />
              Nuevo perfil
            </button>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="card flex flex-col gap-3">
        <label className="text-xs text-white/50">Nombre</label>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mi MikroTik"
        />

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-xs text-white/50">Host / IP</label>
            <input
              className="input mt-1"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="192.168.88.1"
              autoCapitalize="off"
              autoCorrect="off"
              inputMode="url"
            />
          </div>
          <div>
            <label className="text-xs text-white/50">Puerto</label>
            <input
              className="input mt-1"
              value={port}
              onChange={(e) => setPort(Number(e.target.value) || 0)}
              inputMode="numeric"
            />
          </div>
        </div>

        <label className="text-xs text-white/50">Usuario</label>
        <input
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoCapitalize="off"
          autoCorrect="off"
        />

        <label className="text-xs text-white/50">Contraseña</label>
        <div className="relative">
          <input
            className="input pr-12"
            type={showPwd ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoCapitalize="off"
            autoCorrect="off"
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white/60"
            onClick={() => setShowPwd((s) => !s)}
            aria-label={showPwd ? "Ocultar" : "Mostrar"}
          >
            {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-white/70">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="accent-accent"
          />
          Recordar contraseña en este dispositivo
        </label>

        {errorMsg && (
          <div className="text-err text-sm bg-err/10 border border-err/30 rounded-xl px-3 py-2">
            {errorMsg}
          </div>
        )}

        <button className="btn-primary mt-1" disabled={connecting} type="submit">
          {connecting ? "Conectando..." : "Conectar"}
        </button>

        <p className="text-xs text-white/40 leading-snug mt-1">
          Habilita la API en tu router con{" "}
          <code className="font-mono text-white/60">/ip service enable api</code>{" "}
          y limita el acceso a tu LAN.
        </p>
      </form>
    </div>
  );
}
