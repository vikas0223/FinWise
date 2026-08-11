import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance, Transaction } from '../context/FinanceContext';
import {
  Search, ArrowDownRight, CreditCard, Plus,
  MoreHorizontal, Pencil, Trash2,
  Wallet, Receipt, PieChart, TrendingUp, CheckCircle2,
  Utensils, Car, Tv, Heart, Banknote, Home, Zap,
  GraduationCap, Tag, ShoppingBag, Bus, Dumbbell,
  Coffee, Plane, Gift, Smartphone, RefreshCw,
  ChevronDown, Calendar, DollarSign, X as XIcon, SlidersHorizontal,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { EditTransactionModal } from '../components/EditTransactionModal';
import { useCurrency } from '../context/CurrencyContext';

/* ─── Constants ──────────────────────────────────────────────────── */
const TOAST_DURATION = 4500;   // ms — drives both sonner duration & progress bar

/* ─── Row animation variants ─────────────────────────────────────── */
const ROW_ENTER = {
  initial:    { opacity: 0, x: -22 },
  animate:    { opacity: 1, x: 0,  transition: { duration: 0.28, ease: [0, 0, 0.2, 1] } },
};
const ROW_EXIT = {
  opacity: 0,
  x: -22,
  transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
};

/* ─── Delete / undo toast ────────────────────────────────────────── */
interface DeleteToastProps {
  snapshot:  Transaction;
  toastId:   string | number;
  onUndo:    (s: Transaction, id: string | number) => void;
  onDismiss: (id: string | number) => void;
}

function DeleteToast({ snapshot, toastId, onUndo, onDismiss }: DeleteToastProps) {
  const [show, setShow] = useState(true);

  // Animate out first, then tell sonner to remove the li after exit completes
  const triggerDismiss = useCallback(() => {
    setShow(false);
    setTimeout(() => onDismiss(toastId), 270);
  }, [toastId, onDismiss]);

  const triggerUndo = useCallback(() => {
    setShow(false);
    setTimeout(() => onUndo(snapshot, toastId), 270);
  }, [snapshot, toastId, onUndo]);

  // Auto-dismiss countdown — start exit 320ms before duration so exit finishes on time
  useEffect(() => {
    const t = setTimeout(triggerDismiss, TOAST_DURATION - 320);
    return () => clearTimeout(t);
  }, [triggerDismiss]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="fw-delete-toast"
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0,   scale: 1    }}
          exit={{   opacity: 0, y: 10,   scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
          className="relative flex items-center gap-3
                     bg-white text-slate-900
                     pl-4 pr-3 py-3.5 pb-[18px]
                     rounded-2xl overflow-hidden
                     shadow-[0_4px_20px_rgba(105,0,253,0.10)]
                     border border-purple-100
                     min-w-[300px] max-w-[420px]"
        >
          {/* ── Countdown progress bar (motion-driven — no external @keyframes) ── */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-purple-50 overflow-hidden">
            <motion.div
              className="absolute inset-y-0 left-0 right-0 rounded-full
                         bg-gradient-to-r from-[#6900FD] to-violet-400"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: (TOAST_DURATION - 320) / 1000, ease: 'linear', delay: 0 }}
              style={{ transformOrigin: 'left' }}
            />
          </div>

          {/* Trash icon */}
          <div className="shrink-0 w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center">
            <Trash2 className="w-4 h-4 text-[#6900FD]" />
          </div>

          {/* Copy */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-tight text-slate-900">Transaction deleted</p>
            <p className="text-xs text-slate-400 truncate mt-0.5">"{snapshot.description}"</p>
          </div>

          {/* Undo CTA */}
          <button
            onClick={triggerUndo}
            className="shrink-0 ml-1 px-4 py-2 rounded-xl
                       text-xs font-bold text-white
                       bg-[#6900FD] hover:bg-[#5B00DB]
                       transition-all active:scale-95 shadow-sm shadow-purple-200"
          >
            Undo
          </button>

          {/* Dismiss × */}
          <button
            onClick={triggerDismiss}
            className="shrink-0 ml-1 w-7 h-7 rounded-lg
                       flex items-center justify-center
                       text-slate-300 hover:text-slate-500
                       hover:bg-slate-100 transition-all leading-none"
            aria-label="Dismiss"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── Row options dropdown (portal-rendered) ─────────────────────── */
interface RowMenuProps {
  tx: Transaction;
  anchorRect: DOMRect;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}

function RowMenu({ tx, anchorRect, onEdit, onDelete, onClose }: RowMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);

  useEffect(() => {
    const h = () => onClose();
    window.addEventListener('scroll', h, true);
    return () => window.removeEventListener('scroll', h, true);
  }, [onClose]);

  const MENU_H = 100, GAP = 4, MENU_W = 180;
  const spaceBelow = window.innerHeight - anchorRect.bottom;
  const top  = spaceBelow > MENU_H + GAP ? anchorRect.bottom + GAP : anchorRect.top - MENU_H - GAP;
  const left = Math.min(anchorRect.right - MENU_W, window.innerWidth - MENU_W - 8);

  return createPortal(
    <div
      ref={ref}
      style={{ position: 'fixed', top, left, width: MENU_W, zIndex: 1000 }}
      className="bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 overflow-hidden
                 animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
    >
      <button
        onClick={() => { onEdit(); onClose(); }}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700
                   hover:bg-purple-50 hover:text-[#6900FD] transition-colors group"
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg
                         bg-slate-100 group-hover:bg-purple-100 transition-colors shrink-0">
          <Pencil className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#6900FD]" />
        </span>
        <span className="font-medium">Edit Transaction</span>
      </button>

      <div className="mx-3 my-1 border-t border-slate-100" />

      <button
        onClick={() => { onDelete(); onClose(); }}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-600
                   hover:bg-rose-50 transition-colors group"
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg
                         bg-slate-100 group-hover:bg-rose-100 transition-colors shrink-0">
          <Trash2 className="w-3.5 h-3.5 text-slate-500 group-hover:text-rose-600" />
        </span>
        <span className="font-medium">Delete Transaction</span>
      </button>
    </div>,
    document.body
  );
}

/* ─── Delete confirmation modal ──────────────────────────────────── */
interface DeleteConfirmProps {
  tx: Transaction;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirm({ tx, onConfirm, onCancel }: DeleteConfirmProps) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden
                      shadow-[0_24px_64px_rgba(0,0,0,0.10),0_4px_20px_rgba(168,85,247,0.07)]
                      animate-in fade-in zoom-in-95 duration-200">
        {/* Soft purple → pink accent — less saturated than before */}
        <div className="h-1.5 w-full bg-gradient-to-r from-purple-400 to-pink-400" />

        <div className="p-8 text-center">
          {/* Icon — pastel blush background, refined red icon */}
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
               style={{ backgroundColor: '#FFE8EE' }}>
            <Trash2 className="w-7 h-7" style={{ color: '#FF4D6D' }} />
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Transaction?</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            You'll have a few seconds to undo this action.
          </p>

          <div className="border-t border-slate-100 my-7" />

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-3.5 rounded-2xl border border-purple-100 text-sm font-semibold
                         text-slate-600 hover:bg-purple-50/60 hover:border-purple-200
                         active:bg-purple-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-3.5 rounded-2xl text-white text-sm font-semibold
                         transition-all hover:-translate-y-px active:translate-y-0
                         shadow-[0_4px_14px_rgba(255,77,109,0.28)]
                         hover:shadow-[0_8px_22px_rgba(255,77,109,0.36)]"
              style={{ background: 'linear-gradient(135deg, #FF4D6D 0%, #FB7185 100%)' }}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Restored success toast ─────────────────────────────────────── */
function RestoredToast({ description }: { description: string }) {
  return (
    <div className="flex items-center gap-3
                    bg-white text-slate-900
                    pl-4 pr-5 py-3
                    rounded-2xl
                    shadow-[0_4px_20px_rgba(16,185,129,0.10)]
                    border border-emerald-100
                    animate-in slide-in-from-bottom-3 fade-in duration-300">
      <div className="shrink-0 w-7 h-7 rounded-xl bg-emerald-100 flex items-center justify-center">
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
      </div>
      <div>
        <p className="text-sm font-semibold leading-tight text-slate-900">Transaction restored</p>
        <p className="text-xs text-slate-400 mt-0.5">"{description}" is back</p>
      </div>
    </div>
  );
}

/* ─── Category config ─────────────────────────────────────────────── */
const CATEGORY_CONFIG: Record<string, { icon: React.ElementType; bg: string; text: string; chip: string }> = {
  'Food':          { icon: Utensils,     bg: 'bg-orange-100',  text: 'text-orange-600',  chip: 'bg-orange-50 text-orange-600 ring-orange-200'  },
  'Dining':        { icon: Coffee,       bg: 'bg-orange-100',  text: 'text-orange-600',  chip: 'bg-orange-50 text-orange-600 ring-orange-200'  },
  'Transport':     { icon: Car,          bg: 'bg-blue-100',    text: 'text-blue-600',    chip: 'bg-blue-50 text-blue-600 ring-blue-200'        },
  'Travel':        { icon: Plane,        bg: 'bg-sky-100',     text: 'text-sky-600',     chip: 'bg-sky-50 text-sky-600 ring-sky-200'           },
  'Entertainment': { icon: Tv,           bg: 'bg-pink-100',    text: 'text-pink-600',    chip: 'bg-pink-50 text-pink-600 ring-pink-200'        },
  'Shopping':      { icon: ShoppingBag,  bg: 'bg-violet-100',  text: 'text-violet-600',  chip: 'bg-violet-50 text-violet-600 ring-violet-200'  },
  'Healthcare':    { icon: Heart,        bg: 'bg-rose-100',    text: 'text-rose-600',    chip: 'bg-rose-50 text-rose-600 ring-rose-200'        },
  'Salary':        { icon: Banknote,     bg: 'bg-emerald-100', text: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-600 ring-emerald-200'},
  'Income':        { icon: TrendingUp,   bg: 'bg-emerald-100', text: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-600 ring-emerald-200'},
  'Rent':          { icon: Home,         bg: 'bg-slate-100',   text: 'text-slate-600',   chip: 'bg-slate-50 text-slate-600 ring-slate-200'     },
  'Bills':         { icon: Zap,          bg: 'bg-amber-100',   text: 'text-amber-600',   chip: 'bg-amber-50 text-amber-600 ring-amber-200'     },
  'Utilities':     { icon: Zap,          bg: 'bg-amber-100',   text: 'text-amber-600',   chip: 'bg-amber-50 text-amber-600 ring-amber-200'     },
  'Education':     { icon: GraduationCap,bg: 'bg-indigo-100',  text: 'text-indigo-600',  chip: 'bg-indigo-50 text-indigo-600 ring-indigo-200'  },
  'Fitness':       { icon: Dumbbell,     bg: 'bg-teal-100',    text: 'text-teal-600',    chip: 'bg-teal-50 text-teal-600 ring-teal-200'        },
  'Subscriptions': { icon: Smartphone,   bg: 'bg-purple-100',  text: 'text-purple-600',  chip: 'bg-purple-50 text-purple-600 ring-purple-200'  },
  'Gifts':         { icon: Gift,         bg: 'bg-fuchsia-100', text: 'text-fuchsia-600', chip: 'bg-fuchsia-50 text-fuchsia-600 ring-fuchsia-200'},
};
const DEFAULT_CATEGORY_CONFIG = {
  icon: Tag, bg: 'bg-slate-100', text: 'text-slate-500', chip: 'bg-slate-50 text-slate-500 ring-slate-200',
};

function getCategoryConfig(category: string) {
  return CATEGORY_CONFIG[category] ?? DEFAULT_CATEGORY_CONFIG;
}

/* ─── Date grouping helpers ───────────────────────────────────────── */
function getDateLabel(dateStr: string): string {
  const date  = new Date(dateStr);
  const today = new Date();
  const yest  = new Date(today); yest.setDate(today.getDate() - 1);
  const week  = new Date(today); week.setDate(today.getDate() - 7);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth()    === b.getMonth()    &&
    a.getDate()     === b.getDate();

  if (sameDay(date, today)) return 'Today';
  if (sameDay(date, yest))  return 'Yesterday';
  if (date >= week)         return 'This Week';
  return 'Earlier';
}

const DATE_GROUP_ORDER = ['Today', 'Yesterday', 'This Week', 'Earlier'] as const;

function groupTransactions(txs: Transaction[]): { label: string; txs: Transaction[] }[] {
  const map: Record<string, Transaction[]> = {};
  txs.forEach(tx => {
    const lbl = getDateLabel(tx.date);
    (map[lbl] ??= []).push(tx);
  });
  return DATE_GROUP_ORDER.filter(l => map[l]?.length).map(l => ({ label: l, txs: map[l] }));
}

/* ─── Date filter options ────────────────────────────────────────── */
const DATE_OPTIONS = [
  { value: 'all',        label: 'All Time'      },
  { value: 'today',      label: 'Today'         },
  { value: 'week',       label: 'This Week'     },
  { value: 'month',      label: 'This Month'    },
  { value: 'last-month', label: 'Last Month'    },
  { value: '3-months',   label: 'Last 3 Months' },
];

/* ─── Filter chip ─────────────────────────────────────────────────── */
function FilterChip({
  label, onRemove, color = 'purple',
}: { label: string; onRemove: () => void; color?: 'purple' | 'emerald' | 'rose' }) {
  const cls = {
    purple:  'bg-purple-50  text-[#6900FD]    border-purple-200',
    emerald: 'bg-emerald-50 text-emerald-700  border-emerald-200',
    rose:    'bg-rose-50    text-rose-700     border-rose-200',
  }[color];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg
                      text-xs font-medium border ${cls}`}>
      {label}
      <button
        onClick={onRemove}
        className="w-3.5 h-3.5 rounded-full flex items-center justify-center
                   opacity-60 hover:opacity-100 hover:bg-black/10 transition-all"
      >
        <XIcon className="w-2.5 h-2.5" />
      </button>
    </span>
  );
}

/* ─── Generic filter dropdown ─────────────────────────────────────── */
interface FilterDropdownProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  icon: React.ElementType;
}
function FilterDropdown({ label, value, options, onChange, icon: Icon }: FilterDropdownProps) {
  const [open, setOpen]   = useState(false);
  const btnRef            = useRef<HTMLButtonElement>(null);
  const panelRef          = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const isActive    = value !== 'all';
  const activeLabel = options.find(o => o.value === value)?.label ?? label;

  const openPanel = () => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const W = 210;
    setStyle({ top: r.bottom + 6, left: Math.min(r.left, window.innerWidth - W - 8), width: W });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onOut    = (e: MouseEvent) => {
      if (!btnRef.current?.contains(e.target as Node) && !panelRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    const onEsc    = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onOut);
    document.addEventListener('keydown',   onEsc);
    window.addEventListener('scroll',      onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onOut);
      document.removeEventListener('keydown',   onEsc);
      window.removeEventListener('scroll',      onScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => open ? setOpen(false) : openPanel()}
        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold
                    border transition-all whitespace-nowrap select-none
                    ${isActive
                      ? 'bg-[#6900FD] border-[#6900FD] text-white shadow-md shadow-purple-500/20'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800 shadow-sm'}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        {isActive ? activeLabel : label}
        <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          style={{ ...style, position: 'fixed', zIndex: 9990 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 overflow-hidden
                     animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
        >
          {options.map(opt => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full text-left flex items-center justify-between gap-3
                          px-4 py-2.5 text-sm transition-colors
                          ${value === opt.value
                            ? 'text-[#6900FD] font-semibold bg-purple-50/80'
                            : 'text-slate-700 hover:bg-slate-50'}`}
            >
              {opt.label}
              {value === opt.value && (
                <span className="w-4 h-4 rounded-full bg-[#6900FD] flex items-center
                                 justify-center shrink-0">
                  <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                </span>
              )}
            </button>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

/* ─── Amount range dropdown ───────────────────────────────────────── */
interface AmountDropdownProps {
  min: string; max: string;
  onApply: (min: string, max: string) => void;
}
function AmountFilterDropdown({ min, max, onApply }: AmountDropdownProps) {
  const [open, setOpen]   = useState(false);
  const btnRef            = useRef<HTMLButtonElement>(null);
  const panelRef          = useRef<HTMLDivElement>(null);
  const [lMin, setLMin]   = useState(min);
  const [lMax, setLMax]   = useState(max);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const isActive  = min !== '' || max !== '';
  const chipLabel = isActive
    ? (min && max ? `$${min}–$${max}` : min ? `Over $${min}` : `Under $${max}`)
    : 'Amount';

  const PRESETS = [
    { label: 'Any amount',  min: '',    max: ''    },
    { label: 'Under $50',   min: '',    max: '50'  },
    { label: '$50 – $200',  min: '50',  max: '200' },
    { label: '$200 – $500', min: '200', max: '500' },
    { label: 'Over $500',   min: '500', max: ''    },
  ];

  const openPanel = () => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const W = 248;
    setStyle({ top: r.bottom + 6, left: Math.min(r.left, window.innerWidth - W - 8), width: W });
    setLMin(min); setLMax(max);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onOut    = (e: MouseEvent) => {
      if (!btnRef.current?.contains(e.target as Node) && !panelRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    const onEsc    = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onOut);
    document.addEventListener('keydown',   onEsc);
    window.addEventListener('scroll',      onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onOut);
      document.removeEventListener('keydown',   onEsc);
      window.removeEventListener('scroll',      onScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => open ? setOpen(false) : openPanel()}
        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold
                    border transition-all whitespace-nowrap select-none
                    ${isActive
                      ? 'bg-[#6900FD] border-[#6900FD] text-white shadow-md shadow-purple-500/20'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800 shadow-sm'}`}
      >
        <DollarSign className="w-3.5 h-3.5 shrink-0" />
        {chipLabel}
        <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          style={{ ...style, position: 'fixed', zIndex: 9990 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden
                     animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
        >
          {/* Preset list */}
          <div className="p-2 border-b border-slate-100">
            {PRESETS.map(p => {
              const sel = p.min === min && p.max === max;
              return (
                <button
                  key={p.label}
                  onClick={() => { onApply(p.min, p.max); setOpen(false); }}
                  className={`w-full text-left flex items-center justify-between gap-3
                              px-3 py-2 rounded-xl text-sm transition-colors
                              ${sel ? 'text-[#6900FD] font-semibold bg-purple-50' : 'text-slate-700 hover:bg-slate-50'}`}
                >
                  {p.label}
                  {sel && (
                    <span className="w-4 h-4 rounded-full bg-[#6900FD] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom range inputs */}
          <div className="p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              Custom Range
            </p>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2
                                 text-slate-400 text-sm select-none pointer-events-none">$</span>
                <input
                  type="number" min="0" placeholder="Min"
                  value={lMin}
                  onChange={e => setLMin(e.target.value)}
                  className="w-full pl-6 pr-2 py-2 rounded-xl border border-slate-200 text-sm
                             focus:outline-none focus:ring-2 focus:ring-purple-400/30
                             focus:border-purple-400 transition-all"
                />
              </div>
              <span className="text-slate-400 text-sm shrink-0">–</span>
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2
                                 text-slate-400 text-sm select-none pointer-events-none">$</span>
                <input
                  type="number" min="0" placeholder="Max"
                  value={lMax}
                  onChange={e => setLMax(e.target.value)}
                  className="w-full pl-6 pr-2 py-2 rounded-xl border border-slate-200 text-sm
                             focus:outline-none focus:ring-2 focus:ring-purple-400/30
                             focus:border-purple-400 transition-all"
                />
              </div>
            </div>
            <button
              onClick={() => { onApply(lMin, lMax); setOpen(false); }}
              className="mt-3 w-full py-2.5 rounded-xl bg-[#6900FD] hover:bg-[#5B00DB]
                         text-white text-xs font-bold transition-colors shadow-sm"
            >
              Apply Range
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ─── Main page ──────────────────────────────────────────────────── */
export function Transactions() {
  const { transactions, deleteTransaction, restoreTransaction } = useFinance();

  const [filterType,      setFilterType]      = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory,  setFilterCategory]  = useState('all');
  const [filterDate,      setFilterDate]      = useState('all');
  const [filterAmountMin, setFilterAmountMin] = useState('');
  const [filterAmountMax, setFilterAmountMax] = useState('');
  const [searchQuery,     setSearchQuery]     = useState('');
  const [isAddOpen,   setIsAddOpen]   = useState(false);
  const [menuTxId,    setMenuTxId]    = useState<string | null>(null);
  const [menuAnchor,  setMenuAnchor]  = useState<DOMRect | null>(null);
  const [editingTx,   setEditingTx]   = useState<Transaction | null>(null);
  const [deletingTx,  setDeletingTx]  = useState<Transaction | null>(null);

  /* ── Row highlight after undo ── */
  const [restoredId,  setRestoredId]  = useState<string | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /*
   * seenIds — tracks which transaction IDs have already been rendered.
   * Rows already on screen (e.g. after a filter change) skip their enter
   * animation. Only genuinely new rows (undo-restores, fresh additions)
   * play the slide-in.
   */
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => () => {
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
  }, []);

  const { formatCurrency } = useCurrency();

  /* ── Derived filter data ── */
  const allCategories   = Array.from(new Set(transactions.map(t => t.category))).sort();
  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    ...allCategories.map(c => ({ value: c, label: c })),
  ];

  const hasActiveFilters =
    filterType !== 'all' || filterCategory !== 'all' ||
    filterDate !== 'all' || filterAmountMin !== '' || filterAmountMax !== '';

  const clearAllFilters = () => {
    setFilterType('all'); setFilterCategory('all');
    setFilterDate('all'); setFilterAmountMin(''); setFilterAmountMax('');
    setSearchQuery('');
  };

  /* ── Filtering: search · type · category · date · amount ── */
  const filteredTransactions = transactions.filter(tx => {
    // Search: description · category · numeric amount
    if (searchQuery.trim()) {
      const q    = searchQuery.toLowerCase().trim();
      const numQ = q.replace(/[^0-9.]/g, '');
      const hit  =
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (numQ && tx.amount.toString().includes(numQ)) ||
        formatCurrency(tx.amount).toLowerCase().includes(q);
      if (!hit) return false;
    }
    // Type
    if (filterType !== 'all' && tx.type !== filterType) return false;
    // Category
    if (filterCategory !== 'all' && tx.category !== filterCategory) return false;
    // Date
    if (filterDate !== 'all') {
      const txDate     = new Date(tx.date);
      const now        = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (filterDate === 'today' && txDate < todayStart) return false;
      if (filterDate === 'week') {
        const wk = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
        if (txDate < wk) return false;
      }
      if (filterDate === 'month') {
        const ms = new Date(now.getFullYear(), now.getMonth(), 1);
        if (txDate < ms) return false;
      }
      if (filterDate === 'last-month') {
        const lms = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lme = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        if (txDate < lms || txDate > lme) return false;
      }
      if (filterDate === '3-months') {
        const cut = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        if (txDate < cut) return false;
      }
    }
    // Amount
    const minA = parseFloat(filterAmountMin);
    const maxA = parseFloat(filterAmountMax);
    if (!isNaN(minA) && tx.amount < minA) return false;
    if (!isNaN(maxA) && tx.amount > maxA) return false;
    return true;
  });

  const handleMenuOpen = (e: React.MouseEvent<HTMLButtonElement>, tx: Transaction) => {
    e.stopPropagation();
    if (menuTxId === tx.id) { setMenuTxId(null); return; }
    setMenuAnchor((e.currentTarget as HTMLButtonElement).getBoundingClientRect());
    setMenuTxId(tx.id);
  };

  const closeMenu = useCallback(() => setMenuTxId(null), []);

  /* ── Undo: restore the transaction and play the enter animation ── */
  const handleUndo = useCallback((snapshot: Transaction, toastId: string | number) => {
    toast.dismiss(toastId);

    // Removing from seenIds ensures the restored row gets its enter animation
    seenIds.current.delete(snapshot.id);
    restoreTransaction(snapshot);

    // Violet highlight + "Restored" pill
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    setRestoredId(snapshot.id);
    highlightTimer.current = setTimeout(() => setRestoredId(null), 2000);

    // Brief confirmation toast
    toast.custom(
      () => <RestoredToast description={snapshot.description} />,
      { duration: 2400, unstyled: true },
    );
  }, [restoreTransaction]);

  /* ── Delete: remove from state → AnimatePresence plays exit anim ── */
  const handleConfirmDelete = () => {
    if (!deletingTx) return;
    const snapshot = { ...deletingTx };
    setDeletingTx(null);

    // Remove from seenIds so an undo-restore will animate
    seenIds.current.delete(snapshot.id);
    deleteTransaction(snapshot.id);

    toast.custom(
      (toastId) => (
        <DeleteToast
          snapshot={snapshot}
          toastId={toastId}
          onUndo={handleUndo}
          onDismiss={(id) => toast.dismiss(id)}
        />
      ),
      // duration: Infinity — DeleteToast manages its own lifecycle;
      // calls toast.dismiss() only after its exit animation completes.
      // className applied to sonner's li so we can suppress its competing exit transition.
      { duration: Infinity, unstyled: true, className: 'fw-toast-shell' },
    );
  };

  const menuTx = transactions.find(t => t.id === menuTxId) ?? null;

  const groups = groupTransactions(filteredTransactions);

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-6 animate-in fade-in duration-500">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Transactions</h1>
          <p className="text-slate-500 mt-1">View and manage all your income and expenses.</p>
        </div>
        <Button
          onClick={() => setIsAddOpen(true)}
          className="bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full px-6
                     shadow-lg shadow-purple-500/20 w-full sm:w-auto
                     inline-flex items-center justify-center gap-2 leading-none"
        >
          <Plus className="w-4 h-4 shrink-0" />
          Add New
        </Button>
      </div>

      {/* ── Empty state ── */}
      {transactions.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400" />

          <div className="flex flex-col items-center text-center px-8 py-20">
            <div className="relative w-28 h-28 mb-8">
              <div className="absolute inset-0 rounded-full border-4 border-dashed border-purple-200 animate-[spin_24s_linear_infinite]" />
              <div className="absolute inset-3 bg-purple-50 rounded-full flex items-center justify-center shadow-inner">
                <Wallet className="w-10 h-10 text-[#6900FD]" />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mb-3">No transactions yet</h2>
            <p className="text-slate-500 text-sm leading-relaxed max-w-sm mb-2">
              Add your first transaction to start building a clear picture of your finances.
            </p>
            <p className="text-slate-400 text-xs mb-10">
              Track income, log expenses, and watch your totals update in real time.
            </p>

            <div className="flex flex-wrap justify-center gap-3 mb-10">
              {[
                { icon: TrendingUp, label: 'Log income sources',      bg: 'bg-emerald-50', ring: 'ring-emerald-100', text: 'text-emerald-600' },
                { icon: CreditCard, label: 'Track your expenses',     bg: 'bg-rose-50',    ring: 'ring-rose-100',    text: 'text-rose-500'   },
                { icon: PieChart,   label: 'See spending categories',  bg: 'bg-blue-50',   ring: 'ring-blue-100',    text: 'text-blue-500'   },
              ].map(({ icon: Icon, label, bg, ring, text }) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full
                              text-xs font-medium ${bg} ${text} ring-1 ${ring}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </span>
              ))}
            </div>

            <button
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-2.5 bg-[#6900FD] hover:bg-[#5B00DB]
                         text-white font-semibold text-sm px-8 py-4 rounded-full
                         shadow-xl shadow-purple-500/30 transition-all
                         hover:scale-105 hover:shadow-purple-500/40 active:scale-100"
            >
              <Plus className="w-4 h-4" />
              Add Your First Transaction
            </button>
            <p className="mt-5 text-xs text-slate-400">
              You can add income or an expense — it only takes a few seconds.
            </p>
          </div>
        </div>

      ) : (
        /* ── Populated state ── */
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">

          {/* ════════ TOOLBAR ════════ */}
          <div className="px-5 pt-5 pb-4 border-b border-slate-100 space-y-3">

            {/* ── Search bar ── */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4
                                 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by name, category, or amount…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl
                           py-2.5 pl-10 pr-10 text-sm placeholder:text-slate-400
                           focus:outline-none focus:ring-2 focus:ring-purple-500/20
                           focus:border-purple-400 focus:bg-white transition-all"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{   opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.13 }}
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full
                               bg-slate-200 hover:bg-slate-300 flex items-center justify-center
                               text-slate-500 transition-colors"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* ── Filter row ── */}
            <div className="flex items-center gap-2 flex-wrap">

              {/* Type pill toggle */}
              <div className="flex p-0.5 bg-slate-100 rounded-xl shrink-0">
                {(['all', 'income', 'expense'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilterType(f)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-[9px] transition-all
                                ${filterType === f
                                  ? `bg-white shadow-sm ${
                                      f === 'income'  ? 'text-emerald-600' :
                                      f === 'expense' ? 'text-rose-600'    : 'text-slate-700'}`
                                  : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

              {/* Thin divider */}
              <div className="w-px h-5 bg-slate-200 shrink-0" />

              {/* Category dropdown */}
              <FilterDropdown
                label="Category" value={filterCategory}
                options={categoryOptions} onChange={setFilterCategory}
                icon={Tag}
              />

              {/* Date dropdown */}
              <FilterDropdown
                label="Date" value={filterDate}
                options={DATE_OPTIONS} onChange={setFilterDate}
                icon={Calendar}
              />

              {/* Amount dropdown */}
              <AmountFilterDropdown
                min={filterAmountMin} max={filterAmountMax}
                onApply={(mn, mx) => { setFilterAmountMin(mn); setFilterAmountMax(mx); }}
              />

              {/* Clear all */}
              <AnimatePresence>
                {(hasActiveFilters || !!searchQuery) && (
                  <motion.button
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{   opacity: 0, x: -6 }}
                    transition={{ duration: 0.15 }}
                    onClick={clearAllFilters}
                    className="flex items-center gap-1 text-xs font-semibold text-slate-400
                               hover:text-rose-500 transition-colors whitespace-nowrap"
                  >
                    <XIcon className="w-3 h-3" />
                    Clear all
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Live results counter */}
              <div className="ml-auto pl-1">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${filteredTransactions.length}-${transactions.length}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y:  0 }}
                    transition={{ duration: 0.18 }}
                    className="text-xs text-slate-400 whitespace-nowrap tabular-nums"
                  >
                    <span className="font-semibold text-slate-600">{filteredTransactions.length}</span>
                    {(hasActiveFilters || !!searchQuery)
                      ? ` of ${transactions.length} transactions`
                      : ` transaction${transactions.length !== 1 ? 's' : ''}`}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {/* ── Active filter chips ── */}
            <AnimatePresence>
              {(hasActiveFilters || !!searchQuery) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{   opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center gap-2 flex-wrap overflow-hidden pt-0.5"
                >
                  {searchQuery && (
                    <FilterChip
                      label={`"${searchQuery.slice(0, 20)}${searchQuery.length > 20 ? '…' : ''}"`}
                      onRemove={() => setSearchQuery('')}
                    />
                  )}
                  {filterType !== 'all' && (
                    <FilterChip
                      label={filterType === 'income' ? 'Income' : 'Expense'}
                      color={filterType === 'income' ? 'emerald' : 'rose'}
                      onRemove={() => setFilterType('all')}
                    />
                  )}
                  {filterCategory !== 'all' && (
                    <FilterChip label={filterCategory} onRemove={() => setFilterCategory('all')} />
                  )}
                  {filterDate !== 'all' && (
                    <FilterChip
                      label={DATE_OPTIONS.find(d => d.value === filterDate)?.label ?? filterDate}
                      onRemove={() => setFilterDate('all')}
                    />
                  )}
                  {(filterAmountMin || filterAmountMax) && (
                    <FilterChip
                      label={
                        filterAmountMin && filterAmountMax
                          ? `$${filterAmountMin} – $${filterAmountMax}`
                          : filterAmountMin ? `Over $${filterAmountMin}`
                          : `Under $${filterAmountMax}`
                      }
                      onRemove={() => { setFilterAmountMin(''); setFilterAmountMax(''); }}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {/* ════════ END TOOLBAR ════════ */}

          {/* Grouped transaction list */}
          {filteredTransactions.length > 0 ? (
            <div>
              {groups.map(group => {
                const net = group.txs.reduce(
                  (acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount), 0
                );
                return (
                  <div key={group.label}>

                    {/* ── Group header ── */}
                    <div className="px-6 py-2.5 bg-slate-50/70 border-y border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          {group.label}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                          {group.txs.length} {group.txs.length === 1 ? 'transaction' : 'transactions'}
                        </span>
                      </div>
                      <span className={`text-xs font-bold tabular-nums ${net >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {net >= 0 ? '+' : ''}{formatCurrency(net)}
                      </span>
                    </div>

                    {/* ── Rows ── */}
                    <AnimatePresence initial={false}>
                      {group.txs.map(tx => {
                        const isNew      = !seenIds.current.has(tx.id);
                        seenIds.current.add(tx.id);
                        const isRestored = restoredId === tx.id;
                        const catConf    = getCategoryConfig(tx.category);
                        const CatIcon    = catConf.icon;

                        return (
                          <motion.div
                            key={tx.id}
                            initial={isNew ? ROW_ENTER.initial : false}
                            animate={ROW_ENTER.animate}
                            exit={ROW_EXIT}
                            style={{ willChange: 'opacity, transform' }}
                            className={`group flex items-center gap-4 px-6 py-4 border-b border-slate-50
                                        last:border-0 transition-colors duration-700
                                        ${isRestored ? 'bg-violet-50' : 'hover:bg-slate-50/60'}`}
                          >
                            {/* Category icon */}
                            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${catConf.bg} ${catConf.text}`}>
                              <CatIcon className="w-[18px] h-[18px]" />
                            </div>

                            {/* Description + category chip */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-slate-900 text-sm leading-tight">
                                  {tx.description}
                                </p>

                                {/* Restored pill */}
                                <AnimatePresence>
                                  {isRestored && (
                                    <motion.span
                                      initial={{ opacity: 0, scale: 0.8 }}
                                      animate={{ opacity: 1, scale: 1, transition: { duration: 0.2 } }}
                                      exit={{   opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                                                 text-[10px] font-semibold bg-violet-100 text-violet-600"
                                    >
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      Restored
                                    </motion.span>
                                  )}
                                </AnimatePresence>

                                {/* Recurring badge */}
                                {tx.isRecurring && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-[#6900FD]">
                                    <RefreshCw className="w-2.5 h-2.5" />
                                    {tx.recurringFrequency ?? 'recurring'}
                                  </span>
                                )}
                              </div>

                              {/* Category chip */}
                              <span className={`inline-flex items-center mt-1.5 px-2 py-0.5 rounded-md
                                                text-[11px] font-medium ring-1 ring-inset ${catConf.chip}`}>
                                {tx.category}
                              </span>
                            </div>

                            {/* Date — hidden on mobile */}
                            <span className="text-xs text-slate-400 hidden md:block whitespace-nowrap shrink-0">
                              {new Date(tx.date).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric',
                              })}
                            </span>

                            {/* Amount — green income / red expense */}
                            <div className={`text-sm font-bold tabular-nums text-right shrink-0 min-w-[88px] ${
                              tx.type === 'income' ? 'text-emerald-600' : 'text-rose-500'
                            }`}>
                              {tx.type === 'income' ? '+' : '−'}{formatCurrency(tx.amount)}
                            </div>

                            {/* Three-dot menu */}
                            <button
                              onClick={e => handleMenuOpen(e, tx)}
                              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all
                                text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0
                                opacity-0 group-hover:opacity-100 focus:opacity-100
                                ${menuTxId === tx.id ? '!opacity-100 bg-slate-100 text-slate-700' : ''}`}
                              aria-label="Transaction options"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

          ) : (
            /* No-results state */
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <SlidersHorizontal className="w-6 h-6 text-slate-400" />
              </div>
              <p className="font-semibold text-slate-700 mb-1">No results match your filters</p>
              <p className="text-sm text-slate-400 max-w-xs">
                Try adjusting the search query, changing the date range, or clearing some filters.
              </p>
              {(searchQuery || hasActiveFilters) && (
                <button
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold
                             text-[#6900FD] hover:text-purple-700 transition-colors"
                >
                  <XIcon className="w-3.5 h-3.5" />
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Portal dropdown */}
      {menuTxId && menuAnchor && menuTx && (
        <RowMenu
          tx={menuTx}
          anchorRect={menuAnchor}
          onEdit={() => setEditingTx(menuTx)}
          onDelete={() => setDeletingTx(menuTx)}
          onClose={closeMenu}
        />
      )}

      {/* Modals */}
      <AddTransactionModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
      <EditTransactionModal transaction={editingTx} onClose={() => setEditingTx(null)} />
      {deletingTx && (
        <DeleteConfirm
          tx={deletingTx}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingTx(null)}
        />
      )}
    </main>
  );
}