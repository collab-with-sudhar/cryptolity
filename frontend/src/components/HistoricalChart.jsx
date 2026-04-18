import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity } from 'lucide-react';

export default function HistoricalChart() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('15m');

  // 1. Fetch historical data (96 candles based on timeframe)
  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      setLoading(true);
      setData([]);
      try {
        const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${timeframe}&limit=96`);
        const json = await res.json();
        if (!isMounted) return;
        const formatted = json.map(k => ({
          time: new Date(k[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: k[0],
          price: parseFloat(k[4]) // close price
        }));
        setData(formatted);
      } catch (e) {
        console.error("Failed to fetch klines:", e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchHistory();
    return () => { isMounted = false; };
  }, [timeframe]);

  // 2. Connect to WS to update the last data point live
  useEffect(() => {
    if (data.length === 0) return;
    
    const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@trade');
    ws.onmessage = (event) => {
      const liveData = JSON.parse(event.data);
      const currentPrice = parseFloat(liveData.p);
      const currentTimeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setData(prev => {
        const newData = [...prev];
        // Mutate the last node to create seamless live tick updates
        newData[newData.length - 1] = {
           ...newData[newData.length - 1],
           time: currentTimeString,
           price: currentPrice
        };
        return newData;
      });
    };

    return () => ws.close();
  }, [loading]); // Bind WS only after initial load finishes

  if (loading) {
    return (
      <div className="w-full h-80 rounded-2xl p-6 flex items-center justify-center border border-white/5 bg-white/5 animate-pulse">
        <Activity className="w-8 h-8 text-green-500/50 animate-bounce" />
      </div>
    );
  }

  // Calculate dynamic Y-axis bounds
  const prices = data.map(d => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const buffer = (max - min) * 0.1;

  return (
    <div 
      className="w-full h-80 rounded-2xl p-6 flex flex-col"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(74,222,128,0.12)' }}
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 py-1">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Activity className="w-4 h-4 text-green-400" /> 
            {timeframe === '1m' ? '1.5H' : timeframe === '5m' ? '8H' : '24H'} Context
          </h3>
          <div className="flex bg-white/5 rounded-lg p-1 gap-1 border border-white/10">
            {['1m', '5m', '15m'].map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 text-xs font-bold rounded-md uppercase tracking-wide transition-all ${
                  timeframe === tf
                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
        <span className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 rounded border border-green-500/20 text-[10px] font-mono text-green-400 font-bold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Live Sync
        </span>
      </div>
      
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="time" 
              stroke="#475569" 
              fontSize={10} 
              tickLine={false}
              axisLine={false}
              tickMargin={12} 
              minTickGap={40} 
            />
            <YAxis 
               domain={[min - buffer, max + buffer]} 
               stroke="#475569" 
               fontSize={10} 
               tickFormatter={(val) => '$' + val.toLocaleString()}
               orientation="right"
               tickCount={5}
               axisLine={false}
               tickLine={false}
               tickMargin={12}
            />
            <Tooltip 
              contentStyle={{ background: '#0f172a', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '12px', color: '#fff', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}
              itemStyle={{ color: '#4ade80', fontWeight: 'bold', fontSize: '14px' }}
              labelStyle={{ color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}
              formatter={(value) => ['$' + value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}), 'BTC']}
            />
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke="#22c55e" 
              strokeWidth={3} 
              fillOpacity={1} 
              fill="url(#colorPrice)" 
              isAnimationActive={false} 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
