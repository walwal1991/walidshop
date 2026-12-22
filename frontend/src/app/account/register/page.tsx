'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/components/StoreProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(name, email, password);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Create Account</h1>
        <p style={{ margin: 0, fontSize: '0.88rem', color: '#4b5563' }}>
          Track your purchases, save shipping addresses, and leave reviews.
        </p>

        <div className="field">
          <label htmlFor="reg-name">Full name</label>
          <input
            id="reg-name"
            type="text"
            className="input"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            className="input"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="reg-password">Password (8+ characters)</label>
          <input
            id="reg-password"
            type="password"
            className="input"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <button type="submit" className="btn btn-accent btn-full" disabled={loading}>
          {loading ? 'Creating account…' : 'Create Account'}
        </button>

        <div style={{ fontSize: '0.88rem', textAlign: 'center', color: '#4b5563' }}>
          Already have an account?{' '}
          <Link href="/account/login" style={{ color: '#0f766e', fontWeight: 600 }}>
            Sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
