import React, { useState, useEffect, useRef } from 'react';
import { Bell, BellRing, Volume2, VolumeX, Settings2 } from 'lucide-react';

export default function AlertSettings({ currentVolatility, predictedState, timestamp, onTrigger }) {
  const [threshold, setThreshold] = useState(() => Number(localStorage.getItem('alertThreshold')) || 80);
  const [audioEnabled, setAudioEnabled] = useState(() => localStorage.getItem('alertAudio') === 'true');
  const [pushEnabled, setPushEnabled] = useState(() => localStorage.getItem('alertPush') === 'true');
  const [isOpen, setIsOpen] = useState(false);
  
  const lastAlertTime = useRef(null);

  // A tiny 0.1s base64 MP3 beep to avoid AudioContext autoplay restrictions
  const beepSound = useRef(new Audio("data:audio/mp3;base64,//OExAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq"));

  // Persist settings
  useEffect(() => {
    localStorage.setItem('alertThreshold', threshold);
    localStorage.setItem('alertAudio', audioEnabled);
    localStorage.setItem('alertPush', pushEnabled);
  }, [threshold, audioEnabled, pushEnabled]);

  // Reset alert memory when settings change so users get immediate feedback
  useEffect(() => {
    lastAlertTime.current = null;
  }, [threshold, audioEnabled, pushEnabled]);

  // Alert Logic
  useEffect(() => {
    if (!currentVolatility || !timestamp) return;

    if (currentVolatility >= threshold) {
      if (lastAlertTime.current !== timestamp) {
        console.log(`[Alert System] Triggering alert for Volatility ${currentVolatility}%`);
        fireAlert(currentVolatility, predictedState);
        lastAlertTime.current = timestamp;
      }
    }
  }, [currentVolatility, threshold, audioEnabled, pushEnabled, predictedState, timestamp]);

  const fireAlert = (vol, state) => {
    if (onTrigger) onTrigger(vol, state);
    
    if (audioEnabled) {
      try {
        // Creates a web audio oscillator chime which is more reliable if clicked first
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch (e) {
        console.warn('AudioContext failed, falling back to HTML5 Audio.', e);
      }
      // HTML5 Fallback
      if (beepSound.current) {
         beepSound.current.play().catch(err => console.warn('HTML5 Audio blocked: ', err));
      }
    }

    if (pushEnabled && ('Notification' in window)) {
      if (Notification.permission === 'granted') {
        const notif = new Notification('Volatility Alert!', {
          body: `Volatility spiked to ${vol.toFixed(2)}%\nAI Prediction: ${state}`,
          requireInteraction: true // Forces notice to stay on screen until dismissed
        });
        notif.onshow = () => console.log('Notification successfully displayed on OS');
        notif.onerror = (e) => console.error('Notification failed at OS level', e);
      } else {
        console.warn("Push enabled but Notification permission is not granted.");
      }
    }
  };

  const togglePush = async () => {
    const newState = !pushEnabled;
    if (newState && 'Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        const perm = await Notification.requestPermission();
        setPushEnabled(perm === 'granted');
        return;
      }
      if (Notification.permission === 'denied') {
        alert("You have blocked notifications in your browser settings. Please allow them to use this feature.");
        return;
      }
    }
    setPushEnabled(newState);
  };

  const toggleAudio = () => {
    // If enabling audio, initialize a blank context to unlock it on this user gesture
    if (!audioEnabled) {
       try {
         const ctx = new (window.AudioContext || window.webkitAudioContext)();
         ctx.resume();
       } catch(e) {}
    }
    setAudioEnabled(!audioEnabled);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest border transition-all duration-300 flex items-center gap-2 ${
          isOpen 
            ? 'bg-green-500/20 border-green-500/50 text-green-400' 
            : 'bg-white/5 border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white'
        }`}
      >
        <Settings2 className="w-4 h-4" />
        Alerts
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-3 w-72 bg-[#0f172a] border border-slate-700 rounded-2xl p-5 shadow-2xl z-50 flex flex-col gap-6"
             style={{ backdropFilter: 'blur(16px)' }}>
          
          {/* Threshold Slider */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trigger Threshold</span>
              <span className="text-sm font-mono font-bold text-green-400">{threshold}%</span>
            </div>
            <input 
              type="range" 
              min="10" 
              max="150" 
              value={threshold} 
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-green-500 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-[10px] text-slate-500 leading-tight">
              Alerts will fire when Realized Volatility crosses above this threshold.
            </p>
          </div>

          <div className="h-px w-full bg-slate-800" />

          {/* Toggles */}
          <div className="flex flex-col gap-4">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                {audioEnabled ? <Volume2 className="w-4 h-4 text-green-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                <span className={`text-sm font-semibold transition-colors ${audioEnabled ? 'text-white' : 'text-slate-400'}`}>Audio Chime</span>
              </div>
              <div className={`w-10 h-6 rounded-full p-1 transition-colors ${audioEnabled ? 'bg-green-500' : 'bg-slate-700'}`}>
                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${audioEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
              <input type="checkbox" className="hidden" checked={audioEnabled} onChange={toggleAudio} />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                {pushEnabled ? <BellRing className="w-4 h-4 text-green-400" /> : <Bell className="w-4 h-4 text-slate-500" />}
                <span className={`text-sm font-semibold transition-colors ${pushEnabled ? 'text-white' : 'text-slate-400'}`}>Push Notification</span>
              </div>
              <div className={`w-10 h-6 rounded-full p-1 transition-colors ${pushEnabled ? 'bg-green-500' : 'bg-slate-700'}`}>
                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${pushEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
              <input type="checkbox" className="hidden" checked={pushEnabled} onChange={togglePush} />
            </label>
            
            {/* Test Alert Button */}
            <button 
              onClick={() => {
                console.log("[Alert System] Manual Test Clicked");
                fireAlert(currentVolatility || 99.99, predictedState || "TEST SPIKE");
              }}
              className="mt-3 w-full py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition-colors rounded-xl border border-slate-700 text-xs font-bold text-slate-300 tracking-wider shadow-inner"
            >
              Test Notification Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
