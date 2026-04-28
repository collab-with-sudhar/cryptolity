import React from 'react';
import LivePriceChart from '../components/LivePriceChart';
import TradeTerminal from '../components/TradeTerminal';
import Portfolio from '../components/Portfolio';
import { usePaperTrading } from '../contexts/PaperTradingContext';
import { usePrice } from '../contexts/PriceContext';
import { DollarSign, PieChart, TrendingUp, RefreshCw, BarChart2 } from 'lucide-react';

export default function PaperTrading() {
  const { portfolio, loading, resetAccount } = usePaperTrading();
  const { currentPrice } = usePrice();

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen px-6 py-24 bg-[#0a1f12]">
        <RefreshCw className="w-8 h-8 text-green-500 animate-spin" />
        <p className="text-slate-400 mt-4 font-bold tracking-widest text-sm uppercase">Loading Portfolio...</p>
      </div>
    );
  }

  // Calculate live unrealized PNL and Invested
  const balanceBtc = portfolio.balanceBtc || 0;
  const avgEntry = portfolio.avgEntryPrice || 0;
  const totalInvested = balanceBtc * avgEntry;
  const currentBtcValue = balanceBtc * (currentPrice || 0);
  
  const totalUnrealizedPnl = currentPrice && balanceBtc > 0 ? currentBtcValue - totalInvested : 0;
  const liveEquity = (portfolio.balanceUsdt || 0) + currentBtcValue;
  const realizedPnl = portfolio.totalRealizedPnl || 0;

  return (
    <div
      className="flex-1 min-h-screen flex flex-col relative px-6 py-24 pb-16"
      style={{ background: 'linear-gradient(160deg, #0f172a 0%, #0f2b1a 50%, #0a1f12 100%)' }}
    >
      {/* Background Glow */}
      <div className="pointer-events-none absolute top-0 left-1/3 w-80 h-80 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #22c55e 0%, transparent 70%)' }} />

      <div className="relative z-10 w-full max-w-7xl mx-auto flex flex-col gap-8">
        
        {/* Header Title & Reset Button */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <BarChart2 className="w-8 h-8 text-green-500" /> Paper Trading
            </h2>
            <p className="text-sm text-slate-400 mt-1 font-medium">Practice trading risk-free on live Binance tick data.</p>
          </div>
          <button 
            onClick={resetAccount}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-all font-bold text-xs uppercase tracking-widest"
          >
            <RefreshCw className="w-4 h-4" /> Reset Account
          </button>
        </div>

        {/* Top Level Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard title="Available Cash" value={portfolio.balanceUsdt} icon={DollarSign} color="blue" />
          <MetricCard title="Invested" value={totalInvested} icon={PieChart} color="indigo" />
          <MetricCard title="Unrealized PNL" value={totalUnrealizedPnl} icon={TrendingUp} color={totalUnrealizedPnl >= 0 ? "green" : "red"} isPnl />
          <MetricCard title="Realized PNL" value={realizedPnl} icon={TrendingUp} color={realizedPnl >= 0 ? "green" : "red"} isPnl />
          <MetricCard title="Total Equity" value={liveEquity} icon={DollarSign} color="slate" />
        </div>

        {/* Main Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 flex flex-col gap-6">
            <LivePriceChart />
            <Portfolio />
          </div>
          <div className="lg:col-span-1">
            <TradeTerminal />
          </div>
        </div>

      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, color, isPnl }) {
  const isPositive = value >= 0;
  let colorClass = "text-slate-300";
  let borderClass = "border-white/10";
  let bgClass = "bg-white/5";

  if (color === "green") { colorClass = "text-green-400"; bgClass = "bg-green-500/10"; borderClass = "border-green-500/20"; }
  if (color === "red") { colorClass = "text-red-400"; bgClass = "bg-red-500/10"; borderClass = "border-red-500/20"; }
  if (color === "blue") { colorClass = "text-blue-400"; bgClass = "bg-blue-500/10"; borderClass = "border-blue-500/20"; }
  if (color === "indigo") { colorClass = "text-indigo-400"; bgClass = "bg-indigo-500/10"; borderClass = "border-indigo-500/20"; }

  return (
    <div className={`flex flex-col p-5 rounded-2xl ${bgClass} border ${borderClass}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${colorClass}`} />
        <p className={`text-[10px] font-bold uppercase tracking-widest ${colorClass} opacity-80`}>{title}</p>
      </div>
      <p className={`text-xl md:text-2xl font-mono font-bold ${colorClass}`}>
        {isPnl && (isPositive ? '+' : '-')}
        ${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
    </div>
  );
}
