export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || 'ShopSphere';
export const FREE_SHIPPING_THRESHOLD_CENTS = Number(
  process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD_CENTS || 5000
);
export const FLAT_SHIPPING_CENTS = 599;

export function formatMoney(cents: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function getDiscountPercent(priceCents: number, compareAtCents?: number | null): number {
  if (!compareAtCents || compareAtCents <= priceCents) return 0;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(isoDate));
}
