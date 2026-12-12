import React, { useEffect, useRef, useState } from 'react';
import {
  ActiveCorpus,
  BookMetadataRow,
  InspectCorpusPool,
  InspectCorpusSample,
  ParsedQuery,
  buildCorpusRequest,
  buildNbItemUrl,
  corpusFromHits,
  inspectCorpus,
  fetchDocsInOrder,
  normalizeAuthorName,
} from '../api';
import { BookClustering, BookTermMatrix, clusterBooks, fetchBookTermMatrix } from '../bookClusters';
import { UiStrings } from '../i18n';
import { PendingStatus } from './PendingStatus';
import { ViewTileSlot } from '../ViewTileSlot';
import { ToolPill } from '../PillMode';

interface InspectCorpusViewProps {
  t: UiStrings;
  baseUrl: string;
  corpus: ActiveCorpus;
  parsedList: ParsedQuery[];
  /** The collection searched; a change fetches a new list. */
  doctypeKey: string;
  doctype: string[];
  /** Makes a corpus the active one (and saves it under My corpora). */
  onCorpusChange: (corpus: ActiveCorpus) => void;
}

/** Documents with hits to draw from: the server gives a fixed sample of this size. */
const POOL_SIZE = 1000;
const SHOW = 20;

type DocsLayout = 'list' | 'covers' | 'clusters';
const DOCS_LAYOUTS: DocsLayout[] = ['list', 'covers', 'clusters'];
const DOCS_LAYOUT_KEY = 'neo-dhlab-docs-layout';
const CLUSTER_K_KEY = 'neo-dhlab-docs-clusters';
const CLUSTER_KS = [2, 3, 4, 5, 6, 7, 8];
/** Covers shown per cluster. */
const CLUSTER_SHOW = 6;

function loadDocsLayout(): DocsLayout {
  try {
    const v = localStorage.getItem(DOCS_LAYOUT_KEY);
    return v === 'covers' || v === 'clusters' ? v : 'list';
  } catch {
    return 'list';
  }
}

function loadClusterK(): number {
  try {
    const v = Number(localStorage.getItem(CLUSTER_K_KEY));
    return CLUSTER_KS.includes(v) ? v : 5;
  } catch {
    return 5;
  }
}

/**
 * The cover from Nettbiblioteket's IIIF image service, about 300 px tall: the book cover (C1), or for a
 * newspaper its first page (1_001). The service only takes the "0,h" size form: a standard ",h" returns
 * the full image (hundreds of kB).
 */
function coverUrl(urn: string | null | undefined): string | null {
  if (!urn || !/^URN:NBN:no-nb_/i.test(urn)) return null;
  const image = /_digavis_/i.test(urn) ? `${urn}-1_001_null` : `${urn}_C1`;
  return `https://www.nb.no/services/image/resolver/${image}/full/0,300/0/native.jpg`;
}

/** A cover that falls back to a quiet card with the title when there is no image. */
const Cover: React.FC<{ urn?: string | null; title: string; noCover: string }> = ({ urn, title, noCover }) => {
  const src = coverUrl(urn);
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="docs-cover docs-cover-empty" aria-hidden="true">
        <span className="docs-cover-empty-title">{title}</span>
        <span className="docs-cover-empty-note">{noCover}</span>
      </div>
    );
  }
  return (
    <div className="docs-cover">
      <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </div>
  );
};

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
 * A document list for the search: a random handful of the documents with hits, with title, author and date,
 * linked to Nettbiblioteket. Metadata only, no text. Meant to make the corpus visible and the engine's speed plain,
 * not to replace Nettbiblioteket's search.
 */
export const InspectCorpusView: React.FC<InspectCorpusViewProps> = ({
  t,
  baseUrl,
  corpus,
  parsedList,
  doctypeKey,
  doctype,
  onCorpusChange,
}) => {
  const [exprIndex, setExprIndex] = useState(0);
  const [layout, setLayoutState] = useState<DocsLayout>(loadDocsLayout);
  const setLayout = (next: DocsLayout) => {
    setLayoutState(next);
    try {
      localStorage.setItem(DOCS_LAYOUT_KEY, next);
    } catch {
      // ignore storage errors
    }
  };
  const [clusterK, setClusterKState] = useState<number>(loadClusterK);
  const setClusterK = (k: number) => {
    setClusterKState(k);
    try {
      localStorage.setItem(CLUSTER_K_KEY, String(k));
    } catch {
      // ignore storage errors
    }
  };
  const parsed = parsedList[Math.min(exprIndex, parsedList.length - 1)] ?? null;
  const [pool, setPool] = useState<Pool | null>(null);
  // The book × collocate matrix for the pool, fetched once per pool; the clustering is redone in the browser.
  const [matrix, setMatrix] = useState<(BookTermMatrix & { key: string; ms_total: number }) | null>(null);
  const [clusterView, setClusterView] = useState<{
    key: string;
    k: number;
    clustering: BookClustering;
    samples: BookMetadataRow[][];
  } | null>(null);
  const [clusterLoading, setClusterLoading] = useState(false);
  const [clusterError, setClusterError] = useState<string | null>(null);
  const clusterAbortRef = useRef<AbortController | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Picked documents stay picked across new samples and searches, until a corpus is made of them.
  const [picks, setPicks] = useState<Map<number, BookMetadataRow>>(() => new Map());
  const [making, setMaking] = useState(false);
  const [made, setMade] = useState<{ label: string; size: number } | null>(null);
  const [makeError, setMakeError] = useState<string | null>(null);
  const togglePick = (m: BookMetadataRow) =>
    setPicks((prev) => {
      const next = new Map(prev);
      if (next.has(m.dhlabid)) next.delete(m.dhlabid);
      else next.set(m.dhlabid, m);
      return next;
    });

  const applyNewCorpus = (label: string, corpusToken: string, size: number, source: string) => {
    onCorpusChange({
      enabled: true,
      label,
      corpusToken,
      filterIds: [],
      size,
      sourceDescription: source,
      doctype: doctype.length > 0 ? doctype : undefined,
    });
    setMade({ label, size });
  };

  const makeFromHits = async () => {
    if (!parsed) return;
    setMaking(true);
    setMakeError(null);
    try {
      const res = await corpusFromHits(baseUrl, parsed, corpus);
      const label = t.docsCorpusAllLabel(parsed.raw, corpus.enabled ? corpus.label : null);
      applyNewCorpus(label, res.corpusToken, res.size, `Roaring (${res.ms} ms)`);
    } catch (err) {
      setMakeError(err instanceof Error ? err.message : String(err));
    } finally {
      setMaking(false);
    }
  };

  const makeFromPicks = async () => {
    if (!parsed || picks.size === 0) return;
    setMaking(true);
    setMakeError(null);
    try {
      const { data, clientMs } = await buildCorpusRequest(baseUrl, { dhlabids: [...picks.keys()] });
      const label = t.docsCorpusPickedLabel(parsed.raw, picks.size);
      applyNewCorpus(label, data.corpusToken, data.size, `Roaring (${clientMs} ms)`);
      setPicks(new Map());
    } catch (err) {
      setMakeError(err instanceof Error ? err.message : String(err));
    } finally {
      setMaking(false);
    }
  };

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
        { show: SHOW, poolSize: POOL_SIZE, pool: reused },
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

  // Clusters: the matrix once per pool, then k-means and a few covers per cluster.
  useEffect(() => {
    if (layout !== 'clusters' || !parsed || !pool || pool.key !== key || !pool.corpusToken) return;
    if (clusterView && clusterView.key === key && clusterView.k === clusterK) return;
    clusterAbortRef.current?.abort();
    const ctrl = new AbortController();
    clusterAbortRef.current = ctrl;
    const signal = ctrl.signal;
    const poolNow = pool;
    setClusterLoading(true);
    setClusterError(null);
    void (async () => {
      try {
        let m = matrix && matrix.key === key ? matrix : null;
        if (!m) {
          const t0 = performance.now();
          const fetched = await fetchBookTermMatrix(baseUrl, parsed, corpus, poolNow.corpusToken!, signal);
          m = { ...fetched, key, ms_total: Math.round(performance.now() - t0) };
          if (signal.aborted) return;
          setMatrix(m);
        }
        const clustering = clusterBooks(m, clusterK);
        // The most typical documents of each cluster, in one metadata call.
        const top = clustering.clusters.map((c) => c.ids.slice(0, CLUSTER_SHOW));
        const rows = await fetchDocsInOrder(baseUrl, top.flat(), signal);
        const byId = new Map(rows.map((r) => [r.dhlabid, r]));
        const samples = top.map((ids) => ids.map((id) => byId.get(id)).filter((r): r is BookMetadataRow => Boolean(r)));
        if (signal.aborted) return;
        setClusterView({ key, k: clusterK, clustering, samples });
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setClusterError(err instanceof Error ? err.message : String(err));
      } finally {
        if (clusterAbortRef.current === ctrl) setClusterLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, key, pool, clusterK, baseUrl]);

  useEffect(() => () => clusterAbortRef.current?.abort(), []);

  const makeFromCluster = async (ids: number[], words: string[]) => {
    if (!parsed || ids.length === 0) return;
    setMaking(true);
    setMakeError(null);
    try {
      const { data, clientMs } = await buildCorpusRequest(baseUrl, { dhlabids: ids });
      applyNewCorpus(t.docsCorpusClusterLabel(parsed.raw, words.slice(0, 3)), data.corpusToken, data.size, `Roaring (${clientMs} ms)`);
    } catch (err) {
      setMakeError(err instanceof Error ? err.message : String(err));
    } finally {
      setMaking(false);
    }
  };

  if (!parsed) {
    return (
      <div className="panel-inner">
        <p className="muted">{t.docsEmptyHint}</p>
      </div>
    );
  }

  const totalMs = sample ? sample.poolMs + sample.ms.metadata : 0;

  const renderCard = (m: BookMetadataRow, extra?: string) => {
    const url = buildNbItemUrl(m.urn, parsed);
    const date = formatDate(m);
    const author = normalizeAuthorName(m.authors);
    const place = [m.city, m.publisher].filter(Boolean).join(': ');
    const title = m.title || String(m.dhlabid);
    const body = (
      <>
        <Cover urn={m.urn} title={title} noCover={t.docsNoCover} />
        <span className="docs-card-title">{title}</span>
        {date && <span className="docs-card-year muted">{date}</span>}
        {extra && <span className="docs-card-typicality">{extra}</span>}
        {/* More on hover or focus: author, full title, place. */}
        <span className="docs-card-more" aria-hidden="true">
          <strong>{title}</strong>
          {[author, date, place].filter(Boolean).join(' · ')}
        </span>
      </>
    );
    const label = [title, author, date, place, extra].filter(Boolean).join(', ');
    const picked = picks.has(m.dhlabid);
    return (
      <li key={m.dhlabid} className={`docs-card${picked ? ' is-picked' : ''}`}>
        <button
          type="button"
          className="docs-pick"
          aria-pressed={picked}
          aria-label={t.docsPick(title)}
          title={t.docsPick(title)}
          onClick={() => togglePick(m)}
        >
          <span aria-hidden="true">✓</span>
        </button>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label}>
            {body}
          </a>
        ) : (
          <div tabIndex={0} aria-label={label}>
            {body}
          </div>
        )}
      </li>
    );
  };


  return (
    <div className="panel-inner docs-view">
      <div className="docs-toolbar">
        <ViewTileSlot />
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
        {layout !== 'clusters' && (
          <button type="button" className="btn-secondary" disabled={loading || !pool?.ids.length} onClick={() => void run(true)}>
            ↻ {t.docsNewSample}
          </button>
        )}
        {pool && pool.key === key && pool.docs > 0 && (
          <button type="button" className="btn-secondary" disabled={making} onClick={() => void makeFromHits()}>
            {making ? t.docsMaking : t.docsMakeAll(pool.docs)}
          </button>
        )}
        {picks.size > 0 && (
          <>
            <button type="button" className="btn-primary docs-make-picked" disabled={making} onClick={() => void makeFromPicks()}>
              {t.docsMakePicked(picks.size)}
            </button>
            <button type="button" className="btn-tiny" onClick={() => setPicks(new Map())}>
              {t.docsClearPicks}
            </button>
          </>
        )}
      </div>

      {made && (
        <div className="docs-made" role="status">
          <p>{t.docsCorpusMade(made.label, made.size)}</p>
          <button type="button" className="dialog-panel-close" aria-label={t.closeBtn} title={t.closeBtn} onClick={() => setMade(null)}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      )}
      {makeError && (
        <div role="alert" className="error-banner">
          {makeError}
        </div>
      )}

      <ToolPill id="docs-layout" label={t.docsLayoutLabel}>
        <div className="docs-layout-row">
          <span className="docs-layout-label">{t.docsLayoutLabel}</span>
          <div className="view-switch" role="group" aria-label={t.docsLayoutLabel}>
            {DOCS_LAYOUTS.map((l) => (
              <button
                key={l}
                type="button"
                className="view-switch-btn"
                aria-pressed={layout === l}
                onClick={() => setLayout(l)}
              >
                {l === 'list' ? t.docsLayoutList : l === 'covers' ? t.docsLayoutCovers : t.docsLayoutClusters}
              </button>
            ))}
          </div>
        </div>
        {layout === 'clusters' && (
          <label className="docs-layout-row">
            <span className="docs-layout-label">{t.docsClusterCount}</span>
            <select value={clusterK} onChange={(e) => setClusterK(Number(e.target.value))}>
              {CLUSTER_KS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        )}
      </ToolPill>

      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}
      {loading && <PendingStatus label={t.docsLoading} />}

      {layout === 'clusters' && (
        <>
          {clusterError && (
            <div role="alert" className="error-banner">
              {clusterError}
            </div>
          )}
          {clusterLoading && <PendingStatus label={t.docsClustering} />}
          {clusterView && clusterView.key === key && (
            <>
              <ol className="docs-clusters">
                {clusterView.clustering.clusters.map((c, i) => (
                  <li key={i} className="docs-cluster">
                    <div className="docs-cluster-head">
                      <span className="docs-cluster-size">{t.docsClusterHead(c.ids.length)}</span>
                      <span className="docs-cluster-words">{c.words.join(', ')}</span>
                      <button
                        type="button"
                        className="btn-secondary docs-cluster-make"
                        disabled={making}
                        onClick={() => void makeFromCluster(c.ids, c.words)}
                      >
                        {t.docsClusterMake}
                      </button>
                    </div>
                    <ol className="docs-grid docs-cluster-grid">
                      {(clusterView.samples[i] ?? []).map((m) =>
                        renderCard(m, t.docsTypicality(c.typicality[c.ids.indexOf(m.dhlabid)] ?? 0))
                      )}
                    </ol>
                  </li>
                ))}
              </ol>
              {clusterView.clustering.unassigned.length > 0 && (
                <p className="muted docs-note">{t.docsClustersUnassigned(clusterView.clustering.unassigned.length)}</p>
              )}
              {matrix && matrix.key === key && (
                <p className="muted docs-note">
                  {t.docsClustersNote(
                    matrix.books.length - clusterView.clustering.unassigned.length,
                    matrix.words.length,
                    matrix.ms_total / 1000
                  )}
                </p>
              )}
            </>
          )}
        </>
      )}

      {layout !== 'clusters' && pool && pool.key === key && sample && (
        <>
          <p className="docs-summary">
            {t.docsSummary(pool.docs, sample.rows.length)}{' '}
            <span className="muted">
              {t.docsTiming(totalMs, sample.poolMs, sample.ms.metadata)}
            </span>
          </p>
          {sample.rows.length === 0 && <p className="muted">{t.docsNone}</p>}
          {layout === 'covers' ? (
            <ol className="docs-grid">
              {sample.rows.map((m) => renderCard(m))}
            </ol>
          ) : (
          <ol className="docs-list">
            {sample.rows.map((m) => {
              const url = buildNbItemUrl(m.urn, parsed);
              const date = formatDate(m);
              const place = [m.city, m.publisher].filter(Boolean).join(': ');
              return (
                <li key={m.dhlabid} className={`docs-item${picks.has(m.dhlabid) ? ' is-picked' : ''}`}>
                  <input
                    type="checkbox"
                    className="docs-item-pick"
                    checked={picks.has(m.dhlabid)}
                    aria-label={t.docsPick(m.title || String(m.dhlabid))}
                    onChange={() => togglePick(m)}
                  />
                  <div className="docs-title">
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {m.title || m.dhlabid}
                      </a>
                    ) : (
                      <span>{m.title || m.dhlabid}</span>
                    )}
                  </div>
                  <div className="docs-meta muted">
                    {[normalizeAuthorName(m.authors), date, place].filter(Boolean).join(' · ')}
                  </div>
                </li>
              );
            })}
          </ol>
          )}
          <p className="muted docs-note">{t.docsNote}</p>
        </>
      )}
    </div>
  );
};
