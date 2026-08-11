import React, { useState } from 'react';
import { Camera, Check, Upload, User, Globe, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { useCurrency, CURRENCIES, Currency } from '../context/CurrencyContext';

const PRESET_AVATARS = [
  {
    id: 1,
    url: 'https://images.unsplash.com/photo-1689600944138-da3b150d9cb8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMHBvcnRyYWl0JTIwaGVhZHNob3R8ZW58MXx8fHwxNzc2MzU2MzAyfDA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 1',
  },
  {
    id: 2,
    url: 'https://images.unsplash.com/photo-1576558656222-ba66febe3dec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBwb3J0cmFpdCUyMGhlYWRzaG90JTIwc21pbGluZ3xlbnwxfHx8fDE3NzYzNjQxNjJ8MA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 2',
  },
  {
    id: 3,
    url: 'https://images.unsplash.com/photo-1672390933634-6ccb1da5fa40?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMGFzaWFuJTIwd29tYW4lMjBwb3J0cmFpdHxlbnwxfHx8fDE3NzYzMjI4Mjh8MA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 3',
  },
  {
    id: 4,
    url: 'https://images.unsplash.com/photo-1775036422860-53d6582d510d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMGJsYWNrJTIwbWFuJTIwcG9ydHJhaXQlMjBjb25maWRlbnR8ZW58MXx8fHwxNzc2MzY0MTYyfDA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 4',
  },
  {
    id: 5,
    url: 'https://images.unsplash.com/photo-1771894431319-7eb49cda5adb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaWRkbGUlMjBhZ2VkJTIwbWFuJTIwYmVhcmQlMjBwb3J0cmFpdHxlbnwxfHx8fDE3NzYzNjQxNjN8MA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 5',
  },
  {
    id: 6,
    url: 'https://images.unsplash.com/photo-1582657233895-0f37a3f150c0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsYXRpbmElMjB3b21hbiUyMHNtaWxpbmclMjBwb3J0cmFpdHxlbnwxfHx8fDE3NzYzMDY4NDV8MA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 6',
  },
  {
    id: 7,
    url: 'https://images.unsplash.com/photo-1618590067690-2db34a87750a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMHdvbWFuJTIwY3VybHklMjBoYWlyJTIwcG9ydHJhaXR8ZW58MXx8fHwxNzc2MzY0MTY0fDA&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 7',
  },
  {
    id: 8,
    url: 'https://images.unsplash.com/photo-1738566061505-556830f8b8f5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhc2lhbiUyMG1hbiUyMHByb2Zlc3Npb25hbCUyMHBvcnRyYWl0fGVufDF8fHx8MTc3NjI2NzM0M3ww&ixlib=rb-4.1.0&q=80&w=200',
    label: 'Avatar 8',
  },
];

export function Profile() {
  const { user } = useAuth();
  const { currency, setCurrency } = useCurrency();

  const [selectedAvatarId, setSelectedAvatarId]     = useState<number | null>(null);
  const [saved,            setSaved]                 = useState(false);
  const [pendingCurrency,  setPendingCurrency]       = useState<Currency>(currency);
  const [currencySaved,    setCurrencySaved]         = useState(false);
  const [currencySaving,   setCurrencySaving]        = useState(false);

  const userName = user?.user_metadata?.name || 'User';
  const userEmail = user?.email || '';
  const userInitial = userName.charAt(0).toUpperCase();

  const selectedAvatar = PRESET_AVATARS.find(a => a.id === selectedAvatarId);
  const currentAvatarUrl = selectedAvatar?.url ?? null;

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSaveCurrency = async () => {
    if (pendingCurrency.code === currency.code) return;
    setCurrencySaving(true);
    await setCurrency(pendingCurrency);
    setCurrencySaving(false);
    setCurrencySaved(true);
    setTimeout(() => setCurrencySaved(false), 2500);
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 animate-in fade-in duration-500">
      {/* Page title */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your personal information and avatar.</p>
      </div>

      {/* Current avatar preview card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-5 flex items-center gap-5">
        <div className="relative shrink-0">
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-md ring-2 ring-purple-200 bg-purple-50 flex items-center justify-center">
            {currentAvatarUrl ? (
              <ImageWithFallback
                src={currentAvatarUrl}
                alt="Current avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-3xl font-bold text-[#6900FD]">{userInitial}</span>
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#6900FD] border-2 border-white flex items-center justify-center">
            <Camera className="w-3 h-3 text-white" />
          </div>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 text-lg leading-tight truncate">{userName}</p>
          <p className="text-slate-400 text-sm truncate">{userEmail}</p>
          <p className="text-xs text-purple-500 font-medium mt-1">
            {selectedAvatarId ? 'Avatar selected — save to apply' : 'No avatar selected yet'}
          </p>
        </div>
      </div>

      {/* Avatar picker card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Choose an Avatar</h2>
            <p className="text-xs text-slate-400 mt-0.5">Pick one from our preset collection</p>
          </div>

          {/* Upload Photo button — visual only */}
          <button className="flex items-center gap-2 px-3.5 py-2 rounded-full border border-dashed border-slate-300 text-slate-500 text-xs font-medium hover:border-purple-400 hover:text-purple-600 hover:bg-purple-50 transition-colors">
            <Upload className="w-3.5 h-3.5" />
            Upload Photo
          </button>
        </div>

        {/* Avatar grid */}
        <div className="grid grid-cols-4 gap-3">
          {PRESET_AVATARS.map(avatar => {
            const isSelected = selectedAvatarId === avatar.id;
            return (
              <button
                key={avatar.id}
                onClick={() => setSelectedAvatarId(isSelected ? null : avatar.id)}
                aria-label={`Select ${avatar.label}`}
                className={`relative group rounded-2xl overflow-hidden aspect-square focus:outline-none transition-all duration-200 ${
                  isSelected
                    ? 'ring-3 ring-[#6900FD] ring-offset-2 scale-[1.04] shadow-lg shadow-purple-200'
                    : 'ring-2 ring-transparent hover:ring-purple-300 hover:ring-offset-1 hover:scale-[1.02]'
                }`}
              >
                <ImageWithFallback
                  src={avatar.url}
                  alt={avatar.label}
                  className="w-full h-full object-cover"
                />

                {/* Hover overlay */}
                {!isSelected && (
                  <div className="absolute inset-0 bg-purple-900/0 group-hover:bg-purple-900/10 transition-colors rounded-2xl" />
                )}

                {/* Selected checkmark badge */}
                {isSelected && (
                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#6900FD] flex items-center justify-center shadow-sm">
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Currency preference card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#6900FD] flex items-center justify-center">
            <Globe className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-800">Currency Preference</h2>
            <p className="text-xs text-slate-400 mt-0.5">Choose how amounts are displayed across FinWise</p>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-lg">{currency.flag}</span>
            <span>{currency.code}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
          {CURRENCIES.map(c => {
            const isActive = pendingCurrency.code === c.code;
            const isCurrent = currency.code === c.code;
            return (
              <motion.button
                key={c.code}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setPendingCurrency(c)}
                className={`relative flex flex-col items-center gap-1.5 py-3.5 px-2 rounded-xl border-2
                            transition-all text-center
                            ${isActive
                              ? 'border-[#6900FD] bg-purple-50 shadow-sm shadow-purple-200'
                              : 'border-slate-100 bg-slate-50 hover:border-slate-200 hover:bg-white'
                            }`}
              >
                <span className="text-2xl leading-none">{c.flag}</span>
                <span className={`text-sm font-bold ${isActive ? 'text-[#6900FD]' : 'text-slate-700'}`}>{c.symbol}</span>
                <span className={`text-[10px] font-semibold ${isActive ? 'text-[#6900FD]' : 'text-slate-500'}`}>{c.code}</span>
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#6900FD] flex items-center justify-center"
                    >
                      <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                    </motion.div>
                  )}
                </AnimatePresence>
                {isCurrent && !isActive && (
                  <span className="absolute top-1.5 right-1.5 text-[9px] font-bold bg-slate-200 text-slate-500 px-1 rounded">current</span>
                )}
              </motion.button>
            );
          })}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Only display currency changes — stored amounts are not converted.
          </p>
          <button
            onClick={handleSaveCurrency}
            disabled={pendingCurrency.code === currency.code || currencySaving}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
              currencySaved
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200'
                : pendingCurrency.code !== currency.code
                ? 'bg-[#6900FD] hover:bg-[#5B00DB] text-white shadow-lg shadow-purple-300/40 hover:scale-[1.02] active:scale-100'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            {currencySaving ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : currencySaved ? (
              <><CheckCircle2 className="w-4 h-4 stroke-[2.5]" /> Updated!</>
            ) : (
              'Save Currency'
            )}
          </button>
        </div>
      </div>

      {/* Save avatar button */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          <User className="w-3.5 h-3.5 inline-block mr-1 mb-0.5" />
          Upload Photo is for display purposes only in this version.
        </p>
        <button
          onClick={handleSave}
          disabled={!selectedAvatarId}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
            saved
              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200'
              : selectedAvatarId
              ? 'bg-[#6900FD] hover:bg-[#5B00DB] text-white shadow-lg shadow-purple-300/40 hover:scale-[1.02] active:scale-100'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          {saved ? (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              Saved!
            </>
          ) : (
            'Save Avatar'
          )}
        </button>
      </div>
    </main>
  );
}
