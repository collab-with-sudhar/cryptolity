import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity } from 'lucide-react';

export default function LivePriceChart() {
  const [data, setData] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(null);

  useEffect(() => {
    const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@trade');

    ws.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      const price = parseFloat(parsed.p);
      const time = new Date(parsed.E).toLocaleTimeString(); // HH:MM:SS
      
      setCurrentPrice(price);

      // Keep only the last 40 data points for a smooth, rolling chart
      setData(prev => {
        const newData = [...prev, { time, price }];
        if (newData.length > 40) newData.shift();
        return newData;
      });
    };

    return () => ws.close();
  }, []);

  const formattedPrice = currentPrice 
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(currentPrice)
    : '---';

  return (
    <div className="w-full bg-white/80 backdrop-blur-md border border-green-200 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 mb-8 flex flex-col justify-center transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
      
      <div className="flex flex-col md:flex-row mb-6 justify-between items-start md:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-500" />
            Live BTC/USDT Price
          </h2>
          <p className="text-sm text-slate-500 font-medium">Real-time WebSocket feed</p>
        </div>
        
        <div className="mt-4 md:mt-0 px-6 py-2 bg-green-50 rounded-xl border border-green-100 flex shadow-sm">
          <span className="text-2xl font-mono font-bold text-green-600">
            {formattedPrice}
          </span>
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="time" 
              hide={true} // Hide x-axis labels for a cleaner look
            />
            <YAxis 
              domain={['auto', 'auto']} 
              hide={true} // Hide y-axis scale, we just want the smooth line
            />
            <Tooltip 
              contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              itemStyle={{ color: '#16a34a', fontWeight: 'bold' }}
              labelStyle={{ color: '#64748b' }}
            />
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke="#22c55e" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorPrice)" 
              isAnimationActive={false} // Disable recharts built-in animation for a smoother real-time tick
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
