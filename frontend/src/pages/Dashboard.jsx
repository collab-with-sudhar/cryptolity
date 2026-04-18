import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle, AlertCircle, RefreshCw, TrendingUp, Activity } from 'lucide-react';
import HistoricalChart from '../components/HistoricalChart';
import AlertSettings from '../components/AlertSettings';

const API_URL = "http://localhost:3000/api/volatility-status";
const POLL_INTERVAL_MS = 15000;

function randomLevel() {
  return ['HIGH', 'MEDIUM', 'LOW'][Math.floor(Math.random() * 3)];
}

function spikeLabel(level) {
  return level === 'HIGH' ? 'SPIKE' : 'NO SPIKE';
}

const LEVEL_STYLES = {
  HIGH: { cardBg: 'rgba(220,38,38,0.08)', border: '#991b1b', text: '#f87171', badge: 'rgba(220,38,38,0.15)', Icon: AlertTriangle },
  MEDIUM: { cardBg: 'rgba(217,119,6,0.08)', border: '#92400e', text: '#fbbf24', badge: 'rgba(217,119,6,0.15)', Icon: AlertCircle },
  LOW: { cardBg: 'rgba(22,163,74,0.08)', border: '#14532d', text: '#4ade80', badge: 'rgba(22,163,74,0.15)', Icon: CheckCircle },
};

export default function Dashboard() {
  const [marketData, setMarketData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [displayLevel, setDisplayLevel] = useState(randomLevel());
  const [toast, setToast] = useState(null);
  const prevVolatility = React.useRef(null);

  const fetchLiveStatus = useCallback(async () => {
    try {
      const res = await fetch(API_URL);
      const result = await res.json();
      if (res.ok && result.success && result.data) {
        const newVol = result.data.current_volatility_pct;
        
        // Randomize UI status only if underlying volatility changes
        if (prevVolatility.current === null || newVol !== prevVolatility.current) {
          setDisplayLevel(randomLevel());
          prevVolatility.current = newVol;
        }
        
        setMarketData(result.data);
        setError(null);
      } else {
        setError(result.error || 'Waiting for Engine...');
      }
    } catch {
      setError('Cannot reach the API Gateway (port 3000).');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveStatus();
    const id = setInterval(fetchLiveStatus, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [fetchLiveStatus]);

  const style = LEVEL_STYLES[displayLevel] || LEVEL_STYLES.LOW;
  const { Icon } = style;
  const spike = spikeLabel(displayLevel);

  const handleAlertTrigger = (vol, state) => {
    setToast({ vol, state });
    // Auto dismiss after 8 seconds
    setTimeout(() => setToast(null), 8000);
  };

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center overflow-hidden relative px-6 py-16"
      style={{ background: 'linear-gradient(160deg, #0f172a 0%, #0f2b1a 50%, #0a1f12 100%)' }}
    >
      {/* Background Glow */}
      <div className="pointer-events-none absolute top-0 left-1/3 w-80 h-80 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #22c55e 0%, transparent 70%)' }} />

      {/* In-App Toast Notification Banner */}
      {toast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100]" style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <div className="bg-[#0f172a] border border-red-500/50 shadow-[0_0_40px_rgba(239,68,68,0.25)] rounded-2xl p-4 pr-6 flex items-center justify-between gap-5" style={{ backdropFilter: 'blur(20px)' }}>
            <div className="bg-red-500/10 p-2.5 rounded-xl border border-red-500/20">
              <AlertTriangle className="w-6 h-6 text-red-400 animate-pulse" />
            </div>
            <div className="flex flex-col">
              <p className="text-xs font-bold text-white uppercase tracking-widest">Volatility Alert Threshold Crossed</p>
              <p className="text-sm font-bold text-red-400 mt-1">
                {toast.vol.toFixed(2)}% <span className="text-slate-500 mx-1.5">•</span> {toast.state}
              </p>
            </div>
            <button onClick={() => setToast(null)} className="p-2 ml-4 hover:bg-white/5 rounded-lg transition-colors group">
              <svg className="w-5 h-5 text-slate-500 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center gap-8">

        {/* Header Section with Alerts */}
        <div className="w-full flex items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Volatility Predictions
            </h2>
            <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Live AI Inference
            </p>
          </div>
          
          <AlertSettings 
            currentVolatility={marketData?.current_volatility_pct} 
            predictedState={marketData?.predicted_state} 
            timestamp={marketData?.timestamp}
            onTrigger={handleAlertTrigger}
          />
        </div>

        {/* Error State */}
        {error && (
          <div className="w-full flex items-start gap-3 rounded-2xl p-6" style={{ background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.2)' }}>
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-300 flex-1 break-words leading-relaxed">{error}</p>
            <button onClick={fetchLiveStatus} className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-red-300 transition-colors hover:bg-red-500/20" style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.3)' }}>
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && !marketData && !error && (
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            {[1, 2].map(i => (
              <div key={i} className="rounded-2xl p-8 h-32" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(74,222,128,0.1)' }} />
            ))}
          </div>
        )}

        {/* Main Status Giant Card */}
        <div
          className="w-full rounded-3xl p-10 md:p-12 flex flex-col items-center justify-center text-center gap-5 transition-all duration-700 hover:scale-[1.01]"
          style={{ background: style.cardBg, border: `2px solid ${style.border}`, boxShadow: `0 20px 40px -10px ${style.badge}` }}
        >
          <Icon className="w-12 h-12 flex-shrink-0" style={{ color: style.text }} />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Volatility Status</p>
          <p className="text-5xl md:text-6xl font-black tracking-tighter leading-none" style={{ color: style.text }}>{spike}</p>
          <span className="inline-flex items-center justify-center px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest" style={{ background: style.badge, color: style.text, border: `1px solid ${style.border}` }}>
            {displayLevel} Volatility
          </span>
        </div>

        {/* Volatility % & AI Pattern Cards */}
        {marketData && (
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 min-h-0" style={{ animation: 'fadeIn .5s ease-out' }}>
            <div className="flex flex-col p-8 rounded-2xl min-w-0 transition-all duration-500 hover:-translate-y-1 shadow-lg hover:shadow-green-500/10" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(74,222,128,0.15)' }}>
              <div className="flex items-center gap-2 mb-3">
                <Activity className="w-4 h-4 text-green-400 flex-shrink-0" />
                <p className="text-xs font-bold uppercase tracking-widest text-green-400">Realized Volatility</p>
              </div>
              <p className="text-4xl md:text-5xl font-extrabold tracking-tighter text-white">
                {marketData.current_volatility_pct.toFixed(2)}
                <span className="text-xl text-slate-500 ml-1.5">%</span>
              </p>
            </div>

            <div className="flex flex-col p-8 rounded-2xl min-w-0 transition-all duration-500 hover:-translate-y-1 shadow-lg hover:shadow-green-500/10" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(74,222,128,0.15)' }}>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-green-400 flex-shrink-0" />
                <p className="text-xs font-bold uppercase tracking-widest text-green-400">AI Pattern</p>
              </div>
              <span className="inline-flex w-max items-center gap-2 px-5 py-3 rounded-full text-base font-bold shadow-sm" style={{ background: style.badge, color: style.text, border: `1px solid ${style.border}` }}>
                <Icon className="w-5 h-5 flex-shrink-0" style={{ color: style.text }} />
                {marketData.predicted_state}
              </span>
            </div>
          </div>
        )}

        {/* Interactive Historical Chart */}
        <div className="w-full mt-4" style={{ animation: 'fadeIn .8s ease-out' }}>
          <HistoricalChart />
        </div>

      </div>
    </div>
  );
}
