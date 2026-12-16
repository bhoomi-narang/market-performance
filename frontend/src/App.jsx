
import { useEffect, useState } from "react";
import api from "./api";
import VesselDashboard from "./VesselDashboard";
import AggregatedDashboard from "./AggregatedDashboard";

function getToday() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return "Something went wrong. Please try again.";
  }

  if (data.error) return data.error;

  if (typeof data === "string") return data;

  return Object.entries(data)
    .map(([key, value]) => {
      return `${key}: ${Array.isArray(value) ? value.join(", ") : value}`;
    })
    .join(" | ");
}

function App() {
  // Authentication
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Navigation
  const [activePage, setActivePage] = useState("entry");

  // Master data
  const [regions, setRegions] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [records, setRecords] = useState([]);

  // Data entry form
  const [formData, setFormData] = useState({
    date: getToday(),
    region_id: "",
    vessel: "",
    market_rate: "",
    hire_rate: "",
    hs_code: "",
  });

  // Messages and loading
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.role === "ADMIN";

  // ---------------- LOGIN ----------------

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoginError("");
    setLoginLoading(true);

    try {
      const response = await api.post("auth/login/", {
        username,
        password,
      });

      sessionStorage.setItem("access_token", response.data.access);
      sessionStorage.setItem("refresh_token", response.data.refresh);

      setUser(response.data.user);
      setActivePage("entry");
      setPassword("");
    } catch (error) {
      setLoginError(
        error.response?.data?.detail ||
        "Invalid username or password."
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // ---------------- LOAD DATA ----------------

  const loadData = async () => {
    try {
      const [
        regionResponse,
        vesselResponse,
        performanceResponse,
      ] = await Promise.all([
        api.get("regions/"),
        api.get("vessels/"),
        api.get("performance/"),
      ]);

      setRegions(
        regionResponse.data.results ?? regionResponse.data
      );

      setVessels(
        vesselResponse.data.results ?? vesselResponse.data
      );

      setRecords(
        performanceResponse.data.results ?? performanceResponse.data
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  // ---------------- FORM HANDLING ----------------

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegionChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      region_id: e.target.value,
      vessel: "",
    }));
  };

  const filteredVessels = vessels.filter(
    (vessel) =>
      vessel.is_active &&
      String(vessel.region) === String(formData.region_id)
  );

  // ---------------- SAVE PERFORMANCE ----------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSuccessMessage("");
    setErrorMessage("");

    if (
      !formData.date ||
      !formData.region_id ||
      !formData.vessel ||
      formData.market_rate === "" ||
      formData.hire_rate === "" ||
      !formData.hs_code.trim()
    ) {
      setErrorMessage("Please fill in all fields.");
      return;
    }

    if (
      Number(formData.market_rate) < 0 ||
      Number(formData.hire_rate) < 0
    ) {
      setErrorMessage("Rates cannot be negative.");
      return;
    }

    setLoading(true);

    try {
      await api.post("performance/", {
        date: formData.date,
        region_id: Number(formData.region_id),
        vessel: Number(formData.vessel),
        market_rate: formData.market_rate,
        hire_rate: formData.hire_rate,
        hs_code: formData.hs_code.trim(),
      });

      setSuccessMessage("Performance record saved successfully.");

      setFormData({
        date: getToday(),
        region_id: "",
        vessel: "",
        market_rate: "",
        hire_rate: "",
        hs_code: "",
      });

      await loadData();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  // ---------------- LOGOUT ----------------

  const handleLogout = () => {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");

    setUser(null);
    setUsername("");
    setPassword("");

    setRegions([]);
    setVessels([]);
    setRecords([]);

    setActivePage("entry");
    setSuccessMessage("");
    setErrorMessage("");
  };

  // ---------------- LOGIN SCREEN ----------------

  if (!user) {
    return (
      <div className="login-container">
        <div className="login-card">

          <h1>Market Performance</h1>

          <p>Sign in to access the dashboard.</p>

          {loginError && (
            <div className="alert error">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>

            <div className="form-group">
              <label>Username</label>

              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>

            <button type="submit" disabled={loginLoading}>
              {loginLoading ? "Signing in..." : "Login"}
            </button>

          </form>
        </div>
      </div>
    );
  }

  // ---------------- MAIN APPLICATION ----------------

  return (
    <div className="app-container">

      {/* HEADER */}

      <header className="navbar">

        <div>
          <h2>Market Performance</h2>

          <span>
            Logged in as: {user.username} ({user.role})
          </span>
        </div>

        <button onClick={handleLogout}>
          Logout
        </button>

      </header>

      {/* NAVIGATION */}

      <nav className="dashboard-navigation">

        {isAdmin && (
          <button
            className={activePage === "entry" ? "active" : ""}
            onClick={() => {
              setActivePage("entry");
              setErrorMessage("");
              setSuccessMessage("");
            }}
          >
            Data Entry
          </button>
        )}

        <button
          className={activePage === "vessel" ? "active" : ""}
          onClick={() => {
            setActivePage("vessel");
            setErrorMessage("");
            setSuccessMessage("");
          }}
        >
          Individual Vessel Dashboard
        </button>

        <button
          className={activePage === "aggregated" ? "active" : ""}
          onClick={() => {
            setActivePage("aggregated");
            setErrorMessage("");
            setSuccessMessage("");
          }}
        >
          Aggregated Dashboard
        </button>

      </nav>

      <main className="main-content">

        {/* DATA ENTRY */}

        {activePage === "entry" && isAdmin && (
          <>

            <section className="panel">

              <h2>Daily Performance Data Entry</h2>

              <p>
                Enter daily vessel market and hire rate information.
              </p>

              {successMessage && (
                <div className="alert success">
                  {successMessage}
                </div>
              )}

              {errorMessage && (
                <div className="alert error">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>

                <div className="form-grid">

                  <div className="form-group">
                    <label>Date</label>

                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Region</label>

                    <select
                      name="region_id"
                      value={formData.region_id}
                      onChange={handleRegionChange}
                      required
                    >
                      <option value="">Select Region</option>

                      {regions
                        .filter((region) => region.is_active)
                        .map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Vessel</label>

                    <select
                      name="vessel"
                      value={formData.vessel}
                      onChange={handleInputChange}
                      disabled={!formData.region_id}
                      required
                    >
                      <option value="">Select Vessel</option>

                      {filteredVessels.map((vessel) => (
                        <option key={vessel.id} value={vessel.id}>
                          {vessel.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Market Rate</label>

                    <input
                      type="number"
                      name="market_rate"
                      value={formData.market_rate}
                      onChange={handleInputChange}
                      min="0"
                      step="0.01"
                      placeholder="Enter market rate"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Hire Rate</label>

                    <input
                      type="number"
                      name="hire_rate"
                      value={formData.hire_rate}
                      onChange={handleInputChange}
                      min="0"
                      step="0.01"
                      placeholder="Enter hire rate"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>HS Code</label>

                    <input
                      type="text"
                      name="hs_code"
                      value={formData.hs_code}
                      onChange={handleInputChange}
                      placeholder="Enter HS code"
                      required
                    />
                  </div>

                </div>

                <button type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Save Record"}
                </button>

              </form>

            </section>

            {/* PERFORMANCE RECORDS */}

            <section className="panel">

              <h2>Performance Records</h2>

              <div className="table-wrapper">

                <table className="data-table">

                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Region</th>
                      <th>Vessel</th>
                      <th>Market Rate</th>
                      <th>Hire Rate</th>
                      <th>HS Code</th>
                    </tr>
                  </thead>

                  <tbody>

                    {records.length === 0 ? (
                      <tr>
                        <td colSpan="6">
                          No performance records available.
                        </td>
                      </tr>
                    ) : (
                      records.map((record) => (
                        <tr key={record.id}>
                          <td>{record.date}</td>
                          <td>{record.region_name}</td>
                          <td>{record.vessel_name}</td>
                          <td>{record.market_rate}</td>
                          <td>{record.hire_rate}</td>
                          <td>{record.hs_code}</td>
                        </tr>
                      ))
                    )}

                  </tbody>

                </table>

              </div>

            </section>

          </>
        )}

        {/* OFFICE USER DATA ENTRY RESTRICTION */}

        {activePage === "entry" && !isAdmin && (
          <section className="panel">
            <h2>Access Restricted</h2>

            <p>
              Office Users cannot enter or modify performance data.
              Use the dashboards to view vessel performance.
            </p>
          </section>
        )}

        {/* INDIVIDUAL VESSEL DASHBOARD */}

        {activePage === "vessel" && (
          <VesselDashboard />
        )}

        {/* AGGREGATED DASHBOARD */}

        {activePage === "aggregated" && (
          <AggregatedDashboard />
        )}

      </main>

    </div>
  );
}

export default App;
