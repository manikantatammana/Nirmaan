import { useEffect, useState } from "react";
import { ClipboardList, Plus, X, Camera } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

// Photos require authentication, so fetch them through our API client.
function SitePhoto({ id }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let objectUrl;
    api.get(`/logs/photo/${id}`, { responseType: "blob" })
      .then(({ data }) => {
        if (active) {
          objectUrl = URL.createObjectURL(data);
          setUrl(objectUrl);
        }
      })
      .catch(() => { if (active) setError("Photo unavailable."); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  return url ? <img src={url} alt="Construction site update" loading="lazy" style={{width:"100%",maxHeight:320,objectFit:"contain",borderRadius:12,marginTop:16}} /> : <p className="muted">{error || "Loading photo..."}</p>;
}

export default function DailyLogs({ projectId, role }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const [photo, setPhoto] = useState(null);
  const canSubmit = role === "engineer" || role === "supervisor";

  async function loadLogs() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/logs/${projectId}`);
      setLogs(data);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadLogs(); }, [projectId]);

  function openForm() {
    setForm({ log_date: today(), work_done: "", progress: "", issues: "" });
    setPhoto(null);
    setFormError("");
    setSuccess("");
    setOpen(true);
  }
  function change(e) {
    setForm(old => ({ ...old, [e.target.name]: e.target.value }));
  }
  async function submit(e) {
    e.preventDefault();
    setFormError("");
    if (photo && (photo.size > 5*1024*1024 || !["image/jpeg","image/png"].includes(photo.type))) {
      setFormError("Choose a JPEG or PNG photo up to 5 MB.");
      return;
    }
    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key,value]) => data.append(key,value));
      if (photo) data.append("photo",photo);
      await api.post(`/logs/${projectId}`,data);
      setOpen(false);
      setSuccess("Daily log submitted successfully.");
      await loadLogs();
    } catch (e) { setFormError(getErrorMessage(e)); }
    finally { setSaving(false); }
  }
  return (
    <section className="operations-page">
      <div className="section-title">
        <div><p className="workspace-eyebrow">SITE PROGRESS</p><h1>Daily Logs</h1><p className="muted">Track construction work, issues and site photos.</p></div>
        {canSubmit && <button className="action-button" onClick={openForm}><Plus size={18}/> Add daily log</button>}
      </div>
      {error && <div className="workspace-error">{error}</div>}
      {success && <div className="workspace-success">{success}</div>}
      {loading ? <p className="muted">Loading logs...</p> : !error && <>
        <div className="attendance-summary">
          <div className="operation-summary"><ClipboardList size={24}/><div><p>Total logs</p><h2>{logs.length}</h2></div></div>
          <div className="operation-summary"><Camera size={24}/><div><p>Latest progress</p><h2>{logs.length ? `${logs[0].progress}%` : "—"}</h2></div></div>
        </div>
        {logs.map(log => <article className="analytics-panel" key={log.id}>
          <div className="section-title"><div><h3>{log.date}</h3><p className="muted">Submitted by {log.submitted_by}</p></div><strong>{log.progress}% complete</strong></div>
          <div className="progress-track"><div className="progress-fill fill-0" style={{width:`${Math.max(0,Math.min(100,Number(log.progress)))}%`}}/></div>
          <h3 style={{marginTop:18}}>Work completed</h3><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{log.work_done}</p>
          <h3 style={{marginTop:18}}>Site issues</h3><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{log.issues || "No issues reported."}</p>
          {log.photo && <SitePhoto id={log.id}/>}
        </article>)}
        {!logs.length && <div className="empty-state"><ClipboardList size={40}/><h3>No daily logs yet</h3></div>}
      </>}
      {open && <div className="modal-overlay"><section className="workspace-modal" role="dialog" aria-modal="true" aria-label="Add daily log" style={{maxHeight:"90vh",overflowY:"auto"}}>
        <div className="section-title"><h2>Add daily log</h2><button className="icon-button" aria-label="Close" disabled={saving} onClick={()=>setOpen(false)}><X size={22}/></button></div>
        <form className="workspace-form" onSubmit={submit}>
          <label>Date<input type="date" name="log_date" max={today()} value={form.log_date} onChange={change} required/></label>
          <label>Work completed<textarea name="work_done" rows={3} value={form.work_done} onChange={change} required style={{width:"100%",padding:12,background:"#19221c",color:"#f7f7f2",border:"1px solid #405347",borderRadius:8}}/></label>
          <label>Overall project progress (%)<input type="number" name="progress" min="0" max="100" step="0.01" value={form.progress} onChange={change} required/></label>
          <label>Site issues (optional)<textarea name="issues" rows={2} value={form.issues} onChange={change} style={{width:"100%",padding:12,background:"#19221c",color:"#f7f7f2",border:"1px solid #405347",borderRadius:8}}/></label>
          <label>Site photo (optional, JPEG/PNG, max 5 MB)<input type="file" accept="image/jpeg,image/png" onChange={e=>setPhoto(e.target.files[0] || null)}/></label>
          {formError && <div className="workspace-error">{formError}</div>}
          <button className="action-button" disabled={saving} type="submit">{saving ? "Submitting..." : "Submit daily log"}</button>
        </form>
      </section></div>}
    </section>
  );
}
