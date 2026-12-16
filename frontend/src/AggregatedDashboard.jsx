import { useState } from "react";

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

function AggregatedTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const record = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <p>
        <strong>Date:</strong> {record.date}
      </p>

      <p>
        <strong>Hire Rate Sum:</strong>{" "}
        {record.total_hire_rate}
      </p>

      <p>
        <strong>Market Rate Sum:</strong>{" "}
        {record.total_market_rate}
      </p>
    </div>
  );
}

export default function AggregatedDashboard() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchData = async () => {
    setError("");
    setData(null);

    if (fromDate && toDate && fromDate > toDate) {
      setError("From Date cannot be later than To Date.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.get("dashboard/aggregated/", {
        params: {
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
        },
      });

      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load aggregated performance."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="dashboard-panel">

      <h2>Aggregated Vessel Performance</h2>

      <p className="dashboard-subtitle">
        Combined daily hire rates and market rates across all vessels.
      </p>

      {/* DATE FILTERS */}

      <div className="dashboard-filters">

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

        <button onClick={fetchData} disabled={loading}>
          {loading ? "Loading..." : "Apply Filters"}
        </button>

      </div>

      {error && (
        <div className="alert error">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

      {data && (
        <>
          <div className="summary-grid">

            <div className="summary-card hire-card">
              <p>Hire Rate Sum</p>

              <h2>
                {data.total_hire_rate.toLocaleString("en-IN")}
              </h2>
            </div>

            <div className="summary-card market-card">
              <p>Market Rate Sum</p>

              <h2>
                {data.total_market_rate.toLocaleString("en-IN")}
              </h2>
            </div>

          </div>

          {/* CHART */}

          {data.daily_totals.length > 0 ? (
            <div className="chart-container">

              <ResponsiveContainer width="100%" height={400}>

                <LineChart
                  data={data.daily_totals}
                  margin={{
                    top: 20,
                    right: 30,
                    left: 10,
                    bottom: 10,
                  }}
                >

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="date" />

                  <YAxis />

                  <Tooltip content={<AggregatedTooltip />} />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="total_hire_rate"
                    name="Hire Rate Sum"
                    stroke="#eab308"
                    strokeWidth={3}
                    activeDot={{ r: 7 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="total_market_rate"
                    name="Market Rate Sum"
                    stroke="#2563eb"
                    strokeWidth={3}
                    activeDot={{ r: 7 }}
                  />

                </LineChart>

              </ResponsiveContainer>

            </div>
          ) : (
            <div className="empty-state">
              No performance records found for the selected date range.
            </div>
          )}
        </>
      )}

      {!data && !loading && !error && (
        <div className="empty-state">
          Select a date range and apply filters to view aggregated performance.
        </div>
      )}

    </section>
  );
}