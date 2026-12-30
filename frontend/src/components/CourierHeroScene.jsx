import React from 'react';
import { MapPin } from 'lucide-react';

export default function CourierHeroScene() {
  return (
    <div className="city-scooter-scene" aria-label="Scooter Delivery Route Animation">
      {/* Subtle Gray City Skyline Silhouette */}
      <svg
        className="city-skyline-bg"
        viewBox="0 0 600 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 120 V85 H24 V65 H48 V120 H56 V92 H76 V42 L88 14 L100 42 V120 H116 V70 H138 V120 H150 V88 H172 V56 H194 V120 H212 V78 H236 V120 H260 V62 H288 V120 H306 V86 H330 V48 H358 V120 H374 V72 H402 V120 H420 V54 H446 V120 H464 V82 H492 V64 H520 V120 H542 V76 H570 V120 H600 V120 Z"
          fill="#e2e5ea"
        />
      </svg>

      {/* Left Origin Pin (Black) */}
      <div className="city-pin-left" title="AK Studio">
        <MapPin size={26} fill="#111827" color="#ffffff" />
      </div>

      {/* Dotted Road Line */}
      <div className="city-dotted-road" aria-hidden="true" />

      {/* Animated Red Delivery Scooter + Rider */}
      <div className="city-scooter-runner" aria-hidden="true">
        <svg width="92" height="72" viewBox="0 0 110 86" fill="none">
          {/* Parcel Box on Back */}
          <rect x="8" y="24" width="24" height="20" rx="2.5" fill="#e5c08d" stroke="#854d0e" strokeWidth="1.5" />
          <line x1="8" y1="31" x2="32" y2="31" stroke="#854d0e" strokeWidth="1.5" />

          {/* Rider Body & Helmet */}
          <circle cx="52" cy="14" r="9" fill="#dc2626" />
          <path d="M55 11 H61 V16 H55 Z" fill="#1e293b" />
          <path d="M44 25 C44 22 56 22 58 27 L66 36 L62 40 L53 33 L50 48 H42 Z" fill="#991b1b" />
          <path d="M48 44 H62 L64 60 H56 L55 49 H46 Z" fill="#111827" />

          {/* Red Scooter Body */}
          <path d="M22 46 H48 L56 58 H74 L70 34 L76 30 L84 58 H88 C90 58 92 62 90 66 H24 C20 66 18 52 22 46 Z" fill="#ef4444" />
          <path d="M70 34 L78 24 L82 26 L75 36 Z" fill="#1e293b" />

          {/* Wheels */}
          <circle cx="32" cy="68" r="10" fill="#111827" stroke="#cbd5e1" strokeWidth="3" />
          <circle cx="80" cy="68" r="10" fill="#111827" stroke="#cbd5e1" strokeWidth="3" />
        </svg>
      </div>

      {/* Right Destination Pin (Red) */}
      <div className="city-pin-right" title="Your Doorstep">
        <MapPin size={30} fill="#ef4444" color="#ffffff" />
      </div>
    </div>
  );
}
