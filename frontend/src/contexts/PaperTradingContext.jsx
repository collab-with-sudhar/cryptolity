import React, { createContext, useContext, useState, useEffect } from 'react';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { usePrice } from './PriceContext';

const PaperTradingContext = createContext();

export function usePaperTrading() {
  return useContext(PaperTradingContext);
}

export function PaperTradingProvider({ children }) {
  const { currentUser } = useAuth();
  const { currentPrice } = usePrice();
  
  const [portfolio, setPortfolio] = useState({
    balanceUsdt: 10000,
    balanceBtc: 0,
    avgEntryPrice: 0,
    tradeHistory: [],
    totalRealizedPnl: 0
  });
  const [loading, setLoading] = useState(true);

  // Load from Firebase
  useEffect(() => {
    if (!currentUser) {
      setPortfolio({ balanceUsdt: 10000, balanceBtc: 0, avgEntryPrice: 0, tradeHistory: [], totalRealizedPnl: 0 });
      setLoading(false);
      return;
    }

    const loadPortfolio = async () => {
      setLoading(true);
      const portRef = doc(db, 'users', currentUser.uid, 'portfolio', 'data');
      try {
        const docSnap = await getDoc(portRef);
        
        if (docSnap.exists()) {
          setPortfolio(docSnap.data());
        } else {
          // Initialize new portfolio
          const defaultPort = {
            balanceUsdt: 10000,
            balanceBtc: 0,
            avgEntryPrice: 0,
            tradeHistory: [],
            totalRealizedPnl: 0
          };
          await setDoc(portRef, defaultPort);
          setPortfolio(defaultPort);
        }
      } catch (err) {
        console.error("Firebase error loading portfolio, loading fallback", err);
        setPortfolio({
          balanceUsdt: 10000,
          balanceBtc: 0,
          avgEntryPrice: 0,
          tradeHistory: [],
          totalRealizedPnl: 0
        });
      } finally {
        setLoading(false);
      }
    };

    loadPortfolio();
  }, [currentUser]);

  // Sync state to Firebase whenever we update
  const syncToFirebase = async (newPortfolio) => {
    setPortfolio(newPortfolio);
    if (currentUser) {
      try {
        const portRef = doc(db, 'users', currentUser.uid, 'portfolio', 'data');
        await updateDoc(portRef, newPortfolio);
      } catch (err) {
        console.error("Firebase error saving portfolio, state saved locally", err);
      }
    }
  };

  const executeBuy = async (spendUsdt) => {
    if (!currentPrice || loading) return { success: false, error: 'Price not available' };
    if (spendUsdt > portfolio.balanceUsdt) return { success: false, error: 'Insufficient balance' };
    if (spendUsdt <= 0) return { success: false, error: 'Invalid amount' };

    const amountBtc = spendUsdt / currentPrice;
    const newBalanceBtc = (portfolio.balanceBtc || 0) + amountBtc;
    
    // Recalculate average entry price
    const currentTotalCost = (portfolio.balanceBtc || 0) * (portfolio.avgEntryPrice || 0);
    const newTotalCost = currentTotalCost + spendUsdt;
    const newAvgPrice = newBalanceBtc > 0 ? newTotalCost / newBalanceBtc : 0;
    
    const newRecord = {
      id: Date.now().toString(),
      type: 'BUY',
      amountBtc,
      valueUsdt: spendUsdt,
      price: currentPrice,
      timestamp: new Date().toISOString()
    };

    const newPortfolio = {
      ...portfolio,
      balanceUsdt: portfolio.balanceUsdt - spendUsdt,
      balanceBtc: newBalanceBtc,
      avgEntryPrice: newAvgPrice,
      tradeHistory: [newRecord, ...portfolio.tradeHistory].slice(0, 100) // keep last 100
    };

    await syncToFirebase(newPortfolio);
    return { success: true };
  };

  const executeSell = async (sellUsdtOrBtc, isBtcAmount = false) => {
    if (!currentPrice || loading) return { success: false, error: 'Price not available' };

    let amountBtcToSell = 0;
    let valueUsdtSold = 0;

    if (isBtcAmount) {
      amountBtcToSell = sellUsdtOrBtc;
      valueUsdtSold = amountBtcToSell * currentPrice;
    } else {
      valueUsdtSold = sellUsdtOrBtc;
      amountBtcToSell = valueUsdtSold / currentPrice;
    }

    if (amountBtcToSell > portfolio.balanceBtc + 0.00000001) { // Floating point leeway
      return { success: false, error: 'Insufficient BTC holdings' };
    }
    
    // Prevent fractional dust errors by clearing if selling 99.999%
    const isSellingAll = amountBtcToSell >= portfolio.balanceBtc - 0.00001;
    const finalAmountBtcToSell = isSellingAll ? portfolio.balanceBtc : amountBtcToSell;
    
    const newBalanceBtc = isSellingAll ? 0 : portfolio.balanceBtc - finalAmountBtcToSell;
    const newAvgPrice = newBalanceBtc > 0 ? portfolio.avgEntryPrice : 0;

    // PNL is based on standard cost basis
    const costBasis = finalAmountBtcToSell * (portfolio.avgEntryPrice || 0);
    const pnl = valueUsdtSold - costBasis;

    const newRecord = {
      id: Date.now().toString(),
      type: 'SELL',
      amountBtc: finalAmountBtcToSell,
      valueUsdt: valueUsdtSold,
      price: currentPrice,
      pnl: pnl,
      timestamp: new Date().toISOString()
    };

    const newPortfolio = {
      ...portfolio,
      balanceUsdt: portfolio.balanceUsdt + valueUsdtSold,
      balanceBtc: newBalanceBtc,
      avgEntryPrice: newAvgPrice,
      tradeHistory: [newRecord, ...portfolio.tradeHistory].slice(0, 100),
      totalRealizedPnl: (portfolio.totalRealizedPnl || 0) + pnl
    };

    await syncToFirebase(newPortfolio);
    return { success: true, pnl };
  };

  const resetAccount = async () => {
    const defaultPort = {
      balanceUsdt: 10000,
      balanceBtc: 0,
      avgEntryPrice: 0,
      tradeHistory: [],
      totalRealizedPnl: 0
    };
    await syncToFirebase(defaultPort);
  };

  const value = {
    portfolio,
    loading,
    executeBuy,
    executeSell,
    resetAccount
  };

  return (
    <PaperTradingContext.Provider value={value}>
      {children}
    </PaperTradingContext.Provider>
  );
}
