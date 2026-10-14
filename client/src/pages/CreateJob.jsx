import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cog, Factory, ImagePlus, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const maxImageBytes = 5 * 1024 * 1024;

const initial = {
  machineId: '',
  itemId: '',
  customerId: '',
  drawingNumber: '',
  thickness: '',
  cuttingThickness: '',
  quantity: 1,
  programNumber: '',
  assignedOperatorId: '',
  instructions: '',
  remarks: '',
  imageData: '',
  imageName: '',
  imageMimeType: '',
  dcNumber: '',
  dcDate: '',
  purchaseOrderNumber: '',
  purchaseOrderDate: '',
  pathLength: ''
};

export default function CreateJob() {
  const { user } = useAuth();
  const [form, setForm] = useState(initial);
  const [master, setMaster] = useState({ customers: [], machines: [], items: [], operators: [] });
  const [nextJobNumber, setNextJobNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/master/customers'),
      api.get('/master/machines'),
      api.get('/master/items'),
      api.get('/master/operators')
    ])
      .then(([customers, machines, items, operators]) =>
        setMaster({
          customers: customers.data,
          machines: machines.data,
          items: items.data,
          operators: operators.data
        })
      );
  }, []);

  const machine = useMemo(
    () => master.machines.find(item => item.id === form.machineId),
    [master.machines, form.machineId]
  );

  const selectedOperatorId =
    user.role === 'OPERATOR' ? user.id : form.assignedOperatorId;

  useEffect(() => {
    if (!form.machineId) {
      setNextJobNumber('');
      return;
    }

    let cancelled = false;

    api.get(`/jobs/next-number/${form.machineId}`)
      .then(({ data }) => {
        if (!cancelled) {
          setNextJobNumber(data.jobCardNumber || '');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNextJobNumber(machine ? `${machine.number}_0001` : '');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [form.machineId, machine]);

  function selectItem(itemId) {
    const item = master.items.find(item => item.id === itemId);

    setForm({
      ...form,
      itemId,
      customerId: form.customerId || item?.vendorCustomerId || ''
    });
  }

  function handleImage(file) {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.');
      return;
    }

    if (file.size > maxImageBytes) {
      alert('Please choose an image below 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () =>
      setForm({
        ...form,
        imageData: reader.result,
        imageName: file.name,
        imageMimeType: file.type
      });

    reader.readAsDataURL(file);
  }

  function removeImage() {
    setForm({
      ...form,
      imageData: '',
      imageName: '',
      imageMimeType: ''
    });
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);

    const { data } = await api.post('/jobs', {
      ...form,
      customerId: form.customerId || null,
      assignedOperatorId: selectedOperatorId
    });

    navigate(`/jobs/${data.id}`);
  }

  function field(name, label, type = 'text', step) {
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <input
          type={type}
          step={step}
          className="input"
          value={form[name]}
          onChange={e =>
            setForm({
              ...form,
              [name]: e.target.value
            })
          }
        />
      </label>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="eyebrow">Machine first workflow</p>
        <h1 className="mt-1 text-3xl font-black text-slate-950">
          Create Job Card
        </h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-slate-500">
          Tap a machine to continue to the job card details.
        </p>
      </div>

      <section className="card space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Select Machine</p>
            <h2 className="section-title mt-1">Machines</h2>
          </div>

          {machine && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                setForm({
                  ...form,
                  machineId: ''
                })
              }
            >
              Change
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {master.machines.map(item => {
            const selected = item.id === form.machineId;

            return (
              <button
                type="button"
                key={item.id}
                onClick={() =>
                  setForm({
                    ...form,
                    machineId: item.id
                  })
                }
                className={`min-h-32 rounded-lg border p-4 text-left transition ${
                  selected
                    ? 'border-primary-600 bg-primary-50 shadow-soft ring-4 ring-blue-100'
                    : 'border-slate-200 bg-white hover:border-primary-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                      selected
                        ? 'bg-primary-700 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Factory size={23} />
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-black ${
                      selected
                        ? 'bg-white text-primary-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.number}
                  </span>
                </div>

                <p className="mt-4 text-lg font-black text-slate-950">
                  {item.name}
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {item.type || 'Machine'}
                  {item.serialNumber ? ` | ${item.serialNumber}` : ''}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {machine && (
        <section className="card grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 md:col-span-2">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Job card S.No.
                </p>

                <p className="mt-1 text-2xl font-black text-slate-950">
                  {nextJobNumber || 'Loading...'}
                </p>
              </div>

              <div className="flex items-center gap-3 text-sm font-extrabold text-slate-600">
                <Cog size={18} />
                {machine.number} - {machine.name}
              </div>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
              Item / Raw material
            </span>

            <select
              required
              className="input"
              value={form.itemId}
              onChange={e => selectItem(e.target.value)}
            >
              <option value="">Select item</option>

              {master.items.map(item => (
                <option key={item.id} value={item.id}>
                  {item.itemName}
                  {item.itemCode ? ` (${item.itemCode})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
              Customer
            </span>

            <select
              required
              className="input"
              value={form.customerId}
              onChange={e =>
                setForm({
                  ...form,
                  customerId: e.target.value
                })
              }
            >
              <option value="">Select customer</option>

              {master.customers.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          {field('drawingNumber', 'Drawing number')}
          {field('programNumber', 'Program')}
          {field('thickness', 'Thickness')}
          {field('cuttingThickness', 'Cutting thickness')}
          {field('quantity', 'Quantity', 'number', '1')}
          {field('dcNumber', 'DC Number')}
          {field('dcDate', 'DC Date', 'date')}
          {field('purchaseOrderNumber', 'PO Number')}
          {field('purchaseOrderDate', 'PO Date', 'date')}
          {field('pathLength', 'Path Length (PL)', 'number', '0.0001')}

          <div className="md:col-span-2">
            <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
              Job image
            </span>

            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              {form.imageData ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <img
                    src={form.imageData}
                    alt={form.imageName || 'Job card upload'}
                    className="h-28 w-28 rounded-lg object-cover ring-1 ring-slate-200"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-slate-800">
                      {form.imageName || 'Uploaded image'}
                    </p>

                    <p className="mt-1 text-xs font-bold text-slate-500">
                      {form.imageMimeType || 'Image'}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={removeImage}
                  >
                    <X size={16} /> Remove
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-6 text-sm font-extrabold text-primary-700 ring-1 ring-slate-200 hover:bg-slate-50">
                  <ImagePlus size={18} />
                  Upload image

                  <input
                    className="hidden"
                    type="file"
                    accept="image/*"
                    onChange={e => handleImage(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          </div>

          {user.role !== 'OPERATOR' && (
            <label className="block md:col-span-2">
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Assign operator
              </span>

              <select
                className="input"
                value={form.assignedOperatorId}
                onChange={e =>
                  setForm({
                    ...form,
                    assignedOperatorId: e.target.value
                  })
                }
              >
                <option value="">Unassigned</option>

                {master.operators.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <textarea
            className="input min-h-24 md:col-span-2"
            placeholder="Job instructions"
            value={form.instructions}
            onChange={e =>
              setForm({
                ...form,
                instructions: e.target.value
              })
            }
          />

          <textarea
            className="input min-h-24 md:col-span-2"
            placeholder="Remarks"
            value={form.remarks}
            onChange={e =>
              setForm({
                ...form,
                remarks: e.target.value
              })
            }
          />

          <button
            disabled={saving || !form.machineId}
            className="btn btn-primary md:col-span-2"
          >
            {saving ? 'Creating...' : 'Create Job Card'}
          </button>
        </section>
      )}
    </form>
  );
}