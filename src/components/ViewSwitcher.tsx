import React, { useEffect, useRef, useState } from 'react';

export interface ViewOption<Id extends string> {
  id: Id;
  label: string;
  icon: string;
}

/**
 * The tile at the top left of the results panel: it names the current view and opens a menu of
 * the others. In tile mode it replaces the tab rail, so the view is changed on the panel itself.
 */
export function ViewSwitcher<Id extends string>({
  views,
  active,
  onSelect,
  label,
  extra,
}: {
  views: ViewOption<Id>[];
  active: Id;
  onSelect: (id: Id) => void;
  /** Accessible name of the button and the menu, e.g. "Change view". */
  label: string;
  /** Shown right after the tile, e.g. the button for the view's options. */
  extra?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = views.find((v) => v.id === active) ?? views[0];

  // Close on a click outside or Escape; Escape returns focus to the tile.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Opening puts focus on the current view, so arrows and Enter work at once.
  useEffect(() => {
    if (!open) return;
    const idx = Math.max(0, views.findIndex((v) => v.id === active));
    itemRefs.current[idx]?.focus();
  }, [open, active, views]);

  const choose = (id: Id) => {
    setOpen(false);
    buttonRef.current?.focus();
    if (id !== active) onSelect(id);
  };

  const onMenuKey = (e: React.KeyboardEvent, idx: number) => {
    let next: number | null = null;
    if (e.key === 'ArrowDown') next = (idx + 1) % views.length;
    else if (e.key === 'ArrowUp') next = (idx - 1 + views.length) % views.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = views.length - 1;
    else if (e.key === 'Tab') setOpen(false);
    if (next !== null) {
      e.preventDefault();
      itemRefs.current[next]?.focus();
    }
  };

  return (
    <div className="view-switcher" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="view-switcher-tile"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="view-switcher-icon" aria-hidden="true">
          {current.icon}
        </span>
        <span className="view-switcher-label">{current.label}</span>
        <span className="view-switcher-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {extra}
      {open && (
        <div className="view-switcher-menu" role="menu" aria-label={label}>
          {views.map((v, idx) => (
            <button
              key={v.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={v.id === active}
              tabIndex={-1}
              className="view-switcher-item"
              onClick={() => choose(v.id)}
              onKeyDown={(e) => onMenuKey(e, idx)}
            >
              <span className="view-switcher-icon" aria-hidden="true">
                {v.icon}
              </span>
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
