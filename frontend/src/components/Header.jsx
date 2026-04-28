import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import LiveBitcoinPrice from "./LiveBitcoinPrice";
import { useAuth } from "../contexts/AuthContext";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();

  async function handleLogout() {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error("Failed to log out", err);
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "py-3 shadow-lg" : "py-4"
      }`}
      style={{
        background: scrolled ? "rgba(15,23,42,0.9)" : "transparent",
        backdropFilter: scrolled ? "blur(16px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(74,222,128,0.1)" : "none",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col md:flex-row items-center justify-between gap-5 transition-all duration-300">
        {/* Nav */}
        <nav
          className="flex items-center justify-center gap-8 px-10 py-3 rounded-full w-full md:w-auto shadow-[0_0_20px_rgba(0,0,0,0.2)]"
          style={{
            background: "rgba(255,255,255,0.03)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(74,222,128,0.15)",
          }}
        >
          <NavLink to="/" current={location.pathname === "/"}>Home</NavLink>
          {currentUser && (
            <>
              <NavLink to="/dashboard" current={location.pathname === "/dashboard"}>Dashboard</NavLink>
              <NavLink to="/paper-trading" current={location.pathname === "/paper-trading"}>Trade</NavLink>
            </>
          )}
          {currentUser ? (
            <button
              onClick={handleLogout}
              className="text-sm font-bold whitespace-nowrap transition-all duration-300 text-red-400 hover:text-red-300 hover:-translate-y-0.5 drop-shadow-[0_0_8px_rgba(248,113,113,0)] hover:drop-shadow-[0_0_8px_rgba(248,113,113,0.4)]"
            >
              Logout
            </button>
          ) : (
            <NavLink to="/login" current={location.pathname === "/login" || location.pathname === "/signup"}>Login</NavLink>
          )}
        </nav>

        {/* BTC Price */}
        <div className="w-full md:w-auto max-w-xs flex-shrink-0">
          <LiveBitcoinPrice />
        </div>
      </div>
    </header>
  );
}

function NavLink({ to, children, current }) {
  return (
    <Link
      to={to}
      className={`text-sm font-bold whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 ${
        current 
          ? "text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.6)]" 
          : "text-slate-400 hover:text-slate-200"
      }`}
    >
      {children}
    </Link>
  );
}
