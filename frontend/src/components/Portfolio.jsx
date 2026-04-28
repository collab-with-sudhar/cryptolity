import React from 'react';
import { usePaperTrading } from '../contexts/PaperTradingContext';
import { usePrice } from '../contexts/PriceContext';
import { Briefcase, TrendingUp, TrendingDown, Clock, ArrowUpRight, ArrowDownRight, Server } from 'lucide-react';

export default function Portfolio() {
  const { portfolio, loading } = usePaperTrading();
  const { currentPrice } = usePrice();

  if (loading) {
    return <div className="animate-pulse bg-white/5 h-64 rounded-2xl border border-white/10" />;
  }

  const avgEntry = portfolio.avgEntryPrice || 0;
  const balanceBtc = portfolio.balanceBtc || 0;
  const currentTotalValueUsdt = balanceBtc * (currentPrice || 0);
  const costBasis = balanceBtc * avgEntry;
  const unrealizedPnl = currentPrice ? currentTotalValueUsdt - costBasis : 0;
  const pnlPct = costBasis > 0 ? (unrealizedPnl / costBasis) * 100 : 0;
  const isProfit = unrealizedPnl >= 0;

  const liveEquity = portfolio.balanceUsdt + currentTotalValueUsdt;

  return (
    <div className="w-full flex-col p-6 rounded-2xl min-w-0 transition-all duration-500 shadow-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(74,222,128,0.15)' }}>
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-green-400 flex-shrink-0" />
          <p className="text-xs font-bold uppercase tracking-widest text-green-400">Paper Portfolio</p>
        </div>
        
        <div className="flex flex-col items-end">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Equity</p>
          <p className="text-xl font-bold font-mono text-white">${liveEquity.toFixed(2)}</p>
        </div>
      </div>

      {/* Asset Spot Holdings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10"><Server className="w-12 h-12" /></div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Spot Holdings (BTC)</p>
          <p className="text-2xl font-mono font-bold text-white">{balanceBtc.toFixed(6)}</p>
        </div>
        <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Cost Basis / Invested</p>
          <p className="text-lg font-mono font-bold text-slate-300">${costBasis.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <p className="text-[10px] font-medium text-slate-500 mt-1">Avg Entry: ${avgEntry.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
        </div>
        <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center text-center">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Live Open PNL</p>
          <p className={`text-xl font-mono font-bold flex items-center gap-1 ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
            {isProfit ? '+' : '-'} ${Math.abs(unrealizedPnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className={`text-[10px] font-bold mt-1 ${isProfit ? 'text-green-500/80' : 'text-red-500/80'}`}>
            {isProfit ? '+' : ''}{pnlPct.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Trade History Log */}
      <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
        <div className="flex items-center gap-2 sticky top-0 bg-[#0c1815] py-2 z-10 border-b border-white/10">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trade History</p>
        </div>
        
        {(!portfolio.tradeHistory || portfolio.tradeHistory.length === 0) && (
          <div className="flex items-center justify-center p-6 bg-white/5 rounded-xl border border-white/5 border-dashed">
            <p className="text-sm font-medium text-slate-500">No trades yet</p>
          </div>
        )}

        {portfolio.tradeHistory && portfolio.tradeHistory.map((trade, idx) => {
          const isBuy = trade.type === 'BUY';
          const isProfit = trade.pnl && trade.pnl >= 0;

          return (
            <div key={trade.id || idx} className="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isBuy ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {isBuy ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                </div>
                <div className="flex flex-col items-start">
                  <span className={`text-xs font-bold leading-none mb-1 ${isBuy ? 'text-green-400' : 'text-red-400'}`}>
                    {trade.type} MARKET
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
                    {new Date(trade.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end text-right">
                <span className="text-sm font-mono font-bold text-white">
                  {isBuy ? '+' : '-'}{trade.amountBtc.toFixed(6)} BTC
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {isBuy ? 'Spent' : 'Received'}: ${trade.valueUsdt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              {/* Show PNL if it was a Sell */}
              {!isBuy && trade.pnl !== undefined && (
                <div className="flex flex-col items-end ml-4 min-w-[80px]">
                  <span className={`text-xs font-bold uppercase ${isProfit ? 'text-green-500/80' : 'text-red-500/80'}`}>Realized</span>
                  <span className={`font-mono font-bold text-sm ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
                    {isProfit ? '+' : '-'}${Math.abs(trade.pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
