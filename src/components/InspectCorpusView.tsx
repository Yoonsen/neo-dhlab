import React, { useEffect, useRef, useState } from 'react';
import {
  ActiveCorpus,
  BookMetadataRow,
  InspectCorpusPool,
  InspectCorpusSample,
  ParsedQuery,
  buildNbItemUrl,
  inspectCorpus,
  normalizeAuthorName,
} from '../api';
import { UiStrings } from '../i18n';
import { PendingStatus } from './PendingStatus';

interface InspectCorpusViewProps {
  t: UiStrings;
  baseUrl: string;
  corpus: ActiveCorpus;
  parsedList: ParsedQuery[];
  /** The collection searched; a change fetches a new list. */
  doctypeKey: string;
}

/** Documents with hits to draw from: the server gives a fixed sample of this size. */
const POOL_SIZE = 1000;
/** Asked for per sample; some get no excerpt (the hit pair spans a paragraph break), so ask for a few more. */
const ASK = 25;
const SHOW = 20;

interface Pool extends InspectCorpusPool {
  key: string;
}

interface Sample extends InspectCorpusSample {
  poolMs: number;
}

/** 19501224 → 24.12.1950; a year alone stays a year. */
function formatDate(meta: BookMetadataRow & { timestamp?: number | string }): string {
  const ts = meta.timestamp != null ? String(meta.timestamp) : '';
  if (/^\d{8}$/.test(ts) && meta.doctype === 'digavis') {
    return `${Number(ts.slice(6, 8))}.${Number(ts.slice(4, 6))}.${ts.slice(0, 4)}`;
  }
  return meta.year != null ? String(meta.year) : '';
}

/**
 * A document list for the search: a random handful of the documents with hits, with title, author, date and one
 * excerpt each, linked to Nettbiblioteket. Meant to make the corpus visible and the engine's speed plain,
 * not to replace Nettbiblioteket's search.
 */
export const InspectCorpusView: React.FC<InspectCorpusViewProps> = ({ t, baseUrl, corpus, parsedList, doctypeKey }) => {
  const [exprIndex, setExprIndex] = useState(0);
  const parsed = parsedList[Math.min(exprIndex, parsedList.length - 1)] ?? null;
  const [pool, setPool] = useState<Pool | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const corpusKey = corpus.enabled ? `${corpus.corpusToken?.length ?? 0}:${corpus.size}:${corpus.label}` : 'all';
  const key = parsed ? `${parsed.raw}|${parsed.window}|${parsed.symmetric}|${corpusKey}|${doctypeKey}` : '';

  const run = async (reusePool: boolean) => {
    if (!parsed) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const signal = ctrl.signal;
    setLoading(true);
    setError(null);
    try {
      const reused = reusePool && pool?.key === key ? pool : undefined;
      const res = await inspectCorpus(
        baseUrl,
        parsed,
        corpus,
        { show: SHOW, ask: ASK, poolSize: POOL_SIZE, pool: reused },
        signal
      );
      if (signal.aborted) return;
      if (!reused) setPool({ ...res.pool, key });
      setSample({ ...res.sample, poolMs: res.poolReused ? 0 : res.pool.ms });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  };

  useEffect(() => {
    setSample(null);
    if (key) void run(false);
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, baseUrl]);

  if (!parsed) {
    return (
      <div className="panel-inner">
        <p className="muted">{t.docsEmptyHint}</p>
      </div>
    );
  }

  const totalMs = sample ? sample.poolMs + sample.ms.excerpts + sample.ms.metadata : 0;

  return (
    <div className="panel-inner docs-view">
      <div className="docs-toolbar">
        {parsedList.length > 1 && (
          <label className="docs-expr">
            {t.docsExprLabel}{' '}
            <select value={exprIndex} onChange={(e) => setExprIndex(Number(e.target.value))}>
              {parsedList.map((p, i) => (
                <option key={p.raw + i} value={i}>
                  {p.raw}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" className="btn-secondary" disabled={loading || !pool?.ids.length} onClick={() => void run(true)}>
          ↻ {t.docsNewSample}
        </button>
      </div>

      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}
      {loading && <PendingStatus label={t.docsLoading} />}

      {pool && pool.key === key && sample && (
        <>
          <p className="docs-summary">
            {t.docsSummary(pool.docs, sample.rows.length)}{' '}
            <span className="muted">
              {t.docsTiming(totalMs, sample.poolMs, sample.ms.excerpts, sample.ms.metadata)}
            </span>
          </p>
          {sample.rows.length === 0 && <p className="muted">{t.docsNone}</p>}
          <ol className="docs-list">
            {sample.rows.map((r) => {
              const m = sample.meta[r.dhlabid];
              const url = buildNbItemUrl(m?.urn, parsed, r.hit);
              const date = m ? formatDate(m) : '';
              const place = [m?.city, m?.publisher].filter(Boolean).join(': ');
              return (
                <li key={r.dhlabid} className="docs-item">
                  <div className="docs-title">
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {m?.title || r.dhlabid}
                      </a>
                    ) : (
                      <span>{m?.title || r.dhlabid}</span>
                    )}
                  </div>
                  <div className="docs-meta muted">
                    {[normalizeAuthorName(m?.authors), date, place].filter(Boolean).join(' · ')}
                  </div>
                  <div className="docs-excerpt">
                    …{r.left} <mark>{r.hit}</mark> {r.right}…
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="muted docs-note">{t.docsNote}</p>
        </>
      )}
    </div>
  );
};
