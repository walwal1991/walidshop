import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env, allowedOrigins, isCloudinaryConfigured, isStripeConfigured } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error';
import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import categoryRoutes from './routes/categories';
import productRoutes from './routes/products';
import uploadRoutes from './routes/uploads';
import cartRoutes from './routes/cart';
import checkoutRoutes from './routes/checkout';
import orderRoutes from './routes/orders';
import addressRoutes from './routes/addresses';
import reviewRoutes from './routes/reviews';
import adminRoutes from './routes/admin';
import { stripeWebhookHandler } from './routes/webhooks';

const app = express();

// Trust Render's reverse proxy so secure cookies & IP logging behave properly
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(cookieParser());

// IMPORTANT: Mount Stripe webhook with RAW body parser BEFORE express.json()
app.post(
  '/api/webhooks/stripe',
  express.raw({ type: 'application/json' }),
  stripeWebhookHandler
);

// Parse JSON for all other routes
app.use(express.json({ limit: '1mb' }));

// Health check (also available at /health for Render)
app.use('/health', healthRoutes);
app.use('/api/health', healthRoutes);

// Core REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api', reviewRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`ShopSphere API running on http://localhost:${env.PORT}`);
  console.log(`  Store: ${env.STORE_NAME} (${env.CURRENCY.toUpperCase()})`);
  console.log(`  Allowed Origins: ${allowedOrigins.join(', ')}`);
  console.log(`  Cloudinary signed uploads: ${isCloudinaryConfigured ? 'ENABLED' : 'NOT CONFIGURED'}`);
  console.log(`  Stripe Checkout: ${isStripeConfigured ? 'ENABLED' : 'NOT CONFIGURED'}`);
});
