import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import './index.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import JobDetails from './pages/JobDetails';
import CreateJob from './pages/CreateJob';
import MasterData from './pages/MasterData';
import Users from './pages/Users';
import Reports from './pages/Reports';

function Protected({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/jobs" replace />;
  return children;
}

function App() {
  return <HashRouter><AuthProvider><Routes>
    <Route path="/login" element={<Login/>}/>
    <Route element={<Protected><Layout/></Protected>}>
      <Route index element={<Protected roles={['SUPER_ADMIN','ADMIN']}><Dashboard/></Protected>} />
      <Route path="jobs" element={<Jobs/>}/>
      <Route path="jobs/:id" element={<JobDetails/>}/>
      <Route path="create-job" element={<CreateJob/>} />
      <Route path="master-data" element={<MasterData/>} />
      <Route path="users" element={<Protected roles={['SUPER_ADMIN']}><Users/></Protected>} />
      <Route path="reports" element={<Protected roles={['SUPER_ADMIN','ADMIN']}><Reports/></Protected>} />
    </Route>
  </Routes></AuthProvider></HashRouter>;
}

createRoot(document.getElementById('root')).render(<App />);
