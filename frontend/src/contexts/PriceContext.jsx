import React, { createContext, useContext, useState, useEffect } from 'react';

const PriceContext = createContext();

export function usePrice() {
  return useContext(PriceContext);
}

export function PriceProvider({ children }) {
  const [currentPrice, setCurrentPrice] = useState(null);

  useEffect(() => {
    const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@trade');
    ws.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      setCurrentPrice(parseFloat(parsed.p));
    };
    return () => ws.close();
  }, []);

  return (
    <PriceContext.Provider value={{ currentPrice }}>
      {children}
    </PriceContext.Provider>
  );
}
