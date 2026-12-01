import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Ban,
  CheckCircle2,
  Clock3,
  Factory,
  Gauge,
  TrendingUp
} from 'lucide-react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const statuses = [
  'ASSIGNED',
  'IN_PROGRESS',
  'PENDING_APPROVAL',
  'WAITING_FOR_REVIEW',
  'COMPLETED',
  'CANCELLED'
];

const chartColors = [
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#4f46e5',
  '#64748b'
];

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  tone = 'blue',
  to
}) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700 ring-blue-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-700 ring-amber-100',
    indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
    rose: 'bg-rose-50 text-rose-700 ring-rose-100'
  };

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{label}</p>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">
            {value}
          </p>
        </div>

        <div
          className={`rounded-lg p-2.5 ring-1 ${tones[tone]}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-slate-500">
        {note}
      </p>
    </>
  );

  return to ? (
    <Link
      to={to}
      className="card block min-w-0 transition hover:-translate-y-0.5 hover:border-primary-100 hover:shadow-soft focus:outline-none focus:ring-4 focus:ring-blue-100"
    >
      {content}
    </Link>
  ) : (
    <div className="card min-w-0">
      {content}
    </div>
  );
}

function DonutChart({
  title,
  subtitle,
  data
}) {
  const total = data.reduce(
    (sum, item) => sum + item.count,
    0
  );

  let cursor = 0;

  const gradient = total
    ? data
        .map((item, index) => {
          const start = cursor;

          const end =
            cursor +
            (item.count / total) * 100;

          cursor = end;

          return `${chartColors[index % chartColors.length]} ${start}% ${end}%`;
        })
        .join(', ')
    : '#e2e8f0 0% 100%';

  return (
    <div className="card min-w-0">
      <div>
        <p className="eyebrow">
          {subtitle}
        </p>

        <h2 className="section-title mt-1">
          {title}
        </h2>
      </div>

      <div className="mt-5 grid min-w-0 gap-5 sm:grid-cols-[minmax(124px,160px)_minmax(0,1fr)] sm:items-center">
        <div
          className="relative mx-auto h-36 w-36 rounded-full sm:h-40 sm:w-40"
          style={{
            background: `conic-gradient(${gradient})`
          }}
        >
          <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-white text-center">
            <span className="text-3xl font-extrabold text-slate-950">
              {total}
            </span>

            <span className="text-xs font-bold uppercase text-slate-400">
              jobs
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          {data.map((item, index) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{
                    backgroundColor:
                      chartColors[
                        index % chartColors.length
                      ]
                  }}
                />

                <span className="truncate font-bold text-slate-700">
                  {item.label}
                </span>
              </div>

              <span className="font-extrabold text-slate-950">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BarAnalysis({
  title,
  subtitle,
  data,
  valueSuffix = ''
}) {
  const max = Math.max(
    ...data.map(item => item.count),
    1
  );

  return (
    <div className="card">
      <div>
        <p className="eyebrow">
          {subtitle}
        </p>

        <h2 className="section-title mt-1">
          {title}
        </h2>
      </div>

      <div className="mt-5 space-y-4">
        {data.length === 0 && (
          <p className="text-sm font-bold text-slate-500">
            No live data available.
          </p>
        )}

        {data.slice(0, 6).map((item, index) => (
          <div key={item.label}>
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-extrabold text-slate-700">
                {item.label}
              </span>

              <span className="font-extrabold text-slate-950">
                {item.count}
                {valueSuffix}
              </span>
            </div>

            <div className="h-3 rounded-full bg-slate-100">
              <div
                className="h-3 rounded-full"
                style={{
                  width: item.count
                    ? `${Math.max(
                        6,
                        (item.count / max) * 100
                      )}%`
                    : '0%',
                  backgroundColor:
                    chartColors[
                      index % chartColors.length
                    ]
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function jobProgress(job) {
  const fields = [
    job.settingTimeOnHours,
    job.settingTimeOffHours,
    job.loadingTimeOnHours,
    job.loadingTimeOffHours,
    job.sparkingTimeOnDays,
    job.sparkingTimeOffDays,
    job.sparkingTimeOnHours,
    job.sparkingTimeOffHours
  ];

  return Math.round(
    (
      fields.filter(
        value =>
          value !== null &&
          value !== undefined
      ).length /
      fields.length
    ) * 100
  );
}

function formatCreated(job) {
  const value =
    job.date ||
    job.createdAt;

  return value
    ? new Date(value).toLocaleString()
    : '-';
}

function roundedHours(value) {
  const number = Number(value || 0);

  return Number.isFinite(number)
    ? Number(number.toFixed(2))
    : 0;
}

export default function Dashboard() {
  const [data, setData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  useEffect(() => {
    api
      .get('/jobs/dashboard')
      .then(res =>
        setData(res.data)
      )
      .catch(() =>
        setError(
          'Could not load live dashboard data. Please check that the server is running and try again.'
        )
      )
      .finally(() =>
        setLoading(false)
      );
  }, []);

  const dashboard =
    data || {
      total: 0,
      byStatus: [],
      byMachine: [],
      byOperator: [],
      timeSummary: {},
      running: []
    };

  const counts = useMemo(
    () =>
      Object.fromEntries(
        (dashboard.byStatus || []).map(
          x => [
            x.status,
            x.count
          ]
        )
      ),
    [dashboard]
  );

  /*
   * REWORK REMOVED
   *
   * Dashboard now displays only:
   * ASSIGNED
   * IN_PROGRESS
   * PENDING_APPROVAL
   * COMPLETED
   * CANCELLED
   */
  const statusChartData =
    statuses.map(status => ({
      label: status,
      count: counts[status] || 0
    }));

  const machineData =
    dashboard.byMachine || [];

  const operatorData =
    dashboard.byOperator || [];

  const timeData = [
    {
      label: 'Setting',
      count: roundedHours(
        dashboard.timeSummary
          ?.settingTimeHours
      )
    },
    {
      label: 'Loading',
      count: roundedHours(
        dashboard.timeSummary
          ?.loadingTimeHours
      )
    },
    {
      label: 'Sparking',
      count: roundedHours(
        dashboard.timeSummary
          ?.sparkingTimeHours ??
          dashboard.timeSummary
            ?.machiningTimeHours
      )
    }
  ];

  const activeJobs =
    dashboard.running || [];

  const inProgress =
    counts.IN_PROGRESS || 0;

  const completed =
    counts.COMPLETED || 0;

  const assigned =
    counts.ASSIGNED || 0;

  const cancelled =
    counts.CANCELLED || 0;

  const total =
    dashboard.total || 0;

  const completionRate =
    total
      ? Math.round(
          (completed / total) * 100
        )
      : 0;

  const startedRate =
    total
      ? Math.round(
          ((inProgress + completed) /
            total) *
            100
        )
      : 0;

  if (loading) {
    return (
      <div className="card text-sm font-bold text-slate-500">
        Loading live dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {error && (
        <div className="card border-red-100 bg-red-50 text-sm font-bold text-red-700">
          {error}
        </div>
      )}

      {/* HERO */}
      <section className="overflow-hidden rounded-lg bg-industrial-950 text-white shadow-premium">
        <div className="p-6 lg:p-8">

          <p className="text-xs font-extrabold uppercase tracking-wide text-blue-200">
            Live production control
          </p>

          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Digital Job Card Command Center
          </h1>

          <p className="mt-4 max-w-2xl text-sm font-medium leading-6 text-slate-300">
            Monitor live job status, operator assignment, machine load, and timing capture from the database.
          </p>

          <div className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-3">

            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-2xl font-extrabold">
                {startedRate}%
              </p>

              <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-300">
                Started jobs
              </p>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-2xl font-extrabold">
                {completionRate}%
              </p>

              <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-300">
                Completed jobs
              </p>
            </div>

            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-2xl font-extrabold">
                {assigned}
              </p>

              <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-300">
                Assigned jobs
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* STAT CARDS */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          icon={Factory}
          label="Total Job Cards"
          value={total}
          note="All visible job cards, including cancelled"
          tone="blue"
          to="/jobs"
        />

        <StatCard
          icon={Clock3}
          label="Assigned"
          value={assigned}
          note="Waiting for first timing entry"
          tone="amber"
          to="/jobs?status=ASSIGNED"
        />

        <StatCard
          icon={Activity}
          label="In Progress"
          value={inProgress}
          note="Jobs with at least one timing entered"
          tone="emerald"
          to="/jobs?status=IN_PROGRESS"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={completed}
          note="All setting, loading, and sparking timings entered"
          tone="indigo"
          to="/jobs?status=COMPLETED"
        />

        <StatCard
          icon={Ban}
          label="Cancelled"
          value={cancelled}
          note="Numbers released for reuse"
          tone="rose"
          to="/jobs?status=CANCELLED"
        />

      </section>

      {/* CHARTS */}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">

        <DonutChart
          title="Job Flow Distribution"
          subtitle="Status pie chart"
          data={statusChartData}
        />

        <BarAnalysis
          title="Operation Time Split"
          subtitle="Logged hours"
          data={timeData}
          valueSuffix=" hr"
        />

      </section>

      {/* MACHINE / OPERATOR */}
      <section className="grid gap-6 lg:grid-cols-2">

        <BarAnalysis
          title="Machine Load"
          subtitle="Capacity analysis"
          data={machineData}
        />

        <BarAnalysis
          title="Operator Workload"
          subtitle="Assignment balance"
          data={operatorData}
        />

      </section>

      {/* STATUS SUMMARY / IN PROGRESS */}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">

        <div className="card">

          <div className="flex items-center justify-between">

            <div>
              <p className="eyebrow">
                Pipeline
              </p>

              <h2 className="section-title mt-1">
                Status Summary
              </h2>
            </div>

            <Gauge
              className="text-slate-400"
              size={22}
            />

          </div>

          <div className="mt-5 space-y-3">

            {statuses.map(status => {

              const value =
                counts[status] || 0;

              const width =
                Math.max(
                  5,
                  Math.round(
                    (value /
                      Math.max(
                        total,
                        1
                      )) *
                      100
                  )
                );

              return (
                <div
                  key={status}
                  className="grid grid-cols-[116px_1fr_32px] items-center gap-3"
                >

                  <StatusBadge
                    status={status}
                  />

                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-primary-700"
                      style={{
                        width: `${width}%`
                      }}
                    />
                  </div>

                  <span className="text-right text-sm font-extrabold text-slate-700">
                    {value}
                  </span>

                </div>
              );
            })}

          </div>

        </div>

        <div className="card">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

            <div>
              <p className="eyebrow">
                Shop floor
              </p>

              <h2 className="section-title mt-1">
                In Progress Job Cards
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-extrabold text-emerald-700">
              <CheckCircle2 size={16} />
              Live DB data
            </div>

          </div>

          <div className="mt-5 overflow-x-auto">

            <table className="w-full min-w-[760px] text-left text-sm">

              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-3">
                    Job Card
                  </th>

                  <th className="pb-3">
                    Customer / Part
                  </th>

                  <th className="pb-3">
                    Machine
                  </th>

                  <th className="pb-3">
                    Operator
                  </th>

                  <th className="pb-3">
                    Timing Capture
                  </th>

                  <th className="pb-3">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>

                {activeJobs
                  .slice(0, 6)
                  .map(job => {

                    const progress =
                      jobProgress(job);

                    return (
                      <tr
                        key={job.id}
                        className="table-row"
                      >

                        <td className="py-4">

                          <p className="font-extrabold text-slate-950">
                            {job.jobCardNumber}
                          </p>

                          <p className="text-xs font-bold text-slate-500">
                            Created{' '}
                            {formatCreated(job)}
                          </p>

                        </td>

                        <td className="py-4">

                          <p className="font-bold text-slate-800">
                            {job.customer?.name ||
                              '-'}
                          </p>

                          <p className="text-xs font-semibold text-slate-500">
                            {job.item?.itemName ||
                              '-'}
                          </p>

                        </td>

                        <td className="py-4 font-bold text-slate-700">
                          {job.machine?.number ||
                            '-'}
                        </td>

                        <td className="py-4 font-bold text-slate-700">
                          {job.assignedOperator?.name ||
                            '-'}
                        </td>

                        <td className="py-4">

                          <div className="flex items-center gap-3">

                            <div className="h-2 w-24 rounded-full bg-slate-100">

                              <div
                                className="h-2 rounded-full bg-emerald-500"
                                style={{
                                  width: `${progress}%`
                                }}
                              />

                            </div>

                            <span className="text-xs font-extrabold text-slate-500">
                              {progress}%
                            </span>

                          </div>

                        </td>

                        <td className="py-4">
                          <StatusBadge
                            status={job.status}
                          />
                        </td>

                      </tr>
                    );
                  })}

              </tbody>

            </table>

            {activeJobs.length === 0 && (
              <p className="py-5 text-sm font-bold text-slate-500">
                No in-progress job cards found.
              </p>
            )}

          </div>

        </div>

      </section>

      {/* BOTTOM INSIGHTS */}
      <section className="grid gap-4 md:grid-cols-3">

        {[
          [
            'Start Rate',
            `${startedRate}% of job cards have timing activity.`,
            TrendingUp
          ],

          [
            'Completion Focus',
            `${completed} job cards have all timing details captured.`,
            CheckCircle2
          ],

          [
            'Assigned Watch',
            assigned
              ? `${assigned} job cards are waiting for the first timing entry.`
              : 'All assigned jobs have moved into production.',
            Clock3
          ]

        ].map(
          ([title, copy, Icon]) => (
            <div
              key={title}
              className="card"
            >

              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Icon size={20} />
              </div>

              <h3 className="font-extrabold text-slate-950">
                {title}
              </h3>

              <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
                {copy}
              </p>

            </div>
          )
        )}

      </section>

    </div>
  );
}