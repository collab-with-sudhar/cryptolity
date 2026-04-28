import React, { useState } from 'react';
import { usePaperTrading } from '../contexts/PaperTradingContext';
import { usePrice } from '../contexts/PriceContext';
import { ShoppingCart, CheckCircle } from 'lucide-react';

export default function TradeTerminal() {
  const { portfolio, executeBuy, executeSell, loading } = usePaperTrading();
  const { currentPrice } = usePrice();
  
  const [mode, setMode] = useState('BUY');
  const [usdtAmount, setUsdtAmount] = useState('');
  const [tradeError, setTradeError] = useState('');
  const [toast, setToast] = useState(null);

  const handleTrade = async () => {
    setTradeError('');
    setToast(null);
    const amt = parseFloat(usdtAmount);
    
    if (isNaN(amt) || amt <= 0) {
      setTradeError('Enter a valid amount');
      return;
    }

    if (mode === 'BUY') {
      const { success, error } = await executeBuy(amt);
      if (success) {
        setToast({ title: 'Order Executed', message: `Bought $${amt} at $${currentPrice.toLocaleString()}` });
        setUsdtAmount('');
        setTimeout(() => setToast(null), 4000);
      } else {
        setTradeError(error || 'Trade failed');
      }
    } else {
      const { success, error, pnl } = await executeSell(amt, false); // false = amount is USDT
      if (success) {
        setToast({ title: 'Order Executed', message: `Sold $${amt} at $${currentPrice.toLocaleString()}` });
        setUsdtAmount('');
        setTimeout(() => setToast(null), 4000);
      } else {
        setTradeError(error || 'Trade failed');
      }
    }
  };

  const formattedPrice = currentPrice 
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(currentPrice)
    : '---';

  return (
    <div className="w-full flex-col p-6 rounded-2xl min-w-0 shadow-lg relative" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(74,222,128,0.15)' }}>
      
      {/* Absolute Toast */}
      {toast && (
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 z-[100] w-[120%]" style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <div className="bg-[#0f172a] border border-green-500/50 shadow-[0_0_30px_rgba(74,222,128,0.3)] rounded-2xl p-4 flex items-center justify-center gap-3">
             <CheckCircle className="w-6 h-6 text-green-400" />
             <div className="flex flex-col text-left">
               <p className="text-[10px] font-bold text-white uppercase tracking-widest">{toast.title}</p>
               <p className="text-sm font-mono font-bold text-green-400">{toast.message}</p>
             </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        <ShoppingCart className="w-4 h-4 text-green-400 flex-shrink-0" />
        <p className="text-xs font-bold uppercase tracking-widest text-green-400">Trade Terminal</p>
      </div>
      
      <div className="flex items-center justify-between bg-black/20 p-4 rounded-xl border border-white/5 mb-4">
        <span className="text-sm font-medium text-slate-400">Live Price</span>
        <span className="text-xl font-mono font-bold text-green-400">{formattedPrice}</span>
      </div>

      <div className="flex bg-black/40 rounded-lg p-1 border border-white/5 mb-6">
        <button
          onClick={() => setMode('BUY')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded transition-all ${mode === 'BUY' ? 'bg-green-500/20 text-green-400 shadow-sm border border-green-500/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          Buy
        </button>
        <button
          onClick={() => setMode('SELL')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded transition-all ${mode === 'SELL' ? 'bg-red-500/20 text-red-400 shadow-sm border border-red-500/30' : 'text-slate-500 hover:text-slate-300'}`}
        >
          Sell
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Amount (USDT)</label>
          <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase cursor-pointer hover:text-white transition-colors"
                onClick={() => setUsdtAmount(mode === 'BUY' ? portfolio.balanceUsdt.toFixed(2) : ((portfolio.balanceBtc || 0) * currentPrice).toFixed(2))}>
            Max
          </span>
        </div>
        <div className="relative">
          <input 
            type="number" 
            value={usdtAmount}
            onChange={(e) => setUsdtAmount(e.target.value)}
            placeholder="0.00"
            className={`w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-lg font-mono focus:outline-none transition-colors ${mode === 'BUY' ? 'focus:border-green-500/50' : 'focus:border-red-500/50'}`}
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold uppercase">USDT</span>
        </div>
      </div>

      {tradeError && <p className="text-red-400 text-xs font-bold mt-2 text-center">{tradeError}</p>}

      <button 
        onClick={handleTrade}
        disabled={loading || !currentPrice}
        className={`w-full mt-4 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-xl transition-all uppercase tracking-widest text-sm flex justify-center ${
          mode === 'BUY' 
            ? 'bg-green-600 hover:bg-green-500 shadow-[0_0_20px_rgba(34,197,94,0.2)] hover:shadow-[0_0_25px_rgba(34,197,94,0.4)]' 
            : 'bg-red-600 hover:bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.2)] hover:shadow-[0_0_25px_rgba(239,68,68,0.4)]'
        }`}
      >
        {mode} Market
      </button>
    </div>
  );
}
