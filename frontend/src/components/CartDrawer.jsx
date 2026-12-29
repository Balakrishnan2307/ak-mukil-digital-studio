import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../lib/api';
import { EASE_PREMIUM } from './MotionPrimitives';

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart, cartSubtotal, settings } = useApp();
  const navigate = useNavigate();
  const freeAbove = Number(settings.free_delivery_above || 999);
  const remain = Math.max(0, freeAbove - cartSubtotal);

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div className="drawer-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)}>
          <motion.aside
            className="cart-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: EASE_PREMIUM }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShoppingBag size={20} color="#0c3d43" />
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Your Cart</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close cart"><X size={18} /></button>
            </div>

            <div className="drawer-body" style={{ background: '#fff' }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '56px 16px', color: 'var(--muted)' }}>
                  <ShoppingBag size={42} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
                  <p>Your cart is empty.</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => { setCartOpen(false); navigate('/shop'); }}>Explore Shop</button>
                </div>
              ) : (
                <>
                  {remain > 0 ? (
                    <div className="alert alert-info" style={{ marginBottom: 4, fontSize: '0.82rem' }}>Add <strong>{formatINR(remain)}</strong> more for free local delivery!</div>
                  ) : (
                    <div className="alert alert-success" style={{ marginBottom: 4, fontSize: '0.82rem' }}>Unlocked <strong>Free Local Delivery</strong>!</div>
                  )}
                  {cart.map((item, idx) => (
                    <motion.div
                      key={`${item.product_id}-${idx}`}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      style={{ display: 'grid', gridTemplateColumns: '68px 1fr', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}
                    >
                      <img src={item.image} alt={item.name} style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 10 }} />
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <strong style={{ fontSize: '0.9rem', color: 'var(--brand-deep)' }}>{item.name}</strong>
                          <button type="button" onClick={() => removeFromCart(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}><Trash2 size={15} /></button>
                        </div>
                        {item.customisation?.option && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Option: {item.customisation.option}</div>
                        )}
                        <div style={{ fontSize: '0.86rem', color: 'var(--accent-deep)', fontWeight: 700, margin: '4px 0 8px' }}>{formatINR(item.price)}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => updateCartQty(idx, -1)}><Minus size={13} /></button>
                          <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => updateCartQty(idx, 1)}><Plus size={13} /></button>
                          <strong style={{ marginLeft: 'auto', fontSize: '0.9rem' }}>{formatINR(item.price * item.quantity)}</strong>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border)', background: 'var(--canvas)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, fontWeight: 700 }}>
                  <span>Subtotal</span>
                  <span style={{ fontSize: '1.18rem', color: 'var(--brand-deep)' }}>{formatINR(cartSubtotal)}</span>
                </div>
                <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => { setCartOpen(false); navigate('/checkout'); }}>
                  Proceed to Checkout <ArrowRight size={16} />
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
