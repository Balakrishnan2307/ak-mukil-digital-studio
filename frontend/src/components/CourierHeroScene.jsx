import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const STAGE_DURATIONS = [
  2400, // 0: Load & Lock
  2200, // 1: Door Open & Board
  2000, // 2: Engine Start
  5800, // 3: Lorry Moves Slowly
  2400, // 4: Courier Exits
  2600, // 5: Handover to Customer
];

function playLorryEngineSound(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    subOsc.type = 'triangle';

    osc.frequency.setValueAtTime(36, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.25);
    osc.frequency.linearRampToValueAtTime(42, now + 0.45);
    osc.frequency.linearRampToValueAtTime(76, now + 0.95);
    osc.frequency.linearRampToValueAtTime(60, now + 1.75);

    subOsc.frequency.setValueAtTime(20, now);
    subOsc.frequency.linearRampToValueAtTime(34, now + 0.95);
    subOsc.frequency.linearRampToValueAtTime(28, now + 1.75);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210, now);
    filter.frequency.linearRampToValueAtTime(400, now + 0.95);
    filter.frequency.linearRampToValueAtTime(250, now + 1.75);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    gain.gain.setValueAtTime(0.16, now + 1.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 1.9);
    subOsc.stop(now + 1.9);
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStep((prev) => (prev + 1) % STAGE_DURATIONS.length);
    }, STAGE_DURATIONS[step]);
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (step === 2 && soundOn) {
      playLorryEngineSound(audioCtxRef);
    }
  }, [step, soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) {
      playLorryEngineSound(audioCtxRef);
    }
  };

  const lorryPosClass = step <= 2 ? 'pos-left' : 'pos-right';
  const engineOn = step === 2 || step === 3;

  return (
    <section className="freight-split-section" aria-label="Order to Delivery Animation">
      {/* White Sky + Watermark + Sound Toggle + Real Lorry & Courier Man */}
      <div className="freight-sky">
        <div className="freight-watermark" aria-hidden="true">AK EXPRESS</div>

        <button
          type="button"
          onClick={toggleSound}
          className={`freight-sound-btn ${soundOn ? 'is-on' : ''}`}
          title={soundOn ? 'Mute Lorry Engine Sound' : 'Turn On Lorry Engine Sound'}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{soundOn ? 'Engine Sound ON' : 'Engine Sound OFF'}</span>
        </button>

        {/* Lorry + Courier Man Track */}
        <div className={`freight-vehicle-track ${lorryPosClass}`} aria-hidden="true">
          <img
            src="/images/real-courier-man.jpg"
            alt="Courier Man"
            className={`freight-real-man ${
              step === 0
                ? 'man-loading'
                : step === 1
                ? 'man-boarding'
                : step === 2 || step === 3
                ? 'man-inside'
                : step === 4
                ? 'man-exiting'
                : 'man-handover'
            }`}
          />

          <div className={`freight-lorry-wrap ${engineOn ? 'lorry-engine-on' : ''}`}>
            {step === 0 && <div className="lorry-status-tag tag-lock">PARCEL LOCKED 🔒</div>}
            {step === 1 && <div className="lorry-status-tag tag-door">DOOR OPEN</div>}
            {step === 2 && <div className="lorry-status-tag tag-start">ENGINE START!</div>}
            {engineOn && <div className="lorry-exhaust-puff" />}
            <img
              src="/images/real-lorry.jpg"
              alt="Delivery Lorry"
              className={`freight-real-lorry ${step === 3 ? 'lorry-driving' : step === 2 ? 'lorry-idling' : ''}`}
            />
            {engineOn && <div className="lorry-headlight" />}
          </div>
        </div>

        {/* Customer waiting on the right */}
        <div className={`freight-customer-spot ${step === 5 ? 'is-receiving' : ''}`} aria-hidden="true">
          <span className="customer-avatar">🧑🏽‍💼</span>
          <span className="customer-label">{step === 5 ? 'Received ✓' : 'Customer'}</span>
        </div>
      </div>

      {/* Clean Thin Road Strip */}
      <div className="freight-road-strip" aria-hidden="true" />
    </section>
  );
}
