import React from 'react';
import { motion } from 'motion/react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';

export function Onboarding() {
  const { session, loading } = useAuth();

  // Redirect to dashboard if already logged in
  if (!loading && session) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#0B0B13] relative flex flex-col items-center justify-center overflow-hidden">
      {/* Background Animated Blurs */}
      <motion.div
        className="absolute top-[-20%] right-[-10%] w-[60vw] h-[60vw] max-w-[800px] max-h-[800px] rounded-full bg-[#BA43CE] blur-[150px] opacity-30 mix-blend-screen pointer-events-none"
        animate={{
          x: [0, -40, 0],
          y: [0, 40, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[-20%] left-[-10%] w-[70vw] h-[70vw] max-w-[900px] max-h-[900px] rounded-full bg-[#3b82f6] blur-[160px] opacity-20 mix-blend-screen pointer-events-none"
        animate={{
          x: [0, 50, 0],
          y: [0, -50, 0],
          scale: [1, 1.15, 1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      />
      <motion.div
        className="absolute top-[20%] left-[20%] w-[40vw] h-[40vw] max-w-[600px] max-h-[600px] rounded-full bg-[#6900FD] blur-[130px] opacity-25 mix-blend-screen pointer-events-none"
        animate={{
          x: [0, 30, -30, 0],
          y: [0, -30, 30, 0],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center w-full px-6 text-center mt-[-10vh]">
        {/* Logo and Title Container */}
        <div className="flex items-center justify-center mb-6 h-20">
          <motion.div
            initial={{ scale: 0.3, rotate: -30, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex-shrink-0 flex items-center justify-center z-20"
          >
            <svg width="44" height="44" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 0H36V16H20V0Z" fill="#BA43CE" />
              <path d="M20 20H36V36H20V20Z" fill="#BA43CE" />
              <path d="M0 0H16V36H0V0Z" fill="#BA43CE" />
            </svg>
          </motion.div>

          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.8, ease: "easeInOut" }}
            className="overflow-hidden flex items-center ml-1 z-10"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              transition={{ delay: 1.1, duration: 0.6, ease: "easeOut" }}
              className="px-2"
            >
              <h1 className="text-[52px] md:text-6xl font-extrabold text-white tracking-tight whitespace-nowrap pb-1">
                FinWise
              </h1>
            </motion.div>
          </motion.div>
        </div>

        {/* Tagline */}
        <div className="h-10 mb-12">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6, duration: 0.8, ease: "easeOut" }}
            className="text-[17px] md:text-xl text-slate-300/80 max-w-md font-medium tracking-wide"
          >
            Your Journey to Financial Wellness Starts Here.
          </motion.p>
        </div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.2, duration: 0.8, ease: "easeOut" }}
          className="flex flex-col items-center w-full max-w-[320px] gap-6"
        >
          <Link to="/signup" className="w-full group">
            <Button className="w-full bg-[#BA43CE] hover:bg-[#a532b8] text-white text-lg py-7 rounded-full shadow-[0_8px_32px_-8px_rgba(186,67,206,0.6)] transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-[0_8px_40px_-4px_rgba(186,67,206,0.7)] font-semibold tracking-wide">
              Get Started
            </Button>
          </Link>
          
          <div className="flex items-center gap-2 text-[15px] text-slate-400">
            <span>Already have an account?</span>
            <Link to="/signin" className="text-white font-semibold hover:text-[#BA43CE] transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-[1px] after:bg-white after:origin-bottom-right after:scale-x-0 hover:after:origin-bottom-left hover:after:scale-x-100 after:transition-transform after:duration-300">
              Log in
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
