import { createContext, ReactNode, useContext, useLayoutEffect, useState } from 'react';

/** Tile mode: panels fold into pills that open with one tap. */
export const PillModeContext = createContext(false);

export function usePillMode(): boolean {
  return useContext(PillModeContext);
}

/**
 * In tile mode the options of the panel in view open from one button next to the view tile
 * (App), not from a pill in each panel. Panel pills register while mounted, so the button is
 * shown only for views that have options.
 */
export const PanelOptionsContext = createContext<{ open: boolean; register: () => () => void }>({
  open: false,
  register: () => () => {},
});

const OPEN_KEY_PREFIX = 'neo-dhlab-pill-open:';

function loadOpen(id: string): boolean {
  try {
    return localStorage.getItem(OPEN_KEY_PREFIX + id) === '1';
  } catch {
    return false;
  }
}

/**
 * In tile mode, folds content away. A panel pill (the default) shows its content where it
 * stands while the panel options button is pressed, and nothing otherwise. A pill with
 * scope "own" (the settings in the top bar) has its own summary button and remembers whether
 * it is open. With tile mode off the content is shown as it is, so views can wrap a panel
 * without changing anything.
 */
export function ToolPill({
  id,
  label,
  summary,
  className,
  scope = 'panel',
  children,
}: {
  /** Stable name: for scope "own", whether the pill is open is remembered under it in localStorage. */
  id: string;
  label: ReactNode;
  summary?: ReactNode;
  className?: string;
  scope?: 'panel' | 'own';
  children: ReactNode;
}) {
  const on = usePillMode();
  const panelOptions = useContext(PanelOptionsContext);
  const isPanel = on && scope === 'panel';
  useLayoutEffect(() => (isPanel ? panelOptions.register() : undefined), [isPanel, panelOptions.register]);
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
  if (isPanel) {
    return panelOptions.open ? (
      <div className={`tool-pill tool-pill-panel is-open${className ? ` ${className}` : ''}`} data-pill={id}>
        <div className="tool-pill-body">{children}</div>
      </div>
    ) : null;
  }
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
