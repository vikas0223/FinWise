import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Target, Wallet } from 'lucide-react';

export function Setup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [budget, setBudget] = useState('');
  const [goal, setGoal] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Here we would typically save this to the user's profile in Supabase or global state
    // For now, we simulate a brief loading state and navigate to the dashboard
    setTimeout(() => {
      setLoading(false);
      // Mark user as new so the dashboard auto-starts the onboarding tour
      localStorage.setItem('finwise_is_new_user', 'true');
      navigate('/');
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-50 relative flex items-center justify-center overflow-hidden p-6">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-purple-100/50 to-transparent pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-200/20 rounded-full blur-3xl pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-8 md:p-10 relative z-10"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">
            Welcome{user?.user_metadata?.name ? `, ${user.user_metadata.name.split(' ')[0]}` : ''}!
          </h1>
          <p className="text-slate-500 text-lg">
            Let's set up your financial profile.
          </p>
        </div>

        <form onSubmit={handleContinue} className="space-y-8">
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-purple-500" />
              Monthly Budget
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
              <input 
                type="number" 
                value={budget}
                onChange={e => setBudget(e.target.value)}
                placeholder="e.g. 3000"
                required
                className="w-full pl-8 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-400 focus:ring-4 focus:ring-purple-500/10 transition-all text-slate-900 text-lg"
              />
            </div>
            <p className="text-xs text-slate-400">How much do you plan to spend this month?</p>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-500" />
              Primary Goal
            </label>
            <input 
              type="text" 
              value={goal}
              onChange={e => setGoal(e.target.value)}
              placeholder="e.g. Save for a vacation"
              required
              className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-purple-400 focus:ring-4 focus:ring-purple-500/10 transition-all text-slate-900 text-lg"
            />
            <p className="text-xs text-slate-400">What are you saving up for?</p>
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#6900FD] hover:bg-[#5B00DB] text-white rounded-full py-7 text-lg font-medium shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.02] mt-4"
          >
            {loading ? 'Setting up...' : 'Continue to Dashboard'}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}