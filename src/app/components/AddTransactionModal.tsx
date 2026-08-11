import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { useFinance, RecurringFrequency } from '../context/FinanceContext';
import { useCurrency } from '../context/CurrencyContext';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EXPENSE_CATEGORIES = ['Food', 'Housing', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'];

export function AddTransactionModal({ isOpen, onClose }: AddTransactionModalProps) {
  const { addTransaction } = useFinance();
  const { currency } = useCurrency();
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [transactionName, setTransactionName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<RecurringFrequency>('monthly');
  const [suggestedCategory, setSuggestedCategory] = useState<string | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);
  
  const suggestionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (type === 'expense' && !EXPENSE_CATEGORIES.includes(category)) {
      setCategory('Food');
    } else if (type === 'income' && !INCOME_CATEGORIES.includes(category)) {
      setCategory('Salary');
    }
  }, [type, category]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestion(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const getSuggestedCategory = (name: string, currentType: 'income' | 'expense'): string | null => {
    const lowerName = name.toLowerCase();
    
    if (currentType === 'expense') {
      if (['swiggy', 'zomato', 'mcdonald', 'starbucks', 'kfc', 'subway', 'burger', 'pizza', 'grocery', 'whole foods', 'trader joe', 'doordash', 'restaurant'].some(kw => lowerName.includes(kw))) return 'Food';
      if (['uber', 'lyft', 'taxi', 'train', 'transit', 'gas', 'fuel', 'flight', 'airline', 'bus'].some(kw => lowerName.includes(kw))) return 'Transport';
      if (['amazon', 'walmart', 'target', 'flipkart', 'myntra', 'clothes', 'shoes', 'apple', 'best buy', 'shopping'].some(kw => lowerName.includes(kw))) return 'Shopping';
      if (['netflix', 'spotify', 'hulu', 'cinema', 'movie', 'game', 'steam', 'playstation', 'xbox', 'concert', 'ticket'].some(kw => lowerName.includes(kw))) return 'Entertainment';
      if (['rent', 'mortgage', 'ikea', 'home depot', 'furniture', 'maintenance'].some(kw => lowerName.includes(kw))) return 'Housing';
      if (['electric', 'water', 'internet', 'phone', 'utility', 'comcast', 'verizon', 'at&t', 't-mobile'].some(kw => lowerName.includes(kw))) return 'Utilities';
    } else {
      if (['salary', 'payroll', 'employer', 'wage'].some(kw => lowerName.includes(kw))) return 'Salary';
      if (['freelance', 'upwork', 'fiverr', 'client', 'contract'].some(kw => lowerName.includes(kw))) return 'Freelance';
      if (['dividend', 'stock', 'interest', 'crypto', 'bitcoin', 'investment'].some(kw => lowerName.includes(kw))) return 'Investments';
      if (['gift', 'birthday', 'bonus', 'reward'].some(kw => lowerName.includes(kw))) return 'Gift';
    }
    
    return null;
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTransactionName(val);
    
    if (val.length > 2) {
      const suggestion = getSuggestedCategory(val, type);
      if (suggestion && suggestion !== category) {
        setSuggestedCategory(suggestion);
        setShowSuggestion(true);
      } else {
        setShowSuggestion(false);
      }
    } else {
      setShowSuggestion(false);
    }
  };

  const applySuggestion = () => {
    if (suggestedCategory) {
      setCategory(suggestedCategory);
      setShowSuggestion(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && showSuggestion) {
      e.preventDefault();
      applySuggestion();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;
    
    addTransaction({
      type,
      amount: Number(amount),
      category,
      description: transactionName || category,
      date,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
    });

    setAmount('');
    setTransactionName('');
    setIsRecurring(false);
    setShowSuggestion(false);
    onClose();
  };

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900">Add Transaction</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full text-slate-400 hover:text-slate-900">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => { setType('expense'); setShowSuggestion(false); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                type === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => { setType('income'); setShowSuggestion(false); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Income
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount ({currency.symbol})</label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
                placeholder="0.00"
              />
            </div>

            <div className="relative" ref={suggestionRef}>
              <label className="block text-sm font-medium text-slate-700 mb-1">Transaction Name</label>
              <input
                type="text"
                required
                value={transactionName}
                onChange={handleNameChange}
                onKeyDown={handleKeyDown}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
                placeholder="e.g. Swiggy order"
                autoComplete="off"
              />
              
              {showSuggestion && suggestedCategory && (
                <div className="absolute top-full left-0 right-0 mt-2 z-10 bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <button
                    type="button"
                    onClick={applySuggestion}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-purple-50 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-purple-100 rounded-lg text-[#6900FD] group-hover:scale-110 transition-transform">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <span className="text-sm text-slate-600">
                        Suggest category: <strong className="text-slate-900 font-semibold">{suggestedCategory}</strong>
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-1 rounded-md">
                      Press Tab
                    </span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
                />
              </div>
            </div>
          </div>

          {/* Recurring toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-purple-100 text-[#6900FD] flex-shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700">Recurring transaction</p>
              {isRecurring && (
                <select
                  value={recurringFrequency}
                  onChange={e => setRecurringFrequency(e.target.value as RecurringFrequency)}
                  className="mt-1.5 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsRecurring(v => !v)}
              className={`relative w-10 h-6 rounded-full transition-colors duration-200 flex-shrink-0 ${isRecurring ? 'bg-[#6900FD]' : 'bg-slate-300'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${isRecurring ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
          </div>

          <div className="pt-2">
            <Button type="submit" className="w-full bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-xl py-6 text-base font-medium shadow-lg shadow-purple-500/20">
              Save Transaction
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}