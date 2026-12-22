'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import type { Product } from '@/lib/types';
import { formatMoney, getDiscountPercent } from '@/lib/format';
import { StarRating } from './StarRating';
import { useStore } from './StoreProvider';

const PLACEHOLDER_IMG =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, showToast } = useStore();
  const [adding, setAdding] = useState(false);

  const primaryImg = product.images[0]?.url || PLACEHOLDER_IMG;
  const discount = getDiscountPercent(product.priceCents, product.compareAtCents);

  async function handleAdd() {
    setAdding(true);
    try {
      await addToCart(product, 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add item to cart');
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="product-card">
      <Link href={`/products/${product.slug}`} className="product-card-media">
        <img src={primaryImg} alt={product.title} className="product-card-img" loading="lazy" />
        {discount > 0 && <span className="discount-badge">-{discount}%</span>}
      </Link>

      <div className="product-card-body">
        {product.brand && <span className="product-brand">{product.brand}</span>}
        <Link href={`/products/${product.slug}`}>
          <h3 className="product-title">{product.title}</h3>
        </Link>

        <StarRating rating={product.ratingAvg} count={product.reviewCount} />

        <div className="price-row">
          <span className="price-current">{formatMoney(product.priceCents)}</span>
          {product.compareAtCents && product.compareAtCents > product.priceCents && (
            <span className="price-compare">{formatMoney(product.compareAtCents)}</span>
          )}
        </div>

        {product.stockQty <= 0 ? (
          <span className="stock-out">Out of stock</span>
        ) : product.stockQty <= 5 ? (
          <span className="stock-low">Only {product.stockQty} left — order soon</span>
        ) : (
          <span className="stock-ok">In stock</span>
        )}

        <div className="product-card-footer">
          <button
            type="button"
            className="btn btn-accent btn-full btn-sm"
            disabled={product.stockQty <= 0 || adding}
            onClick={handleAdd}
          >
            <ShoppingCart size={15} />
            {adding ? 'Adding…' : product.stockQty <= 0 ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
