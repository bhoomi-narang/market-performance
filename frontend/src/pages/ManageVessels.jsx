import { useEffect, useState } from "react";

import {
  performanceService,
} from "../services/performanceService";

export default function ManageVessels() {
  const [vessels, setVessels] = useState([]);
  const [regions, setRegions] = useState([]);

  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    const [vesselData, regionData] = await Promise.all([
      performanceService.getVessels(),
      performanceService.getRegions(),
    ]);

    setVessels(vesselData);
    setRegions(regionData);
  }

  useEffect(() => {
    loadData()
      .catch(() => setError("Unable to load master data."))
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setName("");
    setRegion("");
    setIsActive(true);
    setEditingId(null);
  }

  function editVessel(vessel) {
    setEditingId(vessel.id);
    setName(vessel.name);
    setRegion(String(vessel.region));
    setIsActive(vessel.is_active);

    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !region) {
      setError("Vessel name and region are required.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        region: Number(region),
        is_active: isActive,
      };

      if (editingId) {
        await performanceService.updateVessel(
          editingId,
          payload
        );

        setSuccess("Vessel updated successfully.");
      } else {
        await performanceService.createVessel(payload);

        setSuccess("Vessel created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        "Unable to save vessel."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteVessel(id) {
    if (
      !window.confirm(
        "Delete this vessel? This may be blocked if performance records reference it."
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await performanceService.deleteVessel(id);

      setSuccess("Vessel deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete vessel. It may have performance records."
      );
    }
  }

  if (loading) {
    return <div className="loading-screen">Loading vessels...</div>;
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">MASTER DATA</p>
          <h1>Manage Vessels</h1>
          <p>Create and maintain vessels and their regions.</p>
        </div>
      </div>

      <div className="panel">
        <h2>
          {editingId ? "Edit Vessel" : "Create Vessel"}
        </h2>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Vessel Name</label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={150}
                required
              />
            </div>

            <div className="form-group">
              <label>Region</label>

              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
              >
                <option value="">Select region</option>

                {regions
                  .filter((item) => item.is_active)
                  .map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) =>
                    setIsActive(e.target.checked)
                  }
                />
                Active
              </label>
            </div>
          </div>

          <button disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update Vessel"
                : "Create Vessel"}
          </button>

          {editingId && (
            <button
              type="button"
              className="secondary-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      <div className="panel">
        <h2>Vessel List</h2>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Region</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {vessels.map((vessel) => (
                <tr key={vessel.id}>
                  <td>{vessel.name}</td>
                  <td>{vessel.region_name}</td>
                  <td>
                    {vessel.is_active ? "Active" : "Inactive"}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        onClick={() => editVessel(vessel)}
                      >
                        Edit
                      </button>

                      <button
                        className="danger-button"
                        onClick={() => deleteVessel(vessel.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {vessels.length === 0 && (
                <tr>
                  <td colSpan="4">No vessels found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}