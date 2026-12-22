'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package, Search, ShieldCheck, ShoppingCart, User } from 'lucide-react';
import { useStore } from './StoreProvider';
import { FREE_SHIPPING_THRESHOLD_CENTS, STORE_NAME, formatMoney } from '@/lib/format';

export function Header() {
  const router = useRouter();
  const { user, categories, cartSummary, apiOnline } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category && category !== 'all') params.set('category', category);
    router.push(`/products${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <header className="site-header">
      <div className="header-main">
        <div className="header-main-inner">
          <Link href="/" className="brand-logo" aria-label={`${STORE_NAME} home`}>
            <span className="brand-logo-mark">
              <Package size={18} strokeWidth={2.4} />
            </span>
            <span>{STORE_NAME}</span>
          </Link>

          <form className="search-form" onSubmit={handleSearch} role="search">
            <label htmlFor="header-category-select" className="sr-only">
              Category
            </label>
            <select
              id="header-category-select"
              className="search-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Departments</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <label htmlFor="header-search-input" className="sr-only">
              Search products
            </label>
            <input
              id="header-search-input"
              type="search"
              className="search-input"
              placeholder={`Search ${STORE_NAME} for electronics, home, fashion…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <button type="submit" className="search-btn" aria-label="Search">
              <Search size={19} strokeWidth={2.4} />
            </button>
          </form>

          <div className="header-actions">
            {user?.role === 'ADMIN' && (
              <Link href="/admin" className="header-link">
                <span className="header-link-sub">Manage</span>
                <span className="header-link-main">
                  <ShieldCheck size={15} /> Admin
                </span>
              </Link>
            )}

            <Link href={user ? '/account/orders' : '/account/login'} className="header-link">
              <span className="header-link-sub">
                {user ? `Hi, ${user.name.split(' ')[0]}` : 'Hello, sign in'}
              </span>
              <span className="header-link-main">
                <User size={15} /> {user ? 'Orders' : 'Account'}
              </span>
            </Link>

            <Link href="/cart" className="cart-link" aria-label={`Cart (${cartSummary.itemCount} items)`}>
              <span className="cart-badge-wrap">
                <ShoppingCart size={22} />
                <span className="cart-badge">{cartSummary.itemCount}</span>
              </span>
              <span>Cart</span>
            </Link>
          </div>
        </div>
      </div>

      <nav className="header-subnav" aria-label="Departments">
        <div className="header-subnav-inner">
          <Link href="/products" className="subnav-pill">
            All Products
          </Link>
          <Link href="/products?featured=true" className="subnav-pill">
            Today&apos;s Deals
          </Link>
          {categories.slice(0, 6).map((cat) => (
            <Link key={cat.id} href={`/products?category=${cat.slug}`} className="subnav-pill">
              {cat.name}
            </Link>
          ))}
          <span className="subnav-promo">
            Free shipping over {formatMoney(FREE_SHIPPING_THRESHOLD_CENTS)}
          </span>
        </div>
      </nav>

      {!apiOnline && (
        <div className="notice-banner">
          Preview mode: backend API is not running yet, so demo catalog items are shown. Start{' '}
          <code>/backend</code> with your Neon DB to enable live login, admin uploads, and Stripe Checkout.
        </div>
      )}
    </header>
  );
}
