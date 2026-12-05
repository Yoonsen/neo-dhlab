import React, { useMemo, useState } from 'react';
import { YearCountRow } from '../api';
import { UiStrings } from '../i18n';

/** Smallest round number of years per column that keeps the columns at or under maxCols. */
export function pickBinSize(span: number, maxCols: number): number {
  for (const b of [1, 2, 5, 10, 20, 25, 50, 100]) {
    if (span / b <= maxCols) return b;
  }
  return 100;
}

export interface BreadthDepthSeries {
  query: string;
  color: string;
  /** One row per year in `years`. */
  rows: YearCountRow[];
}

interface Props {
  t: UiStrings;
  series: BreadthDepthSeries[];
  years: number[];
  svgRef: React.RefObject<SVGSVGElement>;
  /** Divide intensity by the period's mean book length, so the diagonals become per-million frequencies. */
  normalize: boolean;
  /** Years per point; 0 picks a round size from the visible span. */
  binYears: number;
  /** Stroke width of the paths, in px. */
  lineWidth: number;
  /** Scale for the point radii. */
  pointScale: number;
  /** Scale for all text in the chart. */
  fontScale: number;
}

interface Point {
  key: number; // start year of the bin, before clipping to the visible span
  from: number;
  to: number;
  coverage: number; // share of books with a hit, 0..1
  intensity: number; // hits per book with a hit, >= 1
  ppm: number;
  lambda: number; // hits per book in the corpus
  clumping: number; // observed intensity over the intensity of a random (Poisson) spread
  y: number; // intensity, or intensity per million words of a mean-length book
}

const WIDTH = 920;
const HEIGHT = 520;
const PAD = { left: 64, right: 24, top: 16, bottom: 46 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;
/** Speed panel below the main chart: how far each word moves per decade. */
const SPEED_TOP = HEIGHT + 14;
const SPEED_H = 130;
const TOTAL_H = SPEED_TOP + SPEED_H + 40;
const MAX_POINTS = 24;
/** Points resting on fewer books than this are left out: a handful of books gives noise. */
export const MIN_DOCS = 10;

/** Round values (1, 2, 5 × 10^k) inside [lo, hi]. */
function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let k = Math.floor(Math.log10(lo)) - 1; k <= Math.ceil(Math.log10(hi)) + 1; k++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** k;
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
    }
  }
  return out;
}

const fmt = (v: number) =>
  v >= 10 ? v.toLocaleString('nb-NO', { maximumFractionDigits: 0 })
  : v >= 1 ? v.toLocaleString('nb-NO', { maximumFractionDigits: 1 })
  : v.toLocaleString('nb-NO', { maximumSignificantDigits: 2 });

/**
 * Frequency splits exactly into breadth and depth: hits per book in the corpus (λ) =
 * coverage × intensity. Each word is drawn as a path through time with coverage across
 * and intensity up, both on log scales, so equal λ falls on diagonals. The dashed curve is
 * where a word spread at random (Poisson) would lie; the height above it is clumping.
 */
export const BreadthDepthChart: React.FC<Props> = ({ t, series, years, svgRef, normalize, binYears, lineWidth, pointScale, fontScale }) => {
  const [hover, setHover] = useState<{ query: string; index: number } | null>(null);
  const binSize = breadthBinSize(years, binYears);

  const paths = useMemo(() => {
    if (years.length === 0) return [];
    const start = Math.floor(years[0] / binSize) * binSize;
    return series.map((s) => {
      const bins = new Map<number, { total: number; docs: number; books: number; tokens: number }>();
      years.forEach((y, i) => {
        const r = s.rows[i];
        if (!r) return;
        const key = start + Math.floor((y - start) / binSize) * binSize;
        const b = bins.get(key) ?? { total: 0, docs: 0, books: 0, tokens: 0 };
        b.total += r.total;
        b.docs += r.docs;
        b.books += r.books;
        b.tokens += r.tokens;
        bins.set(key, b);
      });
      const points: Point[] = [...bins.entries()]
        .sort((a, b) => a[0] - b[0])
        .filter(([, b]) => b.docs >= MIN_DOCS && b.books > 0)
        .filter(([, b]) => !normalize || b.tokens > 0)
        .map(([from, b]) => {
          const intensity = b.total / b.docs;
          const lambda = b.total / b.books;
          const meanLength = b.tokens / b.books;
          return {
            key: from,
            from: Math.max(from, years[0]),
            to: Math.min(from + binSize - 1, years[years.length - 1]),
            coverage: b.docs / b.books,
            intensity,
            ppm: b.tokens > 0 ? (b.total / b.tokens) * 1e6 : 0,
            lambda,
            clumping: (b.books * -Math.expm1(-lambda)) / b.docs,
            y: normalize ? (intensity / meanLength) * 1e6 : intensity,
          };
        });
      return { s, points };
    });
  }, [series, years, binSize, normalize]);

  const all = paths.flatMap((p) => p.points);
  const xMin = Math.max(1e-6, Math.min(...all.map((p) => p.coverage), 1) / 1.6);
  const xMax = Math.min(1, Math.max(...all.map((p) => p.coverage), xMin * 10) * 1.6);
  const yMin = normalize ? Math.min(...all.map((p) => p.y), 1e9) / 1.4 : 1;
  const yMax = normalize
    ? Math.max(...all.map((p) => p.y), yMin * 10) * 1.4
    : Math.max(2, ...all.map((p) => p.y)) * 1.4;

  const lx0 = Math.log10(xMin);
  const lx1 = Math.log10(xMax);
  const ly0 = Math.log10(yMin);
  const ly1 = Math.log10(yMax);
  const xOf = (c: number) => PAD.left + ((Math.log10(c) - lx0) / (lx1 - lx0)) * PLOT_W;
  const yOf = (i: number) => PAD.top + PLOT_H - ((Math.log10(i) - ly0) / (ly1 - ly0)) * PLOT_H;

  const xTicks = logTicks(xMin, xMax);
  const yTicks = logTicks(yMin, yMax);

  // Diagonals of equal λ (hits per book in the corpus), or of equal per-million frequency
  // when normalized: y = level / coverage.
  const lambdas = logTicks(xMin * yMin, xMax * yMax).filter((l) => {
    const m = Math.log10(l);
    return m === Math.round(m);
  });

  // Random spread: coverage = 1 − e^(−λ), intensity = λ / (1 − e^(−λ)). It depends on book
  // length, so with normalized intensity there is no single curve; clumping goes in the tooltips.
  const poisson: string[] = [];
  for (let k = 0; k <= (normalize ? -1 : 200); k++) {
    const lam = 10 ** (Math.log10(xMin) - 0.5 + (k / 200) * (Math.log10(50) - Math.log10(xMin) + 0.5));
    const cov = -Math.expm1(-lam);
    const inten = lam / cov;
    if (cov < xMin || cov > xMax || inten > yMax) continue;
    poisson.push(`${xOf(cov).toFixed(1)},${yOf(inten).toFixed(1)}`);
  }

  const clip = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const axisFont = { fontSize: 11 * fontScale };

  // Speed: length of each segment in log10 units (coverage across, intensity up), per decade.
  // 1 means the word moved as far as a tenfold change in one decade.
  const speeds = paths.map(({ s, points }) => ({
    s,
    segs: points.slice(1).map((p, i) => {
      const prev = points[i];
      const dist = Math.hypot(
        Math.log10(p.coverage) - Math.log10(prev.coverage),
        Math.log10(p.y) - Math.log10(prev.y),
      );
      const years = Math.max(1, p.key - prev.key);
      return {
        from: prev.key,
        to: p.key,
        mid: (prev.key + p.key) / 2 + binSize / 2,
        speed: (dist / years) * 10,
        gap: p.key - prev.key > binSize,
      };
    }),
  }));
  const allSegs = speeds.flatMap((x) => x.segs);
  const tMin = allSegs.length ? Math.min(...allSegs.map((g) => g.mid)) : 0;
  const tMax = allSegs.length ? Math.max(...allSegs.map((g) => g.mid)) : 1;
  const sMax = Math.max(0.05, ...allSegs.map((g) => g.speed)) * 1.1;
  const tOf = (yr: number) => PAD.left + (tMax > tMin ? ((yr - tMin) / (tMax - tMin)) * PLOT_W : PLOT_W / 2);
  const sOf = (v: number) => SPEED_TOP + SPEED_H - (v / sMax) * SPEED_H;
  const tStep = pickBinSize(tMax - tMin + 1, 8) <= 5 ? 10 : pickBinSize(tMax - tMin + 1, 8);
  const tTicks: number[] = [];
  for (let yr = Math.ceil(tMin / tStep) * tStep; yr <= tMax; yr += tStep) tTicks.push(yr);
  const sStep = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((st) => sMax / st <= 4) ?? 10;
  const sTicks: number[] = [];
  for (let v = 0; v <= sMax + 1e-9; v += sStep) sTicks.push(Number(v.toFixed(3)));

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${TOTAL_H}`}
      className="trend-svg"
      style={{ aspectRatio: `${WIDTH} / ${TOTAL_H}` }}
      role="img"
      aria-label={`${t.viewBreadth}: ${series.map((s) => s.query).join(', ')}`}
    >
      {xTicks.map((v) => (
        <g key={`x${v}`}>
          <line x1={xOf(v)} x2={xOf(v)} y1={PAD.top} y2={PAD.top + PLOT_H} stroke="var(--border-subtle)" />
          <text x={xOf(v)} y={PAD.top + PLOT_H + 16} textAnchor="middle" className="chart-axis-text" style={axisFont}>
            {fmt(v * 100)} %
          </text>
        </g>
      ))}
      {yTicks.map((v) => (
        <g key={`y${v}`}>
          <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={yOf(v)} y2={yOf(v)} stroke="var(--border-subtle)" />
          <text x={PAD.left - 8} y={yOf(v) + 4} textAnchor="end" className="chart-axis-text" style={axisFont}>
            {fmt(v)}
          </text>
        </g>
      ))}

      {lambdas.map((l) => {
        // Clip the diagonal intensity = l / coverage to the plot box.
        const c0 = clip(l / yMax, xMin, xMax);
        const c1 = clip(l / yMin, xMin, xMax);
        if (c1 <= c0) return null;
        const labelC = Math.sqrt(c0 * c1);
        return (
          <g key={`l${l}`}>
            <line
              x1={xOf(c0)} y1={yOf(l / c0)} x2={xOf(c1)} y2={yOf(l / c1)}
              stroke="var(--text-muted)" strokeOpacity={0.35} strokeDasharray="2 4"
            />
            <text x={xOf(labelC) + 4} y={yOf(l / labelC) - 4} className="chart-axis-text" style={axisFont} fillOpacity={0.8}>
              {normalize ? t.breadthIsoLabelPpm(fmt(l)) : t.breadthIsoLabel(fmt(l))}
            </text>
          </g>
        );
      })}

      {poisson.length > 1 && (
        <g>
          <polyline
            points={poisson.join(' ')}
            fill="none" stroke="var(--text-muted)" strokeWidth={1.4} strokeDasharray="6 4"
          />
          <text x={PAD.left + 6} y={yOf(1) - 6} className="chart-axis-text" style={axisFont}>
            {t.breadthRandomLabel}
          </text>
        </g>
      )}

      {paths.map(({ s, points }) => {
        if (points.length === 0) return null;
        const last = points[points.length - 1];
        // Year labels on the first and last point and on round years only, so paths that
        // cross in a cluster stay readable; every point has its years in the tooltip.
        const labelEvery = binSize >= 20 ? binSize * 2 : binSize * 5;
        const labelled = (i: number) =>
          i === 0 || i === points.length - 1 || points[i].from % labelEvery === 0;
        return (
          <g key={s.query}>
            {points.slice(1).map((p, i) => {
              // Dashed where periods in between were left out (too few books), so a gap is visible.
              const prev = points[i];
              const gap = p.key - prev.key > binSize;
              return (
                <line
                  key={`seg${p.key}`}
                  x1={xOf(prev.coverage)} y1={yOf(prev.y)} x2={xOf(p.coverage)} y2={yOf(p.y)}
                  stroke={s.color} strokeWidth={lineWidth} strokeOpacity={gap ? 0.55 : 0.75}
                  strokeDasharray={gap ? '5 5' : undefined} strokeLinecap="round"
                />
              );
            })}
            {points.map((p, i) => {
              const isHover = hover?.query === s.query && hover.index === i;
              return (
                <g
                  key={p.from}
                  onMouseEnter={() => setHover({ query: s.query, index: i })}
                  onMouseLeave={() => setHover(null)}
                >
                  {/* Larger invisible target so small points are easy to hit. */}
                  <circle cx={xOf(p.coverage)} cy={yOf(p.y)} r={Math.max(10, 7 * pointScale)} fill="transparent" />
                  <circle
                    cx={xOf(p.coverage)} cy={yOf(p.y)}
                    r={(isHover ? 7 : i === points.length - 1 ? 5.5 : 3.5) * pointScale}
                    fill={i === 0 ? 'var(--surface)' : s.color}
                    stroke={s.color} strokeWidth={1.5}
                    style={{ pointerEvents: 'none' }}
                  />
                  {labelled(i) && !isHover && (
                    <text
                      x={xOf(p.coverage) + 3 + 3 * pointScale} y={yOf(p.y) + 3 + 9 * fontScale}
                      className="chart-axis-text" style={{ fontSize: 9 * fontScale, pointerEvents: 'none' }}
                    >
                      {p.from}
                    </text>
                  )}
                </g>
              );
            })}
            <text
              x={xOf(last.coverage) + 4 + 5 * pointScale} y={yOf(last.y) - 6}
              style={{ fill: s.color, fontSize: 12 * fontScale, fontWeight: 600 }}
            >
              {s.query}
            </text>
          </g>
        );
      })}

      {allSegs.length > 0 && (
        <g>
          <text x={PAD.left} y={SPEED_TOP - 2} className="chart-axis-text" style={{ ...axisFont, fontWeight: 600 }}>
            {t.breadthSpeedLabel}
          </text>
          {sTicks.map((v) => (
            <g key={`s${v}`}>
              <line x1={PAD.left} x2={PAD.left + PLOT_W} y1={sOf(v)} y2={sOf(v)} stroke="var(--border-subtle)" />
              <text x={PAD.left - 8} y={sOf(v) + 4} textAnchor="end" className="chart-axis-text" style={axisFont}>
                {fmt(v)}
              </text>
            </g>
          ))}
          {tTicks.map((yr) => (
            <text
              key={`t${yr}`} x={tOf(yr)} y={SPEED_TOP + SPEED_H + 16}
              textAnchor="middle" className="chart-axis-text" style={axisFont}
            >
              {yr}
            </text>
          ))}
          {speeds.map(({ s, segs }) => (
            <g key={`speed-${s.query}`}>
              {segs.slice(1).map((g, i) => {
                const prev = segs[i];
                return (
                  <line
                    key={`sl${g.from}`}
                    x1={tOf(prev.mid)} y1={sOf(prev.speed)} x2={tOf(g.mid)} y2={sOf(g.speed)}
                    stroke={s.color} strokeWidth={lineWidth * 0.8} strokeOpacity={0.75}
                    strokeDasharray={g.gap || prev.gap ? '5 5' : undefined}
                  />
                );
              })}
              {segs.map((g) => (
                <circle
                  key={`sc${g.from}`} cx={tOf(g.mid)} cy={sOf(g.speed)} r={2.5 * pointScale}
                  fill={s.color}
                >
                  <title>{t.breadthSpeedTitle(s.query, g.from, g.to, fmt(g.speed))}</title>
                </circle>
              ))}
            </g>
          ))}
        </g>
      )}

      {(() => {
        if (!hover) return null;
        const path = paths.find((p) => p.s.query === hover.query);
        const p = path?.points[hover.index];
        if (!path || !p) return null;
        const period = p.from === p.to ? `${p.from}` : `${p.from}–${p.to}`;
        const [line1, line2] = t.breadthHoverStats(
          fmt(p.coverage * 100), fmt(p.intensity), fmt(p.ppm),
          p.clumping.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        );
        const w = Math.max(150, Math.max(line1.length, line2.length) * 6.2 + 20);
        const h = 58;
        const px = xOf(p.coverage);
        const py = yOf(p.y);
        const bx = px + 14 + w > WIDTH - 4 ? px - 14 - w : px + 14;
        const by = Math.min(Math.max(py - h / 2, 4), HEIGHT - h - 4);
        return (
          <g style={{ pointerEvents: 'none' }}>
            <rect
              x={bx} y={by} width={w} height={h} rx={6}
              fill="var(--surface)" stroke={path.s.color} strokeWidth={1.2} opacity={0.97}
            />
            <text x={bx + 10} y={by + 20} style={{ fill: path.s.color, fontSize: 15, fontWeight: 700 }}>
              {period} <tspan style={{ fontSize: 12, fontWeight: 600 }}>{path.s.query}</tspan>
            </text>
            <text x={bx + 10} y={by + 36} className="chart-axis-text" style={{ fontSize: 11 }}>{line1}</text>
            <text x={bx + 10} y={by + 50} className="chart-axis-text" style={{ fontSize: 11 }}>{line2}</text>
          </g>
        );
      })()}

      <text x={PAD.left + PLOT_W} y={HEIGHT - 6} textAnchor="end" className="chart-axis-text" style={axisFont}>
        {t.breadthXLabel}
      </text>
      <text
        x={14} y={PAD.top + PLOT_H / 2} textAnchor="middle" className="chart-axis-text" style={axisFont}
        transform={`rotate(-90 14 ${PAD.top + PLOT_H / 2})`}
      >
        {normalize ? t.breadthYLabelNorm : t.breadthYLabel}
      </text>
    </svg>
  );
};

export const BREADTH_BIN_CHOICES = [0, 5, 10, 25, 50] as const;

export const breadthBinSize = (years: number[], binYears = 0) =>
  binYears > 0 ? binYears
  : years.length > 0 ? pickBinSize(years[years.length - 1] - years[0] + 1, MAX_POINTS) : 10;
