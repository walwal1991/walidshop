'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { ProductCard } from '@/components/ProductCard';
import { DEMO_PRODUCTS } from '@/lib/demoData';
import type { Product } from '@/lib/types';

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories } = useStore();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const sort = searchParams.get('sort') || 'featured';
  const minRating = searchParams.get('minRating') || '';
  const featured = searchParams.get('featured') || '';
  const inStock = searchParams.get('inStock') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  function updateParam(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (!val || val === 'all') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }
    router.push(`/products${params.toString() ? `?${params.toString()}` : ''}`);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const apiParams = new URLSearchParams();
    if (q) apiParams.set('q', q);
    if (category && category !== 'all') apiParams.set('category', category);
    if (sort) apiParams.set('sort', sort);
    if (minRating) apiParams.set('minRating', minRating);
    if (featured) apiParams.set('featured', featured);
    if (inStock) apiParams.set('inStock', inStock);

    apiFetch<{ products: Product[]; pagination: { total: number } }>(
      `/api/products?${apiParams.toString()}`
    )
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products);
        setTotal(res.pagination.total);
      })
      .catch(() => {
        if (cancelled) return;
        // Client-side fallback filtering on demo catalog when backend is offline
        let list = [...DEMO_PRODUCTS];
        if (q) {
          const term = q.toLowerCase();
          list = list.filter(
            (p) =>
              p.title.toLowerCase().includes(term) ||
              p.description.toLowerCase().includes(term) ||
              (p.brand || '').toLowerCase().includes(term)
          );
        }
        if (category && category !== 'all') {
          list = list.filter((p) => p.category?.slug === category);
        }
        if (featured === 'true') list = list.filter((p) => p.isFeatured);
        if (inStock === 'true') list = list.filter((p) => p.stockQty > 0);
        if (minRating) list = list.filter((p) => p.ratingAvg >= Number(minRating));
        if (sort === 'price_asc') list.sort((a, b) => a.priceCents - b.priceCents);
        if (sort === 'price_desc') list.sort((a, b) => b.priceCents - a.priceCents);
        if (sort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

        setProducts(list);
        setTotal(list.length);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [q, category, sort, minRating, featured, inStock]);

  return (
    <div className="container">
      <div className="catalog-layout">
        <aside className="filter-panel" aria-label="Filters">
          <div>
            <h2 className="filter-group-title">Department</h2>
            <div className="filter-list">
              <button
                type="button"
                className={`filter-link ${category === 'all' ? 'active' : ''}`}
                onClick={() => updateParam({ category: 'all' })}
              >
                All Departments
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`filter-link ${category === cat.slug ? 'active' : ''}`}
                  onClick={() => updateParam({ category: cat.slug })}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="filter-group-title">Customer Rating</h2>
            <div className="filter-list">
              {[
                { label: 'Any rating', value: '' },
                { label: '4.5★ & up', value: '4.5' },
                { label: '4.0★ & up', value: '4' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`filter-link ${minRating === opt.value ? 'active' : ''}`}
                  onClick={() => updateParam({ minRating: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="filter-group-title">Availability</h2>
            <div className="filter-list">
              <button
                type="button"
                className={`filter-link ${inStock === 'true' ? 'active' : ''}`}
                onClick={() => updateParam({ inStock: inStock === 'true' ? '' : 'true' })}
              >
                In stock only
              </button>
              <button
                type="button"
                className={`filter-link ${featured === 'true' ? 'active' : ''}`}
                onClick={() => updateParam({ featured: featured === 'true' ? '' : 'true' })}
              >
                Featured deals
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => router.push('/products')}
          >
            Clear All Filters
          </button>
        </aside>

        <div>
          <div className="toolbar">
            <div>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
                {q ? `Results for "${q}"` : category !== 'all' ? category.replace(/-/g, ' ') : 'All Products'}
              </h1>
              <span style={{ fontSize: '0.84rem', color: '#6b7280' }}>
                {loading ? 'Loading…' : `${total} product${total === 1 ? '' : 's'} found`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="sort-select" style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                Sort by:
              </label>
              <select
                id="sort-select"
                className="select"
                style={{ width: 'auto' }}
                value={sort}
                onChange={(e) => updateParam({ sort: e.target.value })}
              >
                <option value="featured">Featured</option>
                <option value="rating">Avg. Customer Review</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
              Loading products…
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>
              <p style={{ margin: '0 0 12px', color: '#4b5563' }}>
                No products matched your filters.
              </p>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => router.push('/products')}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: 40 }}>Loading catalog…</div>}>
      <CatalogContent />
    </Suspense>
  );
}
