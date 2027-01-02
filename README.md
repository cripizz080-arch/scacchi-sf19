# Scacchi SF19 · SF19 Campo

Campo di allenamento di scacchi automatico per Android, con Stockfish 19 sul telefono. Gratis, senza pubblicità, senza account, nessun dato raccolto.

**[⬇ Scarica l’ultima versione](https://github.com/cripizz080-arch/scacchi-sf19/releases/latest)** · [Sito](https://raw.githack.com/cripizz080-arch/scacchi-sf19/gh-pages/index.html)

- **Completa** (`ScacchiSF19-completa.apk`, 79 MB): Stockfish 19 con la rete neurale grande.
- **Leggera** (`ScacchiSF19-leggera.apk`, 2,5 MB): Stockfish 19 Lite.

## Cosa fa (versione 5)
- **Sessione automatica**: all’apertura parte da sola (si può annullare o disattivare). Scegli 10, 20, 30 o 45 minuti; SF19 prepara i blocchi: riscaldamento, ripasso errori, punti deboli, calcolo alla cieca, visualizzazione, minacce e difesa, prova finale. Si riprende dopo la chiusura.
- **Difficoltà adattiva**: livello e temi stimati con un modello tipo Elo sugli esercizi; la difficoltà si sposta esercizio per esercizio. È una stima interna, non un Elo.
- **Ripasso a intervalli**: ogni errore torna al momento giusto finché non è risolto stabilmente.
- **Partite e piano personale** (5.2): collegamento a Chess.com con la Published-Data API (solo dati pubblici, nessuna credenziale), sincronizzazione incrementale senza doppioni, analisi automatica in background con Stockfish 19, profilo delle debolezze con confidenza e cadenze separate, piano di allenamento motivato, Sfida avanzata (Advanced/Expert/Elite) con 2.407 puzzle Lichess difficili riverificati con Stockfish 19. Dettagli in [guide/PARTITE_E_PIANO.md](guide/PARTITE_E_PIANO.md).
- **Laboratorio pattern** (5.1): riconosci il motivo, condizioni necessarie, funziona o no, differenza minima, candidate a confronto, prospettiva avversaria, strutture, memoria della posizione. Posizioni generate e verificate con Stockfish 19; prima della risposta si dichiara la fiducia. Basi scientifiche e limiti in [guide/RICERCA_PATTERN.md](guide/RICERCA_PATTERN.md).
- **Allenamento libero**: tattica continua, laboratorio pattern, calcolo alla cieca, minacce e difesa, i miei errori.
- **Gioca** contro Stockfish 19 (400–3200, con orologio) e **Analisi** delle partite (PGN): precisione, momenti chiave, mossa giusta e spiegazione; gli errori diventano esercizi.
- **Progressi**: andamento del livello, 12 misure del laboratorio, calibrazione della fiducia, abitudini nelle decisioni, matrice delle debolezze, aree, temi, cronologia delle sessioni.
- La versione 4.0 completa resta dentro l’app («Versione precedente» nelle impostazioni).

## Installare
1. Scarica l’APK dal link sopra con il telefono.
2. Aprilo; se Android lo chiede, consenti l’installazione da questa fonte. Se Play Protect avvisa che l’app è sconosciuta, tocca «Installa comunque».
3. La 5.0 si chiama **SF19 Campo** e si installa accanto alla vecchia Scacchi SF19. Per portare i progressi: nella vecchia app *Allena → Copia backup*, in SF19 Campo *ingranaggio → Importa*. Gli aggiornamenti successivi si installano sopra.

Per ricevere gli aggiornamenti in automatico puoi usare [Obtainium](https://github.com/ImranR98/Obtainium) con l’indirizzo di questa pagina.

## Codice e licenza
Software libero, [GNU GPL v3](LICENSE).
- Motore: Stockfish 19 (GPL v3) nella versione WebAssembly di [stockfish.js](https://github.com/nmrugg/stockfish.js), file `.wasm` non modificati. Non è l’app ufficiale di Stockfish.
- [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 (BSD-2), puzzle dal database di Lichess (CC0), pezzi di Colin M.L. Burnett.

Struttura: `app/` l’app (HTML + moduli JS + dati), `android/` il guscio Android e gli script di compilazione, `tests/` i test (`node --test tests/*.test.mjs`), `guide/` la documentazione del metodo di allenamento, `docs/` il sito.

Compilare l’APK: `android/build_apk.sh full` (servono Java, aapt2, dx/d8, zipalign, apksigner e una propria chiave).

## Privacy
Nessun dato raccolto: tutto resta sul telefono. [Informativa completa](https://raw.githack.com/cripizz080-arch/scacchi-sf19/gh-pages/index.html#privacy).
