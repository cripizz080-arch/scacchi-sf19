# SF19 4.0 — "Total transformation": audit, scelte e verifica

## 1. Audit dell'app 3.9 (prima di modificare)

| Area | Stato trovato | Decisione |
|---|---|---|
| Aspetto | Palette e componenti quasi identici a Chess.com (verde #81b64c, scacchiera verde/crema, pulsanti a "gradino", fumetto bianco). Font Figtree scaricato da Google a ogni avvio: senza rete l'app cambiava carattere. | Nuova identità "Onice e ottone"; font inclusi nell'app. |
| Navigazione | 7 schede in basso (Home, Allena, Tattica, Maestro, Partite, Progressi, Repertorio): etichette a 10 px, due schede per le partite, due per i progressi. | 5 sezioni; le pagine secondarie diventano sottosezioni. |
| Home | Lunga, con lega, punti settimanali, obiettivi, missioni e quattro riquadri tutti insieme. | Home corta e contestuale; lega e obiettivi nel Profilo. |
| Puzzle | Già presenti: intensivo adattivo, Sopravvivenza, Sfida a tempo, temi, Woodpecker, errori dalle partite, calcolo. Mancavano: sfida quotidiana, scelta per difficoltà, giocare la posizione dopo il puzzle, ripasso degli errori come modalità a sé, tattica mista senza preferenza di tema. | Hub riprogettato; aggiunte le modalità mancanti. |
| Gioca | Partita contro Stockfish 19 con forza, tempo, cronometro, notazione, salvataggio, analisi: già funzionante. | Conservata; resa la prima azione della sezione. |
| Maestro | Analisi, errori spiegati, cause, esercizi, collegamento al profilo: presenti. Mancava il ripasso guidato della partita. | Aggiunto "Rivivi la partita". |
| Profilo | Dati sparsi tra Progressi, Profilo tattico e Settimana; nessun posto per i rating ufficiali. | Nuova pagina Profilo; rating dichiarati separati dalle stime. |
| Prestazioni | Caricamento della pagina ≈ 950 ms in simulazione (Pixel 7), di cui una parte per i font Google. | Font locali (60 KB): ≈ 190 ms. |
| Stockfish 19 | Invariato (lite/single e rete grande nella versione completa). | Non toccato. |
| Dati | localStorage (`train`, `games`, `rep2`, `prefs`, `sess`). | Solo campi nuovi (`daily`, `dailyHist`, `dailyBest`, `prefs.ext`); nessun campo rimosso o rinominato. |

## 2. Design system
- **Colori**: fondo onice `#0B0E13`, superfici `#12161D/#171C25/#202734`, testo avorio `#F3F1EA`, accento ottone `#D4A24C`; colori di stato: menta (giusto), corallo (errore), ghiaccio (informazione), viola (calcolo), brace (sfide).
- **Tipografia**: Fraunces (titoli e numeri importanti), Manrope (interfaccia). Licenza SIL OFL, file in `app/fonts/`.
- **Allenatore**: "foglio avorio" con filo d'ottone, come un formulario di partita.
- **Scacchiera**: tema predefinito "Ardesia" (avorio e blu ardesia), ombra profonda e angoli arrotondati; gli altri temi restano.
- **Componenti**: selettore a pillola (`.seg2`), riquadro principale (`.hero4`), statistiche (`.stats4`), accessi rapidi (`.quick4`), modalità (`.mode4` con colore per famiglia), sfida del giorno (`.daily4`), barre e grafico del profilo.
- **Animazioni**: comparsa breve delle sezioni solo quando cambi pagina; disattivate con "riduci movimento".

## 3. Cosa è stato realizzato
1. Barra a 5 sezioni: Home · Puzzle · Allena (Percorso, Repertorio) · Gioca (Gioca, Maestro) · Profilo (Profilo, Competenze, Settimana).
2. Home: sessione di oggi, livello, 4 numeri, accessi rapidi (Puzzle, Sfida, Gioca, Maestro), il prossimo passo (sfida del giorno, debolezza n. 1, repertorio), missioni, debolezze. Al primo avvio cambia testo.
3. Puzzle: puzzle senza fine (adattivi), Sfida del giorno (5 puzzle fissi per la giornata, personalizzati), Tactical Rush, Sopravvivenza, Arena del calcolo, Caccia alle debolezze, Tattica mista (tema nascosto, nessuna preferenza di tema), Ripeti gli errori (solo quelli in scadenza), per difficoltà (4 livelli relativi alla tua stima), per tema, altri metodi, sessione di sola tattica, Woodpecker.
4. "Gioca da qui": dopo un puzzle giochi la posizione iniziale contro Stockfish 19 al massimo, per vedere le conseguenze delle mosse; a fine partita: rigioca, analizza, torna ai puzzle.
5. Maestro: "Rivivi la partita" si ferma su ogni tuo errore, errore grave o occasione mancata e ti chiede una mossa migliore, che Stockfish valuta.
6. Profilo: grafico dell'evoluzione (precisione per settimana e volume), stime interne SF19 con incertezza, rating FIDE/Chess.com/Lichess inseriti da te e mai modificati, temi dominati e da migliorare, record personali, obiettivi settimanali, calendario, traguardi, lega, aspetto.

## 4. Verifica (standard finale richiesto)
| Domanda | Risposta verificata |
|---|---|
| Identità visiva rinnovata? | Sì: palette, font, scacchiera, pulsanti, allenatore, barra. Alcune schermate interne (es. lezioni) ereditano i nuovi colori ma conservano la struttura della 3.9. |
| Più intuitiva / navigazione più semplice? | 7 → 5 sezioni, etichette più grandi, una sola azione principale per pagina. Non misurato su utenti reali. |
| Puzzle funzionano? | Sì: prova automatica `v40_t` (sfida del giorno, difficoltà, mista, ripasso, gioca da qui) più le prove precedenti. |
| Stockfish 19 funziona? | Sì: prove di gioco, analisi, valutazione delle varianti e "Rivivi". |
| Sistema adattivo su dati reali? | Sì: le scelte usano il registro degli esercizi, le stime per tema e le debolezze salvate. |
| Partite analizzabili? | Sì (prova `m4_t`, `g3_t`, `v40_t`). |
| Profilo riflette i progressi? | Sì: ogni numero viene dal registro degli esercizi; senza dati mostra "–". |
| Nuove modalità utilizzabili? | Sì, tutte avviabili dall'hub e coperte dalla prova `v40_t`. |
| Prestazioni migliorate? | Caricamento ≈ 950 → ≈ 190 ms nella stessa simulazione. |

## 5. Limiti dichiarati
- Il link a un'immagine su chatgpt.com indicato dall'utente non era raggiungibile dall'ambiente di sviluppo: il design non lo ha potuto seguire.
- Nessuna prova con utenti reali: intuitività e coinvolgimento sono ipotesi di progetto.
- La Sfida del giorno è personale (dipende dal tuo profilo), non una classifica condivisa: l'app non ha server.
- Nessun gioco online contro persone: servirebbe un server, che l'app non ha per scelta (privacy, gratuità).
