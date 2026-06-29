import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './Toast';
import { X, Lock, Mail, User as UserIcon } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login } = useAuth();
  const { toast } = useToast();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password || (isRegister && !name)) {
      toast('Please fill out all required fields', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const bodyPayload = isRegister ? { name, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      if (res.ok) {
        const data = await res.json();
        login(data.token, data.user);
        toast(isRegister ? 'Account created successfully!' : `Welcome back, ${data.user.name}!`, 'success');
        onClose();
        // Reset
        setName('');
        setEmail('');
        setPassword('');
      } else {
        const errData = await res.json();
        toast(errData.error || 'Authentication failed', 'error');
      }
    } catch (err) {
      toast('Network connection error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop panel */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm cursor-pointer" onClick={onClose}></div>

      {/* Modal Card */}
      <div className="relative w-full max-w-md rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 sm:p-8 shadow-2xl z-10 animate-fade-in transition-colors">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2 mb-6">
          <h2 className="font-sans font-extrabold text-2xl text-slate-900 dark:text-slate-100">
            {isRegister ? 'Create an Account' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-slate-450 dark:text-slate-400">
            {isRegister ? 'Join InterBlog to comment, write, and bookmarks articles.' : 'Sign in to access personalized blog features.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-500 block pl-0.5">Your Full Name</span>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Alex Rivera"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <UserIcon className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 block pl-0.5">Email Address</span>
            <div className="relative">
              <input
                type="email"
                placeholder="alex@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 block pl-0.5">Password</span>
            <div className="relative">
              <input
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-505 cursor-pointer disabled:opacity-45"
          >
            {submitting ? 'Authenticating credentials...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="h-px bg-slate-100 dark:bg-slate-900 my-5"></div>

        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setName('');
            setEmail('');
            setPassword('');
          }}
          className="w-full text-xs font-semibold text-center text-slate-500 hover:text-indigo-600 transition-colors"
        >
          {isRegister ? 'Already registered? Sign in here' : 'New to corporate tutorials? Create account'}
        </button>
      </div>
    </div>
  );
}
