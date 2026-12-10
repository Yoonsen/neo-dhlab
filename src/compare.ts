import type { ActiveCorpus, NearQueryResponse, YearCountRow } from './api';

/** One corpus in a comparison: a saved corpus, or a whole collection (corpus.enabled false). */
export interface CompareCorpus {
  id: string;
  label: string;
  corpus: ActiveCorpus;
  doctype: string[];
  color: string;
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

const COMPARE_IDS_KEY = 'neo-dhlab.compare';

export function loadCompareIds(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(COMPARE_IDS_KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function saveCompareIds(ids: string[]): void {
  try {
    localStorage.setItem(COMPARE_IDS_KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable: the choice lasts for this page only
  }
}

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
