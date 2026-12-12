import { useEffect, useState } from "react";
import { FileText, Sparkles, Download, Eye, X } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function sixDaysAfter(value) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate()+6);
  return localDate(date);
}

export default function Reports({ projectId, role }) {
  const [reports, setReports] = useState([]);
  const [start, setStart] = useState(() => {
    const date = new Date(); date.setDate(date.getDate()-6); return localDate(date);
  });
  const end = sixDaysAfter(start);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get(`/reports/${projectId}`);
      setReports(response.data);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [projectId]);

  async function generate(event) {
    event.preventDefault();
    setError(""); setSuccess("");
    if (!start || end > localDate(new Date())) {
      setError("Select a seven-day period ending today or earlier."); return;
    }
    setGenerating(true);
    try {
      await api.post(`/reports/${projectId}`, { week_start: start, week_end: end });
      setSuccess("Report generated successfully.");
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setGenerating(false); }
  }

  async function download(id) {
    setDownloading(id); setError("");
    try {
      const response = await api.get(`/reports/download/${id}`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url; link.download = `Nirmaan_Report_${id}.pdf`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setDownloading(null); }
  }

  return <section className="operations-page">
    <div className="section-title"><div><p className="workspace-eyebrow">PROJECT INTELLIGENCE</p><h1>Weekly Reports</h1><p className="muted">AI-assisted construction reports and PDF downloads.</p></div></div>
    {error && <div className="workspace-error">{error}</div>}
    {success && <div className="workspace-success">{success}</div>}
    {role === "engineer" && <div className="analytics-panel">
      <h3>Generate weekly report</h3>
      <form className="workspace-form" onSubmit={generate}>
        <label>Week start<input type="date" required value={start} onChange={e=>setStart(e.target.value)} /></label>
        <label>Week end<input type="date" value={end} readOnly /></label>
        <p className="muted">Seven days inclusive. Review AI-generated reports before sharing.</p>
        <button className="action-button" disabled={generating || loading}><Sparkles size={18}/>{generating ? "Generating report..." : "Generate AI Report"}</button>
      </form>
    </div>}
    <div className="analytics-panel">
      <h3>Report history ({reports.length})</h3>
      {loading ? <p className="muted">Loading reports...</p> : !reports.length ? <div className="empty-state"><FileText size={36}/><h3>No reports yet</h3><p>Generated reports will appear here.</p></div> : reports.map(report => <div className="operation-summary" key={report.id} style={{marginTop:12}}>
        <div><strong>Weekly construction report #{report.id}</strong><p className="muted">{report.week_start} to {report.week_end}</p></div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <button className="action-button" onClick={()=>setSelected(report)}><Eye size={16}/> View report</button>
          <button className="action-button" disabled={downloading !== null} onClick={()=>download(report.id)}><Download size={16}/>{downloading===report.id ? "Downloading..." : "Download PDF"}</button>
        </div>
      </div>)}
    </div>
    {selected && <div className="modal-overlay"><section className="workspace-modal" role="dialog" aria-modal="true" aria-label="Weekly report" style={{maxWidth:760,maxHeight:"85vh",overflowY:"auto"}}>
      <div className="section-title"><h2>Weekly report #{selected.id}</h2><button className="icon-button" aria-label="Close report" onClick={()=>setSelected(null)}><X size={20}/></button></div>
      <p className="muted">{selected.week_start} to {selected.week_end}</p>
      <div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",lineHeight:1.7}}>{selected.report}</div>
    </section></div>}
  </section>;
}
