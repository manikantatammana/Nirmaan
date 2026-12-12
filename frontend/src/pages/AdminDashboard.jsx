import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import adminApi from '../services/adminApi';
import { getErrorMessage } from '../services/api';
import '../styles/admin.css';
export default function AdminDashboard() {
  const navigate=useNavigate();
  const [profile,setProfile]=useState(null);
  const [engineers,setEngineers]=useState([]);
  const [invitations,setInvitations]=useState([]);
  const [invitation,setInvitation]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  function logout(){sessionStorage.removeItem('admin_token');setInvitation(null);navigate('/admin/login',{replace:true});}
  function handleError(e){if([401,403].includes(e.response?.status)){logout();}else setError(getErrorMessage(e));}
  async function refresh(){const [a,b]=await Promise.all([adminApi.get('/admin/engineers'),adminApi.get('/admin/invitations')]);setEngineers(a.data);setInvitations(b.data);}
  useEffect(()=>{
    let active=true;
    if(!sessionStorage.getItem('admin_token')){navigate('/admin/login',{replace:true});return;}
    async function load(){try{const {data}=await adminApi.get('/auth/admin/me');if(!active)return;setProfile(data);await refresh();}catch(e){if(active)handleError(e);}}
    load();return ()=>{active=false;};
  },[navigate]);
  async function action(fn){setBusy(true);setError('');setNotice('');try{await fn();await refresh();}catch(e){handleError(e);}finally{setBusy(false);}}
  function generate(){if(invitation && !window.confirm('Generate another code? The current code will no longer be displayed.'))return;action(async()=>{const {data}=await adminApi.post('/admin/invitations');setInvitation(data);setNotice('Invitation generated. Copy it before leaving this page.');});}
  function revoke(id){if(!window.confirm('Revoke this invitation?'))return;action(async()=>{await adminApi.patch(`/admin/invitations/${id}/revoke`);if(invitation?.invitation_id===id)setInvitation(null);setNotice('Invitation revoked.');});}
  function toggle(e){const verb=e.is_active?'deactivate':'activate';if(!window.confirm(`${verb} ${e.username}?`))return;action(async()=>{await adminApi.patch(`/admin/engineers/${e.id}/${verb}`);setNotice('Engineer status updated.');});}
  async function copy(){try{await navigator.clipboard.writeText(invitation.registration_code);setNotice('Code copied.');}catch{setNotice('Select and copy the code manually.');}}
  if(!profile)return <main className="na-login"><p role="status">{error||'Checking administrator access…'}</p><Link to="/admin/login">Return to sign in</Link></main>;
  const active=engineers.filter(e=>e.is_active).length;
  return <main className="na-workspace">
    <header className="na-header"><Link className="na-brand" to="/">nirmaan.</Link><span className="na-muted">Administration</span><div className="na-actions"><Link to="/">Visit website</Link><button onClick={logout}>Sign out</button></div></header>
    <h1>Administrator workspace</h1><p className="na-muted">Welcome, {profile.name}. Manage engineer access and invitations.</p>
    <div className="na-metrics">{[['Engineers',engineers.length],['Active',active],['Inactive',engineers.length-active]].map(([label,value])=><div className="na-panel" key={label}><span className="na-muted">{label}</span><strong>{value}</strong></div>)}</div>
    {error&&<p className="na-error" role="alert">{error}</p>}{notice&&<p role="status" className="na-notice">{notice}</p>}
    <section className="na-panel"><div className="na-section-head"><div><h2>Registration invitations</h2><p className="na-muted">Single-use codes · Valid for 24 hours</p></div><button className="na-primary" disabled={busy} onClick={generate}>+ Generate code</button></div>
    {invitation&&<div className="na-code"><label>Private registration code<input readOnly value={invitation.registration_code} onFocus={e=>e.target.select()}/></label><button onClick={copy}>Copy code</button><button onClick={()=>setInvitation(null)}>Hide</button><p className="na-muted">Shown only once. Share privately with the intended engineer.</p></div>}
    <div className="na-table"><table><thead><tr><th>Invitation</th><th>Status</th><th>Expires</th><th>Used by</th><th>Action</th></tr></thead><tbody>{invitations.map(i=><tr key={i.id}><td>#{i.id}</td><td>{i.status}</td><td>{new Date(i.expires_at).toLocaleString()}</td><td>{i.used_by||'—'}</td><td>{i.status==='available'&&<button disabled={busy} onClick={()=>revoke(i.id)}>Revoke</button>}</td></tr>)}</tbody></table>{!invitations.length&&<p className="na-muted">No invitations yet.</p>}</div></section>
    <section className="na-panel"><div className="na-section-head"><h2>Registered engineers</h2><button disabled={busy} onClick={()=>action(async()=>{})}>Refresh</button></div><div className="na-table"><table><thead><tr><th>Engineer</th><th>Username</th><th>Projects</th><th>Status</th><th>Action</th></tr></thead><tbody>{engineers.map(e=><tr key={e.id}><td>{e.name}</td><td>{e.username}</td><td>{e.project_count}</td><td className={e.is_active?'na-notice':'na-error'}>{e.is_active?'Active':'Inactive'}</td><td><button disabled={busy} onClick={()=>toggle(e)}>{e.is_active?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table>{!engineers.length&&<p className="na-muted">No engineers found.</p>}</div></section>
  </main>;
}
