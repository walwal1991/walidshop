import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/error';

const router = Router();

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(5, 'Please write a short review (5+ chars)').max(2000),
});

async function recalcProductRating(productId: string) {
  const agg = await prisma.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.product.update({
    where: { id: productId },
    data: {
      ratingAvg: Number((agg._avg.rating ?? 0).toFixed(2)),
      reviewCount: agg._count.rating,
    },
  });
}

router.post('/products/:productId/reviews', requireAuth, async (req, res) => {
  const productId = String(req.params.productId);
  const input = reviewSchema.parse(req.body);

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw new HttpError(404, 'Product not found.');
  }

  const review = await prisma.review.upsert({
    where: {
      productId_userId: { productId, userId: req.user!.userId },
    },
    update: {
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment,
    },
    create: {
      productId,
      userId: req.user!.userId,
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment,
    },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  await recalcProductRating(productId);
  res.status(201).json({ review });
});

router.delete('/reviews/:id', requireAuth, async (req, res) => {
  const id = String(req.params.id);
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) {
    throw new HttpError(404, 'Review not found.');
  }
  if (review.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    throw new HttpError(403, 'You can only delete your own review.');
  }

  await prisma.review.delete({ where: { id } });
  await recalcProductRating(review.productId);
  res.json({ ok: true });
});

export default router;
