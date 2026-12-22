import Stripe from 'stripe';
import { env, isStripeConfigured } from '../config/env';

export const stripe = isStripeConfigured
  ? new Stripe(env.STRIPE_SECRET_KEY)
  : null;

export function requireStripe(): Stripe {
  if (!stripe) {
    throw new Error('Stripe is not configured. Set STRIPE_SECRET_KEY on the backend.');
  }
  return stripe;
}
