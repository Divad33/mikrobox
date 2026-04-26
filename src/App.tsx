import {
  HashRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { SessionProvider, useSession } from "./state/SessionContext";
import { LoginPage } from "./pages/Login";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/Dashboard";
import { InterfacesPage } from "./pages/Interfaces";
import { IPsPage } from "./pages/IPs";
import { DHCPPage } from "./pages/DHCP";
import { WirelessPage } from "./pages/Wireless";
import { LogsPage } from "./pages/Logs";

function Protected({ children }: { children: React.ReactNode }) {
  const { connected } = useSession();
  if (!connected) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <SessionProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            element={
              <Protected>
                <Layout />
              </Protected>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/interfaces" element={<InterfacesPage />} />
            <Route path="/ips" element={<IPsPage />} />
            <Route path="/dhcp" element={<DHCPPage />} />
            <Route path="/wireless" element={<WirelessPage />} />
            <Route path="/logs" element={<LogsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </SessionProvider>
  );
}
