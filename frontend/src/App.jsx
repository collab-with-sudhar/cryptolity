import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PriceProvider } from './contexts/PriceContext';
import { PaperTradingProvider } from './contexts/PaperTradingContext';

import PaperTrading from './pages/PaperTrading';

function ProtectedRoute({ children }) {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/login" />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        
        {/* Protected Routes that need Price and Paper Trading Contexts */}
        <Route path="/*" element={
          <ProtectedRoute>
            <PriceProvider>
              <PaperTradingProvider>
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/paper-trading" element={<PaperTrading />} />
                </Routes>
              </PaperTradingProvider>
            </PriceProvider>
          </ProtectedRoute>
        } />

      </Routes>
    </AuthProvider>
  );
}
