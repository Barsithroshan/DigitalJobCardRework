import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/db.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

const include = {
  customer: true,
  machine: true,
  item: true,
  assignedOperator: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  completedBy: { select: { id: true, name: true, email: true } },
  approvedBy: { select: { id: true, name: true, email: true } }
};

function responseForUser(job, user) {
  if (user.role === 'OPERATOR') {
    const { rate: _rate, ...safeJob } = job;
    return safeJob;
  }
  return job;
}

router.get('/', async (req, res) => {
  const where = req.user.role === 'OPERATOR'
    ? { assignedOperatorId: req.user.id, isLatestRevision: true }
    : { isLatestRevision: true };
  const jobs = await prisma.jobCard.findMany({ where, include, orderBy: { createdAt: 'desc' } });
  res.json(jobs.map(job => responseForUser(job, req.user)));
});

function nextAvailableJobCardNumber(prefix, jobs) {
  const used = new Set(
    jobs
      .map(job => Number(job.jobCardNumber?.split('_').pop()))
      .filter(number => Number.isInteger(number) && number > 0)
  );
  let nextNumber = 1;
  while (used.has(nextNumber)) nextNumber += 1;
  return `${prefix}_${String(nextNumber).padStart(4, '0')}`;
}

async function generateJobCardNumber(machineId) {
  const machine = await prisma.machine.findUnique({ where: { id: machineId } });
  if (!machine) {
    const error = new Error('Machine not found');
    error.status = 400;
    throw error;
  }

  const prefix = machine.number;
  const activeJobs = await prisma.jobCard.findMany({
    where: { machineId, status: { not: 'CANCELLED' }, jobCardNumber: { startsWith: `${prefix}_` } },
    select: { jobCardNumber: true }
  });
  return nextAvailableJobCardNumber(prefix, activeJobs);
}

router.get('/next-number/:machineId', async (req, res) => {
  const jobCardNumber = await generateJobCardNumber(req.params.machineId);
  res.json({ jobCardNumber });
});

async function linkedCustomerIdForItem(itemId) {
  const item = await prisma.itemMaster.findUnique({
    where: { id: itemId },
    select: { vendorCustomerId: true }
  });
  if (!item) {
    const error = new Error('Item not found');
    error.status = 400;
    throw error;
  }
  return item.vendorCustomerId;
}

const decimalHours = z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().min(0).optional());
const counterDays = z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().int().min(0).optional());
const optionalDate = z.preprocess(value => (value === undefined || value === '' || value === null) ? undefined : new Date(value), z.date().optional());
const optionalDecimal = z.preprocess(value => (value === undefined || value === '' || value === null) ? undefined : value, z.coerce.number().optional());

function calculateMeanHours(onValue, offValue) {
  const on = Number(onValue);
  const off = Number(offValue);
  if (!Number.isFinite(on) || !Number.isFinite(off)) return undefined;
  return Math.max(0, Number((off - on).toFixed(2)));
}

function calculateSparkingMeanHours(onDaysValue, onHoursValue, offDaysValue, offHoursValue) {
  const onHours = Number(onHoursValue);
  const offHours = Number(offHoursValue);
  if (!Number.isFinite(onHours) || !Number.isFinite(offHours)) return undefined;

  const onDays = Number(onDaysValue);
  const offDays = Number(offDaysValue);
  if (Number.isFinite(onDays) && Number.isFinite(offDays)) {
    return Math.max(0, Number((((offDays - onDays) * 24) + (offHours - onHours)).toFixed(2)));
  }

  return calculateMeanHours(onHoursValue, offHoursValue);
}

function hasAnyTiming(data) {
  return [
    'settingTimeOnHours',
    'settingTimeOffHours',
    'loadingTimeOnHours',
    'loadingTimeOffHours',
    'sparkingTimeOnDays',
    'sparkingTimeOffDays',
    'sparkingTimeOnHours',
    'sparkingTimeOffHours'
  ].some(key => data[key] !== null && data[key] !== undefined);
}

function hasAllTimingDetails(data) {
  return [
    'settingTimeOnHours',
    'settingTimeOffHours',
    'loadingTimeOnHours',
    'loadingTimeOffHours',
    'sparkingTimeOnDays',
    'sparkingTimeOffDays',
    'sparkingTimeOnHours',
    'sparkingTimeOffHours'
  ].every(key => data[key] !== null && data[key] !== undefined && data[key] !== '');
}

function workflowStatusFor(data) {
  if (hasAllTimingDetails(data)) return 'PENDING_APPROVAL';
  if (hasAnyTiming(data)) return 'IN_PROGRESS';
  return 'ASSIGNED';
}

function nextRevision(revision) {
  let value = String(revision || 'A').toUpperCase();
  let index = value.length - 1;
  const chars = value.split('');
  while (index >= 0 && chars[index] === 'Z') {
    chars[index] = 'A';
    index -= 1;
  }
  if (index < 0) return `A${chars.join('')}`;
  chars[index] = String.fromCharCode(chars[index].charCodeAt(0) + 1);
  return chars.join('');
}

const optionalString = z.preprocess(value => value === '' || value === null ? undefined : value, z.string().optional());
const optionalNullableString = z.preprocess(value => value === '' ? null : value, z.string().nullable().optional());

function buildNewJobData(data, jobCardNumber, assignedOperatorId, createdById) {
  return {
    ...data,
    jobCardNumber,
    date: new Date(),
    assignedOperatorId,
    status: 'ASSIGNED',
    createdById,

    settingTimeHours: null,
    loadingTimeHours: null,
    sparkingTimeHours: null,
    settingTimeOnHours: null,
    settingTimeOffHours: null,
    settingTimeMeanHours: null,
    loadingTimeOnHours: null,
    loadingTimeOffHours: null,
    loadingTimeMeanHours: null,
    sparkingTimeOnHours: null,
    sparkingTimeOffHours: null,
    sparkingTimeMeanHours: null,
    sparkingTimeOnDays: null,
    sparkingTimeOffDays: null,
    achievedDimension: null
  };
}


router.get('/dashboard', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
 const latestWhere = {};
  const grouped = await prisma.jobCard.groupBy({ by: ['status'], where: latestWhere, _count: { status: true } });
  const total = await prisma.jobCard.count({ where: latestWhere });
  const running = await prisma.jobCard.findMany({ where: { ...latestWhere, status: 'IN_PROGRESS' }, include, take: 8, orderBy: { updatedAt: 'desc' } });
  const jobs = await prisma.jobCard.findMany({
    where: latestWhere,
    include: {
      machine: true,
      item: true,
      assignedOperator: { select: { id: true, name: true } }
    }
  });

  const countBy = (items, getKey) => Object.values(items.reduce((acc, item) => {
    const key = getKey(item);
    if (!key) return acc;
    acc[key] = acc[key] || { label: key, count: 0 };
    acc[key].count += 1;
    return acc;
  }, {}));

  const timeSummary = jobs.reduce((acc, job) => {
    acc.settingTimeHours += job.settingTimeMeanHours ?? job.settingTimeHours ?? 0;
    acc.loadingTimeHours += job.loadingTimeMeanHours ?? job.loadingTimeHours ?? 0;
    acc.sparkingTimeHours += job.sparkingTimeMeanHours ?? job.sparkingTimeHours ?? 0;
    return acc;
  }, { settingTimeHours: 0, loadingTimeHours: 0, sparkingTimeHours: 0 });
  const totalLoggedHours = timeSummary.settingTimeHours + timeSummary.loadingTimeHours + timeSummary.sparkingTimeHours;

  res.json({
    total,
    byStatus: grouped.map(g => ({ status: g.status, count: g._count.status })),
    byMachine: countBy(jobs, job => job.machine?.number || 'Unassigned'),
    byOperator: countBy(jobs, job => job.assignedOperator?.name || 'Unassigned'),
    timeSummary: {
      ...timeSummary,
      machiningTimeHours: timeSummary.sparkingTimeHours,
      efficiencyPercent: totalLoggedHours ? Math.round((timeSummary.sparkingTimeHours / totalLoggedHours) * 100) : 0
    },
    running
  });
});

router.get('/:id', async (req, res) => {
  const job = await prisma.jobCard.findUnique({ where: { id: req.params.id }, include });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (req.user.role === 'OPERATOR' && job.assignedOperatorId !== req.user.id) return res.status(403).json({ message: 'Access denied' });

  res.json(
  responseForUser(
    job,
    req.user
  )
);
});

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const schema = z.object({
    customerId: z.string().optional().nullable(),
    drawingNumber: optionalString,
    itemId: z.string().min(1),
    materialGrade: optionalString,
    rawMaterialSize: optionalString,
    requiredDimension: optionalString,
    thickness: optionalString,
    cuttingThickness: optionalString,
    quantity: z.coerce.number().int().positive().default(1),
    programNumber: optionalString,
    assignedOperatorId: z.string().optional().nullable(),
    machineId: z.string().min(1),
    instructions: optionalString,
    remarks: optionalString,
    imageData: optionalString,
    imageName: optionalString,
    imageMimeType: optionalString,
    dcNumber: optionalString,
    dcDate: optionalDate,
    purchaseOrderNumber: optionalString,
    purchaseOrderDate: optionalDate,
    pathLength: optionalDecimal
  });
  const data = schema.parse(req.body);
  const jobCardNumber = await generateJobCardNumber(data.machineId);
  await linkedCustomerIdForItem(data.itemId);
  const customerId = data.customerId || null;
  const assignedOperatorId = req.user.role === 'OPERATOR'
    ? req.user.id
    : data.assignedOperatorId || null;
  const jobData = buildNewJobData({ ...data, customerId }, jobCardNumber, assignedOperatorId, req.user.id);
  const job = await prisma.jobCard.create({
    data: jobData,
    include
  });
  res.status(201).json(responseForUser(job, req.user));
});

router.patch('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const schema = z.object({
    customerId: optionalNullableString,
    drawingNumber: optionalString,
    itemId: z.string().min(1).optional(),
    materialGrade: optionalString,
    rawMaterialSize: optionalString,
    requiredDimension: optionalString,
    thickness: optionalString,
    cuttingThickness: optionalString,
    quantity: z.coerce.number().int().positive().optional(),
    programNumber: optionalString,
    instructions: optionalString,
    remarks: optionalString,
    imageData: optionalNullableString,
    imageName: optionalNullableString,
    imageMimeType: optionalNullableString,
    status: z.enum(['ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED']).optional(),
    assignedOperatorId: optionalNullableString,
    dcNumber: optionalNullableString,
    dcDate: z.preprocess(val => val === undefined ? undefined : (val === '' || val === null ? null : new Date(val)), z.date().nullable().optional()),
    purchaseOrderNumber: optionalNullableString,
    purchaseOrderDate: z.preprocess(val => val === undefined ? undefined : (val === '' || val === null ? null : new Date(val)), z.date().nullable().optional()),
    pathLength: z.preprocess(val => val === undefined ? undefined : (val === '' || val === null ? null : Number(val)), z.number().nullable().optional()),
    
  });
  const data = schema.parse(req.body);
  const existing = await prisma.jobCard.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ message: 'Job not found' });
  if (req.user.role === 'OPERATOR' && existing.assignedOperatorId !== req.user.id) return res.status(403).json({ message: 'Access denied' });
  if (existing.status === 'CANCELLED') return res.status(400).json({ message: 'Cancelled job cards cannot be edited' });
 
if (existing.status === 'COMPLETED') {
  return res.status(400).json({
    message:
      'Completed job cards are read-only'
  });
}
  if (req.user.role === 'OPERATOR' && !['ASSIGNED', 'IN_PROGRESS'].includes(existing.status)) {
    return res.status(400).json({ message:
  'Only assigned or in-progress job cards can be edited' });
  }
  if (req.user.role === 'OPERATOR') {
  delete data.status;
  delete data.assignedOperatorId;
} else {
    // Operator remarks and measurements are immutable from the approval side.
    delete data.remarks;
  }

  const updateData = { ...data };
  if (data.itemId) {
    await linkedCustomerIdForItem(data.itemId);
  }

  const hasChanges = Object.entries(updateData)
    .some(([key, value]) => value !== undefined && String(existing[key] ?? '') !== String(value ?? ''));

  const job = await prisma.jobCard.update({
    where: { id: req.params.id },
    data: hasChanges
      ? { ...updateData, remarks: updateData.remarks ?? existing.remarks }
      : updateData,
    include
  });
  res.json(responseForUser(job, req.user));
});

router.post('/:id/cancel', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const job = await prisma.jobCard.findUnique({ where: { id: req.params.id } });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (job.status === 'CANCELLED') {
    const cancelled = await prisma.jobCard.findUnique({ where: { id: job.id }, include });
    return res.json(responseForUser(cancelled, req.user));
  }

  const updated = await prisma.jobCard.update({
    where: { id: job.id },
    data: { status: 'CANCELLED' },
    include
  });
  res.json(responseForUser(updated, req.user));
});

router.post('/:id/action', requireRoles('OPERATOR', 'ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  const schema = z.object({
    action: z.enum([
  'SAVE',
  'APPROVE'
]).default('SAVE'),
    rate: z.preprocess(value => value === '' || value === null || value === undefined ? undefined : value, z.coerce.number().positive().optional()),
   
    settingTimeOnHours: decimalHours,
    settingTimeOffHours: decimalHours,
    settingTimeMeanHours: decimalHours,
    loadingTimeOnHours: decimalHours,
    loadingTimeOffHours: decimalHours,
    loadingTimeMeanHours: decimalHours,
    sparkingTimeOnHours: decimalHours,
    sparkingTimeOffHours: decimalHours,
    sparkingTimeMeanHours: decimalHours,
    sparkingTimeOnDays: counterDays,
    sparkingTimeOffDays: counterDays,
    achievedDimension: optionalString,
    remarks: optionalString
  });
  const data = schema.parse(req.body);
  const job = await prisma.jobCard.findUnique({ where: { id: req.params.id } });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (req.user.role === 'OPERATOR' && job.assignedOperatorId !== req.user.id) return res.status(403).json({ message: 'Access denied' });
  if (job.status === 'CANCELLED') return res.status(400).json({ message: 'Cancelled job cards cannot be updated' });

  if (req.user.role === 'OPERATOR' && data.action === 'SAVE' && !['ASSIGNED', 'IN_PROGRESS'].includes(job.status)) {
    return res.status(400).json({ message:
  'Only an assigned or in-progress job card can be completed' });
  }
  if (req.user.role !== 'OPERATOR' && data.action === 'SAVE') {
    return res.status(403).json({ message: 'Only the assigned operator can submit operator completion data' });
  }

  if (data.action === 'APPROVE') {
    if (req.user.role === 'OPERATOR') return res.status(403).json({ message: 'Operators cannot approve jobs' });
    if (job.status !== 'PENDING_APPROVAL') return res.status(400).json({ message: 'Only pending approval job cards can be approved' });
    if (data.rate === undefined) return res.status(400).json({ message: 'Rate is mandatory when approving a job card' });
    const updated = await prisma.jobCard.update({
      where: { id: job.id },
      data: { status: 'COMPLETED', rate: data.rate, approvedById: req.user.id, approvedAt: new Date() },
      include
    });
    return res.json(responseForUser(updated, req.user));
  }

  if (data.action === 'REWORK') {
    if (req.user.role === 'OPERATOR') return res.status(403).json({ message: 'Operators cannot assign rework' });
    if (job.status !== 'PENDING_APPROVAL') return res.status(400).json({ message: 'Only pending approval job cards can be sent for rework' });
    if (!data.reworkRemark) return res.status(400).json({ message: 'Rework Remark is mandatory' });
    const newRevision = nextRevision(job.revision);
    const newJob = await prisma.$transaction(async transaction => {
      await transaction.jobCard.update({
        where: { id: job.id },
        data: { status: 'REWORK', isLatestRevision: false }
      });

      return transaction.jobCard.create({
        data: {
          jobCardNumber: job.jobCardNumber,
          revision: newRevision,
          parentJobCardId: job.id,
          isLatestRevision: true,
          date: new Date(),
          quantity: job.quantity,
          drawingNumber: job.drawingNumber,
          materialGrade: job.materialGrade,
          rawMaterialSize: job.rawMaterialSize,
          requiredDimension: job.requiredDimension,
          thickness: job.thickness,
          unitOfMeasure: job.unitOfMeasure,
          programNumber: job.programNumber,
          instructions: job.instructions,
          status: 'ASSIGNED',
          customerId: job.customerId,
          itemId: job.itemId,
          assignedOperatorId: job.assignedOperatorId,
          machineId: job.machineId,
          createdById: job.createdById,
          cuttingThickness: job.cuttingThickness,
          imageData: job.imageData,
          imageName: job.imageName,
          imageMimeType: job.imageMimeType,
          reworkRemark: data.reworkRemark,
          approvedById: null,
          approvedAt: null,
          dcNumber: job.dcNumber,
          dcDate: job.dcDate,
          purchaseOrderNumber: job.purchaseOrderNumber,
          purchaseOrderDate: job.purchaseOrderDate,
          pathLength: job.pathLength
        },
        include
      });
    });
    return res.json(responseForUser(newJob, req.user));
  }

  const nextTimingData = {
    settingTimeOnHours: data.settingTimeOnHours ?? job.settingTimeOnHours,
    settingTimeOffHours: data.settingTimeOffHours ?? job.settingTimeOffHours,
    loadingTimeOnHours: data.loadingTimeOnHours ?? job.loadingTimeOnHours,
    loadingTimeOffHours: data.loadingTimeOffHours ?? job.loadingTimeOffHours,
    sparkingTimeOnDays: data.sparkingTimeOnDays ?? job.sparkingTimeOnDays,
    sparkingTimeOffDays: data.sparkingTimeOffDays ?? job.sparkingTimeOffDays,
    sparkingTimeOnHours: data.sparkingTimeOnHours ?? job.sparkingTimeOnHours,
    sparkingTimeOffHours: data.sparkingTimeOffHours ?? job.sparkingTimeOffHours
  };
  const settingTimeMeanHours = calculateMeanHours(nextTimingData.settingTimeOnHours, nextTimingData.settingTimeOffHours) ?? data.settingTimeMeanHours;
  const loadingTimeMeanHours = calculateMeanHours(nextTimingData.loadingTimeOnHours, nextTimingData.loadingTimeOffHours) ?? data.loadingTimeMeanHours;
  const sparkingTimeMeanHours = calculateSparkingMeanHours(
    nextTimingData.sparkingTimeOnDays,
    nextTimingData.sparkingTimeOnHours,
    nextTimingData.sparkingTimeOffDays,
    nextTimingData.sparkingTimeOffHours
  ) ?? data.sparkingTimeMeanHours;

  const updated = await prisma.jobCard.update({
    where: { id: job.id },
    data: {
      status: workflowStatusFor(nextTimingData),
      settingTimeOnHours: nextTimingData.settingTimeOnHours,
      settingTimeOffHours: nextTimingData.settingTimeOffHours,
      settingTimeMeanHours: settingTimeMeanHours ?? job.settingTimeMeanHours,
      settingTimeHours: settingTimeMeanHours ?? job.settingTimeHours,
      loadingTimeOnHours: nextTimingData.loadingTimeOnHours,
      loadingTimeOffHours: nextTimingData.loadingTimeOffHours,
      loadingTimeMeanHours: loadingTimeMeanHours ?? job.loadingTimeMeanHours,
      loadingTimeHours: loadingTimeMeanHours ?? job.loadingTimeHours,
      sparkingTimeOnDays: nextTimingData.sparkingTimeOnDays,
      sparkingTimeOffDays: nextTimingData.sparkingTimeOffDays,
      sparkingTimeOnHours: nextTimingData.sparkingTimeOnHours,
      sparkingTimeOffHours: nextTimingData.sparkingTimeOffHours,
      sparkingTimeMeanHours: sparkingTimeMeanHours ?? job.sparkingTimeMeanHours,
      sparkingTimeHours: sparkingTimeMeanHours ?? job.sparkingTimeHours,
      achievedDimension: data.achievedDimension ?? job.achievedDimension,
      remarks: data.remarks || job.remarks,
      ...(workflowStatusFor(nextTimingData) === 'PENDING_APPROVAL'
        ? { completedById: req.user.id, completedAt: new Date() }
        : {})
    },
    include
  });
  res.json(responseForUser(updated, req.user));
});

export default router;

