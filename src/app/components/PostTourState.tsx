import React from 'react';
import { motion } from 'motion/react';
import {
  Plus, Wallet, PieChart, Lightbulb,
  ArrowRight, CheckCircle, Sparkles,
} from 'lucide-react';
import { Link } from 'react-router';

/* ─── Step definitions ───────────────────────────────────────────── */
const STEPS = [
  {
    num: '01',
    icon: Plus,
    iconBg: 'bg-[#6900FD]',
    iconText: 'text-white',
    ringColor: 'ring-purple-200',
    label: 'Add a transaction',
    desc: 'Log any income or expense — it only takes a few seconds.',
    status: 'active' as const,
  },
  {
    num: '02',
    icon: PieChart,
    iconBg: 'bg-slate-100',
    iconText: 'text-slate-400',
    ringColor: 'ring-slate-100',
    label: 'Set a budget',
    desc: 'Define spending limits by category to stay on track.',
    status: 'upcoming' as const,
    to: '/budget',
  },
  {
    num: '03',
    icon: Lightbulb,
    iconBg: 'bg-slate-100',
    iconText: 'text-slate-400',
    ringColor: 'ring-slate-100',
    label: 'See your insights',
    desc: 'Unlock trends, savings tips, and spending breakdowns.',
    status: 'upcoming' as const,
  },
] as const;

/* ─── Component ──────────────────────────────────────────────────── */
interface PostTourStateProps {
  onAddTransaction: () => void;
}

export function PostTourState({ onAddTransaction }: PostTourStateProps) {
  return (
    <main className="max-w-[1440px] mx-auto px-6 py-8 h-[calc(100vh-80px)]
                     flex flex-col animate-in fade-in duration-500">

      <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]
                      border border-slate-100 flex-1 flex flex-col items-center
                      justify-center text-center relative overflow-hidden px-8 py-16">

        {/* ── Soft radial background ── */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-80
                          bg-gradient-to-b from-purple-50/70 to-transparent" />
          <div className="absolute bottom-0 right-0 w-64 h-64
                          bg-gradient-to-tl from-violet-50/40 to-transparent rounded-tl-full" />
        </div>

        {/* ── Tour-complete badge ── */}
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.88 }}
          animate={{ opacity: 1, y: 0,   scale: 1    }}
          transition={{ duration: 0.4, ease: [0, 0, 0.2, 1] }}
          className="relative z-10 flex items-center gap-2 px-4 py-1.5
                     bg-emerald-50 border border-emerald-200 rounded-full mb-10"
        >
          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-xs font-bold text-emerald-700 tracking-wide">
            Tour complete
          </span>
        </motion.div>

        {/* ── Wallet icon + orbiting ring ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{ opacity: 1, scale: 1   }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0, 0, 0.2, 1] }}
          className="relative z-10 mb-8"
        >
          <div className="w-28 h-28 bg-gradient-to-br from-purple-50 to-violet-100
                          rounded-full flex items-center justify-center shadow-inner">
            <Wallet className="w-12 h-12 text-[#6900FD]" />
          </div>
          {/* Dashed orbit */}
          <div className="absolute inset-[-6px] rounded-full border-[2px] border-dashed
                          border-purple-200 animate-[spin_28s_linear_infinite]" />
          {/* Sparkle dot */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0"
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3
                            bg-white rounded-full shadow-sm border border-purple-100
                            flex items-center justify-center">
              <Sparkles className="w-1.5 h-1.5 text-[#6900FD]" />
            </div>
          </motion.div>
        </motion.div>

        {/* ── Headline ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ duration: 0.45, delay: 0.16 }}
          className="relative z-10 mb-10"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3 tracking-tight">
            Your dashboard is ready
          </h2>
          <p className="text-slate-500 text-[15px] leading-relaxed max-w-sm mx-auto">
            Add your first transaction to bring your finances to life.
            FinWise starts tracking patterns the moment you do.
          </p>
        </motion.div>

        {/* ── Primary CTA with pulsing highlight ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ duration: 0.4, delay: 0.26 }}
          className="relative z-10 mb-3"
        >
          {/* Outer slow pulse */}
          <motion.div
            className="absolute inset-0 rounded-full bg-purple-400/20 blur-xl"
            animate={{ scale: [1, 1.18, 1], opacity: [0.8, 0.15, 0.8] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Inner ring ping */}
          <motion.div
            className="absolute -inset-[5px] rounded-full border-2 border-purple-400/40"
            animate={{ scale: [1, 1.09, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          />

          <button
            onClick={onAddTransaction}
            className="relative inline-flex items-center gap-3
                       bg-[#6900FD] hover:bg-[#5B00DB] text-white
                       font-bold text-[15px] px-10 py-5 rounded-full
                       shadow-2xl shadow-purple-500/40
                       transition-all hover:scale-105 hover:shadow-purple-500/55
                       active:scale-100"
          >
            <Plus className="w-5 h-5" />
            Add Your First Transaction
          </button>
        </motion.div>

        {/* ── Helper micro-text ── */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.36 }}
          className="relative z-10 text-xs text-slate-400 mb-14"
        >
          Takes less than 30 seconds · You can always edit or delete it later
        </motion.p>

        {/* ── "What you'll unlock" steps ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ duration: 0.45, delay: 0.42 }}
          className="relative z-10 w-full max-w-xl"
        >
          {/* Divider + label */}
          <div className="flex items-center gap-4 mb-8">
            <div className="flex-1 border-t border-slate-100" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
              What you'll unlock
            </span>
            <div className="flex-1 border-t border-slate-100" />
          </div>

          {/* Step cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              const isActive = step.status === 'active';
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0  }}
                  transition={{ duration: 0.35, delay: 0.5 + i * 0.1 }}
                  className={`relative flex flex-col items-center text-center gap-3
                              rounded-2xl p-5 border transition-all
                              ${isActive
                                ? 'bg-purple-50/60 border-purple-200/80 shadow-sm'
                                : 'bg-slate-50/50 border-slate-100'}`}
                >
                  {/* Step number */}
                  <span className={`text-[10px] font-black tracking-widest
                                   ${isActive ? 'text-[#6900FD]' : 'text-slate-300'}`}>
                    {step.num}
                  </span>

                  {/* Icon */}
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center
                                  ring-4 ring-offset-0
                                  ${step.iconBg} ${step.iconText} ${step.ringColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Text */}
                  <div>
                    <p className={`text-sm font-bold leading-tight mb-1
                                  ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                      {step.label}
                    </p>
                    <p className={`text-[11px] leading-snug
                                  ${isActive ? 'text-slate-500' : 'text-slate-400'}`}>
                      {step.desc}
                    </p>
                  </div>

                  {/* CTA for active step */}
                  {isActive && (
                    <button
                      onClick={onAddTransaction}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold
                                 text-[#6900FD] hover:text-purple-700 transition-colors"
                    >
                      Start here <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  {/* Link for budget step */}
                  {'to' in step && step.to && (
                    <Link
                      to={step.to}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold
                                 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Set up now <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}

                  {/* "Upcoming" tag for locked steps */}
                  {!isActive && !('to' in step && step.to) && (
                    <span className="mt-1 text-[10px] font-semibold text-slate-300 uppercase tracking-wider">
                      Unlocks next
                    </span>
                  )}

                  {/* Active step indicator dot */}
                  {isActive && (
                    <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-[#6900FD]">
                      <div className="absolute inset-0 rounded-full bg-[#6900FD] animate-ping opacity-60" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </main>
  );
}
