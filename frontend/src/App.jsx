import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";

import Login from "./pages/Login";
import Overview from "./pages/Overview";
import DataEntry from "./pages/DataEntry";
import ManageRegions from "./pages/ManageRegions";
import ManageVessels from "./pages/ManageVessels";
import NotFound from "./pages/NotFound";

import VesselDashboard from "./VesselDashboard";
import AggregatedDashboard from "./AggregatedDashboard";

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route
          path="/login"
          element={<Login />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={<Overview />}
            />

            <Route
              path="/individual-performance"
              element={<VesselDashboard />}
            />

            <Route
              path="/aggregated-performance"
              element={<AggregatedDashboard />}
            />

            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["ADMIN"]}
                />
              }
            >
              <Route
                path="/data-entry"
                element={<DataEntry />}
              />

              <Route
                path="/regions"
                element={<ManageRegions />}
              />

              <Route
                path="/vessels"
                element={<ManageVessels />}
              />
            </Route>
          </Route>
        </Route>

        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="*"
          element={<NotFound />}
        />
      </Routes>
    </AuthProvider>
  );
}

export default App;