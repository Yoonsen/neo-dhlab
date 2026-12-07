import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMetadataRow,
  ChunksDetailResponse,
  DispersionQuery,
  fetchChunks,
  fetchDispersion,
  normalizeAuthorName,
} from '../api';
import { downloadExcelFile } from '../excelExport';
import { UiStrings } from '../i18n';
import { downloadPng, downloadSvg, fileStem } from '../svgExport';
import { SERIES_COLORS } from './TrendChart';

interface Props {
  t: UiStrings;
  baseUrl: string;
  /** One /dispersion query per typed search expression (words, OR-groups, phrases, NEAR). */
  queries: DispersionQuery[];
  bookIds: number[];
  knownMetadata: Record<number, BookMetadataRow>;
}

/** Smallest chunk the server gives (tokens). Larger chunks are sums of neighbours. */
const BASE_CHUNK = 300;
/** Neighbour counts to sum: 300, 600, 1 500, 3 000, 7 500, 15 000, 30 000 tokens. */
const FACTORS = [1, 2, 5, 10, 25, 50, 100];
/** A scale needs at least this many chunks for a variance worth showing. */
const MIN_CHUNKS = 8;
/** Words with fewer hits in the book are left out of the baseline (too noisy). */
const BASELINE_MIN_COUNT = 20;
const MAX_BOOKS = 6;

const WIDTH = 920;
const HEIGHT = 300;
const PAD = { left: 56, right: 120, top: 14, bottom: 40 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;

// Cache per book for the session: the bags only change with a new backend build.
const chunkCache = new Map<number, ChunksDetailResponse>();
// Search hits per 300-word window, keyed by the queries and the book.
const termCache = new Map<string, { label: string; counts: number[] }[]>();

interface BookFano {
  dhlabid: number;
  tokens: number;
  sizes: number[]; // tokens per chunk at each scale
  q25: number[];
  median: number[];
  q75: number[];
  /** The baseline word whose curve lies closest to the median across scales (log distance). */
  typical: { word: string; count: number; rank: number; types: number } | null;
  /** Per chunk size: the baseline word whose Fano lies closest to the median at that size. */
  medianWords: (string | null)[];
  terms: { label: string; color: string; hits: number; fano: (number | null)[] }[];
}

/** Variance / mean (sample variance) of the sums of k neighbouring chunks; the incomplete tail is dropped. */
function fano(series: Float64Array | number[], k: number): number | null {
  const n = Math.floor(series.length / k);
  if (n < MIN_CHUNKS) return null;
  const sums = new Float64Array(n);
  for (let i = 0; i < n * k; i++) sums[Math.floor(i / k)] += series[i];
  let mean = 0;
  for (const v of sums) mean += v;
  mean /= n;
  if (mean <= 0) return null;
  let v2 = 0;
  for (const v of sums) v2 += (v - mean) ** 2;
  return v2 / (n - 1) / mean;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** Search hits per 300-word window for one book, one array per query (from /dispersion). */
type TermCounts = { label: string; counts: number[] }[];

function analyse(data: ChunksDetailResponse, termCounts: TermCounts): BookFano {
  const nChunks = data.chunks.length;
  const factors = FACTORS.filter((k) => Math.floor(nChunks / k) >= MIN_CHUNKS);
  const sizes = factors.map((k) => k * BASE_CHUNK);

  // Series per form for the baseline: words (letters first) with enough hits.
  const totals = new Map<string, number>();
  for (const bag of data.chunks) {
    for (const [form, c] of Object.entries(bag)) totals.set(form, (totals.get(form) ?? 0) + c);
  }
  const series = new Map<string, Float64Array>();
  for (const [form, n] of totals) {
    if (n >= BASELINE_MIN_COUNT && /^\p{L}/u.test(form)) series.set(form, new Float64Array(nChunks));
  }
  data.chunks.forEach((bag, i) => {
    for (const [form, c] of Object.entries(bag)) {
      const arr = series.get(form);
      if (arr) arr[i] = c;
    }
  });
  const perScale: number[][] = factors.map(() => []);
  const curves = new Map<string, (number | null)[]>();
  for (const [form, arr] of series) {
    const curve = factors.map((k) => fano(arr, k));
    curves.set(form, curve);
    curve.forEach((f, j) => {
      if (f !== null) perScale[j].push(f);
    });
  }
  perScale.forEach((a) => a.sort((x, y) => x - y));
  const median = perScale.map((a) => quantile(a, 0.5));

  // Per chunk size: the word closest to the median at that size (log distance)
  const medianWords = factors.map((_, j) => {
    let bestWord: string | null = null;
    let bestD = Infinity;
    for (const [form, curve] of curves) {
      const f = curve[j];
      if (f === null || f <= 0) continue;
      const d = Math.abs(Math.log(f / median[j]));
      if (d < bestD) {
        bestD = d;
        bestWord = form;
      }
    }
    return bestWord;
  });

  // Typical word: smallest mean squared log distance to the median, among words defined at every scale
  let typical: BookFano['typical'] = null;
  let best = Infinity;
  for (const [form, curve] of curves) {
    if (curve.some((f) => f === null || f <= 0)) continue;
    let d = 0;
    curve.forEach((f, j) => {
      d += Math.log(f as number / median[j]) ** 2;
    });
    if (d < best) {
      best = d;
      typical = { word: form, count: totals.get(form) ?? 0, rank: 0, types: series.size };
    }
  }
  if (typical) {
    // Frequency rank among all letter-initial forms in the book (1 = most frequent)
    const n = typical.count;
    let rank = 1;
    for (const [form, c] of totals) if (c > n && /^\p{L}/u.test(form)) rank++;
    typical.rank = rank;
  }

  const terms = termCounts.map((tc, gi) => {
    const arr = tc.counts;
    let hits = 0;
    for (const v of arr) hits += v;
    return {
      label: tc.label,
      color: SERIES_COLORS[gi % SERIES_COLORS.length],
      hits,
      fano: factors.map((k) => fano(arr, k)),
    };
  });

  return {
    dhlabid: data.dhlabid,
    tokens: data.tokens,
    sizes,
    q25: perScale.map((a) => quantile(a, 0.25)),
    median,
    typical,
    medianWords,
    q75: perScale.map((a) => quantile(a, 0.75)),
    terms,
  };
}

const fmt = (v: number) =>
  v >= 10 ? v.toLocaleString('nb-NO', { maximumFractionDigits: 0 })
  : v.toLocaleString('nb-NO', { maximumFractionDigits: 1 });

/**
 * Spread labels vertically so none overlap: each item keeps its order and moves the least needed.
 * `h` is the space the label needs below its baseline position before the next label.
 */
function declutter(items: { id: string; y: number; h: number }[], top: number, bottom: number): Map<string, number> {
  const sorted = [...items].sort((a, b) => a.y - b.y);
  const ys = sorted.map((it) => it.y);
  for (let i = 0; i < ys.length; i++) {
    if (i === 0) ys[i] = Math.max(ys[i], top);
    else ys[i] = Math.max(ys[i], ys[i - 1] + sorted[i - 1].h);
  }
  for (let i = ys.length - 1; i >= 0; i--) {
    const limit = i === ys.length - 1 ? bottom : ys[i + 1] - sorted[i].h;
    ys[i] = Math.min(ys[i], limit);
  }
  return new Map(sorted.map((it, i) => [it.id, ys[i]]));
}

const FanoPanel: React.FC<{ t: UiStrings; b: BookFano; title: string; author: string }> = ({ t, b, title, author }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const values = [
    ...b.q25, ...b.q75, 1,
    ...b.terms.flatMap((x) => x.fano.filter((v): v is number => v !== null)),
  ].filter((v) => Number.isFinite(v) && v > 0);
  const yMin = Math.min(0.5, ...values) / 1.2;
  const yMax = Math.max(2, ...values) * 1.2;
  const xMin = b.sizes[0] / 1.15;
  const xMax = b.sizes[b.sizes.length - 1] * 1.15;
  const xOf = (v: number) =>
    PAD.left + ((Math.log10(v) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin))) * PLOT_W;
  const yOf = (v: number) =>
    PAD.top + PLOT_H - ((Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin))) * PLOT_H;
  const yTicks = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].filter((v) => v >= yMin && v <= yMax);
  const band = [
    ...b.sizes.map((s, i) => `${xOf(s).toFixed(1)},${yOf(b.q75[i]).toFixed(1)}`),
    ...[...b.sizes].reverse().map((s, i) => {
      const j = b.sizes.length - 1 - i;
      return `${xOf(s).toFixed(1)},${yOf(b.q25[j]).toFixed(1)}`;
    }),
  ].join(' ');

  // Labels at the right edge: search words that end at the largest chunk size, the typical word and «random (1)»
  const lastSize = b.sizes[b.sizes.length - 1];
  const termEnds = b.terms.map((term) => {
    const pts = b.sizes
      .map((s, i) => ({ s, f: term.fano[i] }))
      .filter((p): p is { s: number; f: number } => p.f !== null && p.f > 0);
    return pts.length > 0 ? pts[pts.length - 1] : null;
  });
  const labelY = declutter(
    [
      ...termEnds.flatMap((p, i) => (p && p.s === lastSize ? [{ id: `t${i}`, y: yOf(p.f) + 4, h: 14 }] : [])),
      { id: 'median', y: yOf(b.median[b.median.length - 1]) + 4, h: b.typical ? 28 : 14 },
      { id: 'poisson', y: yOf(1) + 4, h: 14 },
    ],
    PAD.top + 8,
    HEIGHT - PAD.bottom + 4
  );

  const heading = [title, [author, `${b.tokens.toLocaleString('nb-NO')} ${t.wordsUnit}`].filter(Boolean).join(' · ')];
  const stem = fileStem('fano', title);
  const exportXlsx = () => {
    const header = [t.fanoXLabel.replace(/\s*\(log\).*$/, ''), 'q25', t.fanoMedianLabel, 'q75',
      ...b.terms.map((x) => `${x.label} (${x.hits})`)];
    const rows = b.sizes.map((s, i) => [
      s, b.q25[i], b.median[i], b.q75[i],
      ...b.terms.map((x) => x.fano[i] ?? ''),
    ]);
    const note = b.typical ? [[`${t.fanoMedianLabel}: ${b.typical.word}`]] : [];
    downloadExcelFile(`${stem}.xlsx`, [[title], [heading[1]], ...note, [], header, ...rows]);
  };

  return (
    <figure className="chart-figure stacked-arc-card">
      <div className="stacked-arc-title fano-title-row">
        <span>
          <strong>{title}</strong>
          {author && <span className="muted"> · {author}</span>}
          <span className="muted"> · {b.tokens.toLocaleString('nb-NO')} {t.wordsUnit}</span>
        </span>
        <span className="fano-downloads">
          <button type="button" className="btn-tiny"
            onClick={() => svgRef.current && downloadPng(svgRef.current, stem, heading)}>PNG</button>
          <button type="button" className="btn-tiny"
            onClick={() => svgRef.current && downloadSvg(svgRef.current, stem, heading)}>SVG</button>
          <button type="button" className="btn-tiny" onClick={exportXlsx}>Excel</button>
        </span>
      </div>
      <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="trend-svg" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
        role="img" aria-label={`${t.fanoTitle}: ${title}`}>
        {yTicks.map((v) => (
          <g key={`y${v}`}>
            <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={yOf(v)} y2={yOf(v)} stroke="var(--border-subtle)" />
            <text x={PAD.left - 8} y={yOf(v) + 4} textAnchor="end" className="chart-axis-text">{fmt(v)}</text>
          </g>
        ))}
        {b.sizes.map((s) => (
          <g key={`x${s}`}>
            <line x1={xOf(s)} x2={xOf(s)} y1={PAD.top} y2={PAD.top + PLOT_H} stroke="var(--border-subtle)" />
            <text x={xOf(s)} y={PAD.top + PLOT_H + 16} textAnchor="middle" className="chart-axis-text">
              {s.toLocaleString('nb-NO')}
            </text>
          </g>
        ))}
        <polygon points={band} fill="var(--text-muted)" fillOpacity={0.15} />
        <polyline
          points={b.sizes.map((s, i) => `${xOf(s).toFixed(1)},${yOf(b.median[i]).toFixed(1)}`).join(' ')}
          fill="none" stroke="var(--text-muted)" strokeWidth={1.4}
        />
        {/* Wide invisible stroke so the median line is easy to hover */}
        <polyline
          points={b.sizes.map((s, i) => `${xOf(s).toFixed(1)},${yOf(b.median[i]).toFixed(1)}`).join(' ')}
          fill="none" stroke="transparent" strokeWidth={12} style={{ pointerEvents: 'stroke' }}
        >
          <title>
            {b.typical
              ? t.fanoTypicalTitle(b.typical.word, b.typical.rank, b.typical.count, b.typical.types)
              : t.fanoMedianLabel}
          </title>
        </polyline>
        {b.sizes.map((s, i) => (
          <circle key={`m${s}`} cx={xOf(s)} cy={yOf(b.median[i])} r={2.5} fill="var(--text-muted)">
            <title>{t.fanoMedianPointTitle(s, fmt(b.median[i]), b.medianWords[i])}</title>
          </circle>
        ))}
        <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={yOf(1)} y2={yOf(1)}
          stroke="var(--text-muted)" strokeDasharray="4 4" strokeOpacity={0.7} />
        <text x={PAD.left + PLOT_W + 6} y={labelY.get('poisson')} className="chart-axis-text">{t.fanoPoissonLabel}</text>
        <text x={PAD.left + PLOT_W + 6} y={labelY.get('median')} className="chart-axis-text">
          {t.fanoMedianLabel}
          {b.typical && (
            <tspan x={PAD.left + PLOT_W + 6} dy={14}>«{b.typical.word}»</tspan>
          )}
          <title>
            {b.typical
              ? t.fanoTypicalTitle(b.typical.word, b.typical.rank, b.typical.count, b.typical.types)
              : t.fanoMedianLabel}
          </title>
        </text>

        {b.terms.map((term, ti) => {
          const pts = b.sizes
            .map((s, i) => ({ s, f: term.fano[i] }))
            .filter((p): p is { s: number; f: number } => p.f !== null && p.f > 0);
          if (pts.length === 0) return null;
          const last = pts[pts.length - 1];
          return (
            <g key={term.label}>
              <polyline
                points={pts.map((p) => `${xOf(p.s).toFixed(1)},${yOf(p.f).toFixed(1)}`).join(' ')}
                fill="none" stroke={term.color} strokeWidth={2.2} strokeLinejoin="round"
              />
              {pts.map((p) => (
                <circle key={p.s} cx={xOf(p.s)} cy={yOf(p.f)} r={3.5} fill={term.color}>
                  <title>{t.fanoPointTitle(term.label, p.s, fmt(p.f), term.hits)}</title>
                </circle>
              ))}
              <text x={xOf(last.s) + 8} y={labelY.get(`t${ti}`) ?? yOf(last.f) + 4}
                style={{ fill: term.color, fontSize: 12, fontWeight: 600 }}>
                {term.label}
              </text>
            </g>
          );
        })}

        <text x={PAD.left + PLOT_W} y={HEIGHT - 4} textAnchor="end" className="chart-axis-text">{t.fanoXLabel}</text>
        <text x={12} y={PAD.top + PLOT_H / 2} textAnchor="middle" className="chart-axis-text"
          transform={`rotate(-90 12 ${PAD.top + PLOT_H / 2})`}>{t.fanoYLabel}</text>
      </svg>
    </figure>
  );
};

/**
 * Fano factor (variance / mean of the counts per chunk) against chunk size, for the searched words in
 * each selected book. Poisson gives 1 at every size. The grey band is the middle half of the book's own
 * vocabulary, so a word above it clumps more than ordinary words do at that size. A curve that rises and
 * flattens marks episodes of that length; one that keeps rising marks a trend through the book.
 */
export const FanoView: React.FC<Props> = ({ t, baseUrl, queries, bookIds, knownMetadata }) => {
  const ids = bookIds.slice(0, MAX_BOOKS);
  const [data, setData] = useState<Record<number, ChunksDetailResponse>>({});
  const [termData, setTermData] = useState<Record<number, TermCounts>>({});
  const queriesKey = JSON.stringify(queries);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const missing = ids.filter((id) => !chunkCache.has(id));
    const fromCache = () => {
      const out: Record<number, ChunksDetailResponse> = {};
      for (const id of ids) {
        const d = chunkCache.get(id);
        if (d) out[id] = d;
      }
      setData(out);
    };
    if (missing.length === 0) {
      fromCache();
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all(
      missing.map((id) =>
        fetchChunks(baseUrl, id, BASE_CHUNK, ctrl.signal).then((d) => {
          chunkCache.set(id, d);
        })
      )
    )
      .then(fromCache)
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl, ids.join(',')]);

  // Search hits per 300-word window from /dispersion, so phrases and NEAR searches count the same way
  // as in the arcs and in /near_query (at the anchor).
  useEffect(() => {
    if (queries.length === 0 || ids.length === 0) {
      setTermData({});
      return;
    }
    const missing = ids.filter((id) => !termCache.has(`${queriesKey}::${id}`));
    const fromCache = () => {
      const out: Record<number, TermCounts> = {};
      for (const id of ids) {
        const d = termCache.get(`${queriesKey}::${id}`);
        if (d) out[id] = d;
      }
      setTermData(out);
    };
    if (missing.length === 0) {
      fromCache();
      return;
    }
    const ctrl = new AbortController();
    fetchDispersion(baseUrl, { dhlabids: missing, queries, window: BASE_CHUNK }, ctrl.signal)
      .then(({ data: res }) => {
        for (const book of res.books) {
          termCache.set(
            `${queriesKey}::${book.dhlabid}`,
            res.labels.map((label, gi) => ({ label, counts: book.counts[gi] ?? [] }))
          );
        }
        fromCache();
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl, ids.join(','), queriesKey]);

  const analysed = useMemo(
    () =>
      ids
        .filter((id) => data[id] && data[id].chunks.length >= MIN_CHUNKS && termData[id])
        .map((id) => analyse(data[id], termData[id])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, termData, ids.join(',')]
  );

  if (queries.length === 0 || ids.length === 0) return <div className="empty-box">{t.dispEmptyHint}</div>;

  return (
    <div className="stacked-arcs-list">
      {loading && <div className="muted">{t.fanoLoading}</div>}
      {error && <div role="alert" className="error-banner">{error}</div>}
      {bookIds.length > MAX_BOOKS && <div className="muted">{t.fanoMaxBooks(MAX_BOOKS)}</div>}
      {analysed.map((b) => {
        const meta = knownMetadata[b.dhlabid];
        return (
          <FanoPanel
            key={b.dhlabid}
            t={t}
            b={b}
            title={meta?.title?.trim() || `dhlabid ${b.dhlabid}`}
            author={normalizeAuthorName(meta?.authors)}
          />
        );
      })}
      {ids.some((id) => data[id] && data[id].chunks.length < MIN_CHUNKS) && (
        <div className="muted">{t.fanoTooShort}</div>
      )}
      {analysed.length > 0 && <p className="chart-caption">{t.fanoNote(BASE_CHUNK, BASELINE_MIN_COUNT)}</p>}
      {analysed.length > 0 && (
        <details className="fano-guide">
          <summary>{t.fanoGuideTitle}</summary>
          <p>{t.fanoGuideIntro}</p>
          {t.fanoGuideSections.map((sec) => (
            <section key={sec.title}>
              <h4>{sec.title}</h4>
              <ul>
                {sec.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </details>
      )}
    </div>
  );
};
