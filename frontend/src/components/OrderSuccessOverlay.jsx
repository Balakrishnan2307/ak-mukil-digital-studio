import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Package, Sparkles, Send } from 'lucide-react';
import { formatINR } from '../lib/api';

const PARTICLES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  const dist = 120 + (i % 4) * 58;
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    size: 6 + (i % 3) * 4,
    color: i % 3 === 0 ? '#f3d9a4' : i % 3 === 1 ? '#36c98e' : '#e2b35d',
    delay: (i % 6) * 0.04,
  };
});

/**
 * Full-screen cinematic Order Confirmation & Dispatch Celebration overlay.
 * Phase 0: Golden studio seal + packing pulse
 * Phase 1: High-speed luminous dispatch streak sweeping across the full viewport
 * Phase 2: Confetti burst + giant emerald checkmark with Order ID & Total
 */
export default function OrderSuccessOverlay({ visible, orderCode, totalAmount, onComplete }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!visible) {
      setPhase(0);
      return;
    }
    const t1 = setTimeout(() => setPhase(1), 950);
    const t2 = setTimeout(() => setPhase(2), 1950);
    const t3 = setTimeout(() => {
      if (onComplete) onComplete();
    }, 3650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="order-fx-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          role="dialog"
          aria-live="assertive"
          aria-label="Order Placed Animation"
        >
          {/* Ambient radial glow */}
          <motion.div
            className="order-fx-glow"
            animate={{
              scale: phase === 2 ? [1, 1.45, 1.25] : [0.9, 1.15, 0.95],
              opacity: phase === 2 ? 0.55 : 0.35,
            }}
            transition={{ duration: 1.4, repeat: phase === 2 ? 0 : Infinity, ease: 'easeInOut' }}
          />

          {/* Orbiting stars during phase 0 & 1 */}
          {phase < 2 && (
            <motion.div
              className="order-fx-orbit"
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            >
              <span className="order-fx-orb-dot" />
            </motion.div>
          )}

          {/* Horizontal full-screen energy sweep beam in phase 1 */}
          {phase === 1 && (
            <div className="order-fx-beam-track">
              <motion.div
                className="order-fx-beam"
                initial={{ x: '-60vw', opacity: 0 }}
                animate={{ x: '60vw', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.95, ease: [0.35, 0, 0.2, 1] }}
              >
                <span className="order-fx-comet-tail" />
                <span className="order-fx-shuttle">
                  <Send size={26} />
                </span>
              </motion.div>
            </div>
          )}

          {/* Center Emblem */}
          <div className="order-fx-center">
            <AnimatePresence mode="wait">
              {phase === 0 && (
                <motion.div
                  key="p0"
                  initial={{ scale: 0.4, opacity: 0, rotate: -14 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="order-fx-seal"
                >
                  <div className="order-fx-ring" />
                  <div className="order-fx-emblem order-fx-emblem-gold">
                    <Package size={46} strokeWidth={1.8} />
                  </div>
                  <h2 className="order-fx-title">Sealing Your Order…</h2>
                  <p className="order-fx-sub">Verifying items &amp; preparing AK Mukil Studio dispatch</p>
                </motion.div>
              )}

              {phase === 1 && (
                <motion.div
                  key="p1"
                  initial={{ scale: 0.85, opacity: 0, y: 12 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 1.1, opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="order-fx-seal"
                >
                  <div className="order-fx-emblem order-fx-emblem-teal">
                    <Sparkles size={46} strokeWidth={1.8} />
                  </div>
                  <h2 className="order-fx-title">Express Dispatch Ready!</h2>
                  <p className="order-fx-sub">Sending confirmation &amp; reserving your order slot</p>
                </motion.div>
              )}

              {phase === 2 && (
                <motion.div
                  key="p2"
                  initial={{ scale: 0.65, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 16 }}
                  className="order-fx-seal"
                >
                  {/* Full radial confetti burst */}
                  <div className="order-fx-confetti" aria-hidden="true">
                    {PARTICLES.map((p) => (
                      <motion.span
                        key={p.id}
                        className="order-fx-particle"
                        style={{ width: p.size, height: p.size, background: p.color }}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                        animate={{ x: p.x, y: p.y, scale: [0, 1.2, 0.7], opacity: [1, 1, 0] }}
                        transition={{ duration: 1.25, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
                      />
                    ))}
                  </div>

                  <motion.div
                    className="order-fx-emblem order-fx-emblem-success"
                    initial={{ scale: 0.5, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 14 }}
                  >
                    <Check size={54} strokeWidth={3} />
                  </motion.div>
                  <h2 className="order-fx-title">Order Confirmed!</h2>
                  {orderCode && (
                    <div className="order-fx-badge">
                      {orderCode} {totalAmount ? `· ${formatINR(totalAmount)}` : ''}
                    </div>
                  )}
                  <p className="order-fx-sub">Opening your payment &amp; receipt summary…</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step Pills */}
            <div className="order-fx-steps">
              {['Packed', 'Dispatched', 'Confirmed'].map((lbl, idx) => (
                <span key={lbl} className={`order-fx-step ${phase >= idx ? 'active' : ''}`}>
                  {phase > idx ? '✓ ' : ''}{lbl}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
