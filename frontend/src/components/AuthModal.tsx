import React, { useEffect, useState } from 'react';
import { Building2, Lock, Mail, Phone, Shield, User, UserPlus, X } from 'lucide-react';
import type { SessionUser } from '../types';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { PlfsBrandMark } from './Navbar';

interface AuthPanelProps {
  onSuccess?: (user: SessionUser) => void;
  onClose?: () => void;
  initialMode?: 'login' | 'register' | 'agent' | 'admin';
  navigate: (path: string) => void;
}

export function AuthPanel({
  onSuccess,
  onClose,
  initialMode = 'login',
  navigate,
}: AuthPanelProps) {
  const { setUser, notify } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'agent' | 'admin'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  // Customer Signup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');

  // Agent Signup fields
  const [agencyName, setAgencyName] = useState('');
  const [reraNumber, setReraNumber] = useState('');

  // Admin fields
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (mode === 'admin') {
      apiRequest<{ isConfigured: boolean }>('/api/auth/admin-status')
        .then((res) => setAdminConfigured(res.isConfigured))
        .catch(() => setAdminConfigured(true));
    }
  }, [mode]);

  const finishAuth = (user: SessionUser, msg: string) => {
    setUser(user);
    notify(msg);
    onSuccess?.(user);
    onClose?.();
    if (user.role === 'admin') navigate('/dashboard/admin');
    else if (user.role === 'agent') navigate('/dashboard/agent');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        user: {
          id: string;
          name: string;
          email: string;
          role: 'user' | 'agent' | 'admin';
        };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: identifier.trim().toLowerCase(),
          password,
        }),
      });

      // Backend uses role "user"; frontend uses "customer".
      const sessionUser = {
        ...res.user,
        role: res.user.role === 'user' ? 'customer' : res.user.role,
      } as SessionUser;

      finishAuth(sessionUser, `Welcome back, ${sessionUser.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: 'customer' | 'agent') => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      finishAuth(res.user, `Signed in as demo ${role} (${res.user.name})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password, city }),
      });
      finishAuth(res.user, 'Account created! You received 2 free contact unlock credits.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAgentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/auth/agent-register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          agencyName,
          reraNumber,
          city,
        }),
      });
      finishAuth(res.user, 'Agent account submitted! Pending Admin approval.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = adminConfigured ? '/api/auth/admin-login' : '/api/auth/admin-claim';
      const res = await apiRequest<{ user: SessionUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode: adminPasscode }),
      });
      finishAuth(
        res.user,
        adminConfigured ? 'Signed in to Admin Console' : 'Admin passcode saved and signed in'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 sm:p-8 w-full max-w-md mx-auto shadow-2xl border border-neutral-200 relative">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="text-center mb-5">
        <div className="flex justify-center mb-2">
          <PlfsBrandMark />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#0B4F28]">
          {mode === 'login'
            ? 'Login'
            : mode === 'register'
              ? 'Customer Register'
              : mode === 'agent'
                ? 'Agent Registration'
                : 'Admin Console'}
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Your journey to verified Mumbai property begins here
        </p>
      </div>

      {/* Mode Switcher Tabs matching Figma Modal */}
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-[#0B4F28] text-white border-[#0B4F28]'
              : 'bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-50'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Login</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-[#0B4F28] text-white border-[#0B4F28]'
              : 'bg-white text-neutral-800 border-neutral-300 hover:bg-neutral-50'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Register</span>
        </button>
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-neutral-600 mb-5 pb-3 border-b border-neutral-100">
        <button
          type="button"
          onClick={() => {
            setMode('agent');
            setError('');
          }}
          className={`hover:text-[#0B4F28] cursor-pointer ${
            mode === 'agent' ? 'text-[#0B4F28] font-semibold underline' : ''
          }`}
        >
          Agent Sign Up
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => {
            setMode('admin');
            setError('');
          }}
          className={`hover:text-[#0B4F28] cursor-pointer ${
            mode === 'admin' ? 'text-[#0B4F28] font-semibold underline' : ''
          }`}
        >
          Admin Access
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="auth-identifier" className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your email address"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-neutral-300 text-[#0B4F28] focus:ring-[#0B4F28]"
              />
              <span>Remember Me</span>
            </label>
            <button
              type="button"
              onClick={() => notify('Use Demo Customer / Demo Agent below or register a new account.', 'info')}
              className="text-[#0B4F28] hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>

          <div className="pt-3 border-t border-neutral-100 space-y-2">
            <p className="text-[11px] text-center text-neutral-500">Quick Preview Sign-In</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('customer')}
                className="py-2 px-2.5 rounded-md border border-neutral-200 bg-[#F3F9F6] hover:bg-[#E8F5EE] text-[#0B4F28] text-xs font-medium cursor-pointer"
              >
                Demo Customer
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('agent')}
                className="py-2 px-2.5 rounded-md border border-neutral-200 bg-[#F3F9F6] hover:bg-[#E8F5EE] text-[#0B4F28] text-xs font-medium cursor-pointer"
              >
                Demo Agent
              </button>
            </div>
          </div>
        </form>
      )}

      {mode === 'register' && (
        <form onSubmit={handleCustomerRegister} className="space-y-3">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-neutral-800 mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-neutral-800 mb-1">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-neutral-800 mb-1">
                Mobile Number
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 00000"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-neutral-800 mb-1">
              Password (min 6 chars)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>
      )}

      {mode === 'agent' && (
        <form onSubmit={handleAgentRegister} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ag-name" className="block text-xs font-semibold text-neutral-800 mb-1">
                Agent Name
              </label>
              <input
                id="ag-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
            <div>
              <label htmlFor="ag-phone" className="block text-xs font-semibold text-neutral-800 mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  id="ag-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full pl-8 pr-2.5 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
                />
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="ag-email" className="block text-xs font-semibold text-neutral-800 mb-1">
              Work Email
            </label>
            <input
              id="ag-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@agency.com"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ag-agency" className="block text-xs font-semibold text-neutral-800 mb-1">
                Agency Name
              </label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  id="ag-agency"
                  type="text"
                  required
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Realty Firm"
                  className="w-full pl-8 pr-2.5 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ag-rera" className="block text-xs font-semibold text-neutral-800 mb-1">
                MahaRERA ID
              </label>
              <input
                id="ag-rera"
                type="text"
                required
                value={reraNumber}
                onChange={(e) => setReraNumber(e.target.value)}
                placeholder="A518000..."
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ag-city" className="block text-xs font-semibold text-neutral-800 mb-1">
                Operating City
              </label>
              <input
                id="ag-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
            <div>
              <label htmlFor="ag-pass" className="block text-xs font-semibold text-neutral-800 mb-1">
                Password
              </label>
              <input
                id="ag-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 chars"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
              />
            </div>
          </div>
          <p className="text-[11px] text-neutral-500">
            Agent accounts require Admin approval before publishing new properties.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Submitting...' : 'Register as Agent'}
          </button>
        </form>
      )}

      {mode === 'admin' && (
        <form onSubmit={handleAdminAuth} className="space-y-4">
          <div className="rounded-md bg-[#F3F9F6] border border-[#0B4F28]/20 p-3 text-xs text-neutral-700 flex gap-2.5">
            <Shield className="w-4 h-4 text-[#0B4F28] shrink-0 mt-0.5" />
            <p>
              {adminConfigured === false
                ? 'First-run Admin Setup: choose an administrator passcode (min 8 characters) to secure the Admin Console.'
                : 'Enter the administrator passcode to access property, agent approval, customer, and subscription management.'}
            </p>
          </div>
          <div>
            <label htmlFor="admin-passcode" className="block text-xs font-semibold text-neutral-800 mb-1.5">
              {adminConfigured === false ? 'Create Admin Passcode' : 'Administrator Passcode'}
            </label>
            <input
              id="admin-passcode"
              type="password"
              required
              minLength={8}
              value={adminPasscode}
              onChange={(e) => setAdminPasscode(e.target.value)}
              placeholder="Enter passcode (min 8 characters)"
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'Verifying...'
              : adminConfigured === false
                ? 'Set Up & Open Admin Console'
                : 'Sign In to Admin Console'}
          </button>
        </form>
      )}
    </div>
  );
}

export function AuthModal({ navigate }: { navigate: (path: string) => void }) {
  const { authModalOpen, authModalMode, closeAuthModal } = useAuth();
  if (!authModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PLFS Properties Authentication"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <AuthPanel
        initialMode={authModalMode}
        onClose={closeAuthModal}
        navigate={navigate}
      />
    </div>
  );
}
