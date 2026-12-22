import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  });

  res.json({ orders });
});

router.get('/:idOrNumber', async (req, res) => {
  const idOrNumber = String(req.params.idOrNumber);
  const order = await prisma.order.findFirst({
    where: {
      userId: req.user!.userId,
      OR: [{ id: idOrNumber }, { orderNumber: idOrNumber }],
    },
    include: { items: true },
  });

  if (!order) {
    throw new HttpError(404, 'Order not found.');
  }

  res.json({ order });
});

export default router;
