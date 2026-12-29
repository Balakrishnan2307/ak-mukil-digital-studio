import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppUrl } from '../lib/api';

export default function Footer() {
  const { settings } = useApp();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand" style={{ marginBottom: 16 }}>
              <div className="brand-mark">AK</div>
              <div className="brand-text">
                <strong style={{ color: '#fff' }}>AK Mukil</strong>
                <span>Digital Studio</span>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#c4d5d8', maxWidth: 320 }}>
              {settings.tagline}
            </p>
            <a href={buildWhatsAppUrl(settings.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-sm" style={{ marginTop: 8 }}>
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>
          <div>
            <h4>Shop Categories</h4>
            <Link to="/shop?category=printing-services" className="footer-link">Printing Services</Link>
            <Link to="/shop?category=flex-banner" className="footer-link">Flex &amp; Banner</Link>
            <Link to="/shop?category=wedding-makeup" className="footer-link">Wedding Makeup</Link>
            <Link to="/shop?category=photo-frames" className="footer-link">Photo Frames</Link>
            <Link to="/shop?category=album-designing" className="footer-link">Album Designing</Link>
            <Link to="/shop?category=fancy-store" className="footer-link">Fancy Store</Link>
          </div>
          <div>
            <h4>Customer Links</h4>
            <Link to="/about" className="footer-link">About Us</Link>
            <Link to="/shop" className="footer-link">All Products &amp; Services</Link>
            <Link to="/account" className="footer-link">My Account</Link>
            <Link to="/track-order" className="footer-link">Track Order</Link>
            <Link to="/policies" className="footer-link">Policies</Link>
          </div>
          <div>
            <h4>Contact Studio</h4>
            <p style={{ display: 'flex', gap: 10, fontSize: '0.88rem', marginBottom: 10 }}><MapPin size={16} color="#f3d9a4" style={{ flexShrink: 0, marginTop: 3 }} /><span>{settings.address}</span></p>
            <p style={{ display: 'flex', gap: 10, fontSize: '0.88rem', marginBottom: 10 }}><Phone size={16} color="#f3d9a4" style={{ flexShrink: 0, marginTop: 3 }} /><a href={`tel:${settings.phone}`}>{settings.phone}</a></p>
            <p style={{ display: 'flex', gap: 10, fontSize: '0.88rem', marginBottom: 10 }}><Mail size={16} color="#f3d9a4" style={{ flexShrink: 0, marginTop: 3 }} /><a href={`mailto:${settings.email}`}>{settings.email}</a></p>
            <p style={{ display: 'flex', gap: 10, fontSize: '0.88rem', marginBottom: 0 }}><Clock size={16} color="#f3d9a4" style={{ flexShrink: 0, marginTop: 3 }} /><span>{settings.hours}</span></p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {settings.shop_name}. All rights reserved.</span>
          <span>Call / WhatsApp: {settings.phone}</span>
        </div>
      </div>
    </footer>
  );
}
