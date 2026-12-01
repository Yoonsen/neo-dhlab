# Korpus-token fra lange URN-lister

`urns_to_token.py` lager en Roaring `corpusToken` fra en lang liste med URN-er og/eller dhlabid-er.
Resultatet lagres som `.token.json`, som kan lastes inn i appen under «Definer korpus…».

`/corpus` avviser forespørsler over noen få MB (HTTP 413). Skriptet sender derfor lista i biter på
25 000 og slår bitene sammen på serveren med `{"or": [{"token": …}, …]}`, åtte om gangen.

```bash
python3 tools/corpus-token/urns_to_token.py urns.txt --label "Mitt korpus"
```

Fila skrives ved siden av inndata (`urns.token.json`), eller dit `-o` peker. Alle `URN:NBN:…` i fila
plukkes opp, og linjer som bare er tall leses som dhlabid. Skriptet bruker bare standardbiblioteket.
Med `--base` eller `DHLAB_BASE` velger du en annen API-adresse.

Eksempel: 202 211 URN-er ble til 187 280 bøker på ca. 9 s. 14 931 URN-er var tidsskrifter eller
andre objekter som ikke finnes i boksamlingen.

## I appen

- **Last opp korpusfil:** store URN-lister deles nå automatisk opp på samme måte, så `urns.txt` kan
  lastes opp direkte. Det tok ca. 6 s for lista over.
- **Last opp `.token.json` eller `.txt` med token,** eller lim tokenet inn i ID-feltet. Det går på
  under ett sekund.
- **Last ned token** (nederst i korpusvinduet) lagrer det aktive korpuset som `.token.json`.
