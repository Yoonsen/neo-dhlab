import { createContext, ReactNode, useContext, useState } from 'react';

/** Experimental tile mode: panels fold into pills that open with one tap (mostly for small screens). */
export const PillModeContext = createContext(false);

export function usePillMode(): boolean {
  return useContext(PillModeContext);
}

const OPEN_KEY_PREFIX = 'neo-dhlab-pill-open:';

function loadOpen(id: string): boolean {
  try {
    return localStorage.getItem(OPEN_KEY_PREFIX + id) === '1';
  } catch {
    return false;
  }
}

/**
 * In tile mode, shows a pill with a label and a short summary, and the content only when opened. Otherwise the
 * content is shown as it is, so views can wrap a panel without changing anything when the mode is off.
 */
export function ToolPill({
  id,
  label,
  summary,
  className,
  children,
}: {
  /** Stable name: whether the pill is open is remembered under it in localStorage. Closed by default. */
  id: string;
  label: ReactNode;
  summary?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const on = usePillMode();
  const [open, setOpenState] = useState(() => loadOpen(id));
  const setOpen = (update: (v: boolean) => boolean) => {
    setOpenState((prev) => {
      const next = update(prev);
      try {
        localStorage.setItem(OPEN_KEY_PREFIX + id, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  if (!on) return <>{children}</>;
  return (
    <div className={`tool-pill${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="pill-summary"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pill-label">{label}</span>
        {summary !== undefined && summary !== '' && <span className="pill-value">{summary}</span>}
        <span className="pill-caret" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open && <div className="tool-pill-body">{children}</div>}
    </div>
  );
}
