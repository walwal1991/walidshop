import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { env } from '../config/env';
import { computeShippingCents } from '../lib/utils';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAuth);

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(99).default(1),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(99),
});

const mergeSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive().max(99),
      })
    )
    .max(50),
});

async function buildCartResponse(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          category: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });

  let subtotalCents = 0;
  let itemCount = 0;

  const formatted = items.map((item) => {
    const lineTotalCents = item.product.priceCents * item.quantity;
    subtotalCents += lineTotalCents;
    itemCount += item.quantity;
    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      lineTotalCents,
      product: item.product,
    };
  });

  const shippingCents = computeShippingCents(
    subtotalCents,
    env.FREE_SHIPPING_THRESHOLD_CENTS,
    env.FLAT_SHIPPING_CENTS
  );

  return {
    items: formatted,
    summary: {
      itemCount,
      subtotalCents,
      shippingCents,
      freeShippingThresholdCents: env.FREE_SHIPPING_THRESHOLD_CENTS,
      totalCents: subtotalCents + shippingCents,
      currency: env.CURRENCY,
    },
  };
}

router.get('/', async (req, res) => {
  res.json(await buildCartResponse(req.user!.userId));
});

router.post('/items', async (req, res) => {
  const input = addItemSchema.parse(req.body);
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product || !product.isActive) {
    throw new HttpError(404, 'Product not found.');
  }
  if (product.stockQty <= 0) {
    throw new HttpError(400, 'This product is currently out of stock.');
  }

  const existing = await prisma.cartItem.findUnique({
    where: {
      userId_productId: { userId: req.user!.userId, productId: input.productId },
    },
  });

  const nextQty = Math.min(product.stockQty, (existing?.quantity ?? 0) + input.quantity);

  await prisma.cartItem.upsert({
    where: {
      userId_productId: { userId: req.user!.userId, productId: input.productId },
    },
    update: { quantity: nextQty },
    create: {
      userId: req.user!.userId,
      productId: input.productId,
      quantity: nextQty,
    },
  });

  res.status(201).json(await buildCartResponse(req.user!.userId));
});

router.patch('/items/:id', async (req, res) => {
  const id = String(req.params.id);
  const { quantity } = updateItemSchema.parse(req.body);

  const item = await prisma.cartItem.findFirst({
    where: { id, userId: req.user!.userId },
    include: { product: true },
  });
  if (!item) {
    throw new HttpError(404, 'Cart item not found.');
  }

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id } });
  } else {
    const cappedQty = Math.min(item.product.stockQty, quantity);
    await prisma.cartItem.update({
      where: { id },
      data: { quantity: cappedQty },
    });
  }

  res.json(await buildCartResponse(req.user!.userId));
});

router.delete('/items/:id', async (req, res) => {
  const id = String(req.params.id);
  await prisma.cartItem.deleteMany({
    where: { id, userId: req.user!.userId },
  });
  res.json(await buildCartResponse(req.user!.userId));
});

router.post('/merge', async (req, res) => {
  const { items } = mergeSchema.parse(req.body);

  for (const guestItem of items) {
    const product = await prisma.product.findUnique({ where: { id: guestItem.productId } });
    if (!product || !product.isActive || product.stockQty <= 0) continue;

    const existing = await prisma.cartItem.findUnique({
      where: {
        userId_productId: { userId: req.user!.userId, productId: guestItem.productId },
      },
    });
    const nextQty = Math.min(product.stockQty, (existing?.quantity ?? 0) + guestItem.quantity);

    await prisma.cartItem.upsert({
      where: {
        userId_productId: { userId: req.user!.userId, productId: guestItem.productId },
      },
      update: { quantity: nextQty },
      create: {
        userId: req.user!.userId,
        productId: guestItem.productId,
        quantity: nextQty,
      },
    });
  }

  res.json(await buildCartResponse(req.user!.userId));
});

export default router;
