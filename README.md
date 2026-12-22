# ShopSphere — Full-Stack Amazon-Style Store

A complete, production-ready e-commerce starter built for **Vercel** (frontend + domain), **Render** (Express API), **Neon PostgreSQL** (Prisma ORM), **Cloudinary** (signed direct image uploads), and **Stripe Checkout**.

---

## Architecture

- `/frontend` — **Next.js (App Router)** + TypeScript + Vanilla CSS → deploy to **Vercel** (`Root Directory: frontend`)
- `/backend` — **Node.js + Express 5 + TypeScript + Prisma** → deploy to **Render** (`Root Directory: backend`)
- **Database** — **Neon PostgreSQL** (free tier does not expire)
- **Image Uploads** — **Cloudinary** backend-signed direct uploads (browser uploads straight to Cloudinary, bypassing Vercel's 4.5 MB limit & Render's ephemeral disk/RAM limits)
- **Payments** — **Stripe Checkout** with raw-body webhook verification

---

## Quick Start (Local Development)

### 1. Backend (`/backend`)
```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL (from Neon), JWT_SECRET, Cloudinary, and Stripe keys
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```
API runs at `http://localhost:4000` (health check: `http://localhost:4000/health`).

### 2. Frontend (`/frontend`)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000`.

Default seeded admin account (change immediately in production!):
- Email: `admin@shopsphere.local`
- Password: `ChangeMe123!`

---

## How Cloudinary Image Uploads Work (No More Upload Errors!)

1. Admin chooses image(s) in **Admin → Products**.
2. Browser resizes/compresses the image client-side (max `1600px` wide) to stay well under `5 MB`.
3. Browser calls `POST /api/uploads/sign` (admin cookie required).
4. Express signs `{ timestamp, folder }` with `CLOUDINARY_API_SECRET` (kept strictly server-side).
5. Browser uploads `FormData` directly to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` **without manually setting `Content-Type`**.
6. Returned `{ secure_url, public_id }` is saved in Neon PostgreSQL.
7. Deleting an image or product automatically removes the file from Cloudinary too.

Make sure `res.cloudinary.com` is listed in `frontend/next.config.ts` under `images.remotePatterns` (already configured!).

---

## Deployment Checklist (Neon → Render → Vercel)

### 1. Database (Neon)
1. Create a free PostgreSQL project at [neon.tech](https://neon.tech).
2. Copy both the **Pooled** connection string (`DATABASE_URL`) and **Direct** connection string (`DIRECT_URL`).
3. From `backend/`, run:
   ```bash
   npx prisma migrate deploy
   npm run prisma:seed
   ```

### 2. Backend (Render)
1. Push this repo to GitHub.
2. In [render.com](https://render.com), create a **Web Service** (or import `render.yaml`):
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Add all environment variables from `backend/.env.example`.
4. Copy your Render URL (e.g., `https://shopsphere-api.onrender.com`).

> Note: Render free web services spin down after 15 min of inactivity (~1 min cold start). Upgrade to a paid instance (\$7/mo) when launching to real shoppers.

### 3. Frontend (Vercel + Domain)
1. In [vercel.com](https://vercel.com), import the same GitHub repo:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Next.js
2. Add environment variable:
   - `BACKEND_ORIGIN=https://shopsphere-api.onrender.com`
   - `NEXT_PUBLIC_STORE_NAME=ShopSphere`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`
3. Deploy and attach your **Vercel domain**.
4. Update `FRONTEND_URL` on Render to your exact Vercel domain (e.g., `https://yourdomain.com`).

### 4. Stripe Webhook
1. In Stripe Dashboard → **Developers → Webhooks**, add endpoint:
   `https://shopsphere-api.onrender.com/api/webhooks/stripe`
2. Listen for `checkout.session.completed` and `checkout.session.expired`.
3. Copy the signing secret (`whsec_...`) to `STRIPE_WEBHOOK_SECRET` on Render.
