/**
 * Online selling is off: visitors enquire about a piece instead of buying it.
 * Set NEXT_PUBLIC_CHECKOUT_ENABLED=true in Vercel and redeploy to bring back the
 * cart, prices and Stripe checkout. Stock, sold status and orders in the admin
 * area work either way.
 */
export const CHECKOUT_ENABLED = process.env.NEXT_PUBLIC_CHECKOUT_ENABLED === 'true';

/** What to show where a price would go: the price only when people can buy. */
export function priceLabel(p: { price: number; sold: boolean }): string {
  if (p.sold) return 'Sold';
  return CHECKOUT_ENABLED ? `$${p.price}` : '';
}

export function enquirePath(pieceName: string, sold: boolean): string {
  return `/enquire?${sold ? 'similar' : 'piece'}=${encodeURIComponent(pieceName)}`;
}
