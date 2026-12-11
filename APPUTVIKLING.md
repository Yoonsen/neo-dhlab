# Apputvikling · notater til senere

Ting vi skal ha i mente når vi lager dedikerte apper eller ny funksjonalitet i Neo-DHLAB. Dette er ikke et veikart
(det er `TODO.md`), men prinsipper og forslag vi vil bygge videre på.

## 1. Søkeord: velg former i stedet for jokertegn

**Utgangspunkt.** `ord*` beholdes mest for kompatibilitet med FTS5 og eldre søk. Vi anbefaler brukerne å søke med
eksplisitte former, og appen bør gjøre det lett.

**Hva `ord*` betyr hos oss.** Jokertegnet står for de `maxVariants` hyppigste formene i hele samlingen (standard
10, høyst 100), de samme i hvert søk. FTS5 tar alle formene. Tallene blir like bare når prefikset har høyst
`maxVariants` former (`complete: true` fra `/variants`).

**Jokertegn er både for smale og for vide** (målt på bøker og aviser samlet):
- *For smale* der prefikset har mange sammensetninger. De 10 hyppigste formene dekker 61 % av forekomstene for
  `blod*` og `jordbruk*`, 72 % for `vold*`. Med 100 former er det 84–90 %. Det som mangler, er for det meste
  sammensetninger. Prefikser med bare bøyningsformer (`drep*`, `brødre*`) dekkes nesten helt av de 10 hyppigste.
- *For vide*, også blant de hyppigste formene: `broder*` gir `broderi` og `brodert` (håndarbeid) og etternavnet
  `brodersen`; `vold*` gir stedsnavnet `volda` og `voldgift`; `nomad*`, `legend*` og `histori*` gir engelske former.

**Flyt i appen:**
1. Brukeren skriver `blod*`. Appen kaller `POST /variants {"terms": ["blod*"], "maxVariants": 100}` og viser
   formene med frekvens (`tf`) og antall dokumenter (`df`), hyppigste først.
2. Brukeren huker av de formene som er ment (gjerne med de 10 hyppigste avhuket på forhånd).
3. Søket sendes med de valgte formene som en ELLER-gruppe: `"termGroups": [["kain"], ["blod", "blodet", …]]`.
   Vanlige ord i en gruppe slås opp eksakt, uten utvidelse.
4. Lagrede og delte søk lagrer formlisten, ikke `blod*`. Da gir søket det samme neste år, selv om samlingen vokser
   og andre former blir de hyppigste.

Jokertegn uten valg (fra FTS5-syntaks eller en lenke) sendes som før. Når `complete` er `false`, sier appen at bare
de hyppigste formene er med.

**Dekning.** Vil vi vise «de valgte formene utgjør 84 % av forekomstene», trengs summen av `tf` over alle formene
med prefikset. Den gir `/variants` ikke i dag. Det er et lite tillegg i backend, som krever Lars' ja.

## 2. Bøyningsformer med `ord#`

**Idé.** Et eget suffiks, for eksempel `#` (eller `+`), som gir bøyningsformene av ordet og ingenting annet:
`vold#` → `vold`, `volden`, og kanskje genitivene `volds`, `voldens`. Ikke `voldgift`, `volda` eller
sammensetninger. Det fyller hullet mellom ett eksakt ord og et jokertegn som er både for smalt og for vidt.

**Slik kan det virke:**
- Formene hentes fra et fullformsleksikon (bokmål og nynorsk), ikke fra prefikset. Da kommer også uregelmessige
  former med (`bror#` → `bror`, `broren`, `brødre`, `brødrene`), som et prefiks aldri finner.
- Genitiv (`-s`) bør være et valg, siden den sjelden står i leksikonet som egen form.
- Eldre rettskrivning (før 1907/1938) dekkes dårlig av et moderne leksikon. Der kan appen kombinere leksikonformene
  med formene fra `/variants` som brukeren huker av, som i flyten over.
- Utvidelsen skjer i appen før payloaden lages, og blir en vanlig ELLER-gruppe. Backend trenger ikke endres.
- Som for jokertegn lagres den utvidede formlisten, ikke `vold#`.
- Hvis ordet er tvetydig (substantiv og verb, `kast#`), viser appen formene gruppert per ordklasse, så brukeren kan
  velge.

**Kilde.** Norsk ordbank (Språkrådet og Universitetet i Bergen) er et fullformsleksikon for bokmål og nynorsk.
Lisensen må sjekkes før vi tar den i bruk (den er oppgitt som CC BY 4.0, men det må bekreftes for versjonen vi
henter). Alternativt kan backend få et oppslagskall som gir bøyningsformer, slik at leksikonet ligger ett sted.

**Åpne spørsmål:**
- `#` eller `+`? `+` brukes allerede i noen søkemotorer som «må være med», så `#` er tryggere.
- Skal `#` også ta med vanlige skrivevarianter (`boka`/`boken`)? Det er bøyning i bokmål, så trolig ja.
- Hvor mye av dette skal ligge i Neo-DHLAB, og hvor mye i dedikerte apper (litteratur, aviser)?
