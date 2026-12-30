import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, MessageCircle, Star, Phone, ShieldCheck, Truck, Palette, Plus, Mail, MapPin, Clock, X, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildWhatsAppUrl, formatINR } from '../lib/api';
import { Reveal, StaggerContainer, StaggerItem, MarqueeStrip, EASE_PREMIUM } from '../components/MotionPrimitives';

const COVERFLOW_WORDS = ['Frames', 'Albums', 'Printing', 'Bridal', 'Gifts', 'Studio'];

export default function HomePage() {
  const { settings, categories, addToCart } = useApp();
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [spotIdx, setSpotIdx] = useState(0);
  const [lookOpen, setLookOpen] = useState(false);

  useEffect(() => {
    apiRequest('/api/products').then(setProducts).catch(() => {});
    apiRequest('/api/reviews').then(setReviews).catch(() => {});
  }, []);

  const spotlightList = products.filter((p) => p.featured).slice(0, 6);
  const currentSpot = spotlightList[spotIdx] || products[0];

  useEffect(() => {
    if (spotlightList.length < 2 || lookOpen) return;
    const t = setInterval(() => setSpotIdx((i) => (i + 1) % spotlightList.length), 3800);
    return () => clearInterval(t);
  }, [spotlightList.length, lookOpen]);

  const bgWord = COVERFLOW_WORDS[spotIdx % COVERFLOW_WORDS.length];
  const collectionItems = currentSpot
    ? products.filter((p) => p.category_slug === currentSpot.category_slug).slice(0, 3)
    : [];
  const bundleTotal = collectionItems.reduce((s, p) => s + Number(p.price || 0), 0);

  const visibleProducts = (activeCat === 'all' ? products : products.filter((p) => p.category_slug === activeCat)).slice(0, 8);

  return (
    <>
      {/* 1. 3D DEPTH-OF-FIELD COVERFLOW HERO (INSPIRED BY REFERENCE VIDEO) */}
      <section className="hero-coverflow">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${spotIdx}-${bgWord}`}
            className="hero-coverflow-word"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.55, ease: EASE_PREMIUM }}
          >
            {bgWord}
          </motion.div>
        </AnimatePresence>

        {/* 3D Coverflow Lineup */}
        <div className="hero-coverflow-stage">
          {spotlightList.map((item, idx) => {
            const n = spotlightList.length;
            let offset = idx - spotIdx;
            if (offset > n / 2) offset -= n;
            if (offset < -n / 2) offset += n;
            const abs = Math.abs(offset);
            if (abs > 2) return null;

            const isCenter = offset === 0;
            const x = offset * 210;
            const scale = isCenter ? 1.06 : abs === 1 ? 0.82 : 0.66;
            const opacity = isCenter ? 1 : abs === 1 ? 0.86 : 0.52;
            const blur = isCenter ? 0 : abs === 1 ? 2 : 4;

            return (
              <motion.div
                key={item.id}
                className="coverflow-card"
                animate={{
                  x,
                  scale,
                  opacity,
                  filter: `blur(${blur}px)`,
                  zIndex: 10 - abs,
                }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                onClick={() => {
                  if (isCenter) setLookOpen(true);
                  else setSpotIdx(idx);
                }}
              >
                <img src={item.image} alt={item.name} />
                {isCenter && (
                  <div className="coverflow-card-cap">
                    <div>
                      <strong>{item.name}</strong>
                      <span>{formatINR(item.price)} · Tap to explore</span>
                    </div>
                    <Plus size={18} />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Bottom-left tagline + Bottom-center thumbnail dock */}
        <div className="container hero-coverflow-bottom">
          <div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', margin: '0 0 4px' }}>
              Six crafts, one studio.
            </h1>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
              {settings.shop_name} · {settings.city} — Click the center card to shop the collection.
            </p>
          </div>

          {spotlightList.length > 1 && (
            <div className="hero-thumb-dock">
              <button
                type="button"
                className="hero-dock-arrow"
                aria-label="Previous"
                onClick={() => setSpotIdx((i) => (i - 1 + spotlightList.length) % spotlightList.length)}
              >
                <ArrowLeft size={16} />
              </button>
              {spotlightList.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.name}
                  className={`hero-thumb-btn ${idx === spotIdx ? 'active' : ''}`}
                  onClick={() => setSpotIdx(idx)}
                >
                  <img src={item.image} alt={item.name} />
                </button>
              ))}
              <button
                type="button"
                className="hero-dock-arrow"
                aria-label="Next"
                onClick={() => setSpotIdx((i) => (i + 1) % spotlightList.length)}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Interactive "In This Collection" Split Modal (from video) */}
      <AnimatePresence>
        {lookOpen && currentSpot && (
          <motion.div
            className="look-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLookOpen(false)}
          >
            <motion.div
              className="look-modal"
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              transition={{ duration: 0.32, ease: EASE_PREMIUM }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="look-left">
                <img src={currentSpot.image} alt={currentSpot.name} />
              </div>
              <div className="look-right">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <div>
                    <h3 style={{ color: '#fff', margin: 0, fontSize: '1.35rem' }}>In this collection</h3>
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.65)' }}>
                      {currentSpot.category_name} · {collectionItems.length} item(s)
                    </span>
                  </div>
                  <button
                    type="button"
                    className="look-add-circle"
                    onClick={() => setLookOpen(false)}
                    aria-label="Close"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div style={{ display: 'grid', gap: 10, flex: 1 }}>
                  {collectionItems.map((it) => (
                    <div key={it.id} className="look-item-row">
                      <img src={it.image} alt={it.name} />
                      <div>
                        <Link
                          to={`/product/${it.slug}`}
                          style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem', display: 'block' }}
                          onClick={() => setLookOpen(false)}
                        >
                          {it.name}
                        </Link>
                        <span style={{ fontSize: '0.8rem', color: '#f3d9a4', fontWeight: 700 }}>{formatINR(it.price)}</span>
                      </div>
                      <button
                        type="button"
                        className="look-add-circle"
                        title="Add to Cart"
                        onClick={() => addToCart(it, 1)}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: 16, marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-gold"
                    style={{ flex: 1 }}
                    onClick={() => {
                      collectionItems.forEach((it) => addToCart(it, 1));
                      setLookOpen(false);
                    }}
                  >
                    <ShoppingBag size={16} /> Add Full Set · {formatINR(bundleTotal)}
                  </button>
                  <Link
                    to={`/product/${currentSpot.slug}`}
                    className="btn btn-outline-light btn-sm"
                    onClick={() => setLookOpen(false)}
                  >
                    Details
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. SLIM ANIMATED TICKER */}
      <MarqueeStrip
        items={[
          'Use Code WELCOME10 for 10% OFF',
          'Printing Services',
          'Flex & Banner',
          'Wedding Makeup',
          'Custom Photo Frames',
          'Album Designing',
          'Fancy Store & Gifts',
          'Free Local Pickup in Trichy Sirugambur',
        ]}
      />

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
