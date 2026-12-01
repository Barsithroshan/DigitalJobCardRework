import React, { useEffect, useMemo, useState } from 'react';
import { Download, Filter } from 'lucide-react';
import { api, API_URL } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const statuses = ['ASSIGNED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'WAITING_FOR_REVIEW', 'REWORK', 'COMPLETED', 'CANCELLED'];
const sortOptions = [
  ['date', 'Date'],
  ['jobCardNumber', 'Job card no'],
  ['customer', 'Customer'],
  ['itemName', 'Item'],
  ['machine', 'Machine'],
  ['operator', 'Operator'],
  ['status', 'Status'],
  ['settingHours', 'Setting hours'],
  ['loadingHours', 'Loading hours'],
  ['sparkingHours', 'Sparking hours'],
  ['totalHours', 'Total hours'],
  ['efficiency', 'Efficiency']
];

const initialFilters = {
  status: '',
  customerId: '',
  machineId: '',
  operatorId: '',
  dateFrom: '',
  dateTo: '',
  q: '',
  sortBy: 'date',
  sortDir: 'desc'
};

function buildParams(filters, token) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  if (token) params.set('token', token);
  return params.toString();
}

function numberValue(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toFixed(2) : '0.00';
}

export default function Reports() {
  const token = localStorage.getItem('token');
  const [filters, setFilters] = useState(initialFilters);
  const [master, setMaster] = useState({ customers: [], machines: [], operators: [] });
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ settingHours: 0, loadingHours: 0, sparkingHours: 0, totalHours: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(() => buildParams(filters), [filters]);
  const downloadQuery = useMemo(() => buildParams(filters, token), [filters, token]);

  useEffect(() => {
    Promise.all([api.get('/master/customers'), api.get('/master/machines'), api.get('/master/operators')])
      .then(([customers, machines, operators]) => setMaster({
        customers: customers.data || [],
        machines: machines.data || [],
        operators: operators.data || []
      }))
      .catch(() => setMaster({ customers: [], machines: [], operators: [] }));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get(`/reports/jobs${query ? `?${query}` : ''}`)
      .then(({ data }) => {
        setRows(data.rows || []);
        setSummary(data.summary || { settingHours: 0, loadingHours: 0, sparkingHours: 0, totalHours: 0 });
      })
      .catch(() => {
        setRows([]);
        setError('Could not load report data. Please check that the server is running and try again.');
      })
      .finally(() => setLoading(false));
  }, [query]);

  const updateFilter = (key, value) => setFilters(current => ({ ...current, [key]: value }));
  const clearFilters = () => setFilters(initialFilters);

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div>
        <p className="eyebrow">Excel reports</p>
        <h1 className="mt-1 text-3xl font-black text-slate-950">Reports</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-slate-500">Filter, sort, preview, and download job card data from the live database.</p>
      </div>
      <a href={`${API_URL}/reports/jobs.xlsx?${downloadQuery}`} className="btn btn-primary whitespace-nowrap">
        <Download size={16} />
        Download Excel
      </a>
    </div>

    <section className="card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-primary-700" />
          <h2 className="section-title">Filters</h2>
        </div>
        <button type="button" className="btn btn-secondary" onClick={clearFilters}>Clear</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Status</span>
          <select className="input" value={filters.status} onChange={e => updateFilter('status', e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Customer</span>
          <select className="input" value={filters.customerId} onChange={e => updateFilter('customerId', e.target.value)}>
            <option value="">All customers</option>
            {master.customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Machine</span>
          <select className="input" value={filters.machineId} onChange={e => updateFilter('machineId', e.target.value)}>
            <option value="">All machines</option>
            {master.machines.map(machine => <option key={machine.id} value={machine.id}>{machine.number} - {machine.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Operator</span>
          <select className="input" value={filters.operatorId} onChange={e => updateFilter('operatorId', e.target.value)}>
            <option value="">All operators</option>
            {master.operators.map(operator => <option key={operator.id} value={operator.id}>{operator.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">From date</span>
          <input className="input" type="date" value={filters.dateFrom} onChange={e => updateFilter('dateFrom', e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">To date</span>
          <input className="input" type="date" value={filters.dateTo} onChange={e => updateFilter('dateTo', e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Sort by</span>
          <select className="input" value={filters.sortBy} onChange={e => updateFilter('sortBy', e.target.value)}>
            {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Sort order</span>
          <select className="input" value={filters.sortDir} onChange={e => updateFilter('sortDir', e.target.value)}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </label>
        <label className="block md:col-span-2 xl:col-span-4">
          <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">Search</span>
          <input className="input" placeholder="Search job, customer, item, drawing, machine, operator, status" value={filters.q} onChange={e => updateFilter('q', e.target.value)} />
        </label>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="card"><p className="eyebrow">Rows</p><p className="mt-2 text-2xl font-black text-slate-950">{rows.length}</p></div>
      <div className="card"><p className="eyebrow">Setting</p><p className="mt-2 text-2xl font-black text-slate-950">{numberValue(summary.settingHours)} hr</p></div>
      <div className="card"><p className="eyebrow">Loading</p><p className="mt-2 text-2xl font-black text-slate-950">{numberValue(summary.loadingHours)} hr</p></div>
      <div className="card"><p className="eyebrow">Sparking</p><p className="mt-2 text-2xl font-black text-slate-950">{numberValue(summary.sparkingHours)} hr</p></div>
    </section>

    {error && <div className="card border-red-100 bg-red-50 text-sm font-bold text-red-700">{error}</div>}
    {loading && <div className="card text-sm font-bold text-slate-500">Loading report preview...</div>}

    {!loading && !error && <section className="card overflow-x-auto p-0">
      <table className="w-full min-w-[1120px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50 text-slate-400">
            <th className="p-4">Job Card</th>
            <th>Date</th>
            <th>Customer</th>
            <th>Item</th>
            <th>Machine</th>
            <th>Operator</th>
            <th>Status</th>
            <th>Setting</th>
            <th>Loading</th>
            <th>Sparking</th>
            <th>Total</th>
            <th>Efficiency</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => <tr key={row.id} className="table-row">
            <td className="p-4 font-extrabold text-slate-950">{row.jobCardNumber}</td>
            <td className="font-semibold text-slate-600">{row.dateDisplay || '-'}</td>
            <td className="font-semibold text-slate-700">{row.customer || '-'}</td>
            <td className="font-semibold text-slate-600">{row.itemName || '-'}</td>
            <td className="font-semibold text-slate-600">{row.machine || '-'}</td>
            <td className="font-semibold text-slate-600">{row.operator || '-'}</td>
            <td><StatusBadge status={row.status} /></td>
            <td className="font-bold text-slate-700">{numberValue(row.settingHours)}</td>
            <td className="font-bold text-slate-700">{numberValue(row.loadingHours)}</td>
            <td className="font-bold text-slate-700">{numberValue(row.sparkingHours)}</td>
            <td className="font-bold text-slate-900">{numberValue(row.totalHours)}</td>
            <td className="font-bold text-slate-700">{row.efficiency}%</td>
          </tr>)}
        </tbody>
      </table>
      {rows.length === 0 && <div className="p-6 text-sm font-bold text-slate-500">No report rows match the selected filters.</div>}
    </section>}
  </div>;
}
