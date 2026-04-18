/**
 * =============================================================================
 * VolatilityCard Component
 * =============================================================================
 * A glassmorphism metric card that displays the current annualized volatility
 * percentage with a large, animated number and contextual severity color.
 *
 * Props:
 *   - volatility (number): The annualized volatility percentage, e.g. 42.7
 *   - timestamp  (string): ISO 8601 timestamp of the last data update
 */

import React, { useEffect, useState } from "react";

/**
 * Maps the volatility value to a severity level for color-coding.
 *   < 30%  → Low  (green)
 *   < 60%  → Medium (yellow)
 *   < 90%  → High (orange)
 *   ≥ 90%  → Extreme (red)
 */
function getVolatilityLevel(vol) {
  if (vol < 30) return { label: "Low", color: "#22c55e", bg: "rgba(34,197,94,0.1)", border: "rgba(34,197,94,0.3)" };
  if (vol < 60) return { label: "Moderate", color: "#eab308", bg: "rgba(234,179,8,0.1)", border: "rgba(234,179,8,0.3)" };
  if (vol < 90) return { label: "High", color: "#f97316", bg: "rgba(249,115,22,0.1)", border: "rgba(249,115,22,0.3)" };
  return { label: "Extreme", color: "#ef4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.3)" };
}

export default function VolatilityCard({ volatility, timestamp }) {
  const [displayVol, setDisplayVol] = useState(0);
  const level = getVolatilityLevel(volatility ?? 0);

  // Animate the number counting up when the value changes
  useEffect(() => {
    if (volatility == null) return;

    const duration = 800; // ms
    const start = displayVol;
    const change = volatility - start;
    const startTime = performance.now();

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayVol(start + change * eased);
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }, [volatility]); // eslint-disable-line react-hooks/exhaustive-deps

  // Format the timestamp to a human-readable string
  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "--:--:--";

  return (
    <div className="glass-card p-6 md:p-8 relative overflow-hidden">
      {/* Decorative gradient orb */}
      <div
        className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-30 blur-3xl pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${level.color}40, transparent)`,
        }}
      />

      {/* Card Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: level.color }}
          />
          <span
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: level.color }}
          >
            {level.label} Volatility
          </span>
        </div>

        {/* Severity badge */}
        <span
          className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full"
          style={{
            color: level.color,
            background: level.bg,
            border: `1px solid ${level.border}`,
          }}
        >
          Annualized
        </span>
      </div>

      {/* Main Number */}
      <div className="flex items-baseline gap-2 mb-2">
        <span
          className="font-mono text-5xl md:text-6xl font-bold tracking-tight number-animate"
          style={{ color: level.color }}
        >
          {displayVol.toFixed(1)}
        </span>
        <span
          className="text-2xl font-semibold"
          style={{ color: "var(--text-muted)" }}
        >
          %
        </span>
      </div>

      {/* Subtitle */}
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        Realized volatility based on 5-min log returns
      </p>

      {/* Divider */}
      <div
        className="my-5 h-px"
        style={{ background: "var(--border-subtle)" }}
      />

      {/* Footer: timestamp */}
      <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
        <span>Last updated</span>
        <span className="font-mono">{formattedTime}</span>
      </div>
    </div>
  );
}
