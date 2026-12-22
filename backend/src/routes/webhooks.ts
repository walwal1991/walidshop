import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { env, isStripeConfigured } from '../config/env';
import { requireStripe } from '../lib/stripe';

/**
 * Stripe Webhook Handler — MUST be mounted with express.raw({ type: 'application/json' })
 * BEFORE express.json() middleware in src/index.ts so signature verification succeeds.
 */
export async function stripeWebhookHandler(req: Request, res: Response): Promise<void> {
  if (!isStripeConfigured || !env.STRIPE_WEBHOOK_SECRET) {
    res.status(503).send('Stripe webhook secret is not configured.');
    return;
  }

  const signature = req.headers['stripe-signature'];
  if (!signature || typeof signature !== 'string') {
    res.status(400).send('Missing stripe-signature header.');
    return;
  }

  const stripe = requireStripe();
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('[Stripe Webhook] Signature verification failed:', err);
    res.status(400).send(`Webhook Error: ${err instanceof Error ? err.message : 'Invalid signature'}`);
    return;
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;

    if (orderId) {
      await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });

        // Idempotent guard: skip if already paid
        if (!order || order.status !== 'PENDING') {
          return;
        }

        await tx.order.update({
          where: { id: order.id },
          data: {
            status: 'PAID',
            stripePaymentIntent:
              typeof session.payment_intent === 'string'
                ? session.payment_intent
                : undefined,
          },
        });

        // Decrement inventory safely
        for (const item of order.items) {
          if (item.productId) {
            const product = await tx.product.findUnique({ where: { id: item.productId } });
            if (product) {
              await tx.product.update({
                where: { id: product.id },
                data: { stockQty: Math.max(0, product.stockQty - item.quantity) },
              });
            }
          }
        }

        // Clear the buyer's server cart
        await tx.cartItem.deleteMany({
          where: { userId: order.userId },
        });
      });
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      await prisma.order.updateMany({
        where: { id: orderId, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
    }
  }

  res.json({ received: true });
}
