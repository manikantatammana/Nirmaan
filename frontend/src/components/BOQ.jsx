import { useEffect, useState } from "react";
import { Sparkles, Plus, Pencil, Trash2, X } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import "../styles/operations.css";

const empty = { description: "", unit: "", quantity: "", rate: "", verified: false };
const money = value => value == null ? "—" : Number(value).toLocaleString("en-IN", { style: "currency", currency: "INR" });

export default function BOQ({ projectId, role }) {
  const engineer = role === "engineer";
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [requirements, setRequirements] = useState("");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get(`/boq/${projectId}`);
      setItems(data.items);
      setTotal(data.total_verified_estimate);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [projectId]);

  async function run(action, message) {
    setBusy(true); setError(""); setSuccess("");
    try { await action(); setSuccess(message); await load(); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }
  function generate(e) {
    e.preventDefault();
    run(async () => { await api.post(`/boq/${projectId}/generate`, { requirements }); setRequirements(""); }, "Draft BOQ generated. Review and verify each item.");
  }
  function save(e) {
    e.preventDefault();
    const { id, description, unit, quantity, rate, verified } = form;
    const data = { description: description.trim(), unit: unit.trim(), quantity: quantity === "" ? null : quantity, rate: rate === "" ? null : rate };
    if (verified && (data.quantity === null || data.rate === null)) { setError("Quantity and rate are required for verification."); return; }
    run(async () => {
      if (id) await api.put(`/boq/items/${id}`, { ...data, verified });
      else await api.post(`/boq/${projectId}/items`, data);
      setForm(null);
    }, "BOQ item saved.");
  }
  function remove(item) {
    if (window.confirm(`Delete ${item.description}? This cannot be undone.`))
      run(() => api.delete(`/boq/items/${item.id}`), "BOQ item deleted.");
  }
  const allItemsTotal = items.reduce((sum, item) => sum + Number(item.amount ?? 0), 0);
  const incompleteItems = items.filter(item => item.amount == null).length;
  const field = (key, value) => setForm(old => ({ ...old, [key]: value }));
  return <section className="operations-page">
    <div className="section-title"><div><p className="workspace-eyebrow">COST ESTIMATION</p><h1>Bill of Quantities</h1><p className="muted">Estimates only — separate from actual project expenses.</p></div></div>
    {error && <div className="workspace-error">{error}</div>}
    {success && <div className="workspace-success">{success}</div>}
    {engineer && <div className="analytics-panel"><h3>Generate AI BOQ</h3><form className="workspace-form" onSubmit={generate}>
      <label>Construction requirements<textarea required minLength={10} maxLength={5000} rows={4} value={requirements} onChange={e=>setRequirements(e.target.value)} placeholder="Describe materials, quantities and known rates in INR." /></label>
      <p className="muted">Generation adds draft items to the existing list. Verify all quantities and rates.</p>
      <button className="action-button" disabled={busy || loading}><Sparkles size={18}/>{busy ? "Please wait..." : "Generate AI BOQ"}</button>
    </form></div>}
    <div className="analytics-panel"><div className="section-title"><div><p className="muted">Verified estimated cost</p><h2>{loading ? "—" : money(total)}</h2></div>{engineer && <button className="action-button" disabled={busy || loading} onClick={()=>{setError("");setForm({...empty});}}><Plus size={18}/> Add item</button>}</div>
      {engineer && !loading && <div style={{display:"flex", flexWrap:"wrap", gap:24, margin:"16px 0"}}><div><p className="muted">Total estimated cost (all items)</p><h2>{money(allItemsTotal)}</h2></div></div>}
      {!loading && incompleteItems > 0 && <p className="muted">{incompleteItems} item(s) have missing quantities or rates and are excluded from the total.</p>}
      {loading ? <p>Loading BOQ...</p> : !items.length ? <p className="muted">No BOQ items yet.</p> : <div className="operation-table-wrapper"><table className="operation-table responsive-records"><thead><tr>{["Description","Unit","Quantity","Rate","Amount","Status",...(engineer?["Actions"]:[])].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{items.map(item=><tr key={item.id}><td data-label="Description">{item.description}</td><td data-label="Unit">{item.unit}</td><td data-label="Quantity">{item.quantity ?? "—"}</td><td data-label="Rate">{money(item.rate)}</td><td data-label="Amount">{money(item.amount)}</td><td data-label="Status">{item.verified ? "Verified" : "Draft"}</td>{engineer && <td data-label="Actions"><div style={{display:"flex",gap:8}}><button className="icon-button" aria-label="Edit item" disabled={busy} onClick={()=>{setError("");setForm({...item,quantity:item.quantity ?? "",rate:item.rate ?? ""});}}><Pencil size={17}/></button><button className="icon-button danger-icon" aria-label="Delete item" disabled={busy} onClick={()=>remove(item)}><Trash2 size={17}/></button></div></td>}</tr>)}</tbody></table></div>}
    </div>
    {engineer && form && <div className="modal-overlay"><section className="workspace-modal" role="dialog" aria-modal="true" aria-label="BOQ item"><div className="section-title"><h2>{form.id ? "Edit BOQ item" : "Add BOQ item"}</h2><button className="icon-button" disabled={busy} aria-label="Close" onClick={()=>setForm(null)}><X size={20}/></button></div>
      {error && <div className="workspace-error">{error}</div>}
      <form className="workspace-form" onSubmit={save}>
        <label>Description<input required maxLength={255} value={form.description} onChange={e=>field("description",e.target.value)}/></label>
        <label>Unit<input required maxLength={30} value={form.unit} onChange={e=>field("unit",e.target.value)}/></label>
        <label>Quantity<input type="number" min="0.01" max="9999999999.99" step="0.01" value={form.quantity} onChange={e=>field("quantity",e.target.value)}/></label>
        <label>Rate (INR)<input type="number" min="0" max="9999999999.99" step="0.01" value={form.rate} onChange={e=>field("rate",e.target.value)}/></label>
        <p className="muted">Estimated amount: {form.quantity === "" || form.rate === "" ? "—" : money(Number(form.quantity)*Number(form.rate))}</p>
        {form.id ? <label><span><input type="checkbox" checked={form.verified} onChange={e=>field("verified",e.target.checked)}/> I have verified the quantity and rate</span></label> : <p className="muted">New items are saved as drafts.</p>}
        <button className="action-button" disabled={busy}>{busy ? "Saving..." : "Save item"}</button>
      </form></section></div>}
  </section>;
}
