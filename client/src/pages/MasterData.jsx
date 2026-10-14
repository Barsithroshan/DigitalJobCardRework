import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Factory, Package, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const customerInitial = { name: '', contactPerson: '', phone: '', address: '', gstNumber: '' };
const machineInitial = { name: '', type: '', serialNumber: '' };
const itemInitial = { itemCode: '', itemName: '', vendorCustomerId: '' };

export default function MasterData() {
  const { user } = useAuth();
  const isManager = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
  const [customers, setCustomers] = useState([]);
  const [machines, setMachines] = useState([]);
  const [items, setItems] = useState([]);
  const [activeSetup, setActiveSetup] = useState('customers');
  const [customer, setCustomer] = useState(customerInitial);
  const [machine, setMachine] = useState(machineInitial);
  const [item, setItem] = useState(itemInitial);
  const [editingCustomerId, setEditingCustomerId] = useState('');
  const [customerEdit, setCustomerEdit] = useState(null);
  const [editingMachineId, setEditingMachineId] = useState('');
  const [machineEdit, setMachineEdit] = useState(null);
  const [editingItemId, setEditingItemId] = useState('');
  const [itemEdit, setItemEdit] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const activeCustomers = useMemo(() => customers.filter(customer => customer.isActive !== false), [customers]);


  const normalizedSearch = searchTerm.trim().toLowerCase();

const filteredCustomers = useMemo(() => {
  if (!normalizedSearch) {
    return customers;
  }

  const customerMatches = customers.filter(customer =>
    (customer.name || '').toLowerCase().includes(normalizedSearch)
  );

  const itemMatches = items.filter(item =>
    (item.itemName || '').toLowerCase().includes(normalizedSearch)
  );

  // If search matches an item, keep ALL customers visible.
  if (itemMatches.length > 0) {
    return customers;
  }

  // Otherwise, search is being used as a customer search.
  return customerMatches;
}, [customers, items, normalizedSearch]);

const filteredItems = useMemo(() => {
  if (!normalizedSearch) {
    return items;
  }

  const customerMatches = customers.filter(customer =>
    (customer.name || '').toLowerCase().includes(normalizedSearch)
  );

  const matchingCustomerIds = new Set(
    customerMatches.map(customer => customer.id)
  );

  const itemNameMatches = items.filter(item =>
    (item.itemName || '').toLowerCase().includes(normalizedSearch)
  );

  const customerItems = items.filter(item =>
    item.vendorCustomerId &&
    matchingCustomerIds.has(item.vendorCustomerId)
  );

  // Combine both results without duplicates.
  const combined = [...itemNameMatches, ...customerItems];

  return combined.filter(
    (item, index, array) =>
      array.findIndex(existing => existing.id === item.id) === index
  );
}, [customers, items, normalizedSearch]);

  async function load() {
    const [customerRes, machineRes, itemRes] = await Promise.all([
      api.get('/master/customers?includeInactive=true'),
      api.get('/master/machines?includeInactive=true'),
      api.get('/master/items')
    ]);
    setCustomers(customerRes.data || []);
    setMachines(machineRes.data || []);
    setItems(itemRes.data || []);
  }

  useEffect(() => { load(); }, []);

  async function saveCustomer(e) {
    e.preventDefault();
    await api.post('/master/customers', customer);
    setCustomer(customerInitial);
    await load();
  }

  async function saveMachine(e) {
    e.preventDefault();
    await api.post('/master/machines', machine);
    setMachine(machineInitial);
    await load();
  }

  async function saveItem(e) {
    e.preventDefault();
    await api.post('/master/items', { ...item, vendorCustomerId: item.vendorCustomerId || null });
    setItem(itemInitial);
    await load();
  }

  async function setCustomerStatus(id, isActive) {
    await api.patch(`/master/customers/${id}`, { isActive });
    await load();
  }

  async function deleteCustomer(customer) {
    const linkedItems = items.filter(item => item.vendorCustomerId === customer.id);
    let deleteLinked = false;
    if (linkedItems.length) {
      deleteLinked = window.confirm(`${customer.name} has ${linkedItems.length} linked item(s). Press OK to delete the linked item(s) also, or Cancel to delete only the customer.`);
    } else if (!window.confirm(`Delete customer ${customer.name}?`)) {
      return;
    }
    await api.delete(`/master/customers/${customer.id}`, { params: { deleteLinked } });
    await load();
  }

  function startCustomerEdit(customer) {
    setEditingCustomerId(customer.id);
    setCustomerEdit({
      name: customer.name || '',
      contactPerson: customer.contactPerson || '',
      phone: customer.phone || '',
      address: customer.address || '',
      gstNumber: customer.gstNumber || '',
      isActive: customer.isActive !== false
    });
  }

  async function saveCustomerEdit(id) {
    await api.patch(`/master/customers/${id}`, customerEdit);
    setEditingCustomerId('');
    setCustomerEdit(null);
    await load();
  }

  async function setMachineStatus(id, isActive) {
    await api.patch(`/master/machines/${id}`, { isActive });
    await load();
  }

  async function deleteMachine(machine) {
    if (!window.confirm(`Delete machine ${machine.number} - ${machine.name}?`)) return;
    await api.delete(`/master/machines/${machine.id}`);
    await load();
  }

  function startMachineEdit(machine) {
    setEditingMachineId(machine.id);
    setMachineEdit({
      name: machine.name || '',
      type: machine.type || '',
      serialNumber: machine.serialNumber || '',
      isActive: machine.isActive !== false
    });
  }

  async function saveMachineEdit(id) {
    await api.patch(`/master/machines/${id}`, machineEdit);
    setEditingMachineId('');
    setMachineEdit(null);
    await load();
  }

  function startItemEdit(item) {
    setEditingItemId(item.id);
    setItemEdit({
      itemCode: item.itemCode || '',
      itemName: item.itemName || '',
      vendorCustomerId: item.vendorCustomerId || ''
    });
  }

  async function saveItemEdit(id) {
    await api.patch(`/master/items/${id}`, { ...itemEdit, vendorCustomerId: itemEdit.vendorCustomerId || null });
    setEditingItemId('');
    setItemEdit(null);
    await load();
  }

async function deleteItem(item) {
  const confirmed = window.confirm(
    `Are you sure you want to delete the item "${item.itemName}"?`
  );

  if (!confirmed) {
    return;
  }

  await api.delete(`/master/items/${item.id}`);
  await load();
}

  async function updateItemCustomer(id, vendorCustomerId) {
    await api.patch(`/master/items/${id}`, { vendorCustomerId: vendorCustomerId || null });
    await load();
  }

  function customerOptionsForItem(item) {
    const currentCustomer = item.vendorCustomerId && !activeCustomers.some(customer => customer.id === item.vendorCustomerId)
      ? customers.find(customer => customer.id === item.vendorCustomerId)
      : null;
    return currentCustomer ? [...activeCustomers, currentCustomer] : activeCustomers;
  }

  function input(value, setValue, key, label) {
    return <label className="block">
      <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">{label}</span>
      <input className="input" value={value[key]} onChange={e => setValue({ ...value, [key]: e.target.value })} />
    </label>;
  }

  function StatusSelect({ value, onChange }) {
    return <select className="input min-w-28" value={value ? 'ACTIVE' : 'INACTIVE'} onChange={e => onChange(e.target.value === 'ACTIVE')}>
      <option value="ACTIVE">Active</option>
      <option value="INACTIVE">Inactive</option>
    </select>;
  }

const setupOptions = [
  {
    id: 'customers',
    label: 'Customers',
    count: filteredCustomers.length,
    icon: Building2
  },
  {
    id: 'items',
    label: 'Items',
    count: filteredItems.length,
    icon: Package
  },
  ...(isManager
    ? [{
        id: 'machines',
        label: 'Machines',
        count: machines.length,
        icon: Factory
      }]
    : [])
];

  return <div className="space-y-6">
<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
  <div>
    <p className="eyebrow">Setup</p>
    <h1 className="mt-1 text-3xl font-black text-slate-950">
      Customers, Items, and Machines
    </h1>
    <p className="mt-2 text-sm font-semibold text-slate-500">
      Choose a setup area, then add or edit records in one focused workspace.
    </p>
  </div>

  <div className="w-full lg:max-w-md">
    <label className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
      Search
    </label>

    <input
      type="text"
      className="input w-full"
      placeholder="Search customers or items..."
      value={searchTerm}
      onChange={e => setSearchTerm(e.target.value)}
    />
  </div>
</div>

    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {setupOptions.map(option => {
        const Icon = option.icon;
        const selected = activeSetup === option.id;
        return <button
          key={option.id}
          type="button"
          onClick={() => setActiveSetup(option.id)}
          className={`rounded-lg border p-4 text-left transition ${selected ? 'border-primary-600 bg-primary-50 shadow-soft ring-4 ring-blue-100' : 'border-slate-200 bg-white hover:border-primary-200 hover:bg-slate-50'}`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${selected ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
              <Icon size={22} />
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-black ${selected ? 'bg-white text-primary-700' : 'bg-slate-100 text-slate-600'}`}>{option.count}</span>
          </div>
          <p className="mt-4 text-lg font-black text-slate-950">{option.label}</p>
        </button>;
      })}
    </div>

    {activeSetup === 'customers' && <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form onSubmit={saveCustomer} className="card space-y-4">
        <h2 className="section-title">Add Customer</h2>
        {input(customer, setCustomer, 'name', 'Customer name')}
        {input(customer, setCustomer, 'contactPerson', 'Contact person')}
        {input(customer, setCustomer, 'phone', 'Phone')}
        {input(customer, setCustomer, 'gstNumber', 'GST number')}
        <textarea className="input min-h-24" placeholder="Address" value={customer.address} onChange={e => setCustomer({ ...customer, address: e.target.value })} />
        <button className="btn btn-primary w-full">Save Customer</button>
      </form>
      <div className="space-y-3">
        {filteredCustomers.map(item => {
          const isEditing = editingCustomerId === item.id;
          return <div key={item.id} className="card p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-black text-slate-950">{item.name}</p>
                <p className="mt-1 text-sm font-semibold text-slate-500">{item.phone || 'No phone'} | GST: {item.gstNumber || '-'}</p>
                {item.contactPerson && <p className="mt-1 text-sm font-semibold text-slate-500">Contact: {item.contactPerson}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {isEditing
                  ? <StatusSelect value={customerEdit.isActive} onChange={value => setCustomerEdit({ ...customerEdit, isActive: value })} />
                  : isManager ? <StatusSelect value={item.isActive !== false} onChange={value => setCustomerStatus(item.id, value)} /> : <StatusBadge status={item.isActive === false ? 'INACTIVE' : 'ACTIVE'} />}
                {isManager && (isEditing ? <>
                  <button type="button" className="btn btn-primary px-3 py-2" onClick={() => saveCustomerEdit(item.id)}>Save</button>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => { setEditingCustomerId(''); setCustomerEdit(null); }}>Cancel</button>
                </> : <>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => startCustomerEdit(item)}>Edit</button>
                  <button type="button" className="btn btn-secondary px-3 py-2 text-rose-700" onClick={() => deleteCustomer(item)}><Trash2 size={16} /> Delete</button>
                </>)}
              </div>
            </div>
            {isEditing && <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Customer name</span>
                <input className="input" value={customerEdit.name} onChange={e => setCustomerEdit({ ...customerEdit, name: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Contact person</span>
                <input className="input" value={customerEdit.contactPerson} onChange={e => setCustomerEdit({ ...customerEdit, contactPerson: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Phone</span>
                <input className="input" value={customerEdit.phone} onChange={e => setCustomerEdit({ ...customerEdit, phone: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">GST number</span>
                <input className="input" value={customerEdit.gstNumber} onChange={e => setCustomerEdit({ ...customerEdit, gstNumber: e.target.value })} />
              </label>
              <textarea className="input min-h-24 md:col-span-2" placeholder="Address" value={customerEdit.address} onChange={e => setCustomerEdit({ ...customerEdit, address: e.target.value })} />
            </div>}
          </div>;
        })}
      </div>
    </div>}

    {activeSetup === 'items' && <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form onSubmit={saveItem} className="card space-y-4">
        <h2 className="section-title">Add Item</h2>
        {input(item, setItem, 'itemName', 'Item / raw material name')}
        {input(item, setItem, 'itemCode', 'Item code optional')}
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Customer</span>
          <select required className="input" value={item.vendorCustomerId} onChange={e => setItem({ ...item, vendorCustomerId: e.target.value })}>
            <option value="">Select active customer</option>
            {activeCustomers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
          </select>
        </label>
        <button className="btn btn-primary w-full">Save Item</button>
      </form>
      <div className="space-y-3">
        {filteredItems.map(item => {
          const isEditing = editingItemId === item.id;
          return <div key={item.id} className="card p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-black text-slate-950">{item.itemName}</p>
                <p className="mt-1 text-sm font-semibold text-slate-500">{item.itemCode || 'No code'} | {item.vendorCustomer?.name || 'No customer linked'}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {isEditing ? <>
                  <button type="button" className="btn btn-primary px-3 py-2" onClick={() => saveItemEdit(item.id)}>Save</button>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => { setEditingItemId(''); setItemEdit(null); }}>Cancel</button>
                </> : <>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => startItemEdit(item)}>Edit</button>
                  <button type="button" className="btn btn-secondary px-3 py-2 text-rose-700" onClick={() => deleteItem(item)}><Trash2 size={16} /> Delete</button>
                </>}
              </div>
            </div>
            {isEditing && <div className="mt-4 grid gap-3 md:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Code</span>
                <input className="input" value={itemEdit.itemCode} onChange={e => setItemEdit({ ...itemEdit, itemCode: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Item</span>
                <input className="input" value={itemEdit.itemName} onChange={e => setItemEdit({ ...itemEdit, itemName: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Customer</span>
                <select className="input" value={itemEdit.vendorCustomerId} onChange={e => setItemEdit({ ...itemEdit, vendorCustomerId: e.target.value })}>
                  <option value="">No customer linked</option>
                  {customerOptionsForItem(item).map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.isActive === false ? ' (inactive)' : ''}</option>)}
                </select>
              </label>
            </div>}
            {!isEditing && <div className="mt-3 max-w-md">
              <select className="input" value={item.vendorCustomerId || ''} onChange={e => updateItemCustomer(item.id, e.target.value)}>
                <option value="">No customer linked</option>
                {customerOptionsForItem(item).map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.isActive === false ? ' (inactive)' : ''}</option>)}
              </select>
            </div>}
          </div>;
        })}
      </div>
    </div>}

    {activeSetup === 'machines' && isManager && <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form onSubmit={saveMachine} className="card space-y-4">
        <h2 className="section-title">Add Machine</h2>
        {input(machine, setMachine, 'name', 'Machine name')}
        {input(machine, setMachine, 'type', 'Machine type')}
        {input(machine, setMachine, 'serialNumber', 'Serial number optional')}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-500">Machine number will be generated automatically, for example M1, M2, M3.</div>
        <button className="btn btn-primary w-full">Save Machine</button>
      </form>
      <div className="space-y-3">
        {machines.map(item => {
          const isEditing = editingMachineId === item.id;
          return <div key={item.id} className="card p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="MACHINE">{item.number}</StatusBadge>
                  <p className="text-lg font-black text-slate-950">{item.name}</p>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-500">{item.type || 'Machine'} | Serial: {item.serialNumber || '-'}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {isEditing
                  ? <StatusSelect value={machineEdit.isActive} onChange={value => setMachineEdit({ ...machineEdit, isActive: value })} />
                  : <StatusSelect value={item.isActive !== false} onChange={value => setMachineStatus(item.id, value)} />}
                {isEditing ? <>
                  <button type="button" className="btn btn-primary px-3 py-2" onClick={() => saveMachineEdit(item.id)}>Save</button>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => { setEditingMachineId(''); setMachineEdit(null); }}>Cancel</button>
                </> : <>
                  <button type="button" className="btn btn-secondary px-3 py-2" onClick={() => startMachineEdit(item)}>Edit</button>
                  <button type="button" className="btn btn-secondary px-3 py-2 text-rose-700" onClick={() => deleteMachine(item)}><Trash2 size={16} /> Delete</button>
                </>}
              </div>
            </div>
            {isEditing && <div className="mt-4 grid gap-3 md:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Machine name</span>
                <input className="input" value={machineEdit.name} onChange={e => setMachineEdit({ ...machineEdit, name: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Type</span>
                <input className="input" value={machineEdit.type} onChange={e => setMachineEdit({ ...machineEdit, type: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Serial</span>
                <input className="input" value={machineEdit.serialNumber} onChange={e => setMachineEdit({ ...machineEdit, serialNumber: e.target.value })} />
              </label>
            </div>}
          </div>;
        })}
      </div>
    </div>}
  </div>;
}
