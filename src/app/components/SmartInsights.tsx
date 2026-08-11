import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Lightbulb, Target, Zap, ArrowUpRight, ChevronRight, X
} from 'lucide-react';
import { useFinance, Transaction } from '../context/FinanceContext';
import { useBudget } from '../context/BudgetContext';
import { useGoals } from '../context/GoalsContext';
import { useCurrency } from '../context/CurrencyContext';

/* ── Types ───────────────────────────────────────────────────────── */
type InsightType = 'positive' | 'warning' | 'neutral' | 'suggestion';

interface Insight {
  id: string;
  type: InsightType;
  title: string;
  body: string;
  icon: React.ElementType;
  metric?: string;
}

/* ── Palette per type ────────────────────────────────────────────── */
const PALETTE: Record<InsightType, { bg: string; border: string; icon: string; badge: string; text: string }> = {
  positive:   { bg: 'bg-emerald-50',  border: 'border-emerald-100', icon: 'text-emerald-600', badge: 'bg-emerald-100 text-emerald-700', text: 'text-emerald-700' },
  warning:    { bg: 'bg-amber-50',    border: 'border-amber-100',   icon: 'text-amber-600',   badge: 'bg-amber-100 text-amber-700',     text: 'text-amber-700'   },
  neutral:    { bg: 'bg-blue-50',     border: 'border-blue-100',    icon: 'text-blue-600',    badge: 'bg-blue-100 text-blue-700',       text: 'text-blue-700'    },
  suggestion: { bg: 'bg-purple-50',   border: 'border-purple-100',  icon: 'text-[#6900FD]',   badge: 'bg-purple-100 text-[#6900FD]',    text: 'text-purple-700'  },
};

const TYPE_LABELS: Record<InsightType, string> = {
  positive: 'Great',
  warning: 'Heads up',
  neutral: 'Info',
  suggestion: 'Tip',
};

/* ── Insight generation ──────────────────────────────────────────── */
function generateInsights(
  transactions: Transaction[],
  budgets: ReturnType<typeof useBudget>['budgets'],
  goals: ReturnType<typeof useGoals>['goals'],
  fmt: (n: number) => string,
): Insight[] {
  const insights: Insight[] = [];
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear  = now.getFullYear();
  const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
  const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;

  const thisMonthTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  });
  const lastMonthTxs = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear;
  });

  const sumExp = (txs: Transaction[]) => txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const sumInc = (txs: Transaction[]) => txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);

  const thisIncome   = sumInc(thisMonthTxs);
  const thisExpenses = sumExp(thisMonthTxs);
  const lastExpenses = sumExp(lastMonthTxs);

  /* 1 — Savings rate */
  if (thisIncome > 0) {
    const rate = ((thisIncome - thisExpenses) / thisIncome) * 100;
    if (rate >= 20) {
      insights.push({
        id: 'savings-rate-good',
        type: 'positive',
        title: 'Strong savings rate',
        body: `You're saving ${rate.toFixed(0)}% of your income this month — above the recommended 20%.`,
        icon: TrendingUp,
        metric: `${rate.toFixed(0)}%`,
      });
    } else if (rate < 0) {
      insights.push({
        id: 'savings-rate-negative',
        type: 'warning',
        title: 'Spending exceeds income',
        body: `Expenses are ${Math.abs(rate).toFixed(0)}% over income this month. Review discretionary spending.`,
        icon: TrendingDown,
        metric: `-${Math.abs(rate).toFixed(0)}%`,
      });
    } else {
      insights.push({
        id: 'savings-rate-low',
        type: 'suggestion',
        title: 'Boost your savings rate',
        body: `Current savings rate is ${rate.toFixed(0)}%. Try to reach 20% by trimming non-essentials.`,
        icon: Lightbulb,
        metric: `${rate.toFixed(0)}%`,
      });
    }
  }

  /* 2 — Month-over-month expense change */
  if (lastExpenses > 0 && thisMonthTxs.length > 0) {
    const delta = ((thisExpenses - lastExpenses) / lastExpenses) * 100;
    if (delta >= 15) {
      insights.push({
        id: 'mom-spike',
        type: 'warning',
        title: 'Spending up vs last month',
        body: `Expenses rose ${delta.toFixed(0)}% compared to last month (${fmt(Math.round(lastExpenses))} → ${fmt(Math.round(thisExpenses))}).`,
        icon: AlertTriangle,
        metric: `+${delta.toFixed(0)}%`,
      });
    } else if (delta <= -10) {
      insights.push({
        id: 'mom-drop',
        type: 'positive',
        title: 'Spending down vs last month',
        body: `You spent ${Math.abs(delta).toFixed(0)}% less than last month. Great discipline!`,
        icon: CheckCircle2,
        metric: `${delta.toFixed(0)}%`,
      });
    }
  }

  /* 3 — Budget warnings */
  const categorySpend: Record<string, number> = {};
  thisMonthTxs.filter(t => t.type === 'expense').forEach(t => {
    categorySpend[t.category] = (categorySpend[t.category] ?? 0) + t.amount;
  });

  budgets.forEach(b => {
    const spent = categorySpend[b.category] ?? 0;
    const pct = (spent / b.limit) * 100;
    if (pct >= 100) {
      insights.push({
        id: `budget-over-${b.category}`,
        type: 'warning',
        title: `${b.category} budget exceeded`,
        body: `You've spent ${fmt(Math.round(spent))} of your ${fmt(b.limit)} ${b.category} budget (${pct.toFixed(0)}%).`,
        icon: AlertTriangle,
        metric: `${pct.toFixed(0)}%`,
      });
    } else if (pct >= 80) {
      insights.push({
        id: `budget-near-${b.category}`,
        type: 'neutral',
        title: `${b.category} budget at ${pct.toFixed(0)}%`,
        body: `${fmt(Math.round(b.limit - spent))} remaining in ${b.category} for the rest of the month.`,
        icon: AlertTriangle,
        metric: `${pct.toFixed(0)}%`,
      });
    }
  });

  /* 4 — Top category dominance */
  const sortedCats = Object.entries(categorySpend).sort((a, b) => b[1] - a[1]);
  if (sortedCats.length > 0 && thisExpenses > 0) {
    const [topCat, topAmt] = sortedCats[0];
    const share = (topAmt / thisExpenses) * 100;
    if (share >= 40) {
      insights.push({
        id: 'top-category',
        type: 'neutral',
        title: `${topCat} dominates spending`,
        body: `${topCat} accounts for ${share.toFixed(0)}% of your total expenses this month (${fmt(Math.round(topAmt))}).`,
        icon: Zap,
        metric: `${share.toFixed(0)}%`,
      });
    }
  }

  /* 5 — Goal milestones */
  goals.forEach(g => {
    const pct = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
    if (pct >= 100) {
      insights.push({
        id: `goal-done-${g.id}`,
        type: 'positive',
        title: `Goal achieved: ${g.name}`,
        body: `You've fully funded your "${g.name}" goal. Time to set a new one!`,
        icon: CheckCircle2,
        metric: '100%',
      });
    } else if (pct >= 75) {
      insights.push({
        id: `goal-near-${g.id}`,
        type: 'positive',
        title: `Almost there: ${g.name}`,
        body: `${pct.toFixed(0)}% of the way to your "${g.name}" goal (${fmt(Math.round(g.savedAmount))} / ${fmt(Math.round(g.targetAmount))}).`,
        icon: Target,
        metric: `${pct.toFixed(0)}%`,
      });
    }
  });

  /* 6 — Weekend spending pattern */
  const weekendExp = thisMonthTxs.filter(t => {
    const d = new Date(t.date);
    return t.type === 'expense' && (d.getDay() === 0 || d.getDay() === 6);
  }).reduce((s, t) => s + t.amount, 0);
  if (thisExpenses > 0) {
    const weekendShare = (weekendExp / thisExpenses) * 100;
    if (weekendShare >= 50 && weekendExp > 50) {
      insights.push({
        id: 'weekend-spending',
        type: 'suggestion',
        title: 'Weekend spending is high',
        body: `${weekendShare.toFixed(0)}% of your expenses happen on weekends (${fmt(Math.round(weekendExp))}). Plan ahead to stay on track.`,
        icon: Lightbulb,
        metric: `${weekendShare.toFixed(0)}%`,
      });
    }
  }

  /* 7 — Income growth vs last month */
  const lastIncome = sumInc(lastMonthTxs);
  if (lastIncome > 0 && thisIncome > 0) {
    const incDelta = ((thisIncome - lastIncome) / lastIncome) * 100;
    if (incDelta >= 10) {
      insights.push({
        id: 'income-growth',
        type: 'positive',
        title: 'Income grew this month',
        body: `Income is up ${incDelta.toFixed(0)}% vs last month (${fmt(Math.round(lastIncome))} → ${fmt(Math.round(thisIncome))}).`,
        icon: ArrowUpRight,
        metric: `+${incDelta.toFixed(0)}%`,
      });
    }
  }

  /* 8 — Recurring transactions suggestion */
  const recurringCount = transactions.filter(t => t.isRecurring).length;
  if (recurringCount === 0 && transactions.length >= 5) {
    insights.push({
      id: 'recurring-tip',
      type: 'suggestion',
      title: 'Track recurring transactions',
      body: 'Mark subscriptions and regular payments as recurring to better predict your monthly cash flow.',
      icon: Lightbulb,
    });
  }

  /* 9 — Per-category remaining budget ("You have X left for Shopping") */
  budgets.forEach(b => {
    const spent     = categorySpend[b.category] ?? 0;
    const remaining = b.limit - spent;
    const pct       = b.limit > 0 ? (spent / b.limit) * 100 : 0;
    // Only show when budget is partially used but not yet at warning threshold
    if (pct > 0 && pct < 80 && remaining > 0) {
      insights.push({
        id: `budget-remaining-${b.category}`,
        type: 'neutral',
        title: `${b.category} budget on track`,
        body: `You have ${fmt(Math.round(remaining))} left for ${b.category} this month. Keep it up!`,
        icon: CheckCircle2,
        metric: `${(100 - pct).toFixed(0)}% left`,
      });
    }
  });

  /* 10 — On track overall ("You're on track to stay within budget this month") */
  if (budgets.length > 0 && thisMonthTxs.length > 0) {
    const totalLimit   = budgets.reduce((s, b) => s + b.limit, 0);
    const totalSpent   = budgets.reduce((s, b) => s + (categorySpend[b.category] ?? 0), 0);
    const overallPct   = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
    const noBudgetsOver = budgets.every(b => (categorySpend[b.category] ?? 0) <= b.limit);
    if (overallPct < 80 && noBudgetsOver && totalLimit > 0) {
      insights.push({
        id: 'on-track-overall',
        type: 'positive',
        title: "You're on track this month",
        body: `You've used ${overallPct.toFixed(0)}% of your total budget. ${fmt(Math.round(totalLimit - totalSpent))} remaining across all categories.`,
        icon: CheckCircle2,
        metric: `${overallPct.toFixed(0)}% used`,
      });
    }
  }

  return insights.slice(0, 6);
}

/* ── Component ───────────────────────────────────────────────────── */
export function SmartInsights() {
  const { transactions } = useFinance();
  const { budgets } = useBudget();
  const { goals } = useGoals();
  const { formatCurrency } = useCurrency();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const insights = useMemo(
    () => generateInsights(transactions, budgets, goals, formatCurrency),
    [transactions, budgets, goals, formatCurrency]
  );

  const visible = insights.filter(i => !dismissed.has(i.id));

  if (visible.length === 0) return null;

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {visible.map((insight, idx) => {
          const pal = PALETTE[insight.type];
          const Icon = insight.icon;
          return (
            <motion.div
              key={insight.id}
              layout
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0,  scale: 1    }}
              exit={{   opacity: 0, x: 24,  scale: 0.97 }}
              transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.4, 0, 0.2, 1] }}
              className={`flex items-start gap-3 p-4 rounded-2xl border ${pal.bg} ${pal.border} relative`}
            >
              {/* Icon */}
              <div className={`mt-0.5 flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-xl ${pal.badge}`}>
                <Icon className="w-4 h-4" />
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-800">{insight.title}</span>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${pal.badge}`}>
                    {TYPE_LABELS[insight.type]}
                  </span>
                  {insight.metric && (
                    <span className={`text-xs font-bold ml-auto ${pal.text}`}>{insight.metric}</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{insight.body}</p>
              </div>

              {/* Dismiss */}
              <button
                onClick={() => setDismissed(prev => new Set([...prev, insight.id]))}
                className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-full text-slate-300 hover:text-slate-500 hover:bg-white/60 transition-colors"
                aria-label="Dismiss"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
