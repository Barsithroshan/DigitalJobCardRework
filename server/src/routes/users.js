import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/db.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireRoles('SUPER_ADMIN'));

router.get('/', async (req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true }
  });
  res.json(users);
});

router.post('/', async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR'])
  });
  const data = schema.parse(req.body);
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
  data: {
    name: data.name,
    email: data.email,
    role: data.role,
    passwordHash
  }
});
  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status });
});

router.patch('/:id/status', async (req, res) => {
  const schema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) });
  const { status } = schema.parse(req.body);
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { status } });
  res.json({ id: user.id, status: user.status });
});

router.patch('/:id', async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional()
  });
  const data = schema.parse(req.body);
  const updateData = { ...data };
  if (data.password) {
    updateData.passwordHash = await bcrypt.hash(data.password, 10);
  }
  delete updateData.password;
  const user = await prisma.user.update({ where: { id: req.params.id }, data: updateData });
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status });
});

router.delete('/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own user account.' });
  }
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  const jobCount = await prisma.jobCard.count({
    where: { OR: [{ createdById: user.id }, { assignedOperatorId: user.id }] }
  });
  if (jobCount) {
    await prisma.user.update({ where: { id: user.id }, data: { status: 'INACTIVE' } });
  } else {
    await prisma.user.delete({ where: { id: user.id } });
  }
  res.json({ id: user.id, deleted: true });
});

export default router;
