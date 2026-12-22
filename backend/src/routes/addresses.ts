import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAuth);

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(100),
  line1: z.string().trim().min(3).max(150),
  line2: z.string().trim().max(150).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(60).default('US'),
  phone: z.string().trim().max(30).optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

router.get('/', async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user!.userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  res.json({ addresses });
});

router.post('/', async (req, res) => {
  const input = addressSchema.parse(req.body);
  const userId = req.user!.userId;

  if (input.isDefault) {
    await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
  }

  const address = await prisma.address.create({
    data: { ...input, userId },
  });
  res.status(201).json({ address });
});

router.patch('/:id', async (req, res) => {
  const id = String(req.params.id);
  const userId = req.user!.userId;
  const input = addressSchema.partial().parse(req.body);

  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new HttpError(404, 'Address not found.');
  }

  if (input.isDefault) {
    await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
  }

  const address = await prisma.address.update({
    where: { id },
    data: input,
  });
  res.json({ address });
});

router.delete('/:id', async (req, res) => {
  const id = String(req.params.id);
  await prisma.address.deleteMany({ where: { id, userId: req.user!.userId } });
  res.json({ ok: true });
});

export default router;
