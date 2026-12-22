import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';
import { slugify } from '../lib/utils';
import { HttpError } from '../middleware/error';

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100).optional(),
  imageUrl: z.string().url().optional().nullable(),
  parentId: z.string().optional().nullable(),
});

router.get('/', async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  res.json({
    categories: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      imageUrl: cat.imageUrl,
      parentId: cat.parentId,
      productCount: cat._count.products,
    })),
  });
});

router.post('/', requireAdmin, async (req, res) => {
  const input = categorySchema.parse(req.body);
  const slug = slugify(input.slug || input.name);

  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug,
      imageUrl: input.imageUrl ?? null,
      parentId: input.parentId ?? null,
    },
  });

  res.status(201).json({ category });
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const input = categorySchema.partial().parse(req.body);
  const data: Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.slug !== undefined) data.slug = slugify(input.slug);
  if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl;
  if (input.parentId !== undefined) data.parentId = input.parentId;

  const category = await prisma.category.update({
    where: { id: String(req.params.id) },
    data,
  });

  res.json({ category });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new HttpError(
      400,
      `Cannot delete category with ${productCount} active/existing product(s). Reassign them first.`
    );
  }
  await prisma.category.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
