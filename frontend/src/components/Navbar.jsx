import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag, Menu, X, Phone, MapPin, MessageCircle,
  ChevronRight, Printer, Maximize2, Sparkles, Frame, BookOpen, Gift,
  User, PackageSearch, FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppUrl } from '../lib/api';
import { EASE_PREMIUM } from './MotionPrimitives';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/shop', label: 'Shop' },
  { to: '/contact', label: 'Contact' },
];

const CATEGORY_LINKS = [
  { to: '/shop?category=printing-services', label: 'Printing Services', desc: 'Cards, ID, Xerox, Invites & Stickers', icon: Printer },
  { to: '/shop?category=flex-banner', label: 'Flex & Banner', desc: 'Event backdrops & standees', icon: Maximize2 },
  { to: '/shop?category=wedding-makeup', label: 'Wedding Makeup', desc: 'Bridal & reception appointment booking', icon: Sparkles },
  { to: '/shop?category=photo-frames', label: 'Photo Frames', desc: 'Custom & ready-made wall frames', icon: Frame },
  { to: '/shop?category=album-designing', label: 'Album Designing', desc: 'Wedding, birthday & event albums', icon: BookOpen },
  { to: '/shop?category=fancy-store', label: 'Fancy Store', desc: 'Mugs, hampers & boutique gifts', icon: Gift },
];

export default function Navbar() {
  const { settings, cartCount, setCartOpen, user } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div className="offer-bar">{settings.offer_banner}</div>
      <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container header-inner">
          <Link to="/" className="brand">
            <motion.div className="brand-mark" whileHover={{ rotate: -6, scale: 1.06 }} transition={{ type: 'spring', stiffness: 300 }}>
              AK
            </motion.div>
            <div className="brand-text">
              <strong>AK Mukil</strong>
              <span>Digital Studio</span>
            </div>
          </Link>

          {/* Header shows only 4 clean links with sliding active pill */}
          <nav className="primary-nav" aria-label="Primary navigation">
            {PRIMARY_LINKS.map((item) => {
              const isActive = item.end ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={`primary-nav-link ${isActive ? 'active' : ''}`}>
                  {isActive && (
                    <motion.span layoutId="headerNavPill" className="nav-pill-bg" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />
                  )}
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="header-actions">
            <button type="button" className="icon-btn" onClick={() => setCartOpen(true)} aria-label="Open cart">
              <ShoppingBag size={18} />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    className="cart-badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    key={cartCount}
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button type="button" className="hamburger-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu size={19} />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
          >
            <motion.aside
              className="menu-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.36, ease: EASE_PREMIUM }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="drawer-head">
                <div className="brand">
                  <div className="brand-mark" style={{ width: 38, height: 38, fontSize: '1rem' }}>AK</div>
                  <div className="brand-text">
                    <strong style={{ fontSize: '1rem' }}>AK Mukil</strong>
                    <span>All Menus</span>
                  </div>
                </div>
                <button type="button" className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                  <X size={19} />
                </button>
              </div>

              <div className="drawer-body">
                <div className="drawer-mobile-only">
                  <div className="menu-label">Main</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {PRIMARY_LINKS.map((l) => (
                      <Link key={l.to} to={l.to} className="menu-item" style={{ justifyContent: 'center' }} onClick={() => setMenuOpen(false)}>
                        {l.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="menu-label">Shop Categories</div>
                  <div className="menu-list">
                    {CATEGORY_LINKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link key={item.to} to={item.to} className="menu-item" onClick={() => setMenuOpen(false)}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <Icon size={18} />
                            <div>{item.label}<small>{item.desc}</small></div>
                          </div>
                          <ChevronRight size={16} />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="menu-label">My Account &amp; Help</div>
                  <div className="menu-list">
                    <Link to="/account" className="menu-item" onClick={() => setMenuOpen(false)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <User size={18} /><div>{user ? `My Account (${user.name})` : 'My Account'}<small>Login, profile &amp; order history</small></div>
                      </div>
                      <ChevronRight size={16} />
                    </Link>
                    <Link to="/track-order" className="menu-item" onClick={() => setMenuOpen(false)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <PackageSearch size={18} /><div>Track Order<small>Live status &amp; printing stages</small></div>
                      </div>
                      <ChevronRight size={16} />
                    </Link>
                    <Link to="/policies" className="menu-item" onClick={() => setMenuOpen(false)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <FileText size={18} /><div>Policies<small>Privacy, Terms, Shipping &amp; Refunds</small></div>
                      </div>
                      <ChevronRight size={16} />
                    </Link>
                  </div>
                </div>
              </div>

              <div className="drawer-foot">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 6 }}>
                  <MapPin size={14} color="#f3d9a4" /> {settings.city}, Tamil Nadu
                </div>
                <a href={`tel:${settings.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
                  <Phone size={14} color="#f3d9a4" /> {settings.phone}
                </a>
                <a href={buildWhatsAppUrl(settings.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ width: '100%' }}>
                  <MessageCircle size={16} /> WhatsApp Enquiry
                </a>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
