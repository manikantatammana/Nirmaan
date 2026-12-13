import { useEffect, useState } from "react";
import {
  Users,
  CheckCircle2,
  XCircle,
  CalendarCheck
} from "lucide-react";

import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

function todayDate() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
}

export default function Attendance({ projectId, role }) {
  const [workers, setWorkers] = useState([]);
  const [records, setRecords] = useState([]);
  const [date, setDate] = useState(todayDate());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canMark = role === "engineer" || role === "supervisor";

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [workerResponse, attendanceResponse] =
        await Promise.all([
          api.get(`/workers/${projectId}`),
          api.get(`/attendance/${projectId}`)
        ]);

      setWorkers(workerResponse.data);
      setRecords(attendanceResponse.data);

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [projectId]);

  async function markAttendance(workerId, status) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.post(`/attendance/${workerId}`, {
        date,
        status
      });

      setSuccess(`Attendance saved as ${status}.`);
      await loadData();

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const selectedRecords = records.filter(
    record => record.date === date
  );

  const visibleWorkers = workers.filter(worker =>
    (
      worker.is_active &&
      (!worker.joining_date || worker.joining_date <= date)
    ) ||
    selectedRecords.some(
      record => record.worker_id === worker.id
    )
  );

  const filteredWorkers = visibleWorkers.filter(worker =>
    `${worker.name} ${worker.trade || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const present = selectedRecords.filter(
    r => r.status === "present"
  ).length;

  const absent = selectedRecords.filter(
    r => r.status === "absent"
  ).length;

  const pending = visibleWorkers.filter(worker =>
    worker.is_active &&
    !selectedRecords.some(r => r.worker_id === worker.id)
  ).length;

  const labourCost = selectedRecords.reduce(
    (total, record) =>
      total + Number(record.labour_cost || 0),
    0
  );

  const pendingCosts = selectedRecords.filter(
    r => r.status === "present" && r.labour_cost == null
  ).length;

  return (
    <section className="operations-page">

      <div className="section-title">
        <div>
          <p className="workspace-eyebrow">DAILY OPERATIONS</p>
          <h1>Attendance</h1>
          <p className="muted">
            Manage daily workforce attendance.
          </p>
        </div>

        <input
          className="operation-date"
          type="date"
          aria-label="Attendance date"
          value={date}
          max={todayDate()}
          disabled={saving}
          onChange={e => {
            if (e.target.value) {
              setDate(e.target.value);
              setSuccess("");
            }
          }}
        />
      </div>

      {error && (
        <div className="workspace-error">{error}</div>
      )}

      {success && (
        <div className="workspace-success">{success}</div>
      )}

      {loading ? (
        <p className="muted">Loading attendance...</p>
      ) : (
        <>
          <div className="attendance-summary">

            {[
              ["Workers listed", visibleWorkers.length, Users],
              ["Present", present, CheckCircle2],
              ["Absent", absent, XCircle],
              ["Not marked", pending, CalendarCheck]
            ].map(([label, value, Icon]) => (
              <div className="operation-summary" key={label}>
                <Icon size={23} />
                <div>
                  <p>{label}</p>
                  <h2>{value}</h2>
                </div>
              </div>
            ))}

          </div>

          {role !== "supervisor" && (
            <div className="analytics-panel">
              <p className="muted">
                Calculated labour expenses for selected date
              </p>

              <h2>₹{labourCost.toLocaleString("en-IN")}</h2>

              {pendingCosts > 0 && (
                <p className="pending-wage">
                  {pendingCosts} attendance record(s) have
                  pending wage assignments. Expenses are incomplete.
                </p>
              )}
            </div>
          )}

          <input
            className="operation-search"
            placeholder="Search workers..."
            aria-label="Search workers"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="operation-table-wrapper">

            <table className="operation-table responsive-records">

              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Trade</th>
                  <th>Attendance</th>
                </tr>
              </thead>

              <tbody>

                {filteredWorkers.map(worker => {
                  const record = selectedRecords.find(
                    r => r.worker_id === worker.id
                  );

                  return (
                    <tr key={worker.id}>

                      <td data-label="Worker">
                        <div className="worker-identity">

                          <div className="worker-avatar">
                            {worker.name[0].toUpperCase()}
                          </div>

                          <div>
                            <strong>{worker.name}</strong>

                            {!worker.is_active && (
                              <p className="muted">Removed</p>
                            )}
                          </div>

                        </div>
                      </td>

                      <td data-label="Trade">{worker.trade}</td>

                      <td data-label="Attendance">
                        {record ? (
                          <span
                            className={`attendance-status ${record.status}`}
                          >
                            {record.status}
                          </span>
                        ) : canMark && worker.is_active ? (
                          <div className="attendance-actions">

                            <button
                              className="present-button"
                              disabled={saving}
                              onClick={() =>
                                markAttendance(worker.id, "present")
                              }
                            >
                              Present
                            </button>

                            <button
                              className="absent-button"
                              disabled={saving}
                              onClick={() =>
                                markAttendance(worker.id, "absent")
                              }
                            >
                              Absent
                            </button>

                          </div>
                        ) : (
                          <span className="muted">Not marked</span>
                        )}
                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

            {filteredWorkers.length === 0 && (
              <div className="empty-state">
                <Users size={35} />
                <h3>No workers found</h3>
              </div>
            )}

          </div>

          {canMark && (
            <p className="muted">
              Attendance is saved immediately.
              Existing records cannot currently be edited.
            </p>
          )}

        </>
      )}

    </section>
  );
}