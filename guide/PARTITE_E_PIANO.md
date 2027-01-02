# SF19 Campo 5.2 — Partite, diagnosi e piano personale

## 1. Mappa tecnica (audit)

| Parte | File | Ruolo |
|---|---|---|
| Guscio e navigazione | `app/v5/app.js` | 4 schede: Allenamento, Gioca, **Partite** (nuova, contiene anche l'analisi di una singola partita), Progressi |
| Stato e dati | `app/v5/core.js` | progressi in `localStorage` (`pro5`), dati degli esercizi in JSON, `loadHard()` per la Sfida avanzata |
| Motore | `app/v5/engine.js` | Stockfish 19 in Web Worker (Lite o completo); invariato |
| Sessione automatica | `app/v5/coach5.js`, `app/v5/drill.js` | programma, scelta degli esercizi, ripasso dilazionato; ora riceve il bonus dalle partite e i blocchi `hard` e delle priorità |
| Laboratorio pattern | `app/v5/lab.js`, `app/v5/lab5.js` | invariato, riusato dal piano |
| Analisi di una partita (già presente) | `app/v5/play.js` | revisione sulla scacchiera; riusata da "Rivedi sulla scacchiera" |
| Cause d'errore (già presenti) | `app/src/review/errtype.js`, `app/src/learn/detect.js` | riusate dalla revisione automatica |
| **Nuovi moduli** | | |
| Client Chess.com | `app/v5/chesscom.js` | API pubblica, errori HTTP, 429 con attesa, richieste condizionali, sincronizzazione incrementale |
| Archivio partite | `app/v5/gamedb.js` | IndexedDB (le partite non stanno in localStorage) |
| Revisione automatica | `app/v5/review5.js` | classificazione mossa per mossa, occasioni, unica mossa, categorie d'errore, orologi |
| Diagnosi | `app/v5/diagnose.js` | profilo, debolezze con confidenza, esercizi dalle partite, trasferimento |
| Piano | `app/v5/plan5.js` | priorità, obiettivi, sessione di una priorità, fasce della Sfida avanzata |
| Automazione | `app/v5/queue5.js` | coda di sincronizzazione e analisi in background, pausa e ripresa |
| Interfaccia | `app/v5/games.js` | Collegamento, Archivio, "La mia intelligenza scacchistica" |
| Dati | `app/hard.json` | 2.407 puzzle difficili verificati |
| Generazione offline | `build/pick_hard.mjs`, `build/genhard.mjs`, `build/merge_hard.py`, `build/sfnode.mjs`, `build/review_check.mjs` | scelta, verifica con Stockfish 19, prova reale della revisione |

## 2. Chess.com

- Solo la [Published-Data API](https://www.chess.com/news/view/published-data-api): profilo, statistiche, elenco degli archivi mensili, partite di un mese. Nessuno scraping, nessun endpoint non documentato, nessuna password o token.
- Richieste una alla volta. Su 429 si aspetta e si riprova (2, 5, 12 s). 404, 410, 403 e 5xx hanno messaggi propri.
- Mesi passati scaricati una volta sola. Il mese in corso si rilegge: il browser rivalida con il suo ETag. Nel browser l'API non espone l'ETag né accetta intestazioni personalizzate (CORS), quindi ci pensa la cache HTTP.
- Identificativo della partita: `cc:<uuid>`; l'archivio salva per id, quindi niente doppioni. Sono escluse le varianti (Chess960 ecc.).
- Le partite non pubbliche si importano incollando il PGN (anche molte insieme); gli id dei PGN sono un hash di mosse, giocatori e data.

**Verifica reale (2 gennaio 2027)**: con il codice dell'app in Node, su un profilo pubblico noto:
- profilo e rating letti;
- 106 partite importate;
- seconda sincronizzazione con 0 nuove;
- profilo inesistente segnalato correttamente;
- una partita reale analizzata con Stockfish 19.

Il browser automatico di prova (Chromium headless) riceve invece un 403 dal filtro anti-bot di Chess.com; in quella prova l'API è stata simulata. Su un telefono vero non è stato provato.

## 3. Revisione automatica

Per ogni tua mossa: la posizione prima, le due migliori linee di Stockfish 19 (MultiPV 2) e la linea dopo la mossa. La perdita si misura in probabilità di vittoria, perciò in una posizione già vinta o già persa un calo di valutazione conta poco. Le soglie sono le stesse di prima: 10%, 20% e 30%. Se la partita era già persa (meno dell'8%), gli errori non vengono contati.

- **Occasione**: la mossa migliore vince materiale o dà matto, e nessun'altra mossa vince altrettanto. Si registra il motivo e se l'occasione è stata presa.
- **Unica mossa**: solo una mossa tiene e non vince materiale (consapevolezza difensiva).
- **Categorie interne**:
  - tattica: pezzo in presa, forchetta, inchiodatura, infilata, scoperta, matto, ultima traversa, combinazione, materiale;
  - calcolo: variante incompleta, candidata sbagliata, valutazione, risorsa avversaria;
  - strategia: struttura, spinta, pezzo, cambio, piano;
  - difesa: minaccia, difesa sbagliata, unica mossa;
  - tempo, solo con gli orologi: errori con meno di 30 secondi, mossa sotto i 3 secondi in un momento critico.
- **Non osservabili da una partita**: l'errore di visualizzazione e l'interruzione prematura del calcolo. Si misurano negli esercizi (calcolo alla cieca, laboratorio).

## 4. Diagnosi

- Un motivo è debole solo in rapporto alle occasioni: mancate diviso occasioni. Senza occasioni non c'è giudizio.
- **Confidenza**:
  - alta: almeno 6 osservazioni in almeno 4 partite;
  - media: almeno 3 in almeno 2;
  - bassa: tutto il resto. Le debolezze con confidenza bassa restano "da osservare".
- Importanza: limite inferiore di Wilson del tasso di errore, frequenza ogni 100 mosse, gravità e recenza (gli errori recenti pesano di più).
- Cadenze e colore si filtrano: il profilo si calcola su una cadenza alla volta. Se le guardi tutte insieme, la pagina lo segnala.
- L'ipotesi "poche candidate a confronto" compare solo con almeno 3 casi in 3 partite diverse, ed è scritta come ipotesi da verificare.

## 5. Piano e Sfida avanzata

- Fino a 5 priorità: prima quelle dalle partite (confidenza almeno media), poi i temi deboli degli esercizi (almeno 5 esercizi), poi i tipi del laboratorio sotto il 60%.
- Ogni priorità mostra:
  - il perché, con i numeri veri;
  - la confidenza della diagnosi;
  - cosa si allena;
  - la difficoltà;
  - un obiettivo misurabile;
  - i risultati finora;
  - il prossimo ripasso.
- Sessione di una priorità, in quest'ordine:
  1. posizioni delle tue partite;
  2. esercizi mirati sul tema;
  3. laboratorio (discriminazione, candidate, avversario);
  4. minacce o calcolo, se servono;
  5. Sfida avanzata sul tema;
  6. prova finale a tema nascosto (trasferimento).
- La sessione automatica quotidiana riceve un bonus per i temi delle debolezze con confidenza almeno media. Un tema mancato nelle partite si apre subito, anche se nel percorso arriverebbe dopo.
- **Fasce della Sfida avanzata**, relative al tuo livello di allenamento (non certificano un Elo):

  | Fascia | Difficoltà rispetto al tuo livello | Complessità minima |
  |---|---|---|
  | Advanced | +150–400 | nessuna |
  | Expert | +400–700 | 5 |
  | Elite | +700 o più | 6 |

  La complessità conta le mosse da trovare, i motivi, le mosse tranquille, le mosse difensive e i motivi rari.
- **Verifica dei puzzle**: puzzle Lichess (CC0) con rating ≥ 1850, deviazione ≤ 80, popolarità ≥ 85 e almeno 400 tentativi. Per ogni mossa di chi risolve, Stockfish 19 completo a profondità 14:
  - la mossa della soluzione dev'essere la migliore, o equivalente entro 30 centipedoni;
  - se un'altra mossa è altrettanto buona, il puzzle si scarta. Fa eccezione la prima mossa: l'alternativa diventa una risposta accettata.

  Esito: 2.407 accettati su 2.533. Scartati 122 con vantaggio iniziale sotto 2 pedoni e 4 ambigui.

## 6. Limiti

- Soglie, pesi e confidenze sono scelte di progetto: non sono state validate su giocatori reali.
- La causa di un errore è una stima dagli indizi della posizione, non la lettura del tuo pensiero.
- Nella versione dentro claude.ai le richieste verso Chess.com possono essere bloccate: in quel caso si usa l'app Android o l'importazione PGN.
- L'analisi usa di norma Stockfish 19 Lite, 300 ms per posizione. "Approfondita" usa il motore completo, se c'è.
- La sincronizzazione automatica avviene mentre l'app è aperta: un'app web non può girare in background ad app chiusa.
