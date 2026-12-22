import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireAdmin } from '../middleware/auth';
import {
  deleteCloudinaryImage,
  isAllowedProductImageUrl,
} from '../lib/cloudinary';
import { slugify } from '../lib/utils';
import { HttpError } from '../middleware/error';

const router = Router();

const imageInputSchema = z.object({
  url: z.string().url().refine(isAllowedProductImageUrl, {
    message: 'Image URL must be a valid HTTPS URL (or from your Cloudinary cloud).',
  }),
  cloudinaryPublicId: z.string().optional().nullable(),
  altText: z.string().max(180).optional().nullable(),
  sortOrder: z.number().int().nonnegative().optional(),
});

const productCreateSchema = z.object({
  categoryId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().min(10).max(5000),
  brand: z.string().trim().max(80).optional().nullable(),
  sku: z.string().trim().max(64).optional().nullable(),
  priceCents: z.number().int().positive('Price must be greater than zero'),
  compareAtCents: z.number().int().positive().optional().nullable(),
  stockQty: z.number().int().nonnegative().default(0),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  specsJson: z.record(z.string(), z.string()).optional().nullable(),
  images: z.array(imageInputSchema).max(10).optional().default([]),
});

const listQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  featured: z.enum(['true', 'false']).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  sort: z
    .enum(['featured', 'newest', 'price_asc', 'price_desc', 'rating'])
    .optional()
    .default('featured'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(60).optional().default(20),
});

router.get('/', async (req, res) => {
  const query = listQuerySchema.parse(req.query);

  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: 'insensitive' } },
      { description: { contains: query.q, mode: 'insensitive' } },
      { brand: { contains: query.q, mode: 'insensitive' } },
      { category: { name: { contains: query.q, mode: 'insensitive' } } },
    ];
  }

  if (query.category && query.category !== 'all') {
    where.category = { slug: query.category };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.priceCents = {};
    if (query.minPrice !== undefined) where.priceCents.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.priceCents.lte = query.maxPrice;
  }

  if (query.minRating !== undefined && query.minRating > 0) {
    where.ratingAvg = { gte: query.minRating };
  }

  if (query.featured === 'true') {
    where.isFeatured = true;
  }

  if (query.inStock === 'true') {
    where.stockQty = { gt: 0 };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    { isFeatured: 'desc' },
    { createdAt: 'desc' },
  ];
  switch (query.sort) {
    case 'newest':
      orderBy = [{ createdAt: 'desc' }];
      break;
    case 'price_asc':
      orderBy = [{ priceCents: 'asc' }];
      break;
    case 'price_desc':
      orderBy = [{ priceCents: 'desc' }];
      break;
    case 'rating':
      orderBy = [{ ratingAvg: 'desc' }, { reviewCount: 'desc' }];
      break;
  }

  const skip = (query.page - 1) * query.limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: query.limit,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 2 },
      },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({
    products,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  });
});

router.get('/:slug', async (req, res) => {
  const slug = String(req.params.slug);
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      reviews: {
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!product || !product.isActive) {
    throw new HttpError(404, 'Product not found.');
  }

  const related = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      isActive: true,
      id: { not: product.id },
    },
    take: 4,
    include: {
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  res.json({ product, related });
});

router.post('/', requireAdmin, async (req, res) => {
  const input = productCreateSchema.parse(req.body);
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
  });
  if (!category) {
    throw new HttpError(400, 'Selected category does not exist.');
  }

  const baseSlug = slugify(input.slug || input.title);
  const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const product = await prisma.product.create({
    data: {
      categoryId: input.categoryId,
      title: input.title,
      slug,
      description: input.description,
      brand: input.brand ?? null,
      sku: input.sku || null,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents ?? null,
      stockQty: input.stockQty,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      specsJson: input.specsJson ?? undefined,
      images: {
        create: input.images.map((img, idx) => ({
          url: img.url,
          cloudinaryPublicId: img.cloudinaryPublicId ?? null,
          altText: img.altText ?? input.title,
          sortOrder: img.sortOrder ?? idx,
        })),
      },
    },
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });

  res.status(201).json({ product });
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const input = productCreateSchema.partial().parse(req.body);

  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Product not found.');
  }

  const data: Prisma.ProductUpdateInput = {};
  if (input.categoryId !== undefined) data.category = { connect: { id: input.categoryId } };
  if (input.title !== undefined) data.title = input.title;
  if (input.slug !== undefined) data.slug = slugify(input.slug);
  if (input.description !== undefined) data.description = input.description;
  if (input.brand !== undefined) data.brand = input.brand;
  if (input.sku !== undefined) data.sku = input.sku || null;
  if (input.priceCents !== undefined) data.priceCents = input.priceCents;
  if (input.compareAtCents !== undefined) data.compareAtCents = input.compareAtCents;
  if (input.stockQty !== undefined) data.stockQty = input.stockQty;
  if (input.isFeatured !== undefined) data.isFeatured = input.isFeatured;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.specsJson !== undefined) {
    data.specsJson = input.specsJson === null ? Prisma.JsonNull : input.specsJson;
  }

  if (input.images !== undefined) {
    const incomingPublicIds = new Set(
      input.images.map((i) => i.cloudinaryPublicId).filter(Boolean)
    );
    const removedImages = existing.images.filter(
      (oldImg) => oldImg.cloudinaryPublicId && !incomingPublicIds.has(oldImg.cloudinaryPublicId)
    );

    await prisma.productImage.deleteMany({ where: { productId: id } });
    data.images = {
      create: input.images.map((img, idx) => ({
        url: img.url,
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        altText: img.altText ?? input.title ?? existing.title,
        sortOrder: img.sortOrder ?? idx,
      })),
    };

    // Clean up removed Cloudinary assets in the background
    for (const img of removedImages) {
      if (img.cloudinaryPublicId) {
        deleteCloudinaryImage(img.cloudinaryPublicId).catch((err) => {
          console.error('Failed to remove old Cloudinary image:', img.cloudinaryPublicId, err);
        });
      }
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data,
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });

  res.json({ product });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Product not found.');
  }

  await prisma.product.delete({ where: { id } });

  for (const img of existing.images) {
    if (img.cloudinaryPublicId) {
      deleteCloudinaryImage(img.cloudinaryPublicId).catch((err) => {
        console.error('Failed to cleanup Cloudinary image:', img.cloudinaryPublicId, err);
      });
    }
  }

  res.json({ ok: true });
});

export default router;
