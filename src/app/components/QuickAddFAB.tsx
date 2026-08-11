import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Check, Zap, ChevronRight } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { toast } from 'sonner';

/* ─── Category config ────────────────────────────────────────────── */
const EXPENSE_CATS = [
  { name: 'Food',          emoji: '🍔', sel: 'bg-orange-100 ring-orange-300 text-orange-800' },
  { name: 'Transport',     emoji: '🚗', sel: 'bg-sky-100    ring-sky-300    text-sky-800'    },
  { name: 'Shopping',      emoji: '🛍️', sel: 'bg-pink-100   ring-pink-300   text-pink-800'   },
  { name: 'Entertainment', emoji: '🎬', sel: 'bg-violet-100 ring-violet-300 text-violet-800' },
  { name: 'Housing',       emoji: '🏠', sel: 'bg-amber-100  ring-amber-300  text-amber-800'  },
  { name: 'Utilities',     emoji: '⚡', sel: 'bg-yellow-100 ring-yellow-300 text-yellow-800' },
  { name: 'Other',         emoji: '📦', sel: 'bg-slate-100  ring-slate-300  text-slate-800'  },
];

const INCOME_CATS = [
  { name: 'Salary',      emoji: '💼', sel: 'bg-emerald-100 ring-emerald-300 text-emerald-800' },
  { name: 'Freelance',   emoji: '💻', sel: 'bg-blue-100    ring-blue-300    text-blue-800'    },
  { name: 'Investments', emoji: '📈', sel: 'bg-purple-100  ring-purple-300  text-purple-800'  },
  { name: 'Gift',        emoji: '🎁', sel: 'bg-rose-100    ring-rose-300    text-rose-800'    },
  { name: 'Other',       emoji: '💰', sel: 'bg-slate-100   ring-slate-300   text-slate-800'   },
];

const EXPENSE_PRESETS  = [10, 25, 50, 100];
const INCOME_PRESETS   = [500, 1000, 2000, 5000];
const SPRING           = { type: 'spring' as const, stiffness: 340, damping: 26 };
const SPRING_SOFT      = { type: 'spring' as const, stiffness: 260, damping: 24 };

/* ─── Helpers ─────────────────────────────────────────────────────── */
function formatPreset(n: number) {
  return n >= 1000 ? `$${n / 1000}k` : `$${n}`;
}

function isInputFocused() {
  const el = document.activeElement;
  return el instanceof HTMLInputElement
      || el instanceof HTMLTextAreaElement
      || el instanceof HTMLSelectElement
      || (el as HTMLElement)?.contentEditable === 'true';
}

/* ─── Main component ─────────────────────────────────────────────── */
export function QuickAddFAB() {
  const { addTransaction } = useFinance();

  const [open,    setOpen]    = useState(false);
  const [type,    setType]    = useState<'expense' | 'income'>('expense');
  const [amount,  setAmount]  = useState('');
  const [cat,     setCat]     = useState('Food');
  const [note,    setNote]    = useState('');
  const [success, setSuccess] = useState(false);
  const [shake,   setShake]   = useState(false);

  const amountRef  = useRef<HTMLInputElement>(null);
  const panelRef   = useRef<HTMLDivElement>(null);

  const cats    = type === 'expense' ? EXPENSE_CATS    : INCOME_CATS;
  const presets = type === 'expense' ? EXPENSE_PRESETS : INCOME_PRESETS;

  /* Auto-set category when type switches */
  useEffect(() => {
    setCat(type === 'expense' ? 'Food' : 'Salary');
  }, [type]);

  /* Auto-focus amount when panel opens */
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => amountRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  /* Close on outside click */
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) {
        const fab = document.getElementById('quick-add-fab');
        if (!fab?.contains(e.target as Node)) setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /* Keyboard shortcuts */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) { setOpen(false); return; }
      if ((e.key === 'q' || e.key === 'Q') && !open && !isInputFocused()) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  /* Submit */
  const handleSubmit = useCallback(() => {
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      amountRef.current?.focus();
      return;
    }

    addTransaction({
      type,
      amount:      parsed,
      category:    cat,
      description: note.trim() || cat,
      date:        new Date().toISOString().split('T')[0],
    });

    /* Success animation */
    setSuccess(true);

    toast.success(
      `${type === 'expense' ? '💸' : '💰'} ${type === 'expense' ? 'Expense' : 'Income'} of $${parsed.toFixed(2)} added`,
      {
        description: `${cat}${note.trim() ? ` — ${note.trim()}` : ''}`,
        duration:    3500,
      }
    );

    setTimeout(() => {
      setSuccess(false);
      setOpen(false);
      /* Reset form */
      setAmount('');
      setNote('');
      setType('expense');
      setCat('Food');
    }, 820);
  }, [amount, cat, note, type, addTransaction]);

  /* Enter key in amount / note */
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleSubmit(); }
  };

  const isExpense = type === 'expense';
  const hasAmount = parseFloat(amount) > 0;

  return (
    <>
      {/* ── Panel ─────────────────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            key="quick-panel"
            initial={{ opacity: 0, scale: 0.88, y: 24    }}
            animate={{ opacity: 1, scale: 1,    y: 0     }}
            exit={{   opacity: 0, scale: 0.88, y: 20, transition: { duration: 0.18 } }}
            transition={SPRING_SOFT}
            style={{ transformOrigin: 'bottom right' }}
            onMouseDown={e => e.stopPropagation()}
            className="fixed bottom-[5.5rem] right-4 sm:right-6 z-[150]
                       w-[calc(100vw-2rem)] sm:w-[348px]
                       bg-white rounded-3xl shadow-[0_24px_64px_rgba(0,0,0,0.18)]
                       border border-slate-100/80 overflow-hidden"
          >
            {/* Gradient top stripe */}
            <div className={`h-1 w-full ${isExpense
              ? 'bg-gradient-to-r from-rose-400 via-pink-400 to-fuchsia-500'
              : 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500'}`}
            />

            <div className="p-5 space-y-4">

              {/* ── Header ── */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-[#6900FD]/10 flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5 text-[#6900FD]" />
                  </div>
                  <span className="text-sm font-bold text-slate-800 tracking-tight">Quick Add</span>
                  <span className="hidden sm:inline-block text-[10px] font-semibold text-slate-300
                                   bg-slate-100 px-1.5 py-0.5 rounded-md tracking-wider">Q</span>
                </div>

                {/* Expense / Income toggle */}
                <div className="flex items-center bg-slate-100 p-0.5 rounded-full gap-0.5">
                  {(['expense', 'income'] as const).map(t => (
                    <motion.button
                      key={t}
                      onClick={() => setType(t)}
                      whileTap={{ scale: 0.93 }}
                      className={`relative px-3 py-1 rounded-full text-xs font-bold transition-colors duration-150 z-10
                                  ${type === t
                                    ? t === 'expense'
                                      ? 'text-rose-600'
                                      : 'text-emerald-600'
                                    : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      {type === t && (
                        <motion.span
                          layoutId="type-pill"
                          className="absolute inset-0 bg-white rounded-full shadow-sm"
                          transition={SPRING}
                        />
                      )}
                      <span className="relative z-10 capitalize">{t}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* ── Amount input ── */}
              <motion.div
                animate={shake ? { x: [-6, 6, -5, 5, -3, 3, 0] } : {}}
                transition={{ duration: 0.38 }}
                className="relative group"
              >
                <div className={`flex items-center bg-slate-50 border-2 rounded-2xl
                                 overflow-hidden transition-all duration-200
                                 ${hasAmount
                                   ? isExpense
                                     ? 'border-rose-200 bg-rose-50/30'
                                     : 'border-emerald-200 bg-emerald-50/30'
                                   : 'border-slate-200 group-focus-within:border-[#6900FD]/40'}`}
                >
                  <span className={`pl-4 text-2xl font-black select-none transition-colors
                                    ${hasAmount
                                      ? isExpense ? 'text-rose-400' : 'text-emerald-500'
                                      : 'text-slate-300'}`}>
                    $
                  </span>
                  <input
                    ref={amountRef}
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    onKeyDown={handleKey}
                    className="flex-1 bg-transparent pl-1 pr-4 py-3.5 text-2xl font-black
                               text-slate-900 placeholder:text-slate-200
                               focus:outline-none tabular-nums"
                  />
                  {/* Clear */}
                  <AnimatePresence>
                    {amount && (
                      <motion.button
                        key="clear"
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1   }}
                        exit={{   opacity: 0, scale: 0.5  }}
                        transition={{ duration: 0.14 }}
                        type="button"
                        onClick={() => { setAmount(''); amountRef.current?.focus(); }}
                        className="pr-3 text-slate-300 hover:text-slate-500 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 16 16">
                          <circle cx="8" cy="8" r="7" fill="currentColor" opacity=".2"/>
                          <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                        </svg>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* ── Amount presets ── */}
              <div className="flex gap-2">
                {presets.map(p => (
                  <motion.button
                    key={p}
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => { setAmount(String(p)); amountRef.current?.focus(); }}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all
                                ${amount === String(p)
                                  ? isExpense
                                    ? 'bg-rose-100 border-rose-300 text-rose-700'
                                    : 'bg-emerald-100 border-emerald-300 text-emerald-700'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'}`}
                  >
                    {formatPreset(p)}
                  </motion.button>
                ))}
              </div>

              {/* ── Category grid ── */}
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                  Category
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  <AnimatePresence mode="popLayout">
                    {cats.map((c, i) => {
                      const selected = cat === c.name;
                      return (
                        <motion.button
                          key={`${type}-${c.name}`}
                          layout
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1   }}
                          exit={{   opacity: 0, scale: 0.8  }}
                          transition={{ delay: i * 0.03, ...SPRING }}
                          whileTap={{ scale: 0.88 }}
                          type="button"
                          onClick={() => setCat(c.name)}
                          className={`flex flex-col items-center gap-1 py-2 px-1 rounded-2xl
                                      border text-center transition-all duration-150
                                      ${selected
                                        ? `${c.sel} ring-1 border-transparent shadow-sm`
                                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-100'}`}
                        >
                          <span className="text-base leading-none">{c.emoji}</span>
                          <span className={`text-[9px] font-bold leading-tight
                                            ${selected ? '' : 'text-slate-500'}`}>
                            {c.name.length > 6 ? c.name.slice(0, 5) + '…' : c.name}
                          </span>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>

              {/* ── Note (optional) ── */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Add a note… (optional)"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  onKeyDown={handleKey}
                  maxLength={60}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5
                             text-sm text-slate-700 placeholder:text-slate-300
                             focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20
                             focus:border-[#6900FD]/40 transition-all"
                />
              </div>

              {/* ── Submit button ── */}
              <motion.button
                type="button"
                whileTap={!success ? { scale: 0.97 } : {}}
                onClick={!success ? handleSubmit : undefined}
                disabled={success}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center
                            justify-center gap-2 transition-all duration-300 shadow-lg
                            ${success
                              ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                              : isExpense
                              ? 'bg-gradient-to-r from-[#6900FD] to-violet-600 text-white shadow-purple-500/25 hover:shadow-purple-500/40 hover:brightness-110'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:brightness-110'}`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {success ? (
                    <motion.span
                      key="check"
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1,   opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                      className="flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" strokeWidth={3} />
                      Saved!
                    </motion.span>
                  ) : (
                    <motion.span
                      key="save"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2.5} />
                      {isExpense ? 'Add Expense' : 'Add Income'}
                      {hasAmount && (
                        <span className="opacity-70">
                          · ${parseFloat(amount).toFixed(2)}
                        </span>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* ── Keyboard hint ── */}
              <p className="text-center text-[10px] text-slate-300 font-medium -mt-1">
                <span className="font-semibold">Enter</span> to save
                &nbsp;·&nbsp;
                <span className="font-semibold">Esc</span> to close
              </p>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── FAB ───────────────────────────────────────────────────── */}
      <div
        id="quick-add-fab"
        className="fixed bottom-6 right-4 sm:right-6 z-[150]"
      >
        {/* Pulse ring — only when closed */}
        <AnimatePresence>
          {!open && (
            <motion.span
              key="pulse"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: [0, 0.4, 0], scale: [0.85, 1.55, 1.55] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut', repeatDelay: 0.8 }}
              className="absolute inset-0 rounded-full bg-[#6900FD] pointer-events-none"
            />
          )}
        </AnimatePresence>

        <motion.button
          onClick={() => setOpen(o => !o)}
          whileHover={{ scale: 1.1  }}
          whileTap={{   scale: 0.9  }}
          transition={SPRING}
          aria-label={open ? 'Close quick add' : 'Quick add transaction (Q)'}
          className={`relative w-14 h-14 rounded-full flex items-center justify-center
                      shadow-xl transition-colors duration-300
                      ${open
                        ? 'bg-slate-800 shadow-slate-900/30'
                        : 'bg-[#6900FD] shadow-purple-600/40'}`}
        >
          <motion.div
            animate={{ rotate: open ? 45 : 0 }}
            transition={SPRING}
          >
            <Plus className="w-6 h-6 text-white" strokeWidth={2.5} />
          </motion.div>

          {/* Tooltip on hover (desktop) */}
          <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2
                           bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5
                           rounded-xl shadow-lg whitespace-nowrap
                           opacity-0 group-hover:opacity-100 pointer-events-none
                           hidden sm:block transition-opacity">
            Quick add&nbsp;
            <kbd className="font-mono bg-white/15 px-1 py-0.5 rounded text-[9px]">Q</kbd>
          </span>
        </motion.button>
      </div>
    </>
  );
}
