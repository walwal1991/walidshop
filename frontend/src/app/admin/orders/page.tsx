'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { formatDate, formatMoney } from '@/lib/format';
import type { Order } from '@/lib/types';

export default function AdminOrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<{ orders: Order[] }>('/api/admin/orders');
    setOrders(res.orders);
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load orders.'));
  }, [load]);

  async function updateStatus(orderId: string, status: Order['status']) {
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Order marked ${status}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Order Fulfillment</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ padding: 18 }}>
        {orders.length === 0 ? (
          <p style={{ margin: 0, color: '#6b7280' }}>No customer orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>
                      <div>{order.user?.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{order.user?.email}</div>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{order.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                    <td><strong>{formatMoney(order.totalCents, order.currency)}</strong></td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 140 }}
                        value={order.status}
                        onChange={(e) => void updateStatus(order.id, e.target.value as Order['status'])}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PAID">PAID</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
