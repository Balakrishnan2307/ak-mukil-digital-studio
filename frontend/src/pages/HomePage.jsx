import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, MessageCircle, Star, Phone, ShieldCheck, Truck, Palette, Mail, MapPin, Clock, X, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildWhatsAppUrl, formatINR } from '../lib/api';
import { Reveal, StaggerContainer, StaggerItem, EASE_PREMIUM } from '../components/MotionPrimitives';
import CourierHeroScene from '../components/CourierHeroScene';

export default function HomePage() {
  const { settings, categories, addToCart } = useApp();
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [railIdx, setRailIdx] = useState(2);
  const [inspectItem, setInspectItem] = useState(null);
  const [inspectView, setInspectView] = useState('preview');

  useEffect(() => {
    apiRequest('/api/products').then(setProducts).catch(() => {});
    apiRequest('/api/reviews').then(setReviews).catch(() => {});
  }, []);

  const railList = products.filter((p) => p.featured).slice(0, 8);
  const activeRail = railList[railIdx] || railList[0] || products[0];

  const visibleProducts = (activeCat === 'all' ? products : products.filter((p) => p.category_slug === activeCat)).slice(0, 8);

  return (
    <>
      {/* 1. "ON THE RAIL" ACCORDION EXPAND-ON-HOVER HERO */}
      <section className="hero-rail-section">
        <div className="container">
          <div className="hero-rail-header">
            ON THE RAIL &nbsp;·&nbsp; <span>{settings.shop_name} · {settings.city}</span>
          </div>

          <div className="hero-rail-wrap">
            <div className="hero-rail-bar" aria-hidden="true" />
            <div className="hero-rail-items">
              {railList.map((item, idx) => {
                const isActive = idx === railIdx;
                return (
                  <div
                    key={item.id}
                    className={`rail-hanger-item ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setRailIdx(idx)}
                    onClick={() => {
                      if (isActive) {
                        setInspectItem(item);
                        setInspectView('preview');
                      } else {
                        setRailIdx(idx);
                      }
                    }}
                  >
                    <div className="rail-hook" aria-hidden="true" />
                    <div className="rail-card">
                      <img src={item.image} alt={item.name} />
                      <span className="rail-price-tag">{formatINR(item.price)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {activeRail && (
            <div className="hero-rail-caption">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeRail.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                >
                  <h1>{activeRail.name}</h1>
                  <div className="hero-rail-hint">
                    Hover to scan · Click to inspect · <strong>{formatINR(activeRail.price)}</strong>
                  </div>
                </motion.div>
              </AnimatePresence>
              <Link to="/shop" className="btn btn-outline btn-sm">
                Explore {settings.shop_name} <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Quick-Inspect Modal (from video) */}
      <AnimatePresence>
        {inspectItem && (
          <motion.div
            className="inspect-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setInspectItem(null)}
          >
            <button type="button" className="inspect-close" onClick={() => setInspectItem(null)}>
              Close <X size={16} />
            </button>

            <motion.div
              style={{ textAlign: 'center', maxWidth: 460, width: '100%' }}
              initial={{ scale: 0.92, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 10 }}
              transition={{ duration: 0.28, ease: EASE_PREMIUM }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inspect-img-box" style={{ margin: '0 auto 18px' }}>
                <img src={inspectItem.image} alt={inspectItem.name} />
              </div>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-deep)' }}>
                {inspectItem.category_name}
              </span>
              <h2 style={{ fontSize: '1.65rem', margin: '4px 0 6px' }}>{inspectItem.name}</h2>

              <div className="inspect-tabs">
                <button type="button" className={`inspect-tab ${inspectView === 'preview' ? 'active' : ''}`} onClick={() => setInspectView('preview')}>
                  Preview
                </button>
                <button type="button" className={`inspect-tab ${inspectView === 'details' ? 'active' : ''}`} onClick={() => setInspectView('details')}>
                  Details
                </button>
              </div>

              {inspectView === 'details' && (
                <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: 16 }}>
                  {inspectItem.description || inspectItem.short_description}
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1.25rem', color: 'var(--brand-deep)' }}>{formatINR(inspectItem.price)}</strong>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    addToCart(inspectItem, 1);
                    setInspectItem(null);
                  }}
                >
                  <ShoppingBag size={15} /> Add to Cart
                </button>
                <Link to={`/product/${inspectItem.slug}`} className="btn btn-outline btn-sm" onClick={() => setInspectItem(null)}>
                  View in the shop →
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. ANIMATED COURIER & DELIVERY LORRY STRIP */}
      <section className="section" style={{ padding: '28px 0', background: 'linear-gradient(135deg, #f8faf8 0%, #eff5f0 100%)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <CourierHeroScene />
        </div>
      </section>

      {/* 3. PRODUCTS RIGHT AT THE TOP WITH FILTER TABS */}
      <section id="top-products" className="section section-white" style={{ paddingTop: 56 }}>
        <div className="container">
          <Reveal style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Shop Now</span>
              <h2 className="section-title">Top Products &amp; Services</h2>
              <p className="section-subtitle">Pick a category below to filter instantly, customize options, or add straight to your cart.</p>
            </div>
            <Link to="/shop" className="btn btn-outline">View All ({products.length}) <ArrowRight size={16} /></Link>
          </Reveal>

          <div className="chip-row" style={{ marginBottom: 28 }}>
            <button type="button" className={`chip ${activeCat === 'all' ? 'active' : ''}`} onClick={() => setActiveCat('all')}>All</button>
            {categories.map((c) => (
              <button key={c.id} type="button" className={`chip ${activeCat === c.slug ? 'active' : ''}`} onClick={() => setActiveCat(c.slug)}>
                {c.name}
              </button>
            ))}
          </div>

          <StaggerContainer className="grid grid-4" key={`${activeCat}-${visibleProducts.length}`} stagger={0.05}>
            {visibleProducts.map((p) => (
              <StaggerItem key={p.id}>
                <div className="card" style={{ height: '100%' }}>
                  <Link to={`/product/${p.slug}`} className="card-media">
                    <img src={p.image} alt={p.name} loading="lazy" />
                    <span className={`badge ${p.stock_status === 'In Stock' ? 'badge-success' : p.stock_status === 'Low Stock' ? 'badge-gold' : 'badge-teal'}`} style={{ position: 'absolute', top: 10, right: 10 }}>
                      {p.stock_status}
                    </span>
                  </Link>
                  <div className="card-body">
                    <span style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 600 }}>{p.category_name}</span>
                    <Link to={`/product/${p.slug}`}><h3 className="card-title" style={{ fontSize: '1.04rem', marginTop: 2 }}>{p.name}</h3></Link>
                    <p className="card-text" style={{ fontSize: '0.84rem' }}>{p.short_description}</p>
                    <div className="card-footer">
                      <div>
                        <strong style={{ fontSize: '1.08rem', color: 'var(--brand-deep)' }}>{formatINR(p.price)}</strong>
                        {p.compare_price && <span style={{ fontSize: '0.78rem', color: 'var(--muted)', textDecoration: 'line-through', marginLeft: 6 }}>{formatINR(p.compare_price)}</span>}
                      </div>
                      {p.item_type === 'product' ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => addToCart(p, 1)}>Order Now</button>
                      ) : (
                        <Link to={`/product/${p.slug}`} className="btn btn-primary btn-sm">Order Now</Link>
                      )}
                    </div>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 4. SIX SHOP DEPARTMENTS */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header center">
            <span className="eyebrow">Departments</span>
            <h2 className="section-title">Explore All 6 Studio Categories</h2>
          </Reveal>
          <StaggerContainer className="grid grid-3" stagger={0.07}>
            {categories.map((cat) => (
              <StaggerItem key={cat.id}>
                <Link to={`/shop?category=${cat.slug}`} className="card" style={{ height: '100%' }}>
                  <div className="card-media">
                    <img src={cat.image} alt={cat.name} loading="lazy" />
                  </div>
                  <div className="card-body">
                    <h3 className="card-title">{cat.name}</h3>
                    <p className="card-text">{cat.description}</p>
                    <div className="card-footer">
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--brand)' }}>Browse Category</span>
                      <ArrowRight size={16} color="#0c3d43" />
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="section section-white">
        <div className="container">
          <div className="grid grid-3">
            {[
              [Palette, 'Custom Proof Review', 'We verify artwork resolution, dimensions & text before final printing and framing.'],
              [Truck, 'Delivery, Pickup & Venue', 'Choose free Trichy Sirugambur store pickup, local delivery, or on-location bridal makeup service.'],
              [ShieldCheck, 'Secure Razorpay Checkout', 'Transparent INR pricing, coupon codes, server-side verification & live order tracking.'],
            ].map(([Icon, title, desc], i) => (
              <Reveal key={title} delay={i * 0.1}>
                <div className="card" style={{ padding: 28, height: '100%' }}>
                  <div style={{ width: 52, height: 52, borderRadius: 15, background: 'var(--accent-tint)', color: 'var(--accent-deep)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    <Icon size={26} />
                  </div>
                  <h3 style={{ fontSize: '1.25rem' }}>{title}</h3>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. REVIEWS */}
      {reviews.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <Reveal className="section-header center">
              <span className="eyebrow">Customer Love</span>
              <h2 className="section-title">What Trichy Sirugambur Customers Say</h2>
            </Reveal>
            <StaggerContainer className="grid grid-3" stagger={0.1}>
              {reviews.map((r) => (
                <StaggerItem key={r.id}>
                  <div className="card" style={{ padding: 28, height: '100%' }}>
                    <div style={{ display: 'flex', gap: 3, marginBottom: 12 }}>
                      {Array.from({ length: r.rating || 5 }).map((_, i) => <Star key={i} size={16} fill="#c9963b" stroke="#c9963b" />)}
                    </div>
                    <p style={{ fontStyle: 'italic', flex: 1 }}>“{r.quote}”</p>
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                      <strong style={{ display: 'block', color: 'var(--brand-deep)' }}>{r.customer_name}</strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{r.label}</span>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* 7. REDESIGNED "NEED HELP ORDERING?" CTA CARD */}
      <section className="help-cta-section">
        <div className="container">
          <Reveal>
            <div className="help-cta-card">
              <div style={{ position: 'relative', zIndex: 1 }}>
                <span className="eyebrow" style={{ color: '#f3d9a4' }}>Need Help Ordering?</span>
                <h2 style={{ color: '#fff', fontSize: 'clamp(1.95rem, 3.4vw, 2.75rem)', marginBottom: 12 }}>
                  Talk Directly With Our Trichy Sirugambur Studio
                </h2>
                <p style={{ color: 'rgba(235,245,246,0.84)', maxWidth: 520, marginBottom: 26 }}>
                  Need help with print sizes, custom photo frames, wedding album layouts, bulk quotes, or bridal makeup dates? Reach us anytime on WhatsApp, phone, or email!
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <a href={buildWhatsAppUrl(settings.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                    <MessageCircle size={18} /> WhatsApp Now
                  </a>
                  <a href={`tel:${settings.phone}`} className="btn btn-gold">
                    <Phone size={17} /> Call Studio
                  </a>
                  <Link to="/contact" className="btn btn-outline-light">
                    Open Contact Page <ArrowRight size={16} />
                  </Link>
                </div>
              </div>

              <div className="help-cta-info-box">
                <a href={`tel:${settings.phone}`} className="help-cta-row">
                  <span className="help-cta-icon"><Phone size={18} /></span>
                  <div>
                    <small style={{ display: 'block', color: 'rgba(235,245,246,0.72)', fontSize: '0.72rem' }}>Phone &amp; WhatsApp</small>
                    <strong style={{ color: '#fff', fontSize: '0.96rem' }}>{settings.phone}</strong>
                  </div>
                </a>
                <a href={`mailto:${settings.email}`} className="help-cta-row">
                  <span className="help-cta-icon"><Mail size={18} /></span>
                  <div>
                    <small style={{ display: 'block', color: 'rgba(235,245,246,0.72)', fontSize: '0.72rem' }}>Email Support</small>
                    <strong style={{ color: '#fff', fontSize: '0.92rem', wordBreak: 'break-all' }}>{settings.email}</strong>
                  </div>
                </a>
                <div className="help-cta-row">
                  <span className="help-cta-icon"><MapPin size={18} /></span>
                  <div>
                    <small style={{ display: 'block', color: 'rgba(235,245,246,0.72)', fontSize: '0.72rem' }}>Studio Location</small>
                    <strong style={{ color: '#fff', fontSize: '0.9rem' }}>{settings.city}</strong>
                  </div>
                </div>
                <div className="help-cta-row">
                  <span className="help-cta-icon"><Clock size={18} /></span>
                  <div>
                    <small style={{ display: 'block', color: 'rgba(235,245,246,0.72)', fontSize: '0.72rem' }}>Working Hours</small>
                    <strong style={{ color: '#fff', fontSize: '0.86rem' }}>{settings.hours}</strong>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
