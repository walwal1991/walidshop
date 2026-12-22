'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';
import type { ProductImage } from '@/lib/types';
import { deleteUploadedImage, uploadProductImageToCloudinary } from '@/lib/imageUpload';

interface ImageUploaderProps {
  images: ProductImage[];
  onChange: (next: ProductImage[]) => void;
  productTitle?: string;
}

/**
 * Multi-image uploader using backend-signed direct Cloudinary uploads.
 * Resizes images client-side before upload to avoid size/timeout errors.
 */
export function ImageUploader({ images, onChange, productTitle }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);

    const added: ProductImage[] = [];
    try {
      for (const file of Array.from(fileList)) {
        const uploaded = await uploadProductImageToCloudinary(file, productTitle);
        added.push(uploaded);
      }
      onChange([...images, ...added]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Upload failed. Check your Cloudinary backend environment variables.'
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleRemove(idx: number) {
    const target = images[idx];
    const next = images.filter((_, i) => i !== idx);
    onChange(next);
    if (target?.cloudinaryPublicId) {
      try {
        await deleteUploadedImage(target.cloudinaryPublicId);
      } catch {
        // Non-blocking cleanup failure
      }
    }
  }

  function handleAddManualUrl() {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setError('Please enter a valid https:// image URL.');
        return;
      }
      setError(null);
      onChange([...images, { url: trimmed, altText: productTitle || 'Product image' }]);
      setManualUrl('');
    } catch {
      setError('Invalid image URL.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        className="dropzone"
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          hidden
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <UploadCloud size={26} color="#0f766e" style={{ margin: '0 auto 6px' }} />
        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
          {uploading ? 'Uploading directly to Cloudinary…' : 'Click or drag product images here'}
        </div>
        <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: 2 }}>
          JPG, PNG, WebP or AVIF • Auto-resized client-side (max 1600px, 5 MB)
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="url"
          className="input"
          placeholder="Or paste an existing https:// image URL"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
        />
        <button type="button" className="btn btn-outline btn-sm" onClick={handleAddManualUrl}>
          Add URL
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {images.length > 0 && (
        <div className="upload-grid">
          {images.map((img, idx) => (
            <div key={`${img.url}-${idx}`} className="upload-thumb">
              <img src={img.url} alt={img.altText || `Image ${idx + 1}`} />
              <button
                type="button"
                className="upload-remove-btn"
                aria-label="Remove image"
                onClick={() => void handleRemove(idx)}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
