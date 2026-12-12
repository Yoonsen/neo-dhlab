import React, { useEffect, useLayoutEffect, useState } from 'react';
import { holdResultsHeight, releaseResultsHeight } from '../holdHeight';

/**
 * A visible spinner with a status line and the seconds spent so far. Mount it while work is pending;
 * the clock starts at mount. Shown also when earlier results stay on screen, so a new search is never silent.
 */
export const PendingStatus: React.FC<{ label: string }> = ({ label }) => {
  const [t0] = useState(() => performance.now());
  const [now, setNow] = useState(t0);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  // While anything is pending, the results area keeps its height (see holdHeight.ts).
  useLayoutEffect(() => {
    holdResultsHeight();
    return releaseResultsHeight;
  }, []);
  const s = (now - t0) / 1000;
  return (
    <div role="status" aria-live="polite" className="loading-card pending-status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
      <span className="pending-time">{s < 10 ? s.toFixed(1) : Math.round(s)} s</span>
    </div>
  );
};
