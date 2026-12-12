import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
function ProtectedRoute({children}) {
  const {user,loading}=useAuth();
  if(loading)return <p style={{padding:'40px'}}>Loading workspace...</p>;
  return user?children:<Navigate to="/login" replace/>;
}
function GuestRoute({children}) {
  const {user,loading}=useAuth();
  if(loading)return <p style={{padding:'40px'}}>Loading...</p>;
  return user?<Navigate to="/dashboard" replace/>:children;
}
export default function App(){return <MotionConfig reducedMotion="user"><BrowserRouter><AuthProvider><Routes>
  <Route path="/" element={<Landing/>}/>
  <Route path="/login" element={<GuestRoute><Login/></GuestRoute>}/>
  <Route path="/register" element={<GuestRoute><Register/></GuestRoute>}/>
  <Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/>
  <Route path="/admin/login" element={<AdminLogin/>}/>
  <Route path="/admin" element={<AdminDashboard/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Routes></AuthProvider></BrowserRouter></MotionConfig>;}
