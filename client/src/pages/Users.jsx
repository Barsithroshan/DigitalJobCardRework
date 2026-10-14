import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: 'password123', role: 'OPERATOR' });
  const [editingId, setEditingId] = useState('');
  const [editForm, setEditForm] = useState(null);

  async function load() {
    const { data } = await api.get('/users');
    setUsers(data);
  }

  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    await api.post('/users', form);
    setForm({ name: '', email: '', password: 'password123', role: 'OPERATOR' });
    await load();
  }

  async function setStatus(id, status) {
    await api.patch(`/users/${id}/status`, { status });
    await load();
  }

  function startEdit(user) {
    setEditingId(user.id);
    setEditForm({ name: user.name, email: user.email, password: '', role: user.role, status: user.status });
  }

  async function saveEdit(id) {
    const payload = { ...editForm };
    if (!payload.password) delete payload.password;
    await api.patch(`/users/${id}`, payload);
    setEditingId('');
    setEditForm(null);
    await load();
  }

  async function deleteUser(user) {
    if (!window.confirm(`Delete user ${user.name}?`)) return;
    await api.delete(`/users/${user.id}`);
    await load();
  }

  return <div className="space-y-6">
    <div>
      <h1 className="text-3xl font-black">Users</h1>
      <p className="text-gray-500">Super Admin can create admins and operators, and set users active or inactive.</p>
    </div>
    <form onSubmit={submit} className="card grid gap-3 md:grid-cols-5">
      <input className="input" placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/>
      <input className="input" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/>
      <input className="input" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/>
      <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>OPERATOR</option><option>ADMIN</option><option>SUPER_ADMIN</option></select>
      <button className="btn btn-primary">Create User</button>
    </form>
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[920px] text-left text-sm">
        <thead><tr className="border-b bg-gray-50 text-gray-500"><th className="p-4">Name</th><th>Email</th><th>Role</th><th>Status</th><th>Password</th><th>Action</th></tr></thead>
        <tbody>{users.map(user => {
          const isEditing = editingId === user.id;
          return <tr key={user.id} className="border-b">
            <td className="p-4 font-bold">{isEditing ? <input className="input min-w-44" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /> : user.name}</td>
            <td>{isEditing ? <input className="input min-w-56" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /> : user.email}</td>
            <td>{isEditing ? <select className="input min-w-36" value={editForm.role} onChange={e => setEditForm({ ...editForm, role: e.target.value })}><option>OPERATOR</option><option>ADMIN</option><option>SUPER_ADMIN</option></select> : <StatusBadge status={user.role} />}</td>
            <td>{isEditing
              ? <select className="input min-w-32" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}><option>ACTIVE</option><option>INACTIVE</option></select>
              : <select className="input max-w-36" value={user.status} onChange={e => setStatus(user.id, e.target.value)}><option>ACTIVE</option><option>INACTIVE</option></select>}</td>
            <td>{isEditing ? <input className="input min-w-40" placeholder="Leave unchanged" value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })} /> : '-'}</td>
            <td>
              {isEditing ? <div className="flex gap-2">
                <button type="button" className="btn btn-primary px-3 py-2" onClick={() => saveEdit(user.id)}>Save</button>
                <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => { setEditingId(''); setEditForm(null); }}>Cancel</button>
              </div> : <div className="flex gap-2">
                <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => startEdit(user)}>Edit</button>
                <button type="button" className="btn btn-secondary px-3 py-2 text-rose-700" onClick={() => deleteUser(user)}><Trash2 size={16} /> Delete</button>
              </div>}
            </td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </div>;
}
