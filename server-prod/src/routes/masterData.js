import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/db.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

function includeInactive(req) {
  return req.query.includeInactive === 'true';
}

router.get('/customers', async (req, res) => {
  res.json(await prisma.customer.findMany({
    where: includeInactive(req) ? undefined : { isActive: true },
    orderBy: { name: 'asc' }
  }));
});

router.post('/customers', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    contactPerson: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    gstNumber: z.string().optional(),
    isActive: z.boolean().optional()
  });
  const customer = await prisma.customer.create({ data: schema.parse(req.body) });
  res.status(201).json(customer);
});

router.patch('/customers/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).optional(),
    contactPerson: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    gstNumber: z.string().optional().nullable(),
    isActive: z.boolean().optional()
  });
  const customer = await prisma.customer.update({ where: { id: req.params.id }, data: schema.parse(req.body) });
  res.json(customer);
});

router.delete('/customers/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const deleteLinked = req.query.deleteLinked === 'true';
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: { vendorItems: { select: { id: true } } }
  });
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  const itemIds = customer.vendorItems.map(item => item.id);
  let linkedItemsDeleted = 0;

  if (deleteLinked && itemIds.length) {
    for (const itemId of itemIds) {
      const jobCount = await prisma.jobCard.count({ where: { itemId } });
      if (jobCount) {
        await prisma.itemMaster.update({ where: { id: itemId }, data: { isActive: false, vendorCustomerId: null } });
      } else {
        await prisma.itemMaster.delete({ where: { id: itemId } });
      }
      linkedItemsDeleted += 1;
    }
  } else if (itemIds.length) {
    await prisma.itemMaster.updateMany({ where: { id: { in: itemIds } }, data: { vendorCustomerId: null } });
  }

  const customerJobCount = await prisma.jobCard.count({ where: { customerId: customer.id } });
  if (customerJobCount) {
    await prisma.customer.update({ where: { id: customer.id }, data: { isActive: false } });
  } else {
    await prisma.customer.delete({ where: { id: customer.id } });
  }

  res.json({ id: customer.id, deleted: true, linkedItemsDeleted });
});

router.get('/machines', async (req, res) => {
  res.json(await prisma.machine.findMany({
    where: includeInactive(req) ? undefined : { isActive: true },
    orderBy: { number: 'asc' }
  }));
});

async function nextMachineNumber() {
  const machines = await prisma.machine.findMany({ select: { number: true } });
  const max = machines.reduce((value, machine) => {
    const match = machine.number.match(/^M(\d+)$/i);
    return match ? Math.max(value, Number(match[1])) : value;
  }, 0);
  return `M${max + 1}`;
}

router.post('/machines', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const schema = z.object({ name: z.string().min(2), type: z.string().optional(), serialNumber: z.string().optional(), isActive: z.boolean().optional() });
  const data = schema.parse(req.body);
  const machine = await prisma.machine.create({ data: { ...data, number: await nextMachineNumber() } });
  res.status(201).json(machine);
});

router.patch('/machines/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).optional(),
    type: z.string().optional().nullable(),
    serialNumber: z.string().optional().nullable(),
    isActive: z.boolean().optional()
  });
  const machine = await prisma.machine.update({ where: { id: req.params.id }, data: schema.parse(req.body) });
  res.json(machine);
});

router.delete('/machines/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  const machine = await prisma.machine.findUnique({ where: { id: req.params.id } });
  if (!machine) return res.status(404).json({ message: 'Machine not found' });
  const jobCount = await prisma.jobCard.count({ where: { machineId: machine.id } });
  if (jobCount) {
    await prisma.machine.update({ where: { id: machine.id }, data: { isActive: false } });
  } else {
    await prisma.machine.delete({ where: { id: machine.id } });
  }
  res.json({ id: machine.id, deleted: true });
});

router.get('/items', async (req, res) => {
  res.json(await prisma.itemMaster.findMany({
    where: {
      isActive: true,
      OR: [
        { vendorCustomerId: null },
        { vendorCustomer: { isActive: true } }
      ]
    },
    include: { vendorCustomer: true },
    orderBy: { itemName: 'asc' }
  }));
});

async function nextItemCode() {
  const items = await prisma.itemMaster.findMany({ select: { itemCode: true } });
  const max = items.reduce((value, item) => {
    const match = item.itemCode.match(/^ITM-(\d+)$/i);
    return match ? Math.max(value, Number(match[1])) : value;
  }, 0);
  return `ITM-${String(max + 1).padStart(4, '0')}`;
}

router.post('/items', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const schema = z.object({
    itemCode: z.string().optional(),
    itemName: z.string().min(2),
    vendorCustomerId: z.string().optional().nullable()
  });
  const data = schema.parse(req.body);
  const item = await prisma.itemMaster.create({
    data: {
      ...data,
      itemCode: data.itemCode || await nextItemCode()
    },
    include: { vendorCustomer: true }
  });
  res.status(201).json(item);
});

router.patch('/items/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const schema = z.object({
    itemCode: z.string().min(1).optional(),
    itemName: z.string().min(2).optional(),
    vendorCustomerId: z.string().nullable().optional(),
    isActive: z.boolean().optional()
  });
  const item = await prisma.itemMaster.update({
    where: { id: req.params.id },
    data: schema.parse(req.body),
    include: { vendorCustomer: true }
  });
  res.json(item);
});

router.delete('/items/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), async (req, res) => {
  const deleteLinked = req.query.deleteLinked === 'true';
  const item = await prisma.itemMaster.findUnique({
    where: { id: req.params.id },
    select: { id: true, vendorCustomerId: true }
  });
  if (!item) return res.status(404).json({ message: 'Item not found' });

  const jobCount = await prisma.jobCard.count({ where: { itemId: item.id } });
  if (jobCount) {
    await prisma.itemMaster.update({ where: { id: item.id }, data: { isActive: false, vendorCustomerId: null } });
  } else {
    await prisma.itemMaster.delete({ where: { id: item.id } });
  }

  if (deleteLinked && item.vendorCustomerId) {
    const customerJobCount = await prisma.jobCard.count({ where: { customerId: item.vendorCustomerId } });
    const otherLinkedItemCount = await prisma.itemMaster.count({ where: { vendorCustomerId: item.vendorCustomerId } });
    if (customerJobCount || otherLinkedItemCount) {
      await prisma.customer.update({ where: { id: item.vendorCustomerId }, data: { isActive: false } });
    } else {
      await prisma.customer.delete({ where: { id: item.vendorCustomerId } });
    }
  }

  res.json({ id: item.id, deleted: true, linkedCustomerDeleted: Boolean(deleteLinked && item.vendorCustomerId) });
});

router.get('/operators', async (req, res) => {
  const operators = await prisma.user.findMany({ where: { role: 'OPERATOR', status: 'ACTIVE' }, select: { id: true, name: true, email: true } });
  res.json(operators);
});

export default router;
