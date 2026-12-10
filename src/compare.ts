import type { ActiveCorpus, NearQueryResponse, YearCountRow } from './api';

/** One corpus in a comparison: a saved corpus, or a whole collection (corpus.enabled false). */
export interface CompareCorpus {
  id: string;
  label: string;
  corpus: ActiveCorpus;
  doctype: string[];
  color: string;
  /** Years the corpus is cut to (AND) for this comparison; the token is built when the comparison runs. */
  yearCut?: YearCut;
}

export interface YearCut {
  from: number;
  to: number;
}

export interface CompareCount {
  result: NearQueryResponse;
  clientMs: number;
}

export interface CompareTrend {
  rows: YearCountRow[];
  countMode?: string | null;
  clientMs: number;
  serverMs?: number;
}

export interface CompareTotals {
  docs: number;
  tokens: number;
}

export const MAX_COMPARE = 7;
/** Requests in flight at once, so a comparison does not crowd the server. */
export const COMPARE_CONCURRENCY = 3;
export const WHOLE_COLLECTION_PREFIX = 'all:';

/** Result key for one search expression in one corpus. */
export const compareKey = (exprIndex: number, corpusId: string) => `${exprIndex}|${corpusId}`;

/** Runs the tasks with at most `limit` at a time; stops starting new ones when the signal aborts. */
export async function runPool(
  tasks: (() => Promise<void>)[],
  limit: number,
  signal: AbortSignal
): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < tasks.length && !signal.aborted) {
      const task = tasks[next++];
      await task();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
}

// ---------- Set operations on corpora, done by the server with `token` nodes in /corpus ----------

/** Query node for a corpus: its token, or its whole collection. */
export function corpusNode(c: CompareCorpus): Record<string, unknown> {
  if (c.corpus.enabled && c.corpus.corpusToken) return { token: c.corpus.corpusToken };
  const docs = c.doctype.map((d) => ({ k: 'doctype', v: d }));
  return docs.length === 1 ? docs[0] : { or: docs };
}

/** The corpus node, cut to its years when the comparison has a year cut. */
export function cutCorpusNode(c: CompareCorpus): Record<string, unknown> {
  const node = corpusNode(c);
  return c.yearCut ? { and: [node, { k: 'year', from: c.yearCut.from, to: c.yearCut.to }] } : node;
}

/** Reads a year span from two input strings; null when either is empty or not a year. */
export function parseYearCut(from: string, to: string): YearCut | null {
  const a = Number.parseInt(from, 10);
  const b = Number.parseInt(to, 10);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { from: Math.min(a, b), to: Math.max(a, b) };
}

export type MergeOp = 'and' | 'or' | 'minus';

/** One query for a new corpus: all in common, any of them, or the first without the others. */
export function mergeQuery(op: MergeOp, corpora: CompareCorpus[]): Record<string, unknown> {
  const nodes = corpora.map(cutCorpusNode);
  if (op === 'and') return { and: nodes };
  if (op === 'or') return { or: nodes };
  const rest = nodes.slice(1);
  return { and: [nodes[0], { not: rest.length === 1 ? rest[0] : { or: rest } }] };
}

/** Document types of the merged corpus. Empty for AND across books and newspapers: nothing in common. */
export function mergeDoctype(op: MergeOp, corpora: CompareCorpus[]): string[] {
  if (op === 'minus') return corpora[0].doctype;
  if (op === 'or') return [...new Set(corpora.flatMap((c) => c.doctype))].sort();
  return corpora.reduce<string[]>((acc, c) => acc.filter((d) => c.doctype.includes(d)), corpora[0].doctype);
}
