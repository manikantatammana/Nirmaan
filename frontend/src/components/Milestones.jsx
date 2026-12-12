import { useEffect, useState } from "react";
import { Flag, Plus, X, Pencil, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

export default function Milestones({ projectId, role }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", target_date: "", target_progress: "" });
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/milestones/${projectId}`);
      setItems(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [projectId]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      if (selected) {
        await api.put(`/milestones/${projectId}/items/${selected.id}`, form);
      } else {
        await api.post(`/milestones/${projectId}`, form);
      }
      setOpen(false);
      setSuccess(selected ? "Milestone updated successfully." : "Milestone added successfully.");
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}? Planned progress will be recalculated.`)) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.delete(`/milestones/${projectId}/items/${item.id}`);
      setSuccess("Milestone deleted successfully.");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function edit(item) {
    setSelected(item);
    setForm({ name: item.name, target_date: item.target_date, target_progress: item.target_progress });
    setFormError("");
    setSuccess("");
    setOpen(true);
  }

  return (
    <section className="operations-page">
      <div className="section-title">
        <div><p className="workspace-eyebrow">PROJECT PLANNING</p><h1>Milestones</h1><p className="muted">Construction targets and cumulative progress.</p></div>
        {role === "engineer" && <button className="action-button" disabled={saving} onClick={() => { setSelected(null); setForm({ name: "", target_date: "", target_progress: "" }); setFormError(""); setSuccess(""); setOpen(true); }}><Plus size={18} /> Add milestone</button>}
      </div>
      {error && <div className="workspace-error">{error}</div>}
      {success && <div className="workspace-success">{success}</div>}
      {loading ? <p className="muted">Loading milestones...</p> : (
        <div className="analytics-panel">
          <h3>Project targets ({items.length})</h3>
          {items.map(item => <div className="progress-item" key={item.id}>
            <div className="progress-label"><strong>{item.name}</strong><span>{item.target_progress}%</span></div>
            <div className="progress-track"><div className="progress-fill fill-0" style={{ width: `${Number(item.target_progress)}%` }} /></div>
            <p className="muted">Target date: {item.target_date}</p>
            {role === "engineer" && <div className="worker-actions">
              <button disabled={saving} title="Edit milestone" aria-label="Edit milestone" onClick={() => edit(item)}><Pencil size={17} /></button>
              <button disabled={saving} className="danger-icon" title="Delete milestone" aria-label="Delete milestone" onClick={() => remove(item)}><Trash2 size={17} /></button>
            </div>}
          </div>)}
          {!items.length && <div className="empty-state"><Flag size={35} /><h3>No milestones yet</h3><p>Time-based planning applies until milestones are added.</p></div>}
          <p className="muted">Bars represent planned cumulative targets, not completed work.</p>
        </div>
      )}
      {open && <div className="modal-overlay"><section className="workspace-modal" role="dialog" aria-modal="true" aria-label={selected ? "Edit milestone" : "Add milestone"}>
        <div className="section-title"><h2>{selected ? "Edit milestone" : "Add milestone"}</h2><button className="icon-button" aria-label="Close" disabled={saving} onClick={() => setOpen(false)}><X size={22} /></button></div>
        <form className="workspace-form" onSubmit={save}>
          <label>Milestone name<input required maxLength={150} value={form.name} onChange={e => setForm({...form, name:e.target.value})} /></label>
          <label>Target date<input required type="date" value={form.target_date} onChange={e => setForm({...form, target_date:e.target.value})} /></label>
          <label>Cumulative target progress (%)<input required type="number" min="0.01" max="100" step="0.01" value={form.target_progress} onChange={e => setForm({...form, target_progress:e.target.value})} /></label>
          <p className="muted">Targets must increase with date. A target on the project end date must be 100%.</p>
          {formError && <div className="workspace-error">{formError}</div>}
          <button className="action-button" disabled={saving}>{saving ? "Saving..." : selected ? "Save changes" : "Add milestone"}</button>
        </form>
      </section></div>}
    </section>
  );
}
