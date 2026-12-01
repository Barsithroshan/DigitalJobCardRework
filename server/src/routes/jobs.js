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
  approvedBy: { select: { id: true, name: true, email: true } },
  parentJobCard: {
    select: {
      id: true,
      jobCardNumber: true,
      quantity: true,
      defectiveQuantity: true
    }
  },
  quantityEntries: {
    orderBy: {
      quantityNumber: 'asc'
    },
    include: {
      completedBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  }
};

function responseForUser(job, user) {
  if (!job) return job;
  const enrichedJob = {
    ...job,
    defectiveQuantity: job.defectiveQuantity ?? 0
  };

  if (user.role === 'OPERATOR') {
    const { rate: _rate, ...safeJob } = enrichedJob;
    return safeJob;
  }
  return enrichedJob;
}

router.get('/', async (req, res) => {
  const where = req.user.role === 'OPERATOR'
    ? { assignedOperatorId: req.user.id }
    : {};

  const jobs = await prisma.jobCard.findMany({
    where,
    include,
    orderBy: { createdAt: 'desc' }
  });

  res.json(jobs.map(job => responseForUser(job, req.user)));
});

function nextAvailableJobCardNumber(prefix, jobs) {
  const used = new Set(
    jobs
      .map(job => Number(job.jobCardNumber?.split('_').pop()))
      .filter(number => Number.isInteger(number) && number > 0)
  );

  let nextNumber = 1;

  while (used.has(nextNumber)) {
    nextNumber += 1;
  }

  return `${prefix}_${String(nextNumber).padStart(4, '0')}`;
}

async function generateJobCardNumber(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId }
  });

  if (!machine) {
    const error = new Error('Machine not found');
    error.status = 400;
    throw error;
  }

  const prefix = machine.number;

  const activeJobs = await prisma.jobCard.findMany({
    where: {
      machineId,
      status: { not: 'CANCELLED' },
      jobCardNumber: {
        startsWith: `${prefix}_`
      }
    },
    select: {
      jobCardNumber: true
    }
  });

  return nextAvailableJobCardNumber(prefix, activeJobs);
}

router.get('/next-number/:machineId', async (req, res) => {
  const jobCardNumber = await generateJobCardNumber(req.params.machineId);

  res.json({ jobCardNumber });
});

router.get('/rework-eligible/:machineId', async (req, res) => {
  const { machineId } = req.params;

  const eligibleJobs = await prisma.jobCard.findMany({
    where: {
      machineId,
      status: 'COMPLETED',
      defectiveQuantity: { gt: 0 },
      isReworkResolved: false,
      childRevisions: {
        none: {
          status: { not: 'CANCELLED' }
        }
      }
    },
    include: {
      customer: true,
      item: true,
      machine: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  res.json(eligibleJobs.map(job => responseForUser(job, req.user)));
});

router.get('/rework-eligible', async (req, res) => {
  const machineId = req.query.machineId;
  const where = {
    status: 'COMPLETED',
    defectiveQuantity: { gt: 0 },
    isReworkResolved: false,
    childRevisions: {
      none: {
        status: { not: 'CANCELLED' }
      }
    }
  };
  if (machineId) {
    where.machineId = machineId;
  }

  const eligibleJobs = await prisma.jobCard.findMany({
    where,
    include: {
      customer: true,
      item: true,
      machine: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  res.json(eligibleJobs.map(job => responseForUser(job, req.user)));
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

const decimalHours = z.preprocess(
  value => value === '' || value === null
    ? undefined
    : value,
  z.coerce.number().min(0).optional()
);

const counterDays = z.preprocess(
  value => value === '' || value === null
    ? undefined
    : value,
  z.coerce.number().int().min(0).optional()
);

const optionalDate = z.preprocess(
  value =>
    value === undefined || value === '' || value === null
      ? undefined
      : new Date(value),
  z.date().optional()
);

const optionalDecimal = z.preprocess(
  value =>
    value === undefined || value === '' || value === null
      ? undefined
      : value,
  z.coerce.number().optional()
);

function calculateMeanHours(onValue, offValue) {
  const on = Number(onValue);
  const off = Number(offValue);

  if (!Number.isFinite(on) || !Number.isFinite(off)) {
    return undefined;
  }

  return Math.max(
    0,
    Number((off - on).toFixed(2))
  );
}

function calculateSparkingMeanHours(
  onDaysValue,
  onHoursValue,
  offDaysValue,
  offHoursValue
) {
  // ON and OFF hours must both be filled
  // before calculating Sparking Mean automatically.
  if (
    onHoursValue === '' ||
    onHoursValue === null ||
    onHoursValue === undefined ||
    offHoursValue === '' ||
    offHoursValue === null ||
    offHoursValue === undefined
  ) {
    return undefined;
  }

  const onHours = Number(onHoursValue);
  const offHours = Number(offHoursValue);

  if (
    !Number.isFinite(onHours) ||
    !Number.isFinite(offHours)
  ) {
    return undefined;
  }

  // Only include days when BOTH ON days and OFF days
  // have actually been entered.
  const hasOnDays =
    onDaysValue !== '' &&
    onDaysValue !== null &&
    onDaysValue !== undefined;

  const hasOffDays =
    offDaysValue !== '' &&
    offDaysValue !== null &&
    offDaysValue !== undefined;

  if (hasOnDays && hasOffDays) {
    const onDays = Number(onDaysValue);
    const offDays = Number(offDaysValue);

    if (
      Number.isFinite(onDays) &&
      Number.isFinite(offDays)
    ) {
      return Math.max(
        0,
        Number(
          (
            ((offDays - onDays) * 24) +
            (offHours - onHours)
          ).toFixed(2)
        )
      );
    }
  }

  return Math.max(
    0,
    Number((offHours - onHours).toFixed(2))
  );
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
  ].some(
    key =>
      data[key] !== null &&
      data[key] !== undefined
  );
}

/*
 * Setting Time + Loading Time are mandatory for completion.
 *
 * Sparking Time is OPTIONAL.
 *
 * Therefore, a job moves to PENDING_APPROVAL when:
 * - Setting Time On is entered
 * - Setting Time Off is entered
 * - Loading Time On is entered
 * - Loading Time Off is entered
 *
 * Sparking fields are NOT required.
 */
function hasAllTimingDetails(data) {
  return [
    'settingTimeOnHours',
    'settingTimeOffHours',
    'loadingTimeOnHours',
    'loadingTimeOffHours'
  ].every(
    key =>
      data[key] !== null &&
      data[key] !== undefined &&
      data[key] !== ''
  );
}

function workflowStatusFor(data) {
  if (hasAllTimingDetails(data)) {
    return 'PENDING_APPROVAL';
  }

  if (hasAnyTiming(data)) {
    return 'IN_PROGRESS';
  }

  return 'ASSIGNED';
}



const optionalString = z.preprocess(
  value =>
    value === '' || value === null
      ? undefined
      : value,
  z.string().optional()
);

const optionalNullableString = z.preprocess(
  value =>
    value === ''
      ? null
      : value,
  z.string().nullable().optional()
);

function buildNewJobData(
  data,
  jobCardNumber,
  assignedOperatorId,
  createdById
) {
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

    startedAt: null,
    endedAt: null,

    achievedDimension: null
  };
}

router.get(
  '/dashboard',
  requireRoles('SUPER_ADMIN', 'ADMIN'),
  async (req, res) => {
    const latestWhere = {};

    const grouped = await prisma.jobCard.groupBy({
      by: ['status'],
      where: latestWhere,
      _count: {
        status: true
      }
    });

    const total = await prisma.jobCard.count({
      where: latestWhere
    });

    const running = await prisma.jobCard.findMany({
      where: {
        ...latestWhere,
        status: 'IN_PROGRESS'
      },
      include,
      take: 8,
      orderBy: {
        updatedAt: 'desc'
      }
    });

    const jobs = await prisma.jobCard.findMany({
      where: latestWhere,
      include: {
        machine: true,
        item: true,
        assignedOperator: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    const countBy = (items, getKey) =>
      Object.values(
        items.reduce((acc, item) => {
          const key = getKey(item);

          if (!key) {
            return acc;
          }

          acc[key] = acc[key] || {
            label: key,
            count: 0
          };

          acc[key].count += 1;

          return acc;
        }, {})
      );

    const timeSummary = jobs.reduce(
      (acc, job) => {
        acc.settingTimeHours +=
          job.settingTimeMeanHours ??
          job.settingTimeHours ??
          0;

        acc.loadingTimeHours +=
          job.loadingTimeMeanHours ??
          job.loadingTimeHours ??
          0;

        acc.sparkingTimeHours +=
          job.sparkingTimeMeanHours ??
          job.sparkingTimeHours ??
          0;

        return acc;
      },
      {
        settingTimeHours: 0,
        loadingTimeHours: 0,
        sparkingTimeHours: 0
      }
    );

    const totalLoggedHours =
      timeSummary.settingTimeHours +
      timeSummary.loadingTimeHours +
      timeSummary.sparkingTimeHours;

    res.json({
      total,

      byStatus: grouped.map(g => ({
        status: g.status,
        count: g._count.status
      })),

      byMachine: countBy(
        jobs,
        job => job.machine?.number || 'Unassigned'
      ),

      byOperator: countBy(
        jobs,
        job => job.assignedOperator?.name || 'Unassigned'
      ),

      timeSummary: {
        ...timeSummary,
        machiningTimeHours:
          timeSummary.sparkingTimeHours,

        efficiencyPercent:
          totalLoggedHours
            ? Math.round(
                (
                  timeSummary.sparkingTimeHours /
                  totalLoggedHours
                ) * 100
              )
            : 0
      },

      running
    });
  }
);

router.get('/:id', async (req, res) => {
  const job = await prisma.jobCard.findUnique({
    where: {
      id: req.params.id
    },
    include
  });

  if (!job) {
    return res.status(404).json({
      message: 'Job not found'
    });
  }

  if (
    req.user.role === 'OPERATOR' &&
    job.assignedOperatorId !== req.user.id
  ) {
    return res.status(403).json({
      message: 'Access denied'
    });
  }

res.json(
  responseForUser(
    job,
    req.user
  )
);
});

router.post(
  '/',
  requireRoles(
    'SUPER_ADMIN',
    'ADMIN',
    'OPERATOR'
  ),
  async (req, res) => {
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

      assignedOperatorId:
        z.string().optional().nullable(),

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

      pathLength: optionalDecimal,
      parentJobCardId: optionalNullableString,
      reworkRemark: optionalString
    });

    const data = schema.parse(req.body);

    let parentJob = null;
    let finalQuantity = data.quantity;

    if (data.parentJobCardId) {
      parentJob = await prisma.jobCard.findUnique({
        where: { id: data.parentJobCardId },
        include: {
          childRevisions: {
            where: { status: { not: 'CANCELLED' } }
          }
        }
      });

      if (!parentJob) {
        return res.status(404).json({ message: 'Original Job Card not found' });
      }

      if (parentJob.machineId !== data.machineId) {
        return res.status(400).json({ message: 'Original Job Card does not belong to the selected machine' });
      }

      if (parentJob.status !== 'COMPLETED') {
        return res.status(400).json({ message: 'Only fully completed Job Cards are eligible for rework' });
      }

      if (!parentJob.defectiveQuantity || parentJob.defectiveQuantity <= 0) {
        return res.status(400).json({ message: 'Original Job Card has no recorded defective quantity' });
      }

      if (parentJob.isReworkResolved) {
        return res.status(400).json({ message: 'Defects for this Job Card have already been resolved' });
      }

      if (parentJob.childRevisions && parentJob.childRevisions.length > 0) {
        return res.status(400).json({ message: 'An active rework Job Card already exists for this original Job Card' });
      }

      finalQuantity = parentJob.defectiveQuantity;
    }

    const jobCardNumber = await generateJobCardNumber(data.machineId);

    await linkedCustomerIdForItem(data.itemId);

    const customerId = data.customerId || null;
    const assignedOperatorId =
      req.user.role === 'OPERATOR' ? req.user.id : data.assignedOperatorId || null;

    const jobData = buildNewJobData(
      {
        ...data,
        quantity: finalQuantity,
        customerId,
        revision: 'A',
        parentJobCardId: parentJob ? parentJob.id : null,
        isLatestRevision: true
      },
      jobCardNumber,
      assignedOperatorId,
      req.user.id
    );

    const job = await prisma.jobCard.create({
      data: jobData,
      include
    });

    res.status(201).json(
      responseForUser(
        job,
        req.user
      )
    );
  }
);

router.patch(
  '/:id',
  requireRoles(
    'SUPER_ADMIN',
    'ADMIN',
    'OPERATOR'
  ),
  async (req, res) => {
    const schema = z.object({
      customerId: optionalNullableString,

      drawingNumber: optionalString,

      itemId: z.string()
        .min(1)
        .optional(),

      materialGrade: optionalString,
      rawMaterialSize: optionalString,
      requiredDimension: optionalString,

      thickness: optionalString,
      cuttingThickness: optionalString,

      quantity: z.coerce.number()
        .int()
        .positive()
        .optional(),

      programNumber: optionalString,

      instructions: optionalString,
      remarks: optionalString,

      imageData: optionalNullableString,
      imageName: optionalNullableString,
      imageMimeType: optionalNullableString,

      status: z.enum([
        'ASSIGNED',
        'IN_PROGRESS',
        'PENDING_APPROVAL',
        'WAITING_FOR_REVIEW',
        'COMPLETED',
        'CANCELLED'
      ]).optional(),

      assignedOperatorId:
        optionalNullableString,

      dcNumber:
        optionalNullableString,

      dcDate: z.preprocess(
        val =>
          val === undefined
            ? undefined
            : (
                val === '' ||
                val === null
                  ? null
                  : new Date(val)
              ),
        z.date().nullable().optional()
      ),

      purchaseOrderNumber:
        optionalNullableString,

      purchaseOrderDate: z.preprocess(
        val =>
          val === undefined
            ? undefined
            : (
                val === '' ||
                val === null
                  ? null
                  : new Date(val)
              ),
        z.date().nullable().optional()
      ),

      pathLength: z.preprocess(
        val =>
          val === undefined
            ? undefined
            : (
                val === '' ||
                val === null
                  ? null
                  : Number(val)
              ),
        z.number().nullable().optional()
      ),

      
    });

    const data = schema.parse(
      req.body
    );

    const existing =
      await prisma.jobCard.findUnique({
        where: {
          id: req.params.id
        }
      });

    if (!existing) {
      return res.status(404).json({
        message: 'Job not found'
      });
    }

    if (
      req.user.role === 'OPERATOR' &&
      existing.assignedOperatorId !== req.user.id
    ) {
      return res.status(403).json({
        message: 'Access denied'
      });
    }

    if (existing.status === 'CANCELLED') {
      return res.status(400).json({
        message:
          'Cancelled job cards cannot be edited'
      });
    }

   
    

    if (existing.status === 'COMPLETED') {
  return res.status(400).json({
    message:
      'Completed job cards are read-only'
  });

    }

    if (
      req.user.role === 'OPERATOR' &&
      !['ASSIGNED', 'IN_PROGRESS'].includes(
        existing.status
      )
    ) {
      return res.status(400).json({
        message:
  'Only assigned or in-progress job cards can be edited'
      });
    }

   if (req.user.role === 'OPERATOR') {
  delete data.status;
  delete data.assignedOperatorId;
} else {
      // Operator remarks and measurements
      // are immutable from the approval side.
      delete data.remarks;
    }

    const updateData = {
      ...data
    };

    if (data.itemId) {
      await linkedCustomerIdForItem(
        data.itemId
      );
    }

    const hasChanges =
      Object.entries(updateData)
        .some(
          ([key, value]) =>
            value !== undefined &&
            String(existing[key] ?? '') !==
              String(value ?? '')
        );
//25 Sep changes
    const job =
  await prisma.jobCard.update({
    where: {
      id: req.params.id
    },

    data: {
      ...(hasChanges
        ? {
            ...updateData,
            remarks:
              updateData.remarks ??
              existing.remarks
          }
        : updateData),

      date: new Date()
    },

    include
  });

    res.json(
      responseForUser(
        job,
        req.user
      )
    );
  }
);

async function startJobCard(jobId, user) {
  return prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw`
      SELECT id, status, assigned_operator_id, started_at
      FROM job_cards
      WHERE id = ${jobId}
      FOR UPDATE
    `;
    const lockedJob = lockedRows[0];

    if (!lockedJob) {
      const error = new Error('Job not found');
      error.status = 404;
      throw error;
    }

    if (user.role === 'OPERATOR' && lockedJob.assigned_operator_id !== user.id) {
      const error = new Error('Access denied');
      error.status = 403;
      throw error;
    }

    if (user.role !== 'OPERATOR') {
      const error = new Error('Only the assigned operator can start this job card');
      error.status = 403;
      throw error;
    }

    if (lockedJob.status === 'CANCELLED') {
      const error = new Error('Cancelled job cards cannot be started');
      error.status = 400;
      throw error;
    }

    if (!['ASSIGNED', 'IN_PROGRESS'].includes(lockedJob.status)) {
      const error = new Error('Only an assigned or in-progress job card can be started');
      error.status = 400;
      throw error;
    }

    // Preserve the original start timestamp if already recorded.
    if (lockedJob.started_at) {
      if (lockedJob.status === 'ASSIGNED') {
        return tx.jobCard.update({
          where: { id: lockedJob.id },
          data: { status: 'IN_PROGRESS' },
          include
        });
      }

      return tx.jobCard.findUnique({
        where: { id: lockedJob.id },
        include
      });
    }

    return tx.jobCard.update({
      where: { id: lockedJob.id },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date()
      },
      include
    });
  });
}

router.post(
  '/:id/start',
  requireRoles('OPERATOR', 'ADMIN', 'SUPER_ADMIN'),
  async (req, res) => {
    const updated = await startJobCard(req.params.id, req.user);
    res.json(responseForUser(updated, req.user));
  }
);

router.post(
  '/:id/cancel',
  requireRoles(
    'SUPER_ADMIN',
    'ADMIN'
  ),
  async (req, res) => {
    const job =
      await prisma.jobCard.findUnique({
        where: {
          id: req.params.id
        }
      });

    if (!job) {
      return res.status(404).json({
        message: 'Job not found'
      });
    }

    if (job.status === 'CANCELLED') {
      const cancelled =
        await prisma.jobCard.findUnique({
          where: {
            id: job.id
          },
          include
        });

      return res.json(
        responseForUser(
          cancelled,
          req.user
        )
      );
    }

    const updated =
      await prisma.jobCard.update({
        where: {
          id: job.id
        },

        data: {
          status: 'CANCELLED'
        },

        include
      });

    res.json(
      responseForUser(
        updated,
        req.user
      )
    );
  }
);

router.post(
  '/:id/action',
  requireRoles(
    'OPERATOR',
    'ADMIN',
    'SUPER_ADMIN'
  ),
  async (req, res) => {
    const schema = z.object({
     action: z.enum([
  'START',
  'SAVE',
  'WAIT_FOR_REVIEW',
  'APPROVE'
]).default('SAVE'),

      quantityNumber: z.preprocess(
      value =>
        value === '' ||
        value === null ||
        value === undefined
          ? undefined
          : value,
      z.coerce.number().int().positive().optional()
    ),

    applyToAll: z.preprocess(
      value => value === true || value === 'true',
      z.boolean().default(false)
    ),

      defectiveQuantity: z.preprocess(
        value =>
          value === '' ||
          value === null ||
          value === undefined
            ? undefined
            : value,
        z.coerce.number().int().min(0).optional()
      ),

      rate: z.preprocess(
        value =>
          value === '' ||
          value === null ||
          value === undefined
            ? undefined
            : value,
        z.coerce.number()
          .positive()
          .optional()
      ),

      
      /*
       * Setting Time - optional at schema level,
       * but required for completion by workflowStatusFor().
       */
      settingTimeOnHours:
        decimalHours,

      settingTimeOffHours:
        decimalHours,

      settingTimeMeanHours:
        decimalHours,

      /*
       * Loading Time - optional at schema level,
       * but required for completion by workflowStatusFor().
       */
      loadingTimeOnHours:
        decimalHours,

      loadingTimeOffHours:
        decimalHours,

      loadingTimeMeanHours:
        decimalHours,

      /*
       * Sparking Time is COMPLETELY OPTIONAL.
       *
       * Empty values are converted to undefined
       * by decimalHours/counterDays.
       */
      sparkingTimeOnHours:
        decimalHours,

      sparkingTimeOffHours:
        decimalHours,

      sparkingTimeMeanHours:
        decimalHours,

      sparkingTimeOnDays:
        counterDays,

      sparkingTimeOffDays:
        counterDays,

      afterImageData:
        optionalNullableString,

      afterImageName:
        optionalNullableString,

      afterImageMimeType:
        optionalNullableString,

      achievedDimension:
        optionalString,

      remarks:
        optionalString,

      isDefective:
        z.boolean().optional().default(false),

      defectRemark:
        optionalString
    });

    const data = schema.parse(
      req.body
    );

    const job =
      await prisma.jobCard.findUnique({
        where: {
          id: req.params.id
        }
      });

    if (!job) {
      return res.status(404).json({
        message: 'Job not found'
      });
    }

    if (
      req.user.role === 'OPERATOR' &&
      job.assignedOperatorId !== req.user.id
    ) {
      return res.status(403).json({
        message: 'Access denied'
      });
    }

    if (job.status === 'CANCELLED') {
      return res.status(400).json({
        message:
          'Cancelled job cards cannot be updated'
      });
    }

    if (data.action === 'START') {
      const startedJob = await startJobCard(job.id, req.user);
      return res.json(responseForUser(startedJob, req.user));
    }

  

    if (
      req.user.role === 'OPERATOR' &&
      data.action === 'SAVE' &&
      !['ASSIGNED', 'IN_PROGRESS'].includes(
        job.status
      )
    ) {
      return res.status(400).json({
        message:
          'Only an assigned or in-progress job card can be completed'
      });
    }

    if (
      req.user.role !== 'OPERATOR' &&
      data.action === 'SAVE'
    ) {
      return res.status(403).json({
        message:
          'Only the assigned operator can submit operator completion data'
      });
    }

    if (data.action === 'WAIT_FOR_REVIEW') {
      if (req.user.role === 'OPERATOR') {
        return res.status(403).json({
          message: 'Operators cannot review jobs'
        });
      }

      if (!['PENDING_APPROVAL', 'WAITING_FOR_REVIEW'].includes(job.status)) {
        return res.status(400).json({
          message: 'Only pending approval job cards can be placed in wait for review'
        });
      }

      const updated = await prisma.jobCard.update({
        where: { id: job.id },
        data: {
          status: 'WAITING_FOR_REVIEW'
        },
        include
      });

      return res.json(responseForUser(updated, req.user));
    }

    if (data.action === 'APPROVE') {
      if (req.user.role === 'OPERATOR') {
        return res.status(403).json({
          message:
            'Operators cannot approve jobs'
        });
      }

      if (!['PENDING_APPROVAL', 'WAITING_FOR_REVIEW'].includes(job.status)) {
        return res.status(400).json({
          message:
            'Only pending approval or waiting for review job cards can be approved'
        });
      }

      if (data.rate === undefined || data.rate === null || data.rate === '') {
        return res.status(400).json({
          message:
            'Rate is mandatory when completing a job card'
        });
      }

      const defectiveQty = Number(data.defectiveQuantity ?? 0);
      if (!Number.isInteger(defectiveQty) || defectiveQty < 0) {
        return res.status(400).json({
          message: 'Total Defected must be a non-negative whole number'
        });
      }

      if (defectiveQty > job.quantity) {
        return res.status(400).json({
          message: `Total Defected (${defectiveQty}) cannot exceed Total Quantity (${job.quantity})`
        });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const completedJob = await tx.jobCard.update({
          where: { id: job.id },
          data: {
            status: 'COMPLETED',
            rate: data.rate,
            defectiveQuantity: defectiveQty,
            approvedById: req.user.id,
            approvedAt: new Date()
          },
          include
        });

        if (job.parentJobCardId) {
          await tx.jobCard.update({
            where: { id: job.parentJobCardId },
            data: { isReworkResolved: true }
          });
        }

        return completedJob;
      });

      return res.json(
        responseForUser(
          updated,
          req.user
        )
      );
    }

    
/*
 * QUANTITY-WISE OPERATOR ENTRY
 *
 * Every quantity gets its own JobQuantityEntry.
 *
 * Example:
 *
 * Job quantity = 5
 *
 * Quantity 1 -> JobQuantityEntry
 * Quantity 2 -> JobQuantityEntry
 * Quantity 3 -> JobQuantityEntry
 * Quantity 4 -> JobQuantityEntry
 * Quantity 5 -> JobQuantityEntry
 *
 * The job is moved to PENDING_APPROVAL only
 * after every quantity is completed.
 */

const existingEntries =
  await prisma.jobQuantityEntry.findMany({
    where: {
      jobCardId: job.id
    },
    orderBy: {
      quantityNumber: 'asc'
    }
  });

const completedEntries =
  existingEntries.filter(
    entry => entry.completedAt !== null
  );

/*
 * Setting Time + Loading Time are required
 * for completing an Operator Entry.
 *
 * Sparking remains optional.
 */
const requiredTimingValues = [
  data.settingTimeOnHours,
  data.settingTimeOffHours,
  data.loadingTimeOnHours,
  data.loadingTimeOffHours
];

const hasAllRequiredTiming =
  requiredTimingValues.every(
    value =>
      value !== undefined &&
      value !== null &&
      value !== ''
  );

if (!hasAllRequiredTiming) {
  return res.status(400).json({
    message:
      'Setting Time On, Setting Time Off, ' +
      'Loading Time On and Loading Time Off ' +
      'are required for each quantity'
  });
}

/*
 * Calculate Setting Mean automatically
 * when ON + OFF are entered.
 */
const settingTimeMeanHours =
  calculateMeanHours(
    data.settingTimeOnHours,
    data.settingTimeOffHours
  ) ?? data.settingTimeMeanHours;

/*
 * Calculate Loading Mean automatically
 * when ON + OFF are entered.
 */
const loadingTimeMeanHours =
  calculateMeanHours(
    data.loadingTimeOnHours,
    data.loadingTimeOffHours
  ) ?? data.loadingTimeMeanHours;

/*
 * Sparking is optional.
 *
 * If ON + OFF are available,
 * calculate the mean.
 *
 * Otherwise use manually entered Mean.
 */
const sparkingTimeMeanHours =
  calculateSparkingMeanHours(
    data.sparkingTimeOnDays,
    data.sparkingTimeOnHours,
    data.sparkingTimeOffDays,
    data.sparkingTimeOffHours
  ) ?? data.sparkingTimeMeanHours;

if (data.applyToAll) {
  /*
   * BULK OPERATOR ENTRY
   * Apply values to all eligible (incomplete) quantities.
   * Safeguard already completed quantities - NEVER overwrite them.
   */
  const eligibleQuantities = Array.from(
    { length: job.quantity },
    (_, index) => index + 1
  ).filter(
    qNumber =>
      !completedEntries.some(
        entry => entry.quantityNumber === qNumber
      )
  );

  if (eligibleQuantities.length === 0) {
    return res.status(400).json({
      message: 'No incomplete quantities are available to update'
    });
  }

  const result = await prisma.$transaction(async transaction => {
    // 1. Acquire row-level lock on the parent Job Card in PostgreSQL
    const lockedRows = await transaction.$queryRaw`
      SELECT id, status, quantity, started_at, ended_at FROM job_cards WHERE id = ${job.id} FOR UPDATE
    `;
    const lockedJob = lockedRows[0];

    if (!lockedJob) {
      const error = new Error('Job not found');
      error.status = 404;
      throw error;
    }

    if (!['ASSIGNED', 'IN_PROGRESS'].includes(lockedJob.status)) {
      const error = new Error('Only an assigned or in-progress job card can be completed');
      error.status = 400;
      throw error;
    }

    // 2. Re-read and validate quantity-entry completion states inside the transaction
    const currentEntries = await transaction.jobQuantityEntry.findMany({
      where: { jobCardId: lockedJob.id }
    });

    const currentCompletedSet = new Set(
      currentEntries
        .filter(entry => entry.completedAt !== null)
        .map(entry => entry.quantityNumber)
    );

    const targets = Array.from(
      { length: lockedJob.quantity },
      (_, index) => index + 1
    ).filter(
      qNumber => !currentCompletedSet.has(qNumber)
    );

    if (targets.length === 0) {
      const error = new Error('No incomplete quantities are available to update');
      error.status = 400;
      throw error;
    }

    const now = new Date();
    const savedEntries = [];

    for (const qNumber of targets) {
      const entryPayload = {
        settingTimeOnHours: data.settingTimeOnHours,
        settingTimeOffHours: data.settingTimeOffHours,
        settingTimeMeanHours,
        loadingTimeOnHours: data.loadingTimeOnHours,
        loadingTimeOffHours: data.loadingTimeOffHours,
        loadingTimeMeanHours,
        sparkingTimeOnDays: data.sparkingTimeOnDays,
        sparkingTimeOffDays: data.sparkingTimeOffDays,
        sparkingTimeOnHours: data.sparkingTimeOnHours,
        sparkingTimeOffHours: data.sparkingTimeOffHours,
        sparkingTimeMeanHours,
        achievedDimension: data.achievedDimension,
        remarks: data.remarks,
        isDefective: Boolean(data.isDefective),
        defectRemark: data.defectRemark || null,
        afterImageData: data.afterImageData,
        afterImageName: data.afterImageName,
        afterImageMimeType: data.afterImageMimeType,
        completedById: req.user.id,
        completedAt: now
      };

      const entry = await transaction.jobQuantityEntry.upsert({
        where: {
          jobCardId_quantityNumber: {
            jobCardId: job.id,
            quantityNumber: qNumber
          }
        },
        create: {
          jobCardId: job.id,
          quantityNumber: qNumber,
          ...entryPayload
        },
        update: entryPayload,
        include: {
          completedBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      savedEntries.push(entry);
    }

    const completedCount = await transaction.jobQuantityEntry.count({
      where: {
        jobCardId: job.id,
        completedAt: { not: null }
      }
    });

    const allQuantitiesCompleted = completedCount >= job.quantity;

    const updated = await transaction.jobCard.update({
      where: { id: job.id },
      data: {
        status: allQuantitiesCompleted ? 'PENDING_APPROVAL' : 'IN_PROGRESS',
        settingTimeOnHours: data.settingTimeOnHours,
        settingTimeOffHours: data.settingTimeOffHours,
        settingTimeMeanHours,
        settingTimeHours: settingTimeMeanHours,
        loadingTimeOnHours: data.loadingTimeOnHours,
        loadingTimeOffHours: data.loadingTimeOffHours,
        loadingTimeMeanHours,
        loadingTimeHours: loadingTimeMeanHours,
        sparkingTimeOnDays: data.sparkingTimeOnDays,
        sparkingTimeOffDays: data.sparkingTimeOffDays,
        sparkingTimeOnHours: data.sparkingTimeOnHours,
        sparkingTimeOffHours: data.sparkingTimeOffHours,
        sparkingTimeMeanHours,
        sparkingTimeHours: sparkingTimeMeanHours,
        achievedDimension: data.achievedDimension ?? job.achievedDimension,
        remarks: data.remarks || job.remarks,
        ...(allQuantitiesCompleted
          ? {
              completedById: req.user.id,
              completedAt: now,
              // Record end timestamp only when started and never overwrite an existing one.
              ...(lockedJob.started_at && !lockedJob.ended_at
                ? { endedAt: now }
                : {})
            }
          : {})
      },
      include
    });

    return {
      updated,
      savedEntries,
      completedCount,
      allQuantitiesCompleted,
      affectedCount: targets.length
    };
  });

  const isAll = result.affectedCount === job.quantity;
  const successMsg = isAll
    ? `Successfully completed all ${result.affectedCount} eligible quantities.`
    : `Successfully completed ${result.affectedCount} remaining quantities. Previously completed quantities were preserved.`;

  return res.json({
    ...responseForUser(result.updated, req.user),
    quantityEntry:
      result.savedEntries.find(e => e.quantityNumber === data.quantityNumber) ||
      result.savedEntries[0],
    quantityProgress: {
      completed: result.completedCount,
      total: job.quantity,
      remaining: Math.max(0, job.quantity - result.completedCount),
      currentQuantity: data.quantityNumber || result.savedEntries[0]?.quantityNumber,
      allCompleted: result.allQuantitiesCompleted
    },
    appliedToAll: true,
    completedQuantitiesCount: result.affectedCount,
    message: successMsg
  });
}

/*
 * INDIVIDUAL QUANTITY OPERATOR ENTRY
 */
let quantityNumber =
  data.quantityNumber;

/*
 * If frontend doesn't send quantityNumber,
 * automatically select the first incomplete quantity.
 */
if (quantityNumber === undefined) {
  quantityNumber = Array.from(
    {
      length: job.quantity
    },
    (_, index) => index + 1
  ).find(number =>
    !completedEntries.some(
      entry =>
        entry.quantityNumber === number
    )
  );
}

/*
 * All quantities already completed.
 */
if (!quantityNumber) {
  return res.status(400).json({
    message:
      'All quantities have already been completed'
  });
}

/*
 * Prevent invalid quantity numbers.
 *
 * Example:
 * Job quantity = 5
 *
 * quantityNumber = 6 -> rejected
 */
if (quantityNumber > job.quantity) {
  return res.status(400).json({
    message:
      `Quantity ${quantityNumber} is invalid. ` +
      `This job has only ${job.quantity} ` +
      `${job.quantity === 1
        ? 'quantity'
        : 'quantities'}.`
  });
}

/*
 * Prevent completing the same quantity again.
 */
const alreadyCompleted =
  existingEntries.find(
    entry =>
      entry.quantityNumber === quantityNumber &&
      entry.completedAt !== null
  );

if (alreadyCompleted) {
  return res.status(400).json({
    message:
      `Quantity ${quantityNumber} is already completed`
  });
}


/*
 * Save the Operator Entry for this quantity.
 */
const result =
  await prisma.$transaction(
    async transaction => {
      // 1. Acquire row-level lock on the parent Job Card in PostgreSQL
      const lockedRows = await transaction.$queryRaw`
        SELECT id, status, quantity, started_at, ended_at FROM job_cards WHERE id = ${job.id} FOR UPDATE
      `;
      const lockedJob = lockedRows[0];

      if (!lockedJob) {
        const error = new Error('Job not found');
        error.status = 404;
        throw error;
      }

      if (!['ASSIGNED', 'IN_PROGRESS'].includes(lockedJob.status)) {
        const error = new Error('Only an assigned or in-progress job card can be completed');
        error.status = 400;
        throw error;
      }

      const existing = await transaction.jobQuantityEntry.findUnique({
        where: {
          jobCardId_quantityNumber: {
            jobCardId: lockedJob.id,
            quantityNumber
          }
        }
      });

      if (existing && existing.completedAt !== null) {
        const error = new Error(`Quantity ${quantityNumber} is already completed`);
        error.status = 400;
        throw error;
      }

      const now = new Date();

      const entry =
        await transaction.jobQuantityEntry.upsert({
          where: {
            jobCardId_quantityNumber: {
              jobCardId: job.id,
              quantityNumber
            }
          },

          create: {
            jobCardId: job.id,
            quantityNumber,

            settingTimeOnHours:
              data.settingTimeOnHours,

            settingTimeOffHours:
              data.settingTimeOffHours,

            settingTimeMeanHours:
              settingTimeMeanHours,

            loadingTimeOnHours:
              data.loadingTimeOnHours,

            loadingTimeOffHours:
              data.loadingTimeOffHours,

            loadingTimeMeanHours:
              loadingTimeMeanHours,

            sparkingTimeOnDays:
              data.sparkingTimeOnDays,

            sparkingTimeOffDays:
              data.sparkingTimeOffDays,

            sparkingTimeOnHours:
              data.sparkingTimeOnHours,

            sparkingTimeOffHours:
              data.sparkingTimeOffHours,

            sparkingTimeMeanHours:
              sparkingTimeMeanHours,

            achievedDimension:
              data.achievedDimension,

            remarks:
              data.remarks,

            isDefective:
              Boolean(data.isDefective),

            defectRemark:
              data.defectRemark || null,

            afterImageData:
              data.afterImageData,

            afterImageName:
              data.afterImageName,

            afterImageMimeType:
              data.afterImageMimeType,

            completedById:
              req.user.id,

            completedAt:
              now
          },

          update: {
            settingTimeOnHours:
              data.settingTimeOnHours,

            settingTimeOffHours:
              data.settingTimeOffHours,

            settingTimeMeanHours:
              settingTimeMeanHours,

            loadingTimeOnHours:
              data.loadingTimeOnHours,

            loadingTimeOffHours:
              data.loadingTimeOffHours,

            loadingTimeMeanHours:
              loadingTimeMeanHours,

            sparkingTimeOnDays:
              data.sparkingTimeOnDays,

            sparkingTimeOffDays:
              data.sparkingTimeOffDays,

            sparkingTimeOnHours:
              data.sparkingTimeOnHours,

            sparkingTimeOffHours:
              data.sparkingTimeOffHours,

            sparkingTimeMeanHours:
              sparkingTimeMeanHours,

            achievedDimension:
              data.achievedDimension,

            remarks:
              data.remarks,

            isDefective:
              Boolean(data.isDefective),

            defectRemark:
              data.defectRemark || null,

            afterImageData:
              data.afterImageData,

            afterImageName:
              data.afterImageName,

            afterImageMimeType:
              data.afterImageMimeType,

            completedById:
              req.user.id,

            completedAt:
              now
          },

          include: {
            completedBy: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });


      /*
       * Count completed quantities.
       */
      const completedCount =
        await transaction.jobQuantityEntry.count({
          where: {
            jobCardId: job.id,
            completedAt: {
              not: null
            }
          }
        });

      /*
       * Count defective quantities.
       */
      const defectiveCount =
        await transaction.jobQuantityEntry.count({
          where: {
            jobCardId: job.id,
            isDefective: true
          }
        });

      const allQuantitiesCompleted =
        completedCount >= job.quantity;


      /*
       * Update the main JobCard.
       */
      const updated =
        await transaction.jobCard.update({
          where: {
            id: job.id
          },

          data: {
            status:
              allQuantitiesCompleted
                ? 'PENDING_APPROVAL'
                : 'IN_PROGRESS',

            /*
             * Keep the main JobCard timing fields
             * synchronized with the latest entry.
             */

            settingTimeOnHours:
              data.settingTimeOnHours,

            settingTimeOffHours:
              data.settingTimeOffHours,

            settingTimeMeanHours:
              settingTimeMeanHours,

            settingTimeHours:
              settingTimeMeanHours,

            loadingTimeOnHours:
              data.loadingTimeOnHours,

            loadingTimeOffHours:
              data.loadingTimeOffHours,

            loadingTimeMeanHours:
              loadingTimeMeanHours,

            loadingTimeHours:
              loadingTimeMeanHours,

            sparkingTimeOnDays:
              data.sparkingTimeOnDays,

            sparkingTimeOffDays:
              data.sparkingTimeOffDays,

            sparkingTimeOnHours:
              data.sparkingTimeOnHours,

            sparkingTimeOffHours:
              data.sparkingTimeOffHours,

            sparkingTimeMeanHours:
              sparkingTimeMeanHours,

            sparkingTimeHours:
              sparkingTimeMeanHours,

            achievedDimension:
              data.achievedDimension ??
              job.achievedDimension,

            remarks:
              data.remarks ||
              job.remarks,

            /*
             * Only mark the completeBy/completedAt
             * fields after ALL quantities are completed.
             */
            ...(allQuantitiesCompleted
              ? {
                  completedById:
                    req.user.id,

                  completedAt:
                    now,

                  // Record end timestamp only when started and never overwrite an existing one.
                  ...(lockedJob.started_at && !lockedJob.ended_at
                    ? { endedAt: now }
                    : {})
                }
              : {})
          },

          include
        });


      return {
        updated,
        entry,
        completedCount,
        allQuantitiesCompleted
      };
    }
  );


return res.json({
  ...responseForUser(
    result.updated,
    req.user
  ),

  quantityEntry:
    result.entry,

  quantityProgress: {
    completed:
      result.completedCount,

    total:
      job.quantity,

    remaining:
      Math.max(
        0,
        job.quantity -
          result.completedCount
      ),

    currentQuantity:
      quantityNumber,

    allCompleted:
      result.allQuantitiesCompleted
  }
});
  }
);

export default router;