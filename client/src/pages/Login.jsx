import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Factory, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: 'superadmin@digitaljobcard.local', password: 'password123' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try { const user = await login(form.email, form.password); navigate(user.role === 'OPERATOR' ? '/jobs' : '/'); }
    catch (err) { setError(err.response?.data?.message || 'Login failed'); }
  }

  return <div className="grid min-h-screen bg-industrial-950 p-4 lg:grid-cols-[1fr_520px]">
    <section className="hidden items-end rounded-lg bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_52%,#d97706_100%)] p-10 text-white lg:flex">
      <div className="max-w-2xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-extrabold text-blue-100 ring-1 ring-white/15"><ShieldCheck size={17} /> Production-ready system</div>
        <h1 className="font-display text-5xl font-extrabold tracking-tight">Premium control room for every CNC job card.</h1>
        <p className="mt-5 max-w-xl text-base font-medium leading-7 text-slate-200">Track operators, machines, job status, and timing capture with a dashboard built for management reviews.</p>
      </div>
    </section>
    <div className="flex items-center justify-center">
    <form onSubmit={submit} className="w-full max-w-md rounded-lg bg-white p-8 shadow-premium">
      <div className="mb-7 flex items-center gap-3">
        <div className="rounded-lg bg-industrial-950 p-3 text-white"><Factory /></div>
        <div><h1 className="text-2xl font-extrabold tracking-tight text-slate-950">Digital Job Card</h1><p className="text-sm font-semibold text-slate-500">CNC production tracking portal</p></div>
      </div>
      {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</div>}
      <label className="text-sm font-extrabold text-slate-700">Email</label>
      <input className="input mt-1" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
      <label className="mt-4 block text-sm font-extrabold text-slate-700">Password</label>
      <input type="password" className="input mt-1" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
      <button disabled={loading} className="btn btn-primary mt-6 w-full">{loading ? 'Signing in...' : 'Sign in'}</button>
      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-500">
        Demo: superadmin@digitaljobcard.local or operator@digitaljobcard.local / password123
      </div>
    </form>
    </div>
  </div>;
}
