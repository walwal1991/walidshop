'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import type { Category } from '@/lib/types';

export default function AdminCategoriesPage() {
  const { showToast } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<{ categories: Category[] }>('/api/categories');
    setCategories(res.categories);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), imageUrl: imageUrl.trim() || null }),
      });
      setName('');
      setImageUrl('');
      showToast('Category added!');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add category.');
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await apiFetch(`/api/categories/${id}`, { method: 'DELETE' });
      showToast('Category deleted.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete category.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Categories</h1>

      <form className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleCreate}>
        <h2 style={{ margin: 0, fontSize: '1.08rem' }}>Add Category</h2>
        <div className="form-grid-2">
          <input className="input" required placeholder="Category name (e.g. Gaming)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" type="url" placeholder="Cover image URL (optional)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button type="submit" className="btn btn-accent" style={{ alignSelf: 'start' }}>+ Add Category</button>
      </form>

      <div className="card" style={{ padding: 18 }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Products</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td><strong>{cat.name}</strong></td>
                  <td><code>{cat.slug}</code></td>
                  <td>{cat.productCount ?? 0}</td>
                  <td>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDelete(cat.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
