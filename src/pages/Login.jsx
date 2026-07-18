// Login.jsx — Login and Signup form
// Switches between login and signup mode with one toggle

import React, { useState } from 'react';
import { Leaf } from 'lucide-react';
import supabase from '../supabaseClient';

function Login() {
  const [isSignup, setIsSignup]   = useState(false); // toggle login vs signup
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [error, setError]         = useState('');
  const [message, setMessage]     = useState('');
  const [loading, setLoading]     = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();  // stop page from refreshing
    setError('');
    setMessage('');
    setLoading(true);

    if (isSignup) {
      // Create new account
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else setMessage('Account created! Check your email to confirm, then log in.');
    } else {
      // Log into existing account
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      // On success, AuthContext auto-detects login and App.js will redirect
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Logo + Title */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="w-14 h-14 rounded-2xl bg-green-500 flex items-center justify-center shadow-lg shadow-green-500/30">
            <Leaf size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">LeafLens</h1>
          <p className="text-gray-400 text-sm">Intelligent farming at your fingertips</p>
        </div>

        {/* Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
          <h2 className="text-xl font-semibold text-white mb-6">
            {isSignup ? 'Create an account' : 'Welcome back'}
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Email input */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3
                           text-white placeholder-gray-600 focus:outline-none
                           focus:border-green-500 transition-colors"
              />
            </div>

            {/* Password input */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-400">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3
                           text-white placeholder-gray-600 focus:outline-none
                           focus:border-green-500 transition-colors"
              />
            </div>

            {/* Error message */}
            {error && (
              <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20
                            rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            {/* Success message */}
            {message && (
              <p className="text-green-400 text-sm bg-green-500/10 border border-green-500/20
                            rounded-xl px-4 py-3">
                {message}
              </p>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="bg-green-500 hover:bg-green-400 disabled:bg-green-800
                         text-white font-semibold py-3 rounded-xl transition-colors mt-2"
            >
              {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Log In'}
            </button>

          </form>

          {/* Toggle between login and signup */}
          <p className="text-center text-gray-500 text-sm mt-6">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}
            <button
              onClick={() => { setIsSignup(!isSignup); setError(''); setMessage(''); }}
              className="text-green-400 hover:text-green-300 ml-1 font-medium"
            >
              {isSignup ? 'Log in' : 'Sign up'}
            </button>
          </p>

        </div>
      </div>
    </div>
  );
}

export default Login;
