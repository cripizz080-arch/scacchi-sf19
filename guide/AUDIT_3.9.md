# SF19 Evolution: audit e piano (versione 3.9)

Questo documento è stato scritto prima di modificare il codice (fase A e B), poi aggiornato con ciò che è stato fatto davvero (fasi C–G).
Le misure vengono dal codice e da un telefono simulato (Pixel 7, Playwright), non da utenti reali.

## Fase A: audit dell'app esistente (3.8.0)

### Architettura
- Una pagina `app/index.html` (circa 414 KB, oltre 300 funzioni) con uno script modulo, e 29 moduli puri in `app/src/`: `core` (regole, orologio), `engine` (forza di Stockfish), `review` (classificazione e spiegazione degli errori), `learn` (curriculum, repertorio, strutture), `train` (modello delle competenze, ripetizione, sessioni, tattica, profilo).
- La logica nuova degli ultimi rilasci sta nei moduli puri, provati con `node --test` (141 test). L'interfaccia sta tutta in `index.html`: è il punto più fragile, coperto da 17 prove automatiche nel browser.
- Dati: tutto in `localStorage` del telefono, chiave `train` (profilo, ripassi, registri), `games` (partite analizzate), `rep2` (repertori), `prefs`. Nessun server, nessun account.

### Motore Stockfish 19
- Versione leggera (WebAssembly, 7 MB) per analisi e controlli negli esercizi; versione completa NNUE (circa 100 MB, in 7 parti) nell'APK completa.
- Funziona bene. Ricerche brevi (profondità 11–14, 1–2,5 s) per giudicare le mosse durante gli esercizi; MultiPV 3 nell'analisi delle partite.

### Puzzle
- 9.973 esercizi: puzzle Lichess (licenza CC0) controllati con Stockfish, con un colpo unico (le altre mosse valgono molto meno), più posizioni generate e verificate.
- 24 temi, ripetizione dilazionata (ispirata a FSRS), posizioni sorelle dopo un errore, Woodpecker, Sopravvivenza, Sfida a tempo.

### Cosa funziona
- Modello per competenze e per tema con incertezza; rilevatore statistico delle debolezze (3.8).
- Maestro: ogni errore delle partite è spiegato (perché è un errore, minaccia, idea, come ragionare, principio, causa probabile) e diventa esercizio.
- Processo completo (candidate → variante → valutazione) giudicato da Stockfish.
- Test automatici ampi.

### Criticità trovate
1. **Cinque modi diversi di decidere "cosa fare oggi"**: Programma di oggi (Home), Sessione guidata (Home), Allenati ora (Allena, uguale alla precedente), Tattica di oggi (Tattica), Missioni del giorno. Si sovrappongono e non si parlano.
2. **Meccanismi che la richiesta esclude**: forziere con premio a sorpresa (ricompensa casuale), punti doppi a tempo, "fuoco" da salvare ogni giorno con messaggi di perdita, retrocessione in lega ("a rischio"), trofei basati sulla serie di giorni.
3. **Tipi di errore incompleti**: il registro distingueva "colpo non visto", "variante interrotta", "mossa affrettata", ma non la minaccia avversaria trascurata né la combinazione trovata senza la conclusione.
4. **Debolezze**: solo i temi tattici, al massimo 2 alla volta; nessuna debolezza di processo (come pensi).
5. **Missioni** uguali per tutti (scelte dal giorno), premiano la quantità.
6. **Calcolo profondo**: la minaccia avversaria c'era solo nel Laboratorio; risultato e processo erano un unico punteggio.
7. **Maestro**: gli errori delle partite non erano collegati al profilo delle debolezze.
8. **Sessioni**: chiudendo l'app a metà si perdeva il piano; nessuna pausa suggerita.
9. **Progressi**: due serie di "domande dell'allenatore" (sei e cinque) nella stessa pagina; mancavano errori ripetuti e tempo di calcolo.
10. **Caricamento**: `learn.json` (1,8 MB) caricato prima di mostrare la Home.

### Cosa si elimina o si accorpa
- Programma di oggi, Sessione guidata, Allenati ora, Tattica di oggi → **una sola Sessione di oggi** (con variante "solo tattica" in Tattica).
- Missioni fisse → missioni costruite sulle debolezze.
- Forziere, punti doppi, fuoco da salvare, retrocessione → tolti (i dati salvati restano, non si cancella nulla).
- Le cinque domande ripetute → in un riquadro chiuso dentro Progressi.

## Fase B: architettura

Un nuovo modulo puro, `app/src/train/today.js`, con test in `tests/today.test.mjs`:
- `errCategory`: i 5 tipi di errore richiesti.
- `pwStep`: tipi di errore ricorrenti come debolezze di processo, con obiettivo e verifica.
- `topWeak`: le 5 debolezze principali (temi, abitudini, competenze), con peso decrescente al migliorare.
- `todayPlan`: un solo generatore di sessione.
- `missionsToday`, `weekGoals`, `milestones`, `repeatRate`, `calcTime`, `logAcc`.

`index.html` usa il modulo; i vecchi generatori restano nel codice solo come ripiego interno.

## Fasi C–G: cosa è stato fatto

| Richiesta | Stato | Dove |
|---|---|---|
| Profilo dinamico (precisione, tempo, errori ricorrenti, candidate, calcolo, minacce, visualizzazione, temi) | fatto, sopra il profilo 3.8 | Profilo tattico |
| 5 tipi di errore | fatto, regole dichiarate nella pagina | `errCategory` |
| Puzzle sulle debolezze, difficoltà progressiva | fatto | `todayPlan` |
| Posizioni con minacce nascoste, risorse difensive | fatto: "Difesa dell'avversario" (prevedi la sua risposta) | sessione, missioni |
| Mossa apparentemente migliore sbagliata | fatto: "La mossa evidente" | sessione, missioni |
| Posizioni con più candidate, realistiche | già presenti (Mosse candidate; puzzle da partite vere) | — |
| Laboratorio di calcolo profondo (5 passi, risultato ≠ processo) | fatto | Calcolo profondo |
| 5 debolezze con livello, cronologia, esercizi, obiettivo, verifica | fatto | Home, Profilo |
| Meno esercizi su un tema che migliora | fatto: il peso scende fino a un terzo | `topWeak` |
| Ripetizione dilazionata degli errori | già presente (3.x), invariata | `srs.js` |
| Maestro collegato al profilo | fatto: punto 10 di ogni errore spiegato | Maestro |
| Missioni e obiettivi personali, traguardi di competenza | fatto | Home, Progressi |
| Durata configurabile, pausa, interruzione senza perdite | fatto | Sessione di oggi |
| Sessione automatica all'apertura | fatto: in cima alla Home | Home |
| Compattazione | fatto: vedi sopra | tutta l'app |
| Misure: errori ripetuti, tempo di calcolo, consolidate, trasferimento | fatto | Profilo tattico |

## Cosa non è stato fatto, e perché
- **Validazione su giocatori reali**: non è possibile da qui. Le soglie sono scelte di progetto, provate con simulazioni.
- **Puzzle generati da zero con Stockfish sul telefono**: troppo lenti e con troppi falsi positivi. "Difesa dell'avversario" e "La mossa evidente" usano i puzzle Lichess già verificati e lo dichiarano.
- **Riconoscere il tipo di errore con certezza**: è una deduzione da ciò che si osserva (tempo, mossa, ciò che lascia in presa), scritta in chiaro nella pagina.
