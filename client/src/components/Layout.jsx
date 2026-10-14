import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ClipboardList, Factory, FileSpreadsheet, Gauge, LogOut, PlusCircle, Settings, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from './StatusBadge';

function navClass({ isActive }) {
  return `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-extrabold transition ${isActive ? 'bg-primary-50 text-primary-700 shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isManager = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  function signOut() { logout(); navigate('/login'); }

  return <div className="min-h-screen bg-slate-100">
    <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white p-5 md:block">
      <Link to="/" className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-industrial-950 text-white"><Factory size={23}/></div>
        <div><p className="font-extrabold tracking-tight text-slate-950">Digital Job Card</p><p className="text-xs font-bold text-slate-400">CNC Production System</p></div>
      </Link>
      <nav className="mt-8 space-y-2">
        {isManager && <NavLink className={navClass} to="/"><Gauge size={18}/> Dashboard</NavLink>}
        <NavLink className={navClass} to="/jobs"><ClipboardList size={18}/> Job Cards</NavLink>
        <NavLink className={navClass} to="/create-job"><PlusCircle size={18}/> Create Job</NavLink>
        <NavLink className={navClass} to="/master-data"><Settings size={18}/> Setup</NavLink>
        {user?.role === 'SUPER_ADMIN' && <NavLink className={navClass} to="/users"><Users size={18}/> Users</NavLink>}
        {isManager && <NavLink className={navClass} to="/reports"><FileSpreadsheet size={18}/> Reports</NavLink>}
      </nav>
      <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
        <p className="text-sm font-extrabold text-slate-950">{user?.name || 'User'}</p>
        <div className="mt-1"><StatusBadge status={user?.role || 'Signed in'} /></div>
        <button onClick={signOut} className="mt-3 flex items-center gap-2 text-sm font-extrabold text-rose-600"><LogOut size={16}/> Logout</button>
      </div>
    </aside>
    <main className="md:pl-72">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur md:hidden">
        <div className="flex items-center justify-between"><b className="text-slate-950">Digital Job Card</b><button onClick={signOut} className="text-sm font-extrabold text-rose-600">Logout</button></div>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <NavLink className={navClass} to="/jobs"><ClipboardList size={18}/> Jobs</NavLink>
          <NavLink className={navClass} to="/create-job"><PlusCircle size={18}/> Create</NavLink>
          <NavLink className={navClass} to="/master-data"><Settings size={18}/> Setup</NavLink>
        </nav>
      </header>
      <div className="p-4 md:p-8"><Outlet /></div>
    </main>
  </div>;
}
