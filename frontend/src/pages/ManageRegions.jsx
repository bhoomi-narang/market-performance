import { useEffect, useState } from "react";

import {
  performanceService,
} from "../services/performanceService";

export default function ManageRegions() {
  const [regions, setRegions] = useState([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadRegions() {
    const data = await performanceService.getRegions();
    setRegions(data);
  }

  useEffect(() => {
    loadRegions()
      .catch(() => setError("Unable to load regions."))
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setIsActive(true);
    setEditingId(null);
  }

  function editRegion(region) {
    setEditingId(region.id);
    setName(region.name);
    setDescription(region.description || "");
    setIsActive(region.is_active);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Region name is required.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        is_active: isActive,
      };

      if (editingId) {
        await performanceService.updateRegion(
          editingId,
          payload
        );

        setSuccess("Region updated successfully.");
      } else {
        await performanceService.createRegion(payload);

        setSuccess("Region created successfully.");
      }

      resetForm();
      await loadRegions();
    } catch (err) {
      setError(
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        "Unable to save region."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteRegion(id) {
    if (
      !window.confirm(
        "Delete this region? This may be blocked if vessels reference it."
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await performanceService.deleteRegion(id);
      setSuccess("Region deleted successfully.");
      await loadRegions();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete region. It may be referenced by vessels."
      );
    }
  }

  if (loading) {
    return <div className="loading-screen">Loading regions...</div>;
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">MASTER DATA</p>
          <h1>Manage Regions</h1>
          <p>Create and maintain operating regions.</p>
        </div>
      </div>

      <div className="panel">
        <h2>
          {editingId ? "Edit Region" : "Create Region"}
        </h2>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Region Name</label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>

              <input
                value={description}
                onChange={(e) =>
                  setDescription(e.target.value)
                }
              />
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
                ? "Update Region"
                : "Create Region"}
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
        <h2>Region List</h2>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {regions.map((region) => (
                <tr key={region.id}>
                  <td>{region.name}</td>
                  <td>{region.description || "—"}</td>
                  <td>
                    {region.is_active ? "Active" : "Inactive"}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        onClick={() => editRegion(region)}
                      >
                        Edit
                      </button>

                      <button
                        className="danger-button"
                        onClick={() => deleteRegion(region.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {regions.length === 0 && (
                <tr>
                  <td colSpan="4">No regions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}