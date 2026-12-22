'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/StoreProvider';
import { ImageUploader } from '@/components/ImageUploader';
import { formatMoney } from '@/lib/format';
import type { Product, ProductImage } from '@/lib/types';

export default function AdminProductsPage() {
  const { categories, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [compareAt, setCompareAt] = useState('');
  const [stockQty, setStockQty] = useState('20');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    const res = await apiFetch<{ products: Product[] }>('/api/admin/products');
    setProducts(res.products);
  }, []);

  useEffect(() => {
    loadProducts().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'));
  }, [loadProducts]);

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setBrand('');
    setPrice('');
    setCompareAt('');
    setStockQty('20');
    setDescription('');
    setIsFeatured(false);
    setImages([]);
    setError(null);
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setTitle(p.title);
    setCategoryId(p.categoryId);
    setBrand(p.brand || '');
    setPrice((p.priceCents / 100).toFixed(2));
    setCompareAt(p.compareAtCents ? (p.compareAtCents / 100).toFixed(2) : '');
    setStockQty(String(p.stockQty));
    setDescription(p.description);
    setIsFeatured(p.isFeatured);
    setImages(p.images || []);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const priceCents = Math.round(Number(price) * 100);
    if (!Number.isFinite(priceCents) || priceCents <= 0) {
      setError('Enter a valid price greater than 0.');
      return;
    }

    const payload = {
      categoryId,
      title: title.trim(),
      brand: brand.trim() || null,
      description: description.trim(),
      priceCents,
      compareAtCents: compareAt ? Math.round(Number(compareAt) * 100) : null,
      stockQty: Math.max(0, Number(stockQty) || 0),
      isFeatured,
      isActive: true,
      images: images.map((img, idx) => ({
        url: img.url,
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        altText: img.altText ?? title.trim(),
        sortOrder: idx,
      })),
    };

    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/products/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Product updated!');
      } else {
        await apiFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created!');
      }
      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this product and clean up its Cloudinary images?')) return;
    try {
      await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
      showToast('Product deleted.');
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Products &amp; Images</h1>

      <form className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h2>
          {editingId && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Product Title</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label>Category</label>
            <select className="select" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Brand (optional)</label>
            <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </div>
          <div className="field">
            <label>Stock Quantity</label>
            <input type="number" min="0" className="input" required value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Price (USD)</label>
            <input type="number" step="0.01" min="0.01" className="input" required value={price} onChange={(e) => setPrice(e.target.value)} placeholder="49.99" />
          </div>
          <div className="field">
            <label>Compare-At Price (optional)</label>
            <input type="number" step="0.01" min="0" className="input" value={compareAt} onChange={(e) => setCompareAt(e.target.value)} placeholder="69.99" />
          </div>
        </div>

        <div className="field">
          <label>Description</label>
          <textarea className="textarea" required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="field">
          <label>Product Images (Direct Signed Cloudinary Upload)</label>
          <ImageUploader images={images} onChange={setImages} productTitle={title} />
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
          <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
          Show in Featured Deals on Home Page
        </label>

        {error && <div className="alert alert-error">{error}</div>}

        <button type="submit" className="btn btn-accent" disabled={saving} style={{ alignSelf: 'start' }}>
          {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Product'}
        </button>
      </form>

      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>All Products ({products.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {p.images?.[0]?.url && (
                        <img
                          src={p.images[0].url}
                          alt={p.title}
                          style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 6 }}
                        />
                      )}
                      <div>
                        <strong>{p.title}</strong>
                        {p.isFeatured && <span className="badge badge-paid" style={{ marginLeft: 6 }}>Featured</span>}
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name}</td>
                  <td>{formatMoney(p.priceCents)}</td>
                  <td>{p.stockQty}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(p)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDelete(p.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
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
