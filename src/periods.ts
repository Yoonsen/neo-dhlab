/**
 * Date periods for newspaper corpora: named periods (Easter, Whitsun, Christmas …) repeated over a span of
 * years, and free lists of date ranges. All periods go in one `timestamp` node with `ranges`, so «every
 * newspaper at Easter 1950–2000» is one corpus token.
 */

export interface DateRange {
  /** YYYYMMDD, inclusive. */
  from: number;
  to: number;
}

export type NamedPeriod = 'easter' | 'whitsun' | 'may17' | 'summer' | 'christmas' | 'newyear';

export const NAMED_PERIODS: NamedPeriod[] = ['easter', 'whitsun', 'may17', 'summer', 'christmas', 'newyear'];

/** At most this many ranges in one `ranges` node (the server's limit). */
export const MAX_RANGES = 5000;

const ymd = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

/** Easter Sunday (Gregorian), by the anonymous Gregorian algorithm. */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/** The dates a named period covers in one year. */
export function namedPeriodRange(period: NamedPeriod, year: number): DateRange {
  switch (period) {
    case 'easter': {
      // Palm Sunday to Easter Monday (palmesøndag–2. påskedag)
      const e = easterSunday(year);
      return { from: ymd(addDays(e, -7)), to: ymd(addDays(e, 1)) };
    }
    case 'whitsun': {
      // Whitsun weekend: Saturday to Whit Monday (pinseaften–2. pinsedag)
      const e = easterSunday(year);
      return { from: ymd(addDays(e, 48)), to: ymd(addDays(e, 50)) };
    }
    case 'christmas':
      // Christmas Eve and the days up to New Year's Eve (julaften og romjula)
      return { from: year * 10000 + 1224, to: year * 10000 + 1231 };
    case 'newyear':
      // New Year's Eve to 2 January, starting in the given year
      return { from: year * 10000 + 1231, to: (year + 1) * 10000 + 102 };
    case 'summer': {
      // Fellesferie: ISO weeks 28–30, Monday to Sunday
      const jan4 = new Date(Date.UTC(year, 0, 4));
      const week1Monday = addDays(jan4, -((jan4.getUTCDay() + 6) % 7));
      const start = addDays(week1Monday, 27 * 7);
      return { from: ymd(start), to: ymd(addDays(start, 20)) };
    }
    case 'may17':
      // The day before to the day after, since few newspapers come out on 17 May itself
      return { from: year * 10000 + 516, to: year * 10000 + 518 };
  }
}

export function namedPeriodRanges(period: NamedPeriod, fromYear: number, toYear: number): DateRange[] {
  const out: DateRange[] = [];
  for (let y = fromYear; y <= toYear; y += 1) out.push(namedPeriodRange(period, y));
  return out;
}

/**
 * The /corpus query node for a list of ranges: one `timestamp` node with `ranges`. A query may hold at most 200
 * nodes, so one node per range (joined with `or`) would fail for long spans; `ranges` takes up to 5000.
 */
export function rangesNode(ranges: DateRange[]): Record<string, unknown> {
  if (ranges.length === 1) return { k: 'timestamp', from: ranges[0].from, to: ranges[0].to };
  return { k: 'timestamp', ranges: ranges.map((r) => [r.from, r.to]) };
}

/** One end of a from/to range: a year, or a date as YYYYMMDD. */
export type RangeEnd = { kind: 'year'; value: number } | { kind: 'date'; value: number };

/**
 * Read a from/to field: «1990» is a year; «1990-05», «1990-05-17», «19900517» and «17.05.1990» are dates.
 * A month on its own covers the whole month (first day for «from», last day for «to»).
 */
export function parseRangeEnd(input: string, isEnd: boolean): RangeEnd | null {
  const s = input.trim();
  if (!s) return null;
  let y: number, m: number | null = null, d: number | null = null;
  let match: RegExpMatchArray | null;
  if ((match = s.match(/^(\d{4})$/))) {
    return { kind: 'year', value: Number(match[1]) };
  } else if ((match = s.match(/^(\d{4})(\d{2})(\d{2})$/))) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = s.match(/^(\d{4})[-./](\d{1,2})(?:[-./](\d{1,2}))?$/))) {
    [y, m] = [Number(match[1]), Number(match[2])];
    d = match[3] ? Number(match[3]) : null;
  } else if ((match = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) {
    [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    return null;
  }
  if (m < 1 || m > 12) return null;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d === null) d = isEnd ? lastDay : 1;
  if (d < 1 || d > lastDay) return null;
  return { kind: 'date', value: y * 10000 + m * 100 + d };
}

/** A year as the first or last day, for a date range where one end is a year. */
export function asDate(end: RangeEnd, isEnd: boolean): number {
  return end.kind === 'date' ? end.value : end.value * 10000 + (isEnd ? 1231 : 101);
}

/**
 * Read a list of periods: ranges separated by «;» or new lines, each «A..B», «A–B», «A til B» or a single
 * «A», where A and B are years, months or dates as in the From/To fields.
 */
export function parsePeriodList(text: string): DateRange[] | { error: string } {
  const out: DateRange[] = [];
  for (const raw of text.split(/[;\n]+/)) {
    const seg = raw.trim();
    if (!seg) continue;
    const parts = seg.split(/\s*(?:\.\.|–|—|\s-\s|\s+til\s+|\s+to\s+)\s*/);
    if (parts.length > 2) return { error: seg };
    const a = parseRangeEnd(parts[0], false);
    const b = parseRangeEnd(parts[1] ?? parts[0], true);
    if (!a || !b) return { error: seg };
    const range = { from: asDate(a, false), to: asDate(b, true) };
    if (range.from > range.to) return { error: seg };
    out.push(range);
  }
  return out;
}

export function formatRangeEnd(end: RangeEnd | null): string {
  if (!end) return '*';
  if (end.kind === 'year') return String(end.value);
  const v = String(end.value);
  return `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6)}`;
}
