import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../middleware/auth';
import {
  createSignedUploadParams,
  deleteCloudinaryImage,
} from '../lib/cloudinary';
import { env, isCloudinaryConfigured } from '../config/env';
import { HttpError } from '../middleware/error';

const router = Router();

const signSchema = z.object({
  subfolder: z.string().max(40).optional(),
  fileType: z
    .enum(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
    .optional(),
  fileSizeBytes: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024, 'Image must be 5 MB or smaller')
    .optional(),
});

/**
 * POST /api/uploads/sign
 * Returns short-lived signed params for direct browser -> Cloudinary upload.
 * Keeps CLOUDINARY_API_SECRET safely on the Render backend and avoids
 * Vercel/Render body-size and RAM limits.
 */
router.post('/sign', requireAdmin, (req, res) => {
  if (!isCloudinaryConfigured) {
    throw new HttpError(
      503,
      'Cloudinary is not configured on the backend yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your .env / Render settings.'
    );
  }

  const input = signSchema.parse(req.body ?? {});
  const signed = createSignedUploadParams(input.subfolder);
  res.json({
    ...signed,
    maxFileSizeBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  });
});

/**
 * DELETE /api/uploads
 * Deletes an uploaded image from Cloudinary (prevents orphaned files).
 */
router.delete('/', requireAdmin, async (req, res) => {
  const schema = z.object({
    publicId: z.string().min(1),
  });
  const { publicId } = schema.parse(req.body);

  // Restrict deletion strictly to this store's Cloudinary folder prefix
  if (!publicId.startsWith(`${env.CLOUDINARY_FOLDER}/`)) {
    throw new HttpError(400, 'Invalid Cloudinary publicId for this store.');
  }

  await deleteCloudinaryImage(publicId);
  res.json({ ok: true });
});

export default router;
