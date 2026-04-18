import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, Zap, ShieldCheck } from 'lucide-react';

export default function Landing() {
  return (
    <div
      className="flex-1 flex flex-col items-center justify-center overflow-hidden relative"
      style={{ background: 'linear-gradient(160deg, #0f172a 0%, #0f2b1a 50%, #0a1f12 100%)' }}
    >
      {/* Glow orbs */}
      <div className="pointer-events-none absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-20"
        style={{ background: 'radial-gradient(circle, #22c55e 0%, transparent 70%)' }} />
      <div className="pointer-events-none absolute bottom-0 right-1/4 w-96 h-96 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #4ade80 0%, transparent 70%)' }} />

      {/* Hero — vertically centered by flex-1 + justify-center on parent */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-8 py-16 gap-10 max-w-3xl mx-auto w-full">
        <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight leading-tight text-white">
          Real Time Bitcoin
          <br />
          <span className="text-transparent bg-clip-text"
            style={{ backgroundImage: 'linear-gradient(90deg, #4ade80, #22c55e, #16a34a)' }}>
            Volatility Predictor
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-lg">
          Predicts the realized volatility of Bitcoin within a short time range using AI.
        </p>

        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center whitespace-nowrap gap-3 px-10 py-4 rounded-full font-bold text-white text-base sm:text-lg transition-all duration-300 hover:-translate-y-1 flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, #16a34a, #22c55e)',
            boxShadow: '0 0 40px rgba(34,197,94,0.3)',
          }}
        >
          Open Dashboard
          <ArrowRight className="w-5 h-5 flex-shrink-0" />
        </Link>
      </div>

      {/* Feature Cards */}
      <div className="relative z-10 w-full max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 px-8 pb-16">
        {[
          { Icon: TrendingUp, title: 'LSTM Powered', desc: 'Deep learning model trained on Binance OHLCV data for regime classification.' },
          { Icon: Zap, title: 'Ultra Fast', desc: 'Sub-second inference using optimized matrix operations.' },
          { Icon: ShieldCheck, title: 'Live Data', desc: 'Fresh 5-minute candles from Binance feed the prediction cycle.' },
        ].map(({ Icon, title, desc }) => (
          <div
            key={title}
            className="flex flex-col items-start text-left p-6 sm:p-8 rounded-2xl min-w-0"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(74,222,128,0.12)' }}
          >
            <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#16a34a,#22c55e)' }}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
