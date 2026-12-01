import React from 'react';

const styles = {
  DEFAULT: 'border-slate-200 bg-slate-50 text-slate-700',
  INFO: 'border-blue-200 bg-blue-50 text-blue-700',
  WARNING: 'border-amber-200 bg-amber-50 text-amber-700',
  SUCCESS: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  ERROR: 'border-rose-200 bg-rose-50 text-rose-700',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  DRAFT: 'border-slate-200 bg-slate-50 text-slate-700',
  ASSIGNED: 'border-blue-200 bg-blue-50 text-blue-700',
  IN_PROGRESS: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PENDING_APPROVAL: 'border-amber-200 bg-amber-50 text-amber-700',
  WAITING_FOR_REVIEW: 'border-purple-200 bg-purple-50 text-purple-700',
  REWORK: 'border-orange-200 bg-orange-50 text-orange-700',
  COMPLETED: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  CANCELLED: 'border-rose-200 bg-rose-50 text-rose-700',
  ACTIVE: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  INACTIVE: 'border-slate-200 bg-slate-50 text-slate-600',
  SUPER_ADMIN: 'border-violet-200 bg-violet-50 text-violet-700',
  ADMIN: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  OPERATOR: 'border-amber-200 bg-amber-50 text-amber-700',
  CREATED: 'border-slate-200 bg-slate-50 text-slate-700',
  RUNNING: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PAUSED: 'border-amber-200 bg-amber-50 text-amber-700',
  INSPECTION: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  APPROVED: 'border-teal-200 bg-teal-50 text-teal-700',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
  UNASSIGNED: 'border-slate-200 bg-slate-50 text-slate-600',
  MACHINE: 'border-blue-200 bg-blue-50 text-blue-700',
  CUSTOMER: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  ITEM: 'border-violet-200 bg-violet-50 text-violet-700'
};

function normalize(value) {
  return String(value || 'DEFAULT').trim().toUpperCase().replace(/\s+/g, '_').replace(/-/g, '_');
}

function formatLabel(value) {
  if (value === 'WAITING_FOR_REVIEW') return 'Wait For Review';
  return String(value || '').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
}

export default function StatusBadge({ status, tone, children, className = '' }) {
  const key = normalize(tone || status);
  const label = children ?? formatLabel(status || tone);
  return <span className={`badge ${styles[key] || styles.DEFAULT} ${className}`.trim()}>{label}</span>;
}
