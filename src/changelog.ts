import { UiLang } from './i18n';

declare global {
  const __APP_BUILD_ID__: string;
}

export const CURRENT_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

export interface ChangelogRelease {
  version: string;
  date: string;
  /** Nynorsk is optional: a release without it shows the Bokmål text. */
  title: Record<'no' | 'en', string> & Partial<Record<UiLang, string>>;
  items: Record<'no' | 'en', string[]> & Partial<Record<UiLang, string[]>>;
}

/**
 * Øk `CURRENT_CHANGELOG_VERSION` (og legg til et nytt innslag øverst i `CHANGELOG_RELEASES`)
 * når du vil at alle brukere skal få en «ulest nyhet»-prikk på «Nyheter»-knappen i toppfeltet.
 */
export const CURRENT_CHANGELOG_VERSION = '2026-12-12.18';

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '2026-12-12.18',
    date: '2026-12-12',
    title: { no: 'Appen på nynorsk', nn: 'Appen på nynorsk', en: 'The app in Nynorsk' },
    items: {
      no: [
        'Velg NNO under globusen i topplinja for å bruke appen på nynorsk. Eldre nyheter står fortsatt på bokmål.',
        'Nordsamisk (SME) kommer når en ordliste er lest av samiske fagfolk.',
      ],
      nn: [
        'Vel NNO under globusen i topplinja for å bruke appen på nynorsk. Eldre nyheiter står framleis på bokmål.',
        'Nordsamisk (SME) kjem når ei ordliste er lesen av samiske fagfolk.',
      ],
      en: [
        'Pick NNO under the globe in the top bar to use the app in Nynorsk. Older news stays in Bokmål.',
        'North Sámi (SME) will follow once a word list has been read by Sámi specialists.',
      ],
    },
  },
  {
    version: '2026-12-12.17',
    date: '2026-12-12',
    title: { no: 'Dokumenter i klynger', en: 'Documents in clusters' },
    items: {
      no: [
        'Dokumenter kan vises som klynger: dokumentene med treff grupperes etter hvor ofte de bruker de sterkeste kollokatene til uttrykket, slik at ulike bruk av ordet skilles fra hverandre. Hver klynge viser ordene som kjennetegner den og et utvalg forsider, og kan gjøres til et korpus.',
        'Antall klynger velges under valgknappen; et nytt antall regnes ut i nettleseren med en gang.',
        'Forsidene i hver klynge er klyngens mest typiske dokumenter, de som ligger nærmest midtpunktet. Typiskheten, et tall mellom 0 og 1, står uthevet under hver forside.',
      ],
      en: [
        "Documents can show as clusters: the documents with hits are grouped by how often they use the expression's strongest collocates, so different uses of the word come apart. Each cluster shows the words that mark it and a sample of covers, and can be made into a corpus.",
        'The number of clusters is set under the options button; a new number is computed in the browser at once.',
        "The covers in each cluster are its most typical documents, those closest to its centre. The typicality, a number between 0 and 1, stands out under each cover.",
      ],
    },
  },
  {
    version: '2026-12-12.16',
    date: '2026-12-12',
    title: { no: 'Fliser er den eneste visningen', en: 'Tiles are the only layout' },
    items: {
      no: [
        'Bryteren «Fliser» er borte fra innstillingene. Alt nås fra visningsflisen, valgknappen ved siden av den, brikkene i søkefeltet og topplinja.',
      ],
      en: [
        'The «Tiles» switch is gone from the settings. Everything is reached from the view tile, the options button beside it, the chips in the search field and the top bar.',
      ],
    },
  },
  {
    version: '2026-12-12.15',
    date: '2026-12-12',
    title: { no: 'Lag korpus fra Dokumenter', en: 'Make a corpus from Documents' },
    items: {
      no: [
        '«Lag korpus av alle treff» i Dokumenter gjør alle dokumentene med treff på uttrykket til et korpus, også om det er titusener.',
        'Du kan også velge enkeltdokumenter: en avkrysning i lista eller en sirkel på forsiden. Valgene blir stående når du trekker et nytt utvalg eller søker på noe annet, og «Lag korpus av … valgte» gjør dem til et korpus.',
        'Korpuset tas i bruk med en gang og lagres under «Mine korpus», klart for sammenligning. Et korpus bygd på «diktatur» kan for eksempel vise om «demokrati» er hyppigere der enn i hele samlingen.',
      ],
      en: [
        '«Make a corpus of all hits» in Documents turns every document with a hit for the expression into a corpus, even tens of thousands.',
        'You can also pick single documents: a checkbox in the list or a circle on the cover. Picks stay as you draw a new sample or search for something else, and «Make a corpus of … picked» turns them into a corpus.',
        'The corpus is used at once and saved under "My corpora", ready for comparison. A corpus built on «diktatur», for instance, can show whether «demokrati» is more frequent there than in the whole collection.',
      ],
    },
  },
  {
    version: '2026-12-12.14',
    date: '2026-12-12',
    title: { no: 'Dokumenter med forsider', en: 'Documents with covers' },
    items: {
      no: [
        'Dokumentvisningen kan vise forsider i et rutenett i stedet for en liste: bokomslaget, eller førstesiden for aviser, hentet fra Nettbiblioteket. Under hver forside står tittel og år, og mer kommer fram når du holder over eller går til den med tastaturet. Velg «Liste» eller «Forsider» i valgboksen. Lista er standard.',
      ],
      en: [
        'The documents view can show covers in a grid instead of a list: the book cover, or the first page for newspapers, from Nettbiblioteket. Title and year sit under each cover, and more shows on hover or keyboard focus. Choose «List» or «Covers» in the options box. The list is the default.',
      ],
    },
  },
  {
    version: '2026-12-12.13',
    date: '2026-12-12',
    title: { no: 'Last opp korpus fra søkefeltet', en: 'Upload a corpus from the search field' },
    items: {
      no: [
        '+ i søkefeltet laster opp et korpus: en liste med dhlabid eller URN (.xlsx, .csv, .txt) eller et lagret token. Korpuset tas i bruk med en gang og lagres under «Mine korpus».',
        'Trendene tegnes uten fyll når mer enn fire linjer vises, så flatene ikke blir grumsete. Valget står i valgboksen og kan slås av. Skjuler du linjer i forklaringen, kommer fyllet tilbake.',
      ],
      en: [
        '+ in the search field uploads a corpus: a list of dhlabid or URN (.xlsx, .csv, .txt) or a saved token. The corpus is used at once and kept under "My corpora".',
        'Trends are drawn without fill when more than four lines are shown, so the areas do not turn muddy. The option is in the options box and can be turned off. Hide lines in the key and the fill comes back.',
      ],
    },
  },
  {
    version: '2026-12-12.12',
    date: '2026-12-12',
    title: { no: 'Trendlinjene får mer tyngde', en: 'Trend lines get more weight' },
    items: {
      no: [
        'Trendlinjene tegnes nå med 4 px tykkelse, 75 % dekkevne og en lett flate under linja. Flaten viser størrelsen fra null, og linjene ses gjennom hverandre der de krysser. Har du stilt på dette selv, beholdes dine valg. «Nullstill» går tilbake til de nye standardverdiene.',
      ],
      en: [
        'Trend lines are now drawn 4 px wide at 75 % opacity with a light fill under the line. The fill shows magnitude from zero, and lines show through each other where they cross. If you have set these yourself, your choices are kept. «Reset» goes back to the new defaults.',
      ],
    },
  },
  {
    version: '2026-12-12.11',
    date: '2026-12-12',
    title: { no: 'En smal topplinje', en: 'A slim top bar' },
    items: {
      no: [
        'Topplinja er én linje med logo, belastning, språk og et tannhjul for innstillingene. Den står fast på alle skjermer.',
        'Belastningen på serveren er en knapp: et trykk viser svartid, andre søk som pågår, søk i kø og kall siste minutt. Den står bare i topplinja, ikke i søkefeltet.',
        'Språkvelgeren (globusen) viser NOB og ENG. Nynorsk og nordsamisk er lagt inn som kommende språk.',
        'Søkefeltet har ikke lenger knappen for å vise eller skjule topplinja.',
        'Standardprofilen er nå Fersken 20 med topplinja i samme farge som bakgrunnen, så den går i ett med siden. Aubergine-topplinja kan fortsatt velges under tannhjulet.',
      ],
      en: [
        'The top bar is one line with the logo, the load, language and a gear for the settings. It stays on every screen.',
        'The load on the server is a button: one tap shows response time, other searches running, searches in the queue and calls in the last minute. It is only in the top bar, not in the search field.',
        'The language menu (the globe) shows NOB and ENG. Nynorsk and North Sámi are listed as coming.',
        'The search field no longer has the button that showed or hid the top bar.',
        'The default profile is now Peach 20 with the top bar in the background colour, so it blends with the page. The Aubergine top bar can still be chosen under the gear.',
      ],
    },
  },
  {
    version: '2026-12-12.10',
    date: '2026-12-12',
    title: { no: 'Alle trendvalg på ett sted, og topplinja blir på mobil', en: 'All trend options in one place, and the top bar stays on phones' },
    items: {
      no: [
        'I valgboksen for trendene står linjetykkelse, gjennomsiktighet og fyll rett under de andre valgene. Knappen «Flere valg» trengs ikke lenger der.',
        'På mobil blir topplinja stående etter et søk, som vei inn til innstillinger og informasjon. På større skjermer viker den fortsatt for resultatene.',
      ],
      en: [
        'In the trend options box, line width, transparency and fill sit right under the other options. The «More options» button is no longer needed there.',
        'On phones the top bar stays after a search, as the way in to settings and information. On larger screens it still steps aside for the results.',
      ],
    },
  },
  {
    version: '2026-12-12.9',
    date: '2026-12-12',
    title: { no: 'Søkefeltet står stille når du holder over trendgrafen', en: 'The search field stays put when you hover the trend chart' },
    items: {
      no: [
        'Plassen til tallene under trendgrafen er satt av på forhånd, så ingenting flytter seg når tallene dukker opp ved hover.',
      ],
      en: [
        'The room for the numbers under the trend chart is set aside in advance, so nothing moves when they appear on hover.',
      ],
    },
  },
  {
    version: '2026-12-12.8',
    date: '2026-12-12',
    title: { no: 'Valg og korpus åpner i egne bokser med ×', en: 'Options and corpus open in boxes with ×' },
    items: {
      no: [
        'Valgene for visningen åpner i en boks som legger seg over resultatene, så du ser dem endre seg mens du stiller. Korpus, vindu og innstillinger åpner på samme måte. Alle boksene har en × i høyre hjørne og lukkes også med Escape, og knappen som åpnet dem, lukker dem igjen.',
      ],
      en: [
        'The options for the view open in a box over the results, so you see them change as you adjust. Corpus, window and settings open the same way. Every box has a × in the top right corner and also closes with Escape, and the button that opened it closes it again.',
      ],
    },
  },
  {
    version: '2026-12-12.7',
    date: '2026-12-12',
    title: { no: 'Valgene åpnes fra panelet', en: 'Options open from the panel' },
    items: {
      no: [
        'Ved siden av visningsflisen står en knapp med skyveknapper. Den åpner og lukker valgene for visningen du ser på, for eksempel målestokk og utjevning i trendene eller antall linjer i konkordansen. Valget huskes når du bytter visning. Panelknappen i søkefeltet viser nå bare topplinja.',
      ],
      en: [
        'Next to the view tile is a button with sliders. It opens and closes the options for the view in front of you, such as scale and smoothing in trends or the number of lines in the concordance. It stays open or closed as you change views. The panel button in the search field now only shows the top bar.',
      ],
    },
  },
  {
    version: '2026-12-12.6',
    date: '2026-12-12',
    title: { no: 'Visningsflisen står i panelets egen topprad', en: 'The view tile sits in the panel\'s own top row' },
    items: {
      no: [
        'Flisen for å bytte visning står nå først på panelets øverste linje, sammen med overskriften, forklaringen eller infolinja, og tar ikke en egen rad. Statuslinja under søk legger seg i høyre hjørne, så flisen kan brukes mens det søkes.',
      ],
      en: [
        'The tile for changing views now leads the panel\'s top line, next to its heading, key or info line, instead of taking a row of its own. The status line during a search sits in the right corner, so the tile can be used while searching.',
      ],
    },
  },
  {
    version: '2026-12-12.5',
    date: '2026-12-12',
    title: { no: 'Bytt visning på selve panelet', en: 'Change view on the panel itself' },
    items: {
      no: [
        'Fanelista til venstre er borte i fliser-visningen. Øverst til venstre i panelet står en flis med navnet på visningen, for eksempel «📈 Trender ▾». Trykk på den for å bytte til telling, konkordans, kollokasjoner, narrative buer eller dokumenter. Panelet får hele bredden.',
      ],
      en: [
        'The tab list on the left is gone in the tile view. At the top left of the panel a tile names the view, for example "📈 Trends ▾". Tap it to switch to counts, concordance, collocations, narrative arcs or documents. The panel gets the full width.',
      ],
    },
  },
  {
    version: '2026-12-12.4',
    date: '2026-12-12',
    title: { no: 'Søkefeltet står stille under søk', en: 'The search field stands still while searching' },
    items: {
      no: [
        'Mens et søk kjører, holder resultatflaten høyden sin, og statuslinja legger seg oppå innholdet i stedet for å skyve det ned. Søkefeltet flytter seg derfor ikke mens svaret tegnes, bare én gang til slutt hvis det nye resultatet er kortere.',
      ],
      en: [
        'While a search runs, the results area keeps its height, and the status line floats over the content instead of pushing it down. The search field therefore stays put while the answer is drawn, and moves at most once at the end if the new result is shorter.',
      ],
    },
  },
  {
    version: '2026-12-12.3',
    date: '2026-12-12',
    title: { no: 'Søkefeltet følger visualiseringen', en: 'The search field follows the visualization' },
    items: {
      no: [
        'Etter et søk legger søkepanelet seg rett under visualiseringen. Er innholdet langt, blir panelet liggende nederst på skjermen mens innholdet ruller forbi.',
        'På mobil og nettbrett flytter dra med én finger perioden når trendgrafen er zoomet inn. Med hele perioden synlig velger dra en periode, som før.',
      ],
      en: [
        'After a search the search panel sits right under the visualization. When the content is long, the panel stays at the bottom of the screen while the content scrolls past.',
        'On phones and tablets, dragging with one finger moves the period when the trend chart is zoomed in. With the whole period shown, dragging picks a period, as before.',
      ],
    },
  },
  {
    version: '2026-12-12.2',
    date: '2026-12-12',
    title: { no: 'Lesbare trendgrafer på mobil', en: 'Readable trend charts on phones' },
    items: {
      no: [
        'På mobil tegnes trendgrafen i skjermens egen bredde: aksetallene er nesten like store som vanlig tekst, grafen er høyere, og det er færre årstall langs aksen, så de ikke kolliderer.',
      ],
      en: [
        'On phones the trend chart is drawn at the screen\'s own width: the axis numbers are nearly as large as ordinary text, the chart is taller, and there are fewer years along the axis so they do not collide.',
      ],
    },
  },
  {
    version: '2026-12-12.1',
    date: '2026-12-12',
    title: { no: 'Mer plass til trendgrafen', en: 'More room for the trend chart' },
    items: {
      no: [
        'Forklaringsteksten under trendgrafen er borte, og fliser-visningen har smalere marger, så grafen får nesten hele bredden på mobil.',
        'Kniping i trendgrafen skal nå virke på telefon og nettbrett: nettleseren tar ikke lenger over når to fingre lander.',
        'Søkepila står uten ring.',
        'Startsiden spør nå «Hvilke ord vil du se på?».',
      ],
      en: [
        'The explanation under the trend chart is gone, and the tile view has narrower margins, so the chart gets nearly the full width on phones.',
        'Pinching the trend chart should now work on phones and tablets: the browser no longer takes over when two fingers land.',
        'The search arrow has no ring.',
        'The start page now asks "Which words would you like to look at?".',
      ],
    },
  },
  {
    version: '2026-12-11.11',
    date: '2026-12-11',
    title: { no: 'Knip for å zoome i trendene', en: 'Pinch to zoom in trends' },
    items: {
      no: [
        'Trendgrafen kan zoomes med to fingre på mobil og nettbrett: spre fingrene for å zoome inn, knip for å zoome ut, og flytt begge sidelengs for å bla i tid. Dobbelttrykk viser hele perioden. På laptop virker kniping på styreflata også. Dra med én finger eller med musa velger en periode, som før.',
        'Søkepanelet har en liten prikk som viser lasten på serveren, som statusmerket: gul når søk står i kø, med antall søk andre har gående.',
      ],
      en: [
        'The trend chart zooms with two fingers on phones and tablets: spread to zoom in, pinch to zoom out, and move both sideways to move in time. Double-tap shows the whole period. On a laptop, pinching on the trackpad works too. Dragging with one finger or the mouse picks a period, as before.',
        'The search panel has a small dot for the load on the server, like the status badge: amber when searches are queued, with the number of searches others have running.',
      ],
    },
  },
  {
    version: '2026-12-11.10',
    date: '2026-12-11',
    title: { no: 'Fliser er nå standard', en: 'Tiles are now the default' },
    items: {
      no: [
        'Appen åpner nå i fliser-visningen: søkefeltet midt på siden, og nederst etter første søk. Vil du ha den gamle visningen, slår du av «Fliser» under Innstillinger. Valget huskes.',
        'Knappen nederst til venstre i søkepanelet viser eller skjuler topplinja og fanene. Den ser ut som et vindu med en stripe øverst. Stripen er fylt når de vises.',
      ],
      en: [
        'The app now opens in the tile view: the search field in the middle, and at the bottom after the first search. For the old view, turn off "Tiles" under Settings. The choice is remembered.',
        'The button at the bottom left of the search panel shows or hides the top bar and tabs. It looks like a window with a bar at the top; the bar is filled while they are shown.',
      ],
    },
  },
  {
    version: '2026-12-11.9',
    date: '2026-12-11',
    title: { no: 'Ser hvor travel serveren er', en: 'Shows how busy the server is' },
    items: {
      no: [
        'Statusmerket øverst til høyre viser hvor mange søk andre har gående, og hvor mange som står i kø. Prikken blir gul når noe står i kø. Da kan svarene ta lengre tid. Appen sier ikke hvem som er inne, bare hvor mange søk.',
      ],
      en: [
        'The status badge at the top right shows how many searches others have running, and how many are queued. The dot turns amber when something is queued. Answers can then take longer. The app does not say who is there, only how many searches.',
      ],
    },
  },
  {
    version: '2026-12-11.8',
    date: '2026-12-11',
    title: { no: 'Trender: én forklaring', en: 'Trends: one key' },
    items: {
      no: [
        'Navnene på kurvene står bare én gang, over grafen. Et klikk skjuler eller viser kurven. Tallene (treff, dokumenter og tid) vises når du holder pekeren over et navn, eller under alle navnene når du slår på ⓘ.',
        'Ved sammenligning av korpus står korpusnavnene bare i forklaringen til hver graf.',
      ],
      en: [
        'The names of the lines appear only once, above the chart. A click hides or shows a line. The numbers (hits, documents and time) show when you hover over a name, or under every name when you turn on ⓘ.',
        'When comparing corpora, the corpus names appear only in each chart\'s key.',
      ],
    },
  },
  {
    version: '2026-12-11.7',
    date: '2026-12-11',
    title: { no: 'Fliser: søkepanel med korpus og vindu', en: 'Tiles: a search panel with corpus and window' },
    items: {
      no: [
        'Søkefeltet i fliser-modusen er et eget panel litt over kanten, med større felt. Under feltet ligger korpus og vindu som små brikker. Et trykk åpner dem over panelet.',
        'Søkeknappen er en svart pil på hvit bakgrunn.',
        'Når appen åpnes, står søkefeltet midt på siden under «Hva vil du se på i dag?». Etter første søk flytter det seg ned.',
      ],
      en: [
        'In tile mode the search field is a panel of its own, a little above the edge, with a taller field. Below the field, corpus and window sit as small chips. A tap opens them above the panel.',
        'The search button is a black arrow on white.',
        'When the app opens, the search field sits in the middle under "What would you like to look at today?". After the first search it moves down.',
      ],
    },
  },
  {
    version: '2026-12-11.6',
    date: '2026-12-11',
    title: { no: 'Fliser: søkefeltet nederst', en: 'Tiles: the search field at the bottom' },
    items: {
      no: [
        'I fliser-modusen ligger søkefeltet nederst, med + til venstre, ▾ for siste søk og ↵ for å søke. Etter et søk forsvinner topplinja, fanene og pillene, så resultatene får hele flaten.',
        'Trykk + for å få alt fram igjen, og × for å skjule det.',
      ],
      en: [
        'In tile mode the search field sits at the bottom, with + on the left, ▾ for recent searches and ↵ to search. After a search the top bar, the tabs and the pills go away, so the results get the whole screen.',
        'Tap + to bring everything back, and × to hide it.',
      ],
    },
  },
  {
    version: '2026-12-11.5',
    date: '2026-12-11',
    title: { no: 'Prøv fliser (test)', en: 'Try tiles (test)' },
    items: {
      no: [
        'Knappen «Fliser (test)» i topplinja samler innstillingene, korpuslinja, vindusvalget og valgene i hver fane i piller som åpnes med ett trykk. Det gir mer plass til resultatene, særlig på mobil. Trykk igjen for å gå tilbake.',
        'Appen husker hvilke piller du har åpne til neste gang.',
      ],
      en: [
        'The "Tiles (test)" button in the top bar folds the settings, the corpus line, the window choice and the options in each tab into pills that open with one tap. This leaves more room for the results, especially on phones. Tap again to go back.',
        'The app remembers which pills you keep open.',
      ],
    },
  },
  {
    version: '2026-12-11.4',
    date: '2026-12-11',
    title: { no: 'Kollokasjoner: lokal tiltrekning', en: 'Collocations: local attraction' },
    items: {
      no: [
        'Nye kolonner «Lokal G/φ» og «Lokal ratio» spør om et ord står ved søkeordet oftere enn ellers i de samme dokumentene. Det skiller ord som trekkes mot søkeordet fra ord som bare hører til temaet. φ demper mønstre som kommer fra noen få dokumenter.',
        '«Dok. (forv.)» viser hvor mange dokumenter som har ordet i et vindu, og hvor mange det ville vært ved tilfeldighet.',
        'De lokale målene krever «Slå sammen A/a» og regnes for utvalg opp til 10 000 treff. De koster omtrent et halvt til ett sekund.',
      ],
      en: [
        'New columns "Local G/φ" and "Local ratio" ask whether a word occurs next to the search word more often than elsewhere in the same documents. This separates words drawn to the search word from words that just belong to the topic. φ damps patterns that come from a few documents.',
        '"Docs (exp.)" shows how many documents have the word in a window, and how many there would be by chance.',
        'The local measures need "Fold case (A/a)" and are computed for samples up to 10,000 hits. They cost about half a second to a second.',
      ],
    },
  },
  {
    version: '2026-12-11.3',
    date: '2026-12-11',
    title: { no: 'Kollokasjoner: G i stedet for ps', en: 'Collocations: G instead of ps' },
    items: {
      no: [
        'Kolonnen ps er byttet ut med log-likelihood G. ps ble negativ for vanlige ord som var litt overrepresentert, så de havnet under ord som ikke var det. G er aldri negativ og vokser både med styrke og antall.',
        'G vises bare for ord som står oftere enn forventet. For de andre viser ratio under 1 at ordet er underrepresentert.',
      ],
      en: [
        'The ps column is replaced by log-likelihood G. ps went negative for common words that were slightly overrepresented, so they ranked below words that were not. G is never negative and grows with both strength and count.',
        'G is shown only for words that occur more often than expected. For the others, a ratio below 1 shows the word is underrepresented.',
      ],
    },
  },
  {
    version: '2026-12-11.2',
    date: '2026-12-11',
    title: { no: 'Raskere kollokasjoner, og tf-idf', en: 'Faster collocations, and tf-idf' },
    items: {
      no: [
        'Kollokasjoner over aviser tar nå noen sekunder i stedet for 30–40. ps, ratio og den nye kolonnen tf-idf regnes nå mot hele samlingen, med ett raskt oppslag etter at tabellen er vist. Det krever «Slå sammen A/a».',
        'Den gamle utregningen, der serveren regner forventet antall fra utvalget, finnes fortsatt som «ps fra utvalget (tregt)».',
      ],
      en: [
        'Collocations over newspapers now take a few seconds instead of 30–40. ps, ratio and the new tf-idf column are now computed against the whole collection, with one quick lookup after the table is shown. This needs "Fold case (A/a)".',
        'The old way, where the server computes the expected count from the sample, is still there as "ps from the sample (slow)".',
      ],
    },
  },
  {
    version: '2026-12-11.1',
    date: '2026-12-11',
    title: { no: 'Fargevolumer fra NBs profil, og en roligere topp', en: 'Colour volumes from the NB profile, and a calmer top' },
    items: {
      no: [
        'Fargene følger nå de tre fargevolumene i Nasjonalbibliotekets visuelle profil, i lys og mørk modus: Nøytral, Standard og Høylytt. Utgangspunktet er Standard (Aubergine på Fersken 20) med Aubergine topplinje. Under «Blandinger» kan topplinjen eller korpuslinjen ha et annet volum enn resten.',
        'Toppen er delt i tre: innstillinger og status i topplinjen, korpuset du søker i på en egen tonet linje, og søkefeltet. Hvitt med ramme betyr at du kan skrive.',
        'Bøker, aviser eller begge velges nå med en bryter i korpuslinjen.',
      ],
      en: [
        'The colours now follow the three colour volumes in the National Library\'s visual profile, in light and dark mode: Neutral, Standard and Loud. The starting point is Standard (Aubergine on Peach 20) with an Aubergine top bar. Under "Mixes" the top bar or the corpus line can have another volume than the rest.',
        'The top is split in three: settings and status in the top bar, the corpus you search in on its own tinted line, and the search field. White with a border means you can type.',
        'Books, newspapers or both are now chosen with a switch in the corpus line.',
      ],
    },
  },
  {
    version: '2026-12-10.4',
    date: '2026-12-10',
    title: { no: 'Ny fane: Dokumenter', en: 'New tab: Documents' },
    items: {
      no: [
        'Fanen «▤ Dokumenter» viser 20 tilfeldig valgte dokumenter med treff for søket, med tittel, forfatter og dato. Tittelen lenker til Nettbiblioteket. Teksten rundt treffene ser du under Konkordans.',
        '«Nytt utvalg» trekker 20 nye fra de samme opptil 1000 dokumentene med treff. Fanen viser også hvor lang tid hvert steg tok.',
      ],
      en: [
        'The "▤ Documents" tab shows 20 documents with hits for the search, picked at random, with title, author and date. The title links to Nettbiblioteket. The text around the hits is under Concordance.',
        '"New sample" draws 20 new ones from the same up to 1000 documents with hits. The tab also shows how long each step took.',
      ],
    },
  },
  {
    version: '2026-12-10.3',
    date: '2026-12-10',
    title: {
      no: 'Avgrens og slå sammen korpus',
      en: 'Limit and merge corpora',
    },
    items: {
      no: [
        'I «⇆ Sammenlign korpus» kan du avgrense alle korpusene til et årsspenn. Hvert korpus kuttes da til dokumentene fra disse årene (og), og navnet viser spennet.',
        'Med to eller flere korpus krysset av kan du slå dem sammen til et nytt korpus: snitt (og), union (eller) eller det første minus resten (ikke). Det nye korpuset lagres i «Mine korpus».',
        'Mens et søk pågår, vises en tydelig melding med sekunder brukt, også når du søker på nytt.',
      ],
      en: [
        'In "⇆ Compare corpora" you can limit all the corpora to a span of years. Each corpus is then cut to the documents from those years (and), and its name shows the span.',
        'With two or more corpora ticked you can merge them into a new corpus: intersection (and), union (or) or the first minus the rest (not). The new corpus is saved in "My corpora".',
        'While a search runs, a clear message shows the seconds spent, also when you search again.',
      ],
    },
  },
  {
    version: '2026-12-10.2',
    date: '2026-12-10',
    title: {
      no: 'Sammenlign korpus, også bøker mot aviser',
      en: 'Compare corpora, books against newspapers too',
    },
    items: {
      no: [
        'Med «⇆ Sammenlign korpus» kan du krysse av for 2–7 korpus: alle bøker, alle aviser eller korpus du har laget. Telling og Trender kjører da søket i hvert av dem.',
        'Telling viser treff, dokumenter med treff, dekning og per million ord for hvert korpus. Dekning og per million ord regnes ut fra korpusets egne dokumenter og ord, så store og små korpus kan sammenlignes direkte.',
        'Trender viser ett diagram per søkeuttrykk, med én linje per korpus.',
        '«Mine korpus» viser nå bare korpus som passer samlingen du har valgt i toppfeltet. Bytter du samling, går et korpus som ikke passer, tilbake til hele samlingen.',
      ],
      en: [
        'With "⇆ Compare corpora" you can tick 2–7 corpora: all books, all newspapers or corpora you have built. Counts and Trends then run the search in each of them.',
        'Counts shows hits, documents with hits, coverage and per million words for each corpus. Coverage and per million words come from each corpus\'s own documents and words, so large and small corpora can be compared directly.',
        'Trends shows one chart per search expression, with one line per corpus.',
        '"My corpora" now lists only corpora that fit the collection chosen in the header. If you switch collection, a corpus that does not fit goes back to the whole collection.',
      ],
    },
  },
  {
    version: '2026-12-10.1',
    date: '2026-12-10',
    title: {
      no: 'Aviser i tillegg til bøker',
      en: 'Newspapers as well as books',
    },
    items: {
      no: [
        'Korpusmotoren har nå over 5,2 millioner avisnumre i tillegg til de 713 913 bøkene. Velg «Bøker», «Aviser» eller «Bøker og aviser» i toppfeltet. Appen starter med bøker og husker valget ditt til neste gang.',
        'Alle fanene virker for aviser: telling, konkordans, kollokasjoner, trender og narrative buer. Tallene og overskriftene følger samlingen du har valgt.',
        'I «Definer korpus…» kan du velge aviser og avgrense etter avisnavn, fra og til dato (f.eks. 17.05.1990) og ukedag.',
        'Du kan også lage korpus av faste perioder hvert år: påske, pinse, 17. mai, fellesferie, jul og nyttår. Eller skriv inn dine egne perioder. Et påskekorpus for 1950–2020 er klart på et kvart sekund.',
        'Et korpus husker om det er bygd av bøker eller aviser. Appen bytter samling når du tar det i bruk, og sier fra hvis korpuset og samlingen ikke passer sammen.',
      ],
      en: [
        'The corpus engine now holds more than 5.2 million newspaper issues as well as the 713,913 books. Choose "Books", "Newspapers" or "Books and newspapers" in the header. The app starts with books and remembers your choice for next time.',
        'All tabs work for newspapers: counts, concordance, collocations, trends and narrative arcs. Numbers and headings follow the collection you have chosen.',
        'In "Define corpus…" you can choose newspapers and narrow by newspaper name, from and to date (e.g. 17.05.1990) and weekday.',
        'You can also build a corpus from fixed periods every year: Easter, Whitsun, 17 May, the summer holiday, Christmas and New Year. Or type your own periods. An Easter corpus for 1950–2020 is ready in a quarter of a second.',
        'A corpus remembers whether it was built from books or newspapers. The app switches collection when you use it, and tells you if the corpus and the collection do not match.',
      ],
    },
  },
  {
    version: '2026-12-08.1',
    date: '2026-12-08',
    title: {
      no: 'Alle søkeuttrykk i narrative buer og Fano',
      en: 'Every search expression in narrative arcs and Fano',
    },
    items: {
      no: [
        'Fraser («i båten») og nærhetssøk (NEAR, «demokrati fred») får nå sin egen bue og Fano-kurve, med uttrykket slik du skrev det som navn. Før ble de delt opp i enkeltord eller utelatt.',
        'Et treff telles der ankeret står: det første ordet, eller ordet merket med ^. Med ^ blir summen den samme som i Telling.',
        'Fano-figurene kan lastes ned som PNG, SVG og Excel, og under figuren forklarer «Slik leser du Fano-figuren» hva kurvene betyr.',
      ],
      en: [
        'Phrases ("in the boat") and proximity searches (NEAR, "democracy peace") now get their own arc and Fano curve, named as you typed them. Before, they were split into single words or left out.',
        'A hit is counted where the anchor stands: the first word, or the word marked with ^. With ^ the sum equals the one in Counts.',
        'Fano charts can be downloaded as PNG, SVG and Excel, and "How to read the Fano chart" below the chart explains what the curves mean.',
      ],
    },
  },
  {
    version: '2026-12-06.1',
    date: '2026-12-06',
    title: {
      no: 'Narrative buer og Fano-kurver',
      en: 'Narrative arcs and Fano curves',
    },
    items: {
      no: [
        'Fanen heter nå «Narrative buer». Buene er i slekt med Kurt Vonneguts «shapes of stories», men navnet beskriver hva de viser.',
        'Med et lite korpus (inntil 1 000 bøker) viser fanen bare bøkene som har treff på søket, og sier hvor mange av korpusets bøker det er.',
        '«Fano: bok» viser hvor mye søkeordene klumper seg i boka ved ulike bolkstørrelser, sammenlignet med bokas egne ord. Den grå linja er «typisk ord», og ordet som følger den best, står ved linja.',
      ],
      en: [
        'The tab is now called "Narrative arcs". The arcs are related to Kurt Vonnegut\'s "shapes of stories", but the name says what they show.',
        'With a small corpus (up to 1,000 books) the tab lists only the books with hits for the search, and says how many of the corpus books that is.',
        '"Fano: book" shows how much the search words clump in the book at different chunk sizes, compared with the book\'s own words. The grey line is the "typical word", and the word that follows it best is shown by the line.',
      ],
    },
  },
  {
    version: '2026-12-02.4',
    date: '2026-12-02',
    title: {
      no: 'Varmekart og sirkler i Trender',
      en: 'Heatmap and circles in Trends',
    },
    items: {
      no: [
        'Trender har to nye visninger ved siden av linjer: «Varmekart» og «Sirkler». Hvert ord får sin egen rad, og verdien vises som fargestyrke eller sirkelstørrelse. Det gjør det lettere å sammenligne mange ord samtidig.',
        'Radene kan sorteres slik de er skrevet, etter treff, eller etter tyngdepunkt i tid. Da danner ordene en trapp som viser når de har sin tid.',
        'Skalaen kan gjelde hvert ord for seg, så sjeldne ord også syns, eller være felles for alle ord.',
        'Årene samles i kolonner på 1–10 år etter hvor lang perioden er. Skraverte felt betyr at korpuset ikke har bøker fra de årene. Zoom og målestokkene virker som for linjene.',
        '«Tyngdepunkt» merker året der hvert ords bruk balanserer, med en strek for spredningen i år. Kort strek tyder på et motesord, lang strek på et ord som har holdt seg. Et merke i et tomt felt avslører et ord med to topper. Tallene vises når du holder pekeren over grafen.',
        'Zoom endrer bare hva du ser, ikke tallene. Tyngdepunkt, rekkefølge, glatting og summene under grafen regnes alltid over hele korpusets periode. Ligger tyngdepunktet utenfor utsnittet, viser en pil hvor det er. Vil du regne på en kortere periode, lag et korpus med de årene.',
        'Ryddigere verktøylinje i Trender: visning, målestokk og glatting står på én linje. «⚙ Flere valg» viser kurvestil for linjer, og rekkefølge, skala og tyngdepunkt for varmekart og sirkler. «⬇ Last ned» samler bilde, regneark og talltabell.',
      ],
      en: [
        'Trends has two new views next to lines: «Heatmap» and «Circles». Each word gets its own row, and the value is shown as colour strength or circle size. This makes it easier to compare many words at once.',
        'Rows can be ordered as entered, by hits, or by centre of gravity in time. The words then form a staircase showing when each had its time.',
        'The scale can apply to each word on its own, so rare words also show, or be shared by all words.',
        'Years are grouped into columns of 1–10 years depending on the length of the period. Hatched cells mean the corpus has no books from those years. Zoom and the measures work as for lines.',
        '«Centre of gravity» marks the year where each word’s use balances, with a bar for the spread in years. A short bar suggests a fashion word, a long one a word that has lasted. A mark in an empty stretch reveals a word with two peaks. The figures show when you hover over the chart.',
        'Zoom only changes what you see, not the numbers. Centre of gravity, row order, smoothing and the totals below the chart are always computed over the corpus’ whole period. When the centre lies outside the zoomed period, an arrow points to it. To compute over a shorter period, build a corpus with those years.',
        'Tidier toolbar in Trends: view, measure and smoothing sit on one line. «⚙ More options» holds the curve style for lines, and order, scale and centre of gravity for heatmap and circles. «⬇ Download» collects image, spreadsheet and the table.',
      ],
    },
  },
  {
    version: '2026-12-01.4',
    date: '2026-12-01',
    title: {
      no: 'Store URN-lister, lagre og dele korpus som token, og skjul kurver i Trender',
      en: 'Large URN lists, save and share corpora as tokens, and hide lines in Trends',
    },
    items: {
      no: [
        'Korpus fra lange URN-lister: en fil med 200 000 URN-er blir et korpus på noen sekunder. Antallet URN-er som ikke finnes i boksamlingen, vises ved korpuset.',
        'Last ned et korpus som .token.json, fra korpusvinduet eller med ⬇ i «Mine korpus». Fila kan lastes opp igjen eller deles, og tokenet kan også limes rett inn i ID-feltet.',
        'Trender: klikk på et ord over eller under grafen for å skjule kurven (navnet blir gjennomstreket). Klikk igjen for å vise den. Y-aksen tilpasses kurvene som vises.',
        'Trender: årsfeltene er borte. Dra i grafen for å zoome inn på en periode, dra igjen for å snevre inn, og dobbeltklikk eller trykk «Hele perioden» for å komme tilbake til korpusets periode. X-aksen følger nå årstallene, så år uten bøker presses ikke sammen.',
        'Trender: ny målestokk «Kumulativ» viser summen av treff fra korpusets første år. Zoom viser bare et utsnitt av den samme summen.',
        'Trender husker valgt målestokk, glatting og kurvestil (tykkelse, gjennomsiktighet og fyll) til neste gang.',
        'Svar huskes mens siden er åpen: bytter du tilbake til et korpus eller søk du allerede har kjørt, vises resultatet straks og merkes «cache» i stedet for millisekunder.',
      ],
      en: [
        'Corpora from long URN lists: a file with 200,000 URNs becomes a corpus in a few seconds. The number of URNs not found in the book collection is shown with the corpus.',
        'Download a corpus as .token.json, from the corpus dialog or with ⬇ in "My corpora". The file can be uploaded again or shared, and the token can also be pasted straight into the ID field.',
        'Trends: click a word above or below the chart to hide its line (the name is struck through). Click again to show it. The y-axis fits the visible lines.',
        'Trends: the year fields are gone. Drag across the chart to zoom in on a period, drag again to narrow it, and double-click or press "Full period" to return to the corpus\' period. The x-axis now follows the years, so years without books are not squeezed out.',
        'Trends: new measure "Cumulative" shows total hits from the corpus\' first year. Zooming only shows a section of the same sum.',
        'Trends remembers your chosen measure, smoothing and line style (width, opacity and fill) for next time.',
        'Answers are remembered while the page is open: switching back to a corpus or query you have already run shows the result at once, marked "cached" instead of milliseconds.',
      ],
    },
  },
  {
    version: '2026-11-23.1',
    date: '2026-11-23',
    title: {
      no: 'Vertikal venstre-rail, Kollokasjoner med z/ps og bøker tilbake til 1473',
      en: 'Vertical left rail, Collocations with z/ps, and books back to 1473',
    },
    items: {
      no: [
        'Ny vertikal venstremeny (left rail) for rask veksling mellom Telling, Konkordans, Kollokasjoner, Trender og Vonnegut-bue, og grafen plassert øverst i Trendpanelet.',
        'Kollokasjonspanelet viser nå avstand (dist), spredning (sd), lokal nærhets-z (z), Poisson-Stirling (ps) og Ratio (p(x|y)/p(x)), med ett-klikks sortering og Excel-eksport.',
        'Fjernet 1800-grensen: både Korpusbyggeren og Trender støtter nå hele boksamlingen tilbake til 1473, med momentant årstallsfilter (0 ms) i trendverktøylinjen.',
        'Korpusbyggeren har fått autofullføring på Dewey / DDK (f.eks. 641.5 kokebøker) i tillegg til forfatter og emne.',
        'Full engelsk oversettelse (NO / EN) på tvers av alle fem analysepaneler.',
      ],
      en: [
        'New vertical left-rail navigation for switching between Counts, Concordance, Collocations, Trends, and Vonnegut arcs, with the chart placed above expression cards in Trends.',
        'Collocations now display mean distance (dist), distance spread (sd), local proximity z-score (z), Poisson-Stirling (ps), and Ratio (p(x|y)/p(x)), with sortable columns and Excel export.',
        'Removed the 1800 lower year limit: Corpus Builder and Trends now support the entire collection back to 1473, with an instant (0 ms) year range filter in the Trends toolbar.',
        'Added Dewey / DDC autocomplete (e.g. 641.5 cookbooks) in the Corpus Builder alongside author and subject autocomplete.',
        'Completed English translations (NO / EN) across all five analysis modules.',
      ],
    },
  },
  {
    version: '2026-11-20.1',
    date: '2026-11-20',
    title: {
      no: 'Vonnegut-buer (narrativ spredning), kurvestil og fargekodet konkordans',
      en: 'Vonnegut arcs (narrative dispersion), curve styling, and color-coded concordance',
    },
    items: {
      no: [
        'Nytt panel «Vonnegut-bue» (/dispersion) for å plotte narrativ utvikling gjennom 1–10 bøker (etter hverandre, stablet eller summert 0–100 %).',
        'Fargekodede treffgrupper og ankerutheving i Konkordans, med tittel/forfatter/år, direktelenke til treffet i Nettbiblioteket og «📈 Bue»-knapp på hver rad.',
        'Kurvestilverktøy (linjetykkelse, gjennomsiktighet/alpha og flatefyll) samt 2x Retina PNG-eksport i Trender og Vonnegut-bue.',
        'Utvidet FTS5+-spørrespråk med semijoin (a WHERE NEAR(a b, 10) AND NEAR(a c, 10)) og mengdenotasjon ({ a | ... }).',
      ],
      en: [
        'New "Vonnegut arcs" (/dispersion) module to plot narrative trajectories across 1–10 books (sequential, stacked, or superimposed 0–100%).',
        'Color-coded term groups and anchor highlighting in Concordance, with bibliographic metadata, direct NB Digital Library search links, and a "📈 Arc" button per row.',
        'Curve style toolbox (line thickness, opacity/alpha, area fill) and 2x Retina PNG export in Trends and Vonnegut arcs.',
        'Extended FTS5+ query syntax with semijoins (a WHERE NEAR(a b, 10) AND NEAR(a c, 10)) and set builder notation ({ a | ... }).',
      ],
    },
  },
];
