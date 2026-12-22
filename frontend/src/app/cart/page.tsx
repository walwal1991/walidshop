'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { formatMoney } from '@/lib/format';

export default function CartPage() {
  const { user, cartItems, cartSummary, updateCartQty, removeFromCart } = useStore();
  const [fullName, setFullName] = useState(user?.name || '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingForFreeShipping = Math.max(
    0,
    cartSummary.freeShippingThresholdCents - cartSummary.subtotalCents
  );

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in first to proceed to checkout (your cart items will be saved!).');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ checkoutUrl: string }>('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: {
            fullName: fullName.trim() || user.name,
            line1: line1.trim(),
            city: city.trim(),
            state: state.trim(),
            postalCode: postalCode.trim(),
            country: country.trim(),
          },
        }),
      });
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        setError('Stripe did not return a checkout URL. Check your backend STRIPE_SECRET_KEY.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ paddingBottom: 40 }}>
      <h1 style={{ margin: '24px 0 8px', fontSize: '1.6rem' }}>Shopping Cart</h1>

      {cartItems.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', marginTop: 16 }}>
          <p style={{ margin: '0 0 14px', color: '#4b5563', fontSize: '1rem' }}>
            Your cart is empty.
          </p>
          <Link href="/products" className="btn btn-accent">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="card">
            {cartItems.map((item) => {
              const idKey = user ? item.id : item.productId;
              const imgUrl =
                item.product.images?.[0]?.url ||
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80';
              return (
                <div key={idKey} className="cart-item">
                  <Link href={`/products/${item.product.slug}`}>
                    <img src={imgUrl} alt={item.product.title} className="cart-item-img" />
                  </Link>
                  <div>
                    <Link href={`/products/${item.product.slug}`}>
                      <strong style={{ fontSize: '0.96rem' }}>{item.product.title}</strong>
                    </Link>
                    <div style={{ fontSize: '0.82rem', color: '#047857', marginTop: 2 }}>
                      In Stock
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                      <select
                        className="select"
                        style={{ width: 82 }}
                        value={item.quantity}
                        aria-label={`Quantity for ${item.product.title}`}
                        onChange={(e) => void updateCartQty(idKey, Number(e.target.value))}
                      >
                        {Array.from({ length: Math.min(20, Math.max(item.product.stockQty || 10, item.quantity)) }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>Qty: {n}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => void removeFromCart(idKey)}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', whiteSpace: 'nowrap' }}>
                    {formatMoney(item.lineTotalCents)}
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="card" style={{ padding: 20, alignSelf: 'start' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.12rem' }}>Order Summary</h2>

            {remainingForFreeShipping > 0 ? (
              <div className="alert alert-info" style={{ marginBottom: 12 }}>
                Add <strong>{formatMoney(remainingForFreeShipping)}</strong> more to unlock{' '}
                <strong>FREE shipping</strong>!
              </div>
            ) : (
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                Your order qualifies for <strong>FREE shipping</strong>!
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal ({cartSummary.itemCount} items)</span>
                <strong>{formatMoney(cartSummary.subtotalCents)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Shipping</span>
                <strong>
                  {cartSummary.shippingCents === 0 ? 'FREE' : formatMoney(cartSummary.shippingCents)}
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #e5e7eb',
                  paddingTop: 10,
                  fontSize: '1.1rem',
                }}
              >
                <strong>Total</strong>
                <strong>{formatMoney(cartSummary.totalCents)}</strong>
              </div>
            </div>

            {!user ? (
              <div style={{ marginTop: 16 }}>
                <Link href="/account/login?next=/cart" className="btn btn-accent btn-full">
                  Sign in to Checkout
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleCheckout}
                style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', borderTop: '1px solid #e5e7eb', paddingTop: 12 }}>
                  Shipping Address
                </div>
                <input
                  className="input"
                  required
                  placeholder="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <input
                  className="input"
                  required
                  placeholder="Street address"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                />
                <div className="form-grid-2">
                  <input
                    className="input"
                    required
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <input
                    className="input"
                    required
                    placeholder="State"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
                <div className="form-grid-2">
                  <input
                    className="input"
                    required
                    placeholder="Postal code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                  <input
                    className="input"
                    required
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <button type="submit" className="btn btn-accent btn-full" disabled={loading}>
                  <Lock size={15} />
                  {loading ? 'Redirecting to Stripe…' : 'Proceed to Stripe Checkout'}
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
