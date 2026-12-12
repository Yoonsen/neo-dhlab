import { useRef, useState } from 'react';
import { DialogPanel } from './DialogPanel';
import type { UiStrings } from '../i18n';

/**
 * The load on the server, in the top bar: a dot (green, amber when searches queue, grey while
 * the API answers nothing), the response time and the number of others' searches. Clicking
 * opens a small box that says what the numbers mean. Whom the other searches belong to is
 * never shown.
 */
export function ServerStatus({
  t,
  ok,
  ms,
  others,
  queued,
  lastMinute,
  extra,
}: {
  t: UiStrings;
  ok: boolean;
  ms: number | null;
  others: number | null;
  queued: number | null;
  lastMinute: number | null;
  extra?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tone = !ok ? 'status-wait' : (queued ?? 0) > 0 ? 'status-busy' : 'status-ok';
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  return (
    <div className="server-status">
      <button
        ref={buttonRef}
        type="button"
        className={`status-pill status-btn ${tone}`}
        aria-expanded={open}
        aria-label={t.serverStatusTitle}
        title={t.serverStatusTitle}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="status-dot" aria-hidden="true" />
        <span>{ok && ms !== null ? `${ms} ms` : 'API'}</span>
        {(others ?? 0) > 0 && <span className="status-others">· {others}</span>}
      </button>
      {open && (
        <DialogPanel title={t.serverStatusTitle} closeLabel={t.closeBtn} onClose={close} className="server-status-dialog">
          <dl className="server-status-list">
            <dt>{t.serverResponse}</dt>
            <dd>{ok && ms !== null ? `${ms} ms` : t.serverNoAnswer}</dd>
            <dt>{t.serverOthersLabel}</dt>
            <dd>{others ?? '–'}</dd>
            <dt>{t.serverQueuedLabel}</dt>
            <dd>{queued ?? '–'}</dd>
            <dt>{t.serverLastMinuteLabel}</dt>
            <dd>{lastMinute ?? '–'}</dd>
          </dl>
          <p className="server-status-note">{t.serverStatusNote}</p>
          {extra}
        </DialogPanel>
      )}
    </div>
  );
}
