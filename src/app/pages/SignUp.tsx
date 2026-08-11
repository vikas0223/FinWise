import React, { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth, supabase } from '../context/AuthContext';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

import imgBlur from "figma:asset/1048b2c618cbdb30c98c6fb12e67b614e26f1c16.png";
import imgBlur1 from "figma:asset/82520e5a7aa1ca23d2107d6b254ffb91e18d2bbe.png";
import imgBlur2 from "figma:asset/1ebaa82ae7a0dff5664e47a9aafe40423a6b8a61.png";
import imgWallet from "figma:asset/6703a08a8c3f1cbec1c8eab52078ad3f3862ad8d.png";

export function SignUp() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { session } = useAuth();

  // Redirect if already logged in
  if (session) {
    return <Navigate to="/" replace />;
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name) return;
    
    setLoading(true);

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6fbd7e3b/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed');
      }

      // Automatically log the user in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      // Navigate to root — ProtectedRoute will redirect to /currency-setup for new users
      navigate('/');
    } catch (error: any) {
      toast.error(`Signup error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#e3e7f9] relative flex items-center justify-center overflow-hidden p-4">
      {/* Background elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute h-full w-full" style={{ backgroundImage: "linear-gradient(163.482deg, rgb(15, 23, 42) 40.671%, rgb(105, 0, 253) 98.32%)" }} />
        
        {/* Blurs */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-full pointer-events-none opacity-50 mix-blend-screen flex items-center justify-center">
           <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-[150%] blur-[100px]" src={imgBlur} />
           <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-[150%] blur-[100px]" src={imgBlur1} />
           <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-[150%] blur-[100px]" src={imgBlur2} />
        </div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-[500px] flex flex-col items-center">
        {/* Logo/Text */}
        <div className="mb-8 text-center hidden md:block">
          <h1 className="text-4xl font-extrabold text-white mb-2">FinWise</h1>
          <p className="text-xl text-white/80">Your Journey to Financial Wellness Starts Here</p>
        </div>

        {/* Card */}
        <div className="bg-white w-full rounded-[19px] shadow-2xl p-8 md:p-12">
          <div className="flex flex-col items-center mb-8">
            <div className="relative w-16 h-16 mb-6">
              <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 65 64">
                <ellipse cx="32.5" cy="32" fill="url(#paint0_linear_3_123)" id="Ellipse 1" rx="32.5" ry="32" />
                <defs>
                  <linearGradient gradientUnits="userSpaceOnUse" id="paint0_linear_3_123" x1="11.4706" x2="40.2089" y1="2.66667" y2="72.6557">
                    <stop offset="0.360781" stopColor="#0F172A" />
                    <stop offset="1" stopColor="#6900FD" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-[20%]">
                <img alt="Wallet" className="w-full h-full object-contain pointer-events-none" src={imgWallet} />
              </div>
            </div>
            <h2 className="text-3xl font-semibold text-black text-center mb-2">Create Account</h2>
            <p className="text-[#64748b] text-[18px] text-center">Join FinWise today</p>
          </div>

          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-[18px] font-semibold text-black mb-2">Full Name</label>
              <div className="relative border border-[#e2e8f0] rounded-[5px] flex items-center px-[20px] py-[14px]">
                <input 
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full bg-transparent border-none outline-none text-[16px] text-slate-800 placeholder:text-[#a2a2a2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[18px] font-semibold text-black mb-2">Email</label>
              <div className="relative border border-[#e2e8f0] rounded-[5px] flex items-center px-[20px] py-[14px]">
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full bg-transparent border-none outline-none text-[16px] text-slate-800 placeholder:text-[#a2a2a2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[18px] font-semibold text-black mb-2">Password</label>
              <div className="relative border border-[#e2e8f0] rounded-[5px] flex items-center px-[20px] py-[14px]">
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Create a Password"
                  required
                  className="w-full bg-transparent border-none outline-none text-[16px] text-slate-800 placeholder:text-[#a2a2a2]"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#0f172a] text-white font-bold text-[16px] py-[14px] rounded-[7px] mt-6 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Sign up'}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center space-y-4">
            <div className="flex items-center gap-1 text-[18px]">
              <span className="text-[#64749a]">Already have an account?</span>
              <Link to="/signin" className="text-[#0f172a] hover:underline font-medium">Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}