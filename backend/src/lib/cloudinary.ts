import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from '../config/env';

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface SignedUploadParams {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  uploadUrl: string;
}

/**
 * Generates short-lived signed upload parameters so the browser can upload
 * images directly to Cloudinary without routing file bytes through Render/Vercel.
 */
export function createSignedUploadParams(subfolder?: string): SignedUploadParams {
  if (!isCloudinaryConfigured) {
    throw new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  const timestamp = Math.round(Date.now() / 1000);
  const safeSubfolder = subfolder?.replace(/[^a-zA-Z0-9_-]/g, '');
  const folder = safeSubfolder ? `${env.CLOUDINARY_FOLDER}/${safeSubfolder}` : env.CLOUDINARY_FOLDER;

  const paramsToSign = {
    timestamp,
    folder,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.CLOUDINARY_API_SECRET
  );

  return {
    timestamp,
    signature,
    apiKey: env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
  };
}

/**
 * Checks whether an image URL belongs to our configured Cloudinary cloud
 * (or allows standard HTTPS URLs when Cloudinary is not configured yet).
 */
export function isAllowedProductImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (isCloudinaryConfigured && parsed.hostname === 'res.cloudinary.com') {
      return parsed.pathname.startsWith(`/${env.CLOUDINARY_CLOUD_NAME}/`);
    }
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!isCloudinaryConfigured || !publicId) {
    return;
  }
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}

export { cloudinary };
