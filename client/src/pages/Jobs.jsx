import React, { useEffect, useState } from 'react';
import {
  Link,
  useNavigate,
  useSearchParams
} from 'react-router-dom';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function Jobs() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const statusFilter =
    searchParams.get('status') || '';

  const selectedStatuses =
    statusFilter
      .split(',')
      .map(status => status.trim())
      .filter(Boolean);

  const statusLabel =
    selectedStatuses
      .map(status => status.toLowerCase())
      .join(', ');

  const [jobs, setJobs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState(
    searchParams.get('q') || ''
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/jobs')
      .then(res => setJobs(res.data || []))
      .catch(() =>
        setError(
          'Could not load job cards. Please check that the server is running and try again.'
        )
      )
      .finally(() => setLoading(false));

    api.get('/master/customers')
      .then(res =>
        setCustomers(res.data || [])
      )
      .catch(() => setCustomers([]));
  }, []);

  useEffect(() => {
    setQ(searchParams.get('q') || '');
  }, [searchParams]);

  const filtered = jobs.filter(j => {
    const matchesStatus =
      selectedStatuses.length === 0 ||
      selectedStatuses.includes(j.status);

    const matchesCustomer =
      !searchParams.get('customerId') ||
      j.customerId ===
        searchParams.get('customerId');

    const matchesSearch =
      `${j.jobCardNumber} ${
        j.item?.itemName || ''
      } ${
        j.customer?.name || ''
      } ${j.status}`
        .toLowerCase()
        .includes(q.toLowerCase());

    return (
      matchesStatus &&
      matchesCustomer &&
      matchesSearch
    );
  });

  const selectedCustomer =
    customers.find(
      customer =>
        customer.id ===
        searchParams.get('customerId')
    );

  return (
    <div className="space-y-6">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow">
            Production queue
          </p>

          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
            Job Cards
          </h1>

          <p className="font-medium text-slate-500">
            {selectedCustomer
              ? `Showing all jobs for ${selectedCustomer.name}.`
              : selectedStatuses.length
                ? `Showing ${statusLabel} job cards.`
                : 'View, track, and update production work.'}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">

          <select
            className="input max-w-sm"
            value={
              searchParams.get('customerId') || ''
            }
            onChange={e => {
              const next =
                new URLSearchParams(
                  searchParams
                );

              if (e.target.value) {
                next.set(
                  'customerId',
                  e.target.value
                );
              } else {
                next.delete('customerId');
              }

              setSearchParams(next);
            }}
          >
            <option value="">
              All customers
            </option>

            {customers.map(customer => (
              <option
                key={customer.id}
                value={customer.id}
              >
                {customer.name}
              </option>
            ))}
          </select>

          {(selectedStatuses.length > 0 ||
            selectedCustomer) && (
            <Link
              className="btn btn-secondary whitespace-nowrap"
              to="/jobs"
            >
              Clear Filter
            </Link>
          )}

          <input
            className="input max-w-sm"
            placeholder="Search job, item, customer, status"
            value={q}
            onChange={e =>
              setQ(e.target.value)
            }
          />
        </div>
      </div>

      {loading && (
        <div className="card text-sm font-bold text-slate-500">
          Loading job cards...
        </div>
      )}

      {error && (
        <div className="card border-red-100 bg-red-50 text-sm font-bold text-red-700">
          {error}
        </div>
      )}

      {!loading &&
        !error &&
        filtered.length === 0 && (
          <div className="card text-sm font-bold text-slate-500">
            {selectedStatuses.length
              ? `No ${statusLabel} job cards found.`
              : 'No job cards are assigned to this user.'}
          </div>
        )}

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-left text-sm">

          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-slate-400">
              <th className="p-4">
                Job Card
              </th>

              <th>
                Customer
              </th>

              <th>
                Part
              </th>

              <th>
                Machine
              </th>

              <th>
                Operator
              </th>

              <th>
                Status
              </th>

              <th>
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {filtered.map(j => (
              <tr
                key={j.id}
                className="table-row cursor-pointer"
                onClick={() =>
                  navigate(`/jobs/${j.id}`)
                }
              >

                <td className="p-4 font-extrabold text-slate-950">
                  {j.jobCardNumber}
                </td>

                <td className="font-semibold text-slate-700">
                  {j.customer?.name || '-'}
                </td>

                <td className="font-semibold text-slate-600">
                  {j.item?.itemName || '-'}
                </td>

                <td className="font-semibold text-slate-600">
                  {j.machine?.number || '-'}
                </td>

                <td className="font-semibold text-slate-600">
                  {j.assignedOperator?.name || '-'}
                </td>

                <td>
                  <StatusBadge
                    status={j.status}
                  />
                </td>

                <td>
                  <Link
                    className="font-extrabold text-primary-700"
                    to={`/jobs/${j.id}`}
                    onClick={e =>
                      e.stopPropagation()
                    }
                  >
                    View
                  </Link>
                </td>

              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </div>
  );
}