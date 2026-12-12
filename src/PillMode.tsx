import { createContext, ReactNode, useContext, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { DialogPanel } from './components/DialogPanel';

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
export interface PanelOptionsValue {
  open: boolean;
  register: () => () => void;
  /** Where the options dialog floats (top of the results area); inline when missing. */
  host: HTMLElement | null;
  close: () => void;
  title: string;
  closeLabel: string;
}

export const PanelOptionsContext = createContext<PanelOptionsValue>({
  open: false,
  register: () => () => {},
  host: null,
  close: () => {},
  title: '',
  closeLabel: '',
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
  title,
  caret = true,
  children,
}: {
  /** Stable name: for scope "own", whether the pill is open is remembered under it in localStorage. */
  id: string;
  label: ReactNode;
  summary?: ReactNode;
  className?: string;
  scope?: 'panel' | 'own';
  /** Name for the button and the dialog when the label is an icon. */
  title?: string;
  caret?: boolean;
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
    if (!panelOptions.open) return null;
    // A dialog over the results: the controls keep their state (a portal stays in this tree),
    // and the results change under it as the options are set.
    const dialog = (
      <DialogPanel
        title={panelOptions.title}
        closeLabel={panelOptions.closeLabel}
        onClose={panelOptions.close}
        className={`panel-options-dialog${className ? ` ${className}` : ''}`}
      >
        {children}
      </DialogPanel>
    );
    return panelOptions.host ? createPortal(dialog, panelOptions.host) : dialog;
  }
  return (
    <div className={`tool-pill${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="pill-summary"
        aria-expanded={open}
        aria-label={title}
        title={title}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pill-label">{label}</span>
        {summary !== undefined && summary !== '' && <span className="pill-value">{summary}</span>}
        {caret && (
          <span className="pill-caret" aria-hidden="true">
            {open ? '▴' : '▾'}
          </span>
        )}
      </button>
      {open && (
        <DialogPanel
          title={title ?? (typeof label === 'string' ? label : id)}
          closeLabel={panelOptions.closeLabel}
          onClose={() => setOpen(() => false)}
          className="tool-pill-body"
        >
          {children}
        </DialogPanel>
      )}
    </div>
  );
}
