// History.jsx — Shows THIS user's own scan history from Supabase

import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Thermometer, Droplets, Wind, Sprout, ShieldCheck, CheckCircle, AlertTriangle, Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import supabase from '../supabaseClient';

// ─── Mock sensor chart data ───────────────────────────────────────────────────
const generateHistory = () => {
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  return days.map((day) => ({
    day,
    temperature:   parseFloat((24 + Math.random()*12).toFixed(1)),
    humidity:      parseFloat((50 + Math.random()*35).toFixed(1)),
    aqi:           parseFloat((70 + Math.random()*100).toFixed(0)),
    soil_moisture: parseFloat((30 + Math.random()*50).toFixed(1)),
  }));
};

const charts = [
  { key:'temperature',   label:'Temperature (°C)', color:'#f97316', icon:Thermometer },
  { key:'humidity',      label:'Humidity (%)',      color:'#38bdf8', icon:Droplets    },
  { key:'aqi',           label:'Air Quality (AQI)', color:'#a78bfa', icon:Wind        },
  { key:'soil_moisture', label:'Soil Moisture (%)', color:'#4ade80', icon:Sprout      },
];

const scanStyles = {
  healthy: { text:'text-green-400',  badge:'bg-green-500/20 text-green-300',  icon:CheckCircle  },
  low:     { text:'text-yellow-400', badge:'bg-yellow-500/20 text-yellow-300',icon:AlertTriangle },
  medium:  { text:'text-orange-400', badge:'bg-orange-500/20 text-orange-300',icon:AlertTriangle },
  high:    { text:'text-red-400',    badge:'bg-red-500/20 text-red-300',      icon:AlertTriangle },
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm">
        <p className="text-gray-400 mb-1">{label}</p>
        <p className="text-white font-semibold">{payload[0].value}</p>
      </div>
    );
  }
  return null;
};

function History() {
  const { user }                      = useAuth(); // ← current logged-in user
  const [historyData]                 = useState(generateHistory());
  const [activeChart, setActiveChart] = useState('temperature');
  const [scanHistory, setScanHistory] = useState([]);   // from Supabase
  const [loadingScans, setLoadingScans] = useState(true);

  // ── Fetch ONLY this user's scans from Supabase ────────────────────────────
  useEffect(() => {
    const fetchUserScans = async () => {
      if (!user) return;
      setLoadingScans(true);
      try {
        const { data, error } = await supabase
          .from('crop_scans')
          .select('*')
          .eq('user_id', user.id)      // ← only THIS user's scans
          .order('created_at', { ascending: false }) // newest first
          .limit(20);                  // max 20 scans shown

        if (error) throw error;
        setScanHistory(data || []);
      } catch (err) {
        console.error('Failed to load scan history:', err);
      }
      setLoadingScans(false);
    };

    fetchUserScans();
  }, [user]); // re-fetch whenever user changes

  const activeConfig = charts.find((c) => c.key === activeChart);

  return (
    <div className="h-full overflow-y-auto bg-gray-950 p-6">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">History</h1>
        <p className="text-gray-400 text-sm mt-0.5">
          Your personal sensor data & disease scan history
        </p>
      </div>

      {/* Chart selector */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {charts.map(({ key, label, icon:Icon, color }) => (
          <button key={key} onClick={() => setActiveChart(key)}
            style={activeChart===key ? { borderColor:color, color } : {}}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium
                        border transition-all duration-200
                        ${activeChart===key ? 'bg-gray-800' : 'border-gray-800 text-gray-500 hover:text-gray-300 hover:border-gray-600'}`}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Line chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-6">
        <h2 className="text-white font-semibold mb-4">{activeConfig.label} — Last 7 Days</h2>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={historyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="day" tick={{ fill:'#6b7280', fontSize:12 }} axisLine={{ stroke:'#374151' }} tickLine={false} />
            <YAxis tick={{ fill:'#6b7280', fontSize:12 }} axisLine={{ stroke:'#374151' }} tickLine={false} width={35} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey={activeChart} stroke={activeConfig.color}
              strokeWidth={2.5} dot={{ fill:activeConfig.color, r:4, strokeWidth:0 }}
              activeDot={{ r:6, strokeWidth:0 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* User's personal scan history */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={14} />
            Your LeafLens Scans
          </h2>
          {/* Total count badge */}
          {!loadingScans && (
            <span className="text-xs bg-gray-800 text-gray-400 px-2.5 py-1 rounded-full">
              {scanHistory.length} scan{scanHistory.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Loading state */}
        {loadingScans && (
          <div className="flex items-center justify-center py-12 gap-2">
            <Loader size={18} className="text-green-400 animate-spin" />
            <p className="text-gray-500 text-sm">Loading your scans...</p>
          </div>
        )}

        {/* Empty state — no scans yet */}
        {!loadingScans && scanHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 gap-3
                          bg-gray-900/50 rounded-2xl border border-gray-800">
            <ShieldCheck size={28} className="text-gray-700" />
            <p className="text-gray-500 text-sm">No scans yet</p>
            <p className="text-gray-700 text-xs">Go to CropSense and analyze a leaf image</p>
          </div>
        )}

        {/* Scan list — only this user's scans */}
        {!loadingScans && scanHistory.length > 0 && (
          <div className="flex flex-col gap-3">
            {scanHistory.map((scan) => {
              const style    = scanStyles[scan.status] ?? scanStyles.medium;
              const ScanIcon = style.icon;
              return (
                <div key={scan.id}
                  className="bg-gray-900 border border-gray-800 rounded-2xl px-5 py-4
                             flex items-center justify-between gap-4">
                  {/* Left: icon + name + date */}
                  <div className="flex items-center gap-3">
                    <ScanIcon size={18} className={style.text} />
                    <div>
                      <p className="text-white text-sm font-medium">{scan.disease}</p>
                      <p className="text-gray-600 text-xs mt-0.5">
                        {new Date(scan.created_at).toLocaleDateString('en-IN', {
                          day:'numeric', month:'short', year:'numeric',
                          hour:'2-digit', minute:'2-digit'
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Right: confidence + severity */}
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-gray-400 text-xs">{scan.confidence}% confidence</span>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${style.badge}`}>
                      {scan.severity==='None' ? 'Healthy' : scan.severity}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                      ${scan.crop==='Tomato'
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-purple-500/20 text-purple-300'}`}>
                      {scan.crop==='Tomato' ? '🍅' : '🍇'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default History;
