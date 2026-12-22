'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_THRESHOLD_CENTS } from '@/lib/format';
import type { CartItemView, CartSummary, Category, Product, User } from '@/lib/types';
import { DEMO_CATEGORIES } from '@/lib/demoData';

const GUEST_CART_KEY = 'shopsphere_guest_cart_v1';

interface GuestCartEntry {
  productId: string;
  quantity: number;
  product: Product;
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  categories: Category[];
  cartItems: CartItemView[];
  cartSummary: CartSummary;
  apiOnline: boolean;
  toast: string | null;
  showToast: (message: string) => void;
  refreshAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateCartQty: (itemIdOrProductId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemIdOrProductId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
}

const emptySummary: CartSummary = {
  itemCount: 0,
  subtotalCents: 0,
  shippingCents: 0,
  freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
  totalCents: 0,
  currency: 'usd',
};

const StoreContext = createContext<StoreContextValue | null>(null);

function loadGuestCart(): GuestCartEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCart(entries: GuestCartEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

function computeGuestState(entries: GuestCartEntry[]): { items: CartItemView[]; summary: CartSummary } {
  let subtotalCents = 0;
  let itemCount = 0;
  const items: CartItemView[] = entries.map((entry) => {
    const lineTotalCents = entry.product.priceCents * entry.quantity;
    subtotalCents += lineTotalCents;
    itemCount += entry.quantity;
    return {
      id: entry.productId,
      productId: entry.productId,
      quantity: entry.quantity,
      lineTotalCents,
      product: entry.product,
    };
  });
  const shippingCents =
    subtotalCents <= 0 ? 0 : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;

  return {
    items,
    summary: {
      itemCount,
      subtotalCents,
      shippingCents,
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      totalCents: subtotalCents + shippingCents,
      currency: 'usd',
    },
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [cartItems, setCartItems] = useState<CartItemView[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(emptySummary);
  const [apiOnline, setApiOnline] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<{ items: CartItemView[]; summary: CartSummary }>('/api/cart');
      setCartItems(data.items);
      setCartSummary(data.summary);
    } catch {
      const guest = computeGuestState(loadGuestCart());
      setCartItems(guest.items);
      setCartSummary(guest.summary);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/me');
      setUser(data.user);
      setApiOnline(true);
      await refreshCart();
    } catch (err) {
      setUser(null);
      const guest = computeGuestState(loadGuestCart());
      setCartItems(guest.items);
      setCartSummary(guest.summary);
      if (err instanceof TypeError) {
        setApiOnline(false);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [refreshCart]);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/api/categories')
      .then((res) => {
        if (res.categories.length > 0) setCategories(res.categories);
        setApiOnline(true);
      })
      .catch(() => {
        setApiOnline(false);
        setCategories(DEMO_CATEGORIES);
      });

    void refreshAuth();
  }, [refreshAuth]);

  const mergeGuestCartIntoAccount = useCallback(async () => {
    const guestEntries = loadGuestCart();
    if (guestEntries.length > 0) {
      try {
        const res = await apiFetch<{ items: CartItemView[]; summary: CartSummary }>('/api/cart/merge', {
          method: 'POST',
          body: JSON.stringify({
            items: guestEntries.map((g) => ({ productId: g.productId, quantity: g.quantity })),
          }),
        });
        saveGuestCart([]);
        setCartItems(res.items);
        setCartSummary(res.summary);
        return;
      } catch {
        // Fallback to refreshing server cart
      }
    }
    await refreshCart();
  }, [refreshCart]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      setApiOnline(true);
      await mergeGuestCartIntoAccount();
      showToast(`Welcome back, ${res.user.name}!`);
      return res.user;
    },
    [mergeGuestCartIntoAccount, showToast]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await apiFetch<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setUser(res.user);
      setApiOnline(true);
      await mergeGuestCartIntoAccount();
      showToast(`Account created — welcome, ${res.user.name}!`);
      return res.user;
    },
    [mergeGuestCartIntoAccount, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setUser(null);
    const guest = computeGuestState(loadGuestCart());
    setCartItems(guest.items);
    setCartSummary(guest.summary);
    showToast('Signed out.');
  }, [showToast]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (user) {
        const res = await apiFetch<{ items: CartItemView[]; summary: CartSummary }>('/api/cart/items', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, quantity }),
        });
        setCartItems(res.items);
        setCartSummary(res.summary);
      } else {
        const entries = loadGuestCart();
        const existing = entries.find((e) => e.productId === product.id);
        if (existing) {
          existing.quantity = Math.min(product.stockQty || 99, existing.quantity + quantity);
        } else {
          entries.push({ productId: product.id, quantity: Math.min(product.stockQty || 99, quantity), product });
        }
        saveGuestCart(entries);
        const guest = computeGuestState(entries);
        setCartItems(guest.items);
        setCartSummary(guest.summary);
      }
      showToast(`Added "${product.title.slice(0, 32)}${product.title.length > 32 ? '…' : ''}" to cart`);
    },
    [user, showToast]
  );

  const updateCartQty = useCallback(
    async (itemIdOrProductId: string, quantity: number) => {
      if (user) {
        const res = await apiFetch<{ items: CartItemView[]; summary: CartSummary }>(
          `/api/cart/items/${itemIdOrProductId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ quantity }),
          }
        );
        setCartItems(res.items);
        setCartSummary(res.summary);
      } else {
        let entries = loadGuestCart();
        if (quantity <= 0) {
          entries = entries.filter((e) => e.productId !== itemIdOrProductId);
        } else {
          entries = entries.map((e) =>
            e.productId === itemIdOrProductId
              ? { ...e, quantity: Math.min(e.product.stockQty || 99, quantity) }
              : e
          );
        }
        saveGuestCart(entries);
        const guest = computeGuestState(entries);
        setCartItems(guest.items);
        setCartSummary(guest.summary);
      }
    },
    [user]
  );

  const removeFromCart = useCallback(
    async (itemIdOrProductId: string) => {
      if (user) {
        const res = await apiFetch<{ items: CartItemView[]; summary: CartSummary }>(
          `/api/cart/items/${itemIdOrProductId}`,
          { method: 'DELETE' }
        );
        setCartItems(res.items);
        setCartSummary(res.summary);
      } else {
        const entries = loadGuestCart().filter((e) => e.productId !== itemIdOrProductId);
        saveGuestCart(entries);
        const guest = computeGuestState(entries);
        setCartItems(guest.items);
        setCartSummary(guest.summary);
      }
      showToast('Item removed from cart.');
    },
    [user, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        categories,
        cartItems,
        cartSummary,
        apiOnline,
        toast,
        showToast,
        refreshAuth,
        login,
        register,
        logout,
        addToCart,
        updateCartQty,
        removeFromCart,
        refreshCart,
      }}
    >
      {children}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
