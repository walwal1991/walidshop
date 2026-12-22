import Link from 'next/link';
import { STORE_NAME } from '@/lib/format';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <h3 className="footer-title">Shop by Category</h3>
          <ul className="footer-list">
            <li><Link href="/products?category=electronics">Electronics</Link></li>
            <li><Link href="/products?category=home-kitchen">Home &amp; Kitchen</Link></li>
            <li><Link href="/products?category=fashion">Fashion</Link></li>
            <li><Link href="/products?category=sports-outdoors">Sports &amp; Outdoors</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="footer-title">Your Account</h3>
          <ul className="footer-list">
            <li><Link href="/account/orders">Order History</Link></li>
            <li><Link href="/account/addresses">Saved Addresses</Link></li>
            <li><Link href="/cart">Shopping Cart</Link></li>
            <li><Link href="/account/login">Sign In</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="footer-title">Store Management</h3>
          <ul className="footer-list">
            <li><Link href="/admin">Admin Overview</Link></li>
            <li><Link href="/admin/products">Products &amp; Images</Link></li>
            <li><Link href="/admin/orders">Order Fulfillment</Link></li>
            <li><Link href="/admin/categories">Categories</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="footer-title">Powered By</h3>
          <ul className="footer-list">
            <li>Next.js on Vercel</li>
            <li>Express + Prisma on Render</li>
            <li>Neon PostgreSQL</li>
            <li>Cloudinary &amp; Stripe Checkout</li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {STORE_NAME}. All rights reserved.</span>
        <span>Secure payments processed by Stripe</span>
      </div>
    </footer>
  );
}
