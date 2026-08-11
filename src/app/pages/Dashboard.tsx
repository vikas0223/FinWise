import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { SmartInsights } from '../components/SmartInsights';
import { OnboardingTour } from '../components/OnboardingTour';
import { PostTourState } from '../components/PostTourState';
import {
  Wallet, TrendingUp, TrendingDown, Plus, Target, PieChart,
  Lightbulb, ArrowRight, Hand, ArrowDownRight, CreditCard, Activity,
  AlertTriangle, AlertCircle, TrendingDown as TrendDown, CheckCircle, Info,
  Receipt, Zap, ShoppingBag, Flame,
  X, CalendarClock, BarChart3, CalendarDays, Bell,
} from 'lucide-react';
import { Link } from 'react-router';
import { AreaChart, Area, ResponsiveContainer, Tooltip as RechartsTooltip, ReferenceLine } from 'recharts';
import { Button } from '../components/ui/button';
import { useFinance } from '../context/FinanceContext';
import { useBudget } from '../context/BudgetContext';
import { useGoals } from '../context/GoalsContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { getMonthlySpendByCategory } from '../utils/budgetUtils';

/* ─── Date helpers ───────────────────────────────────────────────── */
// Start of week = Monday 00:00 (local)
function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (x.getDay() + 6) % 7; // 0=Mon … 6=Sun
  x.setDate(x.getDate() - dow);
  return x;
}
function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

type PeriodView = 'week' | 'month';
interface PeriodBounds { start: Date; end: Date; prevStart: Date; prevEnd: Date }

function getPeriodBounds(view: PeriodView, ref: Date): PeriodBounds {
  if (view === 'week') {
    const start = startOfWeek(ref);
    const end   = addDays(start, 7);
    const prevStart = addDays(start, -7);
    return { start, end, prevStart, prevEnd: start };
  }
  const start = startOfMonth(ref);
  const end   = addMonths(start, 1);
  const prevStart = addMonths(start, -1);
  return { start, end, prevStart, prevEnd: start };
}

/* ─── Streak helper ──────────────────────────────────────────────── */
function computeStreak(txs: { date: string }[]): number {
  if (txs.length === 0) return 0;
  const dates = new Set(txs.map(tx => new Date(tx.date).toDateString()));
  let streak = 0;
  const d = new Date();
  while (dates.has(d.toDateString())) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* ─── Chart helpers ──────────────────────────────────────────────── */
interface ChartPoint {
  name:          string;
  balance:       number;
  isStart?:      boolean;
  txType?:       'income' | 'expense';
  txAmount?:     number;
  txCategory?:   string;
  txDescription?: string;
  txDate?:       string;
}

function ActivityDot(props: any) {
  const { cx, cy, payload } = props;
  if (!payload || payload.isStart || !payload.txType) return null;
  const income = payload.txType === 'income';
  return (
    <circle
      cx={cx} cy={cy} r={3.5}
      fill={income ? '#10b981' : '#ef4444'}
      stroke="white" strokeWidth={2}
    />
  );
}

function ActivityActiveDot(props: any) {
  const { cx, cy, payload } = props;
  if (!payload || payload.isStart || !payload.txType) return <g />;
  const income = payload.txType === 'income';
  return (
    <circle
      cx={cx} cy={cy} r={5.5}
      fill={income ? '#10b981' : '#ef4444'}
      stroke="white" strokeWidth={2.5}
    />
  );
}

function ActivityTooltip({ active, payload }: any) {
  const { formatCurrency } = useCurrency();
  if (!active || !payload?.length) return null;
  const pt: ChartPoint = payload[0]?.payload;
  if (!pt || pt.isStart || !pt.txType) return null;
  const income = pt.txType === 'income';
  return (
    <div
      className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl
                 border border-slate-100/80 px-3.5 py-3 text-xs min-w-[130px]"
    >
      <p className={`text-sm font-bold mb-1 ${income ? 'text-emerald-600' : 'text-rose-600'}`}>
        {income ? '+' : '−'}
        {formatCurrency(pt.txAmount ?? 0)}
      </p>
      <p className="text-slate-700 font-semibold capitalize">{pt.txType}</p>
      <p className="text-slate-500">{pt.txCategory}</p>
      {pt.txDescription && pt.txDescription !== pt.txCategory && (
        <p className="text-slate-400 text-[11px] mt-0.5 max-w-[150px] truncate">
          {pt.txDescription}
        </p>
      )}
      <p className="text-slate-400 mt-2 pt-2 border-t border-slate-100">{pt.txDate}</p>
    </div>
  );
}

export function Dashboard() {
  const { transactions, totalBalance, totalIncome, totalExpenses, loading: txLoading } = useFinance();
  const { budgets, loading: budgetLoading } = useBudget();
  const { goals, loading: goalsLoading } = useGoals();
  const { user } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [justFinishedTour, setJustFinishedTour] = useState(false);

  // All data still loading?
  const isLoading = txLoading || budgetLoading || goalsLoading;

  // Auto-start tour for new users who haven't seen it
  useEffect(() => {
    const isNew     = localStorage.getItem('finwise_is_new_user')  === 'true';
    const hasSeen   = localStorage.getItem('finwise_has_seen_tour') === 'true';
    if (isNew && !hasSeen) {
      const timer = setTimeout(() => setShowTour(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleTourFinish = () => {
    setShowTour(false);
    setJustFinishedTour(true);
    localStorage.setItem('finwise_has_seen_tour', 'true');
    localStorage.removeItem('finwise_is_new_user');
  };

  const { formatCurrency } = useCurrency();

  const recentTransactions = transactions.slice(0, 5);

  /* ── Summary period (Week / Month) ─────────────────────────────── */
  const [summaryView, setSummaryView] = useState<PeriodView>('week');
  const now = new Date();

  const summary = React.useMemo(() => {
    const { start, end, prevStart, prevEnd } = getPeriodBounds(summaryView, now);

    const inRange = (iso: string, s: Date, e: Date) => {
      const t = new Date(iso).getTime();
      return t >= s.getTime() && t < e.getTime();
    };

    const inPeriod  = transactions.filter(t => inRange(t.date, start,     end));
    const inPrev    = transactions.filter(t => inRange(t.date, prevStart, prevEnd));

    const sumExp = (arr: typeof transactions) => arr.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    const sumInc = (arr: typeof transactions) => arr.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);

    const spent      = sumExp(inPeriod);
    const income     = sumInc(inPeriod);
    const spentPrev  = sumExp(inPrev);

    const catTotals = inPeriod
      .filter(t => t.type === 'expense')
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});
    const topCategory = Object.keys(catTotals).length
      ? Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0][0]
      : 'None';
    const topCategorySpend = topCategory !== 'None' ? catTotals[topCategory] : 0;

    let diff = 0;
    if (spentPrev > 0)      diff = ((spent - spentPrev) / spentPrev) * 100;
    else if (spent > 0)     diff = 100;

    /* Build chart series — one point per transaction, ordered chronologically */
    const ordered = [...inPeriod].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let running = 0;
    const chart: ChartPoint[] = [{ name: 'Start', balance: 0, isStart: true }];

    ordered.forEach(t => {
      running += t.type === 'income' ? t.amount : -t.amount;
      chart.push({
        name:           new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        balance:        running,
        txType:         t.type,
        txAmount:       t.amount,
        txCategory:     t.category,
        txDescription:  t.description,
        txDate:         new Date(t.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      });
    });

    return { start, end, spent, income, spentPrev, topCategory, topCategorySpend, diff, chart, txCount: inPeriod.length };
  }, [transactions, summaryView, now.toDateString()]);

  const spentThisWeek       = summary.spent;        // kept for downstream notifications/insights
  const weeklyDiff          = summary.diff;
  const topCategoryThisWeek = summary.topCategory;
  const topCategorySpend    = summary.topCategorySpend;
  const topCategoryPct      = spentThisWeek > 0 ? Math.round((topCategorySpend / spentThisWeek) * 100) : 0;
  const monthlySavingsOpportunity = topCategorySpend * 0.2 * (summaryView === 'week' ? 4 : 1);
  const hasExpenseData      = topCategoryThisWeek !== 'None' && spentThisWeek > 0;

  // Calculate budget progress using current-month spending only (auto-resets each month)
  const monthlySpend = React.useMemo(
    () => getMonthlySpendByCategory(transactions),
    [transactions],
  );
  const categoryBudgets = budgets.slice(0, 3).map(budget => {
    const spent = monthlySpend[budget.category] ?? 0;
    const percentage = Math.min(budget.limit > 0 ? (spent / budget.limit) * 100 : 0, 100);
    const isOver = spent > budget.limit;
    const isNear = percentage >= 80 && !isOver;
    return { ...budget, spent, percentage, isOver, isNear };
  });

  // Generate smart notifications
  const notifications: { id: string; type: string; icon: React.ElementType; title: string; message: string }[] = [];

  // Budget warning alerts
  categoryBudgets.forEach(budget => {
    if (budget.isOver) {
      notifications.push({
        id: `budget-over-${budget.category}`,
        type: 'warning',
        icon: AlertCircle,
        title: `${budget.category} budget exceeded`,
        message: `You've spent ${formatCurrency(budget.spent)} of your ${formatCurrency(budget.limit)} limit.`,
      });
    } else if (budget.isNear) {
      notifications.push({
        id: `budget-near-${budget.category}`,
        type: 'alert',
        icon: AlertTriangle,
        title: `${budget.category} budget approaching limit`,
        message: `${budget.percentage.toFixed(0)}% of your budget used.`,
      });
    }
  });

  // Weekly summary notification
  if (spentThisWeek > 0 && weeklyDiff !== 0) {
    const isGoodNews = weeklyDiff < 0;
    notifications.push({
      id: 'weekly-summary',
      type: isGoodNews ? 'success' : 'info',
      icon: isGoodNews ? TrendDown : Info,
      title: 'Weekly spending update',
      message: `You spent ${Math.abs(weeklyDiff).toFixed(1)}% ${weeklyDiff > 0 ? 'more' : 'less'} this week (${formatCurrency(spentThisWeek)}).`,
    });
  }

  // Goal milestone notifications — real goals from context
  goals.forEach(goal => {
    if (!goal.targetAmount) return;
    const progress = Math.round((goal.savedAmount / goal.targetAmount) * 100);
    if (progress >= 25 && progress < 100) {
      notifications.push({
        id: `goal-progress-${goal.id}`,
        type: 'success',
        icon: CheckCircle,
        title: `${goal.name} ${goal.emoji} milestone!`,
        message: `You're ${progress}% of the way to your ${formatCurrency(goal.targetAmount)} goal. Keep it up!`,
      });
    }
  });

  /* ── Dismissed reminders — resets daily ── */
  const REMIND_KEY = `finwise_reminders_${new Date().toDateString()}`;
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem(REMIND_KEY);
      return s ? new Set(JSON.parse(s)) : new Set<string>();
    } catch { return new Set<string>(); }
  });

  const dismissReminder = (id: string) => {
    setDismissedIds(prev => {
      const next = new Set(prev);
      next.add(id);
      localStorage.setItem(REMIND_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  /* ── Build reminder list ── */
  const today = new Date();
  const todayStr   = today.toDateString();
  const dayOfWeek  = today.getDay();            // 0=Sun … 6=Sat
  const dayOfMonth = today.getDate();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const streak = computeStreak(transactions);
  const hasTxToday = transactions.some(tx => new Date(tx.date).toDateString() === todayStr);
  const hasIncome  = transactions.some(tx => tx.type === 'income');

  // Use real budget count from context (not localStorage)
  const savedBudgetCount = budgets.length;

  type ReminderDef = {
    id: string;
    icon: React.ElementType;
    iconBg: string;
    iconText: string;
    message: string;
    subtext: string;
    action?: { label: string; to?: string; onClick?: () => void };
  };

  const allReminders: ReminderDef[] = [];

  // 1 — No transaction logged today
  if (!hasTxToday) {
    allReminders.push({
      id: 'no-tx-today',
      icon: CalendarClock,
      iconBg: 'bg-purple-100', iconText: 'text-[#6900FD]',
      message: "You haven't added a transaction today",
      subtext: 'Consistent tracking helps you spot patterns faster.',
      action: { label: 'Add one now', onClick: () => setIsAddModalOpen(true) },
    });
  }

  // 2 — Weekly spending check (Thu–Sat or Sunday, when the week wraps up)
  if (spentThisWeek > 0 && (dayOfWeek >= 4 || dayOfWeek === 0)) {
    allReminders.push({
      id: 'weekly-check',
      icon: BarChart3,
      iconBg: 'bg-blue-100', iconText: 'text-blue-600',
      message: 'Check your weekly spending to stay on track',
      subtext: `You've spent ${formatCurrency(spentThisWeek)} so far this week.`,
      action: { label: 'See breakdown', to: '/transactions' },
    });
  }

  // 3 — Tracking streak ≥ 3 days
  if (streak >= 3) {
    allReminders.push({
      id: 'streak',
      icon: Flame,
      iconBg: 'bg-orange-100', iconText: 'text-orange-500',
      message: `${streak}-day tracking streak — keep it up!`,
      subtext: "You're building a great financial habit.",
    });
  }

  // 4 — No income logged yet (after a few expenses)
  if (!hasIncome && transactions.filter(t => t.type === 'expense').length >= 2) {
    allReminders.push({
      id: 'no-income',
      icon: TrendingUp,
      iconBg: 'bg-emerald-100', iconText: 'text-emerald-600',
      message: 'Log your income sources for a complete picture',
      subtext: 'Income tracking helps you calculate your true savings rate.',
      action: { label: 'Add income', onClick: () => setIsAddModalOpen(true) },
    });
  }

  // 5 — Month ending soon (last 5 days)
  if (dayOfMonth >= daysInMonth - 4) {
    allReminders.push({
      id: 'month-end',
      icon: CalendarDays,
      iconBg: 'bg-slate-100', iconText: 'text-slate-600',
      message: 'Month ending soon — review your spending summary',
      subtext: `${daysInMonth - dayOfMonth} day${daysInMonth - dayOfMonth !== 1 ? 's' : ''} left in ${today.toLocaleString('default', { month: 'long' })}.`,
      action: { label: 'View transactions', to: '/transactions' },
    });
  }

  // 6 — No budgets set yet (after enough expenses)
  if (savedBudgetCount === 0 && transactions.filter(t => t.type === 'expense').length >= 3) {
    allReminders.push({
      id: 'set-budgets',
      icon: PieChart,
      iconBg: 'bg-violet-100', iconText: 'text-violet-600',
      message: 'Set spending budgets to keep your expenses in check',
      subtext: 'Category limits help you avoid overspending.',
      action: { label: 'Set budgets', to: '/budget' },
    });
  }

  const visibleReminders = allReminders.filter(r => !dismissedIds.has(r.id));

  if (justFinishedTour && transactions.length === 0) {
    return (
      <>
        <PostTourState onAddTransaction={() => setIsAddModalOpen(true)} />
        <AddTransactionModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      </>
    );
  }

  // Show skeleton while any data is still loading (prevents empty-state flash)
  if (isLoading) {
    return (
      <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-8">
        {/* Hero skeleton */}
        <div className="h-40 rounded-3xl bg-gradient-to-br from-[#6900FD]/80 to-violet-400/60 animate-pulse" />

        {/* Stat cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-24 bg-slate-100 rounded-full animate-pulse" />
                  <div className="h-7 w-32 bg-slate-200 rounded-full animate-pulse" />
                </div>
              </div>
              <div className="h-3 w-40 bg-slate-100 rounded-full animate-pulse mt-4 pt-4 border-t border-slate-50" />
            </div>
          ))}
        </div>

        {/* Budget + Insights row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 bg-white rounded-2xl p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="h-5 w-40 bg-slate-200 rounded-full animate-pulse" />
            {[...Array(3)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <div className="h-3 w-20 bg-slate-100 rounded-full animate-pulse" />
                  <div className="h-3 w-16 bg-slate-100 rounded-full animate-pulse" />
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full animate-pulse" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-2 bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
            <div className="h-5 w-24 bg-slate-200 rounded-full animate-pulse mb-6" />
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-slate-50 rounded-xl animate-pulse" />
              ))}
            </div>
          </div>
        </div>

        {/* Recent transactions */}
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
          <div className="h-5 w-48 bg-slate-200 rounded-full animate-pulse mb-8" />
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-2">
                <div className="w-11 h-11 rounded-full bg-slate-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 bg-slate-200 rounded-full animate-pulse" />
                  <div className="h-3 w-24 bg-slate-100 rounded-full animate-pulse" />
                </div>
                <div className="h-4 w-16 bg-slate-200 rounded-full animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (transactions.length === 0) {
    return (
      <main className="max-w-[1440px] mx-auto px-6 py-8 h-[calc(100vh-80px)] flex flex-col animate-in fade-in duration-500">
        <div className="bg-white rounded-3xl p-12 md:p-20 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex-1 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-64 bg-gradient-to-b from-purple-50/50 to-transparent pointer-events-none"></div>
          
          <div className="w-32 h-32 bg-purple-50 rounded-full mb-8 flex items-center justify-center relative z-10">
            <div className="absolute inset-0 border-4 border-dashed border-purple-200 rounded-full animate-[spin_30s_linear_infinite]" />
            <div className="absolute inset-2 bg-white rounded-full shadow-sm flex items-center justify-center">
              <Wallet className="w-12 h-12 text-[#6900FD]" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-slate-900 mb-4 relative z-10">No data yet</h2>
          
          <p className="text-slate-500 max-w-md mb-10 text-lg relative z-10 leading-relaxed">
            Welcome to FinWise! Start tracking your finances by logging your first income or expense. We'll help you organize your spending and achieve your goals.
          </p>
          
          <Button
            data-tour="add-transaction"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full px-10 py-6 text-lg font-medium shadow-xl shadow-purple-500/30 transition-all hover:scale-105 relative z-10"
          >
            <Plus className="w-6 h-6 mr-2" />
            Add Your First Transaction
          </Button>
        </div>

        <AddTransactionModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
        {showTour && <OnboardingTour onFinish={handleTourFinish} />}
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-8 space-y-8 animate-in fade-in duration-500">

      {/* ── 1. Welcome Hero + Primary CTA ── */}
      <div
        className="rounded-3xl p-8 md:p-10 relative overflow-hidden shadow-[0_20px_60px_rgba(105,0,253,0.35)]"
        style={{ background: 'linear-gradient(125deg, #0d0028 0%, #270075 22%, #5200c0 48%, #7318f5 72%, #9b4dff 100%)' }}
      >
        {/* ── Layer 1: center-right light bloom ── */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: '-40%', right: '10%',
            width: '520px', height: '520px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(192,130,255,0.48) 0%, rgba(150,80,240,0.22) 40%, transparent 70%)',
          }}
        />

        {/* ── Layer 2: corner orbs (depth shadows) ── */}
        {/* Top-left dark orb */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: '-50px', left: '-50px',
            width: '300px', height: '300px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(15,0,60,0.90) 0%, transparent 70%)',
          }}
        />
        {/* Bottom-left orb */}
        <div
          className="absolute pointer-events-none"
          style={{
            bottom: '-60px', left: '3%',
            width: '220px', height: '220px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(30,0,90,0.80) 0%, transparent 70%)',
          }}
        />
        {/* Right-edge visible orb — matches reference */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: '50%', right: '-48px',
            transform: 'translateY(-50%)',
            width: '220px', height: '220px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(110,50,210,0.55) 0%, rgba(80,20,180,0.25) 55%, transparent 75%)',
          }}
        />
        {/* Tiny left-mid orb */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: '55%', left: '-28px',
            width: '110px', height: '110px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(60,10,150,0.65) 0%, transparent 70%)',
          }}
        />

        {/* ── Layer 3: wave lines at bottom ── */}
        <div className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{ height: '72px' }}>
          <svg viewBox="0 0 1440 72" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0,48 C180,22 360,58 540,38 C720,18 900,52 1080,34 C1200,22 1320,44 1440,30"
              fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth="1.4" strokeLinecap="round"
            />
            <path
              d="M0,58 C240,38 480,65 720,50 C900,38 1100,60 1440,44"
              fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeLinecap="round"
            />
            <path
              d="M0,66 C300,54 600,70 900,60 C1100,52 1280,66 1440,56"
              fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" strokeLinecap="round"
            />
            {/* Accent dots where waves cross */}
            <circle cx="540"  cy="38" r="2"   fill="rgba(210,160,255,0.65)" />
            <circle cx="1080" cy="34" r="1.8" fill="rgba(210,160,255,0.55)" />
            <circle cx="720"  cy="50" r="1.5" fill="rgba(220,180,255,0.50)" />
          </svg>
        </div>

        {/* ── Layer 4: ambient floating particles ── */}
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ top: '18%', left: '24%', width: 4, height: 4,
            background: 'rgba(220,175,255,0.80)',
            boxShadow: '0 0 7px 2px rgba(190,100,255,0.65)' }}
          animate={{ y: [0, -9, 0], opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ top: '62%', left: '42%', width: 3, height: 3,
            background: 'rgba(240,210,255,0.70)',
            boxShadow: '0 0 5px 1.5px rgba(200,120,255,0.60)' }}
          animate={{ y: [0, 7, 0], opacity: [0.55, 0.90, 0.55] }}
          transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
        />
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ top: '28%', right: '32%', width: 3, height: 3,
            background: 'rgba(205,155,255,0.72)',
            boxShadow: '0 0 5px 1.5px rgba(170,80,255,0.60)' }}
          animate={{ y: [0, -7, 0], opacity: [0.60, 1, 0.60] }}
          transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        />
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ top: '14%', right: '22%', width: 2.5, height: 2.5,
            background: 'rgba(255,235,255,0.85)',
            boxShadow: '0 0 6px 2px rgba(240,180,255,0.80)' }}
          animate={{ y: [0, 6, 0], opacity: [0.70, 1, 0.70] }}
          transition={{ duration: 4.7, repeat: Infinity, ease: 'easeInOut', delay: 2.2 }}
        />
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ bottom: '28%', left: '58%', width: 2, height: 2,
            background: 'rgba(215,180,255,0.65)',
            boxShadow: '0 0 4px 1px rgba(175,100,255,0.60)' }}
          animate={{ y: [0, -5, 0], opacity: [0.50, 0.85, 0.50] }}
          transition={{ duration: 6.1, repeat: Infinity, ease: 'easeInOut', delay: 1.6 }}
        />
        <motion.div className="absolute rounded-full pointer-events-none"
          style={{ top: '45%', left: '14%', width: 2, height: 2,
            background: 'rgba(200,160,255,0.60)',
            boxShadow: '0 0 4px 1px rgba(160,80,255,0.55)' }}
          animate={{ y: [0, 5, 0], opacity: [0.45, 0.80, 0.45] }}
          transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        />

        {/* ── Content ── */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">

          {/* Greeting side */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/15 rounded-xl backdrop-blur-sm border border-white/10">
                <motion.div
                  style={{ transformOrigin: 'bottom center', display: 'inline-flex' }}
                  whileHover={{
                    rotate: [0, -14, 13, -9, 5, 0],
                    transition: { duration: 0.7, ease: 'easeInOut' },
                  }}
                >
                  <Hand className="w-6 h-6 text-amber-200" strokeWidth={2.25} />
                </motion.div>
              </div>
              <h1 className="text-3xl font-bold text-white tracking-tight">
                Welcome back{user?.user_metadata?.name ? `, ${user.user_metadata.name.split(' ')[0]}` : ''}!
              </h1>
            </div>

            <p className="text-purple-100/70 text-base max-w-md leading-relaxed pl-1">
              Here's a quick overview of your finances. You're doing great with your saving goals this month.
            </p>

            {/* Financial insight chips */}
            <div className="flex flex-wrap gap-2 pl-1 pt-0.5">
              {/* Budget status */}
              {(() => {
                const overCount = categoryBudgets.filter(b => b.isOver).length;
                return (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
                                  bg-white/10 backdrop-blur-sm border border-white/[0.12]
                                  text-[11px] text-white/85 font-medium">
                    {overCount === 0
                      ? <><span className="text-emerald-300 text-xs">✔</span> Budget on track</>
                      : <><span className="text-rose-300 text-xs">!</span> {overCount} budget{overCount > 1 ? 's' : ''} over limit</>}
                  </div>
                );
              })()}
              {/* Weekly net */}
              {(() => {
                const net = summary.income - summary.spent;
                const pctDown = summary.spentPrev > 0 && summary.spent < summary.spentPrev
                  ? Math.round(((summary.spentPrev - summary.spent) / summary.spentPrev) * 100)
                  : null;
                return (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
                                  bg-white/10 backdrop-blur-sm border border-white/[0.12]
                                  text-[11px] text-white/85 font-medium">
                    {pctDown !== null
                      ? <><span>📈</span> Spending down {pctDown}%</>
                      : net >= 0
                        ? <><span>💰</span> Net +{formatCurrency(net)} this {summaryView}</>
                        : <><span>📉</span> Net -{formatCurrency(Math.abs(net))} this {summaryView}</>}
                  </div>
                );
              })()}
              {/* Active goals */}
              {goals.length > 0 && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
                                bg-white/10 backdrop-blur-sm border border-white/[0.12]
                                text-[11px] text-white/85 font-medium">
                  <span>🎯</span> {goals.length} active goal{goals.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          </div>

          {/* Primary CTA */}
          <div className="shrink-0 flex flex-col items-center gap-2.5">
            <div className="relative">
              {/* Breathing glow halo */}
              <motion.div
                className="absolute -inset-3 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.20) 0%, transparent 70%)' }}
                animate={{ scale: [1, 1.10, 1], opacity: [0.55, 0.90, 0.55] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              <Button
                data-tour="add-transaction"
                onClick={() => setIsAddModalOpen(true)}
                className="relative bg-white text-[#6900FD] hover:bg-purple-50 rounded-full px-10 py-7 text-lg font-bold shadow-2xl shadow-black/25 transition-all hover:scale-105 hover:shadow-[0_24px_64px_rgba(0,0,0,0.32)] gap-2"
              >
                <Plus className="w-6 h-6" />
                Add Transaction
              </Button>
            </div>
            <p className="text-purple-200/55 text-xs font-medium tracking-wide">
              Quick-add income or expense
            </p>
          </div>
        </div>
      </div>

      {/* ── Smart Notifications ── */}
      {notifications.length > 0 && (
        <div className="space-y-3 animate-in slide-in-from-top-2 duration-700">
          {notifications.map(notification => (
            <div
              key={notification.id}
              className={`
                rounded-xl p-4 flex items-start gap-4 border shadow-sm transition-all hover:shadow-md
                ${notification.type === 'warning' ? 'bg-rose-50/80 border-rose-200/70 hover:border-rose-300' : ''}
                ${notification.type === 'alert' ? 'bg-amber-50/80 border-amber-200/70 hover:border-amber-300' : ''}
                ${notification.type === 'success' ? 'bg-emerald-50/80 border-emerald-200/70 hover:border-emerald-300' : ''}
                ${notification.type === 'info' ? 'bg-blue-50/80 border-blue-200/70 hover:border-blue-300' : ''}
              `}
            >
              <div className={`
                p-2 rounded-lg shrink-0
                ${notification.type === 'warning' ? 'bg-rose-100 text-rose-600' : ''}
                ${notification.type === 'alert' ? 'bg-amber-100 text-amber-600' : ''}
                ${notification.type === 'success' ? 'bg-emerald-100 text-emerald-600' : ''}
                ${notification.type === 'info' ? 'bg-blue-100 text-blue-600' : ''}
              `}>
                <notification.icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className={`
                  text-sm font-semibold mb-0.5
                  ${notification.type === 'warning' ? 'text-rose-900' : ''}
                  ${notification.type === 'alert' ? 'text-amber-900' : ''}
                  ${notification.type === 'success' ? 'text-emerald-900' : ''}
                  ${notification.type === 'info' ? 'text-blue-900' : ''}
                `}>
                  {notification.title}
                </h4>
                <p className={`
                  text-xs
                  ${notification.type === 'warning' ? 'text-rose-700' : ''}
                  ${notification.type === 'alert' ? 'text-amber-700' : ''}
                  ${notification.type === 'success' ? 'text-emerald-700' : ''}
                  ${notification.type === 'info' ? 'text-blue-700' : ''}
                `}>
                  {notification.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Smart Insights ── */}
      <SmartInsights />

      {/* ── 2. Summary Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Balance */}
        <div className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col relative overflow-hidden fw-card-hover">
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-emerald-100/50 p-4 rounded-2xl text-emerald-600">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-slate-500 font-medium text-sm mb-1">Total Balance</h3>
              <div className="text-3xl font-bold text-slate-900">{formatCurrency(totalBalance)}</div>
            </div>
          </div>
          <div className="mt-auto pt-6 border-t border-slate-50">
            <p className="text-sm text-emerald-600 font-medium flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +2.5% from last month
            </p>
          </div>
        </div>

        {/* Total Income */}
        <div className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col relative overflow-hidden fw-card-hover">
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-blue-100/50 p-4 rounded-2xl text-blue-600">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-slate-500 font-medium text-sm mb-1">Total Income</h3>
              <div className="text-3xl font-bold text-slate-900">{formatCurrency(totalIncome)}</div>
            </div>
          </div>
          <div className="mt-auto pt-6 border-t border-slate-50">
            <p className="text-sm text-slate-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
              Across 3 income streams
            </p>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col relative overflow-hidden fw-card-hover">
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-rose-100/50 p-4 rounded-2xl text-rose-600">
              <TrendingDown className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-slate-500 font-medium text-sm mb-1">Total Expenses</h3>
              <div className="text-3xl font-bold text-slate-900">{formatCurrency(totalExpenses)}</div>
            </div>
          </div>
          <div className="mt-auto pt-6 border-t border-slate-50">
            {totalExpenses > 0 ? (
              <p className="text-sm text-rose-600 font-medium flex items-center gap-1">
                <TrendingDown className="w-4 h-4" />
                -1.2% from last month
              </p>
            ) : (
              <p className="text-sm text-slate-400 font-medium flex items-center gap-1.5">
                <Receipt className="w-4 h-4" />
                No expenses recorded yet
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Reminders ── */}
      <AnimatePresence>
        {visibleReminders.length > 0 && (
          <motion.div
            key="reminders-section"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
          >
            {/* Section label */}
            <div className="flex items-center gap-2 mb-3 px-0.5">
              <Bell className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Reminders
              </span>
            </div>

            {/* Card grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AnimatePresence initial={false}>
                {visibleReminders.map(reminder => {
                  const Icon = reminder.icon;
                  return (
                    <motion.div
                      key={reminder.id}
                      initial={{ opacity: 0, scale: 0.97, y: -4 }}
                      animate={{ opacity: 1, scale: 1,    y: 0  }}
                      exit={{   opacity: 0, scale: 0.97, y: -4,
                                transition: { duration: 0.18 } }}
                      transition={{ duration: 0.22, ease: [0, 0, 0.2, 1] }}
                      className="group bg-white border border-slate-100 rounded-2xl
                                 px-4 py-3.5 shadow-sm hover:shadow-md
                                 hover:border-slate-200 transition-all
                                 flex items-center gap-3"
                    >
                      {/* Icon badge */}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center
                                       shrink-0 ${reminder.iconBg} ${reminder.iconText}`}>
                        <Icon className="w-4 h-4" />
                      </div>

                      {/* Text */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 leading-snug">
                          {reminder.message}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {reminder.subtext}
                        </p>
                      </div>

                      {/* CTA + dismiss */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {reminder.action && (
                          reminder.action.to ? (
                            <Link
                              to={reminder.action.to}
                              className="text-[11px] font-bold text-[#6900FD] hover:text-purple-700
                                         whitespace-nowrap flex items-center gap-0.5 transition-colors"
                            >
                              {reminder.action.label}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          ) : (
                            <button
                              onClick={reminder.action.onClick}
                              className="text-[11px] font-bold text-[#6900FD] hover:text-purple-700
                                         whitespace-nowrap flex items-center gap-0.5 transition-colors"
                            >
                              {reminder.action.label}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )
                        )}

                        {/* Dismiss — visible on hover */}
                        <button
                          onClick={() => dismissReminder(reminder.id)}
                          aria-label="Dismiss reminder"
                          className="w-6 h-6 rounded-lg flex items-center justify-center ml-1
                                     text-slate-300 hover:text-slate-500 hover:bg-slate-100
                                     transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 3. Summary (full-width) ── */}
      <div className="bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative group overflow-hidden transition-all hover:border-[#6900FD]/20">
        <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="bg-[#6900FD]/10 p-2.5 rounded-xl text-[#6900FD]">
              <Activity className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {summaryView === 'week' ? 'Weekly Summary' : 'Monthly Summary'}
            </h2>
          </div>
          {/* Period toggle */}
          <div className="inline-flex bg-slate-100 p-1 rounded-full text-xs font-semibold">
            {(['week', 'month'] as const).map(v => (
              <button
                key={v}
                onClick={() => setSummaryView(v)}
                className={`relative px-4 py-1.5 rounded-full transition-colors ${
                  summaryView === v ? 'text-white' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {summaryView === v && (
                  <motion.span
                    layoutId="summary-toggle-pill"
                    className="absolute inset-0 bg-[#6900FD] rounded-full shadow-md shadow-purple-300/40"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative">{v === 'week' ? 'This Week' : 'This Month'}</span>
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={summaryView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="grid grid-cols-1 md:grid-cols-4 gap-8"
          >
            <div className="col-span-1 space-y-6 flex flex-col justify-center">
              <div>
                <h3 className="text-slate-500 font-medium text-sm mb-1">
                  {summaryView === 'week' ? 'Spent this week' : 'Spent this month'}
                </h3>
                <div className="text-3xl font-bold text-slate-900">{formatCurrency(summary.spent)}</div>
                <p className={`mt-2 text-sm font-medium flex items-center gap-1 ${summary.diff > 0 ? 'text-rose-600' : summary.diff < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {summary.diff > 0 ? <TrendingUp className="w-4 h-4" /> : summary.diff < 0 ? <TrendDown className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
                  {summary.spentPrev === 0 && summary.spent === 0
                    ? `No data for last ${summaryView}`
                    : summary.diff === 0
                      ? `Same as last ${summaryView}`
                      : `${Math.abs(summary.diff).toFixed(1)}% vs last ${summaryView}`}
                </p>
              </div>
              <div className="pt-6 border-t border-slate-100">
                <h3 className="text-slate-500 font-medium text-sm mb-1">Income</h3>
                <div className="font-semibold text-emerald-600">{formatCurrency(summary.income)}</div>
              </div>
              <div className="pt-6 border-t border-slate-100">
                <h3 className="text-slate-500 font-medium text-sm mb-1">Top category</h3>
                <div className="font-semibold text-slate-900">{summary.topCategory}</div>
              </div>
            </div>

            <div className="col-span-1 md:col-span-3 h-48 w-full">
              {summary.txCount === 0 ? (
                <div className="h-full w-full flex flex-col items-center justify-center bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 text-center px-6">
                  <Activity className="w-6 h-6 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-600">
                    No transactions {summaryView === 'week' ? 'this week' : 'this month'} yet
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Add a transaction to see your {summaryView === 'week' ? 'weekly' : 'monthly'} trend.
                  </p>
                </div>
              ) : (() => {
                  const balances   = summary.chart.map(p => p.balance);
                  const maxB       = Math.max(...balances, 0);
                  const minB       = Math.min(...balances, 0);
                  const totalRange = maxB - minB;
                  const hasNeg     = minB < 0;
                  const hasPos     = maxB > 0;
                  const bothSides  = hasNeg && hasPos;
                  // Where y=0 sits as % from the top of the SVG gradient (top=max, bottom=min)
                  const zeroStop   = bothSides && totalRange > 0
                    ? `${Math.max(0, Math.min(100, (maxB / totalRange) * 100)).toFixed(1)}%`
                    : hasNeg ? '0%' : '100%';
                  const strokeColor = !hasPos ? '#ef4444' : '#6900FD';

                  return (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={summary.chart} margin={{ top: 10, right: 4, left: 4, bottom: 0 }}>
                        <defs>
                          <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
                            {bothSides ? (
                              <>
                                <stop offset="0%"      stopColor="#6900FD" stopOpacity={0.22} />
                                <stop offset={zeroStop} stopColor="#6900FD" stopOpacity={0.04} />
                                <stop offset={zeroStop} stopColor="#ef4444" stopOpacity={0.12} />
                                <stop offset="100%"    stopColor="#ef4444" stopOpacity={0} />
                              </>
                            ) : hasNeg ? (
                              <>
                                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.18} />
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                              </>
                            ) : (
                              <>
                                <stop offset="5%"  stopColor="#6900FD" stopOpacity={0.22} />
                                <stop offset="95%" stopColor="#6900FD" stopOpacity={0} />
                              </>
                            )}
                          </linearGradient>
                        </defs>

                        <RechartsTooltip
                          content={<ActivityTooltip />}
                          cursor={{ stroke: '#e2e8f0', strokeWidth: 1, strokeDasharray: '4 3' }}
                          animationDuration={120}
                        />

                        {hasNeg && (
                          <ReferenceLine
                            y={0}
                            stroke="#cbd5e1"
                            strokeWidth={1}
                            strokeDasharray="4 3"
                          />
                        )}

                        <Area
                          type="monotoneX"
                          dataKey="balance"
                          stroke={strokeColor}
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#activityGrad)"
                          dot={<ActivityDot />}
                          activeDot={<ActivityActiveDot />}
                          isAnimationActive={true}
                          animationDuration={500}
                          animationEasing="ease-out"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  );
                })()}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── 4 & 5. Budget Progress + Insights (side-by-side) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

        {/* Budget Progress (wider) */}
        <div data-tour="budget-card" className="lg:col-span-3 bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col gap-6 relative group overflow-hidden transition-all hover:border-emerald-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-100 text-emerald-600 p-2.5 rounded-xl">
                <PieChart className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Budget Progress</h3>
            </div>
            <Link to="/budget" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">
              Manage
            </Link>
          </div>

          <div className="space-y-6">
            {categoryBudgets.map(budget => (
              <div key={budget.category} className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{budget.category}</span>
                  <span className="text-slate-500">
                    <span className={budget.isOver ? "text-rose-600 font-bold" : budget.isNear ? "text-amber-600 font-bold" : "text-slate-900 font-bold"}>
                      {formatCurrency(budget.spent)}
                    </span>
                    {' '}/ {formatCurrency(budget.limit)}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      budget.isOver ? 'bg-rose-500' : budget.isNear ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${budget.percentage}%` }}
                  />
                </div>
                {budget.isNear && (
                  <p className="text-xs text-amber-600 font-medium flex items-center gap-1.5 mt-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Approaching monthly limit
                  </p>
                )}
                {budget.isOver && (
                  <p className="text-xs text-rose-600 font-medium flex items-center gap-1.5 mt-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Budget exceeded
                  </p>
                )}
              </div>
            ))}
          </div>

          <Link to="/budget" className="mt-auto">
            <Button className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-full shadow-none border border-slate-200">
              View All Budgets
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        {/* Insights (narrower) */}
        <div data-tour="insights-card" className="lg:col-span-2 bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col relative group overflow-hidden transition-all hover:border-blue-200">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-[100px] -z-10 transition-all group-hover:bg-blue-100" />
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-blue-100 text-blue-600 p-2.5 rounded-xl">
              <Lightbulb className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">Insights</h3>
          </div>

          {hasExpenseData ? (
            <ul className="space-y-3">

              {/* Insight 1 — Top category overspend */}
              <li className="flex gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-100 group/item transition-colors hover:bg-amber-100/60">
                <div className="bg-amber-100 text-amber-600 p-2 rounded-lg shrink-0 mt-0.5 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-snug">
                    You spent {formatCurrency(topCategorySpend)} on {topCategoryThisWeek} this week
                  </p>
                  <p className="text-xs text-amber-700/80 mt-0.5 leading-relaxed">
                    That's {topCategoryPct}% of your weekly spending — your highest category.
                  </p>
                  <Link to="/budget" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 mt-2">
                    Set a limit <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </li>

              {/* Insight 2 — Savings opportunity */}
              <li className="flex gap-3 p-3.5 rounded-xl bg-violet-50 border border-violet-100 group/item transition-colors hover:bg-violet-100/60">
                <div className="bg-violet-100 text-violet-600 p-2 rounded-lg shrink-0 mt-0.5 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-snug">
                    Save {formatCurrency(monthlySavingsOpportunity)}/mo by trimming {topCategoryThisWeek}
                  </p>
                  <p className="text-xs text-violet-700/80 mt-0.5 leading-relaxed">
                    A 20% cut in {topCategoryThisWeek} spending compounds fast over the year.
                  </p>
                  <Link to="/budget" className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 mt-2">
                    Adjust budget <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </li>

              {/* Insight 3 — Weekly trend */}
              <li className={`flex gap-3 p-3.5 rounded-xl border group/item transition-colors ${
                weeklyDiff > 0
                  ? 'bg-rose-50 border-rose-100 hover:bg-rose-100/60'
                  : weeklyDiff < 0
                  ? 'bg-emerald-50 border-emerald-100 hover:bg-emerald-100/60'
                  : 'bg-slate-50 border-slate-100 hover:bg-slate-100/60'
              }`}>
                <div className={`p-2 rounded-lg shrink-0 mt-0.5 flex items-center justify-center ${
                  weeklyDiff > 0 ? 'bg-rose-100 text-rose-600'
                  : weeklyDiff < 0 ? 'bg-emerald-100 text-emerald-600'
                  : 'bg-slate-100 text-slate-500'
                }`}>
                  {weeklyDiff > 0
                    ? <TrendingUp className="w-4 h-4" />
                    : weeklyDiff < 0
                    ? <TrendDown className="w-4 h-4" />
                    : <Activity className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-snug">
                    {weeklyDiff > 0
                      ? `Your spending increased by ${Math.abs(weeklyDiff).toFixed(0)}% this week`
                      : weeklyDiff < 0
                      ? `You spent ${Math.abs(weeklyDiff).toFixed(0)}% less this week — great job!`
                      : 'Your spending is steady this week'}
                  </p>
                  <p className={`text-xs mt-0.5 leading-relaxed ${
                    weeklyDiff > 0 ? 'text-rose-700/80' : weeklyDiff < 0 ? 'text-emerald-700/80' : 'text-slate-500'
                  }`}>
                    {formatCurrency(spentThisWeek)} this {summaryView} vs {formatCurrency(summary.spentPrev)} last {summaryView}.
                  </p>
                  <Link to="/transactions" className={`inline-flex items-center gap-1 text-xs font-semibold mt-2 ${
                    weeklyDiff > 0 ? 'text-rose-600 hover:text-rose-700'
                    : weeklyDiff < 0 ? 'text-emerald-600 hover:text-emerald-700'
                    : 'text-slate-500 hover:text-slate-600'
                  }`}>
                    See breakdown <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </li>

            </ul>
          ) : (
            /* Empty state — no expense data yet */
            <ul className="space-y-3">
              <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="bg-slate-100 text-slate-400 p-2 rounded-lg shrink-0 mt-0.5">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-500">Track your top spending category</p>
                  <p className="text-xs text-slate-400 mt-0.5">Add expenses to see where your money goes.</p>
                </div>
              </li>
              <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="bg-slate-100 text-slate-400 p-2 rounded-lg shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-500">Discover savings opportunities</p>
                  <p className="text-xs text-slate-400 mt-0.5">We'll suggest cuts once you log a few transactions.</p>
                </div>
              </li>
              <li className="flex gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="bg-slate-100 text-slate-400 p-2 rounded-lg shrink-0 mt-0.5">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-500">See your weekly spending trend</p>
                  <p className="text-xs text-slate-400 mt-0.5">Week-over-week comparison appears after 7 days.</p>
                </div>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* ── 6. Recent Transactions (full-width) ── */}
      <div className="bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col relative overflow-hidden transition-all hover:border-slate-200">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Recent Transactions</h2>
          <Link to="/transactions" className="text-sm font-medium text-[#6900FD] hover:text-[#5B00DB] flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentTransactions.length > 0 ? (
          <div className="divide-y divide-slate-50">
            {recentTransactions.map(tx => (
              <div key={tx.id} className="flex items-center justify-between py-4 px-2 hover:bg-slate-50 rounded-xl transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full ${
                    tx.type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {tx.type === 'income' ? <ArrowDownRight className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{tx.description}</h4>
                    <p className="text-sm text-slate-500">{tx.category} • {new Date(tx.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className={`font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="max-w-sm mt-8 mx-auto flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-slate-50 rounded-full mb-6 flex items-center justify-center relative">
              <div className="absolute inset-0 border-2 border-dashed border-slate-200 rounded-full animate-[spin_20s_linear_infinite]" />
              <Wallet className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">No transactions yet</h3>
            <p className="text-slate-500 mb-8 text-sm">Start by adding your income or expenses to see them appear here.</p>
            <Button onClick={() => setIsAddModalOpen(true)} className="bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full px-8 py-5 w-full text-sm font-medium shadow-lg shadow-purple-500/20">
              <Plus className="w-4 h-4 mr-2" />
              Add Transaction
            </Button>
          </div>
        )}
      </div>

      <AddTransactionModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      {showTour && <OnboardingTour onFinish={handleTourFinish} />}
    </main>
  );
}