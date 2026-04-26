import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  Cable,
  Globe2,
  LogOut,
  Network,
  ScrollText,
  Wifi,
} from "lucide-react";
import { useSession } from "../state/SessionContext";

const tabs = [
  { to: "/dashboard", icon: Activity, label: "Inicio" },
  { to: "/interfaces", icon: Cable, label: "Ifaces" },
  { to: "/ips", icon: Globe2, label: "IP" },
  { to: "/dhcp", icon: Network, label: "DHCP" },
  { to: "/wireless", icon: Wifi, label: "Wi-Fi" },
  { to: "/logs", icon: ScrollText, label: "Logs" },
];

export function Layout() {
  const { profile, disconnect } = useSession();
  const navigate = useNavigate();

  const onDisconnect = async () => {
    await disconnect();
    navigate("/", { replace: true });
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-bg-soft/60 backdrop-blur sticky top-0 z-20">
        <div>
          <div className="text-xs text-white/50">Conectado a</div>
          <div className="font-semibold leading-tight">
            {profile?.name ?? profile?.host}
          </div>
          <div className="text-xs text-white/40 font-mono">
            {profile?.username}@{profile?.host}:{profile?.port}
          </div>
        </div>
        <button
          className="btn-ghost flex items-center gap-2"
          onClick={onDisconnect}
        >
          <LogOut size={16} />
          Salir
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-bg-soft/95 backdrop-blur border-t border-white/5 z-30">
        <div className="grid grid-cols-6 max-w-xl mx-auto">
          {tabs.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2 text-xs transition ${
                  isActive ? "text-accent-glow" : "text-white/60"
                }`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
