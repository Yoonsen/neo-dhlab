import React from 'react';
import { ParsedQuery, formatClientMs } from '../api';
import { UiStrings } from '../i18n';
import { CompareCorpus, CompareCount, CompareTotals, CompareTrend, compareKey } from '../compare';
import { TrendChart, TrendSeriesItem } from './TrendChart';
import { PendingStatus } from './PendingStatus';

interface CompareViewProps {
  t: UiStrings;
  kind: 'count' | 'trend';
  list: ParsedQuery[];
  corpora: CompareCorpus[];
  counts: Record<string, CompareCount>;
  totals: Record<string, CompareTotals>;
  trends: Record<string, CompareTrend>;
  loading: boolean;
  error: string | null;
}

const fmt = (n: number) => n.toLocaleString('nb-NO');

/** The search repeated in several corpora: a count table, or one trend chart per expression with a line per corpus. */
export function CompareView({ t, kind, list, corpora, counts, totals, trends, loading, error }: CompareViewProps) {
  return (
    <div className="panel-inner compare-view">
      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}
      {/* In trends each chart's own key names the corpora, so the shared key is only for the count table. */}
      {kind === 'count' && (
      <div className="compare-key" aria-label={t.compareActiveLabel(corpora.length)}>
        {corpora.map((c) => (
          <span key={c.id} className="compare-key-item">
            <span className="compare-swatch" style={{ background: c.color }} aria-hidden="true" />
            {c.label}
          </span>
        ))}
      </div>
      )}
      {kind === 'count' && loading && <PendingStatus label={t.countingStatus} />}
      {kind === 'count' ? (
        <CountTable t={t} list={list} corpora={corpora} counts={counts} totals={totals} loading={loading} />
      ) : (
        list.map((p, i) => {
          const series: TrendSeriesItem[] = [];
          const pending: string[] = [];
          for (const c of corpora) {
            const r = trends[compareKey(i, c.id)];
            if (r) {
              series.push({
                query: c.label,
                color: c.color,
                rows: r.rows,
                countMode: r.countMode,
                clientMs: r.clientMs,
                serverMs: r.serverMs,
              });
            } else {
              pending.push(c.label);
            }
          }
          return (
            <section key={`${i}-${p.raw}`} className="compare-trend-panel" aria-label={p.raw}>
              <h3 className="compare-trend-title">
                «{p.raw}»
              </h3>
              <TrendChart t={t} seriesList={series} pendingQueries={loading ? pending : []} loading={loading && pending.length > 0} />
            </section>
          );
        })
      )}
    </div>
  );
}

function CountTable({
  t,
  list,
  corpora,
  counts,
  totals,
  loading,
}: {
  t: UiStrings;
  list: ParsedQuery[];
  corpora: CompareCorpus[];
  counts: Record<string, CompareCount>;
  totals: Record<string, CompareTotals>;
  loading: boolean;
}) {
  return (
    <div className="table-wrapper">
      <table className="compare-count-table">
        <thead>
          <tr>
            <th scope="col">{t.compareExprCol}</th>
            <th scope="col">{t.compareCorpusCol}</th>
            <th scope="col" className="num">{t.compareHitsCol}</th>
            <th scope="col" className="num">{t.compareDocsCol}</th>
            <th scope="col" className="num">{t.compareCoverageCol}</th>
            <th scope="col" className="num">{t.comparePpmCol}</th>
            <th scope="col" className="num">{t.responseTimeLabel}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p, i) => {
            const ppms = corpora.map((c) => {
              const r = counts[compareKey(i, c.id)];
              const tot = totals[c.id];
              return r && tot && tot.tokens > 0 ? (r.result.total / tot.tokens) * 1e6 : null;
            });
            const maxPpm = Math.max(0, ...ppms.map((v) => v ?? 0));
            return corpora.map((c, j) => {
              const r = counts[compareKey(i, c.id)];
              const tot = totals[c.id];
              const ppm = ppms[j];
              const coverage = r && tot && tot.docs > 0 ? (r.result.docs / tot.docs) * 100 : null;
              return (
                <tr key={`${i}|${c.id}`} className={j === 0 ? 'compare-group-start' : undefined}>
                  {j === 0 && (
                    <th scope="rowgroup" rowSpan={corpora.length}>
                      <code>{p.raw}</code>
                    </th>
                  )}
                  <td>
                    <span className="compare-swatch" style={{ background: c.color }} aria-hidden="true" />
                    {c.label}
                  </td>
                  <td className="num">{r ? fmt(r.result.total) : loading ? '…' : '–'}</td>
                  <td className="num">{r ? fmt(r.result.docs) : loading ? '…' : '–'}</td>
                  <td className="num">{coverage !== null ? `${coverage.toFixed(2)} %` : loading ? '…' : '–'}</td>
                  <td className="num compare-ppm-cell">
                    {ppm !== null ? (
                      <>
                        <span
                          className="compare-ppm-bar"
                          style={{ inlineSize: `${maxPpm > 0 ? (ppm / maxPpm) * 100 : 0}%`, background: c.color }}
                          aria-hidden="true"
                        />
                        <span className="compare-ppm-value">{ppm < 10 ? ppm.toFixed(2) : ppm.toFixed(1)}</span>
                      </>
                    ) : loading ? (
                      '…'
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className="num">{r ? formatClientMs(r.clientMs, t.cachedMs) : ''}</td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
      <p className="muted compare-note">{t.compareCountNote}</p>
    </div>
  );
}
