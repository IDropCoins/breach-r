'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { ShieldAlert, Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { login, isAuthenticated, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();

  // Clear errors when mounting
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-[#1E1035]">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-purple-900/40 blur-[120px] pointer-events-none animate-pulse duration-[8000ms]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-950/50 blur-[120px] pointer-events-none animate-pulse duration-[12000ms]" />

      {/* Main Glassmorphic Container */}
      <div className="relative z-10 w-full max-w-[450px] p-8 mx-4 glass-card bg-white/5 border-white/10 backdrop-blur-2xl rounded-3xl shadow-2xl flex flex-col items-center">
        {/* Shield Icon & Brand */}
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="p-3.5 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-2xl shadow-xl border border-white/20">
            <ShieldAlert size={36} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-wider text-white">
            BREACH-R
          </h1>
          <p className="text-xs text-purple-200/60 font-medium tracking-wide">
            Next Generation SIEM & SOC Platform
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="w-full p-4.5 mb-6 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-200 text-xs font-semibold animate-fade-in">
            <AlertCircle size={16} className="text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold tracking-wider text-purple-200/50 uppercase ml-1">
              Email Address
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-200/40" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@breach-r.io"
                className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-purple-400/50 focus:bg-white/10 text-white text-sm transition-all placeholder-white/20"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold tracking-wider text-purple-200/50 uppercase ml-1">
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-200/40" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-purple-400/50 focus:bg-white/10 text-white text-sm transition-all placeholder-white/20"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold tracking-wider uppercase rounded-2xl shadow-lg border border-white/10 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
          >
            {isLoading ? 'Authenticating...' : 'Sign In'}
            {!isLoading && <ArrowRight size={14} />}
          </button>
        </form>

        {/* Demo credentials help text */}
        <div className="mt-8 pt-6 border-t border-white/5 w-full flex flex-col items-center gap-2">
          <span className="text-[10px] font-bold tracking-wide text-purple-200/30 uppercase">
            Demo Credentials
          </span>
          <div className="flex flex-col gap-1 text-[10px] text-purple-200/50 font-mono text-center">
            <div>
              <span className="font-bold">Analyst:</span> analyst@breach-r.io / Analyst2026!
            </div>
            <div>
              <span className="font-bold">Admin:</span> admin@breach-r.io / BreachR2026!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
