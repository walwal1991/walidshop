'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, RefreshCw, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { ProductCard } from '@/components/ProductCard';
import { DEMO_PRODUCTS } from '@/lib/demoData';
import { FREE_SHIPPING_THRESHOLD_CENTS, formatMoney } from '@/lib/format';
import type { Product } from '@/lib/types';

export default function HomePage() {
  const { categories } = useStore();
  const [featured, setFeatured] = useState<Product[]>(DEMO_PRODUCTS.filter((p) => p.isFeatured));
  const [allProducts, setAllProducts] = useState<Product[]>(DEMO_PRODUCTS);

  useEffect(() => {
    apiFetch<{ products: Product[] }>('/api/products?featured=true&limit=8')
      .then((res) => {
        if (res.products.length > 0) setFeatured(res.products);
      })
      .catch(() => {
        setFeatured(DEMO_PRODUCTS.filter((p) => p.isFeatured));
      });

    apiFetch<{ products: Product[] }>('/api/products?sort=rating&limit=8')
      .then((res) => {
        if (res.products.length > 0) setAllProducts(res.products);
      })
      .catch(() => {
        setAllProducts(DEMO_PRODUCTS);
      });
  }, []);

  return (
    <div className="container" style={{ paddingBottom: 32 }}>
      <section className="hero">
        <div>
          <div className="hero-eyebrow">New Season Deals</div>
          <h1 className="hero-title">Everything you need, delivered fast.</h1>
          <p className="hero-desc">
            Discover curated electronics, home essentials, fashion, fitness gear, and daily
            favorites—with fast shipping, transparent pricing, and secure Stripe checkout.
          </p>
          <div className="hero-actions">
            <Link href="/products" className="btn btn-accent">
              Shop All Products <ArrowRight size={16} />
            </Link>
            <Link
              href="/products?featured=true"
              className="btn btn-outline"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}
            >
              Browse Top Deals
            </Link>
          </div>
        </div>

        <div className="hero-perks">
          <div className="hero-perk">
            <Truck size={18} color="#fcd34d" style={{ marginBottom: 6 }} />
            <div className="hero-perk-title">Free Shipping</div>
            <div className="hero-perk-text">
              On orders over {formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)}
            </div>
          </div>
          <div className="hero-perk">
            <ShieldCheck size={18} color="#fcd34d" style={{ marginBottom: 6 }} />
            <div className="hero-perk-title">Secure Checkout</div>
            <div className="hero-perk-text">Protected by Stripe payments</div>
          </div>
          <div className="hero-perk">
            <Sparkles size={18} color="#fcd34d" style={{ marginBottom: 6 }} />
            <div className="hero-perk-title">Verified Reviews</div>
            <div className="hero-perk-text">Real ratings from shoppers</div>
          </div>
          <div className="hero-perk">
            <RefreshCw size={18} color="#fcd34d" style={{ marginBottom: 6 }} />
            <div className="hero-perk-title">Easy Returns</div>
            <div className="hero-perk-text">Hassle-free 30-day policy</div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Shop by Category</h2>
          <Link href="/products" className="section-link">
            View all departments →
          </Link>
        </div>
        <div className="category-grid">
          {categories.slice(0, 6).map((cat) => (
            <Link key={cat.id} href={`/products?category=${cat.slug}`} className="category-card">
              <div className="category-card-img-wrap">
                <img
                  src={
                    cat.imageUrl ||
                    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'
                  }
                  alt={cat.name}
                  className="category-card-img"
                  loading="lazy"
                />
              </div>
              <div className="category-card-body">
                <div className="category-card-name">{cat.name}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Featured Deals &amp; Best Sellers</h2>
          <Link href="/products?featured=true" className="section-link">
            See all deals →
          </Link>
        </div>
        <div className="product-grid">
          {featured.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Top Rated by Customers</h2>
          <Link href="/products?sort=rating" className="section-link">
            Explore more →
          </Link>
        </div>
        <div className="product-grid">
          {allProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
