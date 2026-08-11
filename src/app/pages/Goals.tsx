import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Target, Pencil, Trash2, X, Sparkles,
  Trophy, Flame, Zap, TrendingUp, CalendarDays,
  Star, Rocket, Heart, Wallet,
  DollarSign, Calculator, CheckCircle2,
  AlertTriangle, AlertCircle, Clock, Lightbulb,
  PiggyBank, ArrowRight,
} from 'lucide-react';
import { useGoals, Goal, GoalColor } from '../context/GoalsContext';
import { useCurrency } from '../context/CurrencyContext';

/* ─── Color map ──────────────────────────────────────────────────── */
const COLOR_MAP: Record<GoalColor, {
  bar: string; barGlow: string; bg: string; badge: string;
  badgeText: string; ring: string; text: string; light: string;
}> = {
  purple:  { bar: 'from-violet-400 to-[#6900FD]', barGlow: 'shadow-purple-400/50',  bg: 'bg-purple-50',  badge: 'bg-purple-100',  badgeText: 'text-purple-700',  ring: 'ring-purple-200',  text: 'text-[#6900FD]',   light: 'bg-purple-50'  },
  emerald: { bar: 'from-emerald-300 to-emerald-500', barGlow: 'shadow-emerald-400/50', bg: 'bg-emerald-50', badge: 'bg-emerald-100', badgeText: 'text-emerald-700', ring: 'ring-emerald-200', text: 'text-emerald-600', light: 'bg-emerald-50' },
  blue:    { bar: 'from-sky-300 to-blue-500',     barGlow: 'shadow-blue-400/50',    bg: 'bg-blue-50',    badge: 'bg-blue-100',    badgeText: 'text-blue-700',    ring: 'ring-blue-200',    text: 'text-blue-600',    light: 'bg-blue-50'    },
  rose:    { bar: 'from-pink-300 to-rose-500',    barGlow: 'shadow-rose-400/50',    bg: 'bg-rose-50',    badge: 'bg-rose-100',    badgeText: 'text-rose-700',    ring: 'ring-rose-200',    text: 'text-rose-600',    light: 'bg-rose-50'    },
  amber:   { bar: 'from-yellow-300 to-amber-500', barGlow: 'shadow-amber-400/50',   bg: 'bg-amber-50',   badge: 'bg-amber-100',   badgeText: 'text-amber-700',   ring: 'ring-amber-200',   text: 'text-amber-600',   light: 'bg-amber-50'   },
  violet:  { bar: 'from-fuchsia-300 to-violet-500', barGlow: 'shadow-violet-400/50', bg: 'bg-violet-50',  badge: 'bg-violet-100',  badgeText: 'text-violet-700',  ring: 'ring-violet-200',  text: 'text-violet-600',  light: 'bg-violet-50'  },
};

const EMOJIS = ['🏖️','🏠','🚗','💻','✈️','☕','🎓','💎','🎸','🏋️','📱','🌍','🐶','🎮','👶','💍','🛳️','🌱'];

const GOAL_TEMPLATES = [
  { name: 'Vacation Fund',  emoji: '✈️', color: 'blue'    as GoalColor, target: 300000,  subtitle: 'Explore the world'   },
  { name: 'Emergency Fund', emoji: '🛡️', color: 'emerald' as GoalColor, target: 500000,  subtitle: 'Your safety net'     },
  { name: 'New Laptop',     emoji: '💻', color: 'purple'  as GoalColor, target: 100000,  subtitle: 'Level up your work'  },
  { name: 'Dream Home',     emoji: '🏠', color: 'amber'   as GoalColor, target: 5000000, subtitle: 'Your perfect space'  },
  { name: 'New Car',        emoji: '🚗', color: 'rose'    as GoalColor, target: 2000000, subtitle: 'Hit the open road'   },
  { name: 'Wedding Fund',   emoji: '💍', color: 'violet'  as GoalColor, target: 1500000, subtitle: 'Your special day'    },
];

/* ─── Helpers ─────────────────────────────────────────────────────── */
function pct(saved: number, target: number) {
  return target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;
}


function daysLeft(deadline?: string) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function monthsLeft(deadline?: string): number {
  if (!deadline) return 0;
  const now = new Date();
  const target = new Date(deadline);
  const months =
    (target.getFullYear() - now.getFullYear()) * 12 +
    (target.getMonth() - now.getMonth());
  return Math.max(1, months);
}

function monthlyRequired(goal: Goal): number {
  if (!goal.deadline) return 0;
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  const months = monthsLeft(goal.deadline);
  return months > 0 ? remaining / months : remaining;
}

/* ─── Goal health status ──────────────────────────────────────────── */
type HealthStatus = {
  label: string;
  bg: string;
  text: string;
  dot: string;
  icon: React.ElementType;
  message: string;
};

function goalHealthStatus(goal: Goal): HealthStatus {
  if (pct(goal.savedAmount, goal.targetAmount) === 100) {
    return { label: 'Completed', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', icon: Trophy, message: 'Goal achieved! Congratulations!' };
  }
  if (goal.savedAmount === 0) {
    return { label: 'Getting Started', bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-400', icon: Rocket, message: 'Start saving to stay on track.' };
  }
  if (!goal.deadline) {
    return { label: 'On Track', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', icon: CheckCircle2, message: "You're making progress!" };
  }

  const required = monthlyRequired(goal);
  if (required <= 0) {
    return { label: 'On Track', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', icon: CheckCircle2, message: "You're on track to reach your goal." };
  }

  const createdAt = new Date(goal.createdAt).getTime();
  const now = Date.now();
  const monthsElapsed = Math.max(0.5, (now - createdAt) / (1000 * 60 * 60 * 24 * 30.44));
  const currentPace = goal.savedAmount / monthsElapsed;
  const ratio = currentPace / required;

  if (ratio >= 1) {
    return { label: 'On Track', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', icon: CheckCircle2, message: "You're on track to reach your goal." };
  } else if (ratio >= 0.8) {
    return { label: 'Behind Schedule', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', icon: AlertTriangle, message: 'Increase monthly savings slightly to stay on track.' };
  } else {
    return { label: 'At Risk', bg: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-400', icon: AlertCircle, message: 'At your current pace, you may miss your target date.' };
  }
}

/* ─── Smart insight ──────────────────────────────────────────────── */
function getSmartInsight(goal: Goal, formatCurrency: (n: number) => string): string {
  const progress = pct(goal.savedAmount, goal.targetAmount);
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  const monthly = monthlyRequired(goal);
  const daily = monthly / 30;

  if (progress === 100) return "🎉 Goal achieved! You crushed it!";

  if (progress >= 75) return `Only ${formatCurrency(remaining)} left to reach your goal.`;

  if (progress >= 50 && goal.deadline && goal.savedAmount > 0) {
    const createdAt = new Date(goal.createdAt).getTime();
    const monthsElapsed = Math.max(0.5, (Date.now() - createdAt) / (1000 * 60 * 60 * 24 * 30.44));
    const currentPace = goal.savedAmount / monthsElapsed;
    const remMonths = monthsLeft(goal.deadline);
    const projected = goal.savedAmount + currentPace * remMonths;
    if (projected >= goal.targetAmount && currentPace > 0) {
      const monthsEarly = Math.floor((projected - goal.targetAmount) / currentPace);
      if (monthsEarly >= 1) {
        return `Based on your progress, you'll reach this goal ${monthsEarly} month${monthsEarly > 1 ? 's' : ''} early. 🚀`;
      }
    }
    return `You are ${progress}% closer to achieving this goal.`;
  }

  if (progress >= 10 && monthly > 0) {
    return `Save ${formatCurrency(Math.round(daily))}/day to stay on track.`;
  }

  if (monthly > 0) {
    return `Save ${formatCurrency(Math.round(monthly))}/month to reach your goal on time.`;
  }

  return `${formatCurrency(remaining)} remaining to complete this goal.`;
}

/* ─── Motivation message ─────────────────────────────────────────── */
function getMotivation(progress: number, name: string): { message: string; icon: React.ElementType; tone: string } {
  if (progress === 100) return { message: `Goal achieved! You did it — "${name}" is yours! 🎉`, icon: Trophy,    tone: 'emerald' };
  if (progress >= 90)   return { message: `Almost there! Just ${100 - progress}% left. One final push!`,    icon: Rocket,    tone: 'violet'  };
  if (progress >= 70)   return { message: `You're ${progress}% closer to your goal. Keep the momentum!`,   icon: Flame,     tone: 'orange'  };
  if (progress >= 50)   return { message: `Halfway there and going strong! You're crushing it.`,           icon: Zap,       tone: 'blue'    };
  if (progress >= 25)   return { message: `Great progress! Every contribution brings you closer.`,         icon: TrendingUp, tone: 'purple' };
  if (progress >= 10)   return { message: `You've started — that's the hardest part. Keep going!`,        icon: Star,      tone: 'amber'   };
  return                       { message: `Every big journey starts with a single step. You've got this!`, icon: Heart,     tone: 'rose'    };
}

const TONE_CLASSES: Record<string, { bg: string; text: string; icon: string }> = {
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-800', icon: 'text-emerald-500' },
  violet:  { bg: 'bg-violet-50',  text: 'text-violet-800',  icon: 'text-violet-500'  },
  orange:  { bg: 'bg-orange-50',  text: 'text-orange-800',  icon: 'text-orange-500'  },
  blue:    { bg: 'bg-blue-50',    text: 'text-blue-800',    icon: 'text-blue-500'    },
  purple:  { bg: 'bg-purple-50',  text: 'text-purple-800',  icon: 'text-purple-500'  },
  amber:   { bg: 'bg-amber-50',   text: 'text-amber-800',   icon: 'text-amber-500'   },
  rose:    { bg: 'bg-rose-50',    text: 'text-rose-800',    icon: 'text-rose-500'    },
};

const MILESTONES = [25, 50, 75, 100] as const;

/* ─── Animated count-up ──────────────────────────────────────────── */
function useCountUp(target: number, duration = 800) {
  const [value, setValue] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    if (prev.current === target) return;
    const start = prev.current;
    const diff = target - start;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(start + diff * eased));
      if (t < 1) requestAnimationFrame(tick);
      else prev.current = target;
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return value;
}

/* ─── Milestone dot ──────────────────────────────────────────────── */
function MilestoneDot({ value, progress, color }: { value: number; progress: number; color: GoalColor }) {
  const reached = progress >= value;
  const c = COLOR_MAP[color];
  return (
    <div className="absolute -top-[3px] -translate-x-1/2 flex flex-col items-center gap-0.5" style={{ left: `${value}%` }}>
      <motion.div
        animate={reached ? { scale: [1, 1.35, 1], transition: { delay: 0.5, duration: 0.4 } } : {}}
        className={`w-2.5 h-2.5 rounded-full border-2 border-white transition-colors duration-500
                    ${reached ? `${c.badge} shadow-sm` : 'bg-slate-200'}`}
      />
      <span className={`text-[9px] font-bold tracking-tight transition-colors duration-500 ${reached ? c.text : 'text-slate-400'}`}>
        {value}%
      </span>
    </div>
  );
}

/* ─── Progress bar ───────────────────────────────────────────────── */
function GoalProgressBar({ goal }: { goal: Goal }) {
  const { formatCurrency } = useCurrency();
  const progress  = pct(goal.savedAmount, goal.targetAmount);
  const animated  = useCountUp(progress);
  const c         = COLOR_MAP[goal.color];
  const motiv     = getMotivation(progress, goal.name);
  const MotivIcon = motiv.icon;
  const toneStyle = TONE_CLASSES[motiv.tone] ?? TONE_CLASSES.purple;
  const done      = progress === 100;

  return (
    <div className="space-y-3 mt-4">
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-1.5">
          <motion.span
            key={progress}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-3xl font-black tabular-nums tracking-tight ${c.text}`}
          >
            {animated}%
          </motion.span>
          <span className="text-xs text-slate-400 font-medium mb-0.5">of goal</span>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">saved</p>
          <p className="text-sm font-bold text-slate-800 tabular-nums">
            {formatCurrency(goal.savedAmount)}{' '}
            <span className="text-slate-400 font-normal">/ {formatCurrency(goal.targetAmount)}</span>
          </p>
        </div>
      </div>

      <div className="relative pb-5">
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden relative">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1.1, ease: [0.34, 1.56, 0.64, 1], delay: 0.1 }}
            className={`h-full rounded-full bg-gradient-to-r ${c.bar} shadow-[0_0_12px_2px] ${c.barGlow} relative`}
          >
            {progress > 0 && progress < 100 && (
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.2 }}
                className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-full"
              />
            )}
          </motion.div>
        </div>
        <div className="relative h-0 mt-1">
          {MILESTONES.map(m => (
            <MilestoneDot key={m} value={m} progress={progress} color={goal.color} />
          ))}
        </div>
      </div>

      <motion.div
        key={motiv.tone}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.3 }}
        className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl ${toneStyle.bg}`}
      >
        <MotivIcon className={`w-4 h-4 shrink-0 mt-0.5 ${toneStyle.icon}`} />
        <p className={`text-xs font-semibold leading-relaxed ${toneStyle.text}`}>{motiv.message}</p>
      </motion.div>

      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.5 }}
            className="flex items-center justify-center gap-2 py-2 px-4 bg-gradient-to-r
                       from-amber-400 to-orange-400 rounded-2xl shadow-lg shadow-amber-400/30"
          >
            <Trophy className="w-4 h-4 text-white" />
            <span className="text-xs font-bold text-white tracking-wide">Goal Complete!</span>
            <Sparkles className="w-4 h-4 text-white" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Goal card ──────────────────────────────────────────────────── */
interface GoalCardProps {
  goal: Goal;
  index: number;
  onEdit: (g: Goal) => void;
  onDelete: (id: string) => void;
  onAddSavings: (g: Goal) => void;
}

function GoalCard({ goal, index, onEdit, onDelete, onAddSavings }: GoalCardProps) {
  const { formatCurrency } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef                 = useRef<HTMLDivElement>(null);
  const progress                = pct(goal.savedAmount, goal.targetAmount);
  const remaining               = goal.targetAmount - goal.savedAmount;
  const days                    = daysLeft(goal.deadline);
  const c                       = COLOR_MAP[goal.color];
  const done                    = progress === 100;
  const monthly                 = monthlyRequired(goal);
  const health                  = goalHealthStatus(goal);
  const HealthIcon              = health.icon;
  const insight                 = getSmartInsight(goal, formatCurrency);

  useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menuOpen]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
      transition={{ duration: 0.4, delay: index * 0.07, ease: [0, 0, 0.2, 1] }}
      className={`relative bg-white rounded-3xl border shadow-[0_8px_30px_rgb(0,0,0,0.05)]
                  transition-all hover:shadow-[0_12px_40px_rgb(0,0,0,0.09)] hover:-translate-y-0.5
                  overflow-hidden ${done ? 'border-amber-200' : 'border-slate-100'}`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${c.bar}`} />
      <div className={`absolute top-0 right-0 w-40 h-40 rounded-bl-full opacity-25 ${c.light} pointer-events-none`} />

      <div className="p-6 relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${c.bg} ring-1 ${c.ring}`}>
              {goal.emoji}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 text-base leading-tight truncate">{goal.name}</h3>
              {days !== null ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <CalendarDays className="w-3 h-3 text-slate-400" />
                  <span className={`text-xs font-medium ${days === 0 ? 'text-rose-500' : days <= 7 ? 'text-rose-500' : days <= 30 ? 'text-amber-600' : 'text-slate-400'}`}>
                    {days === 0 ? 'Due today' : `${days} day${days !== 1 ? 's' : ''} left`}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-400 mt-0.5 block">No deadline set</span>
              )}
            </div>
          </div>

          {/* Health badge + menu */}
          <div className="flex items-center gap-2 shrink-0">
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${health.bg} ${health.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${health.dot}`} />
              {health.label}
            </div>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(o => !o)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400
                           hover:text-slate-600 hover:bg-slate-100 transition-all"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                  <circle cx="8" cy="2.5" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="13.5" r="1.5"/>
                </svg>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: -4 }}
                    animate={{ opacity: 1, scale: 1,    y: 0  }}
                    exit={{   opacity: 0, scale: 0.92, y: -4  }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-10 w-44 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-20 overflow-hidden"
                  >
                    <button
                      onClick={() => { onEdit(goal); setMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700
                                 hover:bg-purple-50 hover:text-[#6900FD] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit Goal
                    </button>
                    <button
                      onClick={() => { onAddSavings(goal); setMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700
                                 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      <PiggyBank className="w-3.5 h-3.5" /> Add Savings
                    </button>
                    <div className="mx-3 my-1 border-t border-slate-100" />
                    <button
                      onClick={() => { onDelete(goal.id); setMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-600
                                 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <GoalProgressBar goal={goal} />

        {/* Smart insight */}
        {!done && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.3 }}
            className="mt-3 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <p className="text-xs text-slate-600 font-medium">{insight}</p>
          </motion.div>
        )}

        {/* Health message (mobile) */}
        {!done && (
          <div className={`sm:hidden mt-2 flex items-center gap-1.5 px-3 py-2 rounded-xl ${health.bg}`}>
            <HealthIcon className={`w-3.5 h-3.5 ${health.text} shrink-0`} />
            <p className={`text-xs font-semibold ${health.text}`}>{health.message}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          {!done ? (
            <div className="flex items-center justify-between gap-3">
              {/* Stats row */}
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Remaining</p>
                  <p className="text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(remaining)}</p>
                </div>
                {monthly > 0 && (
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Monthly</p>
                    <p className={`text-sm font-bold tabular-nums ${c.text}`}>{formatCurrency(Math.round(monthly))}</p>
                  </div>
                )}
              </div>
              <button
                onClick={() => onAddSavings(goal)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold
                            transition-all hover:scale-105 active:scale-100 shadow-sm
                            bg-gradient-to-r ${c.bar} text-white shadow-md ${c.barGlow}`}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Savings
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-bold text-amber-600">Completed!</span>
              </div>
              <button
                onClick={() => onAddSavings(goal)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold
                           bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all"
              >
                <DollarSign className="w-3.5 h-3.5" />
                Update
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Add Savings modal ──────────────────────────────────────────── */
interface AddSavingsModalProps {
  goal: Goal | null;
  onClose: () => void;
  onSave: (id: string, amount: number) => void;
}

function AddSavingsModal({ goal, onClose, onSave }: AddSavingsModalProps) {
  const { formatCurrency, currency } = useCurrency();
  const [amount,  setAmount]  = useState('');
  const [error,   setError]   = useState('');
  if (!goal) return null;

  const current    = goal.savedAmount;
  const target     = goal.targetAmount;
  const added      = parseFloat(amount) || 0;
  const newSaved   = Math.min(current + added, target);
  const newPct     = pct(newSaved, target);
  const newRemain  = Math.max(0, target - newSaved);
  const remMonths  = monthsLeft(goal.deadline);
  const newMonthly = goal.deadline && remMonths > 0 ? newRemain / remMonths : 0;
  const c          = COLOR_MAP[goal.color];
  const QUICK_ADDS = [1000, 2000, 5000, 10000].filter(v => v <= newRemain + 1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseFloat(amount);
    if (isNaN(n) || n <= 0) { setError('Enter a valid amount.'); return; }
    onSave(goal.id, n);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        exit={{   opacity: 0, scale: 0.9,   y: 8  }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className={`h-1.5 w-full bg-gradient-to-r ${c.bar}`} />
        <div className="p-7">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl ${c.bg}`}>
                {goal.emoji}
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Add Savings</h2>
                <p className="text-xs text-slate-400">{goal.name}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Before/After summary */}
          <div className="mb-5 p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
            <div className="flex justify-between text-xs text-slate-500 font-medium">
              <span>Progress after adding</span>
              <motion.span
                key={newPct}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`font-bold ${c.text}`}
              >
                {newPct}%
              </motion.span>
            </div>
            <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <motion.div
                animate={{ width: `${newPct}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className={`h-full rounded-full bg-gradient-to-r ${c.bar}`}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Saved</p>
                <motion.p key={newSaved} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="text-sm font-bold text-slate-800 tabular-nums">
                  {formatCurrency(newSaved)}
                </motion.p>
              </div>
              <div className="text-center border-x border-slate-200">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Remaining</p>
                <motion.p key={newRemain} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="text-sm font-bold text-slate-800 tabular-nums">
                  {formatCurrency(newRemain)}
                </motion.p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Monthly</p>
                <motion.p key={newMonthly} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className={`text-sm font-bold tabular-nums ${c.text}`}>
                  {newMonthly > 0 ? formatCurrency(Math.round(newMonthly)) : '—'}
                </motion.p>
              </div>
            </div>
          </div>

          {/* Quick adds */}
          {QUICK_ADDS.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">Quick add</p>
              <div className="flex gap-2 flex-wrap">
                {QUICK_ADDS.map(v => (
                  <button
                    key={v}
                    onClick={() => setAmount(String(v))}
                    className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-all
                                ${amount === String(v)
                                  ? `bg-gradient-to-r ${c.bar} text-white border-transparent shadow-sm`
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'}`}
                  >
                    +{formatCurrency(v)}
                  </button>
                ))}
                <button
                  onClick={() => setAmount(String(Math.ceil(newRemain)))}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-all
                              ${amount === String(Math.ceil(newRemain))
                                ? `bg-gradient-to-r ${c.bar} text-white border-transparent shadow-sm`
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'}`}
                >
                  Finish it 🎯
                </button>
              </div>
            </div>
          )}

          {/* Amount input */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">
                Amount to add
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">{currency.symbol}</span>
                <input
                  type="number" min="1" step="1"
                  placeholder="0"
                  value={amount}
                  onChange={e => { setAmount(e.target.value); setError(''); }}
                  className="w-full pl-9 pr-4 py-3.5 rounded-2xl border border-slate-200 text-lg font-bold
                             focus:outline-none focus:ring-2 focus:ring-purple-400/30 focus:border-purple-400
                             transition-all"
                  autoFocus
                />
              </div>
              {error && <p className="text-xs text-rose-500 mt-1.5">{error}</p>}
            </div>
            <button
              type="submit"
              className={`w-full py-4 rounded-2xl text-white font-bold text-sm
                          bg-gradient-to-r ${c.bar} shadow-lg transition-all
                          hover:scale-[1.02] hover:shadow-xl active:scale-100`}
            >
              Add Savings to Goal
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Goal form with live calculator ────────────────────────────── */
interface GoalFormProps {
  initial?: Goal | null;
  onClose: () => void;
  onSave: (g: Omit<Goal, 'id' | 'createdAt'>) => void;
}

function GoalForm({ initial, onClose, onSave }: GoalFormProps) {
  const { formatCurrency, currency } = useCurrency();
  const [name,      setName]      = useState(initial?.name         ?? '');
  const [emoji,     setEmoji]     = useState(initial?.emoji        ?? '🎯');
  const [target,    setTarget]    = useState(initial?.targetAmount ? String(initial.targetAmount) : '');
  const [saved,     setSaved]     = useState(initial?.savedAmount  ? String(initial.savedAmount)  : '');
  const [color,     setColor]     = useState<GoalColor>(initial?.color ?? 'purple');
  const [deadline,  setDeadline]  = useState(initial?.deadline ?? '');
  const [errors,    setErrors]    = useState<Record<string, string>>({});
  const [emojiOpen, setEmojiOpen] = useState(false);

  const isEdit    = !!initial;
  const targetNum = parseFloat(target) || 0;
  const savedNum  = parseFloat(saved)  || 0;
  const c         = COLOR_MAP[color];

  /* ── Live calculator values ── */
  const calcReady = targetNum > 0 && !!deadline;
  const remaining = Math.max(0, targetNum - savedNum);
  const remMonths = deadline ? monthsLeft(deadline) : 0;
  const reqMonthly = calcReady && remMonths > 0 ? remaining / remMonths : 0;
  const progress  = targetNum > 0 ? Math.min(100, Math.round((savedNum / targetNum) * 100)) : 0;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim())                        e.name   = 'Name is required.';
    if (!target || parseFloat(target) <= 0) e.target = 'Enter a valid target amount.';
    if (saved && parseFloat(saved) < 0)     e.saved  = 'Cannot be negative.';
    if (!deadline)                           e.deadline = 'Target date is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      name: name.trim(),
      emoji,
      color,
      targetAmount: parseFloat(target),
      savedAmount:  parseFloat(saved) || 0,
      deadline:     deadline || undefined,
    });
    onClose();
  };

  const applyTemplate = (t: typeof GOAL_TEMPLATES[0]) => {
    setName(t.name);
    setEmoji(t.emoji);
    setColor(t.color);
    setTarget(String(t.target));
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        exit={{   opacity: 0, scale: 0.96,  y: 8  }}
        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
        className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className={`h-1 w-full bg-gradient-to-r ${c.bar} flex-shrink-0`} />

        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{isEdit ? 'Edit Goal' : 'New Savings Goal'}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Fill in the details — we'll build your savings plan</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">

          {/* Templates */}
          {!isEdit && (
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2.5">Quick templates</p>
              <div className="grid grid-cols-3 gap-2">
                {GOAL_TEMPLATES.map(t => {
                  const isActive = color === t.color && name === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl text-xs font-medium border transition-all hover:scale-[1.02] active:scale-100
                                  ${isActive
                                    ? `${COLOR_MAP[t.color].bg} ${COLOR_MAP[t.color].text} border-current`
                                    : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-white hover:border-slate-200'
                                  }`}
                    >
                      <span className="text-xl">{t.emoji}</span>
                      <span className="text-center leading-tight text-[11px]">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Emoji + Name */}
          <div className="flex gap-3">
            <div className="relative flex-shrink-0">
              <button
                type="button"
                onClick={() => setEmojiOpen(o => !o)}
                className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xl transition-all hover:scale-105 ${c.bg} ${c.ring} border`}
              >
                {emoji}
              </button>
              <AnimatePresence>
                {emojiOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: 4 }}
                    animate={{ opacity: 1, scale: 1,    y: 0 }}
                    exit={{   opacity: 0, scale: 0.94,  y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 top-14 z-30 bg-white rounded-2xl shadow-xl border border-slate-100 p-3 grid grid-cols-6 gap-1 w-52"
                  >
                    {EMOJIS.map(e => (
                      <button
                        key={e} type="button"
                        onClick={() => { setEmoji(e); setEmojiOpen(false); }}
                        className={`w-8 h-8 rounded-lg text-base flex items-center justify-center hover:bg-slate-100 transition-colors ${emoji === e ? 'bg-purple-100' : ''}`}
                      >
                        {e}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="flex-1">
              <input
                type="text"
                placeholder="Goal name (required)"
                value={name}
                onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: '' })); }}
                className={`w-full h-12 px-4 rounded-xl border text-sm font-medium bg-slate-50
                            focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white
                            transition-all placeholder:text-slate-300
                            ${errors.name ? 'border-rose-300' : 'border-slate-200'}`}
              />
              {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
            </div>
          </div>

          {/* Color picker */}
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2.5">Color theme</p>
            <div className="flex gap-2">
              {(Object.keys(COLOR_MAP) as GoalColor[]).map(cv => (
                <button
                  key={cv}
                  type="button"
                  onClick={() => setColor(cv)}
                  className={`w-7 h-7 rounded-full bg-gradient-to-br ${COLOR_MAP[cv].bar} transition-all hover:scale-110
                              ${color === cv ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''}`}
                />
              ))}
            </div>
          </div>

          {/* Target Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Goal Amount <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm select-none font-semibold">{currency.symbol}</span>
              <input
                type="number" min="1" placeholder="0"
                value={target}
                onChange={e => { setTarget(e.target.value); setErrors(p => ({ ...p, target: '' })); }}
                className={`w-full pl-8 pr-3 py-3 rounded-xl border text-sm bg-slate-50
                            focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white
                            transition-all ${errors.target ? 'border-rose-300' : 'border-slate-200'}`}
              />
            </div>
            {errors.target && <p className="text-xs text-rose-500 mt-1">{errors.target}</p>}
          </div>

          {/* Already Saved */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Already Saved <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm select-none font-semibold">{currency.symbol}</span>
              <input
                type="number" min="0" placeholder="0 — leave blank if starting fresh"
                value={saved}
                onChange={e => { setSaved(e.target.value); setErrors(p => ({ ...p, saved: '' })); }}
                className={`w-full pl-8 pr-3 py-3 rounded-xl border text-sm bg-slate-50
                            focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white
                            transition-all ${errors.saved ? 'border-rose-300' : 'border-slate-200'}`}
              />
            </div>
            {errors.saved && <p className="text-xs text-rose-500 mt-1">{errors.saved}</p>}
            {!saved && (
              <p className="text-[11px] text-slate-400 mt-1">No savings recorded yet — we'll start from {currency.symbol}0.</p>
            )}
          </div>

          {/* Target Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Target Date <span className="text-rose-400">*</span>
            </label>
            <input
              type="date"
              value={deadline}
              onChange={e => { setDeadline(e.target.value); setErrors(p => ({ ...p, deadline: '' })); }}
              min={new Date().toISOString().split('T')[0]}
              className={`w-full px-4 py-3 rounded-xl border text-sm bg-slate-50 text-slate-700
                         focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white transition-all
                         ${errors.deadline ? 'border-rose-300' : 'border-slate-200'}`}
            />
            {errors.deadline && <p className="text-xs text-rose-500 mt-1">{errors.deadline}</p>}
          </div>

          {/* ── Live Calculator Preview ── */}
          <AnimatePresence>
            {calcReady && (
              <motion.div
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: 4, height: 0 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                className="overflow-hidden"
              >
                <div className={`rounded-2xl border ${c.ring} bg-gradient-to-br from-white to-${color === 'purple' ? 'purple' : color}-50/30 p-4`}
                  style={{ background: `linear-gradient(135deg, white 60%, ${color === 'purple' ? '#f5f0ff' : color === 'emerald' ? '#f0fdf4' : color === 'blue' ? '#eff6ff' : color === 'rose' ? '#fff1f2' : color === 'amber' ? '#fffbeb' : '#faf5ff'} 100%)` }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${c.bg}`}>
                      <Calculator className={`w-3.5 h-3.5 ${c.text}`} />
                    </div>
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Savings Plan</span>
                  </div>

                  {/* Progress mini bar */}
                  {savedNum > 0 && (
                    <div className="mb-3">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Current progress</span>
                        <span className={`font-bold ${c.text}`}>{progress}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.6 }}
                          className={`h-full rounded-full bg-gradient-to-r ${c.bar}`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Stats grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Goal Amount</p>
                      <p className="text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(targetNum)}</p>
                    </div>
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Saved</p>
                      <p className="text-sm font-bold text-slate-800 tabular-nums">
                        {savedNum > 0 ? formatCurrency(savedNum) : <span className="text-slate-400 text-xs font-medium">Not yet</span>}
                      </p>
                    </div>
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Remaining</p>
                      <p className="text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(remaining)}</p>
                    </div>
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Time Left</p>
                      <p className="text-sm font-bold text-slate-800">{remMonths} month{remMonths !== 1 ? 's' : ''}</p>
                    </div>
                  </div>

                  {/* Required monthly highlight */}
                  {reqMonthly > 0 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`mt-3 flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r ${c.bar}`}
                    >
                      <div>
                        <p className="text-[10px] font-bold text-white/70 uppercase tracking-wider">Required Monthly</p>
                        <p className="text-lg font-black text-white tabular-nums">{formatCurrency(Math.round(reqMonthly))}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-white/60" />
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-white/70 uppercase tracking-wider">Per Day</p>
                        <p className="text-sm font-bold text-white tabular-nums">{formatCurrency(Math.round(reqMonthly / 30))}</p>
                      </div>
                    </motion.div>
                  )}

                  {savedNum === 0 && reqMonthly > 0 && (
                    <p className="text-xs text-slate-500 mt-2 text-center">
                      Save {formatCurrency(Math.round(reqMonthly))}/month to reach your goal on time.
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex-shrink-0">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full py-3.5 rounded-xl bg-[#6900FD] hover:bg-[#5B00DB] text-white text-sm font-semibold
                       shadow-lg shadow-purple-500/20 transition-all hover:shadow-purple-500/30 active:scale-[0.99]"
          >
            {isEdit ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Summary strip ──────────────────────────────────────────────── */
function SummaryStrip({ goals }: { goals: Goal[] }) {
  const { formatCurrency } = useCurrency();
  const totalTarget = goals.reduce((a, g) => a + g.targetAmount, 0);
  const totalSaved  = goals.reduce((a, g) => a + g.savedAmount,  0);
  const overallPct  = pct(totalSaved, totalTarget);
  const completed   = goals.filter(g => pct(g.savedAmount, g.targetAmount) === 100).length;
  const totalMonthly = goals
    .filter(g => pct(g.savedAmount, g.targetAmount) < 100)
    .reduce((a, g) => a + monthlyRequired(g), 0);

  const stats = [
    { label: 'Active Goals',     value: goals.length,                           icon: Target,     color: 'text-[#6900FD]',   bg: 'bg-purple-50'  },
    { label: 'Total Saved',      value: formatCurrency(totalSaved),             icon: Wallet,     color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Monthly Needed',   value: totalMonthly > 0 ? formatCurrency(Math.round(totalMonthly)) : '—', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Goals Completed',  value: completed,                              icon: Trophy,     color: 'text-amber-600',   bg: 'bg-amber-50'   },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0  }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              className="flex items-center gap-3"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.bg}`}>
                <Icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">{s.label}</p>
                <p className="text-base font-bold text-slate-900">{s.value}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {goals.length > 0 && (
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Overall Portfolio</span>
            <span className="text-xs font-bold text-[#6900FD]">{overallPct}% funded</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 1.2, ease: [0.34, 1.56, 0.64, 1], delay: 0.2 }}
              className="h-full rounded-full bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400
                         shadow-[0_0_10px_rgba(105,0,253,0.4)]"
            />
          </div>
          <div className="flex justify-between text-xs text-slate-400 mt-1.5">
            <span>{formatCurrency(totalSaved)} saved</span>
            <span>{formatCurrency(totalTarget - totalSaved)} remaining</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Empty state ─────────────────────────────────────────────────── */
function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0  }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]
                 flex flex-col items-center text-center px-8 py-20 relative overflow-hidden"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-64
                      bg-gradient-to-b from-purple-50/60 to-transparent pointer-events-none" />

      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1,   opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
        className="relative w-28 h-28 mb-8"
      >
        <div className="absolute inset-0 rounded-full bg-purple-50 flex items-center justify-center">
          <PiggyBank className="w-12 h-12 text-[#6900FD]" />
        </div>
        <div className="absolute inset-0 rounded-full border-[3px] border-dashed border-purple-200 animate-[spin_22s_linear_infinite]" />
      </motion.div>

      <h2 className="text-2xl font-bold text-slate-900 mb-3 relative z-10">No savings goals yet</h2>
      <p className="text-slate-500 text-sm leading-relaxed max-w-sm mb-10 relative z-10">
        Set a goal, let the smart calculator build your savings plan, and track every milestone automatically.
      </p>

      <div className="flex flex-wrap justify-center gap-3 mb-10 relative z-10">
        {[
          { icon: Calculator, text: 'Smart calculator',   color: 'bg-purple-50 text-purple-600 ring-purple-100'   },
          { icon: TrendingUp, text: 'Visual progress',    color: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
          { icon: Trophy,     text: 'Milestone badges',   color: 'bg-amber-50 text-amber-600 ring-amber-100'       },
        ].map(({ icon: Icon, text, color }) => (
          <span key={text} className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold ring-1 ${color}`}>
            <Icon className="w-3.5 h-3.5" />
            {text}
          </span>
        ))}
      </div>

      <button
        onClick={onAdd}
        className="relative z-10 inline-flex items-center gap-2.5 bg-[#6900FD] hover:bg-[#5B00DB]
                   text-white font-bold text-sm px-8 py-4 rounded-full
                   shadow-xl shadow-purple-500/30 transition-all hover:scale-105 active:scale-100"
      >
        <Plus className="w-4 h-4" />
        Create Your First Goal
      </button>
    </motion.div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────── */
export function Goals() {
  const { formatCurrency } = useCurrency();
  const { goals, setGoals, loading } = useGoals();

  const [showForm,    setShowForm]    = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [savingsGoal, setSavingsGoal] = useState<Goal | null>(null);

  const handleSaveGoal = (data: Omit<Goal, 'id' | 'createdAt'>) => {
    if (editingGoal) {
      setGoals(gs => gs.map(g => g.id === editingGoal.id ? { ...g, ...data } : g));
      setEditingGoal(null);
    } else {
      setGoals(gs => [{ ...data, id: `${Date.now()}-${Math.random().toString(36).slice(2,6)}`, createdAt: new Date().toISOString() }, ...gs]);
    }
  };

  const handleDelete = (id: string) => setGoals(gs => gs.filter(g => g.id !== id));

  const handleAddSavings = (goalId: string, amount: number) => {
    setGoals(gs => gs.map(g =>
      g.id === goalId
        ? { ...g, savedAmount: Math.min(g.savedAmount + amount, g.targetAmount) }
        : g
    ));
  };

  const openEdit = (g: Goal) => { setEditingGoal(g); setShowForm(true); };

  const totalSaved = goals.reduce((a, g) => a + g.savedAmount, 0);
  const completed  = goals.filter(g => pct(g.savedAmount, g.targetAmount) === 100);
  const inProgress = goals.filter(g => pct(g.savedAmount, g.targetAmount) < 100);

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-6 animate-in fade-in duration-500">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Savings Goals</h1>
          <p className="text-slate-500 mt-1">
            {goals.length === 0
              ? 'Smart calculator · Progress tracking · Goal insights'
              : `${goals.length} goal${goals.length !== 1 ? 's' : ''} · ${formatCurrency(totalSaved)} saved so far`}
          </p>
        </div>
        {goals.length > 0 && (
          <button
            onClick={() => { setEditingGoal(null); setShowForm(true); }}
            className="flex items-center gap-2 bg-[#6900FD] hover:bg-[#5B00DB] text-white
                       font-semibold text-sm px-6 py-3 rounded-full shadow-lg shadow-purple-500/20
                       transition-all hover:scale-105 active:scale-100 w-full sm:w-auto justify-center"
          >
            <Plus className="w-4 h-4" />
            Add New Goal
          </button>
        )}
      </div>

      {goals.length > 0 && <SummaryStrip goals={goals} />}

      {goals.length === 0 && !loading && (
        <EmptyState onAdd={() => { setEditingGoal(null); setShowForm(true); }} />
      )}

      {inProgress.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Flame className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-black text-slate-500 uppercase tracking-widest">In Progress</h2>
            <span className="ml-auto text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
              {inProgress.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <AnimatePresence>
              {inProgress.map((g, i) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  index={i}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                  onAddSavings={g => setSavingsGoal(g)}
                />
              ))}
            </AnimatePresence>
          </div>
        </section>
      )}

      {completed.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-black text-slate-500 uppercase tracking-widest">Completed</h2>
            <span className="ml-auto text-xs font-semibold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
              🎉 {completed.length} achieved
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <AnimatePresence>
              {completed.map((g, i) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  index={i}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                  onAddSavings={g => setSavingsGoal(g)}
                />
              ))}
            </AnimatePresence>
          </div>
        </section>
      )}

      <AnimatePresence>
        {showForm && (
          <GoalForm
            key="goal-form"
            initial={editingGoal}
            onClose={() => { setShowForm(false); setEditingGoal(null); }}
            onSave={handleSaveGoal}
          />
        )}
        {savingsGoal && (
          <AddSavingsModal
            key="savings-modal"
            goal={savingsGoal}
            onClose={() => setSavingsGoal(null)}
            onSave={handleAddSavings}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
