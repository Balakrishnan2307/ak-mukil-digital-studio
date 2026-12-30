import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Package, Truck, UserCheck } from 'lucide-react';

const STAGES = [
  { id: 0, label: '1. Order Placed', desc: 'Customer places order & parcel is packed at AK Mukil Studio', Icon: Package },
  { id: 1, label: '2. Courier Pickup', desc: 'Courier man collects the parcel & loads it into the delivery lorry', Icon: UserCheck },
  { id: 2, label: '3. Lorry In Transit', desc: 'AK Express lorry speeds toward your doorstep with live tracking', Icon: Truck },
  { id: 3, label: '4. Delivered!', desc: 'Courier man hands over your parcel safely at your home', Icon: CheckCircle2 },
];

export default function CourierHeroScene() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStage((s) => (s + 1) % STAGES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  // Lorry X position in % across the stage
  const lorryX = stage === 0 ? '24%' : stage === 1 ? '24%' : stage === 2 ? '50%' : '62%';
  // Courier man X position
  const courierX = stage === 0 ? '14%' : stage === 1 ? '21%' : stage === 2 ? '50%' : '76%';

  return (
    <div className="courier-stage-card">
      {/* Top status bar */}
      <div className="courier-stage-top">
        <span className="badge badge-gold">Live Delivery Flow</span>
        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-deep)' }}>
          {STAGES[stage].label}
        </span>
      </div>

      {/* Animated Road & Buildings Scene */}
      <div className="courier-sky">
        {/* Drifting clouds */}
        <motion.div
          className="courier-cloud"
          style={{ top: 18, left: '12%' }}
          animate={{ x: [0, 26, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="courier-cloud"
          style={{ top: 34, right: '18%', width: 54, height: 18 }}
          animate={{ x: [0, -22, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Left: AK Mukil Studio Shop */}
        <div className="courier-building courier-shop">
          <div className="courier-roof-shop">AK STUDIO</div>
          <div className="courier-window-row">
            <span /><span />
          </div>
          <div className="courier-door" />
        </div>

        {/* Right: Customer Home */}
        <div className="courier-building courier-home">
          <div className="courier-roof-home" />
          <div className="courier-home-label">HOME</div>
          <div className="courier-door" />
        </div>

        {/* Parcel floating at Studio in Stage 0 */}
        <AnimatePresence>
          {stage === 0 && (
            <motion.div
              className="courier-parcel-pop"
              initial={{ scale: 0, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.6, x: 30, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              📦
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delivered Checkmark Badge at Home in Stage 3 */}
        <AnimatePresence>
          {stage === 3 && (
            <motion.div
              className="courier-delivered-pop"
              initial={{ scale: 0, y: 14, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 16 }}
            >
              ✓ Delivered!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Delivery Lorry */}
        <motion.div
          className="courier-lorry-wrap"
          animate={{ left: lorryX }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg viewBox="0 0 96 44" width="96" height="44" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Speed lines during transit */}
            {stage === 2 && (
              <>
                <line x1="2" y1="15" x2="14" y2="15" stroke="#c9963b" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="5" y1="22" x2="15" y2="22" stroke="#c9963b" strokeWidth="2.2" strokeLinecap="round" />
              </>
            )}
            {/* Lorry Cargo Box */}
            <rect x="18" y="6" width="42" height="24" rx="4" fill="#0c3d43" />
            <rect x="21" y="9" width="36" height="18" rx="2.5" fill="#155c65" />
            <text x="39" y="21" textAnchor="middle" fill="#f3d9a4" fontSize="8" fontWeight="800" fontFamily="Inter, sans-serif">
              AK EXPRESS
            </text>
            {/* Cabin */}
            <path d="M60 12H73C74.8 12 76.4 13.1 77 14.8L81 24V30H60V12Z" fill="#c9963b" />
            <path d="M63 14.5H72L75 21.5H63V14.5Z" fill="#faf7f2" />
            <circle cx="80" cy="26" r="2.2" fill="#fff4b8" />
            {/* Chassis */}
            <rect x="16" y="29" width="66" height="3.5" rx="1.5" fill="#062125" />
            {/* Wheels */}
            <circle cx="30" cy="34" r="6" fill="#162022" />
            <circle cx="30" cy="34" r="2.4" fill="#f3d9a4" />
            <circle cx="70" cy="34" r="6" fill="#162022" />
            <circle cx="70" cy="34" r="2.4" fill="#f3d9a4" />
          </svg>
        </motion.div>

        {/* Animated Courier Man (visible during Pickup & Delivery) */}
        <motion.div
          className="courier-man-wrap"
          animate={{
            left: courierX,
            opacity: stage === 2 ? 0 : 1,
            scale: stage === 2 ? 0.7 : 1,
          }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg viewBox="0 0 36 48" width="34" height="46" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Cap */}
            <path d="M11 9C11 5.5 14 3.5 18 3.5C22 3.5 25 5.5 25 9H11Z" fill="#0c3d43" />
            <rect x="18" y="8" width="9" height="2.2" rx="1" fill="#062125" />
            {/* Head */}
            <circle cx="18" cy="14" r="5" fill="#f2c49b" />
            {/* Uniform shirt */}
            <rect x="12" y="19" width="12" height="14" rx="4" fill="#c9963b" />
            {/* Legs */}
            <rect x="13" y="33" width="4" height="11" rx="2" fill="#062125" />
            <rect x="19" y="33" width="4" height="11" rx="2" fill="#062125" />
            {/* Holding parcel box */}
            {(stage === 1 || stage === 3) && (
              <rect x="22" y="21" width="10" height="9" rx="2" fill="#f3d9a4" stroke="#9f701e" strokeWidth="1.5" />
            )}
          </svg>
        </motion.div>

        {/* Road */}
        <div className="courier-road">
          <div className={`courier-road-dashes ${stage === 2 ? 'moving' : ''}`} />
        </div>
      </div>

      {/* Interactive 4-Step Pills */}
      <div className="courier-stage-pills">
        {STAGES.map((st) => {
          const Icon = st.Icon;
          const active = stage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStage(st.id)}
              className={`courier-pill ${active ? 'active' : ''}`}
            >
              <Icon size={14} />
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>
      <p style={{ margin: '10px 0 0', fontSize: '0.84rem', color: 'var(--muted)', textAlign: 'center' }}>
        {STAGES[stage].desc}
      </p>
    </div>
  );
}
