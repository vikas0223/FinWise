import React, { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, Bell, Search, Menu, LogOut, User, Settings, ChevronDown, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import { useCurrency } from '../context/CurrencyContext';
import { NotificationPanel } from '../components/NotificationPanel';
import { QuickAddFAB } from '../components/QuickAddFAB';

/* ── spring presets ─────────────────────────────────────────────── */
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 320, damping: 24 };
const SPRING_SOFT   = { type: 'spring' as const, stiffness: 240, damping: 22 };

export function MainLayout() {
  const location   = useLocation();
  const navigate   = useNavigate();
  const [mobileMenuOpen,      setMobileMenuOpen]      = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifOpen,           setNotifOpen]           = useState(false);
  const [bellRinging,         setBellRinging]         = useState(false);
  const { signOut, user } = useAuth();
  const { unreadCount, loading: notifLoading } = useNotifications();
  const { avatarUrl } = useCurrency();
  const dropdownRef     = useRef<HTMLDivElement>(null);
  const notifRef        = useRef<HTMLDivElement>(null);
  const prevUnreadRef   = useRef(0);
  const ringTimerRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bellInitialized = useRef(false);

  const navLinks = [
    { path: '/',             label: 'Dashboard'    },
    { path: '/transactions', label: 'Transactions' },
    { path: '/budget',       label: 'Budget'       },
    { path: '/goals',        label: 'Goals'        },
    { path: '/analytics',    label: 'Analytics'    },
  ];

  /* Close profile dropdown on outside click */
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    if (profileDropdownOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileDropdownOpen]);

  /* Close notification panel on outside click */
  useEffect(() => {
    function handleNotifOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) document.addEventListener('mousedown', handleNotifOutside);
    return () => document.removeEventListener('mousedown', handleNotifOutside);
  }, [notifOpen]);

  /* Close mobile menu on navigation */
  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

  /* Reset bell baseline on user change */
  useEffect(() => {
    bellInitialized.current = false;
    prevUnreadRef.current   = 0;
    setBellRinging(false);
  }, [user?.id]);

  /* Ring bell when unreadCount grows (debounced, skips initial load) */
  useEffect(() => {
    if (notifLoading) return;
    if (!bellInitialized.current) {
      prevUnreadRef.current   = unreadCount;
      bellInitialized.current = true;
      return;
    }
    if (unreadCount > prevUnreadRef.current) {
      if (ringTimerRef.current) clearTimeout(ringTimerRef.current);
      setBellRinging(true);
      ringTimerRef.current = setTimeout(() => setBellRinging(false), 820);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount, notifLoading]);

  const userName    = user?.user_metadata?.name || user?.email || 'User';
  const userInitial = userName.charAt(0).toUpperCase();
  const userEmail   = user?.email || '';

  const handleProfileAction = (action: 'profile' | 'settings' | 'logout') => {
    setProfileDropdownOpen(false);
    if (action === 'profile')  navigate('/profile');
    else if (action === 'settings') navigate('/settings');
    else signOut();
  };

  const handleBellClick = () => {
    if (!bellRinging) {
      if (ringTimerRef.current) clearTimeout(ringTimerRef.current);
      setBellRinging(true);
      ringTimerRef.current = setTimeout(() => setBellRinging(false), 820);
    }
    setNotifOpen(o => !o);
    if (profileDropdownOpen) setProfileDropdownOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F1FD] font-sans text-slate-800 selection:bg-purple-200 flex flex-col">

      {/* ── Navbar ── */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-purple-100 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between">

          {/* Left: logo + nav links */}
          <div className="flex items-center gap-8">

            {/* Logo — spring scale + tilt on hover */}
            <motion.div whileHover={{ scale: 1.06, rotate: -4 }} whileTap={{ scale: 0.94 }} transition={SPRING_SNAPPY}>
              <Link to="/" className="flex items-center gap-2.5">
                <div className="bg-[#6900FD] text-white p-2 rounded-xl shadow-md shadow-purple-500/30">
                  <Wallet className="w-5 h-5" />
                </div>
                <span className="font-bold text-xl tracking-tight text-slate-900">FinWise</span>
              </Link>
            </motion.div>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map(link => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`relative px-4 py-2 rounded-full text-sm font-medium
                                transition-colors duration-150 outline-none
                                focus-visible:ring-2 focus-visible:ring-purple-400/40
                                ${isActive
                                  ? 'text-[#6900FD]'
                                  : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    {/* Active / hover background pill */}
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 bg-purple-100 rounded-full"
                        transition={SPRING_SOFT}
                      />
                    )}
                    {/* Hover background (non-active) */}
                    {!isActive && (
                      <span className="absolute inset-0 rounded-full bg-slate-100 opacity-0
                                       hover:opacity-100 transition-opacity duration-150" />
                    )}
                    <span className="relative z-10">{link.label}</span>

                    {/* Active bottom dot */}
                    {isActive && (
                      <motion.span
                        layoutId="nav-dot"
                        className="absolute bottom-0.5 left-1/2 -translate-x-1/2
                                   w-1 h-1 rounded-full bg-[#6900FD]"
                        transition={SPRING_SOFT}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: search, bell, avatar */}
          <div className="flex items-center gap-3">

            {/* Search input — glows on focus */}
            <div className="hidden lg:block relative w-64 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4
                                 text-slate-400 transition-colors duration-150
                                 group-focus-within:text-[#6900FD]" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-slate-100/50 border border-transparent rounded-full
                           py-2 pl-10 pr-4 text-sm
                           focus:outline-none focus:ring-2 focus:ring-purple-400/30
                           focus:border-purple-300 focus:bg-white
                           transition-all duration-200"
              />
            </div>

            {/* Bell — rings on new notifications, opens panel on click */}
            <div ref={notifRef} className="relative">

              {/* Soft glow pulse — expands + fades on each ring */}
              <AnimatePresence>
                {bellRinging && (
                  <motion.span
                    key="glow"
                    initial={{ opacity: 0.55, scale: 0.65 }}
                    animate={{ opacity: 0,    scale: 2.4  }}
                    exit={{   opacity: 0 }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[#6900FD]/35 pointer-events-none"
                  />
                )}
              </AnimatePresence>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.88 }}
                transition={SPRING_SNAPPY}
                onClick={handleBellClick}
                aria-label={notifOpen ? 'Close notifications' : 'Open notifications'}
                className={`relative w-9 h-9 flex items-center justify-center rounded-full
                             transition-colors duration-150
                             ${notifOpen
                               ? 'bg-purple-100 text-[#6900FD]'
                               : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
              >
                {/* Bell — swings from top-center pivot */}
                <motion.div
                  style={{ transformOrigin: 'top center', display: 'inline-flex' }}
                  animate={bellRinging ? {
                    rotate: [0, -16, 13, -10, 7, -4, 2, 0],
                    scale:  [1,  1.12, 1.06, 1.03, 1.01, 1],
                  } : { rotate: 0, scale: 1 }}
                  transition={{ duration: 0.75, ease: 'easeInOut' }}
                >
                  <Bell className="w-5 h-5" />
                </motion.div>

                {/* Badge — re-mounts on count change to spring-in each time */}
                <AnimatePresence mode="popLayout">
                  {unreadCount > 0 && (
                    <motion.span
                      key={unreadCount}
                      initial={{ scale: 1.7, opacity: 0.6 }}
                      animate={{ scale: 1,   opacity: 1   }}
                      exit={{   scale: 0,   opacity: 0   }}
                      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                      className="absolute -top-0.5 -right-0.5
                                 min-w-[16px] h-4
                                 bg-[#6900FD] text-white
                                 text-[9px] font-bold
                                 rounded-full flex items-center justify-center
                                 px-1 border-2 border-white
                                 leading-none pointer-events-none"
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Notification dropdown panel */}
              <NotificationPanel
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
              />
            </div>

            {/* Profile dropdown */}
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => setProfileDropdownOpen(prev => !prev)}
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full
                           hover:bg-slate-100 transition-colors duration-150
                           focus:outline-none focus:ring-2 focus:ring-purple-400/30"
                aria-haspopup="true"
                aria-expanded={profileDropdownOpen}
              >
                <Avatar className="h-8 w-8 border-2 border-white shadow-sm ring-2 ring-transparent
                                   hover:ring-purple-300 transition-all duration-200">
                  <AvatarImage src={avatarUrl ?? ''} />
                  <AvatarFallback className="bg-purple-100 text-[#6900FD] text-sm font-semibold">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
                <motion.div
                  animate={{ rotate: profileDropdownOpen ? 180 : 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                >
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </motion.div>
              </motion.button>

              {/* Dropdown menu — animated */}
              <AnimatePresence>
                {profileDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: -8 }}
                    animate={{ opacity: 1, scale: 1,    y: 0  }}
                    exit={{   opacity: 0, scale: 0.94, y: -8  }}
                    transition={SPRING_SNAPPY}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl
                               shadow-xl shadow-slate-200/80 border border-slate-100 py-2 z-50"
                  >
                    {/* User info */}
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{userEmail}</p>
                    </div>

                    {/* Menu items */}
                    <div className="pt-1">
                      {[
                        { action: 'settings' as const, icon: Settings, label: 'Settings', hover: 'hover:bg-purple-50 hover:text-[#6900FD]', iconHover: 'group-hover:bg-purple-100 group-hover:text-[#6900FD]' },
                      ].map(({ action, icon: Icon, label, hover, iconHover }) => (
                        <motion.button
                          key={action}
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.97 }}
                          transition={{ duration: 0.12 }}
                          onClick={() => handleProfileAction(action)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm
                                      text-slate-700 transition-colors group ${hover}`}
                        >
                          <span className={`flex items-center justify-center w-7 h-7 rounded-lg
                                           bg-slate-100 transition-colors text-slate-500 ${iconHover}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          {label}
                        </motion.button>
                      ))}

                      <div className="mx-3 my-1 border-t border-slate-100" />

                      <motion.button
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ duration: 0.12 }}
                        onClick={() => handleProfileAction('logout')}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm
                                   text-rose-600 hover:bg-rose-50 transition-colors group"
                      >
                        <span className="flex items-center justify-center w-7 h-7 rounded-lg
                                         bg-slate-100 group-hover:bg-rose-100 group-hover:text-rose-600
                                         transition-colors text-slate-500">
                          <LogOut className="w-3.5 h-3.5" />
                        </span>
                        Logout
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile hamburger */}
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.90 }} transition={SPRING_SNAPPY}>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden text-slate-500 rounded-full"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {mobileMenuOpen ? (
                    <motion.span
                      key="close"
                      initial={{ rotate: -45, opacity: 0 }}
                      animate={{ rotate: 0,   opacity: 1 }}
                      exit={{   rotate:  45, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <X className="w-5 h-5" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="menu"
                      initial={{ rotate: 45, opacity: 0 }}
                      animate={{ rotate: 0,  opacity: 1 }}
                      exit={{   rotate: -45, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Menu className="w-5 h-5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Mobile menu — slides down */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{   height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              className="md:hidden border-t border-purple-100 bg-white overflow-hidden"
            >
              <motion.div
                initial={{ y: -8 }}
                animate={{ y:  0 }}
                transition={{ duration: 0.24, delay: 0.04 }}
                className="px-4 py-2 flex flex-col gap-1"
              >
                {/* Mobile user info */}
                <div className="flex items-center gap-3 px-4 py-3 mb-1 border-b border-slate-100">
                  <Avatar className="h-9 w-9 border-2 border-white shadow-sm">
                    <AvatarImage src={avatarUrl ?? ''} />
                    <AvatarFallback className="bg-purple-100 text-[#6900FD] font-semibold">
                      {userInitial}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                    <p className="text-xs text-slate-400 truncate">{userEmail}</p>
                  </div>
                </div>

                {/* Mobile nav links — staggered */}
                {navLinks.map((link, i) => {
                  const isActive = location.pathname === link.path;
                  return (
                    <motion.div
                      key={link.path}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x:   0 }}
                      transition={{ delay: 0.05 + i * 0.05, duration: 0.2 }}
                    >
                      <Link
                        to={link.path}
                        className={`flex items-center justify-between px-4 py-3 rounded-xl
                                    text-sm font-medium transition-colors duration-150
                                    ${isActive
                                      ? 'bg-purple-100 text-[#6900FD]'
                                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                      >
                        {link.label}
                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6900FD]" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}

                {/* Mobile secondary links */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.28 }}
                  className="border-t border-slate-100 mt-1 pt-1"
                >
                  <Link
                    to="/settings"
                    className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm
                               font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                  <button
                    onClick={() => { setMobileMenuOpen(false); signOut(); }}
                    className="w-full flex items-center gap-2 px-4 py-3 rounded-xl text-sm
                               font-medium text-rose-600 hover:bg-rose-50 text-left transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <div className="flex-1">
        <Outlet />
      </div>

      {/* Persistent quick-add FAB */}
      <QuickAddFAB />
    </div>
  );
}