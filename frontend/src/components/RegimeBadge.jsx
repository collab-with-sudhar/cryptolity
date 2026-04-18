/**
 * =============================================================================
 * RegimeBadge Component
 * =============================================================================
 * A dynamic, color-coded badge that displays the LSTM-predicted market regime.
 * The badge color changes based on the predicted state string.
 *
 * For the "Volatility Spike" regime, a pulsing red animation is applied
 * to convey urgency.
 *
 * Props:
 *   - regime     (string): One of the 6 regime labels from the model metadata.
 *   - confidence (number): Prediction confidence, 0–1.
 */

import React from "react";

/**
 * Color configuration for each regime class.
 * Maps the regime string to its visual representation.
 */
const REGIME_STYLES = {
  Range: {
    color: "#22c55e",
    bg: "rgba(34, 197, 94, 0.12)",
    border: "rgba(34, 197, 94, 0.3)",
    icon: "📊",
    description: "Price is consolidating within a defined range",
    severity: "Low",
  },
  Squeeze: {
    color: "#3b82f6",
    bg: "rgba(59, 130, 246, 0.12)",
    border: "rgba(59, 130, 246, 0.3)",
    icon: "🔵",
    description: "Bollinger Bands tightening — breakout likely",
    severity: "Low",
  },
  "Weak Trend": {
    color: "#eab308",
    bg: "rgba(234, 179, 8, 0.12)",
    border: "rgba(234, 179, 8, 0.3)",
    icon: "📈",
    description: "A mild directional bias, low momentum",
    severity: "Medium",
  },
  "Strong Trend": {
    color: "#f97316",
    bg: "rgba(249, 115, 22, 0.12)",
    border: "rgba(249, 115, 22, 0.3)",
    icon: "🚀",
    description: "Strong directional move with high momentum",
    severity: "Medium",
  },
  "Choppy High-Vol": {
    color: "#ef4444",
    bg: "rgba(239, 68, 68, 0.12)",
    border: "rgba(239, 68, 68, 0.3)",
    icon: "⚡",
    description: "Erratic, high-volatility price action",
    severity: "High",
  },
  "Volatility Spike": {
    color: "#dc2626",
    bg: "rgba(220, 38, 38, 0.15)",
    border: "rgba(220, 38, 38, 0.4)",
    icon: "🔴",
    description: "Extreme volatility event — exercise caution",
    severity: "Critical",
    pulse: true,
  },
};

/** Fallback style if the regime string is unrecognised */
const DEFAULT_STYLE = {
  color: "#94a3b8",
  bg: "rgba(148, 163, 184, 0.1)",
  border: "rgba(148, 163, 184, 0.3)",
  icon: "❓",
  description: "Unknown regime",
  severity: "N/A",
};

export default function RegimeBadge({ regime, confidence }) {
  const style = REGIME_STYLES[regime] || DEFAULT_STYLE;
  const confidencePct = confidence != null ? (confidence * 100).toFixed(1) : "--";

  return (
    <div
      className={`glass-card p-6 md:p-8 relative overflow-hidden ${style.pulse ? "pulse-critical" : ""}`}
    >
      {/* Decorative gradient orb */}
      <div
        className="absolute -top-16 -left-16 w-48 h-48 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${style.color}50, transparent)`,
        }}
      />

      {/* Card Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: style.color }}
          />
          <span
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: style.color }}
          >
            Predicted Regime
          </span>
        </div>

        {/* Severity Badge */}
        <span
          className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full"
          style={{
            color: style.color,
            background: style.bg,
            border: `1px solid ${style.border}`,
          }}
        >
          {style.severity}
        </span>
      </div>

      {/* Regime Name */}
      <div className="flex items-center gap-3 mb-3">
        <span className="text-3xl">{style.icon}</span>
        <span
          className="text-3xl md:text-4xl font-bold tracking-tight"
          style={{ color: style.color }}
        >
          {regime || "Loading…"}
        </span>
      </div>

      {/* Description */}
      <p className="text-sm mb-5" style={{ color: "var(--text-secondary)" }}>
        {style.description}
      </p>

      {/* Confidence Bar */}
      <div className="mb-2">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span style={{ color: "var(--text-muted)" }}>Model Confidence</span>
          <span className="font-mono font-semibold" style={{ color: style.color }}>
            {confidencePct}%
          </span>
        </div>
        <div
          className="w-full h-2 rounded-full overflow-hidden"
          style={{ background: "rgba(148, 163, 184, 0.1)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: confidence != null ? `${confidence * 100}%` : "0%",
              background: `linear-gradient(90deg, ${style.color}80, ${style.color})`,
              boxShadow: `0 0 8px ${style.color}60`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
