import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import api from "./api";

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;

  const record = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <p>
        <strong>Date:</strong> {record.date}
      </p>
      <p>
        <strong>Hire Rate:</strong> {record.hire_rate}
      </p>
      <p>
        <strong>Market Rate:</strong> {record.market_rate}
      </p>
      <p>
        <strong>HS Code:</strong> {record.hs_code}
      </p>
    </div>
  );
}

export default function VesselDashboard() {
  const [vessels, setVessels] = useState([]);
  const [vesselId, setVesselId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadVessels = async () => {
      try {
        const response = await api.get("vessels/");
        const data = response.data.results ?? response.data;

        setVessels(data.filter((vessel) => vessel.is_active));
      } catch {
        setError("Unable to load vessels.");
      }
    };

    loadVessels();
  }, []);

  const fetchPerformance = async () => {
    if (!vesselId) {
      setError("Please select a vessel.");
      return;
    }

    if (fromDate && toDate && fromDate > toDate) {
      setError("From Date cannot be later than To Date.");
      return;
    }

    setLoading(true);
    setError("");
    setRecords([]);

    try {
      const response = await api.get("dashboard/vessel/", {
        params: {
          vessel_id: vesselId,
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
        },
      });

      setRecords(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to load vessel performance."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="dashboard-panel">
      <h2>Individual Vessel Performance</h2>
      <p className="dashboard-subtitle">
        Compare daily hire rates against market rates.
      </p>

      <div className="dashboard-filters">
        <div>
          <label>Select Vessel</label>
          <select
            value={vesselId}
            onChange={(e) => setVesselId(e.target.value)}
          >
            <option value="">Choose a vessel</option>
            {vessels.map((vessel) => (
              <option key={vessel.id} value={vessel.id}>
                {vessel.name} — {vessel.region_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div>
          <label>To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

        <button onClick={fetchPerformance} disabled={loading}>
          {loading ? "Loading..." : "Apply Filters"}
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}

      {!loading && records.length === 0 && !error && (
        <div className="empty-state">
          Select a vessel and apply filters to view performance data.
        </div>
      )}

      {records.length > 0 && (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={400}>
            <LineChart
              data={records}
              margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="date" />

              <YAxis />

              <Tooltip content={<CustomTooltip />} />

              <Legend />

              <Line
                type="monotone"
                dataKey="hire_rate"
                name="Hire Rate"
                stroke="#eab308"
                strokeWidth={3}
                activeDot={{ r: 7 }}
              />

              <Line
                type="monotone"
                dataKey="market_rate"
                name="Market Rate"
                stroke="#2563eb"
                strokeWidth={3}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}