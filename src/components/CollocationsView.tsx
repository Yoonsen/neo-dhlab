import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  ActiveCorpus,
  addReferenceMeasures,
  CollocationRow,
  CollocationsDistResponse,
  fetchCollocationsDist,
  ParsedQuery,
  isResponseCacheEnabled,
  resolveEffectiveCorpus,
} from '../api';
import { downloadExcelFile } from '../excelExport';
import { UiStrings } from '../i18n';
import { ToolPill } from '../PillMode';
import { ViewTileSlot } from '../ViewTileSlot';

interface CollocationsViewProps {
  t: UiStrings;
  baseUrl: string;
  corpus: ActiveCorpus;
  parsed: ParsedQuery;
  parsedList: ParsedQuery[];
  onSelectParsed: (p: ParsedQuery) => void;
  onInspectInConcordance: (collocateWord: string) => void;
}

type DirectionMode = 'both' | 'before' | 'after' | 'split';
/** Largest sample for local measures: 50 000 newspaper hits take 33 s with them against 13 s without. */
const LOCAL_MAX_SAMPLE = 10000;

type SortBy = 'word' | 'counts' | 'dist' | 'sd' | 'z' | 'g' | 'ratio' | 'tfidf' | 'localScore' | 'localRatio';
type SortDir = 'asc' | 'desc';

const DEFAULT_PUNCT_STOP = new Set([
  '.',
  ',',
  ':',
  ';',
  '!',
  '?',
  '-',
  '–',
  '—',
  '"',
  '«',
  '»',
  '(',
  ')',
  '[',
  ']',
  "'",
  '/',
]);

interface CachedCollocationResult {
  mainData: CollocationsDistResponse | null;
  beforeData: CollocationsDistResponse | null;
  afterData: CollocationsDistResponse | null;
  clientMs: number;
  /** The rows carry G, ratio and tf-idf against the collection. */
  withRef?: boolean;
}

const COLLOCATION_CACHE = new Map<string, CachedCollocationResult>();

export const CollocationsView: React.FC<CollocationsViewProps> = ({
  t,
  baseUrl,
  corpus,
  parsed,
  parsedList,
  onSelectParsed,
  onInspectInConcordance,
}) => {
  const dirSelectId = useId();
  const winSelectId = useId();
  const sampleSelectId = useId();
  const perBookSelectId = useId();
  const filterInputId = useId();
  const foldCheckId = useId();
  const hidePunctCheckId = useId();
  const expectedCheckId = useId();
  const captionId = useId();

  const [dirMode, setDirMode] = useState<DirectionMode>('split');
  const [collWindow, setCollWindow] = useState<number>(5);
  const [foldCase, setFoldCase] = useState<boolean>(true);
  const [hidePunct, setHidePunct] = useState<boolean>(true);
  /** The server's own expected (slow over newspapers: every collocate is looked up in every shard). */
  const [includeExpected, setIncludeExpected] = useState<boolean>(false);
  /** G, ratio and tf-idf against the whole collection, computed in the app (needs fold). */
  const [refStatus, setRefStatus] = useState<'off' | 'loading' | 'done' | 'error'>('off');
  const [sampleSize, setSampleSize] = useState<number>(5000);
  /** Local measures (the sampled documents as their own reference) need fold and cost more with large samples. */
  const useLocal = foldCase && sampleSize <= LOCAL_MAX_SAMPLE;
  const [perBook, setPerBook] = useState<number>(10);
  const [sortBy, setSortBy] = useState<SortBy>('counts');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [wordFilter, setWordFilter] = useState<string>('');

  const handleHeaderSort = (col: SortBy) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      // Naturlig standardretning: høyest først ('desc') for counts, z, g, ratio; lavest først ('asc') for word, dist, sd
      setSortDir(
        col === 'counts' ||
          col === 'z' ||
          col === 'g' ||
          col === 'ratio' ||
          col === 'tfidf' ||
          col === 'localScore' ||
          col === 'localRatio'
          ? 'desc'
          : 'asc'
      );
    }
  };

  const renderSortArrow = (col: SortBy) => {
    if (sortBy !== col) return <span className="sort-indicator-muted">↕</span>;
    return (
      <span className="sort-indicator-active">
        {sortDir === 'asc' ? '▲' : '▼'}
      </span>
    );
  };

  const getAriaSort = (
    col: SortBy
  ): 'ascending' | 'descending' | 'none' => {
    if (sortBy !== col) return 'none';
    return sortDir === 'asc' ? 'ascending' : 'descending';
  };

  const [mainData, setMainData] = useState<CollocationsDistResponse | null>(null);
  const [beforeData, setBeforeData] = useState<CollocationsDistResponse | null>(null);
  const [afterData, setAfterData] = useState<CollocationsDistResponse | null>(null);
  const [clientMs, setClientMs] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Oppdater medgått tid mens /collocations_dist jobber på serveren
  useEffect(() => {
    if (!loading) {
      setElapsedSec(0);
      return;
    }
    const t0 = performance.now();
    const id = window.setInterval(() => {
      setElapsedSec((performance.now() - t0) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [loading]);

  // Hent kollokasjoner når aktivt uttrykk, korpus eller kollokasjonsinnstillinger endres
  useEffect(() => {
    if (!parsed || parsed.terms.length === 0) {
      setMainData(null);
      setBeforeData(null);
      setAfterData(null);
      return;
    }

    const cacheKey = JSON.stringify({
      raw: parsed.raw,
      terms: parsed.terms,
      termGroups: parsed.termGroups,
      matchMode: parsed.matchMode,
      win: parsed.window,
      sym: parsed.symmetric,
      corpus: corpus.enabled
        ? corpus.corpusToken ?? corpus.filterIds.join(',')
        : 'all',
      dirMode,
      collWindow,
      foldCase,
      includeExpected,
      sampleSize,
      perBook,
    });

    const cached = isResponseCacheEnabled() ? COLLOCATION_CACHE.get(cacheKey) : undefined;
    if (cached) {
      setMainData(cached.mainData);
      setBeforeData(cached.beforeData);
      setAfterData(cached.afterData);
      setClientMs(cached.clientMs);
      setLoading(false);
      setError(null);
      setRefStatus(cached.withRef ? 'done' : 'off');
      return;
    }

    const ctrl = new AbortController();
    // Without the server's expected, and with fold, G/ratio/tf-idf come from the collection: one cheap /counts
    // call after the table is shown.
    const useRef = foldCase && !includeExpected;
    const addRefs = async (entry: CachedCollocationResult) => {
      if (!useRef) return;
      setRefStatus('loading');
      try {
        const parts = [entry.mainData, entry.beforeData, entry.afterData];
        const present = parts.filter((x): x is CollocationsDistResponse => x !== null);
        const done = await addReferenceMeasures(baseUrl, present, ctrl.signal);
        if (ctrl.signal.aborted) return;
        let k = 0;
        const [m, b, a] = parts.map((x) => (x === null ? null : done[k++]));
        setMainData(m);
        setBeforeData(b);
        setAfterData(a);
        setRefStatus('done');
        COLLOCATION_CACHE.set(cacheKey, { ...entry, mainData: m, beforeData: b, afterData: a, withRef: true });
      } catch {
        if (ctrl.signal.aborted) return;
        setRefStatus('error');
      }
    };
    const run = async () => {
      setLoading(true);
      setError(null);
      setRefStatus(useRef ? 'loading' : 'off');
      try {
        const { corpus: effCorpus, extraMs } = await resolveEffectiveCorpus(
          baseUrl,
          parsed,
          corpus,
          ctrl.signal
        );
        if (ctrl.signal.aborted) return;

        if (dirMode === 'split') {
          const t0 = performance.now();
          const [resBefore, resAfter] = await Promise.all([
            fetchCollocationsDist(
              baseUrl,
              parsed,
              effCorpus,
              {
                before: collWindow,
                after: 0,
                fold: foldCase,
                sampleSize,
                perBook,
                limit: 1000,
                expected: includeExpected,
                local: useLocal,
              },
              ctrl.signal
            ),
            fetchCollocationsDist(
              baseUrl,
              parsed,
              effCorpus,
              {
                before: 0,
                after: collWindow,
                fold: foldCase,
                sampleSize,
                perBook,
                limit: 1000,
                expected: includeExpected,
                local: useLocal,
              },
              ctrl.signal
            ),
          ]);
          if (ctrl.signal.aborted) return;
          const totalMs = Math.round(performance.now() - t0) + extraMs;
          setBeforeData(resBefore.data);
          setAfterData(resAfter.data);
          setMainData(null);
          setClientMs(totalMs);
          const entry = {
            mainData: null,
            beforeData: resBefore.data,
            afterData: resAfter.data,
            clientMs: totalMs,
          };
          COLLOCATION_CACHE.set(cacheKey, entry);
          setLoading(false);
          void addRefs(entry);
        } else {
          const before = dirMode === 'after' ? 0 : collWindow;
          const after = dirMode === 'before' ? 0 : collWindow;
          const { data, clientMs: cMs } = await fetchCollocationsDist(
            baseUrl,
            parsed,
            effCorpus,
            {
              before,
              after,
              fold: foldCase,
              sampleSize,
              perBook,
              limit: 1500,
              expected: includeExpected,
              local: useLocal,
            },
            ctrl.signal
          );
          if (ctrl.signal.aborted) return;
          const totalMs = cMs + extraMs;
          setMainData(data);
          setBeforeData(null);
          setAfterData(null);
          setClientMs(totalMs);
          const entry = {
            mainData: data,
            beforeData: null,
            afterData: null,
            clientMs: totalMs,
          };
          COLLOCATION_CACHE.set(cacheKey, entry);
          setLoading(false);
          void addRefs(entry);
        }
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    };

    void run();
    return () => ctrl.abort();
  }, [
    baseUrl,
    collWindow,
    corpus,
    dirMode,
    foldCase,
    includeExpected,
    parsed,
    perBook,
    sampleSize,
    useLocal,
  ]);

  // Filtrer og sorter en liste med CollocationRow
  const processRows = (
    rows: CollocationRow[] | undefined
  ): CollocationRow[] => {
    if (!rows) return [];
    const q = wordFilter.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (hidePunct && DEFAULT_PUNCT_STOP.has(r.word)) return false;
      if (q && !r.word.toLowerCase().includes(q)) return false;
      return true;
    });

    const mul = sortDir === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'word') {
        return mul * a.word.localeCompare(b.word, 'nb-NO');
      }
      if (sortBy === 'counts') {
        if (a.counts !== b.counts) return mul * (a.counts - b.counts);
        return (a.dist ?? 999) - (b.dist ?? 999);
      }

      const getVal = (row: CollocationRow): number | null => {
        if (sortBy === 'dist') return row.dist;
        if (sortBy === 'sd') return row.sd ?? null;
        if (sortBy === 'z') return row.z ?? null;
        if (sortBy === 'g') return row.g ?? null;
        if (sortBy === 'ratio') return row.ratio ?? null;
        if (sortBy === 'tfidf') return row.tfidf ?? null;
        if (sortBy === 'localScore') return row.localScore ?? null;
        if (sortBy === 'localRatio') return row.localRatio ?? null;
        return null;
      };

      const aVal = getVal(a);
      const bVal = getVal(b);
      const aValid = aVal !== null && Number.isFinite(aVal);
      const bValid = bVal !== null && Number.isFinite(bVal);
      // Rader uten gyldig verdi (dist === null fordi counts < 5) legges alltid nederst
      if (aValid && !bValid) return -1;
      if (!aValid && bValid) return 1;
      if (!aValid && !bValid) return b.counts - a.counts;
      if (aVal !== bVal) return mul * ((aVal as number) - (bVal as number));
      return b.counts - a.counts;
    });
  };

  const processedMain = useMemo(
    () => processRows(mainData?.rows),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hidePunct, mainData, sortBy, sortDir, wordFilter]
  );

  const processedBefore = useMemo(
    () => processRows(beforeData?.rows),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [beforeData, hidePunct, sortBy, sortDir, wordFilter]
  );

  const processedAfter = useMemo(
    () => processRows(afterData?.rows),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [afterData, hidePunct, sortBy, sortDir, wordFilter]
  );

  const formatMetric = (val: number | null | undefined, digits = 2) => {
    if (val === null || val === undefined || !Number.isFinite(val)) return '—';
    return val.toFixed(digits);
  };

  const exportExcel = () => {
    if (dirMode === 'split') {
      if (!beforeData || !afterData) return;
      const maxLen = Math.max(processedBefore.length, processedAfter.length);
      const matrix: (string | number)[][] = [
        [
          'foran_ord',
          'foran_antall',
          'foran_dist',
          'foran_sd',
          'foran_z',
          'foran_G',
          'foran_ratio',
          'foran_tfidf',
          'foran_lokal_G_phi',
          'foran_lokal_ratio',
          'etter_ord',
          'etter_antall',
          'etter_dist',
          'etter_sd',
          'etter_z',
          'etter_G',
          'etter_ratio',
          'etter_tfidf',
          'etter_lokal_G_phi',
          'etter_lokal_ratio',
        ],
      ];
      for (let i = 0; i < maxLen; i++) {
        const b = processedBefore[i];
        const a = processedAfter[i];
        matrix.push([
          b?.word ?? '',
          b?.counts ?? '',
          b && b.dist !== null ? b.dist : '',
          b && b.sd !== null && b.sd !== undefined ? b.sd : '',
          b && b.z !== null && b.z !== undefined ? b.z : '',
          b && b.g !== null && b.g !== undefined ? b.g : '',
          b && b.ratio !== null && b.ratio !== undefined ? b.ratio : '',
          b && b.tfidf != null ? b.tfidf : '',
          b?.localScore ?? '',
          b?.localRatio ?? '',
          a?.word ?? '',
          a?.counts ?? '',
          a && a.dist !== null ? a.dist : '',
          a && a.sd !== null && a.sd !== undefined ? a.sd : '',
          a && a.z !== null && a.z !== undefined ? a.z : '',
          a && a.g !== null && a.g !== undefined ? a.g : '',
          a && a.ratio !== null && a.ratio !== undefined ? a.ratio : '',
          a && a.tfidf != null ? a.tfidf : '',
          a?.localScore ?? '',
          a?.localRatio ?? '',
        ]);
      }
      downloadExcelFile(
        `kollokasjoner_foran_etter_${parsed.raw.replace(/\s+/g, '_')}.xlsx`,
        matrix
      );
      return;
    }

    if (!mainData || processedMain.length === 0) return;
    const matrix: (string | number)[][] = [
      [
        'word',
        'counts',
        'share_of_hits_pct',
        'dist',
        'sd',
        'z',
        'G',
        'ratio',
        'tfidf',
        'expected',
        'local_G',
        'phi',
        'local_G_phi',
        'local_ratio',
        'local_expected',
        'books',
        'books_expected',
        'mu0',
      ],
      ...processedMain.map((r) => [
        r.word,
        r.counts,
        mainData.hits > 0 ? Number(((r.counts / mainData.hits) * 100).toFixed(2)) : 0,
        r.dist !== null ? r.dist : '',
        r.sd !== null && r.sd !== undefined ? r.sd : '',
        r.z !== null && r.z !== undefined ? r.z : '',
        r.g !== null && r.g !== undefined ? r.g : '',
        r.ratio !== null && r.ratio !== undefined ? r.ratio : '',
        r.tfidf != null ? r.tfidf : '',
        r.expected !== null && r.expected !== undefined ? r.expected : '',
        r.localG ?? '',
        r.phi ?? '',
        r.localScore ?? '',
        r.localRatio ?? '',
        r.localExpected ?? '',
        r.books ?? '',
        r.booksExpected ?? '',
        mainData.mu0,
      ]),
    ];
    downloadExcelFile(
      `kollokasjoner_${parsed.raw.replace(/\s+/g, '_')}.xlsx`,
      matrix
    );
  };

  const activeStats = mainData ?? beforeData;
  /** Association columns: from the server (expected) or against the collection (fold, computed here). */
  const showAssoc = includeExpected || foldCase;
  /** Local columns when the server computed them. */
  const showLocal = Boolean(activeStats?.local);

  return (
    <div className="panel-inner">
      <div className="conc-toolbar">
        <ViewTileSlot />
        <ToolPill id="coll-options" label={t.pillOptions} summary={`${collWindow} · ${sampleSize.toLocaleString('nb-NO')}${foldCase ? ' · A/a' : ''}`}>
        <div className="conc-controls">
          {parsedList.length > 1 && (
            <div className="field-inline">
              <span>{t.exprLabel}</span>
              {parsedList.map((p) => (
                <button
                  key={p.raw}
                  type="button"
                  className={`example-chip ${
                    p.raw === parsed.raw ? 'example-chip-active' : ''
                  }`}
                  onClick={() => onSelectParsed(p)}
                >
                  <code>{p.raw}</code>
                </button>
              ))}
            </div>
          )}

          <div className="field-inline">
            <label htmlFor={dirSelectId}>{t.collDirLabel}</label>
            <select
              id={dirSelectId}
              value={dirMode}
              onChange={(e) => setDirMode(e.target.value as DirectionMode)}
            >
              <option value="both">{t.collDirBoth(collWindow)}</option>
              <option value="split">{t.collDirSplit(collWindow)}</option>
              <option value="before">{t.collDirBefore(collWindow)}</option>
              <option value="after">{t.collDirAfter(collWindow)}</option>
            </select>
          </div>

          <div className="field-inline">
            <label htmlFor={winSelectId}>{t.collWinLabel}</label>
            <select
              id={winSelectId}
              value={collWindow}
              onChange={(e) => setCollWindow(Number(e.target.value))}
            >
              <option value={1}>1 {t.wordsUnit}</option>
              <option value={2}>2 {t.wordsUnit}</option>
              <option value={3}>3 {t.wordsUnit}</option>
              <option value={5}>5 {t.wordsUnit}</option>
              <option value={10}>10 {t.wordsUnit}</option>
              <option value={15}>15 {t.wordsUnit}</option>
              <option value={20}>20 {t.wordsUnit}</option>
              <option value={25}>25 {t.wordsUnit}</option>
              <option value={35}>35 {t.wordsUnit}</option>
              <option value={50}>50 {t.wordsUnit}</option>
            </select>
          </div>

          <div className="field-inline" title="sampleSize">
            <label htmlFor={sampleSelectId}>{t.collSampleLabel}</label>
            <select
              id={sampleSelectId}
              value={sampleSize}
              onChange={(e) => setSampleSize(Number(e.target.value))}
            >
              <option value={1000}>1 000</option>
              <option value={2000}>2 000</option>
              <option value={5000}>5 000</option>
              <option value={15000}>15 000</option>
              <option value={30000}>30 000</option>
              <option value={50000}>50 000</option>
            </select>
          </div>

          <div className="field-inline" title="perBook">
            <label htmlFor={perBookSelectId}>{t.collPerBookLabel}</label>
            <select
              id={perBookSelectId}
              value={perBook}
              onChange={(e) => setPerBook(Number(e.target.value))}
            >
              <option value={1}>{t.collPerBook1}</option>
              <option value={3}>{t.collPerBookN(3)}</option>
              <option value={5}>{t.collPerBookN(5)}</option>
              <option value={10}>{t.collPerBookN(10)}</option>
              <option value={25}>{t.collPerBookN(25)}</option>
              <option value={50}>{t.collPerBookN(50)}</option>
            </select>
          </div>

          <div className="checkbox-inline">
            <input
              id={foldCheckId}
              type="checkbox"
              checked={foldCase}
              onChange={(e) => setFoldCase(e.target.checked)}
            />
            <label htmlFor={foldCheckId}>{t.collFoldLabel}</label>
          </div>

          <div className="checkbox-inline">
            <input
              id={hidePunctCheckId}
              type="checkbox"
              checked={hidePunct}
              onChange={(e) => setHidePunct(e.target.checked)}
            />
            <label htmlFor={hidePunctCheckId}>{t.collHidePunctLabel}</label>
          </div>

          <div className="checkbox-inline" title={t.collExpectedServerHint}>
            <input
              id={expectedCheckId}
              type="checkbox"
              checked={includeExpected}
              onChange={(e) => setIncludeExpected(e.target.checked)}
            />
            <label htmlFor={expectedCheckId}>{t.collExpectedServer}</label>
          </div>

          <div className="field-inline">
            <label htmlFor={filterInputId} className="visually-hidden">
              {t.collFilterPlaceholder}
            </label>
            <input
              id={filterInputId}
              type="search"
              placeholder={t.collFilterPlaceholder}
              value={wordFilter}
              onChange={(e) => setWordFilter(e.target.value)}
              style={{ inlineSize: '150px' }}
            />
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={exportExcel}
            disabled={
              loading ||
              (!mainData && !beforeData)
            }
          >
            {t.downloadExcel}
          </button>
        </div>
        </ToolPill>

        {activeStats && (
          <div className="muted" style={{ fontSize: '0.85rem' }}>
            {activeStats.hits.toLocaleString('nb-NO')} {t.colHits.toLowerCase()} ·{' '}
            {activeStats.books.toLocaleString('nb-NO')} {t.booksUnit} · μ₀ ={' '}
            <strong>{activeStats.mu0.toFixed(2)}</strong> ·{' '}
            <strong className="speed-highlight">{clientMs} ms</strong>
            {refStatus === 'loading' && <> · {t.collRefLoading}</>}
            {refStatus === 'done' && <> · {t.collRefNote}</>}
            {refStatus === 'error' && <> · {t.collRefError}</>}
            {!foldCase && !includeExpected && <> · {t.collRefNeedsFold}</>}
            {includeExpected && <> · {t.collExpectedServerHint}</>}
            {activeStats.local && activeStats.localDocs !== undefined && (
              <> · {t.collLocalNote(activeStats.localDocs.toLocaleString('nb-NO'))}</>
            )}
            {foldCase && !useLocal && <> · {t.collLocalTooLarge(LOCAL_MAX_SAMPLE.toLocaleString('nb-NO'))}</>}
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}

      {loading && (
        <div role="status" aria-live="polite" className="coll-progress-card">
          <div className="coll-progress-top">
            <span className="spinner" aria-hidden="true" />
            <div>
              <strong>
                {t.calculatingLabel} (<code>dist</code>, <code>sd</code>,{' '}
                <code>z</code>
                {includeExpected ? (
                  <>
                    , <code>G</code>, <code>ratio</code>
                  </>
                ) : null}
                ) — «{parsed.raw}»…
              </strong>
              <div className="muted" style={{ fontSize: '0.82rem' }}>
                {t.collLoadingSub(
                  sampleSize.toLocaleString('nb-NO'),
                  perBook,
                  collWindow
                )}{' '}
                · <strong>{elapsedSec.toFixed(1)} s</strong>
              </div>
            </div>
          </div>
          <div className="coll-progress-track" aria-hidden="true">
            <div className="coll-progress-fill" />
          </div>
        </div>
      )}

      {/* 1. ENKELTTABELL (Begge sider, Kun foran eller Kun etter) */}
      {dirMode !== 'split' && mainData && (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table>
            <caption id={captionId} className="visually-hidden">
              {t.tabCollocations}: {parsed.raw}
            </caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col" aria-sort={getAriaSort('word')}>
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('word')}
                  >
                    <span>{t.collColWord}</span>
                    {renderSortArrow('word')}
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort('counts')}>
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('counts')}
                  >
                    <span>{t.collColCount}</span>
                    {renderSortArrow('counts')}
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort('counts')}>
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('counts')}
                  >
                    <span>{t.collColShare}</span>
                    {renderSortArrow('counts')}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={getAriaSort('dist')}
                  title={`dist (μ₀ = ${mainData.mu0.toFixed(2)})`}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('dist')}
                  >
                    <span>{t.collColDist(mainData.mu0.toFixed(1))}</span>
                    {renderSortArrow('dist')}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={getAriaSort('sd')}
                  title="Standard deviation of distance in window (low sd = fixed position)"
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('sd')}
                  >
                    <span>{t.collColSd}</span>
                    {renderSortArrow('sd')}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={getAriaSort('z')}
                  title="z = (μ₀ − dist) / √(var₀ / n)"
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleHeaderSort('z')}
                  >
                    <span>{t.collColZ}</span>
                    {renderSortArrow('z')}
                  </button>
                </th>
                {showAssoc && (
                  <>
                    <th
                      scope="col"
                      aria-sort={getAriaSort('g')}
                      title="Log-likelihood G = n · ln(n/e) − n + e"
                    >
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleHeaderSort('g')}
                      >
                        <span>Log-likelihood (G)</span>
                        {renderSortArrow('g')}
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={getAriaSort('ratio')}
                      title="p(x|y) / p(x) = counts / expected"
                    >
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleHeaderSort('ratio')}
                      >
                        <span>Ratio</span>
                        {renderSortArrow('ratio')}
                      </button>
                    </th>
                    <th scope="col" aria-sort={getAriaSort('tfidf')} title={t.collTfidfTitle}>
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleHeaderSort('tfidf')}
                      >
                        <span>tf-idf</span>
                        {renderSortArrow('tfidf')}
                      </button>
                    </th>
                  </>
                )}
                {showLocal && (
                  <>
                    <th scope="col" aria-sort={getAriaSort('localScore')} title={t.collLocalScoreTitle}>
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleHeaderSort('localScore')}
                      >
                        <span>{t.collLocalScore}</span>
                        {renderSortArrow('localScore')}
                      </button>
                    </th>
                    <th scope="col" aria-sort={getAriaSort('localRatio')} title={t.collLocalRatioTitle}>
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleHeaderSort('localRatio')}
                      >
                        <span>{t.collLocalRatio}</span>
                        {renderSortArrow('localRatio')}
                      </button>
                    </th>
                    <th scope="col" title={t.collLocalBooksTitle}>
                      {t.collLocalBooks}
                    </th>
                  </>
                )}
                <th scope="col">{t.colConcordance}</th>
              </tr>
            </thead>
            <tbody>
              {processedMain.slice(0, 400).map((row, idx) => {
                const validDist = row.dist !== null;
                const sharePct =
                  mainData.hits > 0
                    ? ((row.counts / mainData.hits) * 100).toFixed(1)
                    : '0.0';
                // Beregn en nærhetsindikator (hvor mye nærmere 1.0 ordet ligger enn mu0)
                const closenessRatio =
                  validDist && row.dist !== null && mainData.mu0 > 1
                    ? Math.max(
                        0,
                        Math.min(
                          1,
                          (mainData.mu0 - row.dist) / (mainData.mu0 - 1)
                        )
                      )
                    : 0;

                return (
                  <tr key={row.word}>
                    <td className="muted">{idx + 1}</td>
                    <th scope="row">
                      <code>{row.word}</code>
                    </th>
                    <td>
                      <strong>{row.counts.toLocaleString('nb-NO')}</strong>
                    </td>
                    <td className="muted">{sharePct} %</td>
                    <td>
                      <div className="bdist-cell">
                        <strong>{formatMetric(row.dist, 2)}</strong>
                        {validDist && closenessRatio > 0.05 && (
                          <span
                            className="closeness-bar"
                            style={{
                              inlineSize: `${Math.round(closenessRatio * 48)}px`,
                            }}
                            title={`dist ${row.dist?.toFixed(
                              2
                            )} vs. μ₀ ${mainData.mu0.toFixed(2)}`}
                          />
                        )}
                      </div>
                    </td>
                    <td>{formatMetric(row.sd, 2)}</td>
                    <td>
                      <strong>{formatMetric(row.z, 2)}</strong>
                    </td>
                    {showAssoc && (
                      <>
                        <td>
                          <strong>{formatMetric(row.g, 1)}</strong>
                        </td>
                        <td>{formatMetric(row.ratio, 1)}</td>
                        <td>{formatMetric(row.tfidf, 1)}</td>
                      </>
                    )}
                    {showLocal && (
                      <>
                        <td>
                          <strong>{formatMetric(row.localScore, 1)}</strong>
                        </td>
                        <td>{formatMetric(row.localRatio, 1)}</td>
                        <td className="muted">
                          {row.books ?? '—'}
                          {typeof row.booksExpected === 'number' ? ` (${Math.round(row.booksExpected)})` : ''}
                        </td>
                      </>
                    )}
                    <td>
                      <button
                        type="button"
                        className="btn-tiny"
                        onClick={() => onInspectInConcordance(row.word)}
                      >
                        {t.showBtn}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. DELT VISNING: FORAN | ETTER SIDE OM SIDE */}
      {dirMode === 'split' && beforeData && afterData && (
        <div className="split-collocations-grid">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label={t.collColWordBefore}>
            <table>
              <caption className="table-caption">
                {t.collCaptionBefore(
                  parsed.anchorWord ?? parsed.terms[0]?.replace(/^\^/, '') ?? '',
                  collWindow,
                  beforeData.mu0.toFixed(1)
                )}
              </caption>
              <thead>
                <tr>
                  <th scope="col" aria-sort={getAriaSort('word')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('word')}
                    >
                      <span>{t.collColWordBefore}</span>
                      {renderSortArrow('word')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('counts')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('counts')}
                    >
                      <span>{t.collColCount}</span>
                      {renderSortArrow('counts')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('dist')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('dist')}
                    >
                      <span>dist</span>
                      {renderSortArrow('dist')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('sd')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('sd')}
                    >
                      <span>sd</span>
                      {renderSortArrow('sd')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('z')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('z')}
                    >
                      <span>z</span>
                      {renderSortArrow('z')}
                    </button>
                  </th>
                  {showAssoc && (
                    <>
                      <th scope="col" aria-sort={getAriaSort('g')}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('g')}
                        >
                          <span>G</span>
                          {renderSortArrow('g')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('ratio')}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('ratio')}
                        >
                          <span>ratio</span>
                          {renderSortArrow('ratio')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('tfidf')} title={t.collTfidfTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('tfidf')}
                        >
                          <span>tf-idf</span>
                          {renderSortArrow('tfidf')}
                        </button>
                      </th>
                    </>
                  )}
                  {showLocal && (
                    <>
                      <th scope="col" aria-sort={getAriaSort('localScore')} title={t.collLocalScoreTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('localScore')}
                        >
                          <span>{t.collLocalScore}</span>
                          {renderSortArrow('localScore')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('localRatio')} title={t.collLocalRatioTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('localRatio')}
                        >
                          <span>{t.collLocalRatio}</span>
                          {renderSortArrow('localRatio')}
                        </button>
                      </th>
                    </>
                  )}
                  <th scope="col">KWIC</th>
                </tr>
              </thead>
              <tbody>
                {processedBefore.slice(0, 200).map((row) => (
                  <tr key={row.word}>
                    <th scope="row">
                      <code>{row.word}</code>
                    </th>
                    <td>
                      <strong>{row.counts.toLocaleString('nb-NO')}</strong>
                    </td>
                    <td>{formatMetric(row.dist, 2)}</td>
                    <td>{formatMetric(row.sd, 2)}</td>
                    <td>
                      <strong>{formatMetric(row.z, 2)}</strong>
                    </td>
                    {showAssoc && (
                      <>
                        <td>{formatMetric(row.g, 1)}</td>
                        <td>{formatMetric(row.ratio, 1)}</td>
                        <td>{formatMetric(row.tfidf, 1)}</td>
                      </>
                    )}
                    {showLocal && (
                      <>
                        <td>
                          <strong>{formatMetric(row.localScore, 1)}</strong>
                        </td>
                        <td>{formatMetric(row.localRatio, 1)}</td>
                      </>
                    )}
                    <td>
                      <button
                        type="button"
                        className="btn-tiny"
                        onClick={() => onInspectInConcordance(row.word)}
                      >
                        {t.showBtn}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-wrapper" tabIndex={0} role="region" aria-label={t.collColWordAfter}>
            <table>
              <caption className="table-caption">
                {t.collCaptionAfter(
                  parsed.anchorWord ?? parsed.terms[0]?.replace(/^\^/, '') ?? '',
                  collWindow,
                  afterData.mu0.toFixed(1)
                )}
              </caption>
              <thead>
                <tr>
                  <th scope="col" aria-sort={getAriaSort('word')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('word')}
                    >
                      <span>{t.collColWordAfter}</span>
                      {renderSortArrow('word')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('counts')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('counts')}
                    >
                      <span>{t.collColCount}</span>
                      {renderSortArrow('counts')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('dist')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('dist')}
                    >
                      <span>dist</span>
                      {renderSortArrow('dist')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('sd')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('sd')}
                    >
                      <span>sd</span>
                      {renderSortArrow('sd')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={getAriaSort('z')}>
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleHeaderSort('z')}
                    >
                      <span>z</span>
                      {renderSortArrow('z')}
                    </button>
                  </th>
                  {showAssoc && (
                    <>
                      <th scope="col" aria-sort={getAriaSort('g')}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('g')}
                        >
                          <span>G</span>
                          {renderSortArrow('g')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('ratio')}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('ratio')}
                        >
                          <span>ratio</span>
                          {renderSortArrow('ratio')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('tfidf')} title={t.collTfidfTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('tfidf')}
                        >
                          <span>tf-idf</span>
                          {renderSortArrow('tfidf')}
                        </button>
                      </th>
                    </>
                  )}
                  {showLocal && (
                    <>
                      <th scope="col" aria-sort={getAriaSort('localScore')} title={t.collLocalScoreTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('localScore')}
                        >
                          <span>{t.collLocalScore}</span>
                          {renderSortArrow('localScore')}
                        </button>
                      </th>
                      <th scope="col" aria-sort={getAriaSort('localRatio')} title={t.collLocalRatioTitle}>
                        <button
                          type="button"
                          className="th-sort-btn"
                          onClick={() => handleHeaderSort('localRatio')}
                        >
                          <span>{t.collLocalRatio}</span>
                          {renderSortArrow('localRatio')}
                        </button>
                      </th>
                    </>
                  )}
                  <th scope="col">KWIC</th>
                </tr>
              </thead>
              <tbody>
                {processedAfter.slice(0, 200).map((row) => (
                  <tr key={row.word}>
                    <th scope="row">
                      <code>{row.word}</code>
                    </th>
                    <td>
                      <strong>{row.counts.toLocaleString('nb-NO')}</strong>
                    </td>
                    <td>{formatMetric(row.dist, 2)}</td>
                    <td>{formatMetric(row.sd, 2)}</td>
                    <td>
                      <strong>{formatMetric(row.z, 2)}</strong>
                    </td>
                    {showAssoc && (
                      <>
                        <td>{formatMetric(row.g, 1)}</td>
                        <td>{formatMetric(row.ratio, 1)}</td>
                        <td>{formatMetric(row.tfidf, 1)}</td>
                      </>
                    )}
                    {showLocal && (
                      <>
                        <td>
                          <strong>{formatMetric(row.localScore, 1)}</strong>
                        </td>
                        <td>{formatMetric(row.localRatio, 1)}</td>
                      </>
                    )}
                    <td>
                      <button
                        type="button"
                        className="btn-tiny"
                        onClick={() => onInspectInConcordance(row.word)}
                      >
                        {t.showBtn}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
