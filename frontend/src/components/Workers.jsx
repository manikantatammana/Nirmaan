import { useEffect, useState } from "react";
import {
  UserPlus,
  Pencil,
  Trash2,
  RotateCcw,
  IndianRupee,
  Users,
  X
} from "lucide-react";

import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

export default function Workers({ projectId, role }) {
  const [workers, setWorkers] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("active");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const isEngineer = role === "engineer";
  const canManage = role === "engineer" || role === "supervisor";

  async function loadWorkers() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/workers/${projectId}`);
      setWorkers(response.data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWorkers();
  }, [projectId]);

  function openModal(type, worker = null) {
    setSelected(worker);
    setModal(type);
    setFormError("");
    setSuccess("");

    setForm({
      name: worker?.name || "",
      trade: worker?.trade || "",
      daily_wage: worker?.daily_wage ?? "",
      reason: ""
    });
  }

  function changeField(event) {
    setForm(previous => ({
      ...previous,
      [event.target.name]: event.target.value
    }));
  }

  async function saveWorker(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      if (modal === "add") {
        const data = {
          name: form.name,
          trade: form.trade
        };

        if (isEngineer && form.daily_wage !== "") {
          data.daily_wage = form.daily_wage;
        }

        await api.post(`/workers/${projectId}`, data);
      }

      if (modal === "edit") {
        await api.put(`/workers/items/${selected.id}`, {
          name: form.name,
          trade: form.trade
        });
      }

      if (modal === "wage") {
        await api.put(`/workers/items/${selected.id}/wage`, {
          daily_wage: form.daily_wage
        });
      }

      if (modal === "remove") {
        await api.patch(
          `/workers/items/${selected.id}/deactivate`,
          { reason: form.reason }
        );
      }

      if (modal === "restore") {
        await api.patch(
          `/workers/items/${selected.id}/restore`
        );
      }

      setModal(null);
      setSuccess("Worker information updated successfully.");
      await loadWorkers();

    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const activeWorkers = workers.filter(w => w.is_active);
  const removedWorkers = workers.filter(w => !w.is_active);

  const filteredWorkers = workers.filter(worker => {
    const matchesSearch =
      `${worker.name} ${worker.trade || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "active" && worker.is_active) ||
      (filter === "removed" && !worker.is_active);

    return matchesSearch && matchesFilter;
  });

  const titles = {
    add: "Add worker",
    edit: "Edit worker",
    wage: "Assign daily wage",
    remove: "Remove worker",
    restore: "Restore worker"
  };

  return (
    <section className="operations-page">

      <div className="section-title">
        <div>
          <p className="workspace-eyebrow">SITE WORKFORCE</p>
          <h1>Workers</h1>
          <p className="muted">
            Manage your construction workforce.
          </p>
        </div>

        {canManage && (
          <button
            className="action-button"
            onClick={() => openModal("add")}
          >
            <UserPlus size={18} /> Add worker
          </button>
        )}
      </div>

      <div className="attendance-summary">

        <div className="operation-summary">
          <Users size={24} />
          <div>
            <p>Total workers</p>
            <h2>{loading || error ? "—" : workers.length}</h2>
          </div>
        </div>

        <div className="operation-summary">
          <Users size={24} />
          <div>
            <p>Active workers</p>
            <h2>{loading || error ? "—" : activeWorkers.length}</h2>
          </div>
        </div>

        <div className="operation-summary">
          <Trash2 size={24} />
          <div>
            <p>Removed workers</p>
            <h2>{loading || error ? "—" : removedWorkers.length}</h2>
          </div>
        </div>

        {role !== "supervisor" && (
          <div className="operation-summary">
            <IndianRupee size={24} />
            <div>
              <p>Active workers with pending wages</p>
              <h2>
                {loading || error
                  ? "—"
                  : activeWorkers.filter(
                      w => w.daily_wage == null
                    ).length}
              </h2>
            </div>
          </div>
        )}

      </div>

      <div className="worker-toolbar">

        <input
          className="operation-search"
          placeholder="Search workers..."
          aria-label="Search workers"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="worker-filters">
          {["active", "removed", "all"].map(item => (
            <button
              key={item}
              className={filter === item ? "active-filter" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

      </div>

      {error && (
        <div className="workspace-error">{error}</div>
      )}

      {success && (
        <div className="workspace-success">{success}</div>
      )}

      {loading && <p className="muted">Loading workers...</p>}

      {!loading && !error && (
        <div className="operation-table-wrapper">

          <table className="operation-table responsive-records">

            <thead>
              <tr>
                <th>Worker</th>
                <th>Trade</th>
                <th>Joining date</th>

                {role !== "supervisor" && <th>Daily wage</th>}

                <th>Status</th>

                {canManage && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>

              {filteredWorkers.map(worker => (
                <tr key={worker.id}>

                  <td data-label="Worker">
                    <div className="worker-identity">
                      <div className="worker-avatar">
                        {worker.name[0].toUpperCase()}
                      </div>

                      <strong>{worker.name}</strong>
                    </div>
                  </td>

                  <td data-label="Trade">{worker.trade}</td>

                  <td data-label="Joining date">{worker.joining_date || "—"}</td>

                  {role !== "supervisor" && (
                    <td data-label="Daily wage">
                      {worker.daily_wage == null ? (
                        <span className="pending-wage">
                          Pending
                        </span>
                      ) : (
                        `₹${Number(worker.daily_wage)
                          .toLocaleString("en-IN")}`
                      )}
                    </td>
                  )}

                  <td data-label="Status">
                    <span
                      className={`attendance-status ${
                        worker.is_active ? "present" : "absent"
                      }`}
                      title={worker.removal_reason || ""}
                    >
                      {worker.is_active ? "Active" : "Removed"}
                    </span>
                  </td>

                  {canManage && (
                    <td data-label="Actions">
                      <div className="worker-actions">

                        {!!worker.is_active && (
                          <button
                            title="Edit worker"
                            aria-label="Edit worker"
                            onClick={() => openModal("edit", worker)}
                          >
                            <Pencil size={17} />
                          </button>
                        )}

                        {isEngineer && (
                          <button
                            title="Assign or update wage"
                            aria-label="Assign or update wage"
                            onClick={() => openModal("wage", worker)}
                          >
                            <IndianRupee size={17} />
                          </button>
                        )}

                        {!!worker.is_active && (
                          <button
                            className="danger-icon"
                            title="Remove worker"
                            aria-label="Remove worker"
                            onClick={() => openModal("remove", worker)}
                          >
                            <Trash2 size={17} />
                          </button>
                        )}

                        {!worker.is_active && isEngineer && (
                          <button
                            title="Restore worker"
                            aria-label="Restore worker"
                            onClick={() => openModal("restore", worker)}
                          >
                            <RotateCcw size={17} />
                          </button>
                        )}

                      </div>
                    </td>
                  )}

                </tr>
              ))}

            </tbody>

          </table>

          {filteredWorkers.length === 0 && (
            <div className="empty-state">
              <Users size={35} />
              <h3>No workers found</h3>
            </div>
          )}

        </div>
      )}

      {modal && (
        <div className="modal-overlay">

          <section
            className="workspace-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="worker-modal-title"
          >

            <div className="section-title">

              <h2 id="worker-modal-title">{titles[modal]}</h2>

              <button
                className="icon-button"
                aria-label="Close"
                disabled={saving}
                onClick={() => setModal(null)}
              >
                <X size={22} />
              </button>

            </div>

            <form
              className="workspace-form"
              onSubmit={saveWorker}
            >

              {(modal === "add" || modal === "edit") && (
                <>
                  <label>
                    Worker name
                    <input
                      name="name"
                      value={form.name}
                      onChange={changeField}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>
                    Trade
                    <input
                      name="trade"
                      value={form.trade}
                      onChange={changeField}
                      maxLength={100}
                      placeholder="Mason, electrician..."
                      required
                    />
                  </label>
                </>
              )}

              {((modal === "add" && isEngineer) ||
                modal === "wage") && (
                <label>
                  Daily wage (INR)
                  <input
                    name="daily_wage"
                    type="number"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    value={form.daily_wage}
                    onChange={changeField}
                    required={modal === "wage"}
                  />
                </label>
              )}

              {modal === "add" && !isEngineer && (
                <p className="muted">
                  The engineer will assign the daily wage.
                </p>
              )}

              {modal === "wage" && (
                <p className="muted">
                  Pending labour expenses will be calculated
                  automatically. Previously calculated expenses
                  will not change.
                </p>
              )}

              {modal === "remove" && (
                <>
                  <p>
                    Remove {selected.name} from the active workforce?
                    Previous attendance and expenses will be preserved.
                  </p>

                  <label>
                    Reason for removal
                    <input
                      name="reason"
                      value={form.reason}
                      onChange={changeField}
                      maxLength={255}
                      required
                    />
                  </label>
                </>
              )}

              {modal === "restore" && (
                <p>
                  Restore {selected.name} to the active workforce?
                </p>
              )}

              {formError && (
                <div className="workspace-error">{formError}</div>
              )}

              <button
                className={
                  modal === "remove"
                    ? "danger-button"
                    : "action-button"
                }
                type="submit"
                disabled={saving}
              >
                {saving ? "Saving..." : titles[modal]}
              </button>

            </form>

          </section>

        </div>
      )}

    </section>
  );
}