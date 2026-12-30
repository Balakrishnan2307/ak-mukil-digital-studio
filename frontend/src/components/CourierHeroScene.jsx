import React, { useEffect, useRef, useState } from 'react';
import { Store, MapPin, Volume2, VolumeX } from 'lucide-react';

const STAGES = [
  { label: 'Order Packed at Studio', progress: '15%' },
  { label: 'Dispatched via AK Express', progress: '48%' },
  { label: 'On the Way to Your Doorstep', progress: '80%' },
  { label: 'Delivered Safely', progress: '100%' },
];

function playLorryEngineSound(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40, now);
    osc.frequency.linearRampToValueAtTime(68, now + 0.8);
    osc.frequency.linearRampToValueAtTime(52, now + 1.5);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 1.65);
  } catch {
    // Ignore audio errors
  }
}

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % STAGES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (step === 1 && soundOn) {
      playLorryEngineSound(audioCtxRef);
    }
  }, [step, soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) playLorryEngineSound(audioCtxRef);
  };

  return (
    <section className="modern-delivery-bar" aria-label="Live Delivery Route">
      <div className="container modern-delivery-inner">
        {/* Left Origin */}
        <div className="modern-route-point">
          <div className="modern-point-icon">
            <Store size={16} />
          </div>
          <div>
            <div className="modern-point-title">AK Studio</div>
            <div className="modern-point-sub">Trichy Sirugambur</div>
          </div>
        </div>

        {/* Center Highway Track */}
        <div className="modern-highway">
          <div className="modern-status-chip">
            <span className="modern-pulse-dot" />
            {STAGES[step].label}
          </div>

          <div className="modern-track-line">
            <div className="modern-track-fill" style={{ width: STAGES[step].progress }} />
            <div className="modern-lorry-mover" style={{ left: STAGES[step].progress }}>
              <img src="/images/real-lorry.jpg" alt="Delivery Lorry" className="modern-lorry-img" />
            </div>
          </div>
        </div>

        {/* Right Destination + Sound */}
        <div className="modern-route-right">
          <div className="modern-route-point">
            <div className="modern-point-icon is-dest">
              <MapPin size={16} />
            </div>
            <div>
              <div className="modern-point-title">Your Doorstep</div>
              <div className="modern-point-sub">All Tamil Nadu</div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            className={`modern-sound-toggle ${soundOn ? 'is-on' : ''}`}
            title={soundOn ? 'Mute Engine Sound' : 'Play Engine Sound'}
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </div>
    </section>
  );
}
