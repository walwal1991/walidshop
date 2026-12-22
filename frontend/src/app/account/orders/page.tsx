'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, MapPin, Package } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { formatDate, formatMoney } from '@/lib/format';
import type { Order } from '@/lib/types';

function badgeClass(status: Order['status']) {
  return `badge badge-${status.toLowerCase()}`;
}

export default function OrdersPage() {
  const { user, authLoading, logout } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiFetch<{ orders: Order[] }>('/api/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading) {
    return <div className="container" style={{ padding: 40 }}>Loading account…</div>;
  }

  if (!user) {
    return (
      <div className="auth-wrap">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0 }}>Your Orders</h1>
          <p style={{ margin: 0, color: '#4b5563' }}>Please sign in to view your order history.</p>
          <Link href="/account/login?next=/account/orders" className="btn btn-accent btn-full">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '24px 16px 40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Your Orders</h1>
          <span style={{ fontSize: '0.88rem', color: '#4b5563' }}>
            Signed in as {user.email}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/account/addresses" className="btn btn-outline btn-sm">
            <MapPin size={15} /> Addresses
          </Link>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void logout()}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>Loading orders…</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>
          <Package size={36} color="#9ca3af" style={{ margin: '0 auto 10px' }} />
          <p style={{ margin: '0 0 12px', color: '#4b5563' }}>You haven&apos;t placed any orders yet.</p>
          <Link href="/products" className="btn btn-accent">Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ overflow: 'hidden' }}>
              <div
                style={{
                  background: '#f9fafb',
                  borderBottom: '1px solid #e5e7eb',
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  fontSize: '0.86rem',
                }}
              >
                <div>
                  <strong>{order.orderNumber}</strong> • {formatDate(order.createdAt)}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={badgeClass(order.status)}>{order.status}</span>
                  <strong>{formatMoney(order.totalCents, order.currency)}</strong>
                </div>
              </div>
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {order.trackingNumber && (
                  <div style={{ fontSize: '0.84rem', color: '#0369a1' }}>
                    Tracking Number: <strong>{order.trackingNumber}</strong>
                  </div>
                )}
                {order.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '0.9rem' }}>
                    <span>{item.quantity}× {item.titleSnapshot}</span>
                    <strong>{formatMoney(item.unitPriceCents * item.quantity, order.currency)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
