'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

function SuccessContent() {
  const params = useSearchParams();
  const orderNumber = params.get('order');
  const { refreshCart } = useStore();

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  return (
    <div className="auth-wrap" style={{ maxWidth: 520 }}>
      <div className="auth-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <CheckCircle2 size={48} color="#047857" />
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Order Confirmed!</h1>
        <p style={{ margin: 0, color: '#4b5563' }}>
          Thank you for shopping with us. Your payment is being finalized by Stripe webhook.
        </p>
        {orderNumber && (
          <div className="alert alert-success" style={{ width: '100%' }}>
            Order Number: <strong>{orderNumber}</strong>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <Link href="/account/orders" className="btn btn-accent">View Orders</Link>
          <Link href="/products" className="btn btn-outline">Keep Shopping</Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: 40 }}>Loading…</div>}>
      <SuccessContent />
    </Suspense>
  );
}
