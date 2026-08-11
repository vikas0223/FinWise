import React, { useState, useEffect } from 'react';
import { X, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { useFinance, Transaction, RecurringFrequency } from '../context/FinanceContext';
import { useCurrency } from '../context/CurrencyContext';

interface EditTransactionModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

const EXPENSE_CATEGORIES = ['Food', 'Housing', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Other'];
const INCOME_CATEGORIES  = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'];

export function EditTransactionModal({ transaction, onClose }: EditTransactionModalProps) {
  const { editTransaction } = useFinance();
  const { currency } = useCurrency();

  const [type,               setType]               = useState<'income' | 'expense'>('expense');
  const [amount,             setAmount]             = useState('');
  const [category,           setCategory]           = useState('Food');
  const [description,        setDescription]        = useState('');
  const [date,               setDate]               = useState('');
  const [isRecurring,        setIsRecurring]        = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<RecurringFrequency>('monthly');

  /* Pre-fill whenever the target transaction changes */
  useEffect(() => {
    if (!transaction) return;
    setType(transaction.type);
    setAmount(String(transaction.amount));
    setCategory(transaction.category);
    setDescription(transaction.description);
    setDate(transaction.date);
    setIsRecurring(transaction.isRecurring ?? false);
    setRecurringFrequency(transaction.recurringFrequency ?? 'monthly');
  }, [transaction]);

  /* Keep category valid when type switches */
  useEffect(() => {
    const cats = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!cats.includes(category)) setCategory(cats[0]);
  }, [type, category]);

  if (!transaction) return null;

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;
    editTransaction(transaction.id, {
      type,
      amount: Number(amount),
      category,
      description: description || category,
      date,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Edit Transaction</h2>
            <p className="text-xs text-slate-400 mt-0.5">Update the details below</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-full text-slate-400 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Type toggle */}
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                type === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                type === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Income
            </button>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount ({currency.symbol})</label>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
              placeholder="0.00"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Transaction Name</label>
            <input
              type="text"
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
              placeholder="e.g. Grocery run"
            />
          </div>

          {/* Category + Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all"
              />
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

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="flex-1 rounded-xl py-6 border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-[2] bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-xl py-6 font-medium shadow-lg shadow-purple-500/20"
            >
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
