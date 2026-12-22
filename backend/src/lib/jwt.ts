import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';

export const AUTH_COOKIE_NAME = 'shopsphere_token';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: Role;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
}

export function getAuthCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    // Lax works reliably when proxied via Next.js rewrites on the same domain;
    // switch to 'none' only if calling Render cross-origin directly over HTTPS.
    sameSite: (isProd ? 'lax' : 'lax') as 'lax' | 'none',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}
