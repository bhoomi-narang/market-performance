import { useEffect, useState } from "react";

import {
  performanceService,
} from "../services/performanceService";

function StatCard({ label, value, description }) {
  return (
    <div className="overview-card">
      <span>{label}</span>
      <h2>{value}</h2>
      <p>{description}</p>
    </div>
  );
}

function getError(error) {
  const data = error.response?.data;

  if (!data) {
    return "Unable to load overview data.";
  }

  return (
    data.detail ||
    data.error ||
    JSON.stringify(data)
  );
}

export default function Overview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOverview() {
      try {
        const [
          regions,
          vessels,
          records,
          aggregated,
        ] = await Promise.all([
          performanceService.getRegions(),
          performanceService.getVessels(),
          performanceService.getPerformance(),
          performanceService.getAggregatedDashboard(),
        ]);

        setData({
          regions,
          vessels,
          records,
          aggregated,
        });
      } catch (err) {
        setError(getError(err));
      } finally {
        setLoading(false);
      }
    }

    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        Loading overview...
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert error">
        {error}
      </div>
    );
  }

  const activeRegions = data.regions.filter(
    (item) => item.is_active
  ).length;

  const activeVessels = data.vessels.filter(
    (item) => item.is_active
  ).length;

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h1>Overview</h1>
          <p>
            Summary of vessel operations and
            performance records.
          </p>
        </div>
      </div>

      <div className="overview-grid">
        <StatCard
          label="Total Regions"
          value={data.regions.length}
          description={`${activeRegions} active regions`}
        />

        <StatCard
          label="Total Vessels"
          value={data.vessels.length}
          description={`${activeVessels} active vessels`}
        />

        <StatCard
          label="Performance Records"
          value={data.records.length}
          description="Records returned by the API"
        />

        <StatCard
          label="Total Hire Rate"
          value={Number(
            data.aggregated.total_hire_rate
          ).toLocaleString("en-IN")}
          description="Combined hire rate"
        />

        <StatCard
          label="Total Market Rate"
          value={Number(
            data.aggregated.total_market_rate
          ).toLocaleString("en-IN")}
          description="Combined market rate"
        />
      </div>

      <div className="panel">
        <h2>Recent Performance Records</h2>

        {data.records.length === 0 ? (
          <div className="empty-state">
            No performance records are available.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Vessel</th>
                  <th>Region</th>
                  <th>Hire Rate</th>
                  <th>Market Rate</th>
                  <th>HS Code</th>
                </tr>
              </thead>

              <tbody>
                {data.records.slice(0, 8).map((record) => (
                  <tr key={record.id}>
                    <td>{record.date}</td>
                    <td>{record.vessel_name}</td>
                    <td>{record.region_name}</td>
                    <td>{record.hire_rate}</td>
                    <td>{record.market_rate}</td>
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
