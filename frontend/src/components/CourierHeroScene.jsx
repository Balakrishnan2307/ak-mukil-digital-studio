import React from 'react';
import { Truck, PackageCheck, MapPin } from 'lucide-react';

export default function CourierHeroScene() {
  return (
    <div className="courier-slim-strip" aria-label="Live Courier & Lorry Delivery">
      {/* Dashed road line */}
      <div className="courier-slim-road" aria-hidden="true" />

      {/* Rolling Lorry + Courier Man */}
      <div className="courier-slim-runner" aria-hidden="true">
        {/* Courier Man */}
        <svg width="32" height="36" viewBox="0 0 64 72" fill="none" className="courier-slim-man">
          <circle cx="32" cy="14" r="9" fill="#FDE68A" />
          <path d="M22 12 C22 6 42 6 42 12 Z" fill="#D97706" />
          <rect x="21" y="24" width="22" height="22" rx="6" fill="#0F766E" />
          <rect x="40" y="26" width="16" height="14" rx="2.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
          <rect x="24" y="46" width="6" height="18" rx="3" fill="#1E293B" />
          <rect x="34" y="46" width="6" height="18" rx="3" fill="#1E293B" />
        </svg>

        {/* Delivery Lorry */}
        <svg width="78" height="38" viewBox="0 0 130 68" fill="none">
          <rect x="6" y="14" width="76" height="38" rx="5" fill="#10B981" stroke="#047857" strokeWidth="2" />
          <text x="44" y="37" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="sans-serif">AK EXPRESS</text>
          <path d="M82 22 H108 L120 34 V52 H82 V22 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <path d="M88 26 H105 L113 34 H88 V26 Z" fill="#E0F2FE" />
          <circle cx="28" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
          <circle cx="64" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
          <circle cx="104" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
        </svg>
      </div>

      {/* Slim scrolling text */}
      <div className="courier-slim-track">
        <span><Truck size={14} /> ORDER ONLINE &amp; LORRY DISPATCH</span>
        <span>•</span>
        <span><PackageCheck size={14} /> COURIER PICKUP &amp; DOORSTEP DELIVERY</span>
        <span>•</span>
        <span><MapPin size={14} /> TRICHY SIRUGAMBUR &amp; ALL TAMIL NADU</span>
        <span>•</span>
        <span>USE CODE WELCOME10 FOR 10% OFF</span>
        <span>•</span>
        <span><Truck size={14} /> ORDER ONLINE &amp; LORRY DISPATCH</span>
        <span>•</span>
        <span><PackageCheck size={14} /> COURIER PICKUP &amp; DOORSTEP DELIVERY</span>
        <span>•</span>
        <span><MapPin size={14} /> TRICHY SIRUGAMBUR &amp; ALL TAMIL NADU</span>
      </div>
    </div>
  );
}
