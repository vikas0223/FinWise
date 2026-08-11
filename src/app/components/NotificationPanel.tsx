import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell, X, Check, CheckCheck, Trash2, BellOff,
  TrendingUp, TrendingDown, AlertTriangle, AlertCircle,
  Target, BarChart2, Info, Receipt,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNotifications, AppNotification, NotificationType } from '../context/NotificationsContext';

/* ── Icon map ────────────────────────────────────────────────────── */
function getStyle(type: NotificationType) {
  switch (type) {
    case 'income_added':        return { Icon: TrendingUp,    bg: 'bg-emerald-100', fg: 'text-emerald-600' };
    case 'expense_added':       return { Icon: TrendingDown,   bg: 'bg-slate-100',   fg: 'text-slate-600'   };
    case 'budget_warning':      return { Icon: AlertTriangle,  bg: 'bg-amber-100',   fg: 'text-amber-600'   };
    case 'budget_critical':     return { Icon: AlertCircle,    bg: 'bg-rose-100',    fg: 'text-rose-600'    };
    case 'goal_progress':       return { Icon: Target,         bg: 'bg-purple-100',  fg: 'text-purple-600'  };
    case 'insight':             return { Icon: BarChart2,      bg: 'bg-blue-100',    fg: 'text-blue-600'    };
    case 'transaction_deleted': return { Icon: Receipt,        bg: 'bg-slate-100',   fg: 'text-slate-500'   };
    default:                    return { Icon: Info,           bg: 'bg-slate-100',   fg: 'text-slate-500'   };
  }
}

/* ── Single row ──────────────────────────────────────────────────── */
function NotificationRow({ n, onRead }: { n: AppNotification; onRead: () => void }) {
  const { Icon, bg, fg } = getStyle(n.type);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1,  y:  0 }}
      exit={{   opacity: 0,  y: -6, transition: { duration: 0.15 } }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
      className={`group flex gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80
                  ${n.read ? '' : 'bg-purple-50/30'}`}
    >
      {/* Icon badge */}
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${bg} ${fg}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-[13px] leading-snug
                         ${n.read ? 'text-slate-600 font-normal' : 'text-slate-900 font-semibold'}`}>
            {n.title}
          </p>

          {/* Mark single as read — shown on hover */}
          {!n.read && (
            <button
              onClick={onRead}
              className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full
                         text-slate-300 hover:text-[#6900FD] hover:bg-purple-100
                         transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
              aria-label="Mark as read"
            >
              <Check className="w-3 h-3" />
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>

        <p className="text-[10px] text-slate-400 mt-1">
          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
        </p>
      </div>

      {/* Unread dot */}
      {!n.read && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#6900FD] shrink-0 mt-2.5" />
      )}
    </motion.div>
  );
}

/* ── Panel ───────────────────────────────────────────────────────── */
const SPRING = { type: 'spring' as const, stiffness: 340, damping: 28 };

interface Props { open: boolean; onClose: () => void; }

export function NotificationPanel({ open, onClose }: Props) {
  const { notifications, unreadCount, markAsRead, markAllRead, clearAll } = useNotifications();

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Invisible backdrop — captures outside clicks */}
          <div
            className="fixed inset-0 z-[48]"
            onClick={onClose}
            aria-hidden
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1,    y:  0 }}
            exit={{   opacity: 0, scale: 0.95, y: -8, transition: { duration: 0.18 } }}
            transition={SPRING}
            style={{ transformOrigin: 'top right' }}
            onMouseDown={e => e.stopPropagation()}
            className="absolute right-0 top-full mt-2
                       w-[360px] max-h-[520px]
                       bg-white rounded-2xl
                       shadow-xl shadow-slate-200/80
                       border border-slate-100
                       z-[49] flex flex-col overflow-hidden"
          >
            {/* ── Header ── */}
            <div className="flex items-center justify-between
                            px-4 py-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-700" />
                <span className="text-sm font-bold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <motion.span
                    key={unreadCount}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className="bg-[#6900FD] text-white text-[10px] font-bold
                               px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </motion.span>
                )}
              </div>

              <div className="flex items-center gap-0.5">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold
                               text-[#6900FD] hover:text-purple-700
                               px-2 py-1 rounded-lg hover:bg-purple-50 transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    All read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    title="Clear all"
                    className="w-7 h-7 flex items-center justify-center rounded-lg
                               text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="w-7 h-7 flex items-center justify-center rounded-lg
                             text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ── List ── */}
            <div className="overflow-y-auto flex-1 overscroll-contain">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100
                                  flex items-center justify-center mb-3">
                    <BellOff className="w-5 h-5 text-slate-400" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">All caught up!</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
                    Activity like income, expenses, and budget alerts will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50/80">
                  <AnimatePresence initial={false}>
                    {notifications.map(n => (
                      <NotificationRow
                        key={n.id}
                        n={n}
                        onRead={() => markAsRead(n.id)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* ── Footer ── */}
            {notifications.length > 0 && (
              <div className="border-t border-slate-100 px-4 py-2 shrink-0">
                <p className="text-[11px] text-slate-400 text-center">
                  {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
                  {unreadCount > 0 ? ` · ${unreadCount} unread` : ''}
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
