import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function LiveBitcoinPrice() {
  const [price, setPrice] = useState(null);
  const [prevPrice, setPrevPrice] = useState(null);
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@trade');
    ws.onopen = () => setStatus('connected');
    ws.onerror = () => setStatus('error');
    ws.onclose = () => setStatus('error');
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const current = parseFloat(data.p);
      setPrice(prev => { setPrevPrice(prev); return current; });
    };
    return () => ws.close();
  }, []);

  const isUp = prevPrice !== null && price > prevPrice;
  const isDown = prevPrice !== null && price < prevPrice;

  const formatted = price
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(price)
    : '---';

  return (
    <div
      className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-full overflow-hidden"
      style={{
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(74,222,128,0.15)',
      }}
    >
      {/* Label */}
      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex-shrink-0">
        BTC
      </span>

      {/* Price — centered */}
      <span
        className={`font-mono font-bold text-sm text-center transition-colors duration-200 ${
          isUp ? 'text-green-400' : isDown ? 'text-red-400' : 'text-slate-200'
        }`}
      >
        {status === 'connecting' ? 'Connecting...' : formatted}
      </span>

      {/* Arrow */}
      {isUp && <ArrowUpRight className="w-4 h-4 text-green-400 flex-shrink-0" />}
      {isDown && <ArrowDownRight className="w-4 h-4 text-red-400 flex-shrink-0" />}

      {/* Live dot */}
      {status === 'connected' && (
        <span
          className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0"
          style={{ boxShadow: '0 0 6px rgba(74,222,128,0.7)' }}
        />
      )}
    </div>
  );
}
