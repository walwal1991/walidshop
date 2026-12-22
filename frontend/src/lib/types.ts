export interface User {
  id: string;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  parentId?: string | null;
  productCount?: number;
}

export interface ProductImage {
  id?: string;
  url: string;
  cloudinaryPublicId?: string | null;
  altText?: string | null;
  sortOrder?: number;
}

export interface Review {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

export interface Product {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  brand?: string | null;
  sku?: string | null;
  priceCents: number;
  compareAtCents?: number | null;
  stockQty: number;
  ratingAvg: number;
  reviewCount: number;
  isFeatured: boolean;
  isActive: boolean;
  specsJson?: Record<string, string> | null;
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  images: ProductImage[];
  reviews?: Review[];
}

export interface CartItemView {
  id: string;
  productId: string;
  quantity: number;
  lineTotalCents: number;
  product: Product;
}

export interface CartSummary {
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  freeShippingThresholdCents: number;
  totalCents: number;
  currency: string;
}

export interface ShippingAddress {
  id?: string;
  label?: string;
  fullName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string | null;
  isDefault?: boolean;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  titleSnapshot: string;
  imageUrlSnapshot?: string | null;
  unitPriceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  currency: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  trackingNumber?: string | null;
  shippingAddressJson: ShippingAddress;
  createdAt: string;
  items: OrderItem[];
  user?: {
    id?: string;
    name: string;
    email: string;
  };
}
