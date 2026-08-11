import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, PieChart, Lightbulb, X, Sparkles, CheckCircle } from 'lucide-react';

/* ─── Constants ─────────────────────────────────────────────────── */
const SPOT_PAD   = 10;   // padding (px) around the highlighted element
const TIP_W      = 296;  // tooltip width (px)
const ANIM_DELAY = 280;  // ms to wait after scrollIntoView before measuring

/* ─── Tour step definitions ──────────────────────────────────────── */
const TOUR_STEPS = [
  {
    key: 'add-transaction',
    num: 1,
    Icon: Plus,
    title: 'Add Your First Transaction',
    description: 'Add your first transaction to start tracking your expenses.',
    side: 'bottom' as const,
  },
  {
    key: 'budget-card',
    num: 2,
    Icon: PieChart,
    title: 'Control Your Budget',
    description: 'Set a budget to control your spending and avoid overspending.',
    side: 'left' as const,
  },
  {
    key: 'insights-card',
    num: 3,
    Icon: Lightbulb,
    title: 'Understand Your Spending',
    description: 'View insights to understand where your money is going.',
    side: 'left' as const,
  },
] as const;

type Side = 'bottom' | 'top' | 'left' | 'right';

/* ─── Tooltip position calculator ────────────────────────────────── */
function tooltipPos(rect: DOMRect | null, side: Side): React.CSSProperties {
  const GAP = 16;
  const P   = SPOT_PAD;

  if (!rect) {
    return { top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: TIP_W };
  }

  if (side === 'bottom') {
    const left = Math.min(
      Math.max(16, rect.left + rect.width / 2 - TIP_W / 2),
      window.innerWidth - TIP_W - 16
    );
    return { top: rect.bottom + P + GAP, left, width: TIP_W };
  }
  if (side === 'top') {
    const left = Math.min(
      Math.max(16, rect.left + rect.width / 2 - TIP_W / 2),
      window.innerWidth - TIP_W - 16
    );
    return { bottom: window.innerHeight - rect.top + P + GAP, left, width: TIP_W };
  }
  if (side === 'left') {
    const l = Math.max(16, rect.left - P - GAP - TIP_W);
    const t = Math.min(Math.max(80, rect.top + rect.height / 2 - 120), window.innerHeight - 280);
    return { top: t, left: l, width: TIP_W };
  }
  // right
  const l = Math.min(rect.right + P + GAP, window.innerWidth - TIP_W - 16);
  const t = Math.min(Math.max(80, rect.top + rect.height / 2 - 120), window.innerHeight - 280);
  return { top: t, left: l, width: TIP_W };
}

/* ─── Component ──────────────────────────────────────────────────── */
interface OnboardingTourProps {
  onFinish: () => void;
}

export function OnboardingTour({ onFinish }: OnboardingTourProps) {
  const [stepIdx, setStepIdx]   = useState(0);
  const [rect,    setRect]      = useState<DOMRect | null>(null);
  const [visible, setVisible]   = useState(false);

  const isFinal = stepIdx >= TOUR_STEPS.length;
  const step    = TOUR_STEPS[stepIdx as keyof typeof TOUR_STEPS] as (typeof TOUR_STEPS)[number] | undefined;

  /* measure the target element */
  const measure = useCallback(() => {
    if (stepIdx >= TOUR_STEPS.length) return;
    const current = TOUR_STEPS[stepIdx];
    const el = document.querySelector<HTMLElement>(`[data-tour="${current.key}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      setTimeout(() => setRect(el.getBoundingClientRect()), ANIM_DELAY);
    } else {
      setRect(null);
    }
  }, [stepIdx]);

  useEffect(() => {
    measure();
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, [measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const goNext = () => setStepIdx(i => i + 1);
  const goBack = () => setStepIdx(i => i - 1);

  /* spotlight box-shadow creates the dark overlay + glow border */
  const spotlightCss: React.CSSProperties | undefined = rect
    ? {
        position:     'fixed',
        top:          rect.top  - SPOT_PAD,
        left:         rect.left - SPOT_PAD,
        width:        rect.width  + SPOT_PAD * 2,
        height:       rect.height + SPOT_PAD * 2,
        borderRadius: 18,
        boxShadow: [
          '0 0 0 9999px rgba(10,5,25,0.62)',
          '0 0 0 2.5px #6900FD',
          '0 0 0 6px rgba(105,0,253,0.22)',
          '0 0 32px 4px rgba(105,0,253,0.55)',
        ].join(', '),
        pointerEvents: 'none',
        zIndex: 9998,
      }
    : undefined;

  const tipPos = step ? tooltipPos(rect, step.side) : {};

  return createPortal(
    <>
      {/* ── Interaction blocker (transparent when spotlight dims via box-shadow) ── */}
      <div
        style={{
          position:      'fixed',
          inset:         0,
          zIndex:        9997,
          background:    rect ? 'transparent' : 'rgba(10,5,25,0.62)',
          pointerEvents: 'all',
        }}
      />

      {/* ── Spotlight ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {spotlightCss && (
          <motion.div
            key={`spot-${stepIdx}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            style={spotlightCss}
          />
        )}
      </AnimatePresence>

      {/* ── Pulsing ring around spotlight ─────────────────────────── */}
      <AnimatePresence>
        {rect && !isFinal && (
          <motion.div
            key={`ring-${stepIdx}`}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: [0, 0.45, 0], scale: [0.94, 1.06, 1.14] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut', delay: 0.3 }}
            style={{
              position:      'fixed',
              top:           rect.top  - SPOT_PAD - 6,
              left:          rect.left - SPOT_PAD - 6,
              width:         rect.width  + (SPOT_PAD + 6) * 2,
              height:        rect.height + (SPOT_PAD + 6) * 2,
              borderRadius:  22,
              border:        '2px solid rgba(105,0,253,0.5)',
              pointerEvents: 'none',
              zIndex:        9998,
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Final completion modal ─────────────────────────────────── */}
      <AnimatePresence>
        {isFinal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position:       'fixed',
              inset:          0,
              zIndex:         9999,
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              padding:        16,
              background:     'rgba(10,5,25,0.55)',
              backdropFilter: 'blur(4px)',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 32 }}
              animate={{ opacity: 1, scale: 1,    y: 0  }}
              transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.05 }}
              className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
              style={{ width: 400, maxWidth: 'calc(100vw - 32px)' }}
            >
              {/* Purple accent bar */}
              <div className="h-1.5 bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400" />

              <div className="p-8 flex flex-col items-center text-center">

                {/* Animated sparkles icon */}
                <motion.div
                  initial={{ scale: 0.5, opacity: 0, rotate: -15 }}
                  animate={{ scale: 1,   opacity: 1, rotate: 0   }}
                  transition={{ type: 'spring', stiffness: 280, damping: 20, delay: 0.18 }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-50 to-violet-100
                             flex items-center justify-center mb-5 shadow-inner relative"
                >
                  <Sparkles className="w-9 h-9 text-[#6900FD]" />
                  {/* Ping dot */}
                  <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white">
                    <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-70" />
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.28 }}
                >
                  <h2 className="text-2xl font-bold text-slate-900 mb-1.5">You're all set!</h2>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[260px] mx-auto">
                    You know your way around. Here's your quick-start checklist:
                  </p>
                </motion.div>

                {/* Quick-start checklist */}
                <motion.ul
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.36 }}
                  className="w-full mt-6 mb-7 space-y-2.5 text-left"
                >
                  {[
                    { icon: Plus,       text: 'Add your first transaction',     color: 'text-[#6900FD] bg-purple-100' },
                    { icon: PieChart,   text: 'Set a budget for each category', color: 'text-emerald-600 bg-emerald-100' },
                    { icon: Lightbulb,  text: 'Check your spending insights',   color: 'text-blue-600 bg-blue-100' },
                  ].map(({ icon: Icon, text, color }, i) => (
                    <motion.li
                      key={text}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0  }}
                      transition={{ duration: 0.28, delay: 0.42 + i * 0.07 }}
                      className="flex items-center gap-3 px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-100"
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-sm font-medium text-slate-700 flex-1">{text}</span>
                      <CheckCircle className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                    </motion.li>
                  ))}
                </motion.ul>

                {/* CTA */}
                <motion.button
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.62 }}
                  onClick={onFinish}
                  className="w-full py-4 bg-[#6900FD] hover:bg-[#5B00DB] text-white font-bold
                             rounded-full shadow-lg shadow-purple-400/30
                             transition-all hover:scale-[1.02] active:scale-100 text-sm
                             flex items-center justify-center gap-2"
                >
                  Let's start tracking
                  <motion.span
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    →
                  </motion.span>
                </motion.button>

                <p className="mt-3 text-[11px] text-slate-400">
                  Your dashboard is ready and waiting
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Tooltip card ──────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {!isFinal && step && visible && (
          <motion.div
            key={stepIdx}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{ ...tipPos, position: 'fixed', zIndex: 9999 }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
          >
            {/* Purple accent bar */}
            <div className="h-1 bg-gradient-to-r from-[#6900FD] to-purple-400" />

            <div className="p-5">
              {/* Step dots + close */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1.5">
                  {TOUR_STEPS.map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ width: i === stepIdx ? 20 : 6 }}
                      transition={{ duration: 0.3 }}
                      className="h-1.5 rounded-full"
                      style={{
                        background:
                          i === stepIdx ? '#6900FD'
                          : i < stepIdx ? '#c4b5fd'
                          : '#e2e8f0',
                      }}
                    />
                  ))}
                </div>
                <button
                  onClick={onFinish}
                  className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full p-1 transition-colors"
                  title="Close tour"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Icon + label */}
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <step.Icon className="w-4 h-4 text-[#6900FD]" />
                </div>
                <span className="text-[10px] font-bold tracking-[0.1em] uppercase text-[#6900FD]">
                  Step {step.num} of {TOUR_STEPS.length}
                </span>
              </div>

              {/* Content */}
              <h3 className="font-bold text-slate-900 text-[15px] leading-snug mb-2">
                {step.title}
              </h3>
              <p className="text-slate-500 text-[13px] leading-relaxed mb-5">
                {step.description}
              </p>

              {/* Buttons */}
              <div className="flex gap-2">
                {stepIdx > 0 && (
                  <button
                    onClick={goBack}
                    className="flex-1 py-2.5 rounded-full border border-slate-200 text-slate-600 text-[13px] font-semibold hover:bg-slate-50 transition-colors"
                  >
                    Back
                  </button>
                )}
                <button
                  onClick={onFinish}
                  className="flex-1 py-2.5 rounded-full border border-slate-200 text-slate-500 text-[13px] font-semibold hover:bg-slate-50 transition-colors"
                >
                  Skip
                </button>
                <button
                  onClick={goNext}
                  className="flex-[2] py-2.5 rounded-full bg-[#6900FD] hover:bg-[#5B00DB] text-white text-[13px] font-semibold shadow-md shadow-purple-300/40 transition-all hover:scale-[1.02] active:scale-100"
                >
                  {stepIdx === TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next →'}
                </button>
              </div>

              {/* Skip tour link */}
              <button
                onClick={onFinish}
                className="block w-full mt-3 text-center text-[11px] text-slate-400 hover:text-slate-500 transition-colors"
              >
                Skip tour
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}