import React, { useState } from 'react';
import { X, Lock, UserPlus, LogIn, Sparkles } from 'lucide-react';
import { getTrainerAvatarUrl } from '../utils/sprites';

export const TRAINER_AVATARS = [
  'red', 'blue', 'leaf', 'ethan', 'lyra', 'brendan', 'may', 'lucas', 'dawn',
  'hilbert', 'hilda', 'nate', 'rosa', 'calem', 'serena', 'elena', 'victor',
  'gloria', 'cynthia', 'steven', 'leon', 'n', 'marnie', 'nemona', 'arven',
  'penny', 'lance', 'giovanni', 'wallace', 'iris', 'diantha', 'alder',
];

export default function AuthModal({ onClose, onAuthSuccess, currentAvatar, onSelectAvatar, currentUser }) {
  const [mode, setMode] = useState('register'); // 'register' | 'login'
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatar, setAvatar] = useState(currentAvatar || 'red');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !password) {
      setError('Please enter your trainer name and password.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), password, confirmPassword, avatar }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        onAuthSuccess(data.user);
        onClose();
      }
    } catch {
      setError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-[#161e2e] border border-[#9cb0c7] dark:border-[#334155] rounded-xl shadow-2xl w-full max-w-lg overflow-hidden text-[#1a2230] dark:text-slate-100">
        <div className="px-4 py-3 bg-gradient-to-r from-[#1d3f72] to-[#2c5aa0] text-white flex items-center justify-between">
          <div className="font-bold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            Champions Arena — Trainer Account & Avatar
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/20 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-[#0f1623] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1e293b] text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Register
            </button>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1e293b] text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            <div>
              <label className="block text-[11px] font-bold mb-1">Trainer Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. metros or your trainer name..."
                maxLength={20}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0f1623] border border-[#b6c4d4] dark:border-[#334155] rounded outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0f1623] border border-[#b6c4d4] dark:border-[#334155] rounded outline-none focus:border-blue-500"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] font-bold mb-1">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password..."
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0f1623] border border-[#b6c4d4] dark:border-[#334155] rounded outline-none focus:border-blue-500"
                  />
                </div>
              )}
            </div>

            {/* Trainer Avatar Picker */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold">Choose Trainer Avatar (Showdown Sprites)</label>
                <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 capitalize">{avatar}</span>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-40 overflow-y-auto p-2 rounded border border-[#c5d2e3] dark:border-[#334155] bg-slate-50 dark:bg-[#0f1623]">
                {TRAINER_AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => {
                      setAvatar(av);
                      if (onSelectAvatar) onSelectAvatar(av);
                    }}
                    title={av}
                    className={`p-1 rounded border flex items-center justify-center cursor-pointer transition-all ${
                      avatar === av
                        ? 'bg-blue-100 dark:bg-blue-900/50 border-blue-500 ring-2 ring-blue-400'
                        : 'bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <img
                      src={getTrainerAvatarUrl(av)}
                      alt={av}
                      className="w-10 h-10 object-contain"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 rounded">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Lock className="w-3 h-3" /> League Owner: <strong>metros</strong>
              </span>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
