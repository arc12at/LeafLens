// AuthContext.jsx — Tracks whether the user is logged in or not
// Any component in the app can read the current user from here

import React, { createContext, useContext, useEffect, useState } from 'react';
import supabase from '../supabaseClient';

// Create the context (like a global variable accessible everywhere)
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);  // current logged-in user
  const [loading, setLoading] = useState(true);  // still checking? show nothing

  useEffect(() => {
    // Check if user is already logged in when app loads
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for login / logout events
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — use this in any component to get current user
export function useAuth() {
  return useContext(AuthContext);
}