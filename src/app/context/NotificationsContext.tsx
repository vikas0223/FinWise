/*
  Required Supabase SQL — run once in Supabase Studio → SQL Editor:

  create table if not exists public.notifications (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null references auth.users(id) on delete cascade,
    type        text not null,
    title       text not null,
    message     text not null,
    read        boolean not null default false,
    created_at  timestamptz not null default now()
  );

  alter table public.notifications enable row level security;

  create policy "Users manage own notifications" on public.notifications
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

  -- Enable real-time for this table in Supabase Dashboard →
  -- Database → Replication → enable "notifications" table.
*/

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from './AuthContext';

/* ── Types ───────────────────────────────────────────────────────── */
export type NotificationType =
  | 'income_added'
  | 'expense_added'
  | 'budget_warning'
  | 'budget_critical'
  | 'goal_progress'
  | 'insight'
  | 'transaction_deleted';

export interface AppNotification {
  id:         string;
  user_id:    string;
  type:       NotificationType;
  title:      string;
  message:    string;
  read:       boolean;
  created_at: string;
}

export type NewNotification = Omit<AppNotification, 'id' | 'user_id' | 'read' | 'created_at'>;

interface NotificationsContextType {
  notifications: AppNotification[];
  unreadCount:   number;
  loading:       boolean;
  addNotification: (n: NewNotification) => Promise<void>;
  markAsRead:      (id: string)         => Promise<void>;
  markAllRead:     ()                   => Promise<void>;
  clearAll:        ()                   => Promise<void>;
}

/* ── Context ─────────────────────────────────────────────────────── */
const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

const MAX = 50;

export const NotificationsProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading]             = useState(false);
  const prevUserId   = useRef<string | null>(null);
  const dbAvailable  = useRef(true); // set false if the table is missing

  const unreadCount = notifications.filter(n => !n.read).length;

  /* ── Fetch on user change ──────────────────────────────────────── */
  useEffect(() => {
    if (authLoading) return;
    if (userId === prevUserId.current) return;
    prevUserId.current = userId;
    dbAvailable.current = true;        // reset on each user session
    setNotifications([]);
    if (!userId) return;

    setLoading(true);
    (async () => {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(MAX);
        if (error) {
          dbAvailable.current = false; // table likely missing — run in-memory only
        } else if (data) {
          setNotifications(data as AppNotification[]);
        }
      } catch {
        dbAvailable.current = false;
      } finally {
        setLoading(false);
      }
    })();
  }, [userId, authLoading]);

  /* ── Real-time subscription ────────────────────────────────────── */
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        ({ new: row }) => {
          setNotifications(prev =>
            [row as AppNotification, ...prev.filter(n => !n.id.startsWith('temp-'))].slice(0, MAX)
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        ({ new: row }) => {
          setNotifications(prev =>
            prev.map(n => n.id === (row as AppNotification).id ? (row as AppNotification) : n)
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        ({ old: row }) => {
          setNotifications(prev => prev.filter(n => n.id !== (row as { id: string }).id));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  /* ── Mutations ─────────────────────────────────────────────────── */
  const addNotification = useCallback(async (n: NewNotification) => {
    if (!userId) return;

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const optimistic: AppNotification = {
      ...n, id: tempId, user_id: userId,
      read: false, created_at: new Date().toISOString(),
    };
    setNotifications(prev => [optimistic, ...prev].slice(0, MAX));

    if (!dbAvailable.current) return; // in-memory only — keep optimistic entry as-is

    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert({ type: n.type, title: n.title, message: n.message, user_id: userId, read: false })
        .select()
        .single();
      if (error) {
        dbAvailable.current = false; // mark unavailable, keep optimistic entry
      } else if (data) {
        setNotifications(prev => prev.map(x => x.id === tempId ? (data as AppNotification) : x));
      }
    } catch {
      dbAvailable.current = false;
    }
  }, [userId]);

  const markAsRead = useCallback(async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (!dbAvailable.current) return;
    try {
      await supabase.from('notifications').update({ read: true }).eq('id', id);
    } catch { /* silent */ }
  }, []);

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (!dbAvailable.current) return;
    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);
    } catch { /* silent */ }
  }, [userId]);

  const clearAll = useCallback(async () => {
    if (!userId) return;
    setNotifications([]);
    if (!dbAvailable.current) return;
    try {
      await supabase.from('notifications').delete().eq('user_id', userId);
    } catch { /* silent */ }
  }, [userId]);

  return (
    <NotificationsContext.Provider value={{
      notifications, unreadCount, loading,
      addNotification, markAsRead, markAllRead, clearAll,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
};
