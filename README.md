# Scacchi SF19

Allenamento intensivo di scacchi per Android, con Stockfish 19 sul telefono. Gratis, senza pubblicità, senza account, nessun dato raccolto.

**[⬇ Scarica l’ultima versione](https://github.com/cripizz080-arch/scacchi-sf19/releases/latest)** · [Sito](https://raw.githack.com/cripizz080-arch/scacchi-sf19/gh-pages/index.html)

- **Completa** (`ScacchiSF19-completa.apk`, 78 MB): Stockfish 19 con la rete neurale grande.
- **Leggera** (`ScacchiSF19-leggera.apk`, 2 MB): Stockfish 19 Lite.

## Cosa fa
- Puzzle continui su 24 temi tattici (oltre 9.400 posizioni verificate), con la difficoltà che si adatta per farti risolvere circa l’85%.
- Profilo tattico personale: stima con incertezza per ogni tema, debolezze rilevate solo quando sono statisticamente significative, poi allenate, ricontrollate con un test e verificate a distanza di una settimana; confronto fra puzzle e partite.
- Sessione di oggi: un solo pulsante, scegli i minuti (10–60). L’allenatore mette insieme ripassi, le tue 5 debolezze (temi, abitudini di errore, competenze), la difesa dell’avversario, la mossa evidente che non funziona e il calcolo profondo. Si riprende dopo la chiusura.
- Puzzle come piattaforma: Sfida del giorno personalizzata, Tactical Rush, Sopravvivenza, Arena del calcolo, Caccia alle debolezze, Tattica mista, Ripeti gli errori, per difficoltà e per tema; dopo ogni puzzle puoi giocare la posizione contro Stockfish 19.
- Maestro: «Rivivi la partita» si ferma sui tuoi momenti critici e ti chiede una mossa migliore. Profilo con evoluzione, record e rating ufficiali separati dalle stime interne.
- Gli errori tornano dopo pochi puzzle e nei giorni seguenti.
- Sfida a tempo, Sopravvivenza, metodo Woodpecker.
- Programma fisso da 30 o 60 minuti al giorno.
- Il mio maestro: importa le tue partite in PGN, ogni errore spiegato e trasformato in esercizio.
- Missioni costruite sulle tue debolezze, obiettivi settimanali che si adattano, traguardi di competenza, lega contro te stesso (senza retrocessione), pause suggerite e un freno quando cali per stanchezza. Niente premi a sorpresa né serie da salvare.

## Installare
1. Scarica l’APK dal link sopra con il telefono.
2. Aprilo; se Android lo chiede, consenti l’installazione da questa fonte. Se Play Protect avvisa che l’app è sconosciuta, tocca «Installa comunque».
3. Gli aggiornamenti si installano sopra e tengono i tuoi progressi.

Per ricevere gli aggiornamenti in automatico puoi usare [Obtainium](https://github.com/ImranR98/Obtainium) con l’indirizzo di questa pagina.

## Codice e licenza
Software libero, [GNU GPL v3](LICENSE).
- Motore: Stockfish 19 (GPL v3) nella versione WebAssembly di [stockfish.js](https://github.com/nmrugg/stockfish.js), file `.wasm` non modificati. Non è l’app ufficiale di Stockfish.
- [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 (BSD-2), puzzle dal database di Lichess (CC0), pezzi di Colin M.L. Burnett.

Struttura: `app/` l’app (HTML + moduli JS + dati), `android/` il guscio Android e gli script di compilazione, `tests/` i test (`node --test tests/*.test.mjs`), `guide/` la documentazione del metodo di allenamento, `docs/` il sito.

Compilare l’APK: `android/build_apk.sh full` (servono Java, aapt2, dx/d8, zipalign, apksigner e una propria chiave).

## Privacy
Nessun dato raccolto: tutto resta sul telefono. [Informativa completa](https://raw.githack.com/cripizz080-arch/scacchi-sf19/gh-pages/index.html#privacy).
