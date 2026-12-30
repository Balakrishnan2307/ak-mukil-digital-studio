import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getToken, setToken } from '../lib/api';

const AppContext = createContext(null);
const CART_KEY = 'shop_cart_v2';

export function AppProvider({ children }) {
  const [settings, setSettings] = useState({
    shop_name: 'AK Mukil Digital Studio',
    phone: '+91 73057 38603',
    whatsapp: '917305738603',
    email: 'akdigitalstudio15@gmail.com',
    city: 'Trichy Sirugambur',
    address: 'Sirugambur, Tiruchirappalli (Trichy), Tamil Nadu',
    hours: 'Mon – Sat: 9:30 AM – 8:30 PM | Sun: By Appointment',
    delivery_charge: '60',
    free_delivery_above: '999',
    offer_banner: 'Festive Offer: Use code WELCOME10 for 10% OFF orders above ₹500',
  });
  const [categories, setCategories] = useState([]);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; }
  });

  const notify = useCallback((msg, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3400);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest('/api/settings');
      if (data) setSettings((p) => ({ ...p, ...data }));
    } catch {}
  }, []);

  useEffect(() => {
    refreshSettings();
    apiRequest('/api/categories').then(setCategories).catch(() => {});
    if (getToken()) {
      apiRequest('/api/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => { setToken(''); setUser(null); })
        .finally(() => setAuthLoading(false));
    } else setAuthLoading(false);
  }, [refreshSettings]);

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  const addToCart = useCallback((product, qty = 1, customisation = {}, attachment_path = '') => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id && JSON.stringify(i.customisation) === JSON.stringify(customisation) && i.attachment_path === attachment_path);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: Math.min(99, copy[idx].quantity + qty) };
        return copy;
      }
      return [...prev, { product_id: product.id, name: product.name, price: Number(product.price), image: product.image, quantity: qty, customisation, attachment_path }];
    });
    notify(`Added "${product.name}" to cart`);
    setCartOpen(true);
  }, [notify]);

  const updateCartQty = useCallback((index, delta) => {
    setCart((prev) => prev.map((it, i) => (i === index ? { ...it, quantity: it.quantity + delta } : it)).filter((it) => it.quantity > 0));
  }, []);

  const removeFromCart = useCallback((index) => setCart((prev) => prev.filter((_, i) => i !== index)), []);
  const clearCart = useCallback(() => setCart([]), []);

  const login = useCallback(async (email, password) => {
    const res = await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await apiRequest('/api/auth/register', { method: 'POST', body: payload });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch {}
    setToken('');
    setUser(null);
  }, []);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <AppContext.Provider value={{
      settings, refreshSettings, categories, user, authLoading, login, register, logout, setUser,
      cart, cartCount, cartSubtotal, cartOpen, setCartOpen, addToCart, updateCartQty, removeFromCart, clearCart, notify,
    }}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type === 'error' ? 'toast-err' : ''}`}>{t.msg}</div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
