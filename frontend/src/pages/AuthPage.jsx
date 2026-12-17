/**
 * @file AuthPage.jsx
 * @description Login & Sign Up page with Consumer / Vendor role toggle.
 * Newly signed-up users proceed immediately to mandatory Profile Onboarding.
 */

import React, { useState } from 'react';
import { User, Briefcase, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import SolvagoLogo from '../assets/logo.png';
import { solvagoApi } from '../api/mockApi';

export default function AuthPage({ role, setRole, onAuthSuccess }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: 'jane.doe@example.com',
    password: 'password123',
  });

  const handleRoleSwitch = (selectedRole) => {
    setRole(selectedRole);
    setError('');
  };

  const handleModeSwitch = () => {
    const nextMode = authMode === 'login' ? 'signup' : 'login';
    setAuthMode(nextMode);
    setError('');
    if (nextMode === 'signup') {
      setFormData({ email: '', password: '' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        authMode === 'login'
          ? await solvagoApi.login(formData.email, formData.password, role)
          : await solvagoApi.signup({ ...formData, role });

      onAuthSuccess(user, authMode === 'signup');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white animate-fade-in">
      <div className="space-y-6 mt-4">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          {!logoError && SolvagoLogo ? (
            <img
              src={SolvagoLogo}
              alt="Solvago Logo"
              className="w-14 h-14 rounded-2xl object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-blue-600 to-teal-500 flex items-center justify-center text-white font-bold text-2xl shadow-md">
              S
            </div>
          )}
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Solvago</h1>
          <p className="text-xs text-slate-500 max-w-xs">
            {authMode === 'login'
              ? 'Welcome back! Sign in to manage your home services.'
              : 'Step 1 of 2: Create your login credentials, then complete your profile.'}
          </p>
        </div>

        {/* Account Type Switcher */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block text-center mb-2">
            Select Account Type
          </label>
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => handleRoleSwitch('consumer')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                role === 'consumer'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User size={15} /> Consumer
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('vendor')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                role === 'vendor'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Briefcase size={15} /> Vendor
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-xl text-white font-bold text-xs shadow-md transition-all mt-2 ${
              role === 'consumer'
                ? 'bg-blue-600 hover:bg-blue-700'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {loading
              ? 'Please wait...'
              : authMode === 'login'
              ? `Log In as ${role === 'consumer' ? 'Consumer' : 'Vendor'}`
              : 'Continue to Profile Setup'}
          </button>
        </form>
      </div>

      {/* Mode Switch Footer */}
      <div className="pt-4 border-t border-slate-100 text-center">
        <p className="text-xs text-slate-500">
          {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={handleModeSwitch}
            className={`font-bold hover:underline ${
              role === 'consumer' ? 'text-blue-600' : 'text-teal-600'
            }`}
          >
            {authMode === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  );
}