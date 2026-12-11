import { createContext, ReactNode, useContext, useState } from 'react';

/** Experimental tile mode: panels fold into pills that open with one tap (mostly for small screens). */
export const PillModeContext = createContext(false);

export function usePillMode(): boolean {
  return useContext(PillModeContext);
}

/**
 * In tile mode, shows a pill with a label and a short summary, and the content only when opened. Otherwise the
 * content is shown as it is, so views can wrap a panel without changing anything when the mode is off.
 */
export function ToolPill({
  label,
  summary,
  className,
  children,
}: {
  label: ReactNode;
  summary?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const on = usePillMode();
  const [open, setOpen] = useState(false);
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
