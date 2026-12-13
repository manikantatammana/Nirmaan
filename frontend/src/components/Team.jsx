import { useEffect, useState } from "react";
import { Users, UserPlus, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

export default function Team({ projectId, projectName, engineerName, onCreate }) {
  const [members, setMembers] = useState([]);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [version, setVersion] = useState(0);
  const base = `/projects/${projectId}/members`;

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(base)
      .then(({ data }) => { if (active) setMembers(data); })
      .catch(err => { if (active) setError(getErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [base, version]);

  async function assign(event) {
    event.preventDefault();
    if (!username.trim()) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await api.post(`${base}/assign`, { username: username.trim() });
      setUsername("");
      setSuccess("Member assigned successfully.");
      setVersion(v => v + 1);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  async function remove(member) {
    if (!window.confirm(`Remove ${member.name}'s access to ${projectName}? Their account and historical records will remain.`)) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await api.delete(`${base}/${member.id}`);
      setSuccess("Project access removed.");
      setVersion(v => v + 1);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="operations-page">
      <section className="analytics-panel">
        <div className="section-title"><h1>Project team</h1><Users size={24} /></div>
        <p className="muted">{projectName}</p>
        <div className="expense-row"><span>Project engineer</span><strong>{engineerName}</strong></div>
        <div className="quick-grid">
          <button disabled={busy} onClick={() => onCreate("supervisor")}><UserPlus size={20} /> Add supervisor</button>
          <button disabled={busy} onClick={() => onCreate("owner")}><Users size={20} /> Add owner</button>
        </div>
      </section>
      <section className="analytics-panel">
        <h3>Assign existing member</h3>
        <p className="muted">Use the username of a member already assigned to one of your projects.</p>
        <form className="workspace-form" onSubmit={assign}>
          <label>Username<input value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={100} required disabled={busy} /></label>
          <button className="action-button" disabled={busy || loading} type="submit">Assign member</button>
        </form>
      </section>
      {error && <div className="workspace-error" role="alert">{error}</div>}
      {success && <div className="workspace-success" role="status">{success}</div>}
      <section className="analytics-panel">
        <div className="section-title"><h3>Assigned members</h3><span className="muted">{members.length} members</span></div>
        {loading ? <p className="muted">Loading members...</p> : members.length === 0 ? <p className="muted">No members assigned.</p> : (
          <div className="operation-table-wrapper">
            <table className="operation-table responsive-records">
              <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Access</th></tr></thead>
              <tbody>{members.map(member => (
                <tr key={member.id}>
                  <td data-label="Name">{member.name}</td><td data-label="Username">{member.username}</td><td data-label="Role">{member.role}</td>
                  <td data-label="Access"><button className="icon-button danger-icon" disabled={busy || loading} onClick={() => remove(member)} aria-label={`Remove ${member.name}`} title="Remove project access"><Trash2 size={18} /></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
