'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import type { ShippingAddress } from '@/lib/types';

export default function AddressesPage() {
  const { user, authLoading } = useStore();
  const [addresses, setAddresses] = useState<ShippingAddress[]>([]);
  const [form, setForm] = useState<ShippingAddress>({
    label: 'Home',
    fullName: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'US',
    isDefault: true,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await apiFetch<{ addresses: ShippingAddress[] }>('/api/addresses');
    setAddresses(res.addresses);
  }

  useEffect(() => {
    if (user) {
      load().catch(() => setAddresses([]));
    }
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch('/api/addresses', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      await load();
      setForm({ label: 'Home', fullName: '', line1: '', city: '', state: '', postalCode: '', country: 'US', isDefault: false });
      setMsg('Address saved.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await apiFetch(`/api/addresses/${id}`, { method: 'DELETE' });
    await load();
  }

  if (authLoading) return <div className="container" style={{ padding: 40 }}>Loading…</div>;
  if (!user) {
    return (
      <div className="auth-wrap">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0 }}>Saved Addresses</h1>
          <Link href="/account/login?next=/account/addresses" className="btn btn-accent">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '24px 16px 40px' }}>
      <h1 style={{ margin: '0 0 18px', fontSize: '1.6rem' }}>Saved Addresses</h1>
      <div className="cart-layout" style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {addresses.length === 0 ? (
            <div className="card" style={{ padding: 28, color: '#6b7280' }}>
              No saved addresses yet.
            </div>
          ) : (
            addresses.map((addr) => (
              <div key={addr.id} className="card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {addr.label} {addr.isDefault && <span className="badge badge-paid">Default</span>}
                  </div>
                  <div style={{ fontSize: '0.9rem', marginTop: 4 }}>{addr.fullName}</div>
                  <div style={{ fontSize: '0.86rem', color: '#4b5563' }}>
                    {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
                    {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                  </div>
                </div>
                {addr.id && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDelete(addr.id!)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <form className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10, alignSelf: 'start' }} onSubmit={handleSave}>
          <h2 style={{ margin: 0, fontSize: '1.08rem' }}>Add New Address</h2>
          <input className="input" placeholder="Label (Home, Office)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
          <input className="input" placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <input className="input" placeholder="Street address" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} required />
          <div className="form-grid-2">
            <input className="input" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            <input className="input" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required />
          </div>
          <div className="form-grid-2">
            <input className="input" placeholder="Postal code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} required />
            <input className="input" placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required />
          </div>
          {msg && <div className="alert alert-info">{msg}</div>}
          <button type="submit" className="btn btn-accent" disabled={saving}>
            {saving ? 'Saving…' : 'Save Address'}
          </button>
        </form>
      </div>
    </div>
  );
}
