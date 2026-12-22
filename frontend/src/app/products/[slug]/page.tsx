'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Lock, ShoppingCart, Truck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { StarRating } from '@/components/StarRating';
import { ProductCard } from '@/components/ProductCard';
import { DEMO_PRODUCTS } from '@/lib/demoData';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  formatDate,
  formatMoney,
  getDiscountPercent,
} from '@/lib/format';
import type { Product } from '@/lib/types';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, addToCart, showToast } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    const slug = params?.slug;
    if (!slug) return;
    setLoading(true);
    setNotFound(false);

    apiFetch<{ product: Product; related: Product[] }>(`/api/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        setActiveImg(0);
      })
      .catch(() => {
        const fallback = DEMO_PRODUCTS.find((p) => p.slug === slug);
        if (fallback) {
          setProduct(fallback);
          setRelated(DEMO_PRODUCTS.filter((p) => p.id !== fallback.id).slice(0, 4));
        } else {
          setNotFound(true);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.slug]);

  async function handleAdd(redirectToCart = false) {
    if (!product) return;
    try {
      await addToCart(product, qty);
      if (redirectToCart) router.push('/cart');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add item.');
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setReviewSaving(true);
    setReviewMsg(null);
    try {
      await apiFetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        }),
      });
      const updated = await apiFetch<{ product: Product; related: Product[] }>(
        `/api/products/${product.slug}`
      );
      setProduct(updated.product);
      setReviewTitle('');
      setReviewComment('');
      setReviewMsg('Thanks! Your review has been published.');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setReviewSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '40px 16px' }}>
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading product…</div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="container" style={{ padding: '40px 16px' }}>
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>
          <h1>Product not found</h1>
          <Link href="/products" className="btn btn-accent">Back to Catalog</Link>
        </div>
      </div>
    );
  }

  const gallery =
    product.images.length > 0
      ? product.images
      : [{ url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80' }];
  const discount = getDiscountPercent(product.priceCents, product.compareAtCents);
  const specEntries = product.specsJson ? Object.entries(product.specsJson) : [];

  return (
    <div className="container" style={{ paddingBottom: 40 }}>
      <div style={{ fontSize: '0.84rem', color: '#6b7280', marginTop: 16 }}>
        <Link href="/products">Products</Link>
        {product.category && (
          <>
            {' / '}
            <Link href={`/products?category=${product.category.slug}`}>{product.category.name}</Link>
          </>
        )}
        {' / '}
        <span style={{ color: '#111827' }}>{product.title}</span>
      </div>

      <div className="pdp-grid">
        <div>
          <div className="pdp-gallery-main">
            <img src={gallery[activeImg]?.url} alt={product.title} />
          </div>
          {gallery.length > 1 && (
            <div className="pdp-thumbs">
              {gallery.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  className={`pdp-thumb ${idx === activeImg ? 'active' : ''}`}
                  onClick={() => setActiveImg(idx)}
                >
                  <img src={img.url} alt={`${product.title} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {product.brand && (
            <span className="product-brand" style={{ fontSize: '0.82rem' }}>{product.brand}</span>
          )}
          <h1 style={{ margin: 0, fontSize: '1.65rem', lineHeight: 1.25 }}>{product.title}</h1>
          <StarRating rating={product.ratingAvg} count={product.reviewCount} size={16} />

          <div style={{ borderTop: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb', padding: '12px 0' }}>
            <div className="price-row">
              {discount > 0 && (
                <span style={{ color: '#b91c1c', fontWeight: 700, fontSize: '1.15rem' }}>
                  -{discount}%
                </span>
              )}
              <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>
                {formatMoney(product.priceCents)}
              </span>
            </div>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <div style={{ fontSize: '0.86rem', color: '#6b7280' }}>
                List Price: <span style={{ textDecoration: 'line-through' }}>{formatMoney(product.compareAtCents)}</span>
              </div>
            )}
          </div>

          <p style={{ margin: 0, color: '#374151', lineHeight: 1.6 }}>{product.description}</p>

          {specEntries.length > 0 && (
            <div>
              <h2 style={{ fontSize: '1rem', margin: '8px 0 4px' }}>Specifications</h2>
              <table className="specs-table">
                <tbody>
                  {specEntries.map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="buy-box">
          <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatMoney(product.priceCents)}</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', color: '#374151' }}>
            <Truck size={16} color="#0f766e" />
            <span>
              {product.priceCents >= FREE_SHIPPING_THRESHOLD_CENTS
                ? 'Qualifies for FREE Shipping'
                : `Free shipping on orders over ${formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)}`}
            </span>
          </div>

          {product.stockQty <= 0 ? (
            <div className="stock-out">Currently out of stock</div>
          ) : product.stockQty <= 5 ? (
            <div className="stock-low">Only {product.stockQty} left in stock — order soon.</div>
          ) : (
            <div className="stock-ok">In Stock ({product.stockQty} available)</div>
          )}

          {product.stockQty > 0 && (
            <div className="field">
              <label htmlFor="pdp-qty">Quantity</label>
              <select
                id="pdp-qty"
                className="select"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              >
                {Array.from({ length: Math.min(10, product.stockQty) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            className="btn btn-accent btn-full"
            disabled={product.stockQty <= 0}
            onClick={() => void handleAdd(false)}
          >
            <ShoppingCart size={16} /> Add to Cart
          </button>

          <button
            type="button"
            className="btn btn-dark btn-full"
            disabled={product.stockQty <= 0}
            onClick={() => void handleAdd(true)}
          >
            Buy Now
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#6b7280' }}>
            <Lock size={14} /> Secure transaction via Stripe Checkout
          </div>
        </aside>
      </div>

      {/* Reviews */}
      <section className="section">
        <h2 className="section-title" style={{ marginBottom: 14 }}>Customer Reviews</h2>
        <div className="cart-layout" style={{ marginTop: 0 }}>
          <div className="card" style={{ padding: 20 }}>
            {product.reviews && product.reviews.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {product.reviews.map((rev) => (
                  <div key={rev.id} style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{rev.user.name}</strong>
                      <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>{formatDate(rev.createdAt)}</span>
                    </div>
                    <div style={{ margin: '4px 0' }}>
                      <StarRating rating={rev.rating} size={13} />
                    </div>
                    {rev.title && <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{rev.title}</div>}
                    <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#374151' }}>{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: '#6b7280' }}>
                No written reviews yet. Be the first to share your thoughts!
              </p>
            )}
          </div>

          <div className="card" style={{ padding: 20, alignSelf: 'start' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>Write a Review</h3>
            {user ? (
              <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="field">
                  <label htmlFor="review-rating">Rating</label>
                  <select
                    id="review-rating"
                    className="select"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Good</option>
                    <option value={3}>3 — Average</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="review-title">Headline (optional)</label>
                  <input
                    id="review-title"
                    className="input"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Great quality for the price"
                  />
                </div>
                <div className="field">
                  <label htmlFor="review-comment">Your review</label>
                  <textarea
                    id="review-comment"
                    className="textarea"
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="What did you like or dislike?"
                  />
                </div>
                {reviewMsg && <div className="alert alert-info">{reviewMsg}</div>}
                <button type="submit" className="btn btn-primary" disabled={reviewSaving}>
                  {reviewSaving ? 'Submitting…' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div>
                <p style={{ fontSize: '0.88rem', color: '#4b5563', margin: '0 0 12px' }}>
                  Please sign in to write a customer review.
                </p>
                <Link href="/account/login" className="btn btn-outline btn-full">
                  Sign in to review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <h2 className="section-title" style={{ marginBottom: 14 }}>You may also like</h2>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
