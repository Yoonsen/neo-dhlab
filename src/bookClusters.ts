import {
  ActiveCorpus,
  ParsedQuery,
  fetchCollocationsDist,
  fetchCountsByBook,
  fetchReferenceCounts,
  likelihoodG,
  resolveEffectiveCorpus,
} from './api';

/**
 * Books grouped by how they use an expression: the columns are the expression's strongest
 * collocates (log-likelihood G against the whole collection), the rows the documents of the pool
 * (up to 1000 with hits), the cells per-book counts from /counts with by "book". Clustering is a
 * spherical k-means on tf-idf, in the browser.
 */

/** Collocates used as columns. */
export const CLUSTER_COLUMNS = 300;

export interface BookTermMatrix {
  books: number[];
  tokens: number[];
  words: string[];
  rows: number[];
  cols: number[];
  counts: number[];
  ms: { collocations: number; reference: number; counts: number };
}

/** Strongest collocates of the expression, ranked by G against the collection, as column words. */
async function collocateColumns(
  baseUrl: string,
  parsed: ParsedQuery,
  corpus: ActiveCorpus,
  signal?: AbortSignal
): Promise<{ words: string[]; collocationsMs: number; referenceMs: number }> {
  const t0 = performance.now();
  const { data } = await fetchCollocationsDist(
    baseUrl,
    parsed,
    corpus,
    { before: 10, after: 10, fold: true, sampleSize: 5000, perBook: 5, minCount: 5, limit: 3000, expected: false },
    signal
  );
  const t1 = performance.now();
  const own = new Set(parsed.terms.map((w) => w.toLowerCase()));
  const candidates = data.rows
    .filter((r) => /^\p{L}{3,}$/u.test(r.word) && !own.has(r.word.toLowerCase()))
    .slice(0, 1000);
  const ref = await fetchReferenceCounts(
    baseUrl,
    candidates.map((r) => r.word),
    signal
  );
  const windowTokens = data.windowTokens ?? data.hits * (data.before + data.after);
  const scored: { word: string; g: number }[] = [];
  candidates.forEach((r, i) => {
    const tf = ref.tf[i];
    const df = ref.df[i];
    // Words in half the collection or more say nothing about a use of the expression.
    if (!tf || !ref.tokens || df >= 0.5 * ref.docs) return;
    const g = likelihoodG(r.counts, (windowTokens * tf) / ref.tokens);
    if (g !== null) scored.push({ word: r.word, g });
  });
  scored.sort((a, b) => b.g - a.g);
  return {
    words: scored.slice(0, CLUSTER_COLUMNS).map((s) => s.word),
    collocationsMs: Math.round(t1 - t0),
    referenceMs: Math.round(performance.now() - t1),
  };
}

/** The book × collocate matrix for the pool's documents. */
export async function fetchBookTermMatrix(
  baseUrl: string,
  parsed: ParsedQuery,
  corpus: ActiveCorpus,
  poolToken: string,
  signal?: AbortSignal
): Promise<BookTermMatrix> {
  const { corpus: eff } = await resolveEffectiveCorpus(baseUrl, parsed, corpus, signal);
  const cols = await collocateColumns(baseUrl, parsed, eff, signal);
  if (cols.words.length === 0) throw new Error('No collocates to group by.');
  const t0 = performance.now();
  const { data } = await fetchCountsByBook(baseUrl, poolToken, cols.words, 1000, signal);
  return {
    books: data.books,
    tokens: data.tokens,
    words: data.columns.words,
    rows: data.rows,
    cols: data.cols,
    counts: data.counts,
    ms: { collocations: cols.collocationsMs, reference: cols.referenceMs, counts: Math.round(performance.now() - t0) },
  };
}

export interface BookCluster {
  /** Most typical first: cosine similarity to the cluster's centre, highest first. */
  ids: number[];
  /** Cosine similarity to the centre (0–1), in the order of `ids`. */
  typicality: number[];
  /** Words that set the cluster apart from the rest, strongest first. */
  words: string[];
}

export interface BookClustering {
  clusters: BookCluster[];
  /** Books with none of the column words. */
  unassigned: number[];
}

/** Small seeded generator, so the same data and k give the same clusters. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalize(v: Float64Array): void {
  let n = 0;
  for (let i = 0; i < v.length; i++) n += v[i] * v[i];
  n = Math.sqrt(n);
  if (n > 0) for (let i = 0; i < v.length; i++) v[i] /= n;
}

function dot(a: Float64Array, b: Float64Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Spherical k-means on length-normalised tf-idf rows, best of a few seeded restarts. */
export function clusterBooks(m: BookTermMatrix, k: number): BookClustering {
  const nb = m.books.length;
  const nw = m.words.length;
  const X = Array.from({ length: nb }, () => new Float64Array(nw));
  for (let i = 0; i < m.rows.length; i++) X[m.rows[i]][m.cols[i]] += m.counts[i];
  const df = new Float64Array(nw);
  X.forEach((row) => row.forEach((v, j) => (df[j] += v > 0 ? 1 : 0)));
  const idf = Array.from(df, (d) => (d > 0 ? Math.log(nb / d) : 0));
  const live: number[] = [];
  const unassigned: number[] = [];
  X.forEach((row, i) => {
    const tokens = m.tokens[i] || 1;
    let any = false;
    for (let j = 0; j < nw; j++) {
      row[j] = (row[j] / tokens) * idf[j];
      if (row[j] > 0) any = true;
    }
    normalize(row);
    if (any) live.push(i);
    else unassigned.push(m.books[i]);
  });
  const kk = Math.max(1, Math.min(k, live.length));
  let best: { labels: Int32Array; centroids: Float64Array[]; score: number } | null = null;
  for (let restart = 0; restart < 5; restart++) {
    const rand = mulberry32(1 + restart);
    // k-means++ seeding on cosine distance.
    const centroids: Float64Array[] = [Float64Array.from(X[live[Math.floor(rand() * live.length)]])];
    while (centroids.length < kk) {
      const d = live.map((i) => Math.max(0, 1 - Math.max(...centroids.map((c) => dot(X[i], c)))));
      const sum = d.reduce((a, b) => a + b, 0);
      let r = rand() * sum;
      let pick = live[live.length - 1];
      for (let t = 0; t < live.length; t++) {
        r -= d[t];
        if (r <= 0) {
          pick = live[t];
          break;
        }
      }
      centroids.push(Float64Array.from(X[pick]));
    }
    const labels = new Int32Array(nb).fill(-1);
    for (let iter = 0; iter < 40; iter++) {
      let moved = 0;
      for (const i of live) {
        let bj = 0;
        let bs = -Infinity;
        for (let j = 0; j < kk; j++) {
          const s = dot(X[i], centroids[j]);
          if (s > bs) {
            bs = s;
            bj = j;
          }
        }
        if (labels[i] !== bj) moved++;
        labels[i] = bj;
      }
      for (let j = 0; j < kk; j++) {
        const c = new Float64Array(nw);
        let n = 0;
        for (const i of live) {
          if (labels[i] !== j) continue;
          n++;
          for (let w = 0; w < nw; w++) c[w] += X[i][w];
        }
        if (n > 0) {
          normalize(c);
          centroids[j] = c;
        }
      }
      if (moved === 0) break;
    }
    const score = live.reduce((acc, i) => acc + dot(X[i], centroids[labels[i]]), 0);
    if (!best || score > best.score) best = { labels, centroids, score };
  }
  if (!best) return { clusters: [], unassigned };
  // Distinctive words: the cluster's mean minus the mean over all books.
  const overall = new Float64Array(nw);
  for (const i of live) for (let w = 0; w < nw; w++) overall[w] += X[i][w] / live.length;
  const clusters: BookCluster[] = [];
  for (let j = 0; j < kk; j++) {
    const centre = best.centroids[j];
    const members = live
      .filter((i) => best!.labels[i] === j)
      .map((i) => ({ i, sim: dot(X[i], centre) }))
      .sort((a, b) => b.sim - a.sim)
      .map((x) => x.i);
    if (members.length === 0) continue;
    const mean = new Float64Array(nw);
    for (const i of members) for (let w = 0; w < nw; w++) mean[w] += X[i][w] / members.length;
    const order = Array.from({ length: nw }, (_, w) => w)
      .filter((w) => mean[w] - overall[w] > 0)
      .sort((a, b) => mean[b] - overall[b] - (mean[a] - overall[a]));
    clusters.push({
      ids: members.map((i) => m.books[i]),
      typicality: members.map((i) => dot(X[i], centre)),
      words: order.slice(0, 8).map((w) => m.words[w]),
    });
  }
  clusters.sort((a, b) => b.ids.length - a.ids.length);
  return { clusters, unassigned };
}
