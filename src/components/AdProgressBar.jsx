import React from 'react';
import { useDatabase } from '../context/DatabaseContext';

/**
 * Renders verified community infrastructure goal progress only when configured.
 * Avoids placeholder or fabricated funding numbers.
 */
export default function AdProgressBar() {
  const { adSettings } = useDatabase();

  const currentCollected = Number(adSettings?.serverGoalCollected);
  const goalAmount = Number(adSettings?.serverGoalTarget);

  if (!Number.isFinite(goalAmount) || goalAmount <= 0 || !Number.isFinite(currentCollected)) {
    return null;
  }

  const pct = Math.min(100, Math.max(0, Math.round((currentCollected / goalAmount) * 100)));

  return (
    <div className="space-y-1.5 text-left">
      <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
        <span className="font-medium text-text-primary">Community server funding</span>
        <span className="font-mono-tabular font-semibold text-text-primary">
          {pct}%
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-canvas border border-border-subtle overflow-hidden">
        <div
          className="h-full bg-accent-ink transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
