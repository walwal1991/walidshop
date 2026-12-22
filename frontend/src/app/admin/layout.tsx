'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FolderTree, LayoutDashboard, Package, ShoppingBag } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

const navItems = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products & Images', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, authLoading } = useStore();

  if (authLoading) {
    return <div className="container" style={{ padding: 40 }}>Checking permissions…</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="auth-wrap" style={{ maxWidth: 480 }}>
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: '1.4rem' }}>Admin Access Required</h1>
          <p style={{ margin: 0, color: '#4b5563', fontSize: '0.9rem' }}>
            Sign in with your store admin account to manage products, upload Cloudinary images, and
            fulfill orders.
          </p>
          <Link href="/account/login?next=/admin" className="btn btn-accent btn-full">
            Sign in as Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="admin-shell">
        <aside className="admin-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav-link ${active ? 'active' : ''}`}
              >
                <Icon size={17} /> {item.label}
              </Link>
            );
          })}
        </aside>
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    </div>
  );
}
