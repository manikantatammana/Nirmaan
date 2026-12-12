import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import adminApi from '../services/adminApi';
import { getErrorMessage } from '../services/api';
import '../styles/admin.css';
export default function AdminLogin() {
  const [username,setUsername] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    sessionStorage.removeItem('admin_token');
    try {
      const {data} = await adminApi.post('/auth/admin/login',{username,password});
      sessionStorage.setItem('admin_token',data.access_token);
      await adminApi.get('/auth/admin/me');
      navigate('/admin',{replace:true});
    } catch(e) { sessionStorage.removeItem('admin_token'); setError(getErrorMessage(e)); }
    finally {setBusy(false);}
  }
  return <main className="na-login"><form className="na-panel na-login-form" onSubmit={submit}>
    <Link className="na-brand" to="/">nirmaan.</Link><p className="na-muted">Administration</p>
    <h1>Administrator sign in</h1><p className="na-muted">Restricted to authorized administrators.</p>
    <label>Username<input required autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)}/></label>
    <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
    {error && <p role="alert" className="na-error">{error}</p>}
    <button className="na-primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button><Link to="/">Back to website</Link>
  </form></main>;
}
