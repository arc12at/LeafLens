// Profile.jsx — User profile, account info, and logout

import React, { useState } from 'react';
import { UserCircle, LogOut, Bell, Moon, Wifi, Shield, ChevronRight, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import supabase from '../supabaseClient';

// ─── Settings toggle item ─────────────────────────────────────────────────────
function SettingToggle({ icon: Icon, label, sub, defaultOn = false }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-800 last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-gray-800 flex items-center justify-center">
          <Icon size={15} className="text-gray-400" />
        </div>
        <div>
          <p className="text-white text-sm font-medium">{label}</p>
          {sub && <p className="text-gray-600 text-xs mt-0.5">{sub}</p>}
        </div>
      </div>
      {/* Toggle switch */}
      <button
        onClick={() => setOn(!on)}
        className={`w-11 h-6 rounded-full transition-colors duration-200 relative
                    ${on ? 'bg-green-500' : 'bg-gray-700'}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow
                          transition-transform duration-200
                          ${on ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

// ─── Info row ─────────────────────────────────────────────────────────────────
function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-800 last:border-0">
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="text-gray-300 text-sm font-medium">{value}</span>
    </div>
  );
}

// ─── Main Profile Component ───────────────────────────────────────────────────
function Profile() {
  const { user } = useAuth();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    // AuthContext detects signout → App.js redirects to Login automatically
  };

  return (
    <div className="h-full overflow-y-auto bg-gray-950 p-6">

      {/* ── Header ── */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Profile</h1>
        <p className="text-gray-400 text-sm mt-0.5">Account & app settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── Left column ── */}
        <div className="flex flex-col gap-4">

          {/* User card */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-green-500/20 border border-green-500/30
                            flex items-center justify-center shrink-0">
              <UserCircle size={32} className="text-green-400" />
            </div>
            <div className="overflow-hidden">
              <p className="text-white font-semibold text-lg truncate">
                {user?.email?.split('@')[0] ?? 'Farmer'}
              </p>
              <p className="text-gray-500 text-sm truncate">{user?.email}</p>
              <span className="text-xs bg-green-500/20 text-green-300 px-2 py-0.5
                               rounded-full mt-1 inline-block">
                Active Account
              </span>
            </div>
          </div>

          {/* Account info */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-2">Account Info</h3>
            <InfoRow label="User ID"    value={user?.id?.slice(0, 8) + '...' ?? '—'} />
            <InfoRow label="Provider"   value="Email" />
            <InfoRow label="Joined"     value={user?.created_at
              ? new Date(user.created_at).toLocaleDateString()
              : '—'} />
            <InfoRow label="App Version" value="v1.0.0" />
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="w-full py-3.5 rounded-2xl border border-red-500/30 bg-red-500/10
                       text-red-400 hover:bg-red-500/20 transition-colors font-medium
                       flex items-center justify-center gap-2"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>

        {/* ── Right column ── */}
        <div className="flex flex-col gap-4">

          {/* App settings */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-1">App Settings</h3>
            <SettingToggle icon={Bell}   label="Notifications"  sub="Alert on critical sensor readings" defaultOn={true}  />
            <SettingToggle icon={Moon}   label="Dark Mode"      sub="Always on for best experience"     defaultOn={true}  />
            <SettingToggle icon={Wifi}   label="Demo Mode"      sub="Use mock data when MQTT offline"   defaultOn={true}  />
            <SettingToggle icon={Shield} label="Data Sync"      sub="Auto-save readings to Supabase"    defaultOn={false} />
          </div>

          {/* System info */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-2">System Status</h3>
            <InfoRow label="MQTT Broker"   value="🟡 Demo Mode"  />
            <InfoRow label="ML Model"      value="🟢 Ready"       />
            <InfoRow label="Supabase DB"   value="🟢 Connected"   />
            <InfoRow label="Weather API"   value="🟢 Active"      />
          </div>

          {/* About card */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5
                          flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center shrink-0">
              <Leaf size={18} className="text-white" />
            </div>
            <div>
              <p className="text-white font-medium text-sm">LeafLens Monitor</p>
              <p className="text-gray-500 text-xs">IoT + AI powered farm intelligence</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
