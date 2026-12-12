import { NN_STRINGS } from './i18n-nn';

export type UiLang = 'no' | 'nn' | 'en';

export const UI_LANG_OPTIONS: { code: UiLang; label: string; short: string }[] = [
  { code: 'no', label: 'Norsk bokmål', short: 'NOB' },
  { code: 'nn', label: 'Norsk nynorsk', short: 'NNO' },
  { code: 'en', label: 'English', short: 'ENG' },
];

/** Languages planned for the interface: shown in the language menu, not selectable yet. */
export const UI_LANG_PLANNED: { label: string; short: string }[] = [
  { label: 'Davvisámegiella', short: 'SME' },
];

export interface UiStrings {
  brandSub: string;
  profileCalm: string;
  profilePeach: string;
  profileDark: string;
  profileNeutral: string;
  profileLoud: string;
  profileDarkNeutral: string;
  profileDarkLoud: string;
  profileMixBand: string;
  profileMixStrip: string;
  profileMixNight: string;
  profileLabel: string;
  pillSettings: string;
  pillOptions: string;
  serverStatusTitle: string;
  serverResponse: string;
  serverNoAnswer: string;
  serverOthersLabel: string;
  serverQueuedLabel: string;
  serverLastMinuteLabel: string;
  serverStatusNote: string;
  langComing: string;
  uploadCorpusBtn: string;
  uploadingCorpus: string;
  uploadNoIds: (file: string) => string;
  trendFillAuto: (n: number) => string;
  startPrompt: string;
  viewSwitch: string;
  panelOptions: string;
  serverOthers: (n: number) => string;
  serverQueued: (n: number) => string;
  serverLoadTitle: (others: number, queued: number, perMinute: number) => string;
  profileGroupLight: string;
  profileGroupDark: string;
  profileGroupMix: string;
  whatsNewBtn: string;
  whatsNewTitle: string;
  updateAvailableBtn: string;
  helpBtn: string;
  corpusBadge: string;
  wholeCollection: string;
  booksUnit: string;
  bookSingularUnit: string;
  wordsUnit: string;
  billionWords: string;
  corpusWords: (tokens: number) => string;
  corpusMissingText: (books: number) => string;
  corpusMissingTextTitle: string;
  myCorpora: string;
  defineCorpus: string;
  editCorpus: string;
  resetCorpus: string;
  tabCounts: string;
  tabConcordance: string;
  tabCollocations: string;
  tabTrends: string;
  tabDispersion: string;
  tabDocuments: string;
  docsEmptyHint: string;
  docsExprLabel: string;
  docsNewSample: string;
  docsLayoutLabel: string;
  docsLayoutList: string;
  docsLayoutCovers: string;
  docsLayoutClusters: string;
  docsClusterCount: string;
  docsClustering: string;
  docsClusterHead: (n: number) => string;
  docsClusterMake: string;
  docsTypicality: (sim: number) => string;
  docsCorpusClusterLabel: (expr: string, words: string[]) => string;
  docsClustersNote: (docs: number, cols: number, seconds: number) => string;
  docsClustersUnassigned: (n: number) => string;
  docsNoCover: string;
  docsMakeAll: (n: number) => string;
  docsMakePicked: (n: number) => string;
  docsClearPicks: string;
  docsPick: (title: string) => string;
  docsMaking: string;
  docsCorpusAllLabel: (expr: string, within: string | null) => string;
  docsCorpusPickedLabel: (expr: string, n: number) => string;
  docsCorpusMade: (label: string, size: number) => string;
  docsLoading: string;
  docsSummary: (docs: number, shown: number) => string;
  docsTiming: (total: number, pool: number, metadata: number) => string;
  docsNone: string;
  docsNote: string;
  searchPlaceholder: string;
  recentSearches: string;
  recentSearchesHeader: string;
  closeBtn: string;
  searchBtn: string;
  searchingBtn: string;
  countingStatus: string;
  trendLoadingStatus: string;
  windowLabel: string;
  symmetricLabel: string;
  expressionsCount: string;
  fixSyntaxHint: string;
  hitsLabel: string;
  booksWithHitsLabel: string;
  responseTimeLabel: string;
  coverageLabel: string;
  intensityLabel: string;
  hitsPerBook: string;
  downloadExcel: string;
  showAsTrends: string;
  comparePairBtn: string;
  compareSpansBtn: string;
  comparingBtn: string;
  resultsCountHeader: string;
  colExpression: string;
  colCountMode: string;
  colHits: string;
  colBooks: string;
  colCoverage: string;
  colIntensity: string;
  colTime: string;
  colConcordance: string;
  showBtn: string;
  useThisQuery: string;
  metricPpm: string;
  metricCohort: string;
  metricCoverage: string;
  metricIntensity: string;
  metricClumping: string;
  metricTotal: string;
  metricCumulative: string;
  smoothingLabel: string;
  smooth1: string;
  smooth3: string;
  smooth5: string;
  smooth11: string;
  showNumbers: string;
  hideNumbers: string;
  calculatingLabel: string;
  yearLabel: string;
  noTrendData: string;
  curveStyleBtn: string;
  curveThicknessLabel: string;
  pointSizeLabel: string;
  fontSizeLabel: string;
  curveAlphaLabel: string;
  curveFillLabel: string;
  curveResetBtn: string;
  exprLabel: string;
  linesCountLabel: string;
  refetchBtn: string;
  fetchingBtn: string;
  loadingConcordance: string;
  colBook: string;
  colLeft: string;
  colHit: string;
  colRight: string;
  colArc: string;
  arcBtnLabel: string;
  arcBtnTitle: (title: string) => string;
  linesFromBooks: (lines: number, books: number) => string;
  // Collocations
  collDirLabel: string;
  collDirBoth: (w: number) => string;
  collDirSplit: (w: number) => string;
  collDirBefore: (w: number) => string;
  collDirAfter: (w: number) => string;
  collWinLabel: string;
  collSampleLabel: string;
  collPerBookLabel: string;
  collPerBook1: string;
  collPerBookN: (n: number) => string;
  collFoldLabel: string;
  collHidePunctLabel: string;
  collExpectedServer: string;
  collExpectedServerHint: string;
  collRefLoading: string;
  collRefNote: string;
  collRefNeedsFold: string;
  collRefError: string;
  collTfidfTitle: string;
  collLocalScore: string;
  collLocalScoreTitle: string;
  collLocalRatio: string;
  collLocalRatioTitle: string;
  collLocalBooks: string;
  collLocalBooksTitle: string;
  collLocalNote: (docs: string) => string;
  collLocalTooLarge: (max: string) => string;
  collFilterPlaceholder: string;
  collLoadingSub: (sample: string, perBook: number, w: number) => string;
  collColWord: string;
  collColWordBefore: string;
  collColWordAfter: string;
  collColCount: string;
  collColShare: string;
  collColDist: (mu0: string) => string;
  collColSd: string;
  collColZ: string;
  collCaptionBefore: (word: string, w: number, mu0: string) => string;
  collCaptionAfter: (word: string, w: number, mu0: string) => string;
  // Narrative arcs (Dispersion)
  dispHeaderTitle: (count: number) => string;
  dispHeaderSub: string;
  dispCorpusHits: (hits: number, total: number) => string;
  dispCorpusNoHits: (total: number) => string;
  dispFilterPlaceholder: string;
  dispAddIdBtn: string;
  dispKeepFirstBtn: string;
  dispAxisLabel: string;
  dispAxisBins: (bins: number) => string;
  dispAxisWindow: (win: number) => string;
  dispPartsLabel: string;
  dispPartsOption: (n: number) => string;
  dispWordsPerWinLabel: string;
  dispMultiBooksLabel: string;
  dispMultiConcat: string;
  dispMultiStack: string;
  dispMultiSum: string;
  dispMetricLabel: string;
  dispMetricPer1k: string;
  dispMetricRaw: string;
  dispSmooth1: string;
  dispSmooth3: string;
  dispSmooth5: string;
  dispSmooth9: string;
  dispSmooth15: string;
  dispLoading: string;
  dispHoverSegment: (seg: number, total: number, pct: number) => string;
  dispPer1kUnit: string;
  dispRawLabel: string;
  dispHoverHint: string;
  dispEmptyHint: string;
  dispViewArc: string;
  dispViewFano: string;
  fanoTitle: string;
  fanoXLabel: string;
  fanoYLabel: string;
  fanoPoissonLabel: string;
  fanoMedianLabel: string;
  fanoTypicalTitle: (word: string, rank: number, count: number, types: number) => string;
  fanoMedianPointTitle: (size: number, fano: string, word: string | null) => string;
  fanoLoading: string;
  fanoTooShort: string;
  fanoMaxBooks: (n: number) => string;
  fanoPointTitle: (word: string, size: number, fano: string, hits: number) => string;
  fanoNote: (baseChunk: number, minCount: number) => string;
  fanoGuideTitle: string;
  fanoGuideIntro: string;
  fanoGuideSections: { title: string; items: string[] }[];
  // CorpusBuilder
  corpusModalTitle: string;
  uploadFileTitle: string;
  uploadFileSub: string;
  chooseFileBtn: string;
  readingBtn: string;
  corpusNameLabel: string;
  corpusNamePlaceholder: string;
  textFilterLabel: string;
  fromYear: string;
  toYear: string;
  yearPlaceholderFrom: string;
  yearPlaceholderTo: string;
  langLabel: string;
  allLangs: string;
  formLabel: string;
  allForms: string;
  authorLabel: string;
  subjectLabel: string;
  ddcLabel: string;
  ddcPlaceholder: string;
  pasteIdsLabel: string;
  copyTokenBtn: string;
  downloadTokenBtn: string;
  toggleSeriesHint: string;
  trendStatsToggle: string;
  cachedMs: string;
  cacheToggleOn: string;
  cacheToggleOff: string;
  cacheToggleHint: string;
  zoomDragHint: string;
  zoomResetHint: string;
  zoomShowing: string;
  zoomResetBtn: (from: number, to: number) => string;
  trendViewLabel: string;
  viewLines: string;
  viewHeatmap: string;
  viewCircles: string;
  viewBreadth: string;
  breadthXLabel: string;
  breadthYLabel: string;
  breadthYLabelNorm: string;
  breadthRandomLabel: string;
  breadthIsoLabel: (lambda: string) => string;
  breadthIsoLabelPpm: (ppm: string) => string;
  breadthNormLabel: string;
  breadthNote: (years: number, minDocs: number, normalize: boolean) => string;
  breadthBinLabel: string;
  breadthBinAuto: (years: number) => string;
  breadthBinYears: (years: number) => string;
  breadthSpeedLabel: string;
  breadthSpeedTitle: (word: string, from: number, to: number, speed: string) => string;
  breadthHoverStats: (coverage: string, intensity: string, ppm: string, clumping: string) => [string, string];
  rowSortLabel: string;
  rowSortInput: string;
  rowSortPeak: string;
  rowSortTotal: string;
  rowScaleLabel: string;
  rowScaleRow: string;
  rowScaleShared: string;
  noBooksLabel: string;
  showCentreLabel: string;
  circleSizeLabel: string;
  metricLabel: string;
  moreOptionsBtn: string;
  downloadMenuBtn: string;
  doctypeBadge: (doctype: string) => string;
  doctypeChoiceLabel: string;
  doctypeName: (doctype: string) => string;
  doctypeAll: string;
  doctypeAllShort: string;
  wholeCollectionOf: (doctype: string) => string;
  compareBtn: string;
  compareTitle: string;
  compareHint: (max: number) => string;
  compareApply: (n: number) => string;
  compareStop: string;
  compareCutLabel: string;
  compareCutFrom: string;
  compareCutTo: string;
  compareCutClear: string;
  compareCutHint: string;
  compareMergeLabel: string;
  compareMergeOp: Record<'and' | 'or' | 'minus', string>;
  compareMergeHint: Record<'and' | 'or' | 'minus', string>;
  compareMergeJoin: Record<'and' | 'or' | 'minus', string>;
  compareMergeBusy: string;
  compareMergeEmpty: string;
  compareMergeNoCommon: string;
  compareMerged: (label: string, size: number) => string;
  compareActiveLabel: (n: number) => string;
  compareOnlyTabs: string;
  compareExprCol: string;
  compareCorpusCol: string;
  compareHitsCol: string;
  compareDocsCol: string;
  compareCoverageCol: string;
  comparePpmCol: string;
  compareCountNote: string;
  serverBusy: (waitS: number) => string;
  serverWarming: string;
  fromDate: string;
  toDate: string;
  datePlaceholderFrom: string;
  datePlaceholderTo: string;
  badDateInput: (input: string) => string;
  newspaperLabel: string;
  corpusDoctypeMismatch: (corpusTypes: string, searchTypes: string) => string;
  namedPeriodLabel: string;
  weekdayLabel: string;
  weekdayChoice: (value: string) => string;
  namedPeriodHint: string;
  noNamedPeriod: string;
  periodName: (period: string) => string;
  periodNeedsYears: string;
  periodsTextLabel: string;
  periodsCount: (n: number) => string;
  tooManyPeriods: (n: number, max: number) => string;
  menuPng: string;
  menuSvg: string;
  menuExcel: string;
  showCentreHint: string;
  centreSummary: (year: number, spread: number) => string;
  deleteCorpusBtn: string;
  importedTokenLabel: string;
  unknownUrnsNote: string;
  cancelBtn: string;
  applyCorpusBtn: string;
  buildingCorpusBtn: string;
  helpTitle: string;
  helpIntro: string;
  helpSec1Title: string;
  helpSec1Desc: string;
  helpSec2Title: string;
  helpSec3Title: string;
  helpSec3Desc: string;
  helpSec4Title: string;
  helpCopyright: string;
}

export const TRANSLATIONS: Record<UiLang, UiStrings> = {
  no: {
    brandSub: 'DHLAB · Korpusmotor',
    profileCalm: 'Rolig · grå',
    profilePeach: 'Standard · Fersken 20',
    profileDark: 'Mørk standard · Aubergine',
    profileNeutral: 'Nøytral · hvit',
    profileLoud: 'Høylytt · Fersken 40',
    profileDarkNeutral: 'Mørk nøytral · sort',
    profileDarkLoud: 'Mørk høylytt · Plomme',
    profileMixBand: 'Standard med Aubergine topplinje',
    profileMixStrip: 'Hvit med høylytt korpuslinje',
    profileMixNight: 'Mørk topp, lyst arbeidsområde',
    profileLabel: 'Fargevolum (NBs visuelle profil)',
    pillSettings: 'Innstillinger',
    pillOptions: 'Valg',
    serverStatusTitle: 'Belastning på serveren',
    serverResponse: 'Svartid',
    serverNoAnswer: 'Svarer ikke ennå',
    serverOthersLabel: 'Andre søk som pågår',
    serverQueuedLabel: 'Søk i kø',
    serverLastMinuteLabel: 'Kall siste minutt (alle)',
    serverStatusNote: 'Andre som bruker serveren samtidig, kan gjøre svarene tregere. Hvem de er, vises ikke. Prikken er grønn når alt går unna, gul når søk står i kø.',
    langComing: 'kommer',
    uploadCorpusBtn: 'Last opp korpus (.xlsx, .csv, .txt eller lagret token)',
    uploadingCorpus: 'Leser korpusfila …',
    uploadNoIds: (file) => `Fant ingen gyldige dhlabid eller URN i «${file}».`,
    trendFillAuto: (n) => `Uten fyll ved mer enn ${n} linjer`,
    startPrompt: 'Hvilke ord vil du se på?',
    viewSwitch: 'Bytt visning',
    panelOptions: 'Valg for visningen',
    serverOthers: (n) => (n === 1 ? '1 annet søk pågår' : `${n} andre søk pågår`),
    serverQueued: (n) => `${n} i kø`,
    serverLoadTitle: (others, queued, perMinute) =>
      `Andre som bruker serveren, kan gjøre svarene tregere. Nå: ${others} søk for andre, ${queued} i kø, ${perMinute} kall siste minutt (alle).`,
    profileGroupLight: 'Lys',
    profileGroupDark: 'Mørk',
    profileGroupMix: 'Blandinger',
    whatsNewBtn: 'Nyheter',
    whatsNewTitle: 'Hva er nytt i Neo-DHLAB',
    updateAvailableBtn: '↻ Ny versjon klar – Oppdater',
    helpBtn: 'Om / Syntaks',
    corpusBadge: 'Korpus',
    wholeCollection: 'Hele boksamlingen',
    booksUnit: 'bøker',
    bookSingularUnit: 'bok',
    wordsUnit: 'ord',
    billionWords: '38,5 mrd. ord',
    corpusWords: (tokens) =>
      tokens >= 1e9
        ? `${(tokens / 1e9).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} mrd. ord`
        : tokens >= 1e6
          ? `${(tokens / 1e6).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} mill. ord`
          : `${tokens.toLocaleString('nb-NO')} ord`,
    corpusMissingText: (books) => `${books.toLocaleString('nb-NO')} ${books === 1 ? 'bok' : 'bøker'} uten tekst`,
    corpusMissingTextTitle:
      'Disse bøkene finnes i katalogen, men teksten er ikke med i korpusmotoren ennå. De telles ikke i søk og statistikk.',
    myCorpora: 'Mine korpus',
    defineCorpus: 'Definer korpus…',
    editCorpus: 'Nytt / endre korpus…',
    resetCorpus: 'Hele samlingen',
    tabCounts: 'Telling',
    tabConcordance: 'Konkordans',
    tabCollocations: 'Kollokasjoner',
    tabTrends: 'Trender',
    tabDispersion: 'Narrative buer',
    tabDocuments: 'Dokumenter',
    docsEmptyHint: 'Søk etter noe for å se et utvalg av dokumentene med treff.',
    docsExprLabel: 'Uttrykk',
    docsNewSample: 'Nytt utvalg',
    docsLayoutLabel: 'Vis som',
    docsLayoutList: 'Liste',
    docsLayoutCovers: 'Forsider',
    docsLayoutClusters: 'Klynger',
    docsClusterCount: 'Antall klynger',
    docsClustering: 'Grupperer dokumentene etter kollokatene …',
    docsClusterHead: (n) => `${n.toLocaleString('nb-NO')} ${n === 1 ? 'dokument' : 'dokumenter'}`,
    docsClusterMake: 'Lag korpus av klyngen',
    docsTypicality: (sim) => `typiskhet: ${sim.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    docsCorpusClusterLabel: (expr, words) => `${expr} · ${words.join(', ')}`,
    docsClustersNote: (docs, cols, seconds) =>
      `${docs.toLocaleString('nb-NO')} dokumenter med treff er gruppert etter hvor ofte de bruker de ${cols} sterkeste kollokatene til uttrykket (tf-idf, k-means). Ordene ved hver klynge er de som skiller den mest fra resten, og forsidene er klyngens mest typiske dokumenter: de som ligger nærmest midtpunktet (typiskheten under hver forside er en cosinus mellom 0 og 1, der 1 er midt i klyngen). Korpus av en klynge tar bare dokumentene i utvalget. ${seconds.toLocaleString('nb-NO', { maximumFractionDigits: 1 })} s.`,
    docsClustersUnassigned: (n) =>
      `${n.toLocaleString('nb-NO')} ${n === 1 ? 'dokument har' : 'dokumenter har'} ingen av kollokatene og står utenfor.`,
    docsNoCover: 'Ingen forside',
    docsMakeAll: (n) => `Lag korpus av alle treff (${n.toLocaleString('nb-NO')})`,
    docsMakePicked: (n) => `Lag korpus av ${n} ${n === 1 ? 'valgt' : 'valgte'}`,
    docsClearPicks: 'Tøm valget',
    docsPick: (title) => `Velg «${title}»`,
    docsMaking: 'Lager korpus …',
    docsCorpusAllLabel: (expr, within) => (within ? `${expr} i ${within}` : `Treff på ${expr}`),
    docsCorpusPickedLabel: (expr, n) => `${expr} · ${n} ${n === 1 ? 'valgt' : 'valgte'}`,
    docsCorpusMade: (label, size) =>
      `Korpuset «${label}» (${size.toLocaleString('nb-NO')} dokumenter) er laget, tatt i bruk og lagret under «Mine korpus».`,
    docsLoading: 'Henter dokumenter med treff …',
    docsSummary: (docs, shown) =>
      `${docs.toLocaleString('nb-NO')} dokumenter med treff. Her er ${shown} av dem, tilfeldig valgt.`,
    docsTiming: (total, pool, metadata) =>
      pool > 0
        ? `Hentet på ${total} ms: treffdokumenter ${pool} ms, metadata ${metadata} ms.`
        : `Hentet på ${total} ms (metadata).`,
    docsNone: 'Ingen dokumenter med treff.',
    docsNote:
      'Utvalget trekkes fra opptil 1000 dokumenter med treff. Tittelen lenker til dokumentet i Nettbiblioteket, med søket markert. Teksten i treffene ser du under Konkordans.',
    searchPlaceholder: 'Søk: demokrati, diktatur eller NEAR(skib storm, 10)',
    recentSearches: 'Siste søk ▾',
    recentSearchesHeader: 'Siste søk (lagret i nettleseren)',
    closeBtn: 'Lukk',
    searchBtn: 'Søk',
    searchingBtn: 'Søker…',
    countingStatus: 'Teller …',
    trendLoadingStatus: 'Henter tidsserien …',
    windowLabel: 'Vindu',
    symmetricLabel: 'Symmetrisk',
    expressionsCount: 'uttrykk (komma-separert)',
    fixSyntaxHint: 'Rett syntaksfeilen over for å kjøre søket',
    hitsLabel: 'Antall treff',
    booksWithHitsLabel: 'Bøker med treff',
    responseTimeLabel: 'Svartid',
    coverageLabel: 'Dekning',
    intensityLabel: 'Intensitet',
    hitsPerBook: 'treff/bok',
    downloadExcel: 'Last ned Excel (.xlsx)',
    showAsTrends: 'Vis som trendkurver →',
    comparePairBtn: 'Sammenlign Par vs. Anker',
    compareSpansBtn: 'Sammenlign Spenn vs. ^anker',
    comparingBtn: 'Sammenligner…',
    resultsCountHeader: 'Resultater',
    colExpression: 'Søkeuttrykk',
    colCountMode: 'Tellemåte',
    colHits: 'Treff',
    colBooks: 'Bøker',
    colCoverage: 'Dekning (doc/N)',
    colIntensity: 'Intensitet (treff/bok)',
    colTime: 'Tid',
    colConcordance: 'Konkordans',
    showBtn: 'Vis →',
    useThisQuery: 'Bruk dette søket',
    metricPpm: 'Per million ord',
    metricCohort: 'Kohort (%)',
    metricCoverage: 'Dekning (andel bøker %)',
    metricIntensity: 'Intensitet (treff/bok)',
    metricClumping: 'Klumping (× tilfeldig)',
    metricTotal: 'Absolutt antall',
    metricCumulative: 'Kumulativ',
    smoothingLabel: 'Glatting',
    smooth1: 'Ingen (1 år)',
    smooth3: '3-års snitt',
    smooth5: '5-års snitt',
    smooth11: '11-års snitt',
    showNumbers: 'Vis talltabell',
    hideNumbers: 'Skjul talltabell',
    calculatingLabel: 'Beregner',
    yearLabel: 'År',
    noTrendData: 'Ingen årsdata funnet for dette søket/korpuset.',
    curveStyleBtn: 'Kurvestil ▾',
    curveThicknessLabel: 'Tykkelse:',
    pointSizeLabel: 'Punktstørrelse:',
    fontSizeLabel: 'Skriftstørrelse:',
    curveAlphaLabel: 'Alpha (dekkevne):',
    curveFillLabel: 'Fyll under kurve',
    curveResetBtn: 'Nullstill',
    exprLabel: 'Uttrykk:',
    linesCountLabel: 'Antall linjer',
    refetchBtn: 'Hent på nytt',
    fetchingBtn: 'Henter…',
    loadingConcordance: 'Henter konkordanslinjer…',
    colBook: 'Bok (Nettbiblioteket)',
    colLeft: 'Venstre kontekst',
    colHit: 'Treff',
    colRight: 'Høyre kontekst',
    colArc: 'Bue',
    arcBtnLabel: '📈 Bue',
    arcBtnTitle: (title) => `Vis narrativ bue i «${title}»`,
    linesFromBooks: (lines, books) => `${lines} linjer fra ${books} bøker`,
    // Collocations
    collDirLabel: 'Retning:',
    collDirBoth: (w) => `Begge sider (±${w} ord)`,
    collDirSplit: (w) => `Foran | Etter (−${w} | +${w})`,
    collDirBefore: (w) => `Kun foran (−${w} ord)`,
    collDirAfter: (w) => `Kun etter (+${w} ord)`,
    collWinLabel: 'Vindu (lengde):',
    collSampleLabel: 'Utvalg (treff):',
    collPerBookLabel: 'Treff/bok:',
    collPerBook1: '1 (flest bøker)',
    collPerBookN: (n) => `${n} pr. bok`,
    collFoldLabel: 'Slå sammen A/a',
    collHidePunctLabel: 'Skjul tegn',
    collExpectedServer: 'G fra utvalget (tregt)',
    collExpectedServerHint:
      'Serveren regner ut forventet antall fra dokumentene i utvalget. Det tar tid: første kall over aviser kan ta 20–30 s, bøker 5–10 s.',
    collRefLoading: 'Henter referansetall for G, ratio og tf-idf …',
    collRefNote: 'G, ratio og tf-idf er regnet mot hele samlingen.',
    collRefNeedsFold: 'G, ratio og tf-idf mot hele samlingen krever «Slå sammen A/a».',
    collRefError: 'Fikk ikke hentet referansetall, så G, ratio og tf-idf mangler.',
    collTfidfTitle: 'tf-idf: antall · ln(dokumenter i samlingen / dokumenter med ordet)',
    collLocalScore: 'Lokal G/φ',
    collLocalScoreTitle:
      'Lokal tiltrekning: står ordet ved søkeordet oftere enn ellers i de samme dokumentene? Log-likelihood G mot dokumentenes egne tall, delt på spredningen φ, som demper mønstre fra få dokumenter.',
    collLocalRatio: 'Lokal ratio',
    collLocalRatioTitle: 'Forekomster i vinduene / forventet hvis ordet lå tilfeldig i de samme dokumentene',
    collLocalBooks: 'Dok. (forv.)',
    collLocalBooksTitle: 'Dokumenter med ordet i et vindu, og hvor mange det ville vært ved tilfeldighet',
    collLocalNote: (docs) => `lokale mål mot de samme ${docs} dokumentene`,
    collLocalTooLarge: (max) => `lokale mål bare for utvalg opp til ${max} treff`,
    collFilterPlaceholder: 'Filtrer kollokat…',
    collLoadingSub: (sample, perBook, w) =>
      `Utvalg: opptil ${sample} treff (maks ${perBook} pr. bok, vindu ±${w} ord)`,
    collColWord: 'Kollokat (ord)',
    collColWordBefore: 'Ord foran',
    collColWordAfter: 'Ord etter',
    collColCount: 'Antall',
    collColShare: 'Andel',
    collColDist: (mu0) => `Avstand (dist, μ₀=${mu0})`,
    collColSd: 'Spredning (sd)',
    collColZ: 'Nærhets-z (z)',
    collCaptionBefore: (word, w, mu0) =>
      `← Foran «${word}» (−${w} ord · μ₀=${mu0})`,
    collCaptionAfter: (word, w, mu0) =>
      `Etter «${word}» → (+${w} ord · μ₀=${mu0})`,
    // Narrative arcs (Dispersion)
    dispHeaderTitle: (count) => `Narrative buer · Bøker (${count}/10):`,
    dispCorpusHits: (hits, total) =>
      `Viser ${hits.toLocaleString('nb-NO')} av ${total.toLocaleString('nb-NO')} bøker i korpuset, de som har treff på søket.`,
    dispCorpusNoHits: (total) =>
      `Ingen av de ${total.toLocaleString('nb-NO')} bøkene i korpuset har treff på søket.`,
    dispHeaderSub:
      'Narrativ bue gjennom teksten – velg 1–10 bøker fra korpuset eller klikk «📈 Bue» i Konkordans',
    dispFilterPlaceholder: 'Filtrer tittel/forfatter eller dhlabid…',
    dispAddIdBtn: '+ Legg til ID',
    dispKeepFirstBtn: 'Behold kun første',
    dispAxisLabel: 'Tekstakse:',
    dispAxisBins: (bins) => `Relativ posisjon (0–100 % i ${bins} deler)`,
    dispAxisWindow: (win) => `Faste tekstvinduer (${win} ord)`,
    dispPartsLabel: 'Deler:',
    dispPartsOption: (n) => `${n} deler`,
    dispWordsPerWinLabel: 'Ord/vindu:',
    dispMultiBooksLabel: 'Flere bøker:',
    dispMultiConcat: 'Etter hverandre (forfatterskap / tidslinje)',
    dispMultiStack: 'Under hverandre (én bue per bok)',
    dispMultiSum: 'Oppå hverandre (samlet 0–100 % profil)',
    dispMetricLabel: 'Mål:',
    dispMetricPer1k: 'Pr. 1 000 ord',
    dispMetricRaw: 'Antall treff i del/vindu',
    dispSmooth1: 'Ingen (1)',
    dispSmooth3: '±1 del (3)',
    dispSmooth5: '±2 deler (5)',
    dispSmooth9: '±4 deler (9)',
    dispSmooth15: 'Grov bue (±7)',
    dispLoading: 'Beregner narrativ bue gjennom teksten…',
    dispHoverSegment: (seg, total, pct) =>
      `Del ${seg} / ${total} (${pct} % ut i forløpet):`,
    dispPer1kUnit: 'pr. 1k ord',
    dispRawLabel: 'rå',
    dispHoverHint:
      'Hold pekeren over den narrative buen for å se tetthet gjennom teksten.',
    dispViewArc: 'Bue',
    dispViewFano: 'Fano: bok',
    fanoTitle: 'Fano-kurve',
    fanoXLabel: 'ord per bolk (log) →',
    fanoYLabel: 'Fano: varians / snitt (log) →',
    fanoPoissonLabel: 'tilfeldig (1)',
    fanoMedianLabel: 'typisk ord',
    fanoMedianPointTitle: (size, fano, word) =>
      `Median med bolker på ${size.toLocaleString('nb-NO')} ord: Fano ${fano}` + (word ? `. Nærmest medianen her: «${word}»` : ''),
    fanoTypicalTitle: (word, rank, count, types) =>
      `Linja er medianen av Fano for bokas ${types.toLocaleString('nb-NO')} ordtyper med minst 20 forekomster, regnet for hver bolkstørrelse. ` +
      `Hver ordtype teller én gang, uansett frekvens. Ordet som følger linja best, er «${word}» ` +
      `(${count.toLocaleString('nb-NO')} forekomster, nr. ${rank.toLocaleString('nb-NO')} i frekvens i boka).`,
    fanoLoading: 'Henter ordsekker per bolk …',
    fanoTooShort: 'Noen bøker er for korte til Fano-kurve (trenger minst 8 bolker på 300 ord).',
    fanoMaxBooks: (n) => `Viser de ${n} første bøkene.`,
    fanoPointTitle: (word, size, fano, hits) =>
      `${word}: Fano ${fano} med bolker på ${size.toLocaleString('nb-NO')} ord (${hits.toLocaleString('nb-NO')} treff i boka)`,
    fanoGuideTitle: 'Slik leser du Fano-figuren',
    fanoGuideIntro:
      'Fano leter etter signal mot støy. Figuren svarer på to spørsmål: kommer treffene i klumper, og hvor lange er i så fall klumpene, målt i ord? ' +
      'Buen viser hvor i boka ordet står; Fano viser hvordan det kommer, spredt eller i klumper.',
    fanoGuideSections: [
      {
        title: 'De tre referansene',
        items: [
          'Stiplet linje ved 1: ren støy. Treffene er strødd tilfeldig, uavhengig av hverandre.',
          'Grått bånd og «typisk ord»: bokas egen grunntekstur. Nesten alle ord i ekte tekst klumper litt, så sammenlign søkeordet med båndet, ikke med 1.',
          'Søkeordets kurve: signalet.',
        ],
      },
      {
        title: 'Høyden: hvor sterkt ordet klumper',
        items: [
          'Fano kan leses omtrent som hvor mange treff som kommer sammen. Ligger kurven på 5, kommer treffene i grupper på rundt fem.',
          'Inne i båndet oppfører ordet seg som grammatikk. Over båndet er det noe tematisk eller episodisk ved det.',
        ],
      },
      {
        title: 'Formen: hvor lange klumpene er',
        items: [
          'Flat ved 1: ingen struktur, ordet er jevnt fordelt på alle skalaer.',
          'Stiger og flater ut: episoder. Der kurven flater ut, er bolkene større enn episodene, så knekkpunktet viser omtrent hvor lange de er.',
          'Stiger og faller igjen: episoder av en bestemt lengde, spredt jevnt nok over boka til at store bolker jevner dem ut.',
          'Stiger hele veien: en trend gjennom boka, for eksempel at ordet hører til én del eller blir vanligere mot slutten. Se på buen.',
          'Under 1: treffene kommer jevnere enn tilfeldig, i en fast rytme.',
        ],
      },
      {
        title: 'Når figuren ikke kan leses',
        items: [
          'Få treff: med under 20–30 treff er kurven mest støy. Antall treff står når du holder pekeren over et punkt.',
          'Store bolker: til høyre i figuren er det få bolker (ned til 8), så verdiene kan hoppe uten at det betyr noe. Les formen til venstre og i midten tryggest.',
          'Fano sier ikke hvor i boka klumpene ligger, bare at de finnes og hvor store de er.',
        ],
      },
    ],
    fanoNote: (baseChunk, minCount) =>
      `Boka deles i bolker på ${baseChunk} ord, og nabobolker slås sammen til større bolker. Fano er variansen delt på snittet av antall treff per bolk: ` +
      '1 betyr tilfeldig spredning, høyere betyr at ordet klumper seg. Det grå båndet er den midterste halvdelen av bokas egne ord ' +
      `(med minst ${minCount} forekomster), og den grå linja er medianen, regnet for hver bolkstørrelse. Ved linja står det ordet som følger den best; hold musa over linja for frekvens og rang. ` +
      'En kurve som stiger og flater ut, viser episoder av den lengden; en kurve som stiger hele veien, viser en trend gjennom boka; under 1 betyr jevn rytme.',
    dispEmptyHint:
      'Velg en bok fra listen over (eller klikk «📈 Bue» på en linje i Konkordans) for å se den narrative buen gjennom teksten.',
    // CorpusBuilder
    corpusModalTitle: 'Definer korpus',
    uploadFileTitle: 'Last opp korpusfil (.xlsx eller .csv)',
    uploadFileSub: 'Konverterer kolonnen dhlabid eller urn til Roaring-bitmap, eller leser inn en lagret Roaring-token (.token.json / .txt)',
    chooseFileBtn: 'Velg fil…',
    readingBtn: 'Leser…',
    corpusNameLabel: 'Navn på korpus (lagres automatisk under «Mine korpus»)',
    corpusNamePlaceholder:
      'f.eks. Skibsvrag, Ibsen-drama eller Avhandlinger 1990',
    textFilterLabel:
      'Begrens på søkeuttrykk i teksten (enkeltord, nærhetssøk eller frase)',
    fromYear: 'Fra år',
    toYear: 'Til år',
    yearPlaceholderFrom: 'Alle (f.eks. 1650 / 1800)',
    yearPlaceholderTo: 'Alle (f.eks. 1850 / 2026)',
    langLabel: 'Språk',
    allLangs: 'Alle språk',
    formLabel: 'Litterær form',
    allForms: 'Alle former',
    authorLabel: 'Forfatter (starter med)',
    subjectLabel: 'Emneord (starter med)',
    ddcLabel: 'Dewey / DDK (starter med)',
    ddcPlaceholder: '641 (mat) / 839.82 / 948.1',
    pasteIdsLabel: 'Eller lim inn dhlabid / URN eller en Roaring-token direkte (valgfritt)',
    copyTokenBtn: 'Kopier Roaring-token',
    downloadTokenBtn: 'Last ned token',
    toggleSeriesHint: 'Klikk for å skjule eller vise kurven',
    trendStatsToggle: 'Vis tall for hvert uttrykk (treff, dokumenter, tid)',
    cachedMs: 'cache',
    cacheToggleOn: 'Cache på',
    cacheToggleOff: 'Cache av',
    cacheToggleHint:
      'Med cache på vises svar på søk du har gjort før i økten, med en gang. Slå den av for å hente alle svar på nytt fra serveren, for eksempel for å måle svartid.',
    zoomDragHint: 'Dra i grafen for å zoome inn på en periode. Knip med to fingre (eller på styreflata) for å zoome inn og ut.',
    zoomResetHint: 'Dra eller knip for å zoome (på berøringsskjerm flytter én finger perioden), dobbeltklikk eller dobbelttrykk for hele perioden',
    zoomShowing: 'Viser',
    zoomResetBtn: (from, to) => `Hele perioden (${from}–${to})`,
    trendViewLabel: 'Visning',
    viewLines: 'Linjer',
    viewHeatmap: 'Varmekart',
    viewCircles: 'Sirkler',
    viewBreadth: 'Bredde og dybde',
    breadthXLabel: 'Dekning: andel bøker med treff (log) →',
    breadthYLabel: 'Intensitet: treff per bok med treff (log) →',
    breadthYLabelNorm: 'Intensitet: treff per million ord i bøker med treff (log) →',
    breadthRandomLabel: 'tilfeldig spredning',
    breadthIsoLabel: (lambda) => `${lambda} treff/bok`,
    breadthIsoLabelPpm: (ppm) => `${ppm} per mill.`,
    breadthNormLabel: 'Juster for boklengde',
    breadthSpeedLabel: 'Fart: hvor langt ordet flytter seg per tiår (1 = tidobling)',
    breadthSpeedTitle: (word, from, to, speed) => `${word}, ${from}–${to}: ${speed} per tiår`,
    breadthBinLabel: 'Periode',
    breadthBinAuto: (years) => `Automatisk (${years} år)`,
    breadthBinYears: (years) => `${years} år`,
    breadthHoverStats: (coverage, intensity, ppm, clumping) => [
      `dekning ${coverage} %, intensitet ${intensity} treff/bok`,
      `${ppm} per million ord, klumping ${clumping}×`,
    ],
    breadthNote: (years, minDocs, normalize) =>
      `Hvert punkt er ${years === 1 ? 'ett år' : `${years} år`} (bare perioder med minst ${minDocs} bøker med treff); åpen ring = første, stor prikk = siste. ` +
      'Bortover: ordet når flere bøker. Oppover: det brukes mer i bøkene der det står. ' +
      'Lange streker betyr stor endring, ikke lang tid; stiplet strek = perioder uten nok bøker er hoppet over. ' +
      (normalize
        ? 'Intensiteten er delt på gjennomsnittlig boklengde i perioden, så skrå linjer viser lik frekvens per million ord. ' +
          'Hold pekeren over et punkt for tall og klumping.'
        : 'Skrå linjer: like mange treff per bok i korpuset (ikke justert for boklengde). ' +
          'Stiplet kurve: tilfeldig spredning; jo høyere over den, desto mer klumper ordet seg. ' +
          'Hold pekeren over et punkt for tall.'),
    rowSortLabel: 'Rekkefølge',
    rowSortInput: 'Som skrevet',
    rowSortPeak: 'Etter tyngdepunkt i tid',
    rowSortTotal: 'Etter treff',
    rowScaleLabel: 'Skala',
    rowScaleRow: 'Hvert ord for seg',
    rowScaleShared: 'Felles',
    noBooksLabel: 'ingen bøker',
    showCentreLabel: 'Tyngdepunkt',
    circleSizeLabel: 'Sirkelstørrelse',
    metricLabel: 'Målestokk',
    moreOptionsBtn: 'Flere valg',
    downloadMenuBtn: 'Last ned',
    doctypeBadge: (d) => (d === 'digavis' ? 'Aviser' : d),
    doctypeChoiceLabel: 'Søk i',
    doctypeName: (d) => ({ digibok: 'Bøker', digavis: 'Aviser' })[d] ?? d,
    doctypeAll: 'Bøker og aviser',
    doctypeAllShort: 'Begge',
    wholeCollectionOf: (d) => ({ digibok: 'Alle bøker', digavis: 'Alle aviser' })[d] ?? `Alle: ${d}`,
    compareBtn: 'Sammenlign korpus',
    compareTitle: 'Sammenlign korpus',
    compareHint: (max) =>
      `Kryss av for 2–${max} korpus. Telling og Trender kjører søket i hvert av dem, så du kan se dem side om side, også bøker mot aviser.`,
    compareApply: (n) => (n < 2 ? 'Velg minst 2 korpus' : `Sammenlign ${n} korpus`),
    compareStop: 'Avslutt sammenligning',
    compareCutLabel: 'Avgrens alle til år (og)',
    compareCutFrom: 'Fra år',
    compareCutTo: 'Til år',
    compareCutClear: 'Fjern',
    compareCutHint: 'Hvert korpus kuttes til dokumentene fra disse årene før sammenligningen. Tomme felt: ingen avgrensning.',
    compareMergeLabel: 'Slå sammen til nytt korpus',
    compareMergeOp: { and: 'Snitt (og)', or: 'Union (eller)', minus: 'Første minus resten (ikke)' },
    compareMergeHint: {
      and: 'Dokumentene som er med i alle korpusene du har krysset av',
      or: 'Dokumentene som er med i minst ett av korpusene',
      minus: 'Dokumentene i det første korpuset du krysset av, uten dem som er med i de andre',
    },
    compareMergeJoin: { and: 'og', or: 'eller', minus: 'minus' },
    compareMergeBusy: 'Lager korpuset …',
    compareMergeEmpty: 'Resultatet ble tomt, så ingenting er lagret.',
    compareMergeNoCommon: 'Bøker og aviser har ingen dokumenter felles, så snittet blir tomt.',
    compareMerged: (label, size) => `Lagret «${label}» (${size.toLocaleString('nb-NO')} dokumenter) i Mine korpus.`,
    serverBusy: (s) => `Mange bruker tjenesten nå. Prøver igjen om ${s} s …`,
    serverWarming: 'Korpusmotoren varmer opp etter en omstart. Søket kjøres når den er klar …',
    compareActiveLabel: (n) => `Sammenligner ${n} korpus`,
    compareOnlyTabs: 'gjelder Telling og Trender',
    compareExprCol: 'Uttrykk',
    compareCorpusCol: 'Korpus',
    compareHitsCol: 'Treff',
    compareDocsCol: 'Dokumenter med treff',
    compareCoverageCol: 'Dekning',
    comparePpmCol: 'Per million ord',
    compareCountNote:
      'Dekning og per million ord regnes ut fra hvert korpus sine egne dokumenter og ord, så korpus av ulik størrelse og type kan sammenlignes direkte. Stolpen viser per million ord i forhold til det høyeste korpuset for uttrykket.',
    fromDate: 'Fra (år eller dato)',
    toDate: 'Til (år eller dato)',
    datePlaceholderFrom: '1990 eller 1990-05-01',
    datePlaceholderTo: '1990 eller 1990-05-31',
    badDateInput: (s) => `Forstår ikke «${s}». Skriv et år (1990) eller en dato (1990-05-17, 17.05.1990 eller 19900517).`,
    newspaperLabel: 'Avis (starter med)',
    namedPeriodLabel: 'Periode hvert år',
    weekdayLabel: 'Ukedag',
    weekdayChoice: (w) =>
      ({
        '': 'Alle dager',
        '1-5': 'Hverdager (man.–fre.)',
        '6-7': 'Helg (lør.–søn.)',
        '1': 'Mandag',
        '2': 'Tirsdag',
        '3': 'Onsdag',
        '4': 'Torsdag',
        '5': 'Fredag',
        '6': 'Lørdag',
        '7': 'Søndag',
      })[w] ?? w,
    namedPeriodHint: 'Gjentas for hvert år fra og med Fra til og med Til.',
    noNamedPeriod: 'Hele året',
    periodName: (p) =>
      ({
        easter: 'Påske (palmesøndag–2. påskedag)',
        whitsun: 'Pinse (lørdag–2. pinsedag)',
        may17: '17. mai (16.–18. mai)',
        summer: 'Fellesferie (uke 28–30)',
        christmas: 'Jul (24.–31. desember)',
        newyear: 'Nyttår (31. des.–2. jan.)',
      })[p] ?? p,
    periodNeedsYears: 'Skriv årene perioden skal gjentas over i Fra og Til, for eksempel 1950 og 2000.',
    periodsTextLabel: 'Flere perioder (skill med ; eller linjeskift)',
    periodsCount: (n) => `${n} ${n === 1 ? 'periode' : 'perioder'}`,
    tooManyPeriods: (n, max) => `${n} perioder er for mange i ett korpus (høyst ${max}). Del opp årene.`,
    corpusDoctypeMismatch: (c, s) => `Korpuset er laget for ${c}, men du søker i ${s}. Treff utenfor ${s} telles ikke.`,
    menuPng: 'Bilde (PNG)',
    menuSvg: 'Vektorgrafikk (SVG)',
    menuExcel: 'Regneark (Excel)',
    showCentreHint:
      'Loddrett strek: året der ordets bruk balanserer. Vannrett strek: spredning (standardavvik) i år på hver side.',
    centreSummary: (year, spread) => `tyngdepunkt ${year} ± ${spread} år`,
    deleteCorpusBtn: 'Slett korpus',
    importedTokenLabel: 'Importert token',
    unknownUrnsNote: 'URN-er ikke i samlingen',
    cancelBtn: 'Avbryt',
    applyCorpusBtn: 'Bruk korpus',
    buildingCorpusBtn: 'Bygger korpus…',
    helpTitle: 'Om DHLAB Korpusmotor',
    helpIntro:
      'Korpusmotoren søker i hele Nasjonalbibliotekets digitaliserte boksamling (713 913 bøker og 38,5 milliarder ord). Alle tellinger og trender beregnes eksakt uten utvalg ved hjelp av Roaring-bitmaps og arena-indekser.',
    helpSec1Title: '1. Bygge og bruke korpus («korpus i lomma»)',
    helpSec1Desc:
      'Klikk på «Definer korpus…» øverst for å avgrense hvilke bøker det søkes i (fra Excel/CSV med dhlabid/urn, fra katalogmetadata eller fra et søkeuttrykk i teksten). Korpuset lagres i nettleseren under «Mine korpus ▾».',
    helpSec2Title: '2. Søkesyntaks (klikk på et eksempel for å prøve)',
    helpSec3Title: '3. FTS5- og Elastic-syntaks',
    helpSec3Desc:
      'Søkemotoren forstår også FTS5-uttrykk (fra notebooks) og Elastic-nærhet (fra Nettbiblioteket). Dialekter kan ikke blandes i samme søk:',
    helpSec4Title: '4. Måltall i Trender og Telling',
    helpCopyright:
      'Konkordansvisningen følger Nasjonalbibliotekets rammer for opphavsrett: maks 25 ord per utdrag (klippet ved avsnitt), maks 2 000 linjer og maks 10 % av hver bok.',
  },
  nn: NN_STRINGS,
  en: {
    brandSub: 'DHLAB · Corpus Engine',
    profileCalm: 'Calm · grey',
    profilePeach: 'Standard · Peach 20',
    profileDark: 'Dark standard · Aubergine',
    profileNeutral: 'Neutral · white',
    profileLoud: 'Loud · Peach 40',
    profileDarkNeutral: 'Dark neutral · black',
    profileDarkLoud: 'Dark loud · Plum',
    profileMixBand: 'Standard with an Aubergine top bar',
    profileMixStrip: 'White with a loud corpus line',
    profileMixNight: 'Dark top, light work area',
    profileLabel: 'Colour volume (NB visual profile)',
    pillSettings: 'Settings',
    pillOptions: 'Options',
    serverStatusTitle: 'Load on the server',
    serverResponse: 'Response time',
    serverNoAnswer: 'Not answering yet',
    serverOthersLabel: 'Other searches running',
    serverQueuedLabel: 'Searches in the queue',
    serverLastMinuteLabel: 'Calls in the last minute (all)',
    serverStatusNote: 'Others using the server at the same time can slow down the answers. Who they are is not shown. The dot is green when all goes through, amber when searches are queued.',
    langComing: 'coming',
    uploadCorpusBtn: 'Upload a corpus (.xlsx, .csv, .txt or a saved token)',
    uploadingCorpus: 'Reading the corpus file …',
    uploadNoIds: (file) => `No valid dhlabid or URN found in "${file}".`,
    trendFillAuto: (n) => `No fill with more than ${n} lines`,
    startPrompt: 'Which words would you like to look at?',
    viewSwitch: 'Change view',
    panelOptions: 'Options for this view',
    serverOthers: (n) => (n === 1 ? '1 other search running' : `${n} other searches running`),
    serverQueued: (n) => `${n} queued`,
    serverLoadTitle: (others, queued, perMinute) =>
      `Others using the server can make answers slower. Now: ${others} searches for others, ${queued} queued, ${perMinute} requests in the last minute (everyone).`,
    profileGroupLight: 'Light',
    profileGroupDark: 'Dark',
    profileGroupMix: 'Mixes',
    whatsNewBtn: "What's new",
    whatsNewTitle: "What's new in Neo-DHLAB",
    updateAvailableBtn: '↻ Update ready – Reload',
    helpBtn: 'About / Syntax',
    corpusBadge: 'Corpus',
    wholeCollection: 'Entire book collection',
    booksUnit: 'books',
    bookSingularUnit: 'book',
    wordsUnit: 'words',
    billionWords: '38.5B words',
    corpusWords: (tokens) =>
      tokens >= 1e9
        ? `${(tokens / 1e9).toLocaleString('en-GB', { maximumFractionDigits: 1 })}B words`
        : tokens >= 1e6
          ? `${(tokens / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 1 })}M words`
          : `${tokens.toLocaleString('en-GB')} words`,
    corpusMissingText: (books) => `${books.toLocaleString('en-GB')} ${books === 1 ? 'book' : 'books'} without text`,
    corpusMissingTextTitle:
      'These books are in the catalogue, but their text is not in the corpus engine yet. They are not counted in searches or statistics.',
    myCorpora: 'My corpora',
    defineCorpus: 'Define corpus…',
    editCorpus: 'New / edit corpus…',
    resetCorpus: 'Entire collection',
    tabCounts: 'Counts',
    tabConcordance: 'Concordance',
    tabCollocations: 'Collocations',
    tabTrends: 'Trends',
    tabDispersion: 'Narrative arcs',
    tabDocuments: 'Documents',
    docsEmptyHint: 'Search for something to see a sample of the documents with hits.',
    docsExprLabel: 'Expression',
    docsNewSample: 'New sample',
    docsLayoutLabel: 'Show as',
    docsLayoutList: 'List',
    docsLayoutCovers: 'Covers',
    docsLayoutClusters: 'Clusters',
    docsClusterCount: 'Number of clusters',
    docsClustering: 'Grouping the documents by collocates …',
    docsClusterHead: (n) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'document' : 'documents'}`,
    docsClusterMake: 'Make a corpus of the cluster',
    docsTypicality: (sim) => `typicality: ${sim.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    docsCorpusClusterLabel: (expr, words) => `${expr} · ${words.join(', ')}`,
    docsClustersNote: (docs, cols, seconds) =>
      `${docs.toLocaleString('en-GB')} documents with hits are grouped by how often they use the expression's ${cols} strongest collocates (tf-idf, k-means). The words by each cluster are those that set it most apart from the rest, and the covers are the cluster's most typical documents: those closest to its centre (the typicality under each cover is a cosine between 0 and 1, where 1 is the middle of the cluster). A corpus of a cluster holds only the documents in the sample. ${seconds.toLocaleString('en-GB', { maximumFractionDigits: 1 })} s.`,
    docsClustersUnassigned: (n) =>
      `${n.toLocaleString('en-GB')} ${n === 1 ? 'document has' : 'documents have'} none of the collocates and are left out.`,
    docsNoCover: 'No cover',
    docsMakeAll: (n) => `Make a corpus of all hits (${n.toLocaleString('en-GB')})`,
    docsMakePicked: (n) => `Make a corpus of ${n} picked`,
    docsClearPicks: 'Clear the picks',
    docsPick: (title) => `Pick "${title}"`,
    docsMaking: 'Making the corpus …',
    docsCorpusAllLabel: (expr, within) => (within ? `${expr} in ${within}` : `Hits for ${expr}`),
    docsCorpusPickedLabel: (expr, n) => `${expr} · ${n} picked`,
    docsCorpusMade: (label, size) =>
      `The corpus "${label}" (${size.toLocaleString('en-GB')} documents) is made, in use and saved under "My corpora".`,
    docsLoading: 'Fetching documents with hits …',
    docsSummary: (docs, shown) =>
      `${docs.toLocaleString('en-GB')} documents with hits. Here are ${shown} of them, picked at random.`,
    docsTiming: (total, pool, metadata) =>
      pool > 0
        ? `Fetched in ${total} ms: documents with hits ${pool} ms, metadata ${metadata} ms.`
        : `Fetched in ${total} ms (metadata).`,
    docsNone: 'No documents with hits.',
    docsNote:
      'The sample is drawn from up to 1000 documents with hits. The title links to the document in Nettbiblioteket, with the search highlighted. The text around the hits is under Concordance.',
    searchPlaceholder: 'Search: demokrati, diktatur or NEAR(skib storm, 10)',
    recentSearches: 'Recent ▾',
    recentSearchesHeader: 'Recent searches (saved in browser)',
    closeBtn: 'Close',
    searchBtn: 'Search',
    searchingBtn: 'Searching…',
    countingStatus: 'Counting …',
    trendLoadingStatus: 'Fetching the time series …',
    windowLabel: 'Window',
    symmetricLabel: 'Symmetric',
    expressionsCount: 'expressions (comma-separated)',
    fixSyntaxHint: 'Fix the syntax error above to run the search',
    hitsLabel: 'Total matches',
    booksWithHitsLabel: 'Books with matches',
    responseTimeLabel: 'Response time',
    coverageLabel: 'Coverage',
    intensityLabel: 'Intensity',
    hitsPerBook: 'hits/book',
    downloadExcel: 'Download Excel (.xlsx)',
    showAsTrends: 'View as trend lines →',
    comparePairBtn: 'Compare Pairs vs. Anchor',
    compareSpansBtn: 'Compare Spans vs. ^anchor',
    comparingBtn: 'Comparing…',
    resultsCountHeader: 'Results',
    colExpression: 'Query',
    colCountMode: 'Count mode',
    colHits: 'Matches',
    colBooks: 'Books',
    colCoverage: 'Coverage (doc/N)',
    colIntensity: 'Intensity (hits/book)',
    colTime: 'Time',
    colConcordance: 'Concordance',
    showBtn: 'View →',
    useThisQuery: 'Use this query',
    metricPpm: 'Per million words',
    metricCohort: 'Cohort (%)',
    metricCoverage: 'Coverage (% books)',
    metricIntensity: 'Intensity (hits/book)',
    metricClumping: 'Clumping (× random)',
    metricTotal: 'Absolute count',
    metricCumulative: 'Cumulative',
    smoothingLabel: 'Smoothing',
    smooth1: 'None (1 yr)',
    smooth3: '3-yr mean',
    smooth5: '5-yr mean',
    smooth11: '11-yr mean',
    showNumbers: 'Show table',
    hideNumbers: 'Hide table',
    calculatingLabel: 'Computing',
    yearLabel: 'Year',
    noTrendData: 'No yearly data found for this query/corpus.',
    curveStyleBtn: 'Curve style ▾',
    curveThicknessLabel: 'Thickness:',
    pointSizeLabel: 'Point size:',
    fontSizeLabel: 'Font size:',
    curveAlphaLabel: 'Alpha (opacity):',
    curveFillLabel: 'Fill area under curve',
    curveResetBtn: 'Reset',
    exprLabel: 'Query:',
    linesCountLabel: 'Lines',
    refetchBtn: 'Refresh',
    fetchingBtn: 'Loading…',
    loadingConcordance: 'Loading concordance lines…',
    colBook: 'Book (NB Digital Library)',
    colLeft: 'Left context',
    colHit: 'Match',
    colRight: 'Right context',
    colArc: 'Arc',
    arcBtnLabel: '📈 Arc',
    arcBtnTitle: (title) =>
      `View narrative arc in "${title}"`,
    linesFromBooks: (lines, books) => `${lines} lines from ${books} books`,
    // Collocations
    collDirLabel: 'Direction:',
    collDirBoth: (w) => `Both sides (±${w} words)`,
    collDirSplit: (w) => `Before | After (−${w} | +${w})`,
    collDirBefore: (w) => `Before only (−${w} words)`,
    collDirAfter: (w) => `After only (+${w} words)`,
    collWinLabel: 'Window (length):',
    collSampleLabel: 'Sample (matches):',
    collPerBookLabel: 'Hits/book:',
    collPerBook1: '1 (most books)',
    collPerBookN: (n) => `${n} per book`,
    collFoldLabel: 'Fold case (A/a)',
    collHidePunctLabel: 'Hide punctuation',
    collExpectedServer: 'G from the sample (slow)',
    collExpectedServerHint:
      'The server computes the expected count from the documents in the sample. It takes time: the first call over newspapers can take 20–30 s, books 5–10 s.',
    collRefLoading: 'Fetching reference counts for G, ratio and tf-idf …',
    collRefNote: 'G, ratio and tf-idf are computed against the whole collection.',
    collRefNeedsFold: 'G, ratio and tf-idf against the whole collection need "Fold case (A/a)".',
    collRefError: 'Could not fetch reference counts, so G, ratio and tf-idf are missing.',
    collTfidfTitle: 'tf-idf: count · ln(documents in the collection / documents with the word)',
    collLocalScore: 'Local G/φ',
    collLocalScoreTitle:
      'Local attraction: does the word occur next to the search word more often than elsewhere in the same documents? Log-likelihood G against the documents\' own counts, divided by the spread φ, which damps patterns from a few documents.',
    collLocalRatio: 'Local ratio',
    collLocalRatioTitle: 'Occurrences in the windows / expected if the word were placed at random in the same documents',
    collLocalBooks: 'Docs (exp.)',
    collLocalBooksTitle: 'Documents with the word in a window, and how many there would be by chance',
    collLocalNote: (docs) => `local measures against the same ${docs} documents`,
    collLocalTooLarge: (max) => `local measures only for samples up to ${max} hits`,
    collFilterPlaceholder: 'Filter collocate…',
    collLoadingSub: (sample, perBook, w) =>
      `Sample: up to ${sample} matches (max ${perBook} per book, window ±${w} words)`,
    collColWord: 'Collocate (word)',
    collColWordBefore: 'Word before',
    collColWordAfter: 'Word after',
    collColCount: 'Count',
    collColShare: 'Share',
    collColDist: (mu0) => `Distance (dist, μ₀=${mu0})`,
    collColSd: 'Spread (sd)',
    collColZ: 'Proximity z (z)',
    collCaptionBefore: (word, w, mu0) =>
      `← Before "${word}" (−${w} words · μ₀=${mu0})`,
    collCaptionAfter: (word, w, mu0) =>
      `After "${word}" → (+${w} words · μ₀=${mu0})`,
    // Narrative arcs (Dispersion)
    dispHeaderTitle: (count) => `Narrative arcs · Books (${count}/10):`,
    dispCorpusHits: (hits, total) =>
      `Showing ${hits.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')} books in the corpus, the ones with hits for the search.`,
    dispCorpusNoHits: (total) =>
      `None of the ${total.toLocaleString('en-GB')} books in the corpus has hits for the search.`,
    dispHeaderSub:
      'Narrative arc across the text – select 1–10 books from the corpus or click "📈 Arc" in Concordance',
    dispFilterPlaceholder: 'Filter title/author or dhlabid…',
    dispAddIdBtn: '+ Add ID',
    dispKeepFirstBtn: 'Keep first only',
    dispAxisLabel: 'Text axis:',
    dispAxisBins: (bins) => `Relative position (0–100% in ${bins} bins)`,
    dispAxisWindow: (win) => `Fixed text windows (${win} words)`,
    dispPartsLabel: 'Bins:',
    dispPartsOption: (n) => `${n} bins`,
    dispWordsPerWinLabel: 'Words/win:',
    dispMultiBooksLabel: 'Multiple books:',
    dispMultiConcat: 'Sequential (authorship / timeline)',
    dispMultiStack: 'Stacked (one arc per book)',
    dispMultiSum: 'Superimposed (combined 0–100% profile)',
    dispMetricLabel: 'Metric:',
    dispMetricPer1k: 'Per 1,000 words',
    dispMetricRaw: 'Raw matches per segment',
    dispSmooth1: 'None (1)',
    dispSmooth3: '±1 bin (3)',
    dispSmooth5: '±2 bins (5)',
    dispSmooth9: '±4 bins (9)',
    dispSmooth15: 'Broad arc (±7)',
    dispLoading: 'Computing narrative arc across the text…',
    dispHoverSegment: (seg, total, pct) =>
      `Segment ${seg} / ${total} (${pct}% through text):`,
    dispPer1kUnit: 'per 1k words',
    dispRawLabel: 'raw',
    dispHoverHint:
      'Hover over the narrative arc to inspect density across the text.',
    dispViewArc: 'Arc',
    dispViewFano: 'Fano: book',
    fanoTitle: 'Fano curve',
    fanoXLabel: 'words per chunk (log) →',
    fanoYLabel: 'Fano: variance / mean (log) →',
    fanoPoissonLabel: 'random (1)',
    fanoMedianLabel: 'typical word',
    fanoMedianPointTitle: (size, fano, word) =>
      `Median with chunks of ${size.toLocaleString('en-GB')} words: Fano ${fano}` + (word ? `. Closest to the median here: "${word}"` : ''),
    fanoTypicalTitle: (word, rank, count, types) =>
      `The line is the median Fano of the book's ${types.toLocaleString('en-GB')} word types with at least 20 occurrences, computed for each chunk size. ` +
      `Each word type counts once, whatever its frequency. The word that follows the line best is "${word}" ` +
      `(${count.toLocaleString('en-GB')} occurrences, rank ${rank.toLocaleString('en-GB')} by frequency in the book).`,
    fanoLoading: 'Fetching word bags per chunk …',
    fanoTooShort: 'Some books are too short for a Fano curve (needs at least 8 chunks of 300 words).',
    fanoMaxBooks: (n) => `Showing the first ${n} books.`,
    fanoPointTitle: (word, size, fano, hits) =>
      `${word}: Fano ${fano} with chunks of ${size.toLocaleString('en-GB')} words (${hits.toLocaleString('en-GB')} hits in the book)`,
    fanoGuideTitle: 'How to read the Fano chart',
    fanoGuideIntro:
      'Fano looks for signal against noise. The chart answers two questions: do the hits come in clumps, and if so, how long are the clumps, in words? ' +
      'The arc shows where in the book a word occurs; Fano shows how it comes, spread out or in clumps.',
    fanoGuideSections: [
      {
        title: 'The three references',
        items: [
          'Dashed line at 1: pure noise. The hits are scattered at random, independently of each other.',
          'Grey band and "typical word": the book\'s own background texture. Almost every word in real text clumps a little, so compare the search word with the band, not with 1.',
          'The search word\'s curve: the signal.',
        ],
      },
      {
        title: 'Height: how strongly the word clumps',
        items: [
          'Fano can be read roughly as how many hits come together. A curve at 5 means the hits come in groups of about five.',
          'Inside the band the word behaves like grammar. Above the band there is something thematic or episodic about it.',
        ],
      },
      {
        title: 'Shape: how long the clumps are',
        items: [
          'Flat at 1: no structure, the word is evenly spread at every scale.',
          'Rises and levels off: episodes. Where the curve levels off, the chunks have grown larger than the episodes, so the bend shows roughly how long they are.',
          'Rises and falls again: episodes of a certain length, spread evenly enough through the book that large chunks even them out.',
          'Keeps rising: a trend through the book, for example a word that belongs to one part or grows more common towards the end. Look at the arc.',
          'Below 1: the hits come more evenly than chance, in a steady rhythm.',
        ],
      },
      {
        title: 'When the chart cannot be read',
        items: [
          'Few hits: with fewer than 20–30 hits the curve is mostly noise. The number of hits shows when you hover over a point.',
          'Large chunks: on the right of the chart there are few chunks (down to 8), so values can jump without meaning anything. Read the shape on the left and in the middle with most confidence.',
          'Fano does not say where in the book the clumps are, only that they exist and how large they are.',
        ],
      },
    ],
    fanoNote: (baseChunk, minCount) =>
      `The book is split into chunks of ${baseChunk} words, and neighbouring chunks are joined into larger ones. Fano is the variance divided by the mean of the hits per chunk: ` +
      '1 means random spread, higher means the word clumps. The grey band is the middle half of the book\'s own words ' +
      `(with at least ${minCount} occurrences), and the grey line is their median, computed for each chunk size. The word that follows it best is shown by the line; hover the line for its frequency and rank. ` +
      'A curve that rises and flattens shows episodes of that length; one that keeps rising shows a trend through the book; below 1 means an even rhythm.',
    dispEmptyHint:
      'Select a book above (or click "📈 Arc" on a line in Concordance) to view its narrative arc across the text.',
    // CorpusBuilder
    corpusModalTitle: 'Define corpus',
    uploadFileTitle: 'Upload corpus file (.xlsx or .csv)',
    uploadFileSub: 'Converts dhlabid or urn column into a Roaring bitmap, or loads a saved Roaring token (.token.json / .txt)',
    chooseFileBtn: 'Choose file…',
    readingBtn: 'Reading…',
    corpusNameLabel: 'Corpus name (saved automatically under "My corpora")',
    corpusNamePlaceholder:
      'e.g. Shipwrecks, Ibsen plays, or 1990s dissertations',
    textFilterLabel:
      'Restrict by text search expression (word, proximity, or phrase)',
    fromYear: 'From year',
    toYear: 'To year',
    yearPlaceholderFrom: 'All (e.g. 1650 / 1800)',
    yearPlaceholderTo: 'All (e.g. 1850 / 2026)',
    langLabel: 'Language',
    allLangs: 'All languages',
    formLabel: 'Literary form',
    allForms: 'All forms',
    authorLabel: 'Author (starts with)',
    subjectLabel: 'Subject (starts with)',
    ddcLabel: 'Dewey / DDC (starts with)',
    ddcPlaceholder: '641 (food) / 839.82 / 948.1',
    pasteIdsLabel: 'Or paste dhlabid / URN or a Roaring token directly (optional)',
    copyTokenBtn: 'Copy Roaring token',
    downloadTokenBtn: 'Download token',
    toggleSeriesHint: 'Click to hide or show the line',
    trendStatsToggle: 'Show numbers for each expression (hits, documents, time)',
    cachedMs: 'cached',
    cacheToggleOn: 'Cache on',
    cacheToggleOff: 'Cache off',
    cacheToggleHint:
      'With the cache on, answers to searches you have already run in this session appear at once. Turn it off to fetch every answer from the server again, for example to measure response times.',
    zoomDragHint: 'Drag across the chart to zoom in on a period. Pinch with two fingers (or on the trackpad) to zoom in and out.',
    zoomResetHint: 'Drag or pinch to zoom (on touch screens one finger moves the period), double-click or double-tap for the full period',
    zoomShowing: 'Showing',
    zoomResetBtn: (from, to) => `Full period (${from}–${to})`,
    trendViewLabel: 'View',
    viewLines: 'Lines',
    viewHeatmap: 'Heatmap',
    viewCircles: 'Circles',
    viewBreadth: 'Breadth and depth',
    breadthXLabel: 'Coverage: share of books with a hit (log) →',
    breadthYLabel: 'Intensity: hits per book with a hit (log) →',
    breadthYLabelNorm: 'Intensity: hits per million words in books with a hit (log) →',
    breadthRandomLabel: 'random spread',
    breadthIsoLabel: (lambda) => `${lambda} hits/book`,
    breadthIsoLabelPpm: (ppm) => `${ppm} per mill.`,
    breadthNormLabel: 'Adjust for book length',
    breadthSpeedLabel: 'Speed: how far the word moves per decade (1 = tenfold)',
    breadthSpeedTitle: (word, from, to, speed) => `${word}, ${from}–${to}: ${speed} per decade`,
    breadthBinLabel: 'Period',
    breadthBinAuto: (years) => `Automatic (${years} years)`,
    breadthBinYears: (years) => `${years} years`,
    breadthHoverStats: (coverage, intensity, ppm, clumping) => [
      `coverage ${coverage} %, intensity ${intensity} hits/book`,
      `${ppm} per million words, clumping ${clumping}×`,
    ],
    breadthNote: (years, minDocs, normalize) =>
      `Each point is ${years === 1 ? 'one year' : `${years} years`} (only periods with at least ${minDocs} books with a hit); open ring = first, large dot = last. ` +
      'Across: the word reaches more books. Up: it is used more in the books it is in. ' +
      'Long segments mean large change, not long time; a dashed segment skips periods with too few books. ' +
      (normalize
        ? 'Intensity is divided by the mean book length of the period, so diagonals show equal frequency per million words. ' +
          'Hover over a point for numbers and clumping.'
        : 'Diagonals: equal hits per book in the corpus (not adjusted for book length). ' +
          'Dashed curve: random spread; the higher above it, the more the word clumps. ' +
          'Hover over a point for numbers.'),
    rowSortLabel: 'Order',
    rowSortInput: 'As entered',
    rowSortPeak: 'By centre of gravity in time',
    rowSortTotal: 'By hits',
    rowScaleLabel: 'Scale',
    rowScaleRow: 'Each word on its own',
    rowScaleShared: 'Shared',
    noBooksLabel: 'no books',
    showCentreLabel: 'Centre of gravity',
    circleSizeLabel: 'Circle size',
    metricLabel: 'Measure',
    moreOptionsBtn: 'More options',
    downloadMenuBtn: 'Download',
    doctypeBadge: (d) => (d === 'digavis' ? 'Newspapers' : d),
    doctypeChoiceLabel: 'Search in',
    doctypeName: (d) => ({ digibok: 'Books', digavis: 'Newspapers' })[d] ?? d,
    doctypeAll: 'Books and newspapers',
    doctypeAllShort: 'Both',
    wholeCollectionOf: (d) => ({ digibok: 'All books', digavis: 'All newspapers' })[d] ?? `All: ${d}`,
    compareBtn: 'Compare corpora',
    compareTitle: 'Compare corpora',
    compareHint: (max) =>
      `Tick 2–${max} corpora. Counts and Trends run the search in each of them so you can see them side by side, books against newspapers too.`,
    compareApply: (n) => (n < 2 ? 'Choose at least 2 corpora' : `Compare ${n} corpora`),
    compareStop: 'End comparison',
    compareCutLabel: 'Limit all to years (and)',
    compareCutFrom: 'From year',
    compareCutTo: 'To year',
    compareCutClear: 'Clear',
    compareCutHint: 'Each corpus is cut to the documents from these years before comparing. Empty fields: no limit.',
    compareMergeLabel: 'Merge into a new corpus',
    compareMergeOp: { and: 'Intersection (and)', or: 'Union (or)', minus: 'First minus the rest (not)' },
    compareMergeHint: {
      and: 'The documents that are in all the ticked corpora',
      or: 'The documents that are in at least one of the corpora',
      minus: 'The documents in the first corpus you ticked, without those in the others',
    },
    compareMergeJoin: { and: 'and', or: 'or', minus: 'minus' },
    compareMergeBusy: 'Building the corpus …',
    compareMergeEmpty: 'The result was empty, so nothing was saved.',
    compareMergeNoCommon: 'Books and newspapers have no documents in common, so the intersection is empty.',
    compareMerged: (label, size) => `Saved "${label}" (${size.toLocaleString('en-GB')} documents) in My corpora.`,
    serverBusy: (s) => `Many people are using the service right now. Trying again in ${s} s …`,
    serverWarming: 'The corpus engine is warming up after a restart. The search runs when it is ready …',
    compareActiveLabel: (n) => `Comparing ${n} corpora`,
    compareOnlyTabs: 'applies to Counts and Trends',
    compareExprCol: 'Expression',
    compareCorpusCol: 'Corpus',
    compareHitsCol: 'Hits',
    compareDocsCol: 'Documents with hits',
    compareCoverageCol: 'Coverage',
    comparePpmCol: 'Per million words',
    compareCountNote:
      "Coverage and per million words are computed from each corpus's own documents and words, so corpora of different size and type can be compared directly. The bar shows per million words relative to the highest corpus for the expression.",
    fromDate: 'From (year or date)',
    toDate: 'To (year or date)',
    datePlaceholderFrom: '1990 or 1990-05-01',
    datePlaceholderTo: '1990 or 1990-05-31',
    badDateInput: (s) => `Cannot read “${s}”. Give a year (1990) or a date (1990-05-17, 17.05.1990 or 19900517).`,
    newspaperLabel: 'Newspaper (starts with)',
    namedPeriodLabel: 'Period each year',
    weekdayLabel: 'Weekday',
    weekdayChoice: (w) =>
      ({
        '': 'Every day',
        '1-5': 'Weekdays (Mon–Fri)',
        '6-7': 'Weekend (Sat–Sun)',
        '1': 'Monday',
        '2': 'Tuesday',
        '3': 'Wednesday',
        '4': 'Thursday',
        '5': 'Friday',
        '6': 'Saturday',
        '7': 'Sunday',
      })[w] ?? w,
    namedPeriodHint: 'Repeated for every year from From to To.',
    noNamedPeriod: 'Whole year',
    periodName: (p) =>
      ({
        easter: 'Easter (Palm Sunday–Easter Monday)',
        whitsun: 'Whitsun (Saturday–Whit Monday)',
        may17: '17 May (16–18 May)',
        summer: 'Summer holiday (weeks 28–30)',
        christmas: 'Christmas (24–31 December)',
        newyear: 'New Year (31 Dec–2 Jan)',
      })[p] ?? p,
    periodNeedsYears: 'Give the years the period repeats over in From and To, for example 1950 and 2000.',
    periodsTextLabel: 'More periods (separate with ; or new lines)',
    periodsCount: (n) => `${n} ${n === 1 ? 'period' : 'periods'}`,
    tooManyPeriods: (n, max) => `${n} periods are too many for one corpus (at most ${max}). Split the years.`,
    corpusDoctypeMismatch: (c, s) => `The corpus was built for ${c}, but you are searching ${s}. Hits outside ${s} are not counted.`,
    menuPng: 'Image (PNG)',
    menuSvg: 'Vector graphics (SVG)',
    menuExcel: 'Spreadsheet (Excel)',
    showCentreHint:
      'Vertical tick: the year where the word’s use balances. Horizontal bar: spread (standard deviation) in years on each side.',
    centreSummary: (year, spread) => `centre ${year} ± ${spread} yrs`,
    deleteCorpusBtn: 'Delete corpus',
    importedTokenLabel: 'Imported token',
    unknownUrnsNote: 'URNs not in the collection',
    cancelBtn: 'Cancel',
    applyCorpusBtn: 'Apply corpus',
    buildingCorpusBtn: 'Building…',
    helpTitle: 'About DHLAB Corpus Engine',
    helpIntro:
      'Searches the National Library of Norway’s digitized book collection (713,913 books and 38.5 billion words). All counts and trends are computed exactly without sampling using Roaring bitmaps and arena indices.',
    helpSec1Title: '1. Building and using corpora ("corpus in your pocket")',
    helpSec1Desc:
      'Click "Define corpus…" at the top to restrict which books are searched (from Excel/CSV with dhlabid/urn, catalogue metadata, or a text query). Your corpora are saved in the browser under "My corpora ▾".',
    helpSec2Title: '2. Query syntax (click an example to try it)',
    helpSec3Title: '3. FTS5 and Elastic syntax',
    helpSec3Desc:
      'Also supports FTS5 expressions (from notebooks) and Elastic proximity. Dialects cannot be mixed within the same query:',
    helpSec4Title: '4. Metrics in Trends and Counts',
    helpCopyright:
      'Concordances respect copyright limits: max 25 words per snippet (clipped at paragraph), max 2,000 lines, and max 10% of any book.',
  },
};

/** Size of each document collection, for the «whole collection» label and coverage. */
export const COLLECTION_SIZES: Record<string, { docs: number; billionTokens: number }> = {
  digibok: { docs: 713913, billionTokens: 38.5 },
  digavis: { docs: 5259070, billionTokens: 134 },
};

/**
 * Document counts from /health `doctypes`, which also covers types the app has no fixed size for. Word totals are
 * not in /health, so those stay fixed.
 */
export function setCollectionDocs(counts: { doctype: string; docs?: number }[]): void {
  for (const { doctype, docs } of counts) {
    if (typeof docs !== 'number' || docs <= 0) continue;
    COLLECTION_SIZES[doctype] = { docs, billionTokens: COLLECTION_SIZES[doctype]?.billionTokens ?? 0 };
  }
}

export function collectionDocs(doctype: string[]): number {
  return doctype.reduce((n, d) => n + (COLLECTION_SIZES[d]?.docs ?? 0), 0) || COLLECTION_SIZES.digibok.docs;
}

type Swap = [RegExp, string];

/** A whole word, not part of a longer word (works for æ, ø, å). */
const w = (word: string, flags = 'gu') => new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, flags);

function nounSwaps(lang: UiLang, doctype: string[]): Swap[] {
  const news = doctype.length === 1 && doctype[0] === 'digavis';
  const size = doctype.length === 1 ? COLLECTION_SIZES[doctype[0]] : undefined;
  const docs = collectionDocs(doctype);
  const tokens = size?.billionTokens ?? doctype.reduce((n, d) => n + (COLLECTION_SIZES[d]?.billionTokens ?? 0), 0);
  if (lang === 'nn') {
    const [sg, def, pl, plDef, coll] = news
      ? ['avis', 'avisa', 'aviser', 'avisene', 'avissamlinga']
      : ['dokument', 'dokumentet', 'dokument', 'dokumenta', 'samlinga'];
    const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
    return [
      [w('boksamlinga'), coll], [w('Boksamlinga'), cap(coll)],
      [w('bøkene'), plDef], [w('Bøkene'), cap(plDef)],
      [w('bøker'), pl], [w('Bøker'), cap(pl)],
      [w('boka'), def], [w('Boka'), cap(def)],
      [w('bok'), sg], [w('Bok'), cap(sg)],
      [/713 913/g, docs.toLocaleString('nb-NO')],
      ...(tokens > 0 ? [[/38,5 (mrd\.|milliardar)/g, `${tokens.toLocaleString('nb-NO')} $1`] as Swap] : []),
    ];
  }
  if (lang === 'no') {
    const [sg, def, defGen, pl, plDef, coll] = news
      ? ['avis', 'avisa', 'avisas', 'aviser', 'avisene', 'avissamlingen']
      : ['dokument', 'dokumentet', 'dokumentets', 'dokumenter', 'dokumentene', 'samlingen'];
    const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
    return [
      [w('boksamlingen'), coll], [w('Boksamlingen'), cap(coll)],
      [w('bøkene'), plDef], [w('Bøkene'), cap(plDef)],
      [w('bøker'), pl], [w('Bøker'), cap(pl)],
      [w('bokas'), defGen], [w('boka'), def], [w('Boka'), cap(def)], [w('boken'), def],
      [w('bok'), sg], [w('Bok'), cap(sg)],
      [/713 913/g, docs.toLocaleString('nb-NO')],
      ...(tokens > 0 ? [[/38,5 (mrd\.|milliarder)/g, `${tokens.toLocaleString('nb-NO')} $1`] as Swap] : []),
    ];
  }
  const [sg, pl] = news ? ['newspaper', 'newspapers'] : ['document', 'documents'];
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  return [
    [w('books'), pl], [w('Books'), cap(pl)],
    [w('book'), sg], [w('Book'), cap(sg)],
    [/713,913/g, docs.toLocaleString('en-GB')],
    ...(tokens > 0 ? [[/38\.5( billion|B)/g, `${tokens.toLocaleString('en-GB')}$1`] as Swap] : []),
  ];
}

/**
 * The UI strings with «bok/bøker» swapped for the collection being searched: «avis/aviser» on a newspaper
 * instance, «dokument/dokumenter» when several document types are searched. Books leave the strings as they are.
 */
/** Strings that name the document types themselves, and so must not be swapped. */
const KEEP_KEYS = new Set([
  'doctypeName',
  'doctypeAll',
  'doctypeAllShort',
  'doctypeChoiceLabel',
  'corpusDoctypeMismatch',
  'wholeCollectionOf',
  'compareHint',
]);

export function adaptStrings(t: UiStrings, lang: UiLang, doctype: string[]): UiStrings {
  if (doctype.length === 1 && doctype[0] === 'digibok') return t;
  const swaps = nounSwaps(lang, doctype);
  const swap = (text: string) => swaps.reduce((acc, [re, to]) => acc.replace(re, to), text);
  const map = (v: unknown): unknown => {
    if (typeof v === 'string') return swap(v);
    if (typeof v === 'function') {
      return (...args: unknown[]) => map((v as (...a: unknown[]) => unknown)(...args));
    }
    if (Array.isArray(v)) return v.map(map);
    if (v && typeof v === 'object') {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, KEEP_KEYS.has(k) ? x : map(x)])
      );
    }
    return v;
  };
  return map(t) as UiStrings;
}
