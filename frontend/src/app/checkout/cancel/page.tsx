import Link from 'next/link';
import { XCircle } from 'lucide-react';

export default function CheckoutCancelPage() {
  return (
    <div className="auth-wrap" style={{ maxWidth: 520 }}>
      <div className="auth-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <XCircle size={48} color="#b91c1c" />
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Checkout Cancelled</h1>
        <p style={{ margin: 0, color: '#4b5563' }}>
          No charge was made. Your cart items are still saved whenever you&apos;re ready to try again.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <Link href="/cart" className="btn btn-accent">Return to Cart</Link>
          <Link href="/products" className="btn btn-outline">Browse Products</Link>
        </div>
      </div>
    </div>
  );
}
