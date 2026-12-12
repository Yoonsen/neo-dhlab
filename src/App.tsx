import { trackResultsArea } from './holdHeight';
import { ViewSwitcher } from './components/ViewSwitcher';
import { DialogPanel } from './components/DialogPanel';
import { ServerStatus } from './components/ServerStatus';
import { CORPUS_FILE_ACCEPT, corpusFromFile } from './corpusUpload';
import { ViewTileContext } from './ViewTileSlot';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActiveCorpus,
  BookMetadataRow,
  buildCorpusRequest,
  buildNearQueryPayload,
  downloadCorpusToken,
  checkHealth,
  ensureDoctypes,
  getAppDoctype,
  setAppDoctype,
  ConcordanceResponse,
  DEFAULT_BASE_URL,
  CorpusTextStats,
  fetchConcordancePublic,
  fetchCorpusTextStats,
  fetchCorpusTotals,
  fetchMetadata,
  fetchNearCount,
  fetchYearTrend,
  fetchYearTrendMulti,
  onServerBusy,
  ServerBusyInfo,
  HealthResponse,
  ParsedQuery,
  parseMultiSearchQuery,
  resolveEffectiveCorpus,
  setResponseCacheEnabled,
  TEXT_STATS_MAX_BOOKS,
  fetchServerLoad,
  ServerLoad,
} from './api';
import {
  CURRENT_BUILD_ID,
  CURRENT_CHANGELOG_VERSION,
} from './changelog';
import { ChangelogDialog } from './components/ChangelogDialog';
import { CompareView } from './components/CompareView';
import {
  COMPARE_CONCURRENCY,
  CompareCorpus,
  CompareCount,
  CompareTotals,
  CompareTrend,
  MAX_COMPARE,
  WHOLE_COLLECTION_PREFIX,
  MergeOp,
  compareKey,
  cutCorpusNode,
  mergeDoctype,
  mergeQuery,
  parseYearCut,
  runPool,
} from './compare';
import { CollocationsView } from './components/CollocationsView';
import { ConcordanceView } from './components/ConcordanceView';
import { CorpusBuilder } from './components/CorpusBuilder';
import { DispersionView } from './components/DispersionView';
import { InspectCorpusView } from './components/InspectCorpusView';
import { HelpDialog } from './components/HelpDialog';
import { CountSeriesItem, OverviewTab } from './components/OverviewTab';
import { SERIES_COLORS, TrendChart, TrendSeriesItem } from './components/TrendChart';
import { PanelOptionsContext, PillModeContext, ToolPill } from './PillMode';
import { TRANSLATIONS, UI_LANG_OPTIONS, UI_LANG_PLANNED, UiLang, adaptStrings, collectionDocs, setCollectionDocs } from './i18n';

type TabId = 'overview' | 'concordance' | 'collocations' | 'trends' | 'dispersion' | 'inspect';

const RECENT_STORAGE_KEY = 'neo_dhlab_recent_queries_v1';
const SAVED_CORPORA_KEY = 'neo_dhlab_saved_corpora_v1';

const NO_CORPUS: ActiveCorpus = {
  enabled: false,
  label: '',
  corpusToken: null,
  filterIds: [],
  size: 0,
  sourceDescription: '',
};
/** Most corpora the server takes in one corpusTokens call. */
const MAX_CORPUS_TOKENS = 20;

/** Corpora saved before newspapers came in were built from books. */
const corpusDoctypeOf = (c: { doctype?: string[] }): string[] => c.doctype ?? ['digibok'];
/** A corpus fits the chosen collection when all its types are part of it. */
const fitsDoctype = (corpusTypes: string[], chosen: string[]): boolean =>
  corpusTypes.every((d) => chosen.includes(d));

const THEME_VOLUME_KEY = 'neo_dhlab_theme_volume_v1';
const UI_LANG_KEY = 'neo_dhlab_ui_lang_v1';
const CACHE_ENABLED_KEY = 'neo_dhlab_cache_enabled_v1';
const SEEN_CHANGELOG_KEY = 'neo_dhlab_seen_changelog_v1';

/** NB colour volumes (nb.no/design), light and dark, plus mixes that give the top bar or corpus line another volume. */
type ThemeVolume = 'calm' | 'neutral' | 'peach' | 'loud' | 'dark' | 'dark-neutral' | 'dark-loud' | 'mix-band' | 'mix-strip' | 'mix-night';
const PILL_MODE_KEY = 'neo-dhlab-pill-mode';
/** Whether the options of the panel in view are shown (tile mode). */
const PANEL_OPTIONS_KEY = 'neo-dhlab-panel-options';
const THEME_VOLUMES: ThemeVolume[] = [
  'neutral', 'peach', 'loud', 'calm', 'dark', 'dark-neutral', 'dark-loud', 'mix-band', 'mix-strip', 'mix-night',
];

/** The arc tab lists a small corpus's own books; otherwise it takes its books from the concordance hits. */
function dispersionUsesCorpusBooks(c: ActiveCorpus): boolean {
  return c.enabled && !!c.corpusToken && c.size > 0 && c.size <= 1000;
}

function loadThemeVolume(): ThemeVolume {
  try {
    const val = localStorage.getItem(THEME_VOLUME_KEY);
    if (val && (THEME_VOLUMES as string[]).includes(val)) return val as ThemeVolume;
  } catch {
    // ignore storage errors
  }
  // Standard (Aubergine on Fersken 20, the design profile's starting point), with the top bar in the
  // background colour: the tile layout is quiet enough that the bar need not stand apart.
  return 'peach';
}

function loadCacheEnabled(): boolean {
  try {
    return localStorage.getItem(CACHE_ENABLED_KEY) !== 'off';
  } catch {
    return true;
  }
}

function loadUiLang(): UiLang {
  try {
    const val = localStorage.getItem(UI_LANG_KEY) as UiLang | null;
    if (val && val in TRANSLATIONS) return val;
  } catch {
    // ignore storage errors
  }
  return 'no';
}

interface SavedCorpusEntry {
  id: string;
  label: string;
  corpusToken: string;
  size: number;
  sourceDescription: string;
  savedAt: string;
  doctype?: string[];
}

function loadSavedCorpora(): SavedCorpusEntry[] {
  try {
    const raw = localStorage.getItem(SAVED_CORPORA_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return [];
}

const DEFAULT_RECENT_QUERIES: string[] = [
  'demokrati, diktatur',
  'demokrati diktatur',
  'demokrati ^diktatur',
  'NEAR(skib storm, 10)',
  '(skib OR skip) storm',
  '"demokrati diktatur"~10',
  '"i forhold til"',
  'krig fred Europa',
  'sjarken og, ^sjarken og',
];

function loadRecentQueries(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return DEFAULT_RECENT_QUERIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RECENT_QUERIES;
}

export const App: React.FC = () => {
  const searchInputId = useId();
  const windowSliderId = useId();
  const symmetricCheckId = useId();

  const [baseUrl] = useState<string>(DEFAULT_BASE_URL);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthMs, setHealthMs] = useState<number | null>(null);
  /** Others on the server right now (from /stats, counts only), so slow answers have an explanation. */
  const [serverLoad, setServerLoad] = useState<ServerLoad | null>(null);
  const [themeVolume, setThemeVolume] = useState<ThemeVolume>(loadThemeVolume);
  const [uiLang, setUiLang] = useState<UiLang>(loadUiLang);
  const [doctype, setDoctype] = useState<string[]>(getAppDoctype());
  const chooseDoctype = (next: string[]) => {
    setAppDoctype(next);
    setDoctype(next);
  };
  const [knownDoctypes, setKnownDoctypes] = useState<string[]>([]);
  // knownDoctypes is set after /health, which also updates the collection sizes the strings use.
  const t = useMemo(
    () => adaptStrings(TRANSLATIONS[uiLang], uiLang, doctype),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uiLang, doctype, knownDoctypes]
  );
  const [cacheEnabled, setCacheEnabled] = useState<boolean>(() => {
    const on = loadCacheEnabled();
    setResponseCacheEnabled(on);
    return on;
  });

  const handleCacheToggle = () => {
    const next = !cacheEnabled;
    setCacheEnabled(next);
    setResponseCacheEnabled(next);
    try {
      localStorage.setItem(CACHE_ENABLED_KEY, next ? 'on' : 'off');
    } catch {
      // ignore storage errors
    }
  };

  /** Experimental tile mode: panels fold into pills (see PillMode.tsx). */
  const [pillMode, setPillMode] = useState<boolean>(() => {
    try {
      // On unless someone has turned it off (tile mode became the default on 2026-12-11).
      return localStorage.getItem(PILL_MODE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const handlePillModeToggle = () => {
    const next = !pillMode;
    setPillMode(next);
    try {
      localStorage.setItem(PILL_MODE_KEY, next ? 'on' : 'off');
    } catch {
      // ignore storage errors
    }
  };

  /** Tile mode: the top bar, tabs and pills hide after a search; the + in the search field brings them back. */
  /** Tile mode: the corpus line or the window options, opened from a chip in the search panel. */
  const [composerSheet, setComposerSheet] = useState<'corpus' | 'window' | null>(null);
  /** The + in the search field: pick a corpus file and use it at once. */
  const corpusFileRef = useRef<HTMLInputElement>(null);
  const [corpusUploading, setCorpusUploading] = useState(false);
  const [corpusUploadError, setCorpusUploadError] = useState<string | null>(null);
  const toggleComposerSheet = (sheet: 'corpus' | 'window') =>
    setComposerSheet((cur) => (cur === sheet ? null : sheet));
  /** Closing a sheet with × or Escape returns focus to the chip that opened it. */
  const closeComposerSheet = () => {
    const chip = document.querySelector<HTMLElement>(
      composerSheet === 'corpus' ? '.composer-chip-corpus' : '.composer-chip:not(.composer-chip-corpus)'
    );
    setComposerSheet(null);
    chip?.focus();
  };
  /** Tile mode: until the first search the field sits in the middle with a question, like a start page. */
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const hideChromeAfterSearch = () => {
    setHasSearched(true);
    if (!pillMode) return;
    setComposerSheet(null);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  // Tile mode keeps the search field above the on-screen keyboard (iOS moves fixed elements unpredictably).
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    if (!pillMode || !vv) {
      root.style.removeProperty('--kb-offset');
      return;
    }
    const update = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty('--kb-offset', `${Math.round(offset)}px`);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      root.style.removeProperty('--kb-offset');
    };
  }, [pillMode]);

  const handleThemeChange = (next: ThemeVolume) => {
    setThemeVolume(next);
    try {
      localStorage.setItem(THEME_VOLUME_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const handleLangChange = (next: UiLang) => {
    setUiLang(next);
    document.documentElement.lang = next === 'no' ? 'nb' : next;
    try {
      localStorage.setItem(UI_LANG_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  // Corpus context state
  const [corpus, setCorpus] = useState<ActiveCorpus>({
    enabled: false,
    label: 'Hele samlingen',
    corpusToken: null,
    filterIds: [],
    size: 0,
    sourceDescription: '',
  });
  // Words in the corpus and books that have metadata but no text yet; fetched in the background.
  const [corpusTextStats, setCorpusTextStats] = useState<CorpusTextStats | null>(null);
  const [corpusDialogOpen, setCorpusDialogOpen] = useState<boolean>(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState<boolean>(false);
  const [changelogOpen, setChangelogOpen] = useState<boolean>(false);
  const [hasUnreadChangelog, setHasUnreadChangelog] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SEEN_CHANGELOG_KEY) !== CURRENT_CHANGELOG_VERSION;
    } catch {
      return false;
    }
  });
  const [updateAvailable, setUpdateAvailable] = useState<boolean>(false);
  const [savedCorpora, setSavedCorpora] = useState<SavedCorpusEntry[]>(loadSavedCorpora);
  const [corpusMenuOpen, setCorpusMenuOpen] = useState<boolean>(false);

  const handleOpenChangelog = () => {
    setChangelogOpen(true);
    setHasUnreadChangelog(false);
    try {
      localStorage.setItem(SEEN_CHANGELOG_KEY, CURRENT_CHANGELOG_VERSION);
    } catch {
      // ignore storage errors
    }
  };

  // Active option tab ABOVE the search input
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  // Search expression state + recent queries in localStorage
  const [queryText, setQueryText] = useState<string>('demokrati, diktatur');
  const [windowSize, setWindowSize] = useState<number>(5);
  const [symmetric, setSymmetric] = useState<boolean>(true);
  const [recentQueries, setRecentQueries] = useState<string[]>(loadRecentQueries);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);

  // Counting state
  const [countItems, setCountItems] = useState<CountSeriesItem[]>([]);
  const [pendingCountQueries, setPendingCountQueries] = useState<string[]>([]);
  const [countLoading, setCountLoading] = useState<boolean>(false);
  const [countError, setCountError] = useState<string | null>(null);

  // Trend state
  const [trendSeries, setTrendSeries] = useState<TrendSeriesItem[]>([]);
  const [pendingTrendQueries, setPendingTrendQueries] = useState<string[]>([]);
  const [trendLoading, setTrendLoading] = useState<boolean>(false);
  const [trendError, setTrendError] = useState<string | null>(null);
  const [startYear] = useState<number>(1450);
  const [endYear] = useState<number>(2026);

  // Corpus comparison: the same search repeated in several corpora (Telling and Trender only).
  // Ticking two or more corpora is the comparison; it starts empty on every visit.
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const compareIdsAtOpen = useRef<string[]>([]);
  // A year span all compared corpora are cut to (AND with the years); empty fields mean no cut.
  const [cutFromText, setCutFromText] = useState<string>('');
  const [cutToText, setCutToText] = useState<string>('');
  const compareYearCut = useMemo(() => parseYearCut(cutFromText, cutToText), [cutFromText, cutToText]);
  const cutKey = compareYearCut ? `${compareYearCut.from}-${compareYearCut.to}` : '';
  const cutAtOpen = useRef<string>('');
  // Status of «merge into a new corpus» in the compare picker.
  const [mergeStatus, setMergeStatus] = useState<{ busy: boolean; text: string } | null>(null);
  const [comparePickerOpen, setComparePickerOpen] = useState<boolean>(false);
  const [compareLists, setCompareLists] = useState<{ count: ParsedQuery[]; trend: ParsedQuery[] }>({
    count: [],
    trend: [],
  });
  const [compareCounts, setCompareCounts] = useState<Record<string, CompareCount>>({});
  const [compareTotals, setCompareTotals] = useState<Record<string, CompareTotals>>({});
  const [compareTrends, setCompareTrends] = useState<Record<string, CompareTrend>>({});
  const [compareRan, setCompareRan] = useState<{ count: string; trend: string }>({ count: '', trend: '' });
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  // The server queue is full: calls wait and try again; say so instead of showing an error.
  const [serverBusy, setServerBusy] = useState<ServerBusyInfo | null>(null);
  useEffect(() => onServerBusy(setServerBusy), []);

  const compareChoices = useMemo<CompareCorpus[]>(() => {
    const types = knownDoctypes.length > 0 ? knownDoctypes : ['digibok'];
    const whole: CompareCorpus[] = types.map((d) => ({
      id: `${WHOLE_COLLECTION_PREFIX}${d}`,
      label: TRANSLATIONS[uiLang].wholeCollectionOf(d),
      corpus: {
        enabled: false,
        label: '',
        corpusToken: null,
        filterIds: [],
        size: collectionDocs([d]),
        sourceDescription: '',
      },
      doctype: [d],
      color: '',
    }));
    const saved: CompareCorpus[] = savedCorpora.map((sc) => ({
      id: sc.id,
      label: sc.label,
      corpus: {
        enabled: true,
        label: sc.label,
        corpusToken: sc.corpusToken,
        filterIds: [],
        size: sc.size,
        sourceDescription: sc.sourceDescription,
        doctype: corpusDoctypeOf(sc),
      },
      doctype: corpusDoctypeOf(sc),
      color: '',
    }));
    return [...whole, ...saved];
  }, [knownDoctypes, savedCorpora, uiLang]);

  const compareCorpora = useMemo<CompareCorpus[]>(
    () =>
      compareIds
        .map((id) => compareChoices.find((c) => c.id === id))
        .filter((c): c is CompareCorpus => Boolean(c))
        .map((c, j) => {
          const colored = { ...c, color: SERIES_COLORS[j % SERIES_COLORS.length] };
          if (!compareYearCut) return colored;
          // The id carries the span, so results for another span are never mixed up with these.
          const span = `${compareYearCut.from}–${compareYearCut.to}`;
          return { ...colored, id: `${c.id}@${span}`, label: `${c.label} · ${span}`, yearCut: compareYearCut };
        }),
    [compareIds, compareChoices, compareYearCut]
  );
  const compareActive = compareCorpora.length >= 2;

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= MAX_COMPARE
          ? prev
          : [...prev, id];
      return next;
    });
  };

  // Concordance state
  const [selectedConcQuery, setSelectedConcQuery] = useState<ParsedQuery | null>(null);
  const [selectedCollQuery, setSelectedCollQuery] = useState<ParsedQuery | null>(null);
  const [concData, setConcData] = useState<ConcordanceResponse | null>(null);
  const [concMs, setConcMs] = useState<number | null>(null);
  const [concLoading, setConcLoading] = useState<boolean>(false);
  const [concError, setConcError] = useState<string | null>(null);
  const [concOptions, setConcOptions] = useState<{
    limit: number;
    before: number;
    after: number;
  }>({
    limit: 30,
    before: 10,
    after: 10,
  });

  // Bibliografisk metadata-cache (dhlabid -> BookMetadataRow) + valgte bøker for narrativ bue
  const [metadataById, setMetadataById] = useState<Record<number, BookMetadataRow>>({});
  const [dispersionBookIds, setDispersionBookIds] = useState<number[]>([]);
  const [submittedDispParsedList, setSubmittedDispParsedList] = useState<ParsedQuery[]>(
    () => parseMultiSearchQuery('demokrati, diktatur', 5, true)
  );

  const mergeMetadataRows = useCallback((rows: BookMetadataRow[]) => {
    if (!rows || rows.length === 0) return;
    setMetadataById((prev) => {
      const next = { ...prev };
      for (const r of rows) {
        next[r.dhlabid] = { ...next[r.dhlabid], ...r };
      }
      return next;
    });
  }, []);

  const abortRef = useRef<AbortController | null>(null);

  const startNewRequest = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    return ctrl.signal;
  };

  const rememberQuery = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentQueries((prev) => {
      const next = [clean, ...prev.filter((item) => item !== clean)].slice(0, 15);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const allParsedList = useMemo(
    () => parseMultiSearchQuery(queryText, windowSize, symmetric),
    [queryText, windowSize, symmetric]
  );

  const anyParseError = useMemo(
    () => allParsedList.find((p) => p.parseError)?.parseError ?? null,
    [allParsedList]
  );

  const activeDialect = useMemo(() => {
    if (
      allParsedList.some(
        (p) =>
          p.syntaxDialect === 'fts5' &&
          (/\bWHERE\b/.test(p.raw) ||
            /^\s*\{.+\|.+\}\s*$/.test(p.raw) ||
            /\^\S+/.test(p.raw) ||
            /,\s*\+\d+/.test(p.raw) ||
            /,\s*(?:false|true|asym|sym|ordered|->)\s*\)/i.test(p.raw))
      )
    ) {
      return 'FTS5+';
    }
    if (allParsedList.some((p) => p.syntaxDialect === 'fts5')) return 'FTS5';
    if (allParsedList.some((p) => p.syntaxDialect === 'elastic')) return 'Elastic';
    return null;
  }, [allParsedList]);

  const parsedList = useMemo(
    () => allParsedList.filter((p) => p.terms.length > 0 && !p.parseError),
    [allParsedList]
  );

  const activeConcParsed = useMemo(() => {
    if (selectedConcQuery && selectedConcQuery.terms.length > 0) {
      return selectedConcQuery;
    }
    return (
      submittedDispParsedList[0] ??
      parseMultiSearchQuery('', windowSize, symmetric)[0]
    );
  }, [selectedConcQuery, submittedDispParsedList, symmetric, windowSize]);

  const activeCollParsed = useMemo(() => {
    if (
      selectedCollQuery &&
      submittedDispParsedList.some((p) => p.raw === selectedCollQuery.raw)
    ) {
      return selectedCollQuery;
    }
    return (
      submittedDispParsedList[0] ??
      parseMultiSearchQuery('', windowSize, symmetric)[0]
    );
  }, [selectedCollQuery, submittedDispParsedList, symmetric, windowSize]);

  useEffect(() => {
    checkHealth(baseUrl)
      .then(({ data, clientMs }) => {
        setHealth(data);
        setHealthMs(clientMs);
        if (data.doctypes) {
          setCollectionDocs(
            data.doctypes.filter((d): d is { doctype: string; docs?: number } => typeof d !== 'string')
          );
        }
        return ensureDoctypes(baseUrl, data).then((known) => {
          setKnownDoctypes(known);
          setDoctype(getAppDoctype());
        });
      })
      .catch(() => setHealth(null));
  }, [baseUrl]);

  useEffect(() => {
    setCorpusTextStats(null);
    const token = corpus.enabled ? corpus.corpusToken : null;
    if (!token || corpus.size <= 0 || corpus.size > TEXT_STATS_MAX_BOOKS) return;
    const ctrl = new AbortController();
    fetchCorpusTextStats(baseUrl, token, ctrl.signal)
      .then(setCorpusTextStats)
      .catch(() => {
        // Optional extra: the corpus works without it.
      });
    return () => ctrl.abort();
  }, [baseUrl, corpus.enabled, corpus.corpusToken, corpus.size]);

  // Load from others: every 15 s while the page is visible, and when it comes back into view.
  useEffect(() => {
    let ctrl: AbortController | null = null;
    const poll = () => {
      if (document.visibilityState !== 'visible') return;
      ctrl?.abort();
      ctrl = new AbortController();
      fetchServerLoad(baseUrl, ctrl.signal)
        .then(setServerLoad)
        .catch(() => {
          // optional: the status pill works without it
        });
    };
    poll();
    const intervalId = window.setInterval(poll, 15_000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      ctrl?.abort();
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [baseUrl]);

  // Sjekk i bakgrunnen (ved vindusfokus og hvert 5. minutt) om en nyere build er rullet ut på GitHub Pages
  useEffect(() => {
    if (CURRENT_BUILD_ID === 'dev') return;
    let cancelled = false;

    const checkRemoteVersion = async () => {
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = (await res.json()) as { buildId?: string };
        if (
          !cancelled &&
          json.buildId &&
          json.buildId !== CURRENT_BUILD_ID
        ) {
          setUpdateAvailable(true);
        }
      } catch {
        // ignore network errors during background version check
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkRemoteVersion();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    const intervalId = window.setInterval(() => {
      void checkRemoteVersion();
    }, 300_000);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, []);

  // 1. Sequential counting queue
  const executeCountQueue = useCallback(
    async (list = parsedList, customCorpus = corpus) => {
      if (list.length === 0) return;
      const signal = startNewRequest();
      setCountLoading(true);
      setCountError(null);
      setCountItems([]);
      setPendingCountQueries(list.map((p) => p.raw));

      try {
        for (let i = 0; i < list.length; i++) {
          if (signal.aborted) return;
          const itemParsed = list[i];
          const { corpus: effCorpus, extraMs } = await resolveEffectiveCorpus(
            baseUrl,
            itemParsed,
            customCorpus,
            signal
          );
          if (signal.aborted) return;
          const payload = buildNearQueryPayload(itemParsed, effCorpus);
          const { data, clientMs } = await fetchNearCount(baseUrl, payload, signal);
          if (signal.aborted) return;

          setCountItems((prev) => [
            ...prev,
            {
              parsed: itemParsed,
              result: data,
              clientMs: clientMs + extraMs,
              payload,
            },
          ]);
          setPendingCountQueries(list.slice(i + 1).map((p) => p.raw));
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setCountError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!signal.aborted) {
          setPendingCountQueries([]);
          setCountLoading(false);
        }
      }
    },
    [baseUrl, corpus, parsedList]
  );

  // 2. Sequential trend queue
  const executeTrendQueue = useCallback(
    async (
      list = parsedList,
      sYear = startYear,
      eYear = endYear,
      customCorpus = corpus
    ) => {
      if (list.length === 0) return;
      const signal = startNewRequest();
      setTrendLoading(true);
      setTrendError(null);
      setTrendSeries([]);
      setPendingTrendQueries(list.map((p) => p.raw));

      try {
        for (let i = 0; i < list.length; i++) {
          if (signal.aborted) return;
          const itemParsed = list[i];
          const { corpus: effCorpus, extraMs } = await resolveEffectiveCorpus(
            baseUrl,
            itemParsed,
            customCorpus,
            signal
          );
          if (signal.aborted) return;
          const payload = buildNearQueryPayload(itemParsed, effCorpus, {
            startYear: sYear,
            endYear: eYear,
          });
          const { data, clientMs } = await fetchYearTrend(baseUrl, payload, signal);
          if (signal.aborted) return;

          const color = SERIES_COLORS[i % SERIES_COLORS.length];
          setTrendSeries((prev) => [
            ...prev,
            {
              query: itemParsed.raw,
              color,
              rows: data.rows,
              countMode: data.countMode,
              clientMs: clientMs + extraMs,
              serverMs: data.responseMs,
            },
          ]);
          setPendingTrendQueries(list.slice(i + 1).map((p) => p.raw));
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setTrendError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!signal.aborted) {
          setPendingTrendQueries([]);
          setTrendLoading(false);
        }
      }
    },
    [baseUrl, corpus, endYear, parsedList, startYear]
  );

  // 2b. The same search in several corpora, a few requests at a time
  const compareSignature = (list: ParsedQuery[], corpora: CompareCorpus[]) =>
    `${list.map((p) => `${p.raw}/${p.window}/${p.symmetric}`).join('¦')}#${corpora.map((c) => c.id).join(',')}`;

  const executeCompare = useCallback(
    async (kind: 'count' | 'trend', list: ParsedQuery[], corpora: CompareCorpus[]) => {
      if (list.length === 0 || corpora.length < 2) return;
      const signal = startNewRequest();
      setCompareLoading(true);
      setCompareError(null);
      // A year cut: each corpus becomes its AND with the years, built by the server (cached for the session).
      if (corpora.some((c) => c.yearCut)) {
        try {
          corpora = await Promise.all(
            corpora.map(async (c) => {
              if (!c.yearCut) return c;
              const { data } = await buildCorpusRequest(baseUrl, { query: cutCorpusNode(c) });
              return {
                ...c,
                corpus: { ...c.corpus, enabled: true, corpusToken: data.corpusToken, filterIds: [], size: data.size },
              };
            })
          );
        } catch (err) {
          if (!signal.aborted) {
            setCompareError(err instanceof Error ? err.message : String(err));
            setCompareLoading(false);
          }
          return;
        }
        if (signal.aborted) return;
      }
      setCompareLists((prev) => ({ ...prev, [kind]: list }));
      if (kind === 'count') setCompareCounts({});
      else setCompareTrends({});

      const tasks: (() => Promise<void>)[] = [];
      if (kind === 'count') {
        for (const c of corpora) {
          tasks.push(async () => {
            // Totals only feed coverage and per million: for a very large corpus (a whole collection cut to
            // years) they can time out, and then those columns show – while the hits still stand.
            try {
              const tot = await fetchCorpusTotals(
                baseUrl,
                c.corpus.enabled ? c.corpus.corpusToken : null,
                c.doctype,
                signal
              );
              if (!signal.aborted) setCompareTotals((prev) => ({ ...prev, [c.id]: tot }));
            } catch (err) {
              if ((err as Error)?.name === 'AbortError') throw err;
            }
          });
        }
      }
      const countOne = async (p: ParsedQuery, i: number, c: CompareCorpus) => {
        const { corpus: eff, extraMs } = await resolveEffectiveCorpus(baseUrl, p, c.corpus, signal, c.doctype);
        if (signal.aborted) return;
        const payload = { ...buildNearQueryPayload(p, eff), doctype: c.doctype };
        const { data, clientMs } = await fetchNearCount(baseUrl, payload, signal);
        if (!signal.aborted) {
          setCompareCounts((prev) => ({ ...prev, [compareKey(i, c.id)]: { result: data, clientMs: clientMs + extraMs } }));
        }
      };
      const trendOne = async (p: ParsedQuery, i: number, c: CompareCorpus) => {
        const { corpus: eff, extraMs } = await resolveEffectiveCorpus(baseUrl, p, c.corpus, signal, c.doctype);
        if (signal.aborted) return;
        const payload = { ...buildNearQueryPayload(p, eff, { startYear, endYear }), doctype: c.doctype };
        const { data, clientMs } = await fetchYearTrend(baseUrl, payload, signal);
        if (!signal.aborted) {
          setCompareTrends((prev) => ({
            ...prev,
            [compareKey(i, c.id)]: {
              rows: data.rows,
              countMode: data.countMode,
              clientMs: clientMs + extraMs,
              serverMs: data.responseMs,
            },
          }));
        }
      };
      // Saved corpora of the same collection share one trend call (corpusTokens); whole collections and
      // expressions with corpus-level AND clauses go one by one.
      const trendGroup = async (p: ParsedQuery, i: number, group: CompareCorpus[]) => {
        try {
          const payload = {
            ...buildNearQueryPayload(p, NO_CORPUS, { startYear, endYear }),
            doctype: group[0].doctype,
          };
          const { data, clientMs } = await fetchYearTrendMulti(
            baseUrl,
            payload,
            group.map((c) => c.corpus.corpusToken as string),
            signal
          );
          if (signal.aborted) return;
          setCompareTrends((prev) => {
            const next = { ...prev };
            for (const r of data.corpora) {
              const c = group[r.corpus];
              if (c) {
                next[compareKey(i, c.id)] = {
                  rows: r.rows,
                  countMode: data.countMode,
                  clientMs,
                  serverMs: data.responseMs,
                };
              }
            }
            return next;
          });
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') throw err;
          // A server without corpusTokens: one call per corpus instead.
          for (const c of group) await trendOne(p, i, c);
        }
      };

      list.forEach((p, i) => {
        if (kind === 'count') {
          corpora.forEach((c) => tasks.push(() => countOne(p, i, c)));
          return;
        }
        const plain = !p.corpusFilterClauses || p.corpusFilterClauses.length === 0;
        const groups = new Map<string, CompareCorpus[]>();
        for (const c of corpora) {
          if (plain && c.corpus.enabled && c.corpus.corpusToken) {
            const k = c.doctype.join(',');
            groups.set(k, [...(groups.get(k) ?? []), c]);
          } else {
            tasks.push(() => trendOne(p, i, c));
          }
        }
        for (const group of groups.values()) {
          for (let k = 0; k < group.length; k += MAX_CORPUS_TOKENS) {
            const chunk = group.slice(k, k + MAX_CORPUS_TOKENS);
            tasks.push(chunk.length === 1 ? () => trendOne(p, i, chunk[0]) : () => trendGroup(p, i, chunk));
          }
        }
      });

      try {
        await runPool(tasks, COMPARE_CONCURRENCY, signal);
        if (!signal.aborted) setCompareRan((prev) => ({ ...prev, [kind]: compareSignature(list, corpora) }));
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setCompareError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!signal.aborted) setCompareLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseUrl, startYear, endYear]
  );

  // 3. Concordance query
  const executeConcordanceSearch = useCallback(
    async (
      customParsed = activeConcParsed,
      opts = concOptions,
      customCorpus = corpus
    ) => {
      if (!customParsed || customParsed.terms.length === 0) return;
      const signal = startNewRequest();
      setConcLoading(true);
      setConcError(null);
      try {
        const { corpus: effCorpus, extraMs } = await resolveEffectiveCorpus(
          baseUrl,
          customParsed,
          customCorpus,
          signal
        );
        const { data, clientMs } = await fetchConcordancePublic(
          baseUrl,
          customParsed,
          effCorpus,
          opts,
          signal
        );
        setConcData(data);
        setConcMs(clientMs + extraMs);

        // Hent bibliografiske metadata for alle unike dhlabid i konkordansen (i bolker på opptil 1000)
        const uniqueIds = Array.from(new Set(data.rows.map((r) => r.dhlabid)));
        for (let offset = 0; offset < uniqueIds.length; offset += 1000) {
          const batchIds = uniqueIds.slice(offset, offset + 1000);
          fetchMetadata(
            baseUrl,
            {
              dhlabids: batchIds,
              fields: ['urn', 'title', 'authors', 'year'],
            },
            signal
          )
            .then(({ data: metaRes }) => {
              if (!signal.aborted && metaRes.rows) {
                mergeMetadataRows(metaRes.rows);
              }
            })
            .catch(() => {});
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setConcError(err instanceof Error ? err.message : String(err));
      } finally {
        setConcLoading(false);
      }
    },
    [activeConcParsed, baseUrl, concOptions, corpus]
  );

  const runForActiveTab = (
    targetList = parsedList,
    tab = activeTab,
    targetCorpus = corpus
  ) => {
    setSubmittedDispParsedList(targetList);
    if (compareActive && (tab === 'overview' || tab === 'trends')) {
      void executeCompare(tab === 'overview' ? 'count' : 'trend', targetList, compareCorpora);
      return;
    }
    if (tab === 'overview') {
      void executeCountQueue(targetList, targetCorpus);
    } else if (tab === 'trends') {
      void executeTrendQueue(targetList, startYear, endYear, targetCorpus);
    } else if (tab === 'dispersion' && targetList[0] && !dispersionUsesCorpusBooks(targetCorpus)) {
      void executeConcordanceSearch(targetList[0], concOptions, targetCorpus);
    } else if (tab === 'concordance') {
      const targetConc = targetList[0];
      if (targetConc) {
        setSelectedConcQuery(targetConc);
        void executeConcordanceSearch(targetConc, concOptions, targetCorpus);
      }
    }
  };

  useEffect(() => {
    void executeCountQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHistoryOpen(false);
    rememberQuery(queryText);
    setSelectedConcQuery(null);
    setSelectedCollQuery(null);
    if (activeTab !== 'trends') setTrendSeries([]);
    if (activeTab !== 'concordance') setConcData(null);
    if (activeTab !== 'overview') setCountItems([]);
    runForActiveTab(parsedList, activeTab, corpus);
    hideChromeAfterSearch();
  };

  const handleSelectQuery = (q: string) => {
    setQueryText(q);
    setHistoryOpen(false);
    rememberQuery(q);
    setSelectedConcQuery(null);
    setSelectedCollQuery(null);
    const nextList = parseMultiSearchQuery(q, windowSize, symmetric).filter(
      (p) => p.terms.length > 0
    );
    if (activeTab !== 'trends') setTrendSeries([]);
    if (activeTab !== 'concordance') setConcData(null);
    if (activeTab !== 'overview') setCountItems([]);
    runForActiveTab(nextList, activeTab, corpus);
    hideChromeAfterSearch();
  };

  // Only corpora built from the chosen collection are offered; with books and newspapers together, all are.
  const visibleCorpora = savedCorpora.filter((sc) => fitsDoctype(corpusDoctypeOf(sc), doctype));

  /** Puts a corpus first in «Mine korpus» (at most 25), replacing one with the same token or name. */
  const saveCorpusEntry = (c: Omit<SavedCorpusEntry, 'id' | 'savedAt'>) => {
    setSavedCorpora((prev) => {
      const entry: SavedCorpusEntry = {
        ...c,
        id: `${Date.now()}`,
        savedAt: new Date().toLocaleDateString('nb-NO'),
      };
      const filtered = prev.filter((x) => x.corpusToken !== entry.corpusToken && x.label !== entry.label);
      const next = [entry, ...filtered].slice(0, 25);
      try {
        localStorage.setItem(SAVED_CORPORA_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // The ticked corpora (with the year cut, if any) merged into one new corpus by the server.
  const mergeCompared = async (op: MergeOp) => {
    const parts = compareCorpora;
    if (parts.length < 2) return;
    const dt = mergeDoctype(op, parts);
    if (dt.length === 0) {
      setMergeStatus({ busy: false, text: t.compareMergeNoCommon });
      return;
    }
    const label = parts.map((c) => c.label).join(` ${t.compareMergeJoin[op]} `);
    setMergeStatus({ busy: true, text: t.compareMergeBusy });
    try {
      const { data } = await buildCorpusRequest(baseUrl, { query: mergeQuery(op, parts) });
      if (data.size === 0) {
        setMergeStatus({ busy: false, text: t.compareMergeEmpty });
        return;
      }
      saveCorpusEntry({ label, corpusToken: data.corpusToken, size: data.size, sourceDescription: label, doctype: dt });
      setMergeStatus({ busy: false, text: t.compareMerged(label, data.size) });
    } catch (err) {
      setMergeStatus({ busy: false, text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleCorpusUpdate = (nextCorpus: ActiveCorpus) => {
    // A corpus built for one type switches the search to that type, so nothing in it is cut away unseen.
    if (
      nextCorpus.enabled &&
      nextCorpus.doctype &&
      knownDoctypes.length > 1 &&
      !fitsDoctype(nextCorpus.doctype, doctype) &&
      nextCorpus.doctype.every((d) => knownDoctypes.includes(d))
    ) {
      chooseDoctype(nextCorpus.doctype);
    }
    setCorpus(nextCorpus);
    setCorpusMenuOpen(false);
    setCorpusUploadError(null);
    if (nextCorpus.enabled && nextCorpus.corpusToken && nextCorpus.size > 0) {
      saveCorpusEntry({
        label: nextCorpus.label,
        corpusToken: nextCorpus.corpusToken,
        size: nextCorpus.size,
        sourceDescription: nextCorpus.sourceDescription,
        doctype: nextCorpus.doctype,
      });
    }
    setTrendSeries([]);
    setConcData(null);
    setCountItems([]);
    runForActiveTab(parsedList, activeTab, nextCorpus);
  };

  const handleCorpusFile = async (file: File) => {
    setCorpusUploading(true);
    setCorpusUploadError(null);
    try {
      handleCorpusUpdate(await corpusFromFile(baseUrl, file, t));
    } catch (err) {
      setCorpusUploadError(err instanceof Error ? err.message : String(err));
    } finally {
      setCorpusUploading(false);
      if (corpusFileRef.current) corpusFileRef.current.value = '';
    }
  };

  const runSingle = () => {
    setCompareRan({ count: '', trend: '' });
    if (activeTab === 'overview') void executeCountQueue(parsedList, corpus);
    else if (activeTab === 'trends') void executeTrendQueue(parsedList, startYear, endYear, corpus);
  };

  const openComparePicker = () => {
    setCorpusMenuOpen(false);
    compareIdsAtOpen.current = compareIds;
    cutAtOpen.current = cutKey;
    setMergeStatus(null);
    setComparePickerOpen(true);
  };

  // Closing the list runs what the ticks say: a comparison with two or more, the single corpus otherwise.
  const closeComparePicker = (force = false) => {
    setComparePickerOpen(false);
    const before = compareIdsAtOpen.current;
    if (!force && before.join(',') === compareIds.join(',') && cutAtOpen.current === cutKey) return;
    if (compareCorpora.length >= 2) {
      const tab = activeTab === 'trends' ? 'trends' : 'overview';
      if (tab !== activeTab) setActiveTab(tab);
      void executeCompare(tab === 'overview' ? 'count' : 'trend', parsedList, compareCorpora);
    } else if (before.length >= 2) {
      runSingle();
    }
  };

  const stopComparison = () => {
    setComparePickerOpen(false);
    setCompareIds([]);
    runSingle();
  };

  // Switching collection drops a corpus that was built from another one, and searches the whole new collection.
  const switchCollection = (next: string[]) => {
    chooseDoctype(next);
    if (corpus.enabled && !fitsDoctype(corpusDoctypeOf(corpus), next)) {
      // Clears the results and runs the open tab again.
      handleCorpusUpdate({
        enabled: false,
        label: t.resetCorpus,
        corpusToken: null,
        filterIds: [],
        size: 0,
        sourceDescription: '',
      });
      return;
    }
    // The results came from the other collection: clear them, and run the open tab again in this one
    // (chooseDoctype has already set the type the calls send).
    setTrendSeries([]);
    setConcData(null);
    setCountItems([]);
    runForActiveTab(parsedList, activeTab, corpus);
  };

  const handleDeleteSavedCorpus = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedCorpora((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(SAVED_CORPORA_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleTabSelect = (nextTab: TabId) => {
    setActiveTab(nextTab);
    if (nextTab === 'dispersion' || nextTab === 'collocations') {
      setSubmittedDispParsedList(parsedList);
      if (nextTab === 'dispersion' && !concData && parsedList[0] && !dispersionUsesCorpusBooks(corpus)) {
        // The arc tab picks books from the concordance hits, so fetch them if there are none yet.
        void executeConcordanceSearch(parsedList[0], concOptions, corpus);
      }
    } else if (compareActive && (nextTab === 'trends' || nextTab === 'overview')) {
      const kind = nextTab === 'overview' ? 'count' : 'trend';
      if (compareRan[kind] !== compareSignature(parsedList, compareCorpora)) {
        void executeCompare(kind, parsedList, compareCorpora);
      }
    } else if (nextTab === 'trends' && trendSeries.length === 0) {
      void executeTrendQueue(parsedList, startYear, endYear, corpus);
    } else if (
      nextTab === 'concordance' &&
      !concData &&
      parsedList[0]
    ) {
      setSubmittedDispParsedList(parsedList);
      void executeConcordanceSearch(parsedList[0], concOptions, corpus);
    } else if (nextTab === 'overview' && countItems.length === 0) {
      void executeCountQueue(parsedList, corpus);
    }
  };

  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    overview: null,
    concordance: null,
    collocations: null,
    trends: null,
    dispersion: null,
    inspect: null,
  });

  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'overview', label: t.tabCounts, icon: '∑' },
    { id: 'trends', label: t.tabTrends, icon: '📈' },
    { id: 'concordance', label: t.tabConcordance, icon: '≡' },
    { id: 'collocations', label: t.tabCollocations, icon: '◎' },
    { id: 'dispersion', label: t.tabDispersion, icon: '〰' },
    { id: 'inspect', label: t.tabDocuments, icon: '▤' },
  ];

  // The view tile goes into each panel's own top row (ViewTileSlot); while no panel offers one,
  // it stands on a row of its own above the panel.
  const [viewTileSlots, setViewTileSlots] = useState(0);
  const registerViewTileSlot = useCallback(() => {
    setViewTileSlots((n) => n + 1);
    return () => setViewTileSlots((n) => n - 1);
  }, []);
  // Options of the panel in view: one button next to the view tile, remembered across views.
  const [panelOptionsOpen, setPanelOptionsOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PANEL_OPTIONS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const togglePanelOptions = () =>
    setPanelOptionsOpen((v) => {
      try {
        localStorage.setItem(PANEL_OPTIONS_KEY, v ? '0' : '1');
      } catch {
        // ignore storage errors
      }
      return !v;
    });
  const [panelOptionPills, setPanelOptionPills] = useState(0);
  const registerPanelOptionPill = useCallback(() => {
    setPanelOptionPills((n) => n + 1);
    return () => setPanelOptionPills((n) => n - 1);
  }, []);
  const [panelOptionsHost, setPanelOptionsHost] = useState<HTMLDivElement | null>(null);
  const closePanelOptions = useCallback(() => {
    setPanelOptionsOpen(false);
    try {
      localStorage.setItem(PANEL_OPTIONS_KEY, '0');
    } catch {
      // ignore storage errors
    }
    document.querySelector<HTMLElement>('.panel-options-btn')?.focus();
  }, []);
  const panelOptionsContext = useMemo(
    () => ({
      open: panelOptionsOpen,
      register: registerPanelOptionPill,
      host: panelOptionsHost,
      close: closePanelOptions,
      title: t.panelOptions,
      closeLabel: t.closeBtn,
    }),
    [panelOptionsOpen, registerPanelOptionPill, panelOptionsHost, closePanelOptions, t]
  );
  const panelOptionsButton =
    panelOptionPills > 0 ? (
      <button
        type="button"
        className="panel-options-btn"
        aria-pressed={panelOptionsOpen}
        aria-label={t.panelOptions}
        title={t.panelOptions}
        onClick={togglePanelOptions}
      >
        {/* Sliders: adjust this view (the top bar's settings are for the whole app). */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="17" x2="20" y2="17" />
          <circle cx="9" cy="7" r="2.4" fill="var(--surface)" />
          <circle cx="15" cy="17" r="2.4" fill="var(--surface)" />
        </svg>
      </button>
    ) : null;
  const viewTile = pillMode ? (
    <ViewSwitcher
      views={tabs}
      active={activeTab}
      onSelect={handleTabSelect}
      label={t.viewSwitch}
      extra={panelOptionsButton}
    />
  ) : null;
  const viewTileContext = { tile: viewTile, register: registerViewTileSlot };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = tabs.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIdx];
      tabRefs.current[targetTab.id]?.focus();
      handleTabSelect(targetTab.id);
    }
  };

  const isBusy = countLoading || trendLoading || concLoading;

  const anyMultiWord =
    !activeDialect &&
    parsedList.some((p) => p.matchMode !== 'sequence' && p.terms.length >= 2);


  // The corpus line and the window options: at the top as before, or in the search panel in tile mode.
  const corpusSummary =
    corpus.enabled && corpus.size > 0
      ? `${corpus.label} · ${corpus.size.toLocaleString('nb-NO')}`
      : doctype.map((d) => t.doctypeName(d)).join(' + ');
  const corpusCard = (
      <section className="context-bar-card" aria-label={t.corpusBadge}>
        <div className="context-bar-row">
          <div className="context-step-info">
            <span className="step-badge">{t.corpusBadge}</span>
            {compareActive && (
              <div className="compare-banner" role="status">
                <strong>{t.compareActiveLabel(compareCorpora.length)}:</strong>{' '}
                {compareCorpora.map((c, j) => (
                  <span key={c.id} className="compare-key-item">
                    <span className="compare-swatch" style={{ background: c.color }} aria-hidden="true" />
                    {c.label}
                    {j < compareCorpora.length - 1 ? ' ' : ''}
                  </span>
                ))}
                <span className="muted"> · {t.compareOnlyTabs}</span>
              </div>
            )}
            {corpus.enabled && corpus.size > 0 ? (
              <div className="corpus-active-summary">
                <strong>{corpus.label}</strong>
                <span className="badge-accent">
                  {corpus.size.toLocaleString('nb-NO')} {t.booksUnit}
                </span>
                {corpusTextStats && (
                  <span className="muted">{t.corpusWords(corpusTextStats.tokens)}</span>
                )}
                {corpusTextStats && corpusTextStats.missingBooks > 0 && (
                  <span className="muted" title={t.corpusMissingTextTitle}>
                    · {t.corpusMissingText(corpusTextStats.missingBooks)}
                  </span>
                )}
                <span className="muted">{corpus.sourceDescription}</span>
                {corpus.doctype && !corpus.doctype.every((d) => doctype.includes(d)) && (
                  <span className="corpus-doctype-warning" role="status">
                    {t.corpusDoctypeMismatch(
                      corpus.doctype.map((d) => t.doctypeName(d).toLowerCase()).join(' + '),
                      doctype.map((d) => t.doctypeName(d).toLowerCase()).join(' + ')
                    )}
                  </span>
                )}
              </div>
            ) : (
              <div className="corpus-active-summary">
                <strong>{t.wholeCollection}</strong>
                <span className="muted">({collectionDocs(doctype).toLocaleString('nb-NO')} {t.booksUnit} · {t.billionWords})</span>
              </div>
            )}
          </div>

          <div className="context-actions" style={{ position: 'relative' }}>
            {knownDoctypes.length > 1 && (
              <div className="doctype-switch" role="radiogroup" aria-label={TRANSLATIONS[uiLang].doctypeChoiceLabel}>
                {[...knownDoctypes.map((d) => [d]), knownDoctypes].map((types) => {
                  const value = types.join(',');
                  const on = doctype.join(',') === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={on ? 'doctype-switch-btn is-on' : 'doctype-switch-btn'}
                      onClick={() => !on && switchCollection(types)}
                    >
                      {types.length > 1
                        ? TRANSLATIONS[uiLang].doctypeAllShort
                        : TRANSLATIONS[uiLang].doctypeName(types[0])}
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              className={compareActive ? 'history-dropdown-btn compare-btn-on' : 'history-dropdown-btn'}
              aria-expanded={comparePickerOpen}
              onClick={() => (comparePickerOpen ? closeComparePicker() : openComparePicker())}
            >
              ⇆ {t.compareBtn}
              {compareActive ? ` (${compareCorpora.length})` : ''} ▾
            </button>

            {comparePickerOpen && (
              <div
                className="history-menu compare-picker"
                style={{ insetInlineStart: 'auto', insetInlineEnd: 0, inlineSize: 'min(440px, 92vw)' }}
                role="group"
                aria-label={t.compareTitle}
              >
                <div className="history-menu-header">
                  <span>{t.compareTitle}</span>
                  <button type="button" className="btn-tiny" onClick={() => closeComparePicker()}>
                    {t.closeBtn}
                  </button>
                </div>
                <p className="muted compare-picker-hint">{t.compareHint(MAX_COMPARE)}</p>
                <ul className="compare-choice-list">
                  {compareChoices.map((c) => {
                    const checked = compareIds.includes(c.id);
                    const full = !checked && compareIds.length >= MAX_COMPARE;
                    const color = checked
                      ? SERIES_COLORS[compareIds.indexOf(c.id) % SERIES_COLORS.length]
                      : 'transparent';
                    return (
                      <li key={c.id}>
                        <label className={full ? 'compare-choice is-disabled' : 'compare-choice'}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={full}
                            onChange={() => toggleCompareId(c.id)}
                          />
                          <span className="compare-swatch" style={{ background: color }} aria-hidden="true" />
                          <strong>{c.label}</strong>
                          <span className="muted">
                            {c.corpus.size.toLocaleString('nb-NO')} · {c.doctype.map((d) => TRANSLATIONS[uiLang].doctypeName(d).toLowerCase()).join(' + ')}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <div className="compare-tools">
                  <span className="compare-tools-label">{t.compareCutLabel}</span>
                  <div className="compare-cut-row">
                    <input
                      type="number"
                      className="compare-year"
                      inputMode="numeric"
                      placeholder={t.compareCutFrom}
                      aria-label={t.compareCutFrom}
                      value={cutFromText}
                      onChange={(e) => setCutFromText(e.target.value)}
                    />
                    <span aria-hidden="true">–</span>
                    <input
                      type="number"
                      className="compare-year"
                      inputMode="numeric"
                      placeholder={t.compareCutTo}
                      aria-label={t.compareCutTo}
                      value={cutToText}
                      onChange={(e) => setCutToText(e.target.value)}
                    />
                    {(cutFromText || cutToText) && (
                      <button
                        type="button"
                        className="btn-tiny"
                        onClick={() => {
                          setCutFromText('');
                          setCutToText('');
                        }}
                      >
                        {t.compareCutClear}
                      </button>
                    )}
                  </div>
                  <p className="muted compare-picker-hint">{t.compareCutHint}</p>
                </div>
                {compareIds.length >= 2 && (
                  <div className="compare-tools">
                    <span className="compare-tools-label">{t.compareMergeLabel}</span>
                    <div className="compare-merge-row">
                      {(['and', 'or', 'minus'] as MergeOp[]).map((op) => (
                        <button
                          key={op}
                          type="button"
                          className="btn-secondary"
                          title={t.compareMergeHint[op]}
                          disabled={mergeStatus?.busy}
                          onClick={() => void mergeCompared(op)}
                        >
                          {t.compareMergeOp[op]}
                        </button>
                      ))}
                    </div>
                    {mergeStatus && (
                      <p role="status" aria-live="polite" className="muted compare-picker-hint">
                        {mergeStatus.busy && <span className="spinner-mini" aria-hidden="true" />} {mergeStatus.text}
                      </p>
                    )}
                  </div>
                )}
                <div className="compare-picker-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={compareCorpora.length < 2}
                    onClick={() => closeComparePicker(true)}
                  >
                    {t.compareApply(compareCorpora.length)}
                  </button>
                  {compareIds.length > 0 && (
                    <button type="button" className="btn-secondary" onClick={stopComparison}>
                      {t.compareStop}
                    </button>
                  )}
                </div>
              </div>
            )}

            {visibleCorpora.length > 0 && (
              <button
                type="button"
                className="history-dropdown-btn"
                aria-expanded={corpusMenuOpen}
                onClick={() => {
                  if (comparePickerOpen) closeComparePicker();
                  setCorpusMenuOpen((v) => !v);
                }}
              >
                {t.myCorpora} ({visibleCorpora.length}) ▾
              </button>
            )}

            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setCorpusMenuOpen(false);
                setCorpusDialogOpen(true);
              }}
            >
              {corpus.size > 0 ? t.editCorpus : t.defineCorpus}
            </button>

            {corpus.size > 0 && (
              <button
                type="button"
                className="btn-tiny"
                onClick={() =>
                  handleCorpusUpdate({
                    enabled: false,
                    label: t.resetCorpus,
                    corpusToken: null,
                    filterIds: [],
                    size: 0,
                    sourceDescription: '',
                  })
                }
              >
                {t.resetCorpus}
              </button>
            )}

            {corpusMenuOpen && (
              <div
                className="history-menu"
                style={{
                  insetInlineStart: 'auto',
                  insetInlineEnd: 0,
                  inlineSize: 'min(420px, 90vw)',
                }}
                role="listbox"
                aria-label={t.myCorpora}
              >
                <div className="history-menu-header">
                  <span>{t.myCorpora}</span>
                  <button
                    type="button"
                    className="btn-tiny"
                    onClick={() => setCorpusMenuOpen(false)}
                  >
                    {t.closeBtn}
                  </button>
                </div>
                <button
                  type="button"
                  className="history-item-btn"
                  onClick={() =>
                    handleCorpusUpdate({
                      enabled: false,
                      label: t.resetCorpus,
                      corpusToken: null,
                      filterIds: [],
                      size: 0,
                      sourceDescription: '',
                    })
                  }
                >
                  <strong>{t.wholeCollection}</strong>{' '}
                  <span className="muted">({collectionDocs(doctype).toLocaleString('nb-NO')} {t.booksUnit})</span>
                </button>
                {visibleCorpora.map((sc) => (
                  <div
                    key={sc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.4rem',
                    }}
                  >
                    <button
                      type="button"
                      className="history-item-btn"
                      style={{ flex: 1 }}
                      onClick={() =>
                        handleCorpusUpdate({
                          enabled: true,
                          label: sc.label,
                          corpusToken: sc.corpusToken,
                          filterIds: [],
                          size: sc.size,
                          sourceDescription: sc.sourceDescription,
                          doctype: sc.doctype,
                        })
                      }
                    >
                      <strong>{sc.label}</strong>{' '}
                      <span className="muted">
                        ({sc.size.toLocaleString('nb-NO')} {t.booksUnit})
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-tiny"
                      title={t.downloadTokenBtn}
                      aria-label={`${t.downloadTokenBtn}: ${sc.label}`}
                      onClick={() => downloadCorpusToken(sc)}
                    >
                      ⬇
                    </button>
                    <button
                      type="button"
                      className="btn-tiny"
                      title={t.deleteCorpusBtn}
                      aria-label={`${t.deleteCorpusBtn}: ${sc.label}`}
                      onClick={(e) => handleDeleteSavedCorpus(sc.id, e)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
  );

  const searchOptions = (
              <div className="search-options-row">
                <span className="muted" style={{ fontSize: '0.85rem' }}>
                  {activeDialect && (
                    <span className="badge-mode" style={{ marginInlineEnd: '0.45rem' }}>
                      {activeDialect}
                    </span>
                  )}
                  {anyParseError
                    ? t.fixSyntaxHint
                    : parsedList.length > 1
                    ? `${parsedList.length} ${t.expressionsCount}`
                    : parsedList[0]?.predictedModeLabel}
                </span>

                <fieldset className="window-fieldset">
                  <legend className="visually-hidden">{t.windowLabel}</legend>
                  <div className="slider-wrap">
                    <label htmlFor={windowSliderId}>
                      {t.windowLabel}: <strong>{windowSize}</strong>
                    </label>
                    <input
                      id={windowSliderId}
                      type="range"
                      min={1}
                      max={50}
                      value={windowSize}
                      disabled={!anyMultiWord}
                      onChange={(e) => setWindowSize(Number(e.target.value))}
                    />
                  </div>
                  <div className="checkbox-inline">
                    <input
                      type="checkbox"
                      id={symmetricCheckId}
                      checked={symmetric}
                      disabled={!anyMultiWord}
                      onChange={(e) => setSymmetric(e.target.checked)}
                    />
                    <label htmlFor={symmetricCheckId}>{t.symmetricLabel}</label>
                  </div>
                </fieldset>
              </div>
  );

  return (
    <PillModeContext.Provider value={pillMode}>
    <PanelOptionsContext.Provider value={panelOptionsContext}>
    <div className="nb-page" data-volume={themeVolume} data-pills={pillMode ? 'on' : undefined}
      data-start={pillMode && !hasSearched ? 'on' : undefined}
    >
      <header className="nb-header">
        <div className="nb-header__wrapper">
          <a
            href="https://www.nb.no/"
            target="_blank"
            rel="noreferrer"
            className="nb-brand-link"
            aria-label="Nasjonalbiblioteket"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 17 24"
              height="22"
              width="16"
              aria-hidden="true"
              className="nb-brand-logo"
            >
              <path d="M1.4 7.8c.6 0 1.1-.5 1.1-1.1s-.5-1-1.1-1C.8 5.7.3 6.2.3 6.8c0 .5.5 1 1.1 1zM12.2 23.7c.6 0 1.1-.5 1.1-1.1 0-.6-.5-1.1-1.1-1.1-.6 0-1.1.5-1.1 1.1 0 .7.5 1.1 1.1 1.1zM4.1.3v19.8h12.6V.3H4.1zm2.7 7.5c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1c.6 0 1.1.5 1.1 1.1s-.5 1.1-1.1 1.1zm5.3 10.6c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1zm0-5.3c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1zm0-5.3c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1z" />
            </svg>
            <span className="nb-brand-main">Nasjonalbiblioteket</span>
            <span className="nb-brand-sub">{t.brandSub}</span>
          </a>

          <div className="header-right">
            {updateAvailable && (
              <button
                type="button"
                className="update-ready-pill"
                onClick={() => window.location.reload()}
              >
                {t.updateAvailableBtn}
              </button>
            )}

            <ServerStatus
              t={t}
              ok={health?.status === 'ok'}
              ms={health?.status === 'ok' ? healthMs : null}
              others={serverLoad?.others ?? null}
              queued={serverLoad?.queued ?? null}
              lastMinute={serverLoad?.lastMinute ?? null}
              extra={
                knownDoctypes.length <= 1 && !doctype.includes('digibok') ? (
                  <p className="server-status-note" title={baseUrl}>
                    {t.doctypeBadge(doctype.join(', '))}
                  </p>
                ) : undefined
              }
            />
            <div className="lang-globe-wrap" title={t.langLabel}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="globe-icon"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <select
                aria-label={t.langLabel}
                className="lang-select"
                value={uiLang}
                onChange={(e) => handleLangChange(e.target.value as UiLang)}
              >
                {UI_LANG_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code} title={l.label}>
                    {l.short}
                  </option>
                ))}
                {UI_LANG_PLANNED.map((l) => (
                  <option key={l.short} disabled title={`${l.label} (${t.langComing})`}>
                    {l.short} ({t.langComing})
                  </option>
                ))}
              </select>
            </div>
            <ToolPill
              id="settings"
              label={
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              }
              title={t.pillSettings}
              caret={false}
              className="header-pill header-gear"
              scope="own"
            >
            <select
              aria-label={t.profileLabel}
              title={t.profileLabel}
              className="volume-select"
              value={themeVolume}
              onChange={(e) =>
                handleThemeChange(e.target.value as ThemeVolume)
              }
            >
              <optgroup label={t.profileGroupLight}>
                <option value="peach">{t.profilePeach}</option>
                <option value="mix-band">{t.profileMixBand}</option>
                <option value="neutral">{t.profileNeutral}</option>
                <option value="loud">{t.profileLoud}</option>
                <option value="calm">{t.profileCalm}</option>
              </optgroup>
              <optgroup label={t.profileGroupDark}>
                <option value="dark">{t.profileDark}</option>
                <option value="dark-neutral">{t.profileDarkNeutral}</option>
                <option value="dark-loud">{t.profileDarkLoud}</option>
              </optgroup>
              <optgroup label={t.profileGroupMix}>
                <option value="mix-strip">{t.profileMixStrip}</option>
                <option value="mix-night">{t.profileMixNight}</option>
              </optgroup>
            </select>

            <button
              type="button"
              className="info-header-btn"
              onClick={handleOpenChangelog}
              aria-label={t.whatsNewTitle}
              title={t.whatsNewTitle}
            >
              <span aria-hidden="true">✦</span>
              <span>{t.whatsNewBtn}</span>
              {(hasUnreadChangelog || updateAvailable) && (
                <span className="unread-news-dot" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="info-header-btn"
              onClick={() => setHelpDialogOpen(true)}
              aria-label={t.helpTitle}
              title={t.helpTitle}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="17"
                height="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>{t.helpBtn}</span>
            </button>


            <button
              type="button"
              className={`info-header-btn cache-toggle ${cacheEnabled ? '' : 'cache-off'}`}
              onClick={handleCacheToggle}
              aria-pressed={cacheEnabled}
              title={t.cacheToggleHint}
            >
              {cacheEnabled ? t.cacheToggleOn : t.cacheToggleOff}
            </button>

            <button
              type="button"
              className={`info-header-btn pill-mode-toggle${pillMode ? ' is-on' : ''}`}
              onClick={handlePillModeToggle}
              aria-pressed={pillMode}
              title={t.pillModeHint}
            >
              {t.pillModeBtn}
            </button>
            </ToolPill>

          </div>
        </div>
      </header>

      <div className="app-shell">

      {/* KORPUS-KONTEKST */}
      {!pillMode && corpusCard}

      <CorpusBuilder
        open={corpusDialogOpen}
        baseUrl={baseUrl}
        corpus={corpus}
        t={t}
        onCorpusChange={handleCorpusUpdate}
        onClose={() => setCorpusDialogOpen(false)}
        knownDoctypes={knownDoctypes}
        doctype={doctype}
      />

      <HelpDialog
        open={helpDialogOpen}
        t={t}
        onClose={() => setHelpDialogOpen(false)}
        onTryQuery={handleSelectQuery}
      />

      <ChangelogDialog
        open={changelogOpen}
        lang={uiLang}
        t={t}
        updateAvailable={updateAvailable}
        onReloadForUpdate={() => window.location.reload()}
        onClose={() => setChangelogOpen(false)}
      />

      {/* HOVEDARBEIDSFLATE: SØKEFELT ØVERST -> VENSTRE-RAIL + RESULTATPANEL */}
      <main className="main-workspace">
        <div className="tabs">
          {/* Søkefelt øverst i arbeidsflaten */}
          <search className="inline-search-bar" aria-label="Søk i valgt modus">
            <form onSubmit={handleFormSubmit} className="command-form">
              {pillMode && !hasSearched && (
                <h1 className="composer-hello">{t.startPrompt}</h1>
              )}
              {pillMode && composerSheet && (
                <DialogPanel
                  title={composerSheet === 'corpus' ? t.corpusBadge : t.windowLabel}
                  closeLabel={t.closeBtn}
                  onClose={closeComposerSheet}
                  className="composer-sheet"
                >
                  {composerSheet === 'corpus' ? corpusCard : searchOptions}
                </DialogPanel>
              )}
              <div className="omnibox-wrapper">
                <label htmlFor={searchInputId} className="visually-hidden">
                  Søkeuttrykk
                </label>
                <div className={pillMode ? 'omnibox-container composer-box' : 'omnibox-container'}>
                  <input
                    id={searchInputId}
                    name="q"
                    type="search"
                    className="omnibox-input"
                    value={queryText}
                    placeholder={t.searchPlaceholder}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="search"
                    onChange={(e) => setQueryText(e.target.value)}
                  />

                  {pillMode ? (
                    <div className="composer-tools">
                      <button
                        type="button"
                        className="composer-icon composer-upload"
                        aria-label={corpusUploading ? t.uploadingCorpus : t.uploadCorpusBtn}
                        title={corpusUploading ? t.uploadingCorpus : t.uploadCorpusBtn}
                        aria-busy={corpusUploading}
                        disabled={corpusUploading}
                        onClick={() => corpusFileRef.current?.click()}
                      >
                        {corpusUploading ? (
                          <span className="spinner-mini" aria-hidden="true" />
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            width="22"
                            height="22"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                        )}
                      </button>
                      <input
                        ref={corpusFileRef}
                        type="file"
                        accept={CORPUS_FILE_ACCEPT}
                        className="visually-hidden"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleCorpusFile(f);
                        }}
                      />
                      <button
                        type="button"
                        className="composer-chip composer-chip-corpus"
                        aria-expanded={composerSheet === 'corpus'}
                        onClick={() => toggleComposerSheet('corpus')}
                      >
                        <span className="pill-label">{t.corpusBadge}</span>
                        <span className="pill-value">{corpusSummary}</span>
                      </button>
                      <button
                        type="button"
                        className="composer-chip"
                        aria-expanded={composerSheet === 'window'}
                        onClick={() => toggleComposerSheet('window')}
                      >
                        <span className="pill-label">{t.windowLabel}</span>
                        <span className="pill-value" title={symmetric ? t.symmetricLabel : undefined}>
                          {symmetric ? `±${windowSize}` : windowSize}
                        </span>
                      </button>
                      <span className="composer-spacer" />
                      <button
                        type="button"
                        className="composer-icon history-dropdown-btn"
                        aria-label={t.recentSearches}
                        aria-expanded={historyOpen}
                        title={t.recentSearches}
                        onClick={() => setHistoryOpen((v) => !v)}
                      >
                        <span aria-hidden="true">▾</span>
                      </button>
                      <button
                        type="submit"
                        className="composer-send"
                        disabled={isBusy || parsedList.length === 0 || Boolean(anyParseError)}
                        aria-label={isBusy ? t.searchingBtn : t.searchBtn}
                        title={t.searchBtn}
                      >
                        {isBusy ? (
                          <span className="spinner composer-spinner" aria-hidden="true" />
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            width="26"
                            height="26"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M19 5v6a4 4 0 0 1-4 4H5" />
                            <path d="M9.5 10.5 5 15l4.5 4.5" />
                          </svg>
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="history-dropdown-btn"
                        aria-label={t.recentSearches}
                        aria-expanded={historyOpen}
                        onClick={() => setHistoryOpen((v) => !v)}
                      >
                        {t.recentSearches}
                      </button>

                      <button
                        type="submit"
                        className="btn-submit-search"
                        disabled={isBusy || parsedList.length === 0 || Boolean(anyParseError)}
                      >
                        {isBusy ? t.searchingBtn : t.searchBtn}
                      </button>
                    </>
                  )}
                </div>

                {corpusUploadError && (
                  <div
                    role="alert"
                    className="error-banner"
                    style={{ marginBlockStart: '0.5rem', fontSize: '0.875rem' }}
                  >
                    {corpusUploadError}
                  </div>
                )}

                {anyParseError && (
                  <div
                    role="alert"
                    className="error-banner"
                    style={{ marginBlockStart: '0.5rem', fontSize: '0.875rem' }}
                  >
                    {anyParseError}
                  </div>
                )}

                {/* Dropdown med siste søk fra localStorage */}
                {historyOpen && (
                  <div className="history-menu" role="listbox" aria-label={t.recentSearchesHeader}>
                    <div className="history-menu-header">
                      <span>{t.recentSearchesHeader}</span>
                      <button
                        type="button"
                        className="btn-tiny"
                        onClick={() => setHistoryOpen(false)}
                      >
                        {t.closeBtn}
                      </button>
                    </div>
                    {recentQueries.map((rq) => (
                      <button
                        key={rq}
                        type="button"
                        className="history-item-btn"
                        onClick={() => handleSelectQuery(rq)}
                      >
                        <code>{rq}</code>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!pillMode && searchOptions}
            </form>
          </search>

          {/* Arbeidsflate under søkefeltet: Vertikal venstremeny (rail) + aktivt panel */}
          <ViewTileContext.Provider value={viewTileContext}>
          <div className="workbench-body" ref={trackResultsArea}>
            <div
              role="tablist"
              aria-orientation="vertical"
              aria-label="Velg analysemodus"
              className="tablist vertical-tablist"
              {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
            >
              {tabs.map((tabItem, idx) => {
                const selected = activeTab === tabItem.id;
                return (
                  <button
                    key={tabItem.id}
                    ref={(el) => {
                      tabRefs.current[tabItem.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tabItem.id}`}
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    {...(selected
                      ? ({ focusgroupstart: '' } as Record<string, string>)
                      : {})}
                    onClick={() => handleTabSelect(tabItem.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    <span className="tab-rail-icon" aria-hidden="true">
                      {tabItem.icon}
                    </span>
                    <span className="tab-rail-label">{tabItem.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="workbench-panel-area">
              {pillMode && <div className="panel-options-host" ref={setPanelOptionsHost} />}
              {pillMode && viewTileSlots === 0 && <div className="panel-head">{viewTile}</div>}
              {serverBusy && (
                <div role="status" aria-live="polite" className="server-busy-banner">
                  <span className="spinner" aria-hidden="true" />
                  {serverBusy.reason === 'warming' ? t.serverWarming : t.serverBusy(serverBusy.waitS)}
                </div>
              )}
              {/* Aktiv fane-resultat */}
              {activeTab === 'overview' && (
                <div role="tabpanel" aria-labelledby="tab-overview">
                  {compareActive ? (
                    <CompareView
                      t={t}
                      kind="count"
                      list={compareLists.count}
                      corpora={compareCorpora}
                      counts={compareCounts}
                      totals={compareTotals}
                      trends={compareTrends}
                      loading={compareLoading}
                      error={compareError}
                    />
                  ) : (
                  <OverviewTab
                    baseUrl={baseUrl}
                    items={countItems}
                    pendingQueries={pendingCountQueries}
                    corpus={corpus}
                    loading={countLoading}
                    error={countError}
                    t={t}
                    onFetchConcordanceFor={(targetParsed) => {
                      setSelectedConcQuery(targetParsed);
                      setActiveTab('concordance');
                      void executeConcordanceSearch(targetParsed, concOptions, corpus);
                    }}
                    onSelectQuery={handleSelectQuery}
                    onSwitchTab={handleTabSelect}
                  />
                  )}
                </div>
              )}

              {activeTab === 'concordance' && (
                <div role="tabpanel" aria-labelledby="tab-concordance">
                  <ConcordanceView
                    queryText={activeConcParsed.raw}
                    parsed={activeConcParsed}
                    parsedList={submittedDispParsedList}
                    onSelectParsed={(p) => {
                      setSelectedConcQuery(p);
                      void executeConcordanceSearch(p, concOptions, corpus);
                    }}
                    data={concData}
                    metadataById={metadataById}
                    clientMs={concMs}
                    loading={concLoading}
                    error={concError}
                    limit={concOptions.limit}
                    before={concOptions.before}
                    after={concOptions.after}
                    t={t}
                    onOptionsChange={setConcOptions}
                    onFetch={() =>
                      void executeConcordanceSearch(activeConcParsed, concOptions, corpus)
                    }
                    onOpenDispersionForBook={(dhlabid) => {
                      setSubmittedDispParsedList(parsedList);
                      setDispersionBookIds((prev) =>
                        prev.includes(dhlabid)
                          ? prev
                          : [dhlabid, ...prev].slice(0, 10)
                      );
                      setActiveTab('dispersion');
                    }}
                  />
                </div>
              )}

              {activeTab === 'collocations' && (
                <div role="tabpanel" aria-labelledby="tab-collocations">
                  <CollocationsView
                    t={t}
                    baseUrl={baseUrl}
                    corpus={corpus}
                    parsed={activeCollParsed}
                    parsedList={submittedDispParsedList}
                    onSelectParsed={(p) => setSelectedCollQuery(p)}
                    onInspectInConcordance={(collocateWord) => {
                      const baseTerm =
                        activeCollParsed.anchorWord ??
                        activeCollParsed.terms[0]?.replace(/^\^/, '') ??
                        '';
                      const pairQuery = baseTerm
                        ? `^${baseTerm} ${collocateWord}`
                        : collocateWord;
                      const nextParsed = parseMultiSearchQuery(
                        pairQuery,
                        windowSize,
                        symmetric
                      )[0];
                      if (nextParsed) {
                        setSelectedConcQuery(nextParsed);
                        setActiveTab('concordance');
                        void executeConcordanceSearch(
                          nextParsed,
                          concOptions,
                          corpus
                        );
                      }
                    }}
                  />
                </div>
              )}

              {activeTab === 'trends' && (
                <div role="tabpanel" aria-labelledby="tab-trends">
                  {trendError && (
                    <div className="panel-inner">
                      <div role="alert" className="error-banner">
                        {trendError}
                      </div>
                    </div>
                  )}
                  {compareActive ? (
                    <CompareView
                      t={t}
                      kind="trend"
                      list={compareLists.trend}
                      corpora={compareCorpora}
                      counts={compareCounts}
                      totals={compareTotals}
                      trends={compareTrends}
                      loading={compareLoading}
                      error={compareError}
                    />
                  ) : (
                    <TrendChart
                      seriesList={trendSeries}
                      pendingQueries={pendingTrendQueries}
                      loading={trendLoading}
                      t={t}
                    />
                  )}
                </div>
              )}

              {activeTab === 'dispersion' && (
                <div role="tabpanel" aria-labelledby="tab-dispersion">
                  <DispersionView
                    t={t}
                    baseUrl={baseUrl}
                    corpus={corpus}
                    parsedList={submittedDispParsedList}
                    selectedBookIds={dispersionBookIds}
                    onSelectedBookIdsChange={setDispersionBookIds}
                    knownMetadata={metadataById}
                    onNewMetadata={mergeMetadataRows}
                    candidateBookIdsFromConcordance={
                      concData
                        ? Array.from(new Set(concData.rows.map((r) => r.dhlabid)))
                        : []
                    }
                  />
                </div>
              )}

              {activeTab === 'inspect' && (
                <div role="tabpanel" aria-labelledby="tab-inspect">
                  <InspectCorpusView
                    t={t}
                    baseUrl={baseUrl}
                    corpus={corpus}
                    parsedList={submittedDispParsedList}
                    doctypeKey={doctype.join(',')}
                    doctype={doctype}
                    onCorpusChange={handleCorpusUpdate}
                  />
                </div>
              )}
            </div>
          </div>
          </ViewTileContext.Provider>
        </div>
      </main>
      </div>
    </div>
    </PanelOptionsContext.Provider>
    </PillModeContext.Provider>
  );
};
