/**
 * =============================================================================
 * ProbabilityBar Component
 * =============================================================================
 * Displays a horizontal bar chart of the model's predicted probabilities
 * for each of the 6 market regime classes. Each bar is color-coded to match
 * its regime.
 *
 * Props:
 *   - probabilities (object): { "Choppy High-Vol": 0.05, "Range": 0.42, … }
 */

import React from "react";

/**
 * Ordered list of regime classes with their colors.
 * Sorted from least severe to most severe for visual coherence.
 */
const REGIME_ORDER = [
  { name: "Range", color: "#22c55e" },
  { name: "Squeeze", color: "#3b82f6" },
  { name: "Weak Trend", color: "#eab308" },
  { name: "Strong Trend", color: "#f97316" },
  { name: "Choppy High-Vol", color: "#ef4444" },
  { name: "Volatility Spike", color: "#dc2626" },
];

export default function ProbabilityBar({ probabilities }) {
  if (!probabilities) return null;

  // Find the maximum probability to scale bars relative to it
  const maxProb = Math.max(...Object.values(probabilities), 0.01);

  return (
    <div className="glass-card p-6 md:p-8">
      {/* Card Header */}
      <div className="flex items-center gap-2 mb-6">
        <svg className="w-4 h-4" style={{ color: "var(--accent-purple)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <h2 className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
          Regime Probabilities
        </h2>
      </div>

      {/* Bars */}
      <div className="flex flex-col gap-3.5">
        {REGIME_ORDER.map(({ name, color }) => {
          const prob = probabilities[name] ?? 0;
          const widthPct = (prob / maxProb) * 100;

          return (
            <div key={name}>
              {/* Label row */}
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  {name}
                </span>
                <span className="font-mono text-xs font-semibold" style={{ color }}>
                  {(prob * 100).toFixed(1)}%
                </span>
              </div>

              {/* Bar */}
              <div
                className="w-full h-2.5 rounded-full overflow-hidden"
                style={{ background: "rgba(148, 163, 184, 0.08)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${widthPct}%`,
                    background: `linear-gradient(90deg, ${color}60, ${color})`,
                    boxShadow: prob > 0.3 ? `0 0 6px ${color}40` : "none",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
