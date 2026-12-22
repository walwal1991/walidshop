import { apiFetch } from './api';
import type { ProductImage } from './types';

interface SignedUploadResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  uploadUrl: string;
  maxFileSizeBytes: number;
  allowedMimeTypes: string[];
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

/**
 * Resizes and compresses large phone/camera images on the client so uploads
 * stay fast, crisp, and comfortably under Cloudinary/backend size limits.
 */
async function compressImageIfNeeded(file: File, maxDimension = 1600): Promise<Blob> {
  if (file.type === 'image/avif' || file.size <= 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads an image DIRECTLY from the browser to Cloudinary using a short-lived
 * signature from your Render backend (never routes image bytes through Vercel/Render).
 */
export async function uploadProductImageToCloudinary(
  file: File,
  altText?: string
): Promise<ProductImage> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or AVIF images are allowed.');
  }

  const processedBlob = await compressImageIfNeeded(file);
  if (processedBlob.size > 5 * 1024 * 1024) {
    throw new Error('Image is still larger than 5 MB after compression. Please pick a smaller image.');
  }

  // 1. Ask Render backend for a signed upload payload
  const signed = await apiFetch<SignedUploadResponse>('/api/uploads/sign', {
    method: 'POST',
    body: JSON.stringify({
      fileType: file.type,
      fileSizeBytes: processedBlob.size,
    }),
  });

  // 2. Upload directly to Cloudinary — DO NOT set Content-Type header manually!
  const formData = new FormData();
  formData.append('file', processedBlob, file.name);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('signature', signed.signature);
  formData.append('folder', signed.folder);

  const response = await fetch(signed.uploadUrl, {
    method: 'POST',
    body: formData,
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Cloudinary upload failed (${response.status})`);
  }

  return {
    url: payload.secure_url,
    cloudinaryPublicId: payload.public_id,
    altText: altText || file.name.replace(/\.[^.]+$/, ''),
  };
}

export async function deleteUploadedImage(publicId: string): Promise<void> {
  await apiFetch('/api/uploads', {
    method: 'DELETE',
    body: JSON.stringify({ publicId }),
  });
}
