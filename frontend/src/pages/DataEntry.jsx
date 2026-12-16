import { useEffect, useState } from "react";

import {
  performanceService,
} from "../services/performanceService";

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getError(error) {
  const data = error.response?.data;

  if (!data) {
    return "Unable to complete the operation.";
  }

  if (data.detail) return data.detail;
  if (data.error) return data.error;

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value)
        ? value.join(", ")
        : String(value);

      return `${key}: ${message}`;
    })
    .join(" | ");
}

export default function DataEntry() {
  const [regions, setRegions] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [records, setRecords] = useState([]);

  const [form, setForm] = useState({
    date: getToday(),
    region_id: "",
    vessel: "",
    market_rate: "",
    hire_rate: "",
    hs_code: "",
  });

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    const [regionData, vesselData, performanceData] =
      await Promise.all([
        performanceService.getRegions(),
        performanceService.getVessels(),
        performanceService.getPerformance(),
      ]);

    setRegions(regionData);
    setVessels(vesselData);
    setRecords(performanceData);
  }

  useEffect(() => {
    loadData()
      .catch((err) => setError(getError(err)))
      .finally(() => setInitialLoading(false));
  }, []);

  const filteredVessels = vessels.filter(
    (vessel) =>
      vessel.is_active &&
      String(vessel.region) === String(form.region_id)
  );

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleRegionChange(e) {
    setForm((previous) => ({
      ...previous,
      region_id: e.target.value,
      vessel: "",
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.date ||
      !form.region_id ||
      !form.vessel ||
      !form.hs_code.trim()
    ) {
      setError("Please complete all fields.");
      return;
    }

    const marketRate = Number(form.market_rate);
    const hireRate = Number(form.hire_rate);

    if (
      form.market_rate === "" ||
      form.hire_rate === "" ||
      !Number.isFinite(marketRate) ||
      !Number.isFinite(hireRate) ||
      marketRate < 0 ||
      hireRate < 0
    ) {
      setError("Enter valid non-negative rates.");
      return;
    }

    setLoading(true);

    try {
      await performanceService.createPerformance({
        date: form.date,
        region_id: Number(form.region_id),
        vessel: Number(form.vessel),
        market_rate: marketRate.toFixed(2),
        hire_rate: hireRate.toFixed(2),
        hs_code: form.hs_code.trim(),
      });

      setSuccess("Performance record saved successfully.");

      setForm({
        date: getToday(),
        region_id: "",
        vessel: "",
        market_rate: "",
        hire_rate: "",
        hs_code: "",
      });

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  if (initialLoading) {
    return (
      <div className="loading-screen">
        Loading data...
      </div>
    );
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Daily Data Entry</h1>
          <p>
            Record daily market and hire rates for vessels.
          </p>
        </div>
      </div>

      <div className="panel">
        {error && (
          <div className="alert error">{error}</div>
        )}

        {success && (
          <div className="alert success">{success}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Date</label>

              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Region</label>

              <select
                name="region_id"
                value={form.region_id}
                onChange={handleRegionChange}
                required
              >
                <option value="">Select region</option>

                {regions
                  .filter((region) => region.is_active)
                  .map((region) => (
                    <option
                      key={region.id}
                      value={region.id}
                    >
                      {region.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group">
              <label>Vessel</label>

              <select
                name="vessel"
                value={form.vessel}
                onChange={handleChange}
                disabled={!form.region_id}
                required
              >
                <option value="">Select vessel</option>

                {filteredVessels.map((vessel) => (
                  <option
                    key={vessel.id}
                    value={vessel.id}
                  >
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
                value={form.market_rate}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label>Hire Rate</label>

              <input
                type="number"
                name="hire_rate"
                value={form.hire_rate}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label>HS Code</label>

              <input
                type="text"
                name="hs_code"
                value={form.hs_code}
                onChange={handleChange}
                maxLength={20}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Record"}
          </button>
        </form>
      </div>

      <div className="panel">
        <h2>Existing Performance Records</h2>

        {records.length === 0 ? (
          <div className="empty-state">
            No records found.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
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
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.date}</td>
                    <td>{record.region_name}</td>
                    <td>{record.vessel_name}</td>
                    <td>{record.market_rate}</td>
                    <td>{record.hire_rate}</td>
                    <td>{record.hs_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}