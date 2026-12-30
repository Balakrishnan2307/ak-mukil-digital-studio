import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, MessageCircle, Star, Phone, ShieldCheck, Truck, Palette, Mail, MapPin, Clock, Instagram, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildWhatsAppUrl, formatINR } from '../lib/api';
import { Reveal, StaggerContainer, StaggerItem, EASE_PREMIUM } from '../components/MotionPrimitives';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

export default function HomePage() {
  const { settings, categories, addToCart } = useApp();
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [slideIdx, setSlideIdx] = useState(0);

  const HERO_SLIDES = [
    { badge: 'WELCOME10 · 10% OFF', title: 'Custom Printing, Banners & Digital Studio', desc: 'Visiting cards, flex banners, invitations & studio prints delivered fast across Tamil Nadu.', img: '/images/hero-studio.jpg', cta: '/shop?category=printing-services' },
    { badge: 'BESTSELLERS', title: 'Handcrafted Photo Frames & Wall Art', desc: 'Premium wooden, matte black & antique gold frames with custom photo printing.', img: '/images/photo-frames.jpg', cta: '/shop?category=photo-frames' },
    { badge: 'BRIDAL & EVENTS', title: 'Wedding Albums & Bridal Makeup', desc: 'Luxury lay-flat wedding albums and professional bridal makeup artistry in Trichy Sirugambur.', img: '/images/wedding-makeup.jpg', cta: '/shop?category=wedding-makeup' },
  ];

  useEffect(() => {
    apiRequest('/api/products').then(setProducts).catch(() => {});
    apiRequest('/api/reviews').then(setReviews).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setSlideIdx((p) => (p + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);

  const visibleProducts = products
    .filter((p) => activeCat === 'all' || p.category_slug === activeCat)
    .filter((p) => !searchQuery.trim() || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || (p.short_description || '').toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    })
    .slice(0, 8);

  return (
    <>
      {/* 1. E-COMMERCE HERO SLIDER */}
      <section style={{ background: '#072722', color: '#fff', position: 'relative' }}>
        <div className="container" style={{ padding: '42px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32, alignItems: 'center' }}>
          <div>
            <span style={{ display: 'inline-block', padding: '5px 12px', borderRadius: 999, background: 'rgba(230,213,154,0.16)', color: '#e6d59a', fontSize: '0.76rem', fontWeight: 700, marginBottom: 14 }}>{HERO_SLIDES[slideIdx].badge}</span>
            <h1 style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.75rem)', lineHeight: 1.15, fontWeight: 800, margin: '0 0 14px', color: '#fff' }}>{HERO_SLIDES[slideIdx].title}</h1>
            <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.82)', lineHeight: 1.6, margin: '0 0 24px', maxWidth: 520 }}>{HERO_SLIDES[slideIdx].desc}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to={HERO_SLIDES[slideIdx].cta} className="btn btn-primary" style={{ background: '#e6d59a', color: '#072722' }}>Shop Now <ArrowRight size={17} /></Link>
              <a href={buildWhatsAppUrl(settings.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-whatsapp"><MessageCircle size={17} /> WhatsApp Order</a>
            </div>
          </div>
          <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', height: 320, background: '#0b352e', boxShadow: '0 18px 36px rgba(0,0,0,0.3)' }}>
            <img src={HERO_SLIDES[slideIdx].img} alt={HERO_SLIDES[slideIdx].title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <button type="button" aria-label="Previous slide" onClick={() => setSlideIdx((p) => (p - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.55)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Next slide" onClick={() => setSlideIdx((p) => (p + 1) % HERO_SLIDES.length)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.55)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><ChevronRight size={18} /></button>
            <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8 }}>
              {HERO_SLIDES.map((_, idx) => (
                <button key={idx} type="button" aria-label={`Slide ${idx + 1}`} onClick={() => setSlideIdx(idx)} style={{ width: idx === slideIdx ? 22 : 8, height: 8, borderRadius: 999, border: 'none', background: idx === slideIdx ? '#e6d59a' : 'rgba(255,255,255,0.5)', cursor: 'pointer', transition: 'all 0.2s' }} />
              ))}
            </div>
          </div>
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

      {/* 4. INSTAGRAM POSTS SHOWCASE */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header center">
            <span className="eyebrow"><Instagram size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Instagram</span>
            <h2 className="section-title">Latest from Our Instagram</h2>
            <p className="section-subtitle">Follow <strong>@_ak_fashion_digital_studio_</strong> for our latest printing works, custom frames, bridal makeovers &amp; studio reels.</p>
          </Reveal>
          <StaggerContainer className="grid grid-3" stagger={0.07}>
            {[
              { img: '/images/categories/custom-photo-frames.jpg', caption: 'Custom Wooden & LED Photo Frames crafted with love at Trichy Sirugambur.', likes: '148', tag: 'Photo Frames' },
              { img: '/images/categories/wedding-makeup.jpg', caption: 'Bridal & Reception Makeup look — booking open for upcoming wedding season!', likes: '215', tag: 'Bridal Makeup' },
              { img: '/images/categories/printing-services.jpg', caption: 'High-resolution Flex, Banner & Invitation Printing with same-day dispatch.', likes: '132', tag: 'Printing Studio' },
            ].map((post, i) => (
              <StaggerItem key={i}>
                <a href="https://www.instagram.com/_ak_fashion_digital_studio_?avpt=MW9lODkyejB3Z2xnOQ==" target="_blank" rel="noreferrer" className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <div className="card-media">
                    <img src={post.img} alt={post.tag} loading="lazy" />
                    <span className="badge badge-teal" style={{ position: 'absolute', top: 10, left: 10 }}><Instagram size={12} style={{ marginRight: 4 }} /> {post.tag}</span>
                  </div>
                  <div className="card-body">
                    <p className="card-text" style={{ fontSize: '0.88rem', color: 'var(--ink)' }}>{post.caption}</p>
                    <div className="card-footer">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: '#e11d48' }}><Heart size={14} fill="#e11d48" /> {post.likes} likes</span>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand)' }}>View on Instagram →</span>
                    </div>
                  </div>
                </a>
              </StaggerItem>
            ))}
          </StaggerContainer>
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <a href="https://www.instagram.com/_ak_fashion_digital_studio_?avpt=MW9lODkyejB3Z2xnOQ==" target="_blank" rel="noreferrer" className="btn btn-primary"><Instagram size={17} /> Follow @_ak_fashion_digital_studio_</a>
          </div>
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
                    <p style={{ fontStyle: 'italic', flex: 1 }}>â€œ{r.quote}â€</p>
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
