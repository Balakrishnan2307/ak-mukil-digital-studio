import React from 'react';
import { motion } from 'framer-motion';
import { Check, Truck } from 'lucide-react';

/**
 * Interactive Place Order button with an animated delivery lorry sequence.
 * status: 'idle' | 'animating' | 'done'
 */
export default function OrderTruckButton({ status = 'idle', label, disabled, onClick, type = 'submit' }) {
  const isAnimating = status === 'animating';
  const isDone = status === 'done';

  return (
    <button
      type={type}
      disabled={disabled || isAnimating}
      onClick={onClick}
      className={`truck-btn ${isAnimating ? 'is-animating' : ''} ${isDone ? 'is-done' : ''}`}
      aria-live="polite"
    >
      {/* Animated road stripe shown while lorry drives */}
      <span className="truck-road" aria-hidden="true" />

      {/* Idle label */}
      <span className="truck-label-default">
        <Truck size={18} />
        <span>{label}</span>
      </span>

      {/* Done label */}
      <span className="truck-label-done">
        <Check size={18} strokeWidth={3} />
        <span>Order Placed!</span>
      </span>

      {/* Driving lorry + parcel SVG */}
      <span className="truck-scene" aria-hidden="true">
        {/* Parcel box dropping into lorry */}
        <motion.span
          className="truck-parcel"
          initial={false}
          animate={
            isAnimating
              ? { y: [-28, 2, 2], x: [0, 0, 12], opacity: [1, 1, 0], scale: [1, 0.9, 0.7] }
              : { y: -28, opacity: 0 }
          }
          transition={{ duration: 0.7, times: [0, 0.45, 1], ease: 'easeInOut' }}
        />

        {/* Lorry SVG */}
        <svg className="truck-svg" viewBox="0 0 88 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Speed lines */}
          <line className="truck-wind" x1="2" y1="14" x2="14" y2="14" stroke="#f3d9a4" strokeWidth="2" strokeLinecap="round" />
          <line className="truck-wind" x1="6" y1="21" x2="16" y2="21" stroke="#f3d9a4" strokeWidth="2" strokeLinecap="round" />
          {/* Cargo box */}
          <rect x="18" y="6" width="38" height="22" rx="4" fill="#c9963b" />
          <rect x="21" y="9" width="32" height="16" rx="2" fill="#e2b35d" />
          <text x="37" y="20.5" textAnchor="middle" fill="#062125" fontSize="8" fontWeight="800" fontFamily="Inter, sans-serif">
            AK
          </text>
          {/* Cabin */}
          <path d="M56 12H67.5C69.2 12 70.7 13 71.3 14.5L75 23V28H56V12Z" fill="#f8f5ef" />
          {/* Windshield */}
          <path d="M59 14.5H67L70 21H59V14.5Z" fill="#155c65" />
          {/* Headlight glow */}
          <circle cx="74.5" cy="24.5" r="2.2" fill="#ffe484" />
          <path className="truck-beam" d="M76.5 22L88 18V30L76.5 27V22Z" fill="url(#truckBeamGrad)" />
          {/* Chassis */}
          <rect x="16" y="27" width="60" height="3.5" rx="1.5" fill="#062125" />
          {/* Wheels */}
          <circle cx="29" cy="31" r="6" fill="#162022" />
          <circle cx="29" cy="31" r="2.4" fill="#f3d9a4" />
          <circle cx="64" cy="31" r="6" fill="#162022" />
          <circle cx="64" cy="31" r="2.4" fill="#f3d9a4" />
          <defs>
            <linearGradient id="truckBeamGrad" x1="76.5" y1="24" x2="88" y2="24" gradientUnits="userSpaceOnUse">
              <stop stopColor="#ffe484" stopOpacity="0.65" />
              <stop offset="1" stopColor="#ffe484" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    </button>
  );
}
