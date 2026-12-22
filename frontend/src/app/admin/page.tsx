'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import type { Order } from '@/lib/types';

interface OverviewResponse {
  metrics: {
    totalProducts: number;
    totalOrders: number;
    revenueCents: number;
    lowStockCount: number;
  };
  lowStockProducts: Array<{
    id: string;
    title: string;
    slug: string;
    stockQty: number;
    priceCents: number;
  }>;
  recentOrders: Order[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OverviewResponse>('/api/admin/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load metrics.'));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="card" style={{ padding: 28 }}>Loading dashboard…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Admin Dashboard</h1>
        <Link href="/admin/products" className="btn btn-accent btn-sm">
          + Add Product
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Paid Revenue</div>
          <div className="stat-value">{formatMoney(data.metrics.revenueCents)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{data.metrics.totalOrders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Products</div>
          <div className="stat-value">{data.metrics.totalProducts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Low Stock</div>
          <div className="stat-value" style={{ color: data.metrics.lowStockCount > 0 ? '#b45309' : undefined }}>
            {data.metrics.lowStockCount}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>Recent Orders</h2>
        {data.recentOrders.length === 0 ? (
          <p style={{ margin: 0, color: '#6b7280' }}>No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>{order.user?.name || order.user?.email}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td><span className={`badge badge-${order.status.toLowerCase()}`}>{order.status}</span></td>
                    <td><strong>{formatMoney(order.totalCents, order.currency)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.lowStockProducts.length > 0 && (
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>Low Stock Alerts (≤ 5)</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Stock Left</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {data.lowStockProducts.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td><span className="badge badge-pending">{p.stockQty} left</span></td>
                    <td>{formatMoney(p.priceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
