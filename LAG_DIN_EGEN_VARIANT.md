# Lag din egen variant

Neo-DHLAB er én måte å bruke korpusmotoren `ft_bok` på, men ikke den eneste. Det stabile er API-et.
Appene på toppen kan lages for et bestemt behov, for eksempel med en LLM som programmerer.
Dette dokumentet gir det en slik agent (eller en utvikler) trenger: API-et med fallgruvene, hvilke deler
av denne appen som er verdt å låne, og hvordan man tar med seg et korpus.

## API-et

- **Adresse:** `https://api.nb.no/dhlab/imag/ft_bok`. Det er offentlig og trenger ingen nøkkel.
- **CORS:** kan kalles direkte fra nettleseren, også fra `localhost`.
- **Format:** alle `POST`-kall tar og gir JSON (`Content-Type: application/json`).
- **Korpus:** alle søk kan avgrenses til et korpus med `"corpusToken": "<base64>"`. Det er den sikreste
  måten. Uten korpus søkes det i hele boksamlingen, som er 713 913 bøker fra 1473 til 2026.

| Kall | Hva det gjør |
| :--- | :--- |
| `GET /health` | Sjekker at tjenesten svarer. |
| `POST /corpus` | Lager et korpus (`corpusToken`) fra metadata, dhlabid-er, URN-er eller andre token. |
| `POST /corpus/facets` | Gir gyldige verdier for et metadatafelt, med antall bøker. Brukes til autoutfylling. |
| `POST /metadata` | Gir tittel, forfatter, år og URN for opptil 1 000 bøker. |
| `POST /near_query` | Teller treff. Med `mode: "year-count"` gir det en tidsserie per år. |
| `POST /concordance_public` | Gir konkordanslinjer (KWIC) med korte utdrag. |
| `POST /collocations_dist` | Gir kollokasjoner med avstand og assosiasjonsmål. |
| `POST /dispersion` | Viser hvordan ord fordeler seg gjennom 1–10 bøker («Vonnegut-buer»). |

Feltene for hvert kall står i [AGENTS.md](AGENTS.md), avsnitt 3, og typene i [src/api.ts](src/api.ts).

### Eksempler

Lag et korpus av skjønnlitteratur fra 1850–1900:

```bash
curl -s -X POST https://api.nb.no/dhlab/imag/ft_bok/corpus \
  -H 'Content-Type: application/json' \
  -d '{"query":{"and":[{"k":"year","from":1850,"to":1900},{"k":"literaryform","v":"Skjønnlitteratur"}]}}'
```

Svaret er `{"corpusToken": "...", "size": 2308, ...}`. Tokenet sendes med i neste kall:

```bash
curl -s -X POST https://api.nb.no/dhlab/imag/ft_bok/near_query \
  -H 'Content-Type: application/json' \
  -d '{"terms":["jernbane"],"mode":"year-count","startYear":1850,"endYear":1900,"corpusToken":"<token>"}'
```

Svaret har én rad per år: `{"year", "total", "docs", "books", "tokens", "perMillion"}`.

### Fallgruver

Det er her en agent oftest går seg vill:

- **`dhlabids` virker ikke på alle kall, og feilen er stille.** `/near_query` og
  `/concordance_public` ignorerer `dhlabids` og søker i hele samlingen. Der må lister sendes som
  `"useFilter": true, "filterIds": [...]`. `/collocations_dist`, `/dispersion` og `/metadata` tar
  `dhlabids`. Bruk heller `corpusToken` overalt: det virker på alle kall og er mye mindre (se under).
- **Ukjente metadataverdier gir tomt korpus, ikke feil.** Fra `literaryform: "Fiction"` får du
  `size: 0`. Slå opp gyldige verdier med `/corpus/facets` først. For eksempel er `literaryform` en av
  `Skjønnlitteratur`, `Faglitteratur` eller `Uklassifisert`, og `lang_doc` bruker koder som `nob`, `nno` og `eng`.
- **Årsintervall skrives `{"k":"year","from":1850,"to":1900}`.** Et enkelt år skrives `{"k":"year","v":1880}`.
  Formen `gte`/`lte` avvises.
- **`year-count` mangler rader for år uten bøker.** Fyll inn hullene selv, og skill mellom «0 treff» og
  «ingen bøker». Kolonnen `books` sier hvor mange bøker korpuset har det året.
- **Tynne tidlige år gir urolige tall.** Før 1800 er det få bøker per år, så `perMillion` hopper.
  Lag heller et korpus fra et senere år enn å filtrere bort år i visningen.
- **Store forespørsler avvises med HTTP 413** (rundt 2 MB). Lange URN-lister må deles i biter på 25 000,
  og bitene slås sammen med `{"query":{"or":[{"token":"..."},{"token":"..."}]}}`, høyst 8 om gangen.
  Se `buildCorpusRequest` i [src/api.ts](src/api.ts) og [tools/corpus-token/](tools/corpus-token/).
- **`/metadata` tar høyst 1 000 bøker.** Noen forfatternavn har mellomrom før kommaet (`"Fosse , Jon"`),
  så søk med begge formene og vis navnene med `normalizeAuthorName`.
- **Kollokasjoner med færre enn 5 treff har `dist`, `sd` og `z` lik `null`.** Det er bevisst
  (personvern og opphavsrett). Sorter slike rader nederst.
- **Konkordanser er korte av hensyn til opphavsretten:** høyst 25 ord per linje og 2 000 linjer per kall,
  og høyst én linje per bok.
  Ikke prøv å sette sammen lengre tekst av flere utdrag.
- **Svarene er deterministiske:** samme forespørsel gir samme svar. Det er trygt å cache dem,
  slik `timedPost` i [src/api.ts](src/api.ts) gjør.

## Hva det er verdt å låne fra denne appen

| Fil | Hva den har |
| :--- | :--- |
| [src/api.ts](src/api.ts) | Typer for alle svar, oppdeling av lange URN-lister, cache i minnet, import og nedlasting av token, søkesyntaksen (par, anker, fraser, OR). |
| [src/components/TrendChart.tsx](src/components/TrendChart.tsx) | Målestokkene (per million, kohort, dekning, intensitet, kumulativ), glatting, zoom, varmekart og sirkler, tyngdepunkt og spredning. |
| [src/components/CollocationsView.tsx](src/components/CollocationsView.tsx) | Tabell og sortering for kollokasjoner, med håndtering av `null`-avstander. |
| [src/excelCorpusParser.ts](src/excelCorpusParser.ts) | Leser URN-er og dhlabid-er fra Excel, CSV og tekstfiler. |
| [src/excelExport.ts](src/excelExport.ts) | Eksport til Excel. |
| [tools/corpus-token/urns_to_token.py](tools/corpus-token/urns_to_token.py) | Lager token fra lange URN-lister. Bruker bare Pythons standardbibliotek. |

Appen bruker React, Vite og TypeScript (MIT/Apache-2.0). En egen variant kan like gjerne være én HTML-fil,
et Python-skript eller en notatbok. API-et bryr seg ikke om hva som kaller det.

## Ta med et korpus

Et `corpusToken` er et komplett korpus i én tekststreng: en Roaring-bitmap i base64. Det bruker omtrent 4 bit per bok,
så 187 000 bøker tar ca. 120 000 tegn. Tokenet kan lagres, sendes og brukes i alle kall.

Tokenet er mindre og raskere enn ID-lister (målt 2. desember 2026 med `near_query`):

| Korpus | Token | dhlabid-er som JSON | Svartid, token | Svartid, ID-liste |
| :--- | ---: | ---: | ---: | ---: |
| 2 308 bøker | 6 KB | 25 KB | 193 ms | 226 ms |
| 187 280 bøker | 123 KB | 2,1 MB | 304 ms | 495 ms |

- **I Neo-DHLAB:** trykk «Last ned token» i korpusvinduet eller ⬇ i «Mine korpus». Du får en fil
  `navn.token.json` med `{"label", "size", "corpusToken"}`.
- **I din egen variant:** les fila, og send `corpusToken` med i hvert kall. Legg fila ved når du ber en
  LLM lage appen. Da kan den teste mot det faktiske korpuset ditt.
- **Tilbake til Neo-DHLAB:** last opp `.token.json` eller lim inn tokenet i «Definer korpus…».

Et token peker på bøker i samlingen, ikke på tekst. Det kan derfor deles fritt.

## Eksempel på oppdrag til en LLM

> Lag en enkel nettside (én HTML-fil, ingen byggesteg) som bruker API-et
> `https://api.nb.no/dhlab/imag/ft_bok`. Les `LAG_DIN_EGEN_VARIANT.md` og `src/api.ts` i
> neo-dhlab-repoet først. Siden skal la meg lime inn opptil 50 ord, hente årsserier med
> `POST /near_query` (`mode: "year-count"`) for korpuset i vedlagte `mitt_korpus.token.json`, og vise
> dem som et varmekart: ett ord per rad, år bortover, hver rad skalert til sitt eget maksimum,
> og radene sortert etter tyngdepunkt i tid. Skill mellom 0 treff og år uten bøker.
> Test mot API-et før du sier at du er ferdig.

Tre ting gjør oppdraget godt:
- Det peker på dokumentasjonen.
- Det legger ved et konkret korpus.
- Det ber agenten teste mot det ekte API-et.
