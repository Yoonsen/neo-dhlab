import React, { useEffect, useMemo, useState } from 'react';
import { ActiveCorpus, BookCountTable, fetchBookCountsTopN, fetchBookCountsWords, fetchVocabWords } from '../api';
import { UiStrings } from '../i18n';
import { SERIES_COLORS } from './TrendChart';

interface Props {
  t: UiStrings;
  baseUrl: string;
  corpus: ActiveCorpus;
  /** Search groups (OR within a group); `*` matches within the corpus's own top words. */
  groups: string[][];
}

/** Server cap on books per /counts batch. Larger corpora use the first batch (by dhlabid). */
const MAX_BOOKS = 5000;
/** The corpus's own most frequent forms make up the background cloud. */
const TOP_N = 1000;
/** Very short books give tiny expected counts, and one hit then dominates the sum. */
const MIN_BOOK_TOKENS = 1000;
/** A frequency bin needs this many words before its band is drawn. */
const MIN_BIN_WORDS = 8;
const BIN_WIDTH = 0.25; // log10 ppm
const LIST_LEN = 15;
/** Below this many hits the spread says little; such words get a hollow marker. */
const MIN_HITS = 20;
/** Wildcards are expanded against this many of the corpus's most frequent forms. */
const VOCAB_N = 50000;
/** At most this many forms per wildcard. */
const MAX_EXPANSION = 200;

const WIDTH = 920;
const HEIGHT = 440;
const PAD = { left: 56, right: 24, top: 16, bottom: 40 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;

// The cloud and the vocabulary only depend on the corpus, so keep them for the session.
const cloudCache = new Map<string, BookCountTable>();
const vocabCache = new Map<string, string[]>();

interface WordStat {
  word: string;
  total: number;
  ppm: number;
  books: number; // books with at least one hit
  fano: number;
  index: number; // fano / median fano of words with the same frequency
}

interface Baseline {
  centers: number[]; // log10 ppm
  q25: number[];
  median: number[];
  q75: number[];
}

/**
 * Length-adjusted Fano factor over books: Pearson's chi-square divided by (books - 1).
 * Each book expects p·tokens hits, where p is the word's rate in the corpus. With books of equal
 * length this is exactly variance / mean of the counts per book; Poisson gives 1.
 * `hits` maps book index → count; books without hits each add their expected count.
 */
function bookFano(hits: Map<number, number>, tokens: number[], keep: Uint8Array, totalTokens: number, nBooks: number) {
  let total = 0;
  for (const [i, c] of hits) if (keep[i]) total += c;
  if (total === 0 || nBooks < 2) return null;
  const p = total / totalTokens;
  let chi = 0;
  let tokensWithHits = 0;
  let books = 0;
  for (const [i, c] of hits) {
    if (!keep[i] || c === 0) continue;
    const e = p * tokens[i];
    chi += (c - e) ** 2 / e;
    tokensWithHits += tokens[i];
    books += 1;
  }
  chi += p * (totalTokens - tokensWithHits);
  return { total, ppm: p * 1e6, books, fano: chi / (nBooks - 1) };
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function interpolate(xs: number[], ys: number[], x: number): number {
  if (xs.length === 0) return NaN;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let j = 1;
  while (xs[j] < x) j++;
  const f = (x - xs[j - 1]) / (xs[j] - xs[j - 1]);
  return ys[j - 1] + f * (ys[j] - ys[j - 1]);
}

function wildcardRegex(w: string): RegExp {
  const esc = w.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${esc}$`, 'u');
}

/** Hits per book for each column of a table, keyed by column index. */
function columns(table: BookCountTable, bookIndex: Map<number, number>): Map<number, Map<number, number>> {
  const out = new Map<number, Map<number, number>>();
  for (let k = 0; k < table.counts.length; k++) {
    const b = bookIndex.get(table.books[table.rows[k]]);
    if (b === undefined) continue;
    let m = out.get(table.cols[k]);
    if (!m) out.set(table.cols[k], (m = new Map()));
    m.set(b, (m.get(b) ?? 0) + table.counts[k]);
  }
  return out;
}

const fmt = (v: number) =>
  v >= 10 ? v.toLocaleString('nb-NO', { maximumFractionDigits: 0 })
  : v.toLocaleString('nb-NO', { maximumFractionDigits: 1 });

/**
 * Corpus-level Fano: for each word, how unevenly its hits fall across the books of the corpus,
 * against words of the same frequency. Words above the grey band gather in some books (names,
 * dialect and foreign-language forms, topics, spellings of a period); words below it are spread
 * evenly (the plain verbs and adverbs of narration). Counts only, no text.
 */
export const CorpusFanoView: React.FC<Props> = ({ t, baseUrl, corpus, groups }) => {
  const token = corpus.enabled ? corpus.corpusToken : null;
  const [cloud, setCloud] = useState<BookCountTable | null>(null);
  const [extra, setExtra] = useState<BookCountTable | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState<WordStat | null>(null);

  const [vocab, setVocab] = useState<string[] | null>(null);
  const hasWildcard = groups.some((g) => g.some((w) => w.includes('*')));

  useEffect(() => {
    setVocab(null);
    if (!token || !hasWildcard) return;
    const hit = vocabCache.get(token);
    if (hit) {
      setVocab(hit);
      return;
    }
    const ctrl = new AbortController();
    fetchVocabWords(baseUrl, token, VOCAB_N, ctrl.signal)
      .then((words) => {
        vocabCache.set(token, words);
        setVocab(words);
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => ctrl.abort();
  }, [baseUrl, token, hasWildcard]);

  /** Each search form mapped to the casefold forms it stands for (a wildcard gives many). */
  const expansions = useMemo(() => {
    const out = new Map<string, string[]>();
    for (const raw of groups.flat()) {
      const w = raw.toLowerCase();
      if (!w || out.has(w)) continue;
      if (!w.includes('*')) out.set(w, [w]);
      else if (vocab) {
        const re = wildcardRegex(w);
        out.set(w, vocab.filter((v) => re.test(v)).slice(0, MAX_EXPANSION));
      }
    }
    return out;
  }, [groups, vocab]);

  const exactWords = useMemo(
    () => Array.from(new Set([...expansions.values()].flat())).sort(),
    [expansions]
  );

  useEffect(() => {
    setCloud(null);
    setError(null);
    if (!token) return;
    const hit = cloudCache.get(token);
    if (hit) {
      setCloud(hit);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetchBookCountsTopN(baseUrl, token, TOP_N, MAX_BOOKS, ctrl.signal)
      .then((d) => {
        cloudCache.set(token, d);
        setCloud(d);
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [baseUrl, token]);

  useEffect(() => {
    setExtra(null);
    if (!token || exactWords.length === 0) return;
    const ctrl = new AbortController();
    fetchBookCountsWords(baseUrl, token, exactWords, MAX_BOOKS, ctrl.signal)
      .then(setExtra)
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl, token, exactWords.join('\u0000')]);

  const result = useMemo(() => {
    if (!cloud) return null;
    const bookIndex = new Map<number, number>();
    cloud.books.forEach((id, i) => bookIndex.set(id, i));
    const keep = new Uint8Array(cloud.books.length);
    let totalTokens = 0;
    let nBooks = 0;
    cloud.tokens.forEach((n, i) => {
      if (n >= MIN_BOOK_TOKENS) {
        keep[i] = 1;
        totalTokens += n;
        nBooks += 1;
      }
    });

    const cloudCols = columns(cloud, bookIndex);
    const words: WordStat[] = [];
    cloud.words.forEach((word, c) => {
      if (!/^\p{L}/u.test(word)) return;
      const s = bookFano(cloudCols.get(c) ?? new Map(), cloud.tokens, keep, totalTokens, nBooks);
      if (s && s.fano > 0) words.push({ word, ...s, index: 1 });
    });

    // Baseline: quartiles of log Fano in frequency bins, since Fano grows with frequency for every word.
    const bins = new Map<number, number[]>();
    for (const w of words) {
      const b = Math.floor(Math.log10(w.ppm) / BIN_WIDTH);
      if (!bins.has(b)) bins.set(b, []);
      bins.get(b)!.push(Math.log10(w.fano));
    }
    const baseline: Baseline = { centers: [], q25: [], median: [], q75: [] };
    for (const b of [...bins.keys()].sort((x, y) => x - y)) {
      const v = bins.get(b)!.sort((x, y) => x - y);
      if (v.length < MIN_BIN_WORDS) continue;
      baseline.centers.push((b + 0.5) * BIN_WIDTH);
      baseline.q25.push(quantile(v, 0.25));
      baseline.median.push(quantile(v, 0.5));
      baseline.q75.push(quantile(v, 0.75));
    }
    const indexOf = (ppm: number, f: number) =>
      f / 10 ** interpolate(baseline.centers, baseline.median, Math.log10(ppm));
    for (const w of words) w.index = indexOf(w.ppm, w.fano);

    // Search groups: exact forms from the extra call, wildcards against the cloud's words.
    const extraCols = extra ? columns(extra, bookIndex) : new Map<number, Map<number, number>>();
    const missing: string[] = [];
    const terms = groups.map((g, gi) => {
      const hits = new Map<number, number>();
      const add = (m: Map<number, number> | undefined) => {
        if (m) for (const [b, c] of m) hits.set(b, (hits.get(b) ?? 0) + c);
      };
      const forms = new Set(g.flatMap((raw) => expansions.get(raw.toLowerCase()) ?? []));
      if (extra) {
        extra.words.forEach((w, c) => {
          if (forms.has(w)) add(extraCols.get(c));
        });
      }
      const label = g.join(' | ');
      const s = bookFano(hits, cloud.tokens, keep, totalTokens, nBooks);
      if (!s) {
        if (extra && (!hasWildcard || vocab)) missing.push(label);
        return null;
      }
      return {
        stat: { word: label, ...s, index: indexOf(s.ppm, s.fano) } as WordStat,
        color: SERIES_COLORS[gi % SERIES_COLORS.length],
      };
    });

    const ranked = [...words].sort((a, b) => b.index - a.index);
    return {
      words,
      baseline,
      nBooks,
      terms: terms.filter((x): x is { stat: WordStat; color: string } => x !== null),
      missing,
      clumped: ranked.slice(0, LIST_LEN),
      even: ranked.slice(-LIST_LEN).reverse(),
    };
  }, [cloud, extra, groups, expansions, hasWildcard, vocab]);

  if (!token) return <div className="empty-box">{t.cfanoNeedCorpus}</div>;
  if (error) return <div role="alert" className="error-banner">{error}</div>;
  if (loading || !result) return <div className="muted">{t.cfanoLoading}</div>;

  const all = [...result.words, ...result.terms.map((x) => x.stat)];
  const lx = all.map((w) => Math.log10(w.ppm));
  const ly = all.map((w) => Math.log10(w.fano));
  const xMin = Math.min(...lx) - 0.1;
  const xMax = Math.max(...lx) + 0.1;
  const yMin = Math.min(0, ...ly) - 0.1;
  const yMax = Math.max(...ly) + 0.15;
  const xOf = (ppm: number) => PAD.left + ((Math.log10(ppm) - xMin) / (xMax - xMin)) * PLOT_W;
  const yOf = (f: number) => PAD.top + PLOT_H - ((Math.log10(f) - yMin) / (yMax - yMin)) * PLOT_H;
  const decades = (lo: number, hi: number) => {
    const out: number[] = [];
    for (let e = Math.ceil(lo); e <= Math.floor(hi); e++) out.push(e);
    return out;
  };
  const b = result.baseline;
  const bx = (c: number) => PAD.left + ((c - xMin) / (xMax - xMin)) * PLOT_W;
  const by = (l: number) => PAD.top + PLOT_H - ((l - yMin) / (yMax - yMin)) * PLOT_H;
  const band = [
    ...b.centers.map((c, i) => `${bx(c).toFixed(1)},${by(b.q75[i]).toFixed(1)}`),
    ...b.centers.map((c, i) => `${bx(c).toFixed(1)},${by(b.q25[i]).toFixed(1)}`).reverse(),
  ].join(' ');
  const sampled = corpus.size > MAX_BOOKS;
  const wordTitle = (w: WordStat) =>
    t.cfanoPointTitle(w.word, fmt(w.fano), fmt(w.ppm), w.books, result.nBooks, fmt(w.index)) +
    (w.total < MIN_HITS ? ` (${t.cfanoFewHits(w.total)})` : '');

  return (
    <div className="stacked-arcs-list">
      <figure className="chart-figure stacked-arc-card">
        <div className="stacked-arc-title">
          <strong>{t.cfanoTitle}</strong>
          <span className="muted"> · {corpus.label} · {t.cfanoBooks(result.nBooks)}</span>
          {sampled && <span className="muted"> · {t.cfanoSample(MAX_BOOKS)}</span>}
        </div>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="trend-svg"
          style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} role="img" aria-label={t.cfanoTitle}
          onMouseLeave={() => setHover(null)}>
          {decades(yMin, yMax).map((e) => (
            <g key={`y${e}`}>
              <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={yOf(10 ** e)} y2={yOf(10 ** e)} stroke="var(--border-subtle)" />
              <text x={PAD.left - 8} y={yOf(10 ** e) + 4} textAnchor="end" className="chart-axis-text">{fmt(10 ** e)}</text>
            </g>
          ))}
          {decades(xMin, xMax).map((e) => (
            <g key={`x${e}`}>
              <line x1={xOf(10 ** e)} x2={xOf(10 ** e)} y1={PAD.top} y2={PAD.top + PLOT_H} stroke="var(--border-subtle)" />
              <text x={xOf(10 ** e)} y={PAD.top + PLOT_H + 16} textAnchor="middle" className="chart-axis-text">
                {(10 ** e).toLocaleString('nb-NO')}
              </text>
            </g>
          ))}
          <polygon points={band} fill="var(--text-muted)" fillOpacity={0.15} />
          <polyline points={b.centers.map((c, i) => `${bx(c).toFixed(1)},${by(b.median[i]).toFixed(1)}`).join(' ')}
            fill="none" stroke="var(--text-muted)" strokeWidth={1.4} />
          {yMin < 0 && (
            <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={yOf(1)} y2={yOf(1)}
              stroke="var(--text-muted)" strokeDasharray="4 4" strokeOpacity={0.7} />
          )}

          {result.words.map((w) => (
            <circle key={w.word} cx={xOf(w.ppm)} cy={yOf(w.fano)} r={2.4}
              fill="var(--text-muted)" fillOpacity={hover?.word === w.word ? 1 : 0.35}
              onMouseEnter={() => setHover(w)}>
              <title>{wordTitle(w)}</title>
            </circle>
          ))}
          {[...result.clumped.slice(0, 6), ...result.even.slice(0, 4)].map((w) => (
            <text key={`l${w.word}`} x={xOf(w.ppm) + 5} y={yOf(w.fano) + 4} className="chart-axis-text"
              style={{ fontSize: 10, opacity: 0.8 }}>{w.word}</text>
          ))}

          {result.terms.map(({ stat, color }) => (
            <g key={stat.word}>
              <circle cx={xOf(stat.ppm)} cy={yOf(stat.fano)} r={6}
                fill={stat.total < MIN_HITS ? 'var(--surface)' : color}
                stroke={stat.total < MIN_HITS ? color : 'var(--surface)'} strokeWidth={stat.total < MIN_HITS ? 2 : 1.5}>
                <title>{wordTitle(stat)}</title>
              </circle>
              <text x={xOf(stat.ppm) + 9} y={yOf(stat.fano) + 4} style={{ fill: color, fontSize: 13, fontWeight: 600 }}>
                {stat.word}
              </text>
            </g>
          ))}

          {hover && (
            <text x={PAD.left + 10} y={PAD.top + 18} className="chart-axis-text" style={{ fontSize: 13, fontWeight: 600 }}>
              {wordTitle(hover)}
            </text>
          )}
          <text x={PAD.left + PLOT_W} y={HEIGHT - 4} textAnchor="end" className="chart-axis-text">{t.cfanoXLabel}</text>
          <text x={12} y={PAD.top + PLOT_H / 2} textAnchor="middle" className="chart-axis-text"
            transform={`rotate(-90 12 ${PAD.top + PLOT_H / 2})`}>{t.cfanoYLabel}</text>
        </svg>
      </figure>

      {result.missing.length > 0 && <div className="muted">{t.cfanoMissing(result.missing.join(', '))}</div>}

      <div className="cfano-lists">
        {([['clumped', t.cfanoClumpedHead, result.clumped], ['even', t.cfanoEvenHead, result.even]] as const).map(
          ([key, head, list]) => (
            <div key={key}>
              <strong>{head}</strong>
              <p className="muted" style={{ margin: '0.25rem 0 0' }}>
                {list.map((w, i) => (
                  <span key={w.word} title={wordTitle(w)}>
                    {i > 0 && ', '}
                    {w.word}
                  </span>
                ))}
              </p>
            </div>
          )
        )}
      </div>

      <p className="chart-caption">{t.cfanoNote(TOP_N, MIN_BOOK_TOKENS)}</p>
    </div>
  );
};
