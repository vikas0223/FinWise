import React, { useMemo, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts';
import {
  TrendingUp, TrendingDown, DollarSign, Target, Download,
  FileText, Table, X, CheckCircle2, AlertTriangle, Shield,
  BarChart2, PieChartIcon, Activity, Calendar, Wallet, Receipt,
  Loader2, Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useFinance, Transaction } from '../context/FinanceContext';
import { useBudget, Budget } from '../context/BudgetContext';
import { useGoals, Goal } from '../context/GoalsContext';
import { useCurrency } from '../context/CurrencyContext';

/* ── Date helpers ────────────────────────────────────────────────── */
type Range = '7D' | '30D' | '3M' | '6M' | '1Y' | 'All';

function filterByRange(txs: Transaction[], range: Range): Transaction[] {
  if (range === 'All') return txs;
  const now = new Date();
  const days = range === '7D' ? 7 : range === '30D' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : 365;
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return txs.filter(t => new Date(t.date) >= cutoff);
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildIncExpData(txs: Transaction[], range: Range) {
  const buckets: Record<string, { label: string; income: number; expense: number; incomeCount: number; expenseCount: number }> = {};

  txs.forEach(t => {
    const d = new Date(t.date);
    let key: string;
    if (range === '7D' || range === '30D') {
      key = t.date;
      if (!buckets[key]) buckets[key] = { label: `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`, income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
      if (!buckets[key]) buckets[key] = { label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`, income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
    }
    if (t.type === 'income') { buckets[key].income += t.amount; buckets[key].incomeCount++; }
    else { buckets[key].expense += t.amount; buckets[key].expenseCount++; }
  });

  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}

function buildCategoryData(txs: Transaction[]) {
  const map: Record<string, number> = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    map[t.category] = (map[t.category] ?? 0) + t.amount;
  });
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));
}

function buildSavingsData(txs: Transaction[]) {
  const monthly: Record<string, { label: string; net: number; cumulative: number }> = {};
  txs.forEach(t => {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`;
    if (!monthly[key]) monthly[key] = { label: `${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, net: 0, cumulative: 0 };
    monthly[key].net += t.type === 'income' ? t.amount : -t.amount;
  });

  let cum = 0;
  return Object.entries(monthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => {
      cum += v.net;
      return { label: v.label, net: parseFloat(v.net.toFixed(2)), cumulative: parseFloat(cum.toFixed(2)) };
    });
}

/* ── Financial Health Score ──────────────────────────────────────── */
function computeHealthScore(
  transactions: Transaction[],
  budgets: { category: string; limit: number }[],
  goals: { savedAmount: number; targetAmount: number }[],
): { score: number; components: { label: string; pts: number; max: number; ok: boolean }[] } {
  const now = new Date();
  const thisMonthTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const income   = thisMonthTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = thisMonthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  /* Savings rate — 35 pts */
  const savingsRate = income > 0 ? (income - expenses) / income : 0;
  const savingsPts = Math.max(0, Math.min(35, Math.round(savingsRate * 35 / 0.2)));

  /* Budget adherence — 25 pts */
  const catSpend: Record<string, number> = {};
  thisMonthTxs.filter(t => t.type === 'expense').forEach(t => { catSpend[t.category] = (catSpend[t.category] ?? 0) + t.amount; });
  let budgetOk = 0;
  budgets.forEach(b => { if ((catSpend[b.category] ?? 0) <= b.limit) budgetOk++; });
  const budgetPts = budgets.length > 0 ? Math.round((budgetOk / budgets.length) * 25) : 12;

  /* Goal progress — 20 pts */
  const totalGoalPct = goals.length > 0
    ? goals.reduce((s, g) => s + Math.min(1, g.targetAmount > 0 ? g.savedAmount / g.targetAmount : 0), 0) / goals.length
    : 0;
  const goalPts = Math.round(totalGoalPct * 20);

  /* Tracking consistency — 15 pts (>= 5 txs this month = full) */
  const trackPts = Math.min(15, Math.round((thisMonthTxs.length / 5) * 15));

  /* Expense control — 10 pts (expenses <= income) */
  const expPts = expenses <= income ? 10 : Math.max(0, Math.round(10 - ((expenses - income) / Math.max(1, income)) * 10));

  const total = savingsPts + budgetPts + goalPts + trackPts + expPts;

  return {
    score: total,
    components: [
      { label: 'Savings Rate',       pts: savingsPts, max: 35, ok: savingsPts >= 25 },
      { label: 'Budget Adherence',   pts: budgetPts,  max: 25, ok: budgetPts >= 18  },
      { label: 'Goal Progress',      pts: goalPts,    max: 20, ok: goalPts >= 14    },
      { label: 'Tracking',           pts: trackPts,   max: 15, ok: trackPts >= 10   },
      { label: 'Expense Control',    pts: expPts,     max: 10, ok: expPts >= 7      },
    ],
  };
}

/* ── HealthRing ──────────────────────────────────────────────────── */
function HealthRing({ score }: { score: number }) {
  const R = 52;
  const circ = 2 * Math.PI * R;
  const dash = (score / 100) * circ;
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  const label = score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : score >= 25 ? 'Fair' : 'Poor';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-36 h-36">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <motion.circle
            cx="60" cy="60" r={R}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${circ}`}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: circ - dash }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl font-bold text-slate-800"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
          >
            {score}
          </motion.span>
          <span className="text-xs text-slate-400 font-medium">/100</span>
        </div>
      </div>
      <span className="text-sm font-semibold" style={{ color }}>{label}</span>
    </div>
  );
}

/* ── Chart colors ────────────────────────────────────────────────── */
const PIE_COLORS = ['#6900FD', '#8b2fff', '#a855f7', '#c084fc', '#d8b4fe', '#ede9fe', '#10b981', '#f59e0b'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-xl px-4 py-3 text-sm">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="text-xs">
          {p.name}: <strong>${Number(p.value).toFixed(2)}</strong>
        </p>
      ))}
    </div>
  );
};

/* ── Overlap bar shape: expense nested inside income ─────────────── */
const OverlapBar = (props: any) => {
  const { x, y, width, height, payload, activeLabel } = props;
  if (!payload || width <= 0) return null;
  const income  = payload.income  ?? 0;
  const expense = payload.expense ?? 0;
  const isActive = activeLabel === payload.label;

  const incomeNodes: React.ReactNode[] = [];
  if (income > 0) {
    incomeNodes.push(
      <rect
        key="income-base"
        x={x}
        y={y}
        width={width}
        height={height}
        rx={7}
        ry={7}
        fill="url(#incomeOverlapGrad)"
        filter={isActive ? 'url(#barGlow)' : undefined}
        style={{ transition: 'filter 0.25s ease' }}
      />,
      <rect
        key="income-shine"
        x={x + 1}
        y={y + 1}
        width={Math.max(0, width - 2)}
        height={Math.min(8, height)}
        rx={6}
        ry={6}
        fill="url(#incomeShine)"
        opacity={0.55}
      />,
    );
  }

  // Expense overlapping segment — narrower, nested, anchored to bottom
  const expenseWidth = Math.max(6, width * 0.62);
  const expenseX = x + (width - expenseWidth) / 2;
  // height proportion relative to income (capped)
  const ratio = income > 0 ? Math.min(1, expense / income) : (expense > 0 ? 1 : 0);
  const expenseHeight = (income > 0 ? height : height) * ratio;
  const expenseY = y + height - expenseHeight;

  const expenseNodes: React.ReactNode[] = [];
  if (expense > 0 && expenseHeight > 0) {
    expenseNodes.push(
      <rect
        key="expense-base"
        x={expenseX}
        y={expenseY}
        width={expenseWidth}
        height={expenseHeight}
        rx={Math.min(5, expenseWidth / 3)}
        ry={Math.min(5, expenseWidth / 3)}
        fill="url(#expenseOverlapGrad)"
        style={{ transition: 'all 0.25s ease' }}
      />,
      <rect
        key="expense-shine"
        x={expenseX + 1}
        y={expenseY + 1}
        width={Math.max(0, expenseWidth - 2)}
        height={Math.min(6, expenseHeight)}
        rx={4}
        ry={4}
        fill="url(#expenseShine)"
        opacity={0.5}
      />,
    );
  }

  // If only expense exists (no income), render it as a standalone bar
  if (!income && expense > 0) {
    return (
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={7}
        ry={7}
        fill="url(#expenseOverlapGrad)"
      />
    );
  }

  return <g>{[...incomeNodes, ...expenseNodes]}</g>;
};

/* ── Premium bar chart tooltip ───────────────────────────────────── */
const PremiumTooltip = ({ active, payload, label }: any) => {
  const { formatCurrency: fc } = useCurrency();
  if (!active || !payload?.length) return null;
  const income  = payload.find((p: any) => p.dataKey === 'income')?.value  ?? 0;
  const expense = payload.find((p: any) => p.dataKey === 'expense')?.value ?? 0;
  const net     = income - expense;
  const count   = (payload[0]?.payload?.incomeCount ?? 0) + (payload[0]?.payload?.expenseCount ?? 0);

  return (
    <div
      className="rounded-2xl border border-white/60 px-4 py-3.5 min-w-[170px] pointer-events-none"
      style={{
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)',
      }}
    >
      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-3">{label}</p>

      <div className="space-y-2">
        {income > 0 && (
          <div className="flex items-center justify-between gap-8">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: 'linear-gradient(180deg,#6D28FF,#A855F7)' }}
              />
              <span className="text-xs text-slate-500">Income</span>
            </div>
            <span className="text-xs font-bold text-[#6D28FF] tabular-nums">+{fc(income)}</span>
          </div>
        )}
        {expense > 0 && (
          <div className="flex items-center justify-between gap-8">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: 'linear-gradient(180deg,#FF5C8A,#FF8FA8)' }}
              />
              <span className="text-xs text-slate-500">Expenses</span>
            </div>
            <span className="text-xs font-bold text-[#FF5C8A] tabular-nums">−{fc(expense)}</span>
          </div>
        )}
        {(income > 0 || expense > 0) && (
          <div className="flex items-center justify-between gap-8 pt-2 mt-1 border-t border-slate-100">
            <span className="text-xs text-slate-500 font-medium">Net</span>
            <span className={`text-xs font-bold tabular-nums ${net >= 0 ? 'text-[#6D28FF]' : 'text-rose-500'}`}>
              {net >= 0 ? '+' : '−'}{fc(Math.abs(net))}
            </span>
          </div>
        )}
        {count > 0 && (
          <p className="text-[10px] text-slate-300 pt-0.5">
            {count} transaction{count !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  );
};

/* ── Export modal ────────────────────────────────────────────────── */
type ExportType  = 'transactions' | 'budgets' | 'goals' | 'summary';
type RangeKey    = 'week' | 'month' | '3m' | 'year' | 'all' | 'custom';

const RANGE_LABELS: Record<RangeKey, string> = {
  week:   'This week',
  month:  'This month',
  '3m':   'Last 3 months',
  year:   'This year',
  all:    'All time',
  custom: 'Custom range',
};

function rangeBounds(key: RangeKey, customFrom?: string, customTo?: string): { from: Date; to: Date } {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  if (key === 'week') {
    const d = new Date(now); d.setDate(d.getDate() - 6);
    return { from: new Date(d.getFullYear(), d.getMonth(), d.getDate()), to: end };
  }
  if (key === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: end };
  if (key === '3m')    { const d = new Date(now); d.setMonth(d.getMonth() - 3); return { from: d, to: end }; }
  if (key === 'year')  return { from: new Date(now.getFullYear(), 0, 1), to: end };
  if (key === 'custom') {
    return {
      from: customFrom ? new Date(customFrom) : new Date(2000, 0, 1),
      to:   customTo   ? new Date(`${customTo}T23:59:59`) : end,
    };
  }
  return { from: new Date(2000, 0, 1), to: end };
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function buildCSV(rows: (string | number)[][]): string {
  return rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
}

function downloadFile(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿', content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fileSlugFor(type: ExportType, from: Date, to: Date): string {
  const m = from.toLocaleDateString('en-US', { month: 'long' }).toLowerCase();
  const y = from.getFullYear();
  const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear();
  const stamp = sameMonth ? `${m}-${y}` : `${from.toISOString().split('T')[0]}_${to.toISOString().split('T')[0]}`;
  return `finwise-${type}-${stamp}`;
}

function ExportModal({
  transactions, budgets, goals, healthScore, onClose,
}: {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  healthScore: number;
  onClose: () => void;
}) {
  const [type, setType]           = useState<ExportType>('transactions');
  const [rangeKey, setRangeKey]   = useState<RangeKey>('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo]     = useState('');
  const [busy, setBusy]           = useState<null | 'csv' | 'pdf'>(null);
  const [done, setDone]           = useState(false);

  const { from, to } = useMemo(
    () => rangeBounds(rangeKey, customFrom, customTo),
    [rangeKey, customFrom, customTo],
  );

  const scopedTx = useMemo(
    () => transactions
      .filter(t => { const d = new Date(t.date); return d >= from && d <= to; })
      .sort((a, b) => a.date.localeCompare(b.date)),
    [transactions, from, to],
  );

  const totals = useMemo(() => {
    const income   = scopedTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = scopedTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const catMap: Record<string, number> = {};
    scopedTx.filter(t => t.type === 'expense').forEach(t => { catMap[t.category] = (catMap[t.category] ?? 0) + t.amount; });
    const top = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
    return { income, expenses, savings: income - expenses, topCategory: top?.[0] ?? '—', topAmount: top?.[1] ?? 0 };
  }, [scopedTx]);

  const previewCount = type === 'transactions' ? scopedTx.length
                     : type === 'budgets'      ? budgets.length
                     : type === 'goals'        ? goals.length
                     : 1;

  /* ── CSV builders ─────────────────────────────────────────────── */
  const buildTransactionsCSV = useCallback(() => {
    const header = ['Date', 'Type', 'Category', 'Amount', 'Note', 'Payment Method', 'Recurring'];
    const rows = scopedTx.map(t => [
      t.date,
      t.type === 'income' ? 'Income' : 'Expense',
      t.category,
      (t.type === 'income' ? t.amount : -t.amount).toFixed(2),
      t.description || '',
      '—',
      t.isRecurring ? (t.recurringFrequency ? `Yes (${t.recurringFrequency})` : 'Yes') : 'No',
    ]);
    return buildCSV([header, ...rows]);
  }, [scopedTx]);

  const buildBudgetsCSV = useCallback(() => {
    const now = new Date();
    const catSpend: Record<string, number> = {};
    transactions.filter(t => {
      const d = new Date(t.date);
      return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).forEach(t => { catSpend[t.category] = (catSpend[t.category] ?? 0) + t.amount; });

    const header = ['Category', 'Monthly Limit', 'Spent Amount', 'Remaining', 'Usage %', 'Status'];
    const rows = budgets.map(b => {
      const spent     = catSpend[b.category] ?? 0;
      const remaining = b.limit - spent;
      const pct       = b.limit > 0 ? (spent / b.limit) * 100 : 0;
      const status    = pct >= 100 ? 'Over Budget' : pct >= 80 ? 'Near Limit' : 'On Track';
      return [b.category, b.limit.toFixed(2), spent.toFixed(2), remaining.toFixed(2), `${pct.toFixed(1)}%`, status];
    });
    return buildCSV([header, ...rows]);
  }, [budgets, transactions]);

  const buildGoalsCSV = useCallback(() => {
    const header = ['Goal Name', 'Target Amount', 'Current Saved', 'Progress %', 'Deadline', 'Theme', 'Status'];
    const rows = goals.map(g => {
      const pct = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
      const status = pct >= 100 ? 'Achieved' : pct >= 50 ? 'In Progress' : 'Started';
      return [g.name, g.targetAmount.toFixed(2), g.savedAmount.toFixed(2), `${pct.toFixed(1)}%`, g.deadline ?? '—', g.color, status];
    });
    return buildCSV([header, ...rows]);
  }, [goals]);

  const buildSummaryCSV = useCallback(() => {
    const header = ['Period', 'Income', 'Expenses', 'Savings', 'Top Category', 'Financial Health Score'];
    const period = `${fmtDate(from)} – ${fmtDate(to)}`;
    const row = [
      period,
      totals.income.toFixed(2),
      totals.expenses.toFixed(2),
      totals.savings.toFixed(2),
      totals.topCategory,
      `${healthScore}/100`,
    ];
    return buildCSV([header, row]);
  }, [from, to, totals, healthScore]);

  /* ── Triggers ─────────────────────────────────────────────────── */
  const triggerCSV = useCallback(() => {
    setBusy('csv');
    setTimeout(() => {
      let content = '';
      if (type === 'transactions') content = buildTransactionsCSV();
      if (type === 'budgets')      content = buildBudgetsCSV();
      if (type === 'goals')        content = buildGoalsCSV();
      if (type === 'summary')      content = buildSummaryCSV();
      downloadFile(`${fileSlugFor(type, from, to)}.csv`, content);
      setBusy(null); setDone(true);
      toast.success('Export ready', { description: `${previewCount} ${type} downloaded as CSV` });
      setTimeout(() => setDone(false), 1600);
    }, 400);
  }, [type, buildTransactionsCSV, buildBudgetsCSV, buildGoalsCSV, buildSummaryCSV, from, to, previewCount]);

  const triggerPDF = useCallback(() => {
    setBusy('pdf');
    const totalIncome   = totals.income;
    const totalExpenses = totals.expenses;
    const net           = totals.savings;
    const savingsRate   = totalIncome > 0 ? (net / totalIncome) * 100 : 0;

    const transactionRows = type === 'transactions'
      ? scopedTx.slice(0, 200).map(t => `
        <tr>
          <td>${t.date}</td>
          <td><span class="pill ${t.type}">${t.type === 'income' ? 'Income' : 'Expense'}</span></td>
          <td>${t.category}</td>
          <td class="muted">${(t.description || '—').replace(/</g, '&lt;')}</td>
          <td class="amt ${t.type}">${t.type === 'income' ? '+' : '−'}${sym}${t.amount.toFixed(2)}</td>
        </tr>`).join('')
      : '';

    const budgetRows = type === 'budgets'
      ? (() => {
          const now = new Date();
          const catSpend: Record<string, number> = {};
          transactions.filter(t => {
            const d = new Date(t.date);
            return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
          }).forEach(t => { catSpend[t.category] = (catSpend[t.category] ?? 0) + t.amount; });
          return budgets.map(b => {
            const spent = catSpend[b.category] ?? 0;
            const pct   = b.limit > 0 ? (spent / b.limit) * 100 : 0;
            const status = pct >= 100 ? 'Over' : pct >= 80 ? 'Near' : 'OK';
            return `<tr><td>${b.category}</td><td>${sym}${b.limit.toFixed(2)}</td><td>${sym}${spent.toFixed(2)}</td><td>${sym}${(b.limit - spent).toFixed(2)}</td><td>${pct.toFixed(1)}%</td><td><span class="pill ${status === 'Over' ? 'expense' : status === 'Near' ? 'warn' : 'income'}">${status}</span></td></tr>`;
          }).join('');
        })()
      : '';

    const goalRows = type === 'goals'
      ? goals.map(g => {
          const pct = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
          return `<tr><td>${g.name.replace(/</g, '&lt;')}</td><td>${sym}${g.targetAmount.toFixed(2)}</td><td>${sym}${g.savedAmount.toFixed(2)}</td><td>${pct.toFixed(1)}%</td><td class="muted">${g.deadline ?? '—'}</td></tr>`;
        }).join('')
      : '';

    const periodLabel = `${fmtDate(from)} – ${fmtDate(to)}`;
    const titleByType: Record<ExportType, string> = {
      transactions: 'Transaction Report',
      budgets:      'Budget Report',
      goals:        'Goals Report',
      summary:      'Financial Summary',
    };

    const win = window.open('', '_blank');
    if (!win) { setBusy(null); toast.error('Pop-up blocked', { description: 'Please allow pop-ups to export PDF' }); return; }
    win.document.write(`
      <!DOCTYPE html><html><head><meta charset="utf-8"/><title>FinWise — ${titleByType[type]}</title>
      <style>
        :root { --purple:#6D28FF; --purple-soft:#F5F0FF; --ink:#0f172a; --muted:#64748b; --line:#eef0f4; --pink:#FF5C8A; }
        * { box-sizing:border-box; }
        body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:var(--ink); margin:0; padding:48px 56px; background:#fff; }
        .brand { display:flex; align-items:center; gap:10px; margin-bottom:28px; }
        .logo { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#6D28FF,#A855F7); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; font-size:16px; letter-spacing:-0.5px; }
        .brand h1 { font-size:14px; margin:0; letter-spacing:0.4px; color:var(--purple); text-transform:uppercase; font-weight:700; }
        .title { font-size:26px; font-weight:700; letter-spacing:-0.5px; margin:0 0 6px; }
        .meta { color:var(--muted); font-size:13px; margin-bottom:32px; display:flex; gap:14px; flex-wrap:wrap; }
        .meta b { color:var(--ink); font-weight:600; }
        .summary { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:32px; }
        .card { background:linear-gradient(180deg,#FAF7FF, #fff); border:1px solid var(--line); border-radius:14px; padding:16px 18px; }
        .card .lbl { font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:0.6px; font-weight:600; }
        .card .val { font-size:20px; font-weight:700; margin-top:6px; letter-spacing:-0.4px; }
        .card.purple .val { color:var(--purple); }
        .card.pink   .val { color:var(--pink); }
        .card.emerald .val { color:#0ea672; }
        .card.rose    .val { color:#e11d48; }
        .section-title { font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.6px; color:var(--muted); margin:24px 0 10px; }
        table { width:100%; border-collapse:separate; border-spacing:0; font-size:12.5px; border:1px solid var(--line); border-radius:12px; overflow:hidden; }
        th { background:#FAF7FF; padding:11px 14px; text-align:left; font-weight:600; color:var(--purple); font-size:11.5px; text-transform:uppercase; letter-spacing:0.4px; border-bottom:1px solid var(--line); }
        td { padding:11px 14px; border-bottom:1px solid var(--line); }
        tr:last-child td { border-bottom:none; }
        td.amt { text-align:right; font-weight:600; font-variant-numeric:tabular-nums; }
        td.amt.income  { color:#0ea672; }
        td.amt.expense { color:#e11d48; }
        td.muted { color:var(--muted); }
        .pill { display:inline-block; padding:2px 9px; border-radius:999px; font-size:10.5px; font-weight:600; letter-spacing:0.2px; }
        .pill.income  { background:#E7F8F1; color:#0ea672; }
        .pill.expense { background:#FFE6EE; color:#e11d48; }
        .pill.warn    { background:#FFF3D9; color:#a16207; }
        .footer { margin-top:32px; padding-top:16px; border-top:1px solid var(--line); display:flex; justify-content:space-between; color:var(--muted); font-size:11px; }
        @media print {
          body { padding:24px 28px; }
          .summary { gap:8px; }
        }
      </style></head><body>
      <div class="brand">
        <div class="logo">F</div>
        <h1>FinWise</h1>
      </div>
      <h2 class="title">${titleByType[type]}</h2>
      <div class="meta">
        <span><b>Period:</b> ${periodLabel}</span>
        <span><b>Generated:</b> ${new Date().toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}</span>
        <span><b>Records:</b> ${previewCount}</span>
      </div>

      <div class="summary">
        <div class="card emerald"><div class="lbl">Total Income</div><div class="val">${sym}${totalIncome.toFixed(2)}</div></div>
        <div class="card rose"><div class="lbl">Total Expenses</div><div class="val">${sym}${totalExpenses.toFixed(2)}</div></div>
        <div class="card purple"><div class="lbl">Savings</div><div class="val">${net >= 0 ? '+' : '−'}${sym}${Math.abs(net).toFixed(2)}</div></div>
        <div class="card pink"><div class="lbl">Health Score</div><div class="val">${healthScore}/100</div></div>
      </div>

      <div class="section-title">Top Spending Category</div>
      <div class="card purple" style="margin-bottom:8px"><div class="lbl">${totals.topCategory}</div><div class="val">${sym}${totals.topAmount.toFixed(2)} · ${savingsRate.toFixed(1)}% savings rate</div></div>

      ${type === 'transactions' ? `
        <div class="section-title">Transactions</div>
        <table>
          <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Note</th><th style="text-align:right">Amount</th></tr></thead>
          <tbody>${transactionRows || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">No transactions in this period</td></tr>'}</tbody>
        </table>
      ` : ''}

      ${type === 'budgets' ? `
        <div class="section-title">Budget Utilization</div>
        <table>
          <thead><tr><th>Category</th><th>Limit</th><th>Spent</th><th>Remaining</th><th>Usage</th><th>Status</th></tr></thead>
          <tbody>${budgetRows || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">No budgets configured</td></tr>'}</tbody>
        </table>
      ` : ''}

      ${type === 'goals' ? `
        <div class="section-title">Goals Progress</div>
        <table>
          <thead><tr><th>Goal</th><th>Target</th><th>Saved</th><th>Progress</th><th>Deadline</th></tr></thead>
          <tbody>${goalRows || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">No goals defined</td></tr>'}</tbody>
        </table>
      ` : ''}

      <div class="footer">
        <span>FinWise · Confidential financial report</span>
        <span>Page 1</span>
      </div>
      </body></html>`);
    win.document.close();
    setTimeout(() => { win.print(); setBusy(null); setDone(true); toast.success('PDF ready', { description: `${titleByType[type]} opened for print` }); setTimeout(() => setDone(false), 1600); }, 500);
  }, [type, from, to, scopedTx, transactions, budgets, goals, healthScore, totals, previewCount]);

  const EXPORT_TYPES: { key: ExportType; label: string; desc: string; icon: React.ElementType }[] = [
    { key: 'transactions', label: 'Transactions', desc: 'Detailed line items', icon: Receipt },
    { key: 'budgets',      label: 'Budgets',      desc: 'Limits & utilization', icon: Wallet },
    { key: 'goals',        label: 'Goals',        desc: 'Progress & targets',  icon: Target },
    { key: 'summary',      label: 'Summary',      desc: 'High-level analytics', icon: Sparkles },
  ];

  const RANGE_KEYS: RangeKey[] = ['week', 'month', '3m', 'year', 'all', 'custom'];

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-b from-purple-50/50 to-white">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Export Data</h2>
            <p className="text-xs text-slate-400 mt-0.5">Generate a clean, structured financial report</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Export type */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">Export type</p>
            <div className="grid grid-cols-2 gap-2">
              {EXPORT_TYPES.map(({ key, label, desc, icon: Icon }) => {
                const active = type === key;
                return (
                  <button
                    key={key}
                    onClick={() => setType(key)}
                    className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                      active
                        ? 'border-[#6D28FF] bg-purple-50 shadow-sm'
                        : 'border-slate-100 hover:border-purple-100 hover:bg-purple-50/40'
                    }`}
                  >
                    <div className={`w-9 h-9 flex items-center justify-center rounded-xl flex-shrink-0 ${active ? 'bg-[#6D28FF] text-white' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{label}</p>
                      <p className="text-[11px] text-slate-400 truncate">{desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date range */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2.5">Date range</p>
            <div className="grid grid-cols-3 gap-1.5">
              {RANGE_KEYS.map(k => {
                const active = rangeKey === k;
                return (
                  <button
                    key={k}
                    onClick={() => setRangeKey(k)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      active ? 'bg-[#6D28FF] text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {RANGE_LABELS[k]}
                  </button>
                );
              })}
            </div>
            {rangeKey === 'custom' && (
              <div className="grid grid-cols-2 gap-2 mt-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-500">From</span>
                  <input
                    type="date"
                    value={customFrom}
                    onChange={e => setCustomFrom(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#6D28FF] focus:ring-2 focus:ring-purple-100"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-500">To</span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={e => setCustomTo(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#6D28FF] focus:ring-2 focus:ring-purple-100"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Preview summary */}
          <div className="rounded-2xl bg-gradient-to-br from-purple-50 to-white border border-purple-100 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-3.5 h-3.5 text-[#6D28FF]" />
              <span className="text-[11px] font-semibold text-[#6D28FF] uppercase tracking-wide">Preview</span>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Exporting {previewCount} {type === 'summary' ? 'summary record' : type}
              {previewCount !== 1 && type !== 'summary' ? '' : ''}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {fmtDate(from)} – {fmtDate(to)}
            </p>
            {type === 'transactions' && scopedTx.length > 0 && (
              <div className="flex gap-4 mt-3 pt-3 border-t border-purple-100/70 text-[11px]">
                <span className="text-emerald-600 font-semibold">+{formatCurrency(totals.income)}</span>
                <span className="text-rose-500 font-semibold">−{formatCurrency(totals.expenses)}</span>
                <span className="text-[#6D28FF] font-semibold ml-auto">Net {totals.savings >= 0 ? '+' : '−'}{formatCurrency(Math.abs(totals.savings))}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-100 flex gap-2.5 bg-slate-50/60">
          <button
            onClick={triggerCSV}
            disabled={busy !== null || previewCount === 0}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-white border border-purple-200 text-[#6D28FF] text-sm font-semibold hover:bg-purple-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {busy === 'csv' ? <Loader2 className="w-4 h-4 animate-spin" /> : done && busy === null ? <CheckCircle2 className="w-4 h-4" /> : <Table className="w-4 h-4" />}
            {busy === 'csv' ? 'Generating…' : 'Download CSV'}
          </button>
          <button
            onClick={triggerPDF}
            disabled={busy !== null || previewCount === 0}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-br from-[#6D28FF] to-[#A855F7] text-white text-sm font-semibold hover:opacity-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            {busy === 'pdf' ? 'Preparing…' : 'Export PDF'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Stat card ───────────────────────────────────────────────────── */
function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string; icon: React.ElementType; color: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-purple-50">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</span>
        <div className={`w-8 h-8 flex items-center justify-center rounded-xl ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

/* ── Main page ───────────────────────────────────────────────────── */
export function Analytics() {
  const { transactions } = useFinance();
  const { budgets } = useBudget();
  const { goals } = useGoals();
  const { formatCurrency, currency } = useCurrency();
  const sym = currency.symbol;
  const [range, setRange] = useState<Range>('30D');
  const [showExport, setShowExport] = useState(false);

  const filtered = useMemo(() => filterByRange(transactions, range), [transactions, range]);

  const totalIncome   = useMemo(() => filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0), [filtered]);
  const totalExpenses = useMemo(() => filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0), [filtered]);
  const netBalance    = totalIncome - totalExpenses;
  const savingsRate   = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome * 100) : 0;

  const incExpData    = useMemo(() => buildIncExpData(filtered, range), [filtered, range]);
  const categoryData  = useMemo(() => buildCategoryData(filtered), [filtered]);

  const insightText = useMemo(() => {
    if (incExpData.length === 0) return '';
    const totInc = incExpData.reduce((s, d) => s + d.income, 0);
    const totExp = incExpData.reduce((s, d) => s + d.expense, 0);
    if (totInc === 0 && totExp === 0) return 'No transactions recorded in this period';
    if (totInc === 0) return 'No income recorded — expenses only this period';
    if (totExp === 0) return 'No expenses recorded — great spending discipline!';
    const rate = ((totInc - totExp) / totInc) * 100;
    if (rate >= 50) return `Strong positive cash flow — income exceeded expenses by ${rate.toFixed(0)}%`;
    if (rate >= 20) return `Healthy cash flow — saving ${rate.toFixed(0)}% of income this period`;
    if (rate >= 5)  return `Slightly positive — ${rate.toFixed(0)}% savings rate. Room to grow.`;
    if (rate >= 0)  return `Nearly balanced — income and expenses are close this period`;
    return `Expenses exceeded income by ${Math.abs(rate).toFixed(0)}% — consider reviewing spending`;
  }, [incExpData]);
  const savingsData   = useMemo(() => buildSavingsData(filtered), [filtered]);
  const { score, components } = useMemo(() => computeHealthScore(transactions, budgets, goals), [transactions, budgets, goals]);

  /* Budget utilization (current month) */
  const now = new Date();
  const thisMonthExp = transactions.filter(t => {
    const d = new Date(t.date);
    return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const catSpend: Record<string, number> = {};
  thisMonthExp.forEach(t => { catSpend[t.category] = (catSpend[t.category] ?? 0) + t.amount; });

  const RANGES: Range[] = ['7D', '30D', '3M', '6M', '1Y', 'All'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-8 space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
          <p className="text-sm text-slate-400 mt-0.5">Deep dive into your financial patterns</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Range tabs — scrollable on very small screens */}
          <div className="flex bg-white rounded-xl border border-purple-100 p-1 gap-0.5 shadow-sm overflow-x-auto">
            {RANGES.map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  range === r ? 'bg-[#6900FD] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-purple-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-purple-50 hover:border-purple-200 transition-all shadow-sm whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Income"   value={formatCurrency(totalIncome)}   sub={`${filtered.filter(t => t.type === 'income').length} transactions`}   icon={TrendingUp}   color="bg-emerald-100 text-emerald-600" />
        <StatCard label="Total Expenses" value={formatCurrency(totalExpenses)} sub={`${filtered.filter(t => t.type === 'expense').length} transactions`} icon={TrendingDown} color="bg-rose-100 text-rose-600" />
        <StatCard label="Net Balance"    value={`${netBalance >= 0 ? '+' : ''}${formatCurrency(Math.abs(netBalance))}`} sub={netBalance >= 0 ? 'Surplus' : 'Deficit'} icon={DollarSign}  color={netBalance >= 0 ? 'bg-purple-100 text-[#6900FD]' : 'bg-rose-100 text-rose-600'} />
        <StatCard label="Savings Rate"   value={`${savingsRate.toFixed(1)}%`}   sub={savingsRate >= 20 ? 'On track' : 'Below target'}                     icon={Target}       color="bg-blue-100 text-blue-600" />
      </div>

      {/* Income vs Expense bar chart */}
      <div className="bg-white rounded-2xl shadow-sm border border-purple-50">

        {/* Card header */}
        <div className="px-6 pt-6 pb-0">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <h2 className="text-base font-semibold text-slate-800">Income vs Expenses</h2>
              </div>
              {insightText && (
                <p className="text-xs text-slate-400 ml-9 leading-relaxed">{insightText}</p>
              )}
            </div>

            {/* Custom legend */}
            <div className="flex items-center gap-4 flex-shrink-0 mt-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: 'linear-gradient(180deg,#6D28FF,#A855F7)' }}
                />
                <span className="text-xs text-slate-500 font-medium">Income</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: 'linear-gradient(180deg,#FF5C8A,#FF8FA8)' }}
                />
                <span className="text-xs text-slate-500 font-medium">Expenses</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart area */}
        <div
          className="px-2 pb-6 rounded-b-2xl"
          style={{ background: 'linear-gradient(180deg, #faf8ff 0%, #ffffff 60%)' }}
        >
          {incExpData.length > 0 ? (
            <ResponsiveContainer width="100%" height={288} minHeight={288}>
              <BarChart
                data={incExpData}
                barCategoryGap={incExpData.length === 1 ? '60%' : '28%'}
                barGap={-9999}
                margin={{ top: 16, right: 20, left: 0, bottom: 0 }}
              >
                <defs>
                  {/* Income — FinWise purple gradient */}
                  <linearGradient id="incomeOverlapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#6D28FF" stopOpacity={1} />
                    <stop offset="100%" stopColor="#A855F7" stopOpacity={0.85} />
                  </linearGradient>
                  {/* Expense — soft pink/red gradient */}
                  <linearGradient id="expenseOverlapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#FF5C8A" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#FF8FA8" stopOpacity={0.95} />
                  </linearGradient>
                  {/* Ambient hover glow */}
                  <filter id="barGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <CartesianGrid
                  strokeDasharray="2 6"
                  stroke="#ede9fe"
                  vertical={false}
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                  interval={incExpData.length > 10 ? 'preserveStartEnd' : 0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => v >= 1000 ? `${sym}${(v / 1000).toFixed(0)}k` : `${sym}${v}`}
                  width={48}
                  domain={[0, (dataMax: number) => dataMax > 0 ? Math.ceil(dataMax * 1.15) : 100]}
                  allowDataOverflow={false}
                />
                <Tooltip
                  content={<PremiumTooltip />}
                  cursor={{ fill: 'rgba(109,40,255,0.05)', rx: 8, ry: 8 }}
                  animationDuration={150}
                  wrapperStyle={{ zIndex: 50 }}
                />
                {/* Outer income bar — full purple gradient */}
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="url(#incomeOverlapGrad)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={52}
                  isAnimationActive
                  animationBegin={0}
                  animationDuration={750}
                  animationEasing="ease-out"
                  minPointSize={0}
                />
                {/* Expense bar — nested inside income */}
                <Bar
                  dataKey="expense"
                  name="Expenses"
                  fill="url(#expenseOverlapGrad)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive
                  animationBegin={140}
                  animationDuration={750}
                  animationEasing="ease-out"
                  minPointSize={0}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[288px] flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center">
                <BarChart2 className="w-6 h-6 text-purple-200" />
              </div>
              <p className="text-sm font-medium text-slate-500">No transactions recorded yet.</p>
              <p className="text-xs text-slate-400 -mt-1">Add income or expenses to see the breakdown here.</p>
            </div>
          )}
        </div>
      </div>

      {/* Category pie + Savings trend */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* Category breakdown */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-purple-50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
              <PieChartIcon className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Spending by Category</h2>
          </div>
          {categoryData.length > 0 ? (
            <div className="flex flex-col gap-4">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, i) => (
                      <Cell key={`cell-${entry.name}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${sym}${v.toFixed(2)}`, 'Amount']} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {categoryData.slice(0, 5).map((d, i) => {
                  const pct = totalExpenses > 0 ? (d.value / totalExpenses * 100).toFixed(1) : '0';
                  return (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-xs text-slate-600 flex-1 min-w-0 truncate">{d.name}</span>
                      <span className="text-xs font-semibold text-slate-700">{sym}{d.value.toFixed(0)}</span>
                      <span className="text-xs text-slate-400 w-10 text-right">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="h-[200px] flex flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm font-medium text-slate-500">No expenses recorded yet</p>
              <p className="text-xs text-slate-400">Add expense transactions to see spending by category.</p>
            </div>
          )}
        </div>

        {/* Savings trend */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-purple-50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Cumulative Savings</h2>
          </div>
          {savingsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={savingsData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6900FD" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#6900FD" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `${sym}${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  name="Cumulative"
                  stroke="#6900FD"
                  strokeWidth={2.5}
                  fill="url(#savingsGrad)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#6900FD', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center gap-2">
              <p className="text-sm font-medium text-slate-500">No savings data yet</p>
              <p className="text-xs text-slate-400">Add income and expense transactions to track your net savings over time.</p>
            </div>
          )}
        </div>
      </div>

      {/* Financial Health Score + Budget utilization */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* Health Score */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-purple-50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
              <Shield className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Financial Health Score</h2>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <HealthRing score={score} />
            <div className="flex-1 space-y-3 w-full">
              {components.map(c => (
                <div key={c.label}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      {c.ok
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        : <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      }
                      <span className="text-xs text-slate-600">{c.label}</span>
                    </div>
                    <span className="text-xs font-bold text-slate-700">{c.pts}<span className="text-slate-400 font-normal">/{c.max}</span></span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${c.ok ? 'bg-emerald-500' : 'bg-amber-400'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(c.pts / c.max) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Budget utilization */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-purple-50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
              <Target className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Budget Utilization</h2>
            <span className="text-xs text-slate-400 ml-1">(this month)</span>
          </div>
          {budgets.length > 0 ? (
            <div className="space-y-4">
              {budgets.map(b => {
                const spent = catSpend[b.category] ?? 0;
                const pct = Math.min(100, (spent / b.limit) * 100);
                const over = spent > b.limit;
                return (
                  <div key={b.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm text-slate-700 font-medium">{b.category}</span>
                      <div className="text-right">
                        <span className={`text-sm font-bold ${over ? 'text-rose-600' : 'text-slate-700'}`}>{formatCurrency(spent)}</span>
                        <span className="text-xs text-slate-400"> / {formatCurrency(b.limit)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${over ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-400' : 'bg-[#6900FD]'}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-40 flex flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm font-medium text-slate-500">No budgets set up yet</p>
              <p className="text-xs text-slate-400">Create a budget to start tracking your monthly spending habits.</p>
            </div>
          )}
        </div>
      </div>

      {/* Goal progress */}
      {goals.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-purple-50">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-7 h-7 flex items-center justify-center rounded-xl bg-purple-100 text-[#6900FD]">
              <Target className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">Goal Progress</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map(g => {
              const pct = g.targetAmount > 0 ? Math.min(100, (g.savedAmount / g.targetAmount) * 100) : 0;
              return (
                <div key={g.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">{g.emoji}</span>
                    <span className="text-sm font-semibold text-slate-800 truncate">{g.name}</span>
                    <span className="ml-auto text-xs font-bold text-[#6900FD]">{pct.toFixed(0)}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2">
                    <motion.div
                      className="h-full bg-[#6900FD] rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>{formatCurrency(g.savedAmount)} saved</span>
                    <span>of {formatCurrency(g.targetAmount)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Export modal */}
      {showExport && (
        <ExportModal
          transactions={transactions}
          budgets={budgets}
          goals={goals}
          healthScore={score}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}
