import express from 'express';
import ExcelJS from 'exceljs';
import { prisma } from '../config/db.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'));

const validStatuses = ['ASSIGNED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'REWORK', 'COMPLETED', 'CANCELLED'];
const sortAccessors = {
  jobCardNumber: row => row.jobCardNumber,
  date: row => row.dateValue,
  customer: row => row.customer,
  itemName: row => row.itemName,
  machine: row => row.machine,
  operator: row => row.operator,
  status: row => row.status,
  settingHours: row => row.settingHours,
  loadingHours: row => row.loadingHours,
  sparkingHours: row => row.sparkingHours,
  totalHours: row => row.totalHours,
  efficiency: row => row.efficiency
};

function summarizeTimes(job) {
  const setting = job.settingTimeMeanHours ?? job.settingTimeHours ?? 0;
  const loading = job.loadingTimeMeanHours ?? job.loadingTimeHours ?? 0;
  const sparking = job.sparkingTimeMeanHours ?? job.sparkingTimeHours ?? 0;
  const total = setting + loading + sparking;
  return {
    setting,
    loading,
    sparking,
    total,
    efficiency: total ? Math.round((sparking / total) * 100) : 0
  };
}

function toReportRow(job) {
  const times = summarizeTimes(job);
  return {
    id: job.id,
    jobCardNumber: job.jobCardNumber,
    date: job.date?.toISOString() || '',
    dateDisplay: job.date ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(job.date) : '',
    dateValue: job.date ? job.date.getTime() : 0,
    customer: job.customer?.name || '',
    itemName: job.item?.itemName || '',
    drawingNumber: job.drawingNumber || '',
    materialGrade: job.materialGrade || '',
    quantity: job.quantity,
    machine: job.machine?.number || '',
    machineName: job.machine?.name || '',
    operator: job.assignedOperator?.name || '',
    status: job.status,
    settingHours: times.setting,
    loadingHours: times.loading,
    sparkingHours: times.sparking,
    totalHours: times.total,
    efficiency: times.efficiency,
    sparkingOnDays: job.sparkingTimeOnDays,
    sparkingOffDays: job.sparkingTimeOffDays,
    achievedDimension: job.achievedDimension || ''
  };
}

function queryValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function buildWhere(query) {
  const where = { isLatestRevision: true };
  const status = queryValue(query.status);
  const customerId = queryValue(query.customerId);
  const machineId = queryValue(query.machineId);
  const operatorId = queryValue(query.operatorId);
  const dateFrom = queryValue(query.dateFrom);
  const dateTo = queryValue(query.dateTo);

  if (validStatuses.includes(status)) where.status = status;
  if (customerId) where.customerId = customerId;
  if (machineId) where.machineId = machineId;
  if (operatorId) where.assignedOperatorId = operatorId;
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = new Date(`${dateFrom}T00:00:00.000Z`);
    if (dateTo) where.date.lte = new Date(`${dateTo}T23:59:59.999Z`);
  }

  return where;
}

function filterAndSortRows(rows, query) {
  const search = queryValue(query.q).toLowerCase();
  const sortBy = sortAccessors[queryValue(query.sortBy)] ? queryValue(query.sortBy) : 'date';
  const sortDir = queryValue(query.sortDir) === 'asc' ? 'asc' : 'desc';
  const direction = sortDir === 'asc' ? 1 : -1;

  const filtered = search
    ? rows.filter(row => [
      row.jobCardNumber,
      row.customer,
      row.itemName,
      row.drawingNumber,
      row.materialGrade,
      row.machine,
      row.operator,
      row.status
    ].join(' ').toLowerCase().includes(search))
    : rows;

  return filtered.sort((a, b) => {
    const aValue = sortAccessors[sortBy](a);
    const bValue = sortAccessors[sortBy](b);
    if (typeof aValue === 'number' && typeof bValue === 'number') return (aValue - bValue) * direction;
    return String(aValue || '').localeCompare(String(bValue || '')) * direction;
  });
}

async function getReportRows(query) {
  const jobs = await prisma.jobCard.findMany({
    where: buildWhere(query),
    include: {
      customer: true,
      machine: true,
      assignedOperator: true,
      item: true
    }
  });
  return filterAndSortRows(jobs.map(toReportRow), query);
}

router.get('/jobs', async (req, res) => {
  const rows = await getReportRows(req.query);
  res.json({
    rows,
    total: rows.length,
    summary: rows.reduce((acc, row) => {
      acc.settingHours += row.settingHours;
      acc.loadingHours += row.loadingHours;
      acc.sparkingHours += row.sparkingHours;
      acc.totalHours += row.totalHours;
      return acc;
    }, { settingHours: 0, loadingHours: 0, sparkingHours: 0, totalHours: 0 })
  });
});

router.get('/jobs.xlsx', async (req, res) => {
  const rows = await getReportRows(req.query);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Job Cards');
  ws.columns = [
    { header: 'Job Card No', key: 'jobCardNumber', width: 18 },
    { header: 'Date', key: 'dateDisplay', width: 14 },
    { header: 'Customer', key: 'customer', width: 24 },
    { header: 'Item Name', key: 'itemName', width: 26 },
    { header: 'Drawing No', key: 'drawingNumber', width: 18 },
    { header: 'Material Grade', key: 'materialGrade', width: 18 },
    { header: 'Qty', key: 'quantity', width: 8 },
    { header: 'Machine', key: 'machine', width: 14 },
    { header: 'Machine Name', key: 'machineName', width: 20 },
    { header: 'Operator', key: 'operator', width: 20 },
    { header: 'Status', key: 'status', width: 16 },
    { header: 'Setting Hours', key: 'settingHours', width: 14 },
    { header: 'Loading Hours', key: 'loadingHours', width: 14 },
    { header: 'Sparking Hours', key: 'sparkingHours', width: 14 },
    { header: 'Total Hours', key: 'totalHours', width: 14 },
    { header: 'Efficiency %', key: 'efficiency', width: 14 },
    { header: 'Sparking On Days', key: 'sparkingOnDays', width: 18 },
    { header: 'Sparking Off Days', key: 'sparkingOffDays', width: 18 },
    { header: 'Achieved Dimension', key: 'achievedDimension', width: 22 }
  ];
  ws.getRow(1).font = { bold: true };
  rows.forEach(row => ws.addRow(row));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="job-cards.xlsx"');
  await wb.xlsx.write(res);
  res.end();
});

export default router;
