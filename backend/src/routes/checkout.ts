import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { env, isStripeConfigured } from '../config/env';
import { requireStripe } from '../lib/stripe';
import { computeShippingCents, generateOrderNumber } from '../lib/utils';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAuth);

const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2),
  line1: z.string().trim().min(3),
  line2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  postalCode: z.string().trim().min(3),
  country: z.string().trim().min(2).default('US'),
  phone: z.string().trim().optional().nullable(),
});

const checkoutSchema = z.object({
  shippingAddress: shippingAddressSchema,
});

router.post('/', async (req, res) => {
  if (!isStripeConfigured) {
    throw new HttpError(
      503,
      'Stripe is not configured yet. Add STRIPE_SECRET_KEY (sk_test_...) in your backend .env / Render settings.'
    );
  }

  const { shippingAddress } = checkoutSchema.parse(req.body);
  const userId = req.user!.userId;

  const cartItems = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      },
    },
  });

  if (cartItems.length === 0) {
    throw new HttpError(400, 'Your cart is empty.');
  }

  // Always validate stock and compute authoritative prices server-side
  let subtotalCents = 0;
  for (const item of cartItems) {
    if (!item.product.isActive) {
      throw new HttpError(400, `"${item.product.title}" is no longer available.`);
    }
    if (item.quantity > item.product.stockQty) {
      throw new HttpError(
        400,
        `Only ${item.product.stockQty} left in stock for "${item.product.title}".`
      );
    }
    subtotalCents += item.product.priceCents * item.quantity;
  }

  const shippingCents = computeShippingCents(
    subtotalCents,
    env.FREE_SHIPPING_THRESHOLD_CENTS,
    env.FLAT_SHIPPING_CENTS
  );
  const totalCents = subtotalCents + shippingCents;
  const orderNumber = generateOrderNumber();

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId,
      status: 'PENDING',
      currency: env.CURRENCY,
      subtotalCents,
      shippingCents,
      taxCents: 0,
      totalCents,
      shippingAddressJson: shippingAddress,
      items: {
        create: cartItems.map((item) => ({
          productId: item.product.id,
          titleSnapshot: item.product.title,
          imageUrlSnapshot: item.product.images[0]?.url ?? null,
          unitPriceCents: item.product.priceCents,
          quantity: item.quantity,
        })),
      },
    },
  });

  const primaryFrontendOrigin = env.FRONTEND_URL.split(',')[0].trim().replace(/\/$/, '');
  const stripe = requireStripe();

  const lineItems = cartItems.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency: env.CURRENCY,
      unit_amount: item.product.priceCents,
      product_data: {
        name: item.product.title,
        images: item.product.images[0]?.url ? [item.product.images[0].url] : undefined,
      },
    },
  }));

  if (shippingCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: env.CURRENCY,
        unit_amount: shippingCents,
        product_data: {
          name: 'Standard Shipping',
          images: undefined,
        },
      },
    });
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    customer_email: req.user!.email,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      userId,
    },
    success_url: `${primaryFrontendOrigin}/checkout/success?order=${order.orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${primaryFrontendOrigin}/checkout/cancel?order=${order.orderNumber}`,
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { stripeSessionId: session.id },
  });

  res.status(201).json({
    orderId: order.id,
    orderNumber: order.orderNumber,
    checkoutUrl: session.url,
    sessionId: session.id,
  });
});

export default router;
