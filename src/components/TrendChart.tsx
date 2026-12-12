import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatClientMs, YearCountRow } from '../api';
import { downloadExcelFile } from '../excelExport';
import { UiStrings } from '../i18n';
import { ToolPill, usePillMode } from '../PillMode';
import { PendingStatus } from './PendingStatus';
import { BreadthDepthChart, breadthBinSize, BREADTH_BIN_CHOICES, MIN_DOCS, pickBinSize } from './BreadthDepthChart';
import { ViewTileSlot } from '../ViewTileSlot';

const TREND_STATS_KEY = 'neo-dhlab-trend-stats';
/** The narrowest period a zoom shows, in years. */
const MIN_ZOOM_SPAN = 3;
/** Below this width (px) the line chart is drawn at its real size, with screen-size axis text. */
const NARROW_CHART = 640;

export interface TrendSeriesItem {
  query: string;
  color: string;
  rows: YearCountRow[];
  countMode?: string | null;
  clientMs: number;
  serverMs?: number;
}

interface TrendChartProps {
  t: UiStrings;
  seriesList: TrendSeriesItem[];
  pendingQueries: string[];
  loading: boolean;
}

type MetricType =
  | 'perMillion'
  | 'cohort'
  | 'concentration'
  | 'clumping'
  | 'docShare'
  | 'total'
  | 'cumulative';

const METRICS: readonly MetricType[] = ['perMillion', 'cohort', 'concentration', 'clumping', 'docShare', 'total', 'cumulative'];

/** Lines over time, or one row per word with the value as colour strength or circle size. */
type ViewType = 'lines' | 'heatmap' | 'circles' | 'breadth';
const VIEWS: readonly ViewType[] = ['lines', 'heatmap', 'circles', 'breadth'];
type RowSort = 'input' | 'peak' | 'total';
const ROW_SORTS: readonly RowSort[] = ['input', 'peak', 'total'];
type RowScale = 'row' | 'shared';


/** Chart look the user chose last time (metric, smoothing, line style), kept per browser. */
const TREND_STYLE_KEY = 'neo_dhlab_trend_style_v1';
/** Above this many lines, overlapping fills turn muddy and read as stacked. */
const FILL_AUTO_MAX = 4;

interface TrendStyle {
  metric: MetricType;
  smoothing: number;
  lineWidth: number;
  lineAlpha: number;
  fillArea: boolean;
  /** Leave the fill out when more than FILL_AUTO_MAX lines are shown. */
  fillAuto: boolean;
  view: ViewType;
  rowSort: RowSort;
  rowScale: RowScale;
  showCentre: boolean;
  circleSize: number;
  breadthNorm: boolean;
  breadthBin: number;
  breadthLine: number;
  breadthPoint: number;
  breadthFont: number;
}

const DEFAULT_TREND_STYLE: TrendStyle = {
  metric: 'perMillion',
  smoothing: 5,
  // A little weight and a light fill under the line: the area shows magnitude from zero, and
  // embellished charts are remembered better without being read less accurately.
  lineWidth: 4,
  lineAlpha: 0.75,
  fillArea: true,
  fillAuto: true,
  view: 'lines',
  rowSort: 'input',
  rowScale: 'row',
  showCentre: false,
  circleSize: 1,
  breadthNorm: true,
  breadthBin: 0,
  breadthLine: 2,
  breadthPoint: 1,
  breadthFont: 1,
};

function loadTrendStyle(): TrendStyle {
  try {
    const raw = JSON.parse(localStorage.getItem(TREND_STYLE_KEY) ?? '{}');
    const num = (v: unknown, lo: number, hi: number, d: number) =>
      typeof v === 'number' && v >= lo && v <= hi ? v : d;
    return {
      metric: METRICS.includes(raw.metric) ? raw.metric : DEFAULT_TREND_STYLE.metric,
      smoothing: num(raw.smoothing, 0, 100, DEFAULT_TREND_STYLE.smoothing),
      lineWidth: num(raw.lineWidth, 0.1, 20, DEFAULT_TREND_STYLE.lineWidth),
      lineAlpha: num(raw.lineAlpha, 0, 1, DEFAULT_TREND_STYLE.lineAlpha),
      fillArea: typeof raw.fillArea === 'boolean' ? raw.fillArea : DEFAULT_TREND_STYLE.fillArea,
      fillAuto: typeof raw.fillAuto === 'boolean' ? raw.fillAuto : DEFAULT_TREND_STYLE.fillAuto,
      view: VIEWS.includes(raw.view) ? raw.view : DEFAULT_TREND_STYLE.view,
      rowSort: ROW_SORTS.includes(raw.rowSort) ? raw.rowSort : DEFAULT_TREND_STYLE.rowSort,
      rowScale: raw.rowScale === 'shared' ? 'shared' : 'row',
      showCentre: typeof raw.showCentre === 'boolean' ? raw.showCentre : DEFAULT_TREND_STYLE.showCentre,
      circleSize: num(raw.circleSize, 0.6, 2.5, DEFAULT_TREND_STYLE.circleSize),
      breadthNorm: typeof raw.breadthNorm === 'boolean' ? raw.breadthNorm : DEFAULT_TREND_STYLE.breadthNorm,
      breadthBin: (BREADTH_BIN_CHOICES as readonly number[]).includes(raw.breadthBin)
        ? raw.breadthBin
        : DEFAULT_TREND_STYLE.breadthBin,
      breadthLine: num(raw.breadthLine, 0.8, 6, DEFAULT_TREND_STYLE.breadthLine),
      breadthPoint: num(raw.breadthPoint, 0.5, 3, DEFAULT_TREND_STYLE.breadthPoint),
      breadthFont: num(raw.breadthFont, 0.7, 2, DEFAULT_TREND_STYLE.breadthFont),
    };
  } catch {
    return DEFAULT_TREND_STYLE;
  }
}

export const SERIES_COLORS = [
  '#4d2857', // NB Plomme / Aubergine
  '#c0392b', // Varm karminrød
  '#1f6f78', // Dyp petrol
  '#c86d25', // Oker / rav
  '#2e6f40', // Skoggrønn
  '#5b4b8a', // Dyp fiolett
  '#2b5ea8', // Dyp blå
];

export const TrendChart: React.FC<TrendChartProps> = ({
  t,
  seriesList,
  pendingQueries,
  loading,
}) => {
  const tableCaptionId = useId();
  const noBooksPatternId = `nobooks-${tableCaptionId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const metricGroupName = useId();
  const smoothSelectId = useId();
  const strokeWidthSliderId = useId();
  const strokeAlphaSliderId = useId();

  const [initialStyle] = useState(loadTrendStyle);
  const [metric, setMetric] = useState<MetricType>(initialStyle.metric);
  const [smoothing, setSmoothing] = useState<number>(initialStyle.smoothing);
  // Zoomed period (null = the corpus' own period). Set by dragging across the chart.
  const [zoom, setZoom] = useState<{ from: number; to: number } | null>(null);
  const [dragStartIdxRaw, setDragStartIdx] = useState<number | null>(null);
  const [showNumbers, setShowNumbers] = useState<boolean>(false);
  const [showStyleBox, setShowStyleBox] = useState<boolean>(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState<boolean>(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pillMode = usePillMode();
  // The chart's width on screen, so phones can draw it at real size (see NARROW_CHART).
  const [boxWidth, setBoxWidth] = useState<number | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setBoxWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(svg);
    return () => ro.disconnect();
  });
  useEffect(() => {
    if (!showDownloadMenu) return;
    const onPointer = (e: PointerEvent) => {
      if (!downloadMenuRef.current?.contains(e.target as Node)) setShowDownloadMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDownloadMenu(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [showDownloadMenu]);
  const [lineWidth, setLineWidth] = useState<number>(initialStyle.lineWidth);
  const [lineAlpha, setLineAlpha] = useState<number>(initialStyle.lineAlpha);
  const [fillArea, setFillArea] = useState<boolean>(initialStyle.fillArea);
  const [fillAuto, setFillAuto] = useState<boolean>(initialStyle.fillAuto);
  const [view, setView] = useState<ViewType>(initialStyle.view);
  const [rowSort, setRowSort] = useState<RowSort>(initialStyle.rowSort);
  const [rowScale, setRowScale] = useState<RowScale>(initialStyle.rowScale);
  const [showCentre, setShowCentre] = useState<boolean>(initialStyle.showCentre);
  const [circleSize, setCircleSize] = useState<number>(initialStyle.circleSize);
  const [breadthNorm, setBreadthNorm] = useState<boolean>(initialStyle.breadthNorm);
  const [breadthBin, setBreadthBin] = useState<number>(initialStyle.breadthBin);
  const [breadthLine, setBreadthLine] = useState<number>(initialStyle.breadthLine);
  const [breadthPoint, setBreadthPoint] = useState<number>(initialStyle.breadthPoint);
  const [breadthFont, setBreadthFont] = useState<number>(initialStyle.breadthFont);
  const isGrid = view === 'heatmap' || view === 'circles';
  // Breadth and depth: its own chart, drawn from the raw year counts (no measure, no smoothing).
  const isBreadth = view === 'breadth';

  useEffect(() => {
    try {
      const style: TrendStyle = {
        metric,
        smoothing,
        lineWidth,
        lineAlpha,
        fillArea,
        fillAuto,
        view,
        rowSort,
        rowScale,
        showCentre,
        circleSize,
        breadthNorm,
        breadthBin,
        breadthLine,
        breadthPoint,
        breadthFont,
      };
      localStorage.setItem(TREND_STYLE_KEY, JSON.stringify(style));
    } catch {
      // storage unavailable (private mode etc.): the chart still works with defaults
    }
  }, [metric, smoothing, lineWidth, lineAlpha, fillArea, fillAuto, view, rowSort, rowScale, showCentre, circleSize, breadthNorm, breadthBin, breadthLine, breadthPoint, breadthFont]);
  const [hoverIndexRaw, setHoverIndex] = useState<number | null>(null);

  const dataBounds = useMemo(() => {
    if (seriesList.length === 0) return { min: 1473, max: 2026 };
    const baseRows = seriesList[0].rows;
    const firstWithBooks = baseRows.findIndex((r) => r.books > 0);
    if (firstWithBooks === -1) return { min: 1473, max: 2026 };
    let lastWithBooks = baseRows.length - 1;
    while (lastWithBooks > firstWithBooks && baseRows[lastWithBooks].books === 0) {
      lastWithBooks--;
    }
    return {
      min: baseRows[firstWithBooks].year,
      max: baseRows[lastWithBooks].year,
    };
  }, [seriesList]);

  const allYears = useMemo(() => {
    if (seriesList.length === 0) return [];
    const baseRows = seriesList[0].rows;
    const firstWithBooks = baseRows.findIndex((r) => r.books > 0);
    if (firstWithBooks === -1) return [];
    let lastWithBooks = baseRows.length - 1;
    while (lastWithBooks > firstWithBooks && baseRows[lastWithBooks].books === 0) {
      lastWithBooks--;
    }
    return baseRows.slice(firstWithBooks, lastWithBooks + 1).map((r) => r.year);
  }, [seriesList]);

  const years = useMemo(() => {
    if (!zoom) return allYears;
    const zoomed = allYears.filter((y) => y >= zoom.from && y <= zoom.to);
    // A zoom outside the current corpus' period (e.g. after switching corpus) falls back to all years.
    return zoomed.length >= 2 ? zoomed : allYears;
  }, [allYears, zoom]);

  // Indices into `years` are stale once the visible period changes: ignore them in this
  // render and clear them for the next.
  const inRange = (i: number | null) => (i !== null && i < years.length ? i : null);
  const hoverIndex = inRange(hoverIndexRaw);
  const dragStartIdx = inRange(dragStartIdxRaw);
  useEffect(() => {
    setHoverIndex(null);
    setDragStartIdx(null);
  }, [years]);

  // Everything is computed over the corpus' whole period and only then cut to the zoomed
  // years: zoom changes what is shown, never the numbers (smoothing at the zoom edges,
  // totals, cumulative sums and the centre of gravity all stay the same).
  const computedSeries = useMemo(() => {
    const base = seriesList.map((item) => {
      const byYear = new Map<number, YearCountRow>();
      item.rows.forEach((r) => byYear.set(r.year, r));

      const alignedRows = allYears.map(
        (y) =>
          byYear.get(y) ?? {
            year: y,
            total: 0,
            docs: 0,
            books: 0,
            tokens: 0,
            perMillion: 0,
          }
      );

      // In the grid views each column is the smoothing period itself (a mean over its years),
      // so the yearly values are left unsmoothed there.
      const smoothWindow = isGrid ? 1 : smoothing;
      const half = smoothWindow <= 1 ? 0 : Math.floor(smoothWindow / 2);

      // Cumulative: running sum of hits from the corpus' first year, independent of zoom.
      let cumulativeByYear: Map<number, number> | null = null;
      if (metric === 'cumulative') {
        cumulativeByYear = new Map();
        let running = 0;
        for (const y of allYears) {
          running += byYear.get(y)?.total ?? 0;
          cumulativeByYear.set(y, running);
        }
      }

      // Glattede basisverdier (brukes også for Kohort og Dispersjon over vinduet)
      const smoothedPerMillion = alignedRows.map((_, idx) => {
        const lo = Math.max(0, idx - half);
        const hi = Math.min(alignedRows.length - 1, idx + half);
        let sum = 0;
        for (let i = lo; i <= hi; i++) sum += alignedRows[i].perMillion;
        return sum / (hi - lo + 1);
      });

      const values = alignedRows.map((_, idx) => {
        const lo = Math.max(0, idx - half);
        const hi = Math.min(alignedRows.length - 1, idx + half);
        const count = hi - lo + 1;

        if (cumulativeByYear) {
          return cumulativeByYear.get(allYears[idx]) ?? 0;
        }
        if (metric === 'perMillion' || metric === 'cohort') {
          return smoothedPerMillion[idx];
        }
        if (metric === 'total') {
          let sum = 0;
          for (let i = lo; i <= hi; i++) sum += alignedRows[i].total;
          return sum / count;
        }
        if (metric === 'docShare') {
          let sum = 0;
          for (let i = lo; i <= hi; i++) {
            const r = alignedRows[i];
            sum += r.books > 0 ? (r.docs / r.books) * 100 : 0;
          }
          return sum / count;
        }
        if (metric === 'clumping') {
          // Books the word would reach if its hits fell at random (Poisson, mean total/books
          // per book), divided by the books it does reach. 1 = spread as by chance; above 1 =
          // the word comes back in the books it is in, and so reaches fewer of them.
          let expectedDocs = 0;
          let observedDocs = 0;
          for (let i = lo; i <= hi; i++) {
            const r = alignedRows[i];
            if (r.books <= 0 || r.docs <= 0) continue;
            expectedDocs += r.books * -Math.expm1(-r.total / r.books);
            observedDocs += r.docs;
          }
          return observedDocs > 0 ? expectedDocs / observedDocs : 0;
        }
        // concentration: total / docs (gjennomsnittlig antall treff per bok med treff)
        let sumDocs = 0;
        let sumTotal = 0;
        for (let i = lo; i <= hi; i++) {
          sumDocs += alignedRows[i].docs;
          sumTotal += alignedRows[i].total;
        }
        return sumDocs > 0 ? sumTotal / sumDocs : 0;
      });

      const totalHits = alignedRows.reduce((acc, r) => acc + r.total, 0);
      const totalDocs = alignedRows.reduce((acc, r) => acc + r.docs, 0);
      const overallConcentration = totalDocs > 0 ? totalHits / totalDocs : 0;

      return {
        ...item,
        alignedRows,
        values,
        totalHits,
        totalDocs,
        overallConcentration,
      };
    });

    // Hvis Kohort er valgt, normaliser hvert år slik at kurvene summerer til 100 %
    const full =
      metric === 'cohort' && base.length > 0
        ? base.map((s) => ({
            ...s,
            values: s.values.map((v, idx) => {
              const yearSum = base.reduce((acc, other) => acc + other.values[idx], 0);
              return yearSum > 0 ? (v / yearSum) * 100 : 0;
            }),
          }))
        : base;

    // `years` is a contiguous run of `allYears`.
    const offset = years.length > 0 ? Math.max(0, allYears.indexOf(years[0])) : 0;
    return full.map((s) => ({
      ...s,
      fullRows: s.alignedRows,
      fullValues: s.values,
      alignedRows: s.alignedRows.slice(offset, offset + years.length),
      values: s.values.slice(offset, offset + years.length),
    }));
  }, [seriesList, years, allYears, metric, smoothing, isGrid]);

  // Series hidden by clicking their name in the key or the cards below (keyed by query).
  const [hiddenQueries, setHiddenQueries] = useState<ReadonlySet<string>>(new Set());
  /** Numbers under each name in the key (ⓘ), remembered; otherwise they show on hover or focus. */
  const [showStats, setShowStats] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TREND_STATS_KEY) === 'on';
    } catch {
      return false;
    }
  });
  const toggleStats = () => {
    setShowStats((v) => {
      const next = !v;
      try {
        localStorage.setItem(TREND_STATS_KEY, next ? 'on' : 'off');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const toggleSeries = (query: string) =>
    setHiddenQueries((prev) => {
      const next = new Set(prev);
      if (next.has(query)) next.delete(query);
      else next.add(query);
      return next;
    });
  const visibleSeries = useMemo(
    () => computedSeries.filter((s) => !hiddenQueries.has(s.query)),
    [computedSeries, hiddenQueries]
  );
  // Lines still on their way count too, so the fill is settled from the first line drawn.
  const pendingLines = pendingQueries.filter((q) => !computedSeries.some((s) => s.query === q)).length;
  const showFill = fillArea && !(fillAuto && visibleSeries.length + pendingLines > FILL_AUTO_MAX);

  const buildExportMatrix = (): (string | number)[][] => {
    const header: (string | number)[] = ['year', 'books', 'tokens'];
    computedSeries.forEach((s) => {
      header.push(
        `${s.query}_total`,
        `${s.query}_docs`,
        `${s.query}_perMillion`,
        `${s.query}_docShare_pct`,
        `${s.query}_hits_per_doc`
      );
      if (computedSeries.length > 1) {
        header.push(`${s.query}_cohort_pct`);
      }
    });
    const matrix: (string | number)[][] = [header];
    years.forEach((y, idx) => {
      const baseRow = computedSeries[0].alignedRows[idx];
      const rowCells: (string | number)[] = [y, baseRow.books, baseRow.tokens];
      const yearTotalHits = computedSeries.reduce(
        (acc, s) => acc + s.alignedRows[idx].total,
        0
      );
      computedSeries.forEach((s) => {
        const r = s.alignedRows[idx];
        const docShare =
          r.books > 0 ? Number(((r.docs / r.books) * 100).toFixed(2)) : 0;
        const conc = r.docs > 0 ? Number((r.total / r.docs).toFixed(2)) : 0;
        rowCells.push(r.total, r.docs, r.perMillion, docShare, conc);
        if (computedSeries.length > 1) {
          const cohortPct =
            yearTotalHits > 0
              ? Number(((r.total / yearTotalHits) * 100).toFixed(2))
              : 0;
          rowCells.push(cohortPct);
        }
      });
      matrix.push(rowCells);
    });
    return matrix;
  };

  const exportExcel = () => {
    if (computedSeries.length === 0 || years.length === 0) return;
    const matrix = buildExportMatrix();
    const safeName = computedSeries
      .map((s) => s.query.replace(/\s+/g, '_'))
      .join('_');
    downloadExcelFile(`trender_${safeName}.xlsx`, matrix);
  };

  const exportPng = () => {
    if (computedSeries.length === 0 || years.length === 0) return;

    const scale = 2; // 2x Retina-oppløsning (1840px bred)
    const legendHeight = 36 + Math.ceil(visibleSeries.length / 2) * 24;
    const totalH = height + legendHeight;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(scale, scale);

    // Hent aktive temafarger fra rot-elementet
    const rootStyle = getComputedStyle(document.documentElement);
    const bgSurface = rootStyle.getPropertyValue('--surface').trim() || '#ffffff';
    const textMain = rootStyle.getPropertyValue('--text').trim() || '#1e1c1a';
    const textMuted = rootStyle.getPropertyValue('--text-muted').trim() || '#615b53';
    const borderSubtle =
      rootStyle.getPropertyValue('--border-subtle').trim() || '#e4ded5';

    // Bakgrunn
    ctx.fillStyle = bgSurface;
    ctx.fillRect(0, 0, width, totalH);

    // Topptekst / Legend i PNG
    ctx.font = '600 12px "IBM Plex Sans", system-ui, sans-serif';
    let lx = padLeft;
    let ly = 22;
    for (const s of visibleSeries) {
      const label = `${s.query} (${s.totalHits.toLocaleString('nb-NO')} treff · ${s.totalDocs.toLocaleString('nb-NO')} ${t.booksUnit})`;
      const textW = ctx.measureText(label).width + 28;
      if (lx + textW > width - padRight && lx > padLeft) {
        lx = padLeft;
        ly += 22;
      }
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(lx + 5, ly - 4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = textMain;
      ctx.fillText(label, lx + 15, ly);
      lx += textW;
    }

    ctx.save();
    ctx.translate(0, legendHeight);

    // Horisontale rutenettlinjer og Y-etiketter
    ctx.font = '11px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    yTicks.forEach((tVal, idx) => {
      const y = getY(tVal);
      ctx.strokeStyle = borderSubtle;
      ctx.lineWidth = 1;
      if (idx > 0) ctx.setLineDash([4, 4]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      const yLabel =
        metric === 'total' || metric === 'cumulative'
          ? Math.round(tVal).toLocaleString('nb-NO')
          : metric === 'cohort' || metric === 'docShare'
          ? `${tVal.toFixed(0)} %`
          : tVal.toFixed(tVal >= 10 ? 1 : 2);
      ctx.fillText(yLabel, padLeft - 8, y + 4);
    });
    ctx.setLineDash([]);

    // X-aksetikker
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(years.length / 10));
    years.forEach((yr, idx) => {
      const isLast = idx === years.length - 1;
      const isStep = idx % step === 0;
      if (!isStep && !isLast) return;
      if (isStep && !isLast && years.length - 1 - idx < Math.floor(step * 0.6)) {
        return;
      }
      const x = getX(idx);
      ctx.strokeStyle = textMuted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop + plotH);
      ctx.lineTo(x, padTop + plotH + 6);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.fillText(String(yr), x, height - 10);
    });

    // Kurver (og evt. flatefyll)
    for (const s of visibleSeries) {
      if (s.values.length === 0) continue;
      if (showFill) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.4, lineAlpha * 0.22);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(getX(0), padTop + plotH);
        s.values.forEach((v, i) => {
          ctx.lineTo(getX(i), getY(v));
        });
        ctx.lineTo(getX(s.values.length - 1), padTop + plotH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = lineAlpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const x = getX(i);
        const y = getY(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = computedSeries
        .map((s) => s.query.replace(/[^\wæøåÆØÅ-]+/g, '_'))
        .join('_')
        .slice(0, 60);
      a.href = url;
      a.download = `trend_${safeName || 'dhlab'}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  /** File name stem shared by the image exports. */
  const exportStem = () => {
    const safeName = visibleSeries
      .map((s) => s.query.replace(/[^\wæøåÆØÅ-]+/g, '_'))
      .join('_')
      .slice(0, 60) || 'dhlab';
    const prefix =
      view === 'heatmap' ? 'varmekart' : view === 'circles' ? 'sirkler' : view === 'breadth' ? 'bredde_dybde' : 'trend';
    return `${prefix}_${safeName}`;
  };

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  /**
   * A standalone copy of the chart as shown: computed styles are inlined so CSS variables
   * and classes survive outside the page, with a background, and for lines a colour key
   * on top (the grid views name their rows themselves).
   */
  const buildStandaloneSvg = () => {
    const svg = svgRef.current;
    if (!svg) return null;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const w = svg.viewBox.baseVal.width;
    const chartH = svg.viewBox.baseVal.height;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const props = [
      'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
      'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight',
      'text-anchor',
    ];
    const src = [svg, ...Array.from(svg.querySelectorAll('*'))];
    const dst = [clone, ...Array.from(clone.querySelectorAll('*'))];
    src.forEach((el, i) => {
      const cs = getComputedStyle(el);
      const target = dst[i] as SVGElement;
      target.removeAttribute('class');
      target.setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
    });
    const rootStyle = getComputedStyle(document.documentElement);
    const bg = rootStyle.getPropertyValue('--surface').trim() || '#ffffff';
    const textMain = rootStyle.getPropertyValue('--text').trim() || '#1e1c1a';
    const fontFamily = getComputedStyle(svg).getPropertyValue('font-family') || 'system-ui, sans-serif';

    // Move the chart into a group so a key can sit above it.
    const body = document.createElementNS(SVG_NS, 'g');
    while (clone.firstChild) body.appendChild(clone.firstChild);
    let keyH = 0;
    const key = document.createElementNS(SVG_NS, 'g');
    if (view === 'lines') {
      let kx = padLeft;
      let ky = 22;
      for (const s of visibleSeries) {
        const label = `${s.query} (${s.totalHits.toLocaleString('nb-NO')} treff · ${s.totalDocs.toLocaleString('nb-NO')} ${t.booksUnit})`;
        const textW = label.length * 6.6 + 28;
        if (kx + textW > w - padRight && kx > padLeft) {
          kx = padLeft;
          ky += 22;
        }
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', String(kx + 5));
        dot.setAttribute('cy', String(ky - 4));
        dot.setAttribute('r', '5');
        dot.setAttribute('fill', s.color);
        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('x', String(kx + 15));
        text.setAttribute('y', String(ky));
        text.setAttribute('style', `fill:${textMain};font-family:${fontFamily};font-size:12px;font-weight:600`);
        text.textContent = label;
        key.append(dot, text);
        kx += textW;
      }
      keyH = ky + 14;
      body.setAttribute('transform', `translate(0 ${keyH})`);
    }
    const h = chartH + keyH;
    const bgRect = document.createElementNS(SVG_NS, 'rect');
    bgRect.setAttribute('width', String(w));
    bgRect.setAttribute('height', String(h));
    bgRect.setAttribute('fill', bg);
    clone.append(bgRect, key, body);
    clone.setAttribute('xmlns', SVG_NS);
    clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
    clone.setAttribute('width', String(w));
    clone.setAttribute('height', String(h));
    clone.removeAttribute('style');
    return { clone, w, h };
  };

  const exportSvg = () => {
    const built = buildStandaloneSvg();
    if (!built) return;
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(built.clone);
    downloadBlob(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), `${exportStem()}.svg`);
  };

  /** Heatmap and circles: rasterise the standalone SVG at 2x. */
  const exportGridPng = () => {
    const built = buildStandaloneSvg();
    if (!built) return;
    const scale = 2;
    const { clone, w, h } = built;
    clone.setAttribute('width', String(w * scale));
    clone.setAttribute('height', String(h * scale));
    const xml = new XMLSerializer().serializeToString(clone);
    const svgUrl = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `${exportStem()}.png`);
      }, 'image/png');
    };
    img.src = svgUrl;
  };

  const maxVal = useMemo(() => {
    if (metric === 'cohort') return 100;
    let m = 0.0001;
    for (const s of visibleSeries) {
      for (const v of s.values) {
        if (v > m) m = v;
      }
    }
    return m;
  }, [visibleSeries, metric]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxVal * t);

  const yTickLabel = (v: number) =>
    metric === 'total' || metric === 'cumulative'
      ? Math.round(v).toLocaleString('nb-NO')
      : metric === 'cohort' || metric === 'docShare'
      ? `${v.toFixed(0)} %`
      : v.toFixed(v >= 10 ? 1 : 2);
  // Room for the longest y label at the phone font size (about 0.6 em per character).
  const narrowPadLeft = Math.min(
    90,
    Math.max(34, 12 + Math.max(...yTicks.map((v) => yTickLabel(v).length)) * 8.4)
  );

  // SVG dimensions. On phones the line chart is drawn at its real width in pixels, so the
  // axis text is real screen size instead of a 920-wide drawing shrunk to a third.
  const narrow = !isGrid && boxWidth !== null && boxWidth < NARROW_CHART;
  const width = narrow ? Math.round(boxWidth) : 920;
  // Bigger circles get taller rows, so they grow without running into the next word.
  const rowH = view === 'circles' ? Math.round(30 * circleSize) : 24;
  const padLeft = isGrid ? 150 : narrow ? narrowPadLeft : 64;
  const padRight = narrow ? 22 : 24;
  const padTop = isGrid ? 8 : narrow ? 14 : 20;
  const padBottom = narrow ? 34 : 38;
  const plotW = width - padLeft - padRight;
  const height = isGrid
    ? padTop + Math.max(1, visibleSeries.length) * rowH + padBottom
    : narrow
    ? Math.round(Math.min(360, Math.max(220, width * 0.72)))
    : 340;
  const plotH = height - padTop - padBottom;
  // Year labels: about one per 70 px on phones, ten on the wide drawing.
  const xTickCount = narrow ? Math.max(3, Math.floor(plotW / 70)) : 10;

  /** Grid views: years grouped into columns, rows sorted, each cell 0..1 of its scale. */
  const grid = useMemo(() => {
    if (!isGrid || years.length === 0 || visibleSeries.length === 0) return null;
    const span = years[years.length - 1] - years[0] + 1;
    // Columns follow the smoothing; when that gives too many to draw, fall back to wider ones.
    const maxCols = view === 'circles' ? 120 : 280;
    const wanted = Math.max(1, smoothing);
    const binSize = span / wanted <= maxCols ? wanted : Math.max(wanted, pickBinSize(span, maxCols));
    const start = Math.floor(years[0] / binSize) * binSize;
    // Every bin across the period, also those whose years have no rows at all (no books).
    const bins: { from: number; to: number; idxs: number[] }[] = [];
    for (let from = start; from <= years[years.length - 1]; from += binSize) {
      bins.push({ from, to: from + binSize - 1, idxs: [] });
    }
    years.forEach((y, idx) => bins[Math.floor((y - start) / binSize)].idxs.push(idx));
    const baseRows = visibleSeries[0].alignedRows;
    // Mean over the years in the bin that have books; null = no books at all in the bin.
    const rows = visibleSeries.map((s) => {
      const cells = bins.map((b) => {
        const withBooks = b.idxs.filter((i) => baseRows[i].books > 0);
        if (withBooks.length === 0) return null;
        if (metric === 'cumulative') return s.values[withBooks[withBooks.length - 1]] ?? 0;
        return withBooks.reduce((acc, i) => acc + (s.values[i] ?? 0), 0) / withBooks.length;
      });
      let max = 0;
      cells.forEach((v) => {
        if (v !== null && v > max) max = v;
      });
      // Centre of gravity in time: the value-weighted mean year over the years with books,
      // and the weighted standard deviation around it (how long the word "had its time").
      // A single noisy peak year moves it far less than it moves the argmax.
      // Over the whole corpus period, so zooming does not move it.
      const fullBase = visibleSeries[0].fullRows;
      let weight = 0;
      let moment = 0;
      allYears.forEach((y, i) => {
        if (fullBase[i].books === 0) return;
        const w = Math.max(0, s.fullValues[i] ?? 0);
        weight += w;
        moment += w * y;
      });
      const centre = weight > 0 ? moment / weight : null;
      let spread = 0;
      if (centre !== null) {
        let m2 = 0;
        allYears.forEach((y, i) => {
          if (fullBase[i].books === 0) return;
          m2 += Math.max(0, s.fullValues[i] ?? 0) * (y - centre) ** 2;
        });
        spread = Math.sqrt(m2 / weight);
      }
      return { s, cells, max, centre, spread };
    });
    const sharedMax = Math.max(0.0001, ...rows.map((r) => r.max));
    const order = rows.slice();
    if (rowSort === 'peak') order.sort((a, b) => (a.centre ?? Infinity) - (b.centre ?? Infinity));
    else if (rowSort === 'total') order.sort((a, b) => b.s.totalHits - a.s.totalHits);
    return {
      binSize,
      wanted,
      bins,
      rows: order.map((r) => {
        const scale = rowScale === 'shared' ? sharedMax : Math.max(0.0001, r.max);
        return { ...r, norm: r.cells.map((v) => (v === null ? null : Math.min(1, v / scale))) };
      }),
    };
  }, [isGrid, view, years, allYears, visibleSeries, metric, rowSort, rowScale]);

  /**
   * x position of a (fractional) year. Lines run edge to edge; in the grid views each year
   * owns a slot, so the first and last columns are as wide as the others.
   */
  const xOfYear = (year: number) => {
    if (years.length <= 1) return padLeft + plotW / 2;
    const y0 = years[0];
    const span = years[years.length - 1] - y0 || 1;
    const frac = isGrid ? (year - y0 + 0.5) / (span + 1) : (year - y0) / span;
    return padLeft + Math.min(1, Math.max(0, frac)) * plotW;
  };


  // A time axis: x follows the year, so years without books (early print) are not squeezed out.
  const getX = (idx: number) => xOfYear(years[idx]);

  const getY = (val: number) => {
    return padTop + plotH - (val / maxVal) * plotH;
  };

  const formatMetric = (v: number) => {
    if (metric === 'total' || metric === 'cumulative') return Math.round(v).toLocaleString('nb-NO');
    if (metric === 'docShare' || metric === 'cohort') return `${v.toFixed(1)} %`;
    if (metric === 'concentration') return `${v.toFixed(2)} ${t.hitsPerBook}`;
    if (metric === 'clumping') return `${v.toFixed(2)}×`;
    return v.toLocaleString('nb-NO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // The readout under the chart is always laid out (for the last year while nothing is
  // hovered, then invisible), so its height is already taken and nothing below moves.
  const readoutIndex = hoverIndex ?? Math.max(0, years.length - 1);

  /** Year index under the pointer, from its position across the plot area. */
  const indexFromPointer = (e: React.PointerEvent<SVGRectElement>) => {
    // The overlay rect covers exactly the plot area, so its on-screen box maps 1:1 to the years.
    const box = e.currentTarget.getBoundingClientRect();
    const frac = (e.clientX - box.left) / box.width;
    const span = years[years.length - 1] - years[0];
    const year = isGrid ? years[0] - 0.5 + frac * (span + 1) : years[0] + frac * span;
    let best = 0;
    for (let i = 1; i < years.length; i++) {
      if (Math.abs(years[i] - year) < Math.abs(years[best] - year)) best = i;
    }
    return best;
  };

  // Pinch on touch screens and on trackpads (ctrl + wheel): zoom around the fingers or the pointer.
  // Spreading zooms in, pinching zooms out; moving both fingers sideways pans. The newest
  // years and bounds are read through a ref, so the listeners never use a stale period.
  const zoomCtxRef = useRef({ years, allYears });
  zoomCtxRef.current = { years, allYears };
  const pinchRef = useRef<{ dist: number; midYear: number; span: number } | null>(null);
  const lastTapRef = useRef(0);
  const tapStartXRef = useRef<number | null>(null);
  // One finger on a zoomed chart moves the period, as on a map; at full period it picks one.
  const panRef = useRef<{ x: number; from: number; span: number } | null>(null);

  /** Show the years from..to, kept inside the corpus' period and at least MIN_ZOOM_SPAN wide. */
  const zoomToSpan = (from: number, to: number) => {
    const all = zoomCtxRef.current.allYears;
    if (all.length < 2) return;
    const lo = all[0];
    const hi = all[all.length - 1];
    let span = Math.max(MIN_ZOOM_SPAN, to - from);
    if (span >= hi - lo) {
      setZoom(null);
      return;
    }
    let a = from;
    if (a < lo) a = lo;
    if (a + span > hi) a = hi - span;
    span = Math.round(span);
    a = Math.round(a);
    setZoom({ from: a, to: a + span });
  };

  /** Fraction across the plot area for a screen x, from the overlay's on-screen box. */
  const fracAt = (clientX: number, el: Element) => {
    const box = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - box.left) / box.width));
  };

  const startPinch = (xs: number[], el: Element) => {
    const ys = zoomCtxRef.current.years;
    const span = ys[ys.length - 1] - ys[0];
    const mid = (xs[0] + xs[1]) / 2;
    pinchRef.current = {
      dist: Math.max(20, Math.abs(xs[0] - xs[1])),
      midYear: ys[0] + fracAt(mid, el) * span,
      span,
    };
  };

  const movePinch = (xs: number[], el: Element) => {
    const p = pinchRef.current;
    if (!p) return;
    const dist = Math.max(20, Math.abs(xs[0] - xs[1]));
    const span = p.span * (p.dist / dist);
    // Keep the year that was under the fingers' midpoint under it as they move.
    const from = p.midYear - fracAt((xs[0] + xs[1]) / 2, el) * span;
    zoomToSpan(from, from + span);
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      // Ordinary wheel scrolling stays with the page; a trackpad pinch arrives as ctrl + wheel.
      if (!e.ctrlKey) return;
      const overlay = svg.querySelector('.trend-zoom-overlay');
      if (!overlay) return;
      e.preventDefault();
      const ys = zoomCtxRef.current.years;
      if (ys.length < 2) return;
      const span = ys[ys.length - 1] - ys[0];
      const frac = fracAt(e.clientX, overlay);
      const anchor = ys[0] + frac * span;
      const newSpan = span * Math.exp(e.deltaY * 0.01);
      const from = anchor - frac * newSpan;
      zoomToSpan(from, from + newSpan);
    };
    // Two fingers: touch events, not pointer events, because only a cancelled touchstart
    // keeps the browser from taking the gesture for scrolling or page zoom (and then
    // cancelling the pointers). One finger is left to the pointer handlers and the page.
    const overlayOf = () => svg.querySelector('.trend-zoom-overlay');
    const xsOf = (e: TouchEvent) => [e.touches[0].clientX, e.touches[1].clientX];
    const onTouchStart = (e: TouchEvent) => {
      const overlay = overlayOf();
      if (e.touches.length < 2 || !overlay) return;
      e.preventDefault();
      setDragStartIdx(null);
      panRef.current = null;
      startPinch(xsOf(e), overlay);
    };
    const onTouchMove = (e: TouchEvent) => {
      const overlay = overlayOf();
      if (!pinchRef.current || e.touches.length < 2 || !overlay) return;
      e.preventDefault();
      movePinch(xsOf(e), overlay);
    };
    const onTouchEnd = (e: TouchEvent) => {
      // The pinch lasts until every finger is up, so the last one does not start a drag.
      if (e.touches.length === 0) pinchRef.current = null;
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('touchstart', onTouchStart, { passive: false });
    svg.addEventListener('touchmove', onTouchMove, { passive: false });
    svg.addEventListener('touchend', onTouchEnd);
    svg.addEventListener('touchcancel', onTouchEnd);
    return () => {
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('touchstart', onTouchStart);
      svg.removeEventListener('touchmove', onTouchMove);
      svg.removeEventListener('touchend', onTouchEnd);
      svg.removeEventListener('touchcancel', onTouchEnd);
    };
    // zoomToSpan and fracAt read only refs and setZoom; rebind when the chart's svg is replaced.
  }, [svgRef.current]);

  const metricShortLabel = {
    perMillion: t.metricPpm,
    cohort: t.metricCohort,
    docShare: t.metricCoverage,
    concentration: t.metricIntensity,
    clumping: t.metricClumping,
    total: t.metricTotal,
    cumulative: t.metricCumulative,
  }[metric];

  // The view's options: above the chart in the classic layout; in tile mode right under the
  // key row, where the options button next to the view tile is.
  // Extra curve options: behind «Flere valg» in the classic layout, always shown in the tile
  // mode's options dialog, where nothing competes for attention.
  const styleBox =
    computedSeries.length > 0 ? (
        <div className="curve-style-toolbox" role="region" aria-label={t.moreOptionsBtn}>
          {isBreadth ? (
            <>
              <div className="slider-wrap">
                <label htmlFor={`${smoothSelectId}-breadth-line`}>
                  {t.curveThicknessLabel} <strong>{breadthLine.toFixed(1)} px</strong>
                </label>
                <input
                  id={`${smoothSelectId}-breadth-line`}
                  type="range" min={0.8} max={6} step={0.2}
                  value={breadthLine}
                  onChange={(e) => setBreadthLine(Number(e.target.value))}
                />
              </div>
              <div className="slider-wrap">
                <label htmlFor={`${smoothSelectId}-breadth-point`}>
                  {t.pointSizeLabel} <strong>{breadthPoint.toFixed(1)}×</strong>
                </label>
                <input
                  id={`${smoothSelectId}-breadth-point`}
                  type="range" min={0.5} max={3} step={0.1}
                  value={breadthPoint}
                  onChange={(e) => setBreadthPoint(Number(e.target.value))}
                />
              </div>
              <div className="slider-wrap">
                <label htmlFor={`${smoothSelectId}-breadth-font`}>
                  {t.fontSizeLabel} <strong>{breadthFont.toFixed(1)}×</strong>
                </label>
                <input
                  id={`${smoothSelectId}-breadth-font`}
                  type="range" min={0.7} max={2} step={0.1}
                  value={breadthFont}
                  onChange={(e) => setBreadthFont(Number(e.target.value))}
                />
              </div>
            </>
          ) : isGrid ? (
            <>
              <div className="field-inline">
                <label htmlFor={`${smoothSelectId}-sort`}>{t.rowSortLabel}</label>
                <select
                  id={`${smoothSelectId}-sort`}
                  value={rowSort}
                  onChange={(e) => setRowSort(e.target.value as RowSort)}
                >
                  <option value="input">{t.rowSortInput}</option>
                  <option value="peak">{t.rowSortPeak}</option>
                  <option value="total">{t.rowSortTotal}</option>
                </select>
              </div>
              <div className="field-inline">
                <label htmlFor={`${smoothSelectId}-scale`}>{t.rowScaleLabel}</label>
                <select
                  id={`${smoothSelectId}-scale`}
                  value={rowScale}
                  onChange={(e) => setRowScale(e.target.value as RowScale)}
                >
                  <option value="row">{t.rowScaleRow}</option>
                  <option value="shared">{t.rowScaleShared}</option>
                </select>
              </div>
              <div className="checkbox-inline">
                <input
                  id={`${smoothSelectId}-centre`}
                  type="checkbox"
                  checked={showCentre}
                  disabled={metric === 'cumulative'}
                  onChange={(e) => setShowCentre(e.target.checked)}
                />
                <label htmlFor={`${smoothSelectId}-centre`} title={t.showCentreHint}>
                  {t.showCentreLabel}
                </label>
              </div>
              {view === 'circles' && (
                <div className="slider-wrap">
                  <label htmlFor={`${smoothSelectId}-circle-size`}>
                    {t.circleSizeLabel} <strong>{circleSize.toFixed(1)}×</strong>
                  </label>
                  <input
                    id={`${smoothSelectId}-circle-size`}
                    type="range"
                    min={0.6}
                    max={2.5}
                    step={0.1}
                    value={circleSize}
                    onChange={(e) => setCircleSize(Number(e.target.value))}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div className="slider-wrap">
                <label htmlFor={strokeWidthSliderId}>
                  {t.curveThicknessLabel} <strong>{lineWidth.toFixed(1)} px</strong>
                </label>
                <input
                  id={strokeWidthSliderId}
                  type="range"
                  min={0.8}
                  max={6}
                  step={0.2}
                  value={lineWidth}
                  onChange={(e) => setLineWidth(Number(e.target.value))}
                />
              </div>

              <div className="slider-wrap">
                <label htmlFor={strokeAlphaSliderId}>
                  {t.curveAlphaLabel} <strong>{Math.round(lineAlpha * 100)} %</strong>
                </label>
                <input
                  id={strokeAlphaSliderId}
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={lineAlpha}
                  onChange={(e) => setLineAlpha(Number(e.target.value))}
                />
              </div>

              <div className="checkbox-inline">
                <input
                  id={`${strokeAlphaSliderId}-fill`}
                  type="checkbox"
                  checked={fillArea}
                  onChange={(e) => setFillArea(e.target.checked)}
                />
                <label htmlFor={`${strokeAlphaSliderId}-fill`}>{t.curveFillLabel}</label>
              </div>

              <div className="checkbox-inline">
                <input
                  id={`${strokeAlphaSliderId}-fill-auto`}
                  type="checkbox"
                  checked={fillAuto}
                  disabled={!fillArea}
                  onChange={(e) => setFillAuto(e.target.checked)}
                />
                <label htmlFor={`${strokeAlphaSliderId}-fill-auto`}>{t.trendFillAuto(FILL_AUTO_MAX)}</label>
              </div>

              <button
                type="button"
                className="btn-tiny"
                onClick={() => {
                  setLineWidth(DEFAULT_TREND_STYLE.lineWidth);
                  setLineAlpha(DEFAULT_TREND_STYLE.lineAlpha);
                  setFillArea(DEFAULT_TREND_STYLE.fillArea);
                  setFillAuto(DEFAULT_TREND_STYLE.fillAuto);
                }}
              >
                {t.curveResetBtn}
              </button>
            </>
          )}
        </div>
    ) : null;

  const optionsPill = (
      <ToolPill
        id="trend-options"
        label={t.pillOptions}
        summary={`${view === 'lines' ? t.viewLines : view === 'heatmap' ? t.viewHeatmap : view === 'circles' ? t.viewCircles : t.viewBreadth}${isBreadth ? '' : ` · ${metricShortLabel}`}`}
      >
      <div className="trend-toolbar">
        <div className="view-switch" role="group" aria-label={t.trendViewLabel}>
          {VIEWS.map((v) => (
            <button
              type="button"
              key={v}
              className="view-switch-btn"
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v === 'lines' ? t.viewLines : v === 'heatmap' ? t.viewHeatmap : v === 'circles' ? t.viewCircles : t.viewBreadth}
            </button>
          ))}
        </div>

        {isBreadth ? (
          <label className="field-inline">
            <input type="checkbox" checked={breadthNorm} onChange={(e) => setBreadthNorm(e.target.checked)} />
            {t.breadthNormLabel}
          </label>
        ) : (
        <div className="field-inline">
          <label htmlFor={metricGroupName}>{t.metricLabel}</label>
          <select
            id={metricGroupName}
            value={metric}
            disabled={isBreadth}
            onChange={(e) => setMetric(e.target.value as MetricType)}
          >
            <option value="perMillion">{t.metricPpm}</option>
            <option value="cohort">{t.metricCohort}</option>
            <option value="docShare">{t.metricCoverage}</option>
            <option value="concentration">{t.metricIntensity}</option>
            <option value="clumping">{t.metricClumping}</option>
            <option value="total">{t.metricTotal}</option>
            <option value="cumulative">{t.metricCumulative}</option>
          </select>
        </div>
        )}

        {isBreadth ? (
          <div className="field-inline">
            <label htmlFor={`${smoothSelectId}-breadth-bin`}>{t.breadthBinLabel}</label>
            <select
              id={`${smoothSelectId}-breadth-bin`}
              value={breadthBin}
              onChange={(e) => setBreadthBin(Number(e.target.value))}
            >
              {BREADTH_BIN_CHOICES.map((b) => (
                <option key={b} value={b}>
                  {b === 0 ? t.breadthBinAuto(breadthBinSize(years)) : t.breadthBinYears(b)}
                </option>
              ))}
            </select>
          </div>
        ) : (
        <div className="field-inline">
          <label htmlFor={smoothSelectId}>{t.smoothingLabel}</label>
          <select
            id={smoothSelectId}
            value={smoothing}
            disabled={metric === 'cumulative' || isBreadth}
            onChange={(e) => setSmoothing(Number(e.target.value))}
          >
            <option value={1}>{t.smooth1}</option>
            <option value={3}>{t.smooth3}</option>
            <option value={5}>{t.smooth5}</option>
            <option value={11}>{t.smooth11}</option>
          </select>
        </div>
        )}

        {!pillMode && (
          <button
            type="button"
            className="btn-secondary"
            aria-expanded={showStyleBox}
            onClick={() => setShowStyleBox((v) => !v)}
            disabled={computedSeries.length === 0}
          >
            ⚙ {t.moreOptionsBtn}
            </button>
        )}

        <div className="trend-menu-wrap" ref={downloadMenuRef}>
          <button
            type="button"
            className="btn-secondary"
            aria-haspopup="menu"
            aria-expanded={showDownloadMenu}
            onClick={() => setShowDownloadMenu((v) => !v)}
            disabled={computedSeries.length === 0 || years.length === 0}
          >
            ⬇ {t.downloadMenuBtn}
          </button>
          {showDownloadMenu && (
            <div className="trend-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowDownloadMenu(false);
                  if (view !== 'lines') exportGridPng();
                  else exportPng();
                }}
              >
                {t.menuPng}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowDownloadMenu(false);
                  exportSvg();
                }}
              >
                {t.menuSvg}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowDownloadMenu(false);
                  exportExcel();
                }}
              >
                {t.menuExcel}
              </button>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={showNumbers}
                onClick={() => {
                  setShowDownloadMenu(false);
                  setShowNumbers((v) => !v);
                }}
              >
                {showNumbers ? t.hideNumbers : t.showNumbers}
              </button>
            </div>
          )}
        </div>
      </div>
        {pillMode && styleBox}
      </ToolPill>
  );

  return (
    <div className="panel-inner">
      {!pillMode && optionsPill}

      {!pillMode && showStyleBox && styleBox}


      {loading && <PendingStatus label={t.trendLoadingStatus} />}

      {computedSeries.length === 0 && pendingQueries.length > 0 && (
        <div className="series-legend-row" role="status" aria-live="polite">
          {pendingQueries.map((pq) => (
            <div key={pq} className="series-legend-card series-pending">
              <span className="spinner-mini" aria-hidden="true" />
              <span>
                Beregner <code>{pq}</code>…
              </span>
            </div>
          ))}
        </div>
      )}

      {computedSeries.length > 0 && years.length > 0 && (
        <>
          <figure className="chart-figure">
            <div className={`chart-compact-key${showStats ? ' with-stats' : ''}`}>
              <ViewTileSlot />
              {computedSeries.map((s) => {
                const stats = `${s.totalHits.toLocaleString('nb-NO')} ${t.colHits.toLowerCase()} · ${s.totalDocs.toLocaleString('nb-NO')} ${t.booksUnit} (${s.overallConcentration.toFixed(1)} ${t.hitsPerBook}) · ${formatClientMs(s.clientMs, t.cachedMs)}`;
                return (
                  <button
                    type="button"
                    key={s.query}
                    className="chart-compact-key-item series-toggle"
                    aria-pressed={!hiddenQueries.has(s.query)}
                    aria-label={`${s.query}: ${stats}`}
                    title={t.toggleSeriesHint}
                    onClick={() => toggleSeries(s.query)}
                  >
                    <span
                      className="series-swatch"
                      style={{ background: s.color }}
                    />
                    <span className="key-text">
                      <code>{s.query}</code>
                      {showStats && <span className="key-stats">{stats}</span>}
                    </span>
                    {!showStats && (
                      <span className="key-tip" aria-hidden="true">
                        {stats}
                      </span>
                    )}
                  </button>
                );
              })}
              {pendingQueries.map((pq) => (
                <span key={pq} className="chart-compact-key-item series-pending">
                  <span className="spinner-mini" />
                  <code>{pq}</code>…
                </span>
              ))}
              <button
                type="button"
                className="key-stats-toggle"
                aria-pressed={showStats}
                aria-label={t.trendStatsToggle}
                title={t.trendStatsToggle}
                onClick={toggleStats}
              >
                <span aria-hidden="true">ⓘ</span>
              </button>
            </div>
            {pillMode && optionsPill}

            {isBreadth ? (
              <BreadthDepthChart
                t={t}
                series={visibleSeries.map((s) => ({ query: s.query, color: s.color, rows: s.alignedRows }))}
                years={years}
                svgRef={svgRef}
                normalize={breadthNorm}
                binYears={breadthBin}
                lineWidth={breadthLine}
                pointScale={breadthPoint}
                fontScale={breadthFont}
              />
            ) : (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${width} ${height}`}
              className={narrow ? 'trend-svg trend-svg-narrow' : 'trend-svg'}
              style={isGrid || narrow ? { aspectRatio: `${width} / ${height}` } : undefined}
              role="img"
              aria-label={`${isGrid ? (view === 'heatmap' ? t.viewHeatmap : t.viewCircles) : t.viewLines}: ${visibleSeries
                .map((s) => s.query)
                .join(', ')}`}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <defs>
                <pattern id={noBooksPatternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="6" height="6" fill="var(--surface-subtle)" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="var(--text-muted)" strokeOpacity="0.35" strokeWidth="2" />
                </pattern>
              </defs>

              {grid &&
                grid.rows.map((row, ri) => {
                  const y = padTop + ri * rowH;
                  const label = row.s.query.length > 22 ? `${row.s.query.slice(0, 21)}…` : row.s.query;
                  return (
                    <g key={row.s.query}>
                      <text
                        x={padLeft - 14}
                        y={y + rowH / 2 + 4}
                        textAnchor="end"
                        className="chart-axis-text trend-grid-label"
                      >
                        <title>
                          {row.centre !== null
                            ? `${row.s.query}: ${t.centreSummary(Math.round(row.centre), Math.round(row.spread))}`
                            : row.s.query}
                        </title>
                        {label}
                      </text>
                      <rect
                        x={padLeft}
                        y={y + 1}
                        width={plotW}
                        height={rowH - 2}
                        fill="var(--surface-subtle)"
                      />
                      {grid.bins.map((b, bi) => {
                        const x0 = xOfYear(b.from - 0.5);
                        const x1 = xOfYear(b.to + 0.5);
                        const v = row.norm[bi];
                        if (v === null) {
                          return (
                            <rect
                              key={b.from}
                              x={x0}
                              y={y + 1}
                              width={Math.max(0.5, x1 - x0)}
                              height={rowH - 2}
                              fill={`url(#${noBooksPatternId})`}
                            />
                          );
                        }
                        if (v <= 0) return null;
                        if (view === 'heatmap') {
                          return (
                            <rect
                              key={b.from}
                              x={x0}
                              y={y + 1}
                              width={Math.max(0.5, x1 - x0 + 0.3)}
                              height={rowH - 2}
                              fill={row.s.color}
                              fillOpacity={0.08 + 0.92 * v}
                            />
                          );
                        }
                        // Circle area follows the value; big ones may overlap their neighbours a little.
                        const maxR = Math.min(rowH / 2 - 1, (x1 - x0) * 1.25 * circleSize);
                        return (
                          <circle
                            key={b.from}
                            cx={(x0 + x1) / 2}
                            cy={y + rowH / 2}
                            r={Math.max(0.8, Math.sqrt(v) * maxR)}
                            fill={row.s.color}
                            fillOpacity={0.35 + 0.5 * v}
                          />
                        );
                      })}
                    </g>
                  );
                })}

              {grid && showCentre && metric !== 'cumulative' &&
                grid.rows.map((row, ri) => {
                  if (row.centre === null) return null;
                  const cy = padTop + ri * rowH + rowH / 2;
                  // The centre is fixed to the whole period; when zoomed past it, point to it.
                  const lo = years[0] - 0.5;
                  const hi = years[years.length - 1] + 0.5;
                  const a0 = row.centre - row.spread;
                  const b0 = row.centre + row.spread;
                  const inside = row.centre >= lo && row.centre <= hi;
                  const barVisible = b0 >= lo && a0 <= hi;
                  const cx = xOfYear(row.centre);
                  const xa = xOfYear(a0);
                  const xb = xOfYear(b0);
                  const tick = rowH / 2 - 3;
                  const left = row.centre < lo;
                  const ex = left ? padLeft : padLeft + plotW;
                  const dir = left ? -1 : 1;
                  return (
                    <g key={`centre-${row.s.query}`} className="trend-centre-marker" pointerEvents="none">
                      {barVisible && (
                        <>
                          <line x1={xa} x2={xb} y1={cy} y2={cy} className="trend-centre-halo" />
                          <line x1={xa} x2={xb} y1={cy} y2={cy} className="trend-centre-spread" />
                          {a0 >= lo && (
                            <line x1={xa} x2={xa} y1={cy - 3} y2={cy + 3} className="trend-centre-spread" />
                          )}
                          {b0 <= hi && (
                            <line x1={xb} x2={xb} y1={cy - 3} y2={cy + 3} className="trend-centre-spread" />
                          )}
                        </>
                      )}
                      {inside ? (
                        <>
                          <line x1={cx} x2={cx} y1={cy - tick} y2={cy + tick} className="trend-centre-halo" />
                          <line x1={cx} x2={cx} y1={cy - tick} y2={cy + tick} className="trend-centre-tick" />
                        </>
                      ) : (
                        <path
                          className="trend-centre-arrow"
                          d={`M${ex + dir * 7},${cy} L${ex - dir * 1},${cy - 6} L${ex - dir * 1},${cy + 6} Z`}
                        />
                      )}
                    </g>
                  );
                })}

              {grid && hoverIndex !== null && (() => {
                const b = grid.bins.find((bin) => bin.idxs.includes(hoverIndex));
                if (!b) return null;
                const x0 = xOfYear(b.from - 0.5);
                const x1 = xOfYear(b.to + 0.5);
                return (
                  <rect
                    x={x0}
                    y={padTop}
                    width={Math.max(1, x1 - x0)}
                    height={plotH}
                    fill="none"
                    stroke="var(--text)"
                    strokeWidth={1}
                    pointerEvents="none"
                  />
                );
              })()}

              {!isGrid && yTicks.map((t, idx) => {
                const y = getY(t);
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      x2={width - padRight}
                      y1={y}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="chart-axis-text"
                    >
                      {yTickLabel(t)}
                    </text>
                  </g>
                );
              })}

              {years.map((y, idx) => {
                const step = Math.max(1, Math.floor(years.length / xTickCount));
                const isLast = idx === years.length - 1;
                const isStep = idx % step === 0;
                // Unngå at nest siste tikk og siste tikk (f.eks. 2020 og 2025) overlapper
                if (!isStep && !isLast) return null;
                if (isStep && !isLast && years.length - 1 - idx < Math.floor(step * 0.6)) {
                  return null;
                }
                const x = getX(idx);
                return (
                  <g key={y}>
                    <line
                      x1={x}
                      x2={x}
                      y1={padTop + plotH}
                      y2={padTop + plotH + 6}
                      stroke="var(--text-muted)"
                    />
                    <text
                      x={x}
                      y={height - 10}
                      textAnchor="middle"
                      className="chart-axis-text"
                    >
                      {y}
                    </text>
                  </g>
                );
              })}

              {!isGrid && visibleSeries.map((s) => {
                if (s.values.length === 0) return null;
                const linePath = s.values
                  .map(
                    (v, i) =>
                      `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(v).toFixed(1)}`
                  )
                  .join(' ');
                const areaPath = showFill
                  ? `${linePath} L${getX(s.values.length - 1).toFixed(1)},${(
                      padTop + plotH
                    ).toFixed(1)} L${getX(0).toFixed(1)},${(
                      padTop + plotH
                    ).toFixed(1)} Z`
                  : '';
                return (
                  <g key={s.query}>
                    {showFill && (
                      <path
                        d={areaPath}
                        fill={s.color}
                        fillOpacity={Math.min(0.4, lineAlpha * 0.22)}
                      />
                    )}
                    <path
                      d={linePath}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={narrow ? lineWidth * 0.6 : lineWidth}
                      strokeOpacity={lineAlpha}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {!isGrid && hoverIndex !== null && (
                <g>
                  <line
                    x1={getX(hoverIndex)}
                    x2={getX(hoverIndex)}
                    y1={padTop}
                    y2={padTop + plotH}
                    stroke="var(--text-muted)"
                    strokeDasharray="3 3"
                  />
                  {visibleSeries.map((s) => {
                    const val = s.values[hoverIndex] ?? 0;
                    return (
                      <circle
                        key={s.query}
                        cx={getX(hoverIndex)}
                        cy={getY(val)}
                        r={4.5}
                        fill={s.color}
                        stroke="var(--surface)"
                        strokeWidth={2}
                      />
                    );
                  })}
                </g>
              )}

              {dragStartIdx !== null && hoverIndex !== null && hoverIndex !== dragStartIdx && (
                <rect
                  className="trend-zoom-selection"
                  x={Math.min(getX(dragStartIdx), getX(hoverIndex))}
                  y={padTop}
                  width={Math.abs(getX(hoverIndex) - getX(dragStartIdx))}
                  height={plotH}
                />
              )}

              <rect
                className="trend-zoom-overlay"
                data-from={years[0]}
                data-to={years[years.length - 1]}
                x={padLeft}
                y={padTop}
                width={plotW}
                height={plotH}
                fill="transparent"
                onPointerMove={(e) => {
                  if (pinchRef.current) return;
                  const pan = panRef.current;
                  if (pan) {
                    const box = e.currentTarget.getBoundingClientRect();
                    const from = pan.from - ((e.clientX - pan.x) / box.width) * pan.span;
                    zoomToSpan(from, from + pan.span);
                    return;
                  }
                  setHoverIndex(indexFromPointer(e));
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // the pointer is already gone: the drag still works without capture
                  }
                  if (pinchRef.current) return;
                  if (e.pointerType === 'touch') {
                    tapStartXRef.current = e.isPrimary ? e.clientX : null;
                    if (e.isPrimary && zoom && years.length < allYears.length) {
                      panRef.current = {
                        x: e.clientX,
                        from: years[0],
                        span: years[years.length - 1] - years[0],
                      };
                      return;
                    }
                  }
                  setDragStartIdx(indexFromPointer(e));
                }}
                onPointerUp={(e) => {
                  const panned = panRef.current;
                  panRef.current = null;
                  if (pinchRef.current) {
                    setDragStartIdx(null);
                    return;
                  }
                  if (panned && Math.abs(e.clientX - panned.x) >= 10) return;
                  if (e.pointerType === 'touch') {
                    // A tap (the finger hardly moved): two in a row show the whole period, like double-click.
                    const startX = tapStartXRef.current;
                    tapStartXRef.current = null;
                    if (startX !== null && Math.abs(e.clientX - startX) < 10) {
                      setDragStartIdx(null);
                      if (e.timeStamp - lastTapRef.current < 350) {
                        setZoom(null);
                        lastTapRef.current = 0;
                      } else {
                        lastTapRef.current = e.timeStamp;
                      }
                      return;
                    }
                  }
                  if (dragStartIdx === null) return;
                  const endIdx = indexFromPointer(e);
                  const a = years[Math.min(dragStartIdx, endIdx)];
                  const b = years[Math.max(dragStartIdx, endIdx)];
                  setDragStartIdx(null);
                  if (b - a >= 2) setZoom({ from: a, to: b });
                }}
                onPointerCancel={() => {
                  panRef.current = null;
                  setDragStartIdx(null);
                }}
                onDoubleClick={() => setZoom(null)}
              >
                <title>{zoom ? t.zoomResetHint : t.zoomDragHint}</title>
              </rect>
            </svg>
            )}

            <figcaption className="chart-caption">
              {isBreadth ? (
                <span>{t.breadthNote(breadthBinSize(years, breadthBin), MIN_DOCS, breadthNorm)}</span>
              ) : grid && years.length > 0 ? (
                (() => {
                  const bi = grid.bins.findIndex((bin) => bin.idxs.includes(readoutIndex));
                  const b = grid.bins[bi];
                  if (!b) return null;
                  const from = Math.max(b.from, years[0]);
                  const to = Math.min(b.to, years[years.length - 1]);
                  return (
                    <div className={`hover-multi-readout${hoverIndex === null ? ' is-idle' : ''}`}>
                      <strong>{from === to ? `${t.yearLabel} ${from}` : `${from}–${to}`}:</strong>
                      {grid.rows.map((row) => {
                        const v = row.cells[bi];
                        return (
                          <span key={row.s.query} className="hover-series-chip">
                            <span className="series-swatch" style={{ background: row.s.color }} />
                            <code>{row.s.query}</code>:{' '}
                            <strong>{v === null ? t.noBooksLabel : formatMetric(v)}</strong>
                            {showCentre && metric !== 'cumulative' && row.centre !== null && (
                              <span className="muted">
                                {' '}
                                ({t.centreSummary(Math.round(row.centre), Math.round(row.spread))})
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  );
                })()
              ) : years.length > 0 ? (
                <div className={`hover-multi-readout${hoverIndex === null ? ' is-idle' : ''}`}>
                  <strong>
                    {t.yearLabel} {years[readoutIndex]}:
                  </strong>
                  {visibleSeries.map((s) => {
                    const r = s.alignedRows[readoutIndex];
                    const v = s.values[readoutIndex] ?? 0;
                    return (
                      <span key={s.query} className="hover-series-chip">
                        <span
                          className="series-swatch"
                          style={{ background: s.color }}
                        />
                        <code>{s.query}</code>: <strong>{formatMetric(v)}</strong>{' '}
                        ({r.total.toLocaleString('nb-NO')} · {r.docs} {t.booksUnit})
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </figcaption>
            <div className="trend-zoom-bar">
              {zoom && years.length >= 2 && (years[0] !== dataBounds.min || years[years.length - 1] !== dataBounds.max) ? (
                <>
                  <span>
                    {t.zoomShowing} <strong>{years[0]}–{years[years.length - 1]}</strong>
                  </span>
                  <button type="button" className="btn-tiny" onClick={() => setZoom(null)}>
                    ⟲ {t.zoomResetBtn(dataBounds.min, dataBounds.max)}
                  </button>
                </>
              ) : null}
            </div>
          </figure>

          {showNumbers && (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby={tableCaptionId}
              className="table-wrapper"
            >
              <table>
                <caption id={tableCaptionId} className="table-caption">
                  Årstabell ({years[0]}–{years[years.length - 1]})
                </caption>
                <thead>
                  <tr>
                    <th scope="col">År</th>
                    <th scope="col">Bøker i korpus</th>
                    {computedSeries.map((s) => (
                      <th key={s.query} scope="col">
                        <code>{s.query}</code> (verdi / treff / {t.booksUnit})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {years
                    .slice()
                    .reverse()
                    .map((y) => {
                      const idx = years.indexOf(y);
                      const baseRow = computedSeries[0].alignedRows[idx];
                      return (
                        <tr key={y}>
                          <th scope="row">{y}</th>
                          <td>{baseRow.books.toLocaleString('nb-NO')}</td>
                          {computedSeries.map((s) => {
                            const r = s.alignedRows[idx];
                            const v = s.values[idx] ?? 0;
                            return (
                              <td key={s.query}>
                                <strong>{formatMetric(v)}</strong>{' '}
                                <span className="muted">
                                  ({r.total.toLocaleString('nb-NO')} i {r.docs})
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!loading && computedSeries.length === 0 && (
        <div className="empty-box">Ingen årsdata funnet for dette søket/korpuset.</div>
      )}
    </div>
  );
};
