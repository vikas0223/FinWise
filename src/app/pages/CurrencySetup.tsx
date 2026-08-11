import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import {
  Check, Sparkles, ArrowRight, Globe, Search, X,
  ChevronRight, Wand2, RotateCcw, AlertCircle,
  Receipt, BarChart2, Target as TargetIcon, Bell, FileText, Wallet,
  Plus,
} from 'lucide-react';
import { CURRENCIES, EXTENDED_CURRENCIES, ALL_CURRENCIES, Currency, useCurrency } from '../context/CurrencyContext';
import { useBudget } from '../context/BudgetContext';
import { useGoals } from '../context/GoalsContext';
import { AUTO_ALLOC_RULES, autoAllocate } from '../utils/budgetUtils';
import { useAuth } from '../context/AuthContext';
import type { GoalColor } from '../context/GoalsContext';

/* ── Constants ───────────────────────────────────────────────────── */
const TOTAL_STEPS = 3;

const CURRENCY_USED_FOR = [
  { icon: Receipt,   label: 'Transactions' },
  { icon: Wallet,    label: 'Budgets'      },
  { icon: TargetIcon,label: 'Goals'        },
  { icon: BarChart2, label: 'Analytics'    },
  { icon: Bell,      label: 'Notifications'},
  { icon: FileText,  label: 'Reports'      },
];

const GOAL_TEMPLATES: { name: string; emoji: string; color: GoalColor; description: string }[] = [
  { name: 'Emergency Fund', emoji: '🛡️', color: 'emerald', description: 'Your financial safety net'  },
  { name: 'Vacation Fund',  emoji: '✈️', color: 'blue',    description: 'Explore the world'          },
  { name: 'New Laptop',     emoji: '💻', color: 'purple',  description: 'Level up your work'         },
  { name: 'Dream Home',     emoji: '🏠', color: 'amber',   description: 'Your perfect space'         },
];

/* ── Step indicator ──────────────────────────────────────────────── */
function StepDots({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-7">
      {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map(s => (
        <motion.div
          key={s}
          animate={{
            width:   s === step ? 24 : 8,
            opacity: s <= step  ? 1  : 0.3,
          }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className={`h-2 rounded-full ${s <= step ? 'bg-[#6900FD]' : 'bg-slate-200'}`}
        />
      ))}
    </div>
  );
}

/* ── Currency card ───────────────────────────────────────────────── */
function CurrencyCard({ c, selected, onClick }: { c: Currency; selected: boolean; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, boxShadow: '0 6px 20px rgba(105,0,253,0.10)' }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      transition={{ duration: 0.15 }}
      className={`relative flex flex-col items-center gap-1.5 py-4 px-2 rounded-2xl border-2
                  transition-colors duration-200 cursor-pointer select-none w-full text-center
                  ${selected
                    ? 'border-[#6900FD] bg-purple-50 shadow-md shadow-purple-200/50'
                    : 'border-slate-100 bg-white hover:border-purple-200 hover:bg-purple-50/30'
                  }`}
    >
      <span className="text-3xl leading-none">{c.flag}</span>
      <span className={`text-lg font-black leading-none ${selected ? 'text-[#6900FD]' : 'text-slate-700'}`}>
        {c.symbol}
      </span>
      <span className={`text-[11px] font-bold uppercase tracking-wide ${selected ? 'text-[#6900FD]' : 'text-slate-500'}`}>
        {c.code}
      </span>
      <span className="text-[10px] text-slate-400 leading-tight line-clamp-1 px-1 w-full">
        {c.name}
      </span>
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#6900FD]
                       flex items-center justify-center shadow-sm"
          >
            <Check className="w-3 h-3 text-white stroke-[3]" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* ── Searchable currency picker ──────────────────────────────────── */
function CurrencyPickerModal({
  current, onSelect, onClose,
}: { current: Currency; onSelect: (c: Currency) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const inputRef          = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_CURRENCIES;
    return ALL_CURRENCIES.filter(c =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.symbol.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden
                   shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[600px]"
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-900">All Currencies</h3>
            <p className="text-xs text-slate-400 mt-0.5">{ALL_CURRENCIES.length} currencies available</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-100 flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search currencies..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200
                         text-sm placeholder:text-slate-400
                         focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">No currencies found for "{query}"</div>
          ) : filtered.map(c => {
            const isSelected = current.code === c.code;
            return (
              <button
                key={c.code}
                onClick={() => { onSelect(c); onClose(); }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 transition-colors
                            border-b border-slate-50 last:border-0
                            ${isSelected ? 'bg-purple-50' : 'hover:bg-slate-50'}`}
              >
                <span className="text-2xl leading-none w-8 flex-shrink-0">{c.flag}</span>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">{c.code}</span>
                    <span className="text-sm text-slate-400">{c.symbol}</span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{c.name}</p>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#6900FD] stroke-[3] flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Selected currency summary (replaces fake preview) ───────────── */
function SelectedCurrencySummary({ c }: { c: Currency }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={c.code}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4"
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-3 pb-3 border-b border-purple-100">
          <span className="text-3xl leading-none">{c.flag}</span>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-0.5">Selected Currency</p>
            <p className="text-sm font-bold text-slate-900">
              {c.name} <span className="text-[#6900FD]">({c.symbol})</span>
            </p>
          </div>
        </div>

        {/* Used for */}
        
        

      </motion.div>
    </AnimatePresence>
  );
}

/* ── Step 1: Currency selection ──────────────────────────────────── */
function StepCurrency({
  selected, onSelect, onNext,
}: { selected: Currency; onSelect: (c: Currency) => void; onNext: () => void }) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <>
      {/* 4-column top row */}
      <div className="grid grid-cols-4 gap-2 mb-2">
        {CURRENCIES.slice(0, 4).map(c => (
          <CurrencyCard key={c.code} c={c} selected={selected.code === c.code} onClick={() => onSelect(c)} />
        ))}
      </div>
      {/* 3-column bottom row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {CURRENCIES.slice(4).map(c => (
          <CurrencyCard key={c.code} c={c} selected={selected.code === c.code} onClick={() => onSelect(c)} />
        ))}
      </div>

      {/* Selected currency summary */}
      <SelectedCurrencySummary c={selected} />

      {/* More currencies */}
      <button
        onClick={() => setPickerOpen(true)}
        className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 rounded-xl
                   border border-dashed border-slate-200 text-slate-500 text-sm font-medium
                   hover:border-[#6900FD]/40 hover:text-[#6900FD] hover:bg-purple-50/40 transition-all duration-200"
      >
        <Globe className="w-4 h-4" />
        Can't find your currency?&nbsp;
        <span className="font-bold text-[#6900FD]">More Currencies</span>
      </button>

      {/* Continue */}
      <motion.button
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.98 }}
        onClick={onNext}
        className="w-full mt-4 flex items-center justify-center gap-2.5
                   bg-[#6900FD] hover:bg-[#5B00DB] text-white font-bold text-sm
                   py-4 rounded-2xl shadow-lg shadow-purple-500/25 transition-colors duration-200"
      >
        Continue
        <ArrowRight className="w-4 h-4" />
      </motion.button>

      <p className="mt-3 text-xs text-slate-400 text-center">
        You can change this anytime from{' '}
        <span className="text-[#6900FD] font-semibold">Settings → Preferences</span>
      </p>

      <AnimatePresence>
        {pickerOpen && (
          <CurrencyPickerModal current={selected} onSelect={onSelect} onClose={() => setPickerOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}

/* ── Step 2: Monthly budget ──────────────────────────────────────── */
interface CategoryAlloc { category: string; pct: number; limit: number }

function StepBudget({
  currency, onDone,
}: { currency: Currency; onDone: (total: number, allocs: CategoryAlloc[]) => void }) {
  function fmt(n: number) { return `${currency.symbol}${Math.round(n).toLocaleString(currency.locale)}`; }

  const quickOptions = currency.budgetOptions.slice(0, 3);

  const [selectedQuick, setSelectedQuick] = useState<number | null>(quickOptions[1] ?? null);
  const [customMode,    setCustomMode]    = useState(false);
  const [customVal,     setCustomVal]     = useState('');
  const [showAlloc,     setShowAlloc]     = useState(false);
  const [allocAmounts,  setAllocAmounts]  = useState<Record<string, number>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (customMode) inputRef.current?.focus(); }, [customMode]);

  const total = customMode ? (parseFloat(customVal) || 0) : (selectedQuick ?? 0);

  const allocRows: CategoryAlloc[] = AUTO_ALLOC_RULES.map(r => ({
    category: r.category, pct: r.pct,
    limit: allocAmounts[r.category] !== undefined ? allocAmounts[r.category] : Math.round(total * r.pct),
  }));

  const allocTotal = allocRows.reduce((s, r) => s + r.limit, 0);
  const allocDiff  = allocTotal - total;
  const allocMatch = Math.abs(allocDiff) <= 1;

  useEffect(() => { setAllocAmounts({}); }, [total]);

  const handleAutoAllocate = () => {
    const fresh: Record<string, number> = {};
    AUTO_ALLOC_RULES.forEach(r => { fresh[r.category] = Math.round(total * r.pct); });
    setAllocAmounts(fresh);
  };

  const handleQuick = (n: number) => {
    setSelectedQuick(n); setCustomMode(false); setCustomVal(''); setAllocAmounts({}); setShowAlloc(false);
  };

  const handleContinue = () => {
    const t = total > 0 ? total : (quickOptions[1] ?? 0);
    onDone(t, showAlloc ? allocRows : []);
  };

  return (
    <>
      <p className="text-slate-500 text-sm text-center mb-5 leading-relaxed">
        A monthly spending goal helps FinWise track your progress and send smart budget alerts.
      </p>

      <div className="space-y-2.5 mb-3">
        {quickOptions.map(opt => {
          const isActive = !customMode && selectedQuick === opt;
          return (
            <motion.button
              key={opt}
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              onClick={() => handleQuick(opt)}
              className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl border-2
                          transition-all duration-150 text-left
                          ${isActive ? 'border-[#6900FD] bg-purple-50 shadow-md shadow-purple-200/40' : 'border-slate-100 bg-white hover:border-purple-200 hover:bg-purple-50/20'}`}
            >
              <div>
                <p className={`text-lg font-black tabular-nums ${isActive ? 'text-[#6900FD]' : 'text-slate-800'}`}>{fmt(opt)}</p>
                <p className="text-xs text-slate-400 mt-0.5">{fmt(Math.round(opt / 30))}/day</p>
              </div>
              {isActive && (
                <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="w-6 h-6 rounded-full bg-[#6900FD] flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                </motion.div>
              )}
            </motion.button>
          );
        })}

        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
          onClick={() => { setCustomMode(true); setSelectedQuick(null); setAllocAmounts({}); setShowAlloc(false); }}
          className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl border-2
                      transition-all duration-150 text-left
                      ${customMode ? 'border-[#6900FD] bg-purple-50' : 'border-dashed border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/20'}`}
        >
          <span className={`text-sm font-semibold ${customMode ? 'text-[#6900FD]' : 'text-slate-500'}`}>Custom Amount</span>
          {!customMode && <ChevronRight className="w-4 h-4 text-slate-400" />}
        </motion.button>

        <AnimatePresence>
          {customMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }} className="overflow-hidden"
            >
              <div className="relative mt-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-lg select-none">{currency.symbol}</span>
                <input ref={inputRef} type="number" min="1" placeholder="Enter amount" value={customVal}
                  onChange={e => setCustomVal(e.target.value)}
                  className="w-full pl-10 pr-4 py-4 rounded-2xl border-2 border-[#6900FD]/30 bg-white
                             text-lg font-bold placeholder:text-slate-300
                             focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all" />
              </div>
              {customVal && parseFloat(customVal) > 0 && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-slate-400 mt-1.5 px-1">
                  ≈ {fmt(Math.round(parseFloat(customVal) / 30))}/day
                </motion.p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Category allocation */}
      {total > 0 && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mb-4">
          <button
            onClick={() => setShowAlloc(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl
                       bg-purple-50 border border-purple-100 hover:bg-purple-100/60 transition-all duration-200 text-left"
          >
            <div className="flex items-center gap-2.5">
              <Wand2 className="w-4 h-4 text-[#6900FD]" />
              <div>
                <p className="text-sm font-semibold text-[#6900FD]">Set category budgets</p>
                <p className="text-xs text-slate-400 mt-0.5">Allocate your budget across categories</p>
              </div>
            </div>
            <motion.div animate={{ rotate: showAlloc ? 90 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronRight className="w-4 h-4 text-[#6900FD]" />
            </motion.div>
          </button>

          <AnimatePresence>
            {showAlloc && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden"
              >
                <div className="mt-3 bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Category Limits</p>
                    <div className="flex gap-2">
                      <button onClick={handleAutoAllocate}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6900FD] text-white hover:bg-[#5B00DB] transition-colors">
                        <Wand2 className="w-3 h-3" /> Auto Allocate
                      </button>
                      <button onClick={() => setAllocAmounts({})}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                        <RotateCcw className="w-3 h-3" /> Reset
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">Recommended: Food 30% · Bills 25% · Shopping 20% · Entertainment 10% · Healthcare 10% · Other 5%</p>
                  <div className="space-y-2">
                    {allocRows.map(row => {
                      const barPct = total > 0 ? Math.min((row.limit / total) * 100, 100) : 0;
                      return (
                        <div key={row.category} className="space-y-1">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-semibold text-slate-700 w-28 flex-shrink-0">{row.category}</span>
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <motion.div animate={{ width: `${barPct}%` }} transition={{ duration: 0.4 }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-[#6900FD]" />
                            </div>
                            <div className="relative flex-shrink-0 w-28">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs select-none">{currency.symbol}</span>
                              <input type="number" min="0" value={row.limit}
                                onChange={e => setAllocAmounts(prev => ({ ...prev, [row.category]: parseFloat(e.target.value) || 0 }))}
                                className="w-full pl-6 pr-2 py-1.5 text-xs font-bold text-slate-800
                                           bg-slate-50 border border-slate-200 rounded-lg text-right
                                           focus:outline-none focus:border-[#6900FD] focus:ring-1 focus:ring-[#6900FD]/20 transition-all" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className={`flex items-center justify-between pt-2 border-t text-xs font-semibold
                                  ${allocMatch ? 'border-emerald-100' : 'border-amber-100'}`}>
                    <span className="text-slate-500">Allocated</span>
                    <div className="flex items-center gap-2">
                      <span className={allocMatch ? 'text-emerald-600' : 'text-amber-600'}>{fmt(allocTotal)}</span>
                      <span className="text-slate-400">/</span>
                      <span className="text-slate-700">{fmt(total)}</span>
                      {!allocMatch && (
                        <div className="flex items-center gap-1 text-amber-600">
                          <AlertCircle className="w-3 h-3" />
                          <span>{allocDiff > 0 ? `+${fmt(Math.abs(allocDiff))} over` : `${fmt(Math.abs(allocDiff))} under`}</span>
                        </div>
                      )}
                      {allocMatch && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-slate-100" />
        <button onClick={() => onDone(quickOptions[1] ?? 0, [])} className="text-xs text-slate-400 hover:text-slate-600 font-medium whitespace-nowrap transition-colors">
          Skip for now
        </button>
        <div className="flex-1 h-px bg-slate-100" />
      </div>

      <motion.button
        whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.98 }}
        onClick={handleContinue}
        className="w-full flex items-center justify-center gap-2.5 font-bold text-sm
                   py-4 rounded-2xl shadow-lg transition-all duration-200
                   bg-[#6900FD] hover:bg-[#5B00DB] text-white shadow-purple-500/25"
      >
        Continue
        <ArrowRight className="w-4 h-4" />
      </motion.button>
    </>
  );
}

/* ── Step 3: Optional savings goal ───────────────────────────────── */
function StepGoal({
  currency, onDone, onSkip,
}: {
  currency: Currency;
  onDone:  (goal: { name: string; emoji: string; targetAmount: number; color: GoalColor }) => void;
  onSkip:  () => void;
}) {
  function fmt(n: number) { return `${currency.symbol}${Math.round(n).toLocaleString(currency.locale)}`; }

  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const [goalName,  setGoalName]  = useState('');
  const [targetVal, setTargetVal] = useState('');
  const [customGoal, setCustomGoal] = useState(false);

  const handleTemplate = (i: number) => {
    setSelectedTemplate(i);
    setGoalName(GOAL_TEMPLATES[i].name);
    setCustomGoal(false);
    setTargetVal('');
  };

  const handleCustom = () => {
    setSelectedTemplate(null);
    setCustomGoal(true);
    setGoalName('');
    setTargetVal('');
  };

  const canContinue = goalName.trim() && parseFloat(targetVal) > 0;

  const handleDone = () => {
    if (!canContinue) return;
    const tpl = selectedTemplate !== null ? GOAL_TEMPLATES[selectedTemplate] : null;
    onDone({
      name:         goalName.trim(),
      emoji:        tpl?.emoji ?? '🎯',
      targetAmount: parseFloat(targetVal),
      color:        (tpl?.color ?? 'purple') as GoalColor,
    });
  };

  return (
    <>
      <p className="text-slate-500 text-sm text-center mb-5 leading-relaxed">
        Start with a savings goal to keep you motivated. You can add more later.
      </p>

      {/* Template cards */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {GOAL_TEMPLATES.map((t, i) => {
          const isActive = selectedTemplate === i;
          return (
            <motion.button
              key={t.name}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => handleTemplate(i)}
              className={`flex flex-col items-start gap-1 p-3.5 rounded-2xl border-2 transition-all text-left
                          ${isActive ? 'border-[#6900FD] bg-purple-50 shadow-sm shadow-purple-200/50' : 'border-slate-100 bg-white hover:border-purple-200'}`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-2xl">{t.emoji}</span>
                {isActive && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="w-5 h-5 rounded-full bg-[#6900FD] flex items-center justify-center">
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  </motion.div>
                )}
              </div>
              <p className={`text-sm font-bold ${isActive ? 'text-[#6900FD]' : 'text-slate-800'}`}>{t.name}</p>
              <p className="text-[11px] text-slate-400">{t.description}</p>
            </motion.button>
          );
        })}

        {/* Custom goal card */}
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={handleCustom}
          className={`flex flex-col items-start gap-1 p-3.5 rounded-2xl border-2 transition-all text-left col-span-2
                      ${customGoal ? 'border-[#6900FD] bg-purple-50' : 'border-dashed border-slate-200 bg-white hover:border-purple-300'}`}
        >
          <div className="flex items-center gap-2">
            <Plus className={`w-5 h-5 ${customGoal ? 'text-[#6900FD]' : 'text-slate-400'}`} />
            <span className={`text-sm font-semibold ${customGoal ? 'text-[#6900FD]' : 'text-slate-500'}`}>Custom Goal</span>
          </div>
        </motion.button>
      </div>

      {/* Goal name + amount inputs */}
      <AnimatePresence>
        {(selectedTemplate !== null || customGoal) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}
            className="overflow-hidden space-y-3 mb-4"
          >
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
                Goal Name
              </label>
              <input
                type="text"
                placeholder="e.g. Emergency Fund"
                value={goalName}
                onChange={e => setGoalName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-medium
                           focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
                Target Amount
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none">{currency.symbol}</span>
                <input
                  type="number" min="1"
                  placeholder="0"
                  value={targetVal}
                  onChange={e => setTargetVal(e.target.value)}
                  className="w-full pl-9 pr-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-bold
                             focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] focus:bg-white transition-all"
                />
              </div>
              {targetVal && parseFloat(targetVal) > 0 && (
                <p className="text-xs text-slate-400 mt-1 px-1">Target: {fmt(parseFloat(targetVal))}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skip */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-slate-100" />
        <button onClick={onSkip} className="text-xs text-slate-400 hover:text-slate-600 font-medium whitespace-nowrap transition-colors">
          Skip for now
        </button>
        <div className="flex-1 h-px bg-slate-100" />
      </div>

      {/* CTA */}
      <motion.button
        whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.98 }}
        onClick={handleDone}
        disabled={!canContinue}
        className={`w-full flex items-center justify-center gap-2.5 font-bold text-sm
                    py-4 rounded-2xl shadow-lg transition-all duration-200
                    ${canContinue
                      ? 'bg-[#6900FD] hover:bg-[#5B00DB] text-white shadow-purple-500/25'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
      >
        <Sparkles className="w-4 h-4" />
        Finish Setup
      </motion.button>
    </>
  );
}

/* ── Main page ───────────────────────────────────────────────────── */
export function CurrencySetup() {
  const navigate                                            = useNavigate();
  const { setCurrency, setMonthlyBudget, completeOnboarding } = useCurrency();
  const { setBudgets }                                      = useBudget();
  const { setGoals }                                        = useGoals();
  const { user }                                            = useAuth();
  const firstName = user?.user_metadata?.name?.split(' ')[0] ?? '';

  const [step,     setStep]     = useState<1 | 2 | 3>(1);
  const [selected, setSelected] = useState<Currency>(CURRENCIES[0]);

  const headings: Record<number, { title: string; sub: string }> = {
    1: { title: 'Choose Your Currency',              sub: 'Which currency do you primarily use?'  },
    2: { title: "Set Your Monthly Budget",           sub: `Set a spending goal in ${selected.name}` },
    3: { title: 'Add a Savings Goal',                sub: 'Optional — you can add more later'     },
  };

  /* Finalise onboarding and navigate to dashboard */
  const finish = async () => {
    await completeOnboarding();
    navigate('/');
    // Small delay so the dashboard renders before toast fires
    setTimeout(() => {
      toast.success('🎉 Setup Complete', {
        description: 'Welcome to FinWise. Your financial workspace is ready.',
        duration: 5000,
      });
    }, 400);
  };

  /* Step handlers */
  const handleStepOne = async () => {
    await setCurrency(selected);
    setStep(2);
  };

  const handleStepTwo = async (total: number, allocs: { category: string; pct: number; limit: number }[]) => {
    if (total > 0) await setMonthlyBudget(total);
    if (allocs.length > 0) {
      setBudgets(allocs.map((a, i) => ({
        id: `onboard-${i}-${Date.now()}`, category: a.category, limit: a.limit, period: 'monthly' as const,
      })));
    } else if (total > 0) {
      // Auto-allocate so user has budgets from day one
      setBudgets(autoAllocate(total));
    }
    setStep(3);
  };

  const handleStepThree = async (goal: { name: string; emoji: string; targetAmount: number; color: GoalColor }) => {
    setGoals(prev => [{
      ...goal,
      id:          `goal-${Date.now()}`,
      savedAmount: 0,
      createdAt:   new Date().toISOString(),
    }, ...prev]);
    await finish();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F1FD] via-white to-[#EDE8FF] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-[-120px] left-[-120px] w-[480px] h-[480px] rounded-full bg-purple-200/25 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-80px] right-[-80px] w-[380px] h-[380px] rounded-full bg-violet-300/20 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        className="w-full max-w-md relative z-10"
      >
        {/* Welcome header */}
        <div className="text-center mb-7">
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.08 }}
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4
                       bg-gradient-to-br from-[#6900FD] to-purple-400 shadow-xl shadow-purple-500/30"
          >
            <Globe className="w-7 h-7 text-white" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {firstName ? `Welcome, ${firstName}! 👋` : 'Welcome to FinWise! 👋'}
            </h1>
            <p className="text-slate-500 text-sm mt-1">Let's personalise your financial experience</p>
          </motion.div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-slate-100/80 overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-violet-400 via-[#6900FD] to-purple-400" />
          <div className="p-6">
            <StepDots step={step} />

            {/* Step heading */}
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="text-center mb-6"
              >
                <h2 className="text-lg font-bold text-slate-900">{headings[step].title}</h2>
                <p className="text-sm text-slate-500 mt-0.5">{headings[step].sub}</p>
              </motion.div>
            </AnimatePresence>

            {/* Step content */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                  <StepCurrency selected={selected} onSelect={setSelected} onNext={handleStepOne} />
                </motion.div>
              )}
              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                  <StepBudget currency={selected} onDone={handleStepTwo} />
                </motion.div>
              )}
              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                  <StepGoal currency={selected} onDone={handleStepThree} onSkip={finish} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Step {step} of {TOTAL_STEPS} · Takes less than 30 seconds
        </p>
      </motion.div>
    </div>
  );
}
