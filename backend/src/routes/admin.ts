import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAdmin);

router.get('/overview', async (_req, res) => {
  const [totalProducts, lowStockProducts, totalOrders, paidRevenue, recentOrders] =
    await Promise.all([
      prisma.product.count(),
      prisma.product.findMany({
        where: { stockQty: { lte: 5 }, isActive: true },
        orderBy: { stockQty: 'asc' },
        take: 10,
        select: { id: true, title: true, slug: true, stockQty: true, priceCents: true },
      }),
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: { in: ['PAID', 'SHIPPED', 'DELIVERED'] } },
        _sum: { totalCents: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          user: { select: { name: true, email: true } },
          items: true,
        },
      }),
    ]);

  res.json({
    metrics: {
      totalProducts,
      totalOrders,
      revenueCents: paidRevenue._sum.totalCents ?? 0,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts,
    recentOrders,
  });
});

router.get('/products', async (_req, res) => {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });
  res.json({ products });
});

router.get('/orders', async (_req, res) => {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: true,
    },
  });
  res.json({ orders });
});

const statusUpdateSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  trackingNumber: z.string().trim().max(100).optional().nullable(),
});

router.patch('/orders/:id/status', async (req, res) => {
  const id = String(req.params.id);
  const input = statusUpdateSchema.parse(req.body);

  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, 'Order not found.');
  }

  const order = await prisma.order.update({
    where: { id },
    data: {
      status: input.status,
      trackingNumber:
        input.trackingNumber !== undefined ? input.trackingNumber : existing.trackingNumber,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      items: true,
    },
  });

  res.json({ order });
});

export default router;
