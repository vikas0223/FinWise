import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance } from '../context/FinanceContext';
import { useBudget, type Budget as BudgetType } from '../context/BudgetContext';
import {
  Plus, AlertTriangle, AlertCircle, CheckCircle,
  MoreHorizontal, Pencil, Trash2, PieChart,
  Utensils, Car, Tv, Heart, Home, Zap,
  GraduationCap, Tag, ShoppingBag, Dumbbell, Coffee,
  Smartphone, ChevronDown, Wallet, TrendingUp, Wand2,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useCurrency } from '../context/CurrencyContext';
import { getMonthlySpendByCategory, autoAllocate } from '../utils/budgetUtils';

/* ─── Types ──────────────────────────────────────────────────────── */
// Budget type is imported from BudgetContext

/* ─── Category config ────────────────────────────────────────────── */
const CATEGORIES = [
  { name: 'Food',          icon: Utensils,      bg: 'bg-orange-100',  text: 'text-orange-600'  },
  { name: 'Dining',        icon: Coffee,        bg: 'bg-orange-100',  text: 'text-orange-600'  },
  { name: 'Transport',     icon: Car,           bg: 'bg-blue-100',    text: 'text-blue-600'    },
  { name: 'Entertainment', icon: Tv,            bg: 'bg-pink-100',    text: 'text-pink-600'    },
  { name: 'Shopping',      icon: ShoppingBag,   bg: 'bg-violet-100',  text: 'text-violet-600'  },
  { name: 'Healthcare',    icon: Heart,         bg: 'bg-rose-100',    text: 'text-rose-600'    },
  { name: 'Bills',         icon: Zap,           bg: 'bg-amber-100',   text: 'text-amber-600'   },
  { name: 'Education',     icon: GraduationCap, bg: 'bg-indigo-100',  text: 'text-indigo-600'  },
  { name: 'Rent',          icon: Home,          bg: 'bg-slate-100',   text: 'text-slate-600'   },
  { name: 'Subscriptions', icon: Smartphone,    bg: 'bg-purple-100',  text: 'text-purple-600'  },
  { name: 'Fitness',       icon: Dumbbell,      bg: 'bg-teal-100',    text: 'text-teal-600'    },
  { name: 'Other',         icon: Tag,           bg: 'bg-slate-100',   text: 'text-slate-500'   },
];

function getCatConf(category: string) {
  return CATEGORIES.find(c => c.name === category)
    ?? { icon: Tag, bg: 'bg-slate-100', text: 'text-slate-500' };
}


/* ─── BudgetCard ─────────────────────────────────────────────────── */
interface BudgetCardProps {
  budget: BudgetType;
  spent:  number;
  onEdit:   () => void;
  onDelete: () => void;
}

const BudgetCard = React.forwardRef<HTMLDivElement, BudgetCardProps>(
function BudgetCard({ budget, spent, onEdit, onDelete }, ref) {
  const { formatCurrency: fmt } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(false);
  const [barReady, setBarReady] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const catConf = getCatConf(budget.category);
  const CatIcon = catConf.icon;

  const rawPct   = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
  const clampPct = Math.min(rawPct, 100);
  const isOver   = rawPct > 100;
  const isNear   = rawPct >= 80 && !isOver;
  const isSafe   = !isNear && !isOver;
  const remaining = budget.limit - spent;

  // Animate bar after mount
  useEffect(() => {
    const t = setTimeout(() => setBarReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menuOpen]);

  const barColor     = isOver ? '#ef4444' : isNear ? '#f59e0b' : '#10b981';
  const cardBorder   = isOver ? 'border-rose-200'  : isNear ? 'border-amber-200'  : 'border-slate-100';
  const pctTextColor = isOver ? 'text-rose-600'    : isNear ? 'text-amber-600'    : 'text-emerald-600';

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.28, ease: [0, 0, 0.2, 1] }}
      className={`bg-white rounded-2xl p-6 border ${cardBorder}
                  shadow-[0_8px_30px_rgb(0,0,0,0.04)]
                  hover:shadow-[0_12px_36px_rgb(0,0,0,0.08)]
                  flex flex-col gap-5 transition-shadow relative`}
    >
      {/* ── Card header ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${catConf.bg} ${catConf.text}`}>
            <CatIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-base leading-tight truncate">
              {budget.category}
            </h3>
            <span className="inline-block mt-0.5 text-[11px] font-medium text-slate-400
                             bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full capitalize">
              {budget.period}
            </span>
          </div>
        </div>

        {/* ⋯ menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="w-8 h-8 flex items-center justify-center rounded-lg
                       text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
            aria-label="Budget options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: -6 }}
                animate={{ opacity: 1, scale: 1,    y: 0  }}
                exit={{   opacity: 0, scale: 0.92, y: -6 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-9 w-44 bg-white rounded-2xl
                           shadow-xl border border-slate-100 py-1.5 z-20 overflow-hidden"
              >
                <button
                  onClick={() => { onEdit(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700
                             hover:bg-purple-50 hover:text-[#6900FD] transition-colors group"
                >
                  <span className="w-7 h-7 flex items-center justify-center rounded-lg
                                   bg-slate-100 group-hover:bg-purple-100 transition-colors">
                    <Pencil className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#6900FD]" />
                  </span>
                  <span className="font-medium">Edit Budget</span>
                </button>
                <div className="mx-3 my-1 border-t border-slate-100" />
                <button
                  onClick={() => { onDelete(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-600
                             hover:bg-rose-50 transition-colors group"
                >
                  <span className="w-7 h-7 flex items-center justify-center rounded-lg
                                   bg-slate-100 group-hover:bg-rose-100 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-slate-500 group-hover:text-rose-600" />
                  </span>
                  <span className="font-medium">Delete</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Progress bar section ── */}
      <div className="space-y-1.5">
        {/* Labels row */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium">{fmt(spent)} spent</span>
          <span className={`text-sm font-bold tabular-nums ${pctTextColor}`}>
            {rawPct.toFixed(0)}%
          </span>
        </div>

        {/* Bar track */}
        <div className="relative h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="absolute top-0 left-0 h-full rounded-full"
            style={{ backgroundColor: barColor }}
            initial={{ width: '0%' }}
            animate={{ width: barReady ? `${clampPct}%` : '0%' }}
            transition={{ duration: 0.9, ease: [0.25, 1, 0.5, 1] }}
          />
        </div>

        {/* Sublabels row */}
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>{fmt(0)}</span>
          <span>Limit: {fmt(budget.limit)}</span>
        </div>
      </div>

      {/* ── Status / warning banner ── */}
      {isOver && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl
                     bg-rose-50 border border-rose-200"
        >
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-px" />
          <div>
            <p className="text-xs font-semibold text-rose-700 leading-snug">
              Budget exceeded by {fmt(spent - budget.limit)}
            </p>
            <p className="text-[11px] text-rose-400 mt-0.5">
              Review your {budget.category.toLowerCase()} expenses to get back on track.
            </p>
          </div>
        </motion.div>
      )}

      {isNear && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl
                     bg-amber-50 border border-amber-200"
        >
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-px" />
          <div>
            <p className="text-xs font-semibold text-amber-700 leading-snug">
              You have used {rawPct.toFixed(0)}% of your budget
            </p>
            <p className="text-[11px] text-amber-500 mt-0.5">
              Only {fmt(remaining)} left this {budget.period}. Spend carefully.
            </p>
          </div>
        </motion.div>
      )}

      {isSafe && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>
            <span className="font-semibold text-emerald-600">{fmt(remaining)}</span>
            {' '}remaining this {budget.period}
          </span>
        </div>
      )}
    </motion.div>
  );
});

/* ─── Add / Edit modal ───────────────────────────────────────────── */
interface BudgetModalProps {
  editingBudget:       BudgetType | null;
  existingCategories:  string[];
  onSave:  (data: Omit<BudgetType, 'id'>) => void;
  onClose: () => void;
}

function BudgetModal({ editingBudget, existingCategories, onSave, onClose }: BudgetModalProps) {
  const [category, setCategory] = useState(editingBudget?.category ?? '');
  const [limit,    setLimit]    = useState(editingBudget?.limit?.toString() ?? '');
  const [period,   setPeriod]   = useState<'monthly' | 'weekly'>(editingBudget?.period ?? 'monthly');
  const [error,    setError]    = useState('');

  const availableCategories = editingBudget
    ? CATEGORIES
    : CATEGORIES.filter(c => !existingCategories.includes(c.name));

  const selectedCat = CATEGORIES.find(c => c.name === category);
  const SelIcon     = selectedCat?.icon ?? Tag;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category)                                    { setError('Please select a category.');   return; }
    const num = parseFloat(limit);
    if (!limit || isNaN(num) || num <= 0)             { setError('Please enter a valid limit.'); return; }
    onSave({ category, limit: num, period });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4
                    bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        exit={{   opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400" />

        <div className="p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-1">
            {editingBudget ? 'Edit Budget' : 'New Budget'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {editingBudget ? 'Update your spending limit.' : 'Set a spending limit for a category.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Category */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
              <div className="relative">
                <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg
                                 flex items-center justify-center pointer-events-none
                                 ${selectedCat?.bg ?? 'bg-slate-100'} ${selectedCat?.text ?? 'text-slate-400'}`}>
                  <SelIcon className="w-3.5 h-3.5" />
                </div>
                <select
                  value={category}
                  onChange={e => { setCategory(e.target.value); setError(''); }}
                  disabled={!!editingBudget}
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-12 pr-10 text-sm
                             focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500
                             transition-all appearance-none disabled:bg-slate-50 disabled:text-slate-500
                             cursor-pointer"
                >
                  <option value="">Select a category…</option>
                  {availableCategories.map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4
                                        text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Limit */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Spending Limit</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400
                                 text-sm font-medium pointer-events-none">$</span>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={limit}
                  onChange={e => { setLimit(e.target.value); setError(''); }}
                  placeholder="0.00"
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-7 pr-4 text-sm
                             focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500
                             transition-all"
                />
              </div>
            </div>

            {/* Period */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Period</label>
              <div className="flex gap-2">
                {(['monthly', 'weekly'] as const).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                      period === p
                        ? 'bg-[#6900FD] text-white border-transparent shadow-lg shadow-purple-500/20'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="text-xs text-rose-600 font-medium flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3.5 rounded-2xl border border-slate-200 text-sm font-semibold
                           text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3.5 rounded-2xl bg-[#6900FD] hover:bg-[#5B00DB] text-white
                           text-sm font-semibold shadow-lg shadow-purple-500/20
                           transition-all hover:-translate-y-px active:translate-y-0"
              >
                {editingBudget ? 'Save Changes' : 'Create Budget'}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────── */
export function Budget() {
  const { formatCurrency: fmt, monthlyBudget } = useCurrency();
  const { transactions } = useFinance();
  const { budgets, setBudgets, loading } = useBudget();

  const [isModalOpen,    setIsModalOpen]    = useState(false);
  const [editingBudget,  setEditingBudget]  = useState<BudgetType | null>(null);
  const [confirmAutoAlloc, setConfirmAutoAlloc] = useState(false);

  // Monthly windowing: only count expenses from the current calendar month
  const spentByCategory = useMemo(
    () => getMonthlySpendByCategory(transactions),
    [transactions],
  );

  const enriched = budgets.map(b => ({ ...b, spent: spentByCategory[b.category] ?? 0 }));

  // Summary numbers
  const totalLimit     = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent     = enriched.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = totalLimit - totalSpent;
  const overallPct     = totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;
  const overCount      = enriched.filter(b => b.spent > b.limit).length;
  const nearCount      = enriched.filter(b => {
    const p = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
    return p >= 80 && p <= 100;
  }).length;
  const alertCount = overCount + nearCount;

  const openAdd  = () => { setEditingBudget(null); setIsModalOpen(true); };
  const openEdit = (b: BudgetType) => { setEditingBudget(b); setIsModalOpen(true); };

  const handleSave = (data: Omit<BudgetType, 'id'>) => {
    if (editingBudget) {
      setBudgets(prev => prev.map(b => b.id === editingBudget.id ? { ...data, id: b.id } : b));
    } else {
      setBudgets(prev => [...prev, { ...data, id: Date.now().toString() }]);
    }
    setEditingBudget(null);
  };

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
        <div className="h-10 w-48 bg-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 h-28 animate-pulse border border-slate-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-48 animate-pulse border border-slate-100" />
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-8 animate-in fade-in duration-500">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Budget</h1>
          <p className="text-slate-500 mt-1">
            Set limits and stay on top of your spending.
            <span className="ml-1 text-xs text-[#6900FD] font-medium">This month only.</span>
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {/* Auto Allocate — only shown when monthlyBudget is set */}
          {monthlyBudget > 0 && (
            <AnimatePresence>
              {!confirmAutoAlloc ? (
                <motion.button
                  key="alloc-btn"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => setConfirmAutoAlloc(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-full border-2 border-[#6900FD]/30
                             text-[#6900FD] text-sm font-semibold hover:bg-purple-50 hover:border-[#6900FD]
                             transition-all duration-200 whitespace-nowrap"
                >
                  <Wand2 className="w-4 h-4" />
                  Auto Allocate
                </motion.button>
              ) : (
                <motion.div
                  key="alloc-confirm"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-purple-50 border-2 border-[#6900FD]/30"
                >
                  <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Replace budgets?</span>
                  <button
                    onClick={() => { setBudgets(autoAllocate(monthlyBudget)); setConfirmAutoAlloc(false); }}
                    className="text-xs font-bold text-[#6900FD] hover:underline"
                  >Yes</button>
                  <button
                    onClick={() => setConfirmAutoAlloc(false)}
                    className="text-xs font-bold text-slate-400 hover:underline"
                  >No</button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
          <Button
            onClick={openAdd}
            disabled={budgets.length >= CATEGORIES.length}
            className="bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full px-6
                       shadow-lg shadow-purple-500/20 flex-1 sm:flex-none disabled:opacity-50
                       inline-flex items-center justify-center gap-2 leading-none"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add Budget
          </Button>
        </div>
      </div>

      {/* ── Summary strip ── */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Budget */}
          <div className="bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6900FD] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Budget</p>
            </div>
            <p className="text-2xl font-bold text-slate-900">{fmt(totalLimit)}</p>
            <p className="text-xs text-slate-400 mt-1">{budgets.length} {budgets.length === 1 ? 'category' : 'categories'}</p>
          </div>

          {/* Total Spent */}
          <div className="bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Spent</p>
            </div>
            <p className="text-2xl font-bold text-slate-900">{fmt(totalSpent)}</p>
            <p className="text-xs text-slate-400 mt-1">{overallPct.toFixed(0)}% of total budget</p>
          </div>

          {/* Remaining */}
          <div className={`bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border
                           ${totalRemaining < 0 ? 'border-rose-200' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                totalRemaining < 0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                <PieChart className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Remaining</p>
            </div>
            <p className={`text-2xl font-bold ${totalRemaining < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {totalRemaining < 0 ? '-' : ''}{fmt(totalRemaining)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {totalRemaining >= 0 ? 'Available to spend' : 'Over total budget'}
            </p>
          </div>

          {/* Alerts */}
          <div className={`bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border ${
            overCount > 0 ? 'border-rose-200' : nearCount > 0 ? 'border-amber-200' : 'border-slate-100'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                overCount > 0  ? 'bg-rose-100 text-rose-600'
                : nearCount > 0 ? 'bg-amber-100 text-amber-600'
                : 'bg-emerald-100 text-emerald-600'
              }`}>
                {overCount > 0  ? <AlertCircle   className="w-4 h-4" />
                : nearCount > 0 ? <AlertTriangle className="w-4 h-4" />
                : <CheckCircle className="w-4 h-4" />}
              </div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Alerts</p>
            </div>
            <p className={`text-2xl font-bold ${
              overCount > 0  ? 'text-rose-600'
              : nearCount > 0 ? 'text-amber-600'
              : 'text-emerald-600'
            }`}>
              {alertCount}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {overCount > 0  ? `${overCount} over limit`
              : nearCount > 0 ? `${nearCount} near limit`
              : 'All within limits'}
            </p>
          </div>
        </div>
      )}

      {/* ── Overall progress bar (when multiple budgets) ── */}
      {budgets.length > 1 && (
        <div className="bg-white rounded-2xl px-6 py-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-semibold text-slate-700">Overall budget usage</span>
            <span className={`text-sm font-bold tabular-nums ${
              overallPct >= 100 ? 'text-rose-600' : overallPct >= 80 ? 'text-amber-600' : 'text-emerald-600'
            }`}>
              {fmt(totalSpent)} / {fmt(totalLimit)}
            </span>
          </div>
          <div className="relative h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className="absolute top-0 left-0 h-full rounded-full"
              style={{
                backgroundColor: overallPct >= 100 ? '#ef4444' : overallPct >= 80 ? '#f59e0b' : '#10b981',
              }}
              initial={{ width: '0%' }}
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 1, ease: [0.25, 1, 0.5, 1], delay: 0.1 }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
            <span>$0</span>
            <span>{overallPct.toFixed(0)}% used</span>
            <span>{fmt(totalLimit)}</span>
          </div>
        </div>
      )}

      {/* ── Budget cards ── */}
      {budgets.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400" />
          <div className="flex flex-col items-center text-center px-8 py-20">
            <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center mb-6">
              <PieChart className="w-10 h-10 text-[#6900FD]" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">No budgets yet</h2>
            <p className="text-slate-500 text-sm max-w-sm mb-8">
              Create spending limits for your categories to stay on track and reach your financial goals.
            </p>
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 bg-[#6900FD] hover:bg-[#5B00DB] text-white
                         font-semibold text-sm px-8 py-4 rounded-full shadow-xl shadow-purple-500/30
                         transition-all hover:scale-105"
            >
              <Plus className="w-4 h-4" />
              Create Your First BudgetType
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {enriched.map(b => (
              <BudgetCard
                key={b.id}
                budget={b}
                spent={b.spent}
                onEdit={() => openEdit(b)}
                onDelete={() => setBudgets(prev => prev.filter(x => x.id !== b.id))}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* ── Modal ── */}
      <AnimatePresence>
        {isModalOpen && (
          <BudgetModal
            editingBudget={editingBudget}
            existingCategories={budgets.map(b => b.category)}
            onSave={handleSave}
            onClose={() => { setIsModalOpen(false); setEditingBudget(null); }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}