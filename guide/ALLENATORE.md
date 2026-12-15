# Scacchi SF19 — Piattaforma di formazione (versione 3.0)

Le sezioni 1–12 descrivono il motore di apprendimento introdotto nella 2.0; la sezione 13 descrive la piattaforma 3.0.

Documento tecnico delle modifiche. Ogni funzione risponde a una delle cinque domande:
**(1)** che cosa non so fare, **(2)** perché sbaglio, **(3)** quale esercizio mi serve adesso,
**(4)** quando ripassare, **(5)** come verifico di essere migliorato.

---

## 1. Analisi del sistema precedente (v1.9)

| Componente | Come funzionava | Problema |
|---|---|---|
| Ripasso (`coach.js` `schedule`) | 5 scatole fisse 1/3/7/21/60 giorni; un errore riporta a zero | Intervalli uguali per tutti; giusto o sbagliato e basta (niente tempo, tentativi, aiuti, sicurezza); **un puzzle nuovo risolto non veniva mai rivisto**, quindi non si verificava la conservazione |
| Livello | Un solo punteggio Elo per tutto (`updateRating`) | Tattica, calcolo, visualizzazione, difesa… confuse in un numero |
| Statistiche per tema (`th`, `skills`) | Contatori cumulativi ok/n | Il passato remoto pesava come ieri; nessuna incertezza; nessuna correzione per le risposte a caso |
| “Allenati ora” (`nextTask`) | Ripassi, poi cicli fissi `count % 3`, `count % 5`, scelta casuale nel pool | Proporzioni fisse, non dipendenti dai bisogni; durata non scelta dall'utente |
| Cinture (`beltProgress`) | Avanzamento = **numero di puzzle risolti** sui temi | Si saliva per volume, non per competenza dimostrata; l'esame poteva contenere esercizi già visti |
| Difficoltà degli esercizi | `rating` assegnato in modo approssimativo dai generatori (fondamentali 551–950 casuali) | Difficoltà dichiarata non verificata |
| Database | Mai validato in blocco | Vedi §7: 258 esercizi errati o mal classificati |
| Errori delle partite | Due categorie (calcolo/strategia) | Nessuna causa più fine, nessun esercizio derivato oltre la posizione stessa |

Cosa è stato **mantenuto**: Stockfish 19 (lite e completo), tutti gli esercizi validi, lezioni, metodi dei grandi maestri,
calcolo sui diagrammi, torneo, statistiche settimanali, partite, revisione. Il vecchio “Allenati ora” (`startSmart`)
resta nel codice ma il pulsante ora avvia la sessione giornaliera.

---

## 2. Profilo multidimensionale — `src/train/model.js`

13 competenze stimate separatamente: tattica, calcolo delle varianti, visualizzazione, riconoscimento degli schemi,
individuazione delle minacce, difesa, strategia, valutazione, gestione del vantaggio, finali, aperture, profilassi,
mosse candidate.

**Stima (Glicko semplificato).** Per ogni competenza: livello `mu` e deviazione `rd` sulla scala di difficoltà degli esercizi.
Ogni esercizio aggiorna le competenze che allena con un peso (`skillsOf`): es. forchetta → tattica 1, schemi 0,7;
“Cosa minaccia?” → minacce 1, profilassi 0,7, difesa 0,4.

- Probabilità attesa `E = 1 / (1 + 10^(−g·(mu − d)/400))`, `d` = difficoltà dell'esercizio.
- **Correzione per il caso** (scelta multipla): `E' = c + (1 − c)·E` con `c` = probabilità di indovinare
  (2 opzioni 0,5; 3 opzioni 0,33; 5 opzioni 0,2). Una risposta giusta a caso sposta poco la stima.
- `rd` cala con le prove e **cresce con l'inattività** (`rdNow`, 12 punti/giorno in quadratura).
- Per ogni competenza si registrano: prove, % giuste, tempo medio (media mobile), ultime 12 prove,
  giorni distinti, difficoltà risolte, errori ricorrenti per motivo, ultima verifica.

**Stato** (`status`): *da valutare* (< 6 prove) → *in apprendimento* → *da verificare* → *acquisita*, oppure *in regressione*.
“Acquisita” richiede **tutte** queste condizioni:
- almeno 10 prove;
- limite inferiore di Wilson (z = 1,64) delle ultime 12 ≥ 60%;
- almeno 2 giorni diversi;
- una **verifica superata** negli ultimi 45 giorni, cioè un esercizio più difficile proposto a sorpresa.

Così una serie fortunata non basta per dichiarare acquisita una competenza.

**Migrazione dei vecchi dati** (`seedFromLegacy`): le statistiche per tema già salvate diventano una stima iniziale
con incertezza alta (rd ≥ 160) e l'indicazione “stima iniziale ricavata dai vecchi dati”. Nessun dato inventato.

---

## 3. Apprendimento adattivo — `src/train/srs.js`

Ogni esercizio affrontato ha una **scheda** con cronologia (ultimi 12 tentativi: esito, tempo, aiuti, sicurezza dichiarata).

**Voto del tentativo** (`gradeAttempt`):

| Situazione | Voto |
|---|---|
| sbagliato, suggerimento o soluzione | 1 |
| giusto al secondo tentativo, oppure “incerto”/“a caso”, oppure molto lento (> 2,5 × tempo atteso) | 2 |
| giusto | 3 |
| giusto, veloce (< 0,5 × atteso) **e** dichiarato “sicuro” | 4 |

**La velocità da sola non rende mai “facile”** una risposta: serve anche la sicurezza dichiarata.
Dopo ogni esercizio risolto l'app chiede *Sicuro / Incerto / A caso*: i tre pulsanti sostituiscono “Avanti”, quindi nessun tocco in più.

**Intervalli dinamici** (modello stabilità/recuperabilità, ispirato a FSRS):
- `R = (1 + t/(9S))^−1` è la probabilità di ricordare; l'intervallo è circa `S` giorni (R = 90%).
- Primo incontro: S = 1,5 / 4 / 8 giorni per voto 2/3/4; sbagliato → si riprova **fra 10 minuti** nella stessa sessione.
- Successo: S cresce di `GROW[voto] × (11 − D)/9 × (1,3 − R) × 2 × S^−0,08`, cioè di più se il voto è alto,
  se l'esercizio è facile per te (D basso) e se il ricordo era già sbiadito (effetto spaziatura).
- Errore: S × 0,25 (non si azzera), difficoltà personale D + 1,2.
- Variazione deterministica ±6% per non far scadere tutto lo stesso giorno.
- **Due errori di fila**: la scheda viene segnata `prep` e la sessione inserisce prima un **esercizio preparatorio** più semplice dello stesso tipo.
- Ritenzione misurata (`measuredRetention`): esercizi rivisti dopo almeno 2 giorni e risolti bene.

Esempio verificato dai test: quattro successi “bene” consecutivi portano l'intervallo oltre 3 settimane;
lo stesso esercizio ripassato in ritardo e risolto guadagna più stabilità di uno ripassato in orario.

---

## 4. Errori delle partite → lezioni — `src/review/errtype.js`

Per ogni errore delle tue partite analizzate (errore grave, svista o occasione mancata, solo mosse del colore “Tu”;
mai “ogni mossa diversa dalla prima del motore”: serve una perdita di almeno il 10% di probabilità di vittoria):

1. **Causa probabile** fra nove categorie, con gli indizi che la giustificano:
   errore tattico, errore di calcolo, minaccia non vista, errore difensivo, errore strategico, scelta delle candidate,
   valutazione sbagliata, errore di finale, errore di apertura. È scritta come *causa probabile*, mai come certezza psicologica.
2. **Esercizi derivati**:
   - *la posizione*: trova la mossa migliore; sono accettate tutte le mosse entro il 3% della migliore;
   - *la risposta che hai concesso* (per minacce e calcolo): dopo la tua mossa, gioca tu la risposta forte dell'avversario.
3. **Programmazione**: entrano nella sessione (circa il 20% del tempo) e poi nel ripasso con la loro scheda.
4. **Profilo**: ogni errore conta una volta, con peso 0,5, come prova contro le competenze coinvolte.

---

## 5. Sessione giornaliera — `src/train/session.js`

L'utente sceglie solo la durata: **Breve 12 min, Media 25, Approfondita 45**. L'allenatore compone la sessione:

- **Ripassi in scadenza** (~30–38%), prima quelli con R più basso. Se una scheda è bloccata (`prep`), prima va un esercizio preparatorio.
- **Errori delle tue partite** (~20%).
- **Punti deboli**: le 3–4 competenze con priorità più alta.
  `priorità = (obiettivo − mu)/200 + (rd − 80)/300 + 1,2 se in regressione + 0,4 se da verificare + tempo dall'ultima prova`.
  Così entrano sia le competenze deboli sia quelle ancora poco misurate.
- **Tattica nuova** alla difficoltà che dà circa l'80% di riuscita (stima − 250), **calcolo profondo** (Calcola fino in fondo) e **visualizzazione**.
- **Verifica a sorpresa**: un esercizio 150 punti sopra la stima su una competenza “da verificare”/“acquisita” non verificata da 3 settimane.
- **Pratica intercalata**: mai due esercizi della stessa competenza di fila quando possibile, al massimo due ripassi di fila,
  al massimo un esercizio dello stesso tipo ogni ~10 minuti.
- Ogni voce mostra il suo **perché**, per esempio “Ripasso: l'hai visto 4 giorni fa, probabilità stimata di ricordarlo 71%”.
- Fine sessione: risolti al primo colpo, ripassi ricordati e variazione di ogni competenza con il suo intervallo di incertezza.

---

## 6. Calcolo profondo

- **Processo completo** (nuovo):
  1. scegli fino a 3 candidate;
  2. inserisci la variante sul diagramma fermo;
  3. giudichi la posizione finale.

  Stockfish confronta ogni passo: candidate contro le sue 3 migliori, ogni semimossa della variante, la tua valutazione contro la sua.
  Ogni parte aggiorna la sua competenza (candidate, calcolo, valutazione). La soluzione non viene mai mostrata prima della risposta.
- Già presenti e ora collegati al profilo: Calcola fino in fondo (con punteggio parziale), Visualizza la variante,
  Quale variante è migliore, Mosse candidate, Valuta la posizione, Cosa minaccia.
- Limite: non c'è ancora un banco dedicato alle **mosse intermedie** né alle **risorse difensive**: il riconoscimento
  automatico affidabile di questi schemi richiede un generatore dedicato e non è stato inventato.

---

## 7. Validazione del database — `build/validate.mjs` + `build/merge_validate.py`

Tutti i 3767 esercizi controllati con Stockfish 19 lite (profondità 14, MultiPV 3):
FEN valida, mosse legali, ogni mossa del risolutore e risposta dell'avversario, alternative valide, coerenza del tema, doppioni, difficoltà.

| Risultato | Numero |
|---|---|
| Esercizi controllati | 3767 |
| Messi in quarantena (restano nel file con il motivo, l'app non li propone) | 258 |
|  — tema dichiarato non presente (es. “pezzo gratis” che in realtà è uno scambio alla pari) | 125 |
|  — soluzione sbagliata | 49 |
|  — minaccia non reale | 55 |
|  — seguito della variante sbagliato | 28 |
|  — posizione non valida | 1 |
| Soluzioni alternative valide aggiunte (mai tolta la principale) | 1231 |
| Difese “accettate” tolte perché Stockfish le considera perdenti | 60 |
| Difficoltà dichiarata lontana oltre 400 punti da quella stimata | 241 |
| Doppioni | 0 |

Ogni esercizio ha ora `d`, una stima euristica della difficoltà:
- mosse forzanti più facili, mosse tranquille più difficili;
- +140 per ogni mossa in più del risolutore;
- numero di mosse legali;
- +120 se la seconda mossa migliore è vicina.

È una stima, non una verità: per te conta anche la difficoltà personale D della scheda.
Gli originali sono in `build/data_backup/`, il rapporto completo in `build/validation_report.json`.

---

## 8. Progressione agonistica — `src/train/path.js`

Le cinture restano sei. L'**esame si sblocca solo quando le competenze richieste sono dimostrate**: per ognuna,
`mu − rd` (stima prudente) ≥ soglia, con almeno 8 prove.

| Cintura | Competenze richieste (soglia) |
|---|---|
| Bianca | schemi 650, minacce 600, difesa 600 |
| Gialla | tattica 850, schemi 850, minacce 750 |
| Arancione | tattica 1000, schemi 950, calcolo 850 |
| Verde | calcolo 1050, visualizzazione 1000, minacce 950 |
| Blu | finali 950, gestione del vantaggio 1000, valutazione 950 + finali base e Stockfish 1200 battuto |

- **Esame**: 15 esercizi **mai visti né in ripasso**, temi alternati e bilanciati, al massimo 2 errori in tutto
  e **al massimo 1 per tema**, 30 secondi l'uno.
- **Esercizi preparatori**: lezioni della cintura (entrano automaticamente in testa alla sessione) e abilità indicate sulla scheda della cintura.
- **Verifica di mantenimento** ogni 30 giorni: 8 esercizi mai visti dei temi delle cinture già conquistate, al massimo 1 errore.
  Se non è superata, la cintura non viene tolta ma il risultato resta registrato e quei temi tornano nelle sessioni.

---

## 9. Progressi — schermata “Progressi: le 5 domande”

1. **Cosa non so fare**: le competenze misurate, dalla più lontana dall'obiettivo. Per ognuna:
   stima con intervallo (barra), obiettivo, stato, prove, % giuste, tempo medio, stabilità, difficoltà raggiunta,
   ultima prova, verifica, errori ricorrenti. Le competenze con meno di 6 prove sono elencate a parte come “da misurare”.
2. **Perché sbaglio**: cause probabili degli errori in partita e motivi sbagliati in 3 settimane su 4.
3. **Cosa mi serve adesso**: le prime voci della prossima sessione, con il loro perché.
4. **Quando ripassare**: da ripassare oggi, prossimi 7 giorni, in apprendimento / in consolidamento / consolidati.
5. **Sono migliorato davvero?**:
   - ritenzione misurata (con limite di Wilson) e ultimi 30 giorni;
   - esami e verifiche;
   - grafico dell'evoluzione delle competenze;
   - storico delle sessioni.

Le stime sono dichiarate come stime sulla scala di difficoltà degli esercizi: **non sono un Elo FIDE** e non derivano dalla precisione delle partite.

---

## 10. Dati: compatibilità, migrazione, backup

- Versione dei dati `v: 3`. All'avvio `migrateTrain()`:
  1. salva una copia completa in `train_backup_v2`;
  2. converte il vecchio ripasso a scatole in schede (stessa scadenza; stabilità pari all'intervallo della scatola);
  3. semina il profilo dai vecchi contatori.

  I vecchi campi restano intatti.
- **Copia di sicurezza** nella schermata Progressi:
  - *Copia backup* mette negli appunti un testo con allenamento, preferenze e partite;
  - *Ripristina* lo reinserisce, dopo aver salvato lo stato attuale in `train_backup_before_restore`.

  Funziona anche nell'app Android, perché non dipende dal download di file.
- Prestazioni: nessun calcolo pesante all'avvio. Il profilo dalle partite è memorizzato, la cronologia di ogni scheda è limitata a 12 voci,
  il registro dei motivi a 3000 e l'istantanea giornaliera delle competenze a 120 giorni.

---

## 11. Test

- **Unità** (`node --test tests/`): 97 test, fra cui:
  - voti e intervalli;
  - migrazione;
  - stima con correzione per il caso;
  - stati delle competenze e regressione;
  - sessione (durata, varietà, verifica, punti deboli);
  - cinture ed esami;
  - nove cause di errore;
  - **simulazione di un allievo** (vedi sotto).
- **Simulazione** (`tests/sim.test.mjs`): un allievo con livelli veri noti si allena 30 sessioni da 25 minuti.
  - Le stime arrivano in media entro 100–120 punti dal vero. Tattica 991 contro 1100, minacce 769 contro 700,
    visualizzazione 878 contro 900, difesa 803 contro 800. Il calcolo è sottostimato (825 contro 950) perché i suoi
    esercizi coinvolgono anche la visualizzazione.
  - Il punto debole (minacce) riceve circa il doppio del lavoro della tattica: 201 contro 103 unità pesate.
- **Interfaccia** (Playwright, telefono emulato):
  - `v3_t`: migrazione, sessione completa con domanda di sicurezza, processo completo, esame con requisiti, verifica di mantenimento, backup;
  - `g3_t`: partita analizzata → causa probabile → esercizio nella sessione → profilo;
  - più tutti i test precedenti.

  `smart_t`, `smart2_t` e `belt_t` sono stati ritirati (`build/retired/`): verificavano il vecchio “Allenati ora”
  e l'avanzamento a conteggio, sostituiti per scelta.
- Confronto con Stockfish su casi reali: tutte le soluzioni del database (§7), le cause sulle partite di prova,
  le varianti del processo completo giudicate semimossa per semimossa.

## 12. Limiti noti

- La difficoltà `d` è una stima euristica: con i tuoi dati la difficoltà personale D di ogni scheda la corregge, ma non esiste una calibrazione su molti giocatori.
- Le soglie delle cinture e i pesi esercizio→competenza sono scelte ragionate, non tarate su dati reali: andranno riviste con l'uso.
- Le aperture hanno poco materiale (solo le partite dei maestri): non c'è un allenatore del repertorio.
- Mosse intermedie e risorse difensive non hanno ancora un banco dedicato.
- L'app non è stata provata su un telefono vero, solo su telefoni emulati.

---

## 13. Versione 3.0 — la piattaforma

### Navigazione e interfaccia
- Sette sezioni: Home, Allena, Accademia, Maestro, Partite, Progressi, Repertorio. Su telefono la barra è in basso, su computer in alto.
- Le pagine senza scacchiera occupano tutta la larghezza; la scacchiera compare solo quando serve (esercizi, esempi, revisione, partite).
- Due difetti trovati con i test sul telefono emulato e corretti:
  - la barra fissa copriva l’ultimo pulsante delle pagine (aggiunto uno spazio in fondo);
  - la barra copriva anche i comandi della revisione (ora restano appena sopra la barra).
- La Home mostra: obiettivo del giorno, che cosa farà la sessione e perché, le 4 competenze con più bisogno (stima e incertezza), Il mio maestro, la prossima lezione consigliata, i ripassi del repertorio, il torneo o la partita lenta.

### Accademia — `src/learn/curriculum.js`, `detect.js`, `structure.js`
- 42 lezioni in 4 materie: tattica 15, strategia 12, aperture 7, calcolo e visualizzazione 8.
- Ogni lezione ha 5 passi:
  1. teoria (con “Come riconoscerlo” e il principio);
  2. esempio commentato mossa per mossa;
  3. 4 esercizi guidati (con Maestro e suggerimenti);
  4. 3 esercizi senza suggerimenti;
  5. verifica finale di 5 esercizi mai visti, superata con 4.
- Gli esercizi tattici vengono dal database validato, classificati automaticamente da `analyzeLine` su ogni mossa della soluzione. La classificazione si basa su fatti verificati: chi difende quale casa prima e dopo ogni mossa.
- Esercizi per tema:

  | Tema | Esercizi |
  |---|---|
  | Inchiodatura assoluta / relativa | 65 / 51 |
  | Forchetta | 84 |
  | Attacco doppio | 97 |
  | Attacco di scoperta | 95 |
  | Scacco di scoperta / scacco doppio | 12 / 7 |
  | Deviazione | 28 |
  | Eliminazione del difensore | 14 |
  | Attrazione / demolizione | 4 / 4 |
  | Sacrificio | 48 |
  | Matto in più mosse | 143 |
  | Combinazione | 76 |
  | Interferenza | 1 |
  | Infilata | 103 |
  | Traversa | 98 |

- Le condizioni sono state rese più severe dopo un controllo a mano, che aveva trovato falsi positivi (per esempio una semplice cattura di donna scambiata per “eliminazione del difensore”). I temi con pochi esercizi lo dichiarano nella lezione invece di riempirla con esercizi fuori tema.
- Strategia, con domande a risposta calcolata in modo deterministico (`structure.js`, 160 posizioni per tipo): pedoni isolati, doppiati, arretrati e passati, avamposti, colonne aperte e semiaperte, maggioranze, pezzo peggiore. In più 49 posizioni tranquille in cui Stockfish conferma una mossa migliore chiaramente superiore.
- Aperture:
  - 237 posizioni d’apertura (sviluppo e centro) in cui sono accettate tutte le mosse entro 0,35 pedoni dalla migliore;
  - 5 trappole verificate (la soluzione è la mossa migliore di Stockfish). Il testo della trappola dell’elefante è stato corretto dopo il controllo della posizione finale: il guadagno è un pezzo per un pedone.
- Calcolo: lezioni collegate agli allenamenti esistenti (candidate, varianti forzate, minacce, visualizzazione, memoria, confronto, processo completo) e alla nuova **scacchiera mentale**:
  - chi attacca una casa, dopo aver visto la posizione per pochi secondi;
  - posizioni descritte a parole con domande sugli scacchi;
  - 7 livelli di difficoltà.

### Il mio maestro — `src/learn/mentor.js`
- Per ogni errore di partita (errori gravi, sviste e occasioni mancate, solo le mosse del colore “Tu”):
  1. la mossa giocata;
  2. la migliore con la sua linea;
  3. perché è sbagliata (risposta dell’avversario, probabilità di vittoria prima e dopo, linea);
  4. la minaccia non vista (solo se la risposta è forzante);
  5. l’idea giusta (che cosa fa la mossa migliore e, per gli errori tattici e di calcolo, lo schema);
  6. come ragionare;
  7. il principio;
  8. la posizione da riprovare;
  9. la lezione collegata;
  10. gli esercizi.

  Il diagramma mostra in rosso la mossa giocata e in verde la migliore.
- La causa è sempre presentata come probabile, con gli indizi, mai come un giudizio psicologico.
- **Enciclopedia dei miei errori**: per causa e per schema, quante volte, negli ultimi 30 giorni rispetto ai 30 precedenti in proporzione alle partite giocate, con la tendenza (in miglioramento, stabile, più frequente, nuovo).
- **Laboratorio delle posizioni critiche**:
  1. candidate;
  2. minaccia avversaria (giudicata da Stockfish come la migliore mossa avversaria se toccasse a lui, contata solo se vince materiale o dà matto);
  3. variante;
  4. valutazione.

  Solo alla fine si vede l’analisi. Qualsiasi posizione della revisione si aggiunge con “＋ Laboratorio”.

### Tutor nei puzzle (pulsante “Maestro”)
1. Che cosa noti: materiale, pezzi vincibili, pezzi tuoi in presa.
2. Che cosa vuole l’avversario: le sue mosse forzanti, come se toccasse a lui.
3. Le tue candidate: quanti scacchi e quante catture hai.
4. Un indizio sullo schema.
5. Il pezzo da muovere.

I primi tre passi non contano come aiuto. L’indizio dà un punteggio parziale e un ripasso più ravvicinato.

### Repertorio — `src/learn/repertoire.js`
- Albero di varianti modificabile: le mosse giocate sulla scacchiera in “Studia e modifica” vengono aggiunte; c’è una nota per ogni mossa; si eliminano rami e si creano nuovi repertori.
- Caro-Kann già pronta: Avanzata (Short e g4), Classica 4…Af5, Karpov 4…Cd7, Cambio, Panov, Due cavalli, Fantasia. In tutto 91 mosse, 45 posizioni in cui tocca al Nero, con i piani spiegati. Controllata con Stockfish a profondità 16: nessuna mossa nera perde più di 0,28 pedoni.
- Allenamento:
  - giochi la tua parte e l’app risponde con le varianti dell’avversario salvate, preferendo quelle da ripassare;
  - una mossa fuori repertorio mostra la mossa giusta e la sua idea;
  - Stockfish dice se la tua mossa era comunque buona (in quel caso puoi aggiungerla come alternativa) o un errore teorico.
- Ogni posizione ha la sua scheda di ripetizione dilazionata, e i ripassi entrano anche nella sessione giornaliera.

### Partite e simulatore classico
- Cadenze 60+30 e 90+30, senza suggerimenti né controllo di sicurezza.
- I tempi di ogni mossa sono salvati nel PGN (`%clk`). Nella revisione la sezione “Tempo e qualità delle decisioni” mostra:
  - il tempo per mossa, colorato per qualità;
  - la perdita media nelle mosse veloci (meno di 30 secondi) rispetto a quelle lente (più di 3 minuti);
  - gli errori con il tempo impiegato.

### Stockfish e qualità delle analisi
- Le linee del motore riportano la profondità e un’etichetta rispetto alla migliore: buona alternativa (entro il 2% di probabilità di vittoria), giocabile (5%), imprecisa (10%), errore. Una nota ricorda che una valutazione a profondità limitata indica la tendenza, non la verità.
- **Rimossa la “stima” di rating calcolata dalla precisione della partita** (`estRating`): era proprio la falsa equivalenza da evitare.

### Rapporto settimanale (Progressi)
- Ore, esercizi e riuscita, confrontati con la settimana precedente.
- Le sei domande con risposte calcolate dai dati. Una competenza è dichiarata in crescita solo se il cambiamento supera una parte significativa dell’incertezza.
- Piano dei 7 giorni, lezioni completate, posizioni di repertorio allenate, competenze acquisite.
- Il tempo di allenamento è ora registrato per giorno (massimo 10 minuti per esercizio, per non contare le pause).

### Test della 3.0
- Unità: 106 test, fra cui:
  - riconoscimento degli schemi e struttura pedonale su posizioni costruite apposta;
  - coerenza delle 42 lezioni;
  - trappole;
  - repertorio (legalità, allenamento, modifica);
  - spiegazioni del maestro;
  - Enciclopedia;
  - scacchiera mentale;
  - rapporto settimanale.
- Interfaccia:
  - `v4_t`: navigazione, Accademia, lezione completa, tutor, struttura, scacchiera mentale, repertorio, simulatore;
  - `m4_t`: partita analizzata, spiegazione dei 10 punti, Enciclopedia, Laboratorio con minaccia, aggiunta dalla revisione;
  - tutti i test precedenti aggiornati alla nuova navigazione.

### Limiti noti della 3.0
- Temi tattici rari con pochi esercizi verificati: interferenza 1, attrazione 4, demolizione 4. Serve un generatore dedicato o le tue partite.
- La strategia “con il motore” ha poche posizioni (49 tranquille), perché il database nasce da esercizi tattici; per questo le lezioni di strategia usano soprattutto domande sulla struttura.
- Il repertorio iniziale copre solo la Caro-Kann; gli altri si costruiscono con l’editor.
- Interfaccia provata su telefono e computer emulati, non su un telefono Android fisico.

---

## 14. Versione 3.1 — più esercizi verificati e nuovi repertori

### Esercizi generati per i temi scarsi e per la strategia — `build/gen_rare.mjs`
- Stockfish gioca contro sé stesso partendo da posizioni casuali della raccolta di aperture, scegliendo a caso fra le mosse buone (entro 0,6 pedoni dalla migliore).
- Nel 30% delle mosse, dopo l’apertura, gioca una mossa plausibile ma più debole (da 1,5 a 6 pedoni peggiore), come fanno gli esseri umani. Serve solo a far nascere occasioni tattiche reali; l’esercizio è sempre la linea forzata corretta.
- Per la tattica valgono gli stessi criteri dei set originali:
  - la mossa di chi risolve è unica (almeno 1,5 pedoni meglio della seconda, oppure l’unico matto);
  - l’avversario gioca la difesa migliore, profondità 14;
  - alla fine c’è il matto o un vantaggio di almeno 2,5 pedoni.

  Lo schema lo assegna `analyzeLine`. Controllo a campione (per esempio Te8+ Rd5 Axf5 come deviazione del re) corretto.
- Per la strategia: posizioni tranquille, nessun pezzo in presa, valutazione entro ±2,5. La mossa migliore deve essere tranquilla e almeno 0,5 pedoni meglio della seconda; sono accettate le mosse entro 0,4 pedoni.
- Il generatore ha girato per 35 minuti su 4 processi, in 695 partite: 421 esercizi tattici nuovi e 549 posizioni di strategia, uniti senza doppioni (`build/merge_rare.py`). Le combinazioni di almeno 3 semimosse (300) sono finite anche in `lines.json`, per “Calcola fino in fondo” e “Processo completo”.

| Tema | Prima | Dopo |
|---|---|---|
| Deviazione | 28 | 48 |
| Scacco di scoperta | 12 | 30 |
| Scacco doppio | 7 | 17 |
| Eliminazione del difensore | 14 | 18 |
| Demolizione | 4 | 9 |
| Attrazione | 4 | 5 |
| Interferenza | 1 | 2 |
| Strategia: mossa tranquilla migliore | 49 | 540 |
| Strategia: torre sulla colonna aperta | 1 | 40 |
| Strategia: migliorare il pezzo peggiore | 4 | 29 |
| Strategia: avamposto | 1 | 5 |

Attrazione, demolizione e interferenza restano rare: sono rare anche nelle partite vere. Le lezioni lo dicono apertamente invece di proporre esercizi fuori tema.

### Repertori pronti
- **1.e4 e Italiana (col Bianco)**, 12 varianti, 61 posizioni tue:
  - Italiana lenta (Giuoco Piano con c3 e d3) e contro i Due cavalli;
  - Petroff, Philidor;
  - Siciliana Alapin (2…Cf6 e 2…d5);
  - Francese e Caro-Kann di spinta;
  - Scandinava (2…Dxd5 e 2…Cf6), Pirc, Alekhine.
- **Slava e sistemi contro 1.d4 (col Nero)**, 8 varianti, 39 posizioni tue:
  - Slava principale, 4.e3, di cambio;
  - Semi-Slava Meran;
  - contro London e Colle;
  - contro 1.c4 e 1.Cf3.

  Strutture vicine a quelle della Caro-Kann che già giochi.
- Verificati con Stockfish a profondità 16: nessuna mossa del lato allenato perde più di 0,25 pedoni (Bianco) o 0,26 (Nero).
- Le note sono scritte accanto alle mosse (`parseAnnotated`), così non possono finire sulla mossa sbagliata.
- Migrazione: chi aveva già la Caro-Kann (anche modificata) la conserva, i nuovi repertori si aggiungono, uno eliminato non ricompare (`rep2.defaults`). Verificato con `rep_t`.

---

## 15. Versione 3.2 — la sezione Tattica al posto dell’Accademia

Su richiesta, l’Accademia è stata tolta dall’app: le pagine delle lezioni, le loro azioni e il pulsante nella navigazione. Al suo posto c’è **Tattica**, una sezione di sola pratica tattica (`src/train/tactics.js`).
- I moduli di riconoscimento degli schemi (`src/learn/detect.js`) e gli esercizi verificati (`learn.json`) restano: ora alimentano la pratica.
- Il Maestro non rimanda più alle lezioni: rimanda agli esercizi sullo schema dell’errore.

### Contenuti
- **Esercizi:** tutti quelli verificati, con i loro temi; un esercizio può averne più di uno. 20 temi, dai fondamentali (matto in 1, pezzo indifeso, difesa dei pezzi) alle combinazioni. In tutto 2.600 esercizi: 1.064 tematici (senza più il limite di 80 per tema usato nell’Accademia) e 1.536 fondamentali.
- **Tattica di oggi** (15, 30 o 45 minuti):
  1. ~30% ripassi in scadenza (esercizi sbagliati o risolti a fatica), prima quelli più dimenticati;
  2. ~50% sui 3 temi più deboli, a una difficoltà di circa 200 punti sotto la stima, quindi tanta pratica con alta riuscita;
  3. ~12% sopra il livello (+50), per allargare il limite;
  4. una combinazione da calcolare a scacchiera ferma;
  5. il resto misto.

  Mai due esercizi dello stesso tema di fila. Ogni esercizio dice perché è stato scelto.
- **Debolezza di un tema:** errori sulle ultime 15 prove, con correzione di Laplace, più un piccolo premio ai temi poco provati. Fra i temi mai provati vengono prima i fondamentali: senza questa regola, il primo giorno un 850 si sarebbe trovato davanti scacco doppio e demolizione.
- **Metodo Woodpecker** (Smith e Tikkanen):
  - un set di 30, 60 o 100 esercizi intorno al livello, con i temi alternati, senza suggerimenti;
  - risolto in cicli; ogni ciclo registra giusti e tempo medio e si confronta con il precedente;
  - consiglio automatico: set nuovo più difficile dopo un ciclo con almeno il 90% e almeno il 20% più veloce; ripetere con calma sotto il 70%;
  - il set è salvato nei dati: si può interrompere e riprendere.
- **Temi:** lista dal più debole, con percentuale, numero di prove, tempo medio e allenamento a ripetizione sul tema (anche con il tutor “Maestro”).
- **Velocità e calcolo:** Sfida a tempo, Calcola fino in fondo, Calcolo a mente, Cosa minaccia?
- **Dalle tue partite:** gli errori tattici, di calcolo e le minacce non viste diventano esercizi.
- **Statistiche:** livello tattico stimato con incertezza (dichiarato interno, non un rating), riuscita degli ultimi 7 giorni, ripassi in scadenza.

### Test
- `tests/tactics.test.mjs`: statistiche per tema, ordine dei temi, composizione della sessione, set Woodpecker e confronto fra cicli.
- `build/tac_t.cjs` (interfaccia):
  - navigazione e sezione;
  - sessione tattica;
  - tre esercizi Woodpecker, uno sbagliato apposta;
  - tema con tutor;
  - salvataggio delle statistiche;
  - assenza dell’Accademia.
- `v4_t` (che verificava l’Accademia) è stato spostato in `build/retired/`.

## 16. Versione 3.3 — più invogliante, più compatta, più reattiva

Basata sullo studio in `docs/STUDIO_CRESCITA.md`.

**Home**
- Riquadro iniziale con livello, barra dei punti, serie di giorni e anello dell’obiettivo del giorno.
- Un pulsante grande, “Tattica di oggi” (15 minuti).
- Tre missioni del giorno, ognuna toccabile: esercizi del giorno, una Tattica di oggi completata, poi ripasso degli errori in scadenza oppure 10 esercizi Woodpecker.
- Riquadri più compatti su telefono (due colonne, testi tagliati a due righe).

**Punti e livelli** (`xpFor`, `levelOf` in `src/train/tactics.js`)
- Esercizio risolto: difficoltà/100 punti (minimo 5), metà se hai usato aiuti; errore: 1 punto.
- Il primo livello richiede 100 punti, ogni livello successivo il 15% in più.
- Servono a motivare: la forza resta misurata dalla stima interna con incertezza.

**Teoria minima** (`TACTIC_THEORY`)
- Due righe per ciascuno dei 20 temi: l’idea e il segnale da cercare sulla scacchiera.
- Compare nelle prime 3 prove di un tema (non nel Woodpecker, che è senza aiuti) e ogni volta che sbagli, prima della confutazione.

**Tattica**
- Ogni tema mostra le stelle di padronanza (1: 60% giusti; 2: 75% su almeno 18 prove; 3: 85% su almeno 30 prove e meno di 30 s in media) e l’idea in una riga.
- Si vedono i 6 temi più deboli; gli altri sono in “Tutti i temi”.

**Durante gli esercizi**
- Punti guadagnati accanto a “Risolto!”, con un lampo verde sulla scacchiera.
- Nella sessione: esercizi giusti di fila e punti della sessione.

**Reattività**
- I dati salvati vengono letti una volta e riletti solo se il testo salvato cambia.
- Il ripasso del repertorio usa una sola scacchiera con mossa e ritiro.
- La sincronizzazione salva solo quando qualcosa cambia.
- Tempi misurati (Chrome desktop, emulazione Pixel 7): Home 30–35 ms (prima circa 330), Repertorio circa 35 ms (prima circa 200), altre pagine sotto 20 ms.

**Nota:** gli esercizi aggiunti con questa versione sono stati poi in gran parte tolti nella 3.4, perché non erano vera tattica (vedi sezione 17).

**Dati nuovi** in `train`: `xp`, `xpDay`, `tacDay`, `wpDay`. Sono facoltativi, quindi i salvataggi vecchi funzionano senza migrazione.

## 17. Versione 3.4 — solo vera tattica

**Il problema** (segnalato dall’utente: “non sono per niente sulla tattica”)
- Il controllo con Stockfish 19 (profondità 14, due varianti) ha mostrato che solo 529 dei 1.534 esercizi della sezione Tattica erano vera tattica.
- Gli altri erano posizioni già vinte, dove molte mosse vincono, oppure “mosse buone” senza un colpo da trovare.
- Il rilevatore dei motivi nelle partite generate dal motore etichettava come forchetta, infilata o combinazione anche semplici cambi (esempio: fxe7 Bxe7 Bxe7).

**La regola usata ora** (come nei puzzle di Lichess)
- La mossa della soluzione è la migliore secondo Stockfish e vince almeno +2, oppure dà matto.
- Ogni altra mossa lascia la posizione circa pari (al massimo +1); se più mosse danno matto, va bene lo stesso.
- Tema Difesa: la soluzione salva la posizione (non peggio di −1,5) e ogni altra mossa perde almeno 2 punti in più.

**Le fonti**
- Database pubblico dei puzzle di Lichess, licenza CC0: puzzle reali da partite vere, provati da migliaia di giocatori.
- Ne sono stati letti 1,5 milioni. Sono stati scelti quelli con difficoltà fra 550 e 1850, deviazione del rating sotto 90, popolarità almeno 85% e almeno 500 tentativi: al massimo 400 per tema, distribuiti su tutta la scala di difficoltà.
- La prima mossa del file Lichess (quella dell’avversario) viene giocata prima, così l’esercizio parte dalla mossa del risolutore.
- Temi Lichess usati: mateIn1, mate, backRankMate, hangingPiece, fork, skewer, pin (assoluta o relativa, decisa controllando sulla scacchiera se il pezzo è inchiodato al re), discoveredAttack (scacco di scoperta se la prima mossa dà scacco con il pezzo che sta dietro), doubleCheck, deflection, attraction, interference, capturingDefender, sacrifice, defensiveMove, kingsideAttack con sacrificio (demolizione), long e veryLong (combinazione).
- Ogni puzzle è stato ricontrollato con Stockfish e la stessa regola: il 94% dei puzzle Lichess la supera; gli altri sono stati tolti.
- Le esercitazioni “pezzo indifeso” e “salva il pezzo” generate in precedenza non entrano più nella sezione Tattica (restano disponibili per i ripassi). I matti in 1 restano.
- Fra le varianti di calcolo generate dal motore restano solo quelle che partono da una posizione verificata: 523 in tutto.

**Risultato**
- 7.621 esercizi verificati, fra 345 e 482 per tema.
- Fa eccezione il doppio attacco con la donna o un pezzo lungo (77 esercizi): Lichess non ha un tema equivalente.

**Bug corretto**
- I ripassi degli esercizi sbagliati nella sezione Tattica non partivano: la posizione veniva cercata in un elenco che non conteneva quegli esercizi.
- Ora vengono cercati nell’insieme della Tattica.
- I ripassi di esercizi tolti perché non tattici vengono cancellati.

## 18. Versione 3.5 — Allenamento intensivo

**Il metodo** (in `src/train/tactics.js`, con test)
- `intStep`: difficoltà a scala, +18/+12/+6 se giusto (sotto 15 s / sotto 45 s / più lento), −68 se sbagliato, fra 400 e 2600. In una simulazione con 6.000 puzzle la riuscita converge all’85%.
- `intRetry` e `intTakeRetry`: un errore torna dopo 3 puzzle, poi dopo 6, al massimo due volte.
- `intPickTopic`: il 60% dai 5 temi più deboli, il 40% da tutti, mai lo stesso tema due volte di fila.
- Un puzzle su 6 è un ripasso in scadenza della Tattica, se ce n’è uno.

**Nell’app**
- Home: il pulsante principale è “Allenamento intensivo”. La prima missione è l’obiettivo quotidiano (50, 100 o 200 puzzle, da scegliere in Tattica).
- Home più corta: via il riquadro delle competenze (resta in Progressi) e l’elenco del piano; la sessione guidata è una riga di tre pulsanti.
- Tattica: in cima la scheda dell’intensivo, con anello del giorno, riepilogo dell’ultima serie (puzzle, minuti, riuscita, serie migliore, difficoltà da/a, temi da curare) e obiettivo.
- Durante la serie, una barra di una riga dentro la nuvoletta: fatti, percentuale, serie, difficoltà, avanzamento del giorno e “Fine”. Avviso quando torna un errore o un ripasso.
- Niente suggerimenti né Maestro; “Soluzione” conta come errore. Niente domanda “quanto eri sicuro?”. Avanti automatico 0,7 s dopo una soluzione pulita.
- Dati in `train`: `intDay` (ultimi 120 giorni), `intBest`, `intTotal`, `intGoal`. La lista dei puzzle visti è limitata agli ultimi 5.000 (prima cresceva senza limite).

**Prove**
- `build/int_t.cjs`, su Pixel 7 emulato.
- Serie da 60 e da 200 puzzle con un errore voluto ogni 4: avanti automatico dopo circa 0,2 s dall’ultima animazione, errori che tornano, riepilogo corretto, nessun errore nella pagina.

## 19. Versione 3.6 — programma da accademia, Sopravvivenza, Sfida a tempo vera

Confronto completo con app e scuole in `docs/CONFRONTO_APP.md`.

**Programma di oggi** (Home, sotto il pulsante principale)
- 30 minuti:
  1. Sfida a tempo ×1
  2. Intensivo 40
  3. Controllo minacce ×5
  4. Converti il vantaggio ×1
- 60 minuti:
  1. Sfida a tempo ×2
  2. Intensivo 80
  3. Sopravvivenza ×1
  4. Controllo minacce ×10
  5. Converti il vantaggio ×2
- Il passo corrente è evidenziato con la sua spiegazione; ogni passo si apre con un tocco.
- I contatori del giorno stanno in `train.prog` (ultimi 60 giorni). Aggiornano il contatore: la fine di una Sfida a tempo, la fine di una Sopravvivenza, ogni posizione di Controllo minacce, ogni partita di Converti il vantaggio. L’intensivo usa `intDay`.
- Le missioni non compaiono più in Home: il programma le sostituisce.

**Sopravvivenza** (come la Puzzle Streak di Lichess)
- Senza tempo e senza aiuti, su temi a caso.
- Parte circa 350 punti sotto il livello tattico; ogni puzzle giusto alza la difficoltà di 45.
- Il primo errore chiude la serie: si vede la soluzione, poi il riepilogo. Il record sta in `streakBest`.

**Sfida a tempo**
- Prima usava i 74 puzzle di `puzzles.json` e si ripeteva presto.
- Ora usa tutti gli esercizi verificati della Tattica (oltre 8.000).

**Correzione**
- La lista dei puzzle già visti veniva tagliata a 900 a ogni salvataggio: con 100 puzzle al giorno, dopo 9 giorni ricomparivano gli stessi.
- Ora il limite è 5.000.


## 20. Versione 3.7: motivazione quotidiana

**Fuoco** (`train.fire` = `{n, last, freezes, best}`)
- Si accende il giorno in cui fai almeno 10 esercizi (o 10 puzzle dell’intensivo).
- Giorni consecutivi; uno scudo copre un giorno saltato. Si guadagna uno scudo ogni 7 giorni di fila, massimo 2.
- In Home: acceso, “salvalo oggi” (lampeggia piano), “lo scudo lo salva”, oppure spento.

**Combo** (solo intensivo): punti ×1,5 da 5 giusti di fila, ×2 da 10, ×3 da 20. Si vede nella barra (“x2”).

**Forziere**: quando il programma del giorno è completo compare “Apri il forziere”.
- Premio a sorpresa: 15% punti doppi per 15 minuti (`boostUntil`), 25% uno scudo (se ne hai meno di 2), altrimenti 50–150 punti.
- Uno al giorno (`chestDay`, `chestLast`). Ogni programma completato conta in `progDone`.

**Trofei**: 22, in Progressi (`train.ach` = id → data).
- Chi aggiorna l’app riceve in silenzio i trofei già meritati; da lì in poi ogni nuovo trofeo ha notifica e suono.

**Livello**: salendo di livello compare un festeggiamento a schermo intero per circa 2 secondi (si chiude con un tocco; senza animazioni se il telefono le riduce).

**Settimana**: in Home, punti di questa settimana (da lunedì) contro la precedente.

**Freno alla stanchezza**: dopo almeno 20 puzzle nell’intensivo, se negli ultimi 10 sei sotto il 60% compare “Stai calando: 5 minuti di pausa rendono più di altri puzzle”.

**Limite**: niente notifiche sul telefono quando l’app è chiusa. Servirebbe codice Android nativo (e un permesso): il promemoria è il fuoco “da salvare” che vedi aprendo l’app.

**Missioni del giorno** (`train.qd`, azzerato ogni giorno)
- Tre missioni diverse al giorno, uguali per la stessa data, scelte da 10: risolvi 30 o 60 puzzle, 8 o 15 di fila, 6 nella Sopravvivenza, 10 nella Sfida a tempo, 5 Controllo minacce, 5 vecchi errori rifatti, 85% su 25 puzzle, 10 puzzle giusti sotto i 20 secondi.
- Ognuna dà punti (40–80). Tutte e tre: si apre il forziere delle missioni (secondo forziere del giorno).

**Lega contro te stesso** (`train.league` = `{tier, week}`)
- 8 leghe: Bronzo, Argento, Oro, Zaffiro, Rubino, Smeraldo, Ametista, Diamante.
- Gli avversari sono le tue 4 settimane precedenti, con i punti contati fino allo stesso giorno della settimana. Nessun avversario inventato.
- A fine settimana: primo = sali, ultimo = scendi. Se salti settimane intere non sali.

**Fuoco da riparare**: se salti un solo giorno senza scudi, il giorno dopo con 20 esercizi (il doppio) il fuoco torna com’era più uno.

**Calendario** dei giorni di fuoco (ultime 5 settimane) in Progressi (`train.fireDays`).

**Scacchiere sbloccabili**: le 5 di sempre restano libere; nuove a livello 5 (Notte), 10 (Viola), 15 (Ghiaccio), 20 (Rubino), 25 (Smeraldo), 30 (Oro). Si scelgono in Progressi o con il pulsante del tema.

## 21. Versione 3.8: modello individuale delle competenze tattiche

Codice: `src/train/cogn.js` (puro, 19 test in `tests/cogn.test.mjs`), collegato in `index.html`. Prova dell'interfaccia: `build/v38_t.cjs`.

### Audit prima delle modifiche

**Già presente e mantenuto senza riscriverlo**
- Profilo con 13 competenze (Glicko con incertezza, stati, verifica a sorpresa): `model.js`.
- Ripasso con stabilità e recuperabilità ispirato a FSRS: `srs.js`.
- Cause degli errori in partita ed esercizi derivati: `errtype.js`.
- Sessioni intercalate di 15, 30 e 45 minuti; intensivo all'85%; Woodpecker; Processo completo; Maestro; repertorio; 7.621 puzzle verificati.

**Mancanze rispetto alla richiesta**
- 4 dei temi richiesti non avevano esercizi: sovraccarico, mossa intermedia, sgombero, raggi X.
- Per tema c'erano solo contatori (giuste/prove, ultime 15). Mancavano:
  - una stima con incertezza;
  - l'evoluzione nel tempo;
  - i tipi di errore;
  - la distinzione fra competenza consolidata e serie fortunata.
- La debolezza di un tema era la sola percentuale di errori, senza test di significatività: pochi errori bastavano. Inoltre non c'era né un controllo successivo né una verifica a distanza.
- Un errore tornava sempre nella stessa posizione, quindi si misurava il ricordo della posizione e non la comprensione del principio.
- Il Processo completo non valutava separatamente prima mossa, risposte dell'avversario e profondità.
- Dalle partite si ricavavano solo gli errori, non le occasioni trovate, quindi il trasferimento puzzle → partita non si poteva misurare.

**Problemi trovati**
- Il Processo completo chiamava "linea forzata" la variante di riferimento di Stockfish, senza verificare che fosse forzata. Ora si chiama "variante di riferimento (Stockfish)".
- Nella copia pubblicata su GitHub mancava la nota sulle licenze in Progressi. Ora c'è di nuovo, con il link al codice sorgente.

### Temi nuovi (1.839 puzzle)
- Fonte: database pubblico Lichess (CC0), con difficoltà da 550 a 1.900, deviazione sotto 90, popolarità di almeno 85% e almeno 300 tentativi. Per ogni tema sono stati scelti 480 puzzle distribuiti su tutta la scala.
- Mossa intermedia, sgombero e raggi X usano le etichette Lichess `intermezzo`, `clearance` e `xRayAttack`.
- **Sovraccarico**: Lichess non ha questa etichetta, quindi si usa una regola sulla scacchiera, applicata ai puzzle di deviazione o di eliminazione del difensore. Il pezzo che risponde alla prima mossa:
  - cattura l'esca;
  - era l'unico difensore di almeno un altro pezzo (cavallo o più) attaccato.

  Tre esempi controllati a mano sono veri sovraccarichi.
- Ogni puzzle è stato ricontrollato con Stockfish 19 (profondità 14, due varianti) con la stessa regola della 3.4:

  | Tema | Tenuti |
  |---|---|
  | Mossa intermedia | 460/480 |
  | Sgombero | 454/480 |
  | Raggi X | 466/480 |
  | Sovraccarico | 459/480 |
- I 20 temi richiesti corrispondono ai 24 del profilo (`REQUESTED_THEMES`). Due coppie della richiesta sono sinonimi e usano gli stessi esercizi:
  - adescamento (decoy) e attrazione;
  - deviazione e deviazione dei pezzi.

### Registro dei tentativi (`train.alog`, ultimi 1.500)
Un record per ogni puzzle tattico. Ne restano esclusi Sfida a tempo, esami ed esercizi dalle partite. Ogni record contiene:
- temi e difficoltà dell'esercizio;
- esito;
- mosse del risolutore richieste (`sm`) e giocate giuste prima dell'eventuale errore (`sk`);
- tempo totale e tempo della prima mossa giusta (`ms1`);
- giorni dall'ultima esposizione alla stessa posizione (`gap`);
- tipo di voce: nuovo, ripasso, posizione nuova dopo un errore, debolezza, test, verifica;
- tipo di errore, ricavato solo da fatti registrati:

| Tipo | Regola |
|---|---|
| colpo non visto | prima mossa sbagliata dopo almeno 4 s |
| mossa affrettata | prima mossa sbagliata in meno di 4 s |
| variante interrotta | prima mossa giusta, errore dopo |
| soluzione chiesta | soluzione senza aver sbagliato una mossa |
| con aiuto | suggerimento chiesto |

### Profilo per tema (`train.tp`, storico giornaliero `train.tph`)
- **Stima**: la stessa stima Glicko delle competenze, sulla difficoltà dell'esercizio.
  - Il punteggio di un tentativo è 1 se giusto, 0,6 se giusto con il tutor, 0,25 se la prima mossa era giusta, 0 altrimenti.
  - Peso 0,7 se l'esercizio ha più temi.
  - Questo è il primo livello di "non solo percentuali": un errore su un puzzle difficile pesa meno di uno su un puzzle facile.
- **Per ogni tema**:
  - competenza ± 2 rd;
  - giuste nelle ultime 12;
  - mediana dei tempi;
  - variazione in 30 giorni;
  - errori ricorrenti;
  - difficoltà raggiunta (70° percentile delle risolte);
  - stabilità: riuscita a distanza di almeno 2 giorni e su posizioni nuove.
- **Consolidata o fortunata**:
  - "acquisita" usa le regole della 3.0: almeno 10 prove, limite di Wilson ≥ 60%, almeno 2 giorni e una verifica superata;
  - "serie fortunata possibile" vale quando la riuscita recente è almeno del 75% ma una di quelle condizioni manca.
- **Chi aggiorna dalla 3.7** riceve una stima iniziale dai contatori per tema (`seedThemes`):
  - incertezza 200;
  - al massimo 10 prove contate;
  - la difficoltà affrontata non era registrata, quindi si assume il livello tattico e si sposta la stima in base al rapporto delle quote fra il tema e la media;
  - con questa incertezza nessuna debolezza può essere confermata prima che arrivino prove nuove.

### Rilevatore delle debolezze (`detectWeak`, `wdStep`, `train.wd`)
1. **Rilevamento**. Un tema è confermato debole se la sua stima è di almeno 80 punti sotto l'intelligenza tattica complessiva e z ≥ 2,33.
   - z = distacco / √(rdₜ² + errore²).
   - Il 99% unilaterale, e non il 95%, serve perché i temi sono 24: al 95% un allievo con tutti i temi allo stesso livello avrebbe in media più di un falso allarme.
   - Con z fra 0,8 e 2,33 il tema è solo **sospetto**: riceve qualche esercizio di misura, non allenamento.
   - Un tema con almeno 3 occasioni in partita, di cui almeno metà mancate, è sospetto anche se nei puzzle va bene.
2. **Temi collegati** (`RELATED`, scelta didattica): per esempio sovraccarico ↔ deviazione, eliminazione del difensore e attrazione. Entrano nella sessione mirata, un esercizio ogni tre.
3. **Allenamento**:
   - al massimo 2 debolezze insieme;
   - esercizi alla stima del tema − 150 (circa 70% di riuscita);
   - nell'intensivo i temi deboli hanno la precedenza nella scelta.
4. **Test di controllo**, dopo almeno 25 esercizi mirati e 2 giorni: 10 esercizi mai visti **alla difficoltà di partenza**. Ne servono 7.
5. **Verifica a distanza**, dopo 7 giorni: 6 esercizi mai visti alla stessa difficoltà. Ne servono 5, e il tema non deve essere più debole in modo significativo.
6. Se il test o la verifica non riescono, il tema torna all'allenamento. Una debolezza superata che torna significativa è una **ricaduta**.
7. **Falsi "superata"**. Se l'allievo non è migliorato (riuscita vera 50% alla difficoltà di partenza):
   - il test passa per caso nel 17% dei casi;
   - la verifica nell'11%;
   - insieme circa il 2%. La simulazione nei test lo conferma: sotto il 6%.

   Un allievo migliorato di 300 punti sul tema li supera in più della metà dei casi.

### Ripetizione: posizione ricordata o principio capito
- Una scheda sbagliata almeno una volta alterna nei ripassi la stessa posizione e una **posizione nuova** con un tema in comune e difficoltà vicina (`reviewVariant`, `pickSibling`).
- La posizione nuova aggiorna la scheda originale, quindi la ripetizione dilazionata resta una sola.
- Nell'intensivo il secondo ritorno di un errore è una posizione nuova.
- In Profilo, *Ritenzione* (stessa posizione dopo almeno 2 giorni) e *Comprensione del principio* (posizioni nuove) sono indicatori separati. Se la prima supera la seconda di almeno 20 punti, l'app lo segnala.

### Calcolo profondo
Il Processo completo registra in `train.calcLog`, valutate separatamente:
- prima mossa;
- candidate;
- variante;
- risposte dell'avversario giuste;
- profondità senza errori rispetto alla variante di riferimento;
- valutazione finale.

### Trasferimento alle partite
- Nelle partite analizzate con "Tu" come nome del tuo colore, una tua posizione è un'**occasione tattica** quando la mossa migliore:
  - vale almeno 20 punti di probabilità di vittoria più della seconda;
  - porta ad almeno il 60%.
- L'occasione è trovata se hai giocato la migliore o una mossa entro 3 punti.
- I temi dell'occasione sono quelli che `analyzeLine` riconosce nella variante di Stockfish.
- **Indice di trasferimento**: occasioni trovate / occasioni, confrontato con la tua riuscita nei puzzle degli stessi temi.

### Indicatori (`INDICATORS`, pagina "Profilo tattico")
Ogni indicatore mostra nell'app la sua definizione e non viene calcolato sotto la soglia minima.

| Indicatore | Definizione | Minimo |
|---|---|---|
| Intelligenza tattica (TIS) | Σ(muₜ/rdₜ²)/Σ(1/rdₜ²), errore 1/√Σ(1/rdₜ²), temi con ≥ 5 prove | 3 temi |
| Precisione di calcolo | Σ mosse giuste prima dell'errore / Σ mosse richieste, ultimi 60 puzzle con ≥ 2 mosse tue | 10 puzzle |
| Riconoscimento | prima mossa giusta entro 10 s / puzzle, ultimi 100 | 20 puzzle |
| Calcolo profondo | media di prima mossa, candidate, variante, difese e valutazione, ultime 20 prove | 3 prove |
| Ritenzione | stessa posizione dopo ≥ 2 giorni: risolte / rivedute (con Wilson) | 5 |
| Comprensione del principio | posizioni nuove dopo un errore: risolte / proposte | 5 |
| Progresso sulle debolezze | (stima oggi − stima al rilevamento) / distacco al rilevamento, fra 0 e 100% | 1 debolezza |
| Trasferimento | occasioni trovate / occasioni (con Wilson), confronto con i puzzle degli stessi temi | 5 occasioni |

- Lo storico è settimanale (`train.cogHist`, 104 settimane), con un grafico per indicatore.
- **Dove si interrompe il calcolo**: errori per mossa del risolutore (prima, seconda, terza, oltre) e per tipo, sugli ultimi 200 puzzle.
- Nessun indicatore viene convertito in Elo FIDE.

### Metodo: evidenze, scelte di progetto, parti sperimentali
**Evidenze** (studi di psicologia dell'apprendimento, in generale non sugli scacchi):
- effetto della spaziatura: Cepeda e colleghi, 2006, meta-analisi;
- effetto del recupero attivo: Roediger e Karpicke, 2006;
- pratica intercalata: Rohrer e Taylor, 2007; risultati positivi soprattutto quando bisogna distinguere fra tipi di problema;
- feedback: Hattie e Timperley, 2007;
- pratica deliberata: Ericsson, Krampe e Tesch-Römer, 1993;
- negli scacchi:
  - Charness e colleghi (2005) trovano che lo studio individuale serio è associato al livello, ma lo studio è di correlazione;
  - Chase e Simon (1973) e Gobet descrivono il riconoscimento di schemi ("chunk").

**Scelte di progetto, non tarate su dati**:
- tutte le soglie: 10 s, 4 s, 20 punti di probabilità, 80 punti, z 2,33, 25 esercizi, 7/10, 5/6, 7 giorni;
- i pesi dei temi multipli;
- i temi collegati;
- la stima di partenza per chi aggiorna.

**Sperimentale**:
- indice di trasferimento;
- confronto posizione ricordata / principio capito;
- percorso delle debolezze;
- regola del sovraccarico.

I test verificano la correttezza e la coerenza dei calcoli, anche con allievi simulati. Non dimostrano che il metodo faccia migliorare più di altri: **nessun algoritmo di SF19 è validato scientificamente**, e l'app lo dichiara nella pagina Profilo.

### Test della 3.8
- `tests/cogn.test.mjs`, 19 test:
  - tipi di errore;
  - aggiornamento del profilo;
  - serie fortunata contro competenza consolidata;
  - indicatori e soglie;
  - rilevamento in 10 allievi simulati con un tema debole di 350 punti: trovato in almeno 8;
  - falsi allarmi in 20 allievi simulati con tutti i temi uguali: in media meno di 0,6 temi confermati su 24;
  - debolezze sospettate dalle partite;
  - tutto il percorso delle debolezze, compresi test fallito e ricaduta;
  - probabilità di "superata" per caso;
  - ripassi alternati;
  - parti del calcolo;
  - occasioni e trasferimento;
  - stima iniziale per chi aggiorna.
- `build/v38_t.cjs` (Pixel 7 emulato):
  - debolezza rilevata all'apertura di Tattica;
  - sessione con ripasso in posizione nuova e voci mirate;
  - registro e profilo salvati;
  - Processo completo con le parti del calcolo;
  - partita analizzata che produce occasioni;
  - pagina Profilo con 8 indicatori, senza scorrimento orizzontale e senza errori.

### Limiti noti della 3.8
- Il trasferimento richiede partite analizzate in cui il tuo colore si chiama "Tu".
- I temi di un'occasione in partita dipendono dal riconoscitore automatico, che conosce 18 dei 24 temi: pezzo indifeso, difesa, sovraccarico, mossa intermedia, sgombero e raggi X non vengono riconosciuti nelle partite (l'occasione conta comunque nel totale).
- La difficoltà dei puzzle è il rating Lichess (giocatori online), non una scala universale.
- Nessuna prova su utenti reali: le soglie andranno riviste con l'uso.

## 22. Versione 3.9: l'allenatore personale

Audit e piano completi: [AUDIT_3.9.md](AUDIT_3.9.md). Codice: `app/src/train/today.js` (funzioni pure), test in `tests/today.test.mjs`.

### Una sola sessione di oggi
In cima alla Home: scegli 10, 20, 30, 45 o 60 minuti e premi Inizia. Il piano tiene conto di:
- **livello**: la difficoltà parte dalla tua stima tattica;
- **ultime prestazioni**: sotto il 65% di riuscita negli ultimi 14 giorni gli esercizi scendono di 100 punti, sopra l'85% salgono di 50;
- **debolezze**: circa il 45% del tempo, diviso fra le tue 5 debolezze in proporzione al loro peso;
- **ripassi in scadenza** (fino al 20%) ed **errori delle tue partite** (fino al 12%);
- **processo** (fino al 30%): difesa dell'avversario, la mossa evidente, calcolo profondo, minacce;
- **tempo**: da 40 minuti in su, una pausa suggerita a metà.

Ogni esercizio è salvato subito. Se chiudi l'app, la Home propone "Riprendi" per 12 ore. In Tattica la stessa sessione esiste in versione "solo tattica". Programma di oggi, Sessione guidata, Allenati ora e Tattica di oggi sono stati accorpati qui.

### I cinque tipi di errore
Sono dedotti da ciò che si vede nel tentativo, con regole fisse scritte nella pagina del profilo:

| Tipo | Regola |
|---|---|
| Non conoscevo il motivo | prima mossa sbagliata, dopo almeno 4 s, senza lasciare nulla in presa |
| Motivo visto, calcolo sbagliato | prima mossa giusta, poi la variante si interrompe prima dell'ultima mossa |
| Risorsa dell'avversario trascurata | la mossa sbagliata lascia una cattura gratis o un matto |
| Prima mossa plausibile, senza verificare | sbagliata in meno di 4 s, oppure scacco o cattura in meno di 10 s |
| Combinazione trovata, conclusione mancata | tutto giusto tranne l'ultima mossa |

I tentativi della 3.8 vengono letti con lo stesso schema, quando è possibile.

### Le 5 debolezze
Possono essere di tre tipi:
1. **Temi**, dal rilevatore statistico della 3.8 (z ≥ 2,33).
2. **Abitudini**: un tipo di errore che negli ultimi 60 giorni (almeno 20 esercizi) compare almeno 4 volte ed è almeno il 35% degli errori.
   - Obiettivo: dimezzarne la frequenza nei 30 esercizi seguenti.
   - Verifica: dopo 7 giorni, sui 20 esercizi successivi.
   - Una debolezza invariata (20% di errori di quel tipo) passa per caso meno di 3 volte su 100 (test con simulazione).
3. **Competenze di processo** (minacce, calcolo, visualizzazione, candidate, difesa) sotto l'obiettivo della cintura.

Ognuna mostra:
- livello e obiettivo;
- verifica e cronologia del livello, giorno per giorno;
- esercizi propri.

Il peso nella sessione scende con il progresso, fino a un terzo. Mentre una debolezza aspetta la verifica a distanza pesa al minimo, così il lavoro si sposta sulle difficoltà nuove.

### Esercizi nuovi
- **Difesa dell'avversario**: dopo la tua mossa giusta tocca a te giocare la sua risposta, prima che la giochi Stockfish.
  - Se coincide con il puzzle è giusta.
  - Se è diversa, Stockfish 19 la controlla: è accettata se vale quanto quella del puzzle (al massimo 60 centesimi di differenza).
- **La mossa evidente**: puzzle Lichess verificati in cui c'è uno scacco o una cattura di un pezzo diverso dalla soluzione. Allena l'abitudine di controllare le alternative; la consegna lo dice apertamente.
- **Calcolo profondo** (ex Processo completo), in 5 passi: candidate, minaccia avversaria (ora sempre), variante con le risposte, valutazione, scelta.
  - Il **risultato** (la prima mossa della tua variante è fra le migliori) e il **processo** (candidate, minaccia, variante, giudizio) sono valutati separatamente.

### Maestro
Ogni errore spiegato ha un punto 10, "Collegamento al tuo profilo": il tema della mossa giusta e il suo stato nel tuo profilo, poi il tipo di errore probabile e se è già un'abitudine da correggere, con il pulsante per allenarlo.

### Motivazione senza manipolazione
Tolto:
- il forziere a sorpresa e i punti doppi a tempo;
- i messaggi "fuoco perso" e "salvalo oggi" (ora si contano i giorni di allenamento nelle ultime 4 settimane);
- la retrocessione in lega.

I trofei sulle serie di giorni non sono più mostrati; quelli di attività sono in un riquadro chiuso.

Nuovo:
- **missioni** costruite sulle debolezze;
- **obiettivi settimanali**: il tempo è la mediana delle ultime 4 settimane × 1,1, fra 60 e 420 minuti;
- **traguardi di competenza**, che si ottengono solo dimostrando qualcosa: temi consolidati con verifica, debolezze superate, calcolo, difesa prevista, occasioni sfruttate in partita.

### Misure nuove nel profilo
- Distribuzione dei 5 tipi di errore.
- **Errori ripetuti**: ripassi di esercizi già sbagliati, sbagliati di nuovo.
- **Tempo di calcolo**: mediana delle combinazioni risolte con almeno 2 mosse tue.
- Difesa prevista, trappole evitate.
- Competenze consolidate.

### Prestazioni
`learn.json` (1,8 MB) ora si carica dopo la prima schermata. Sul telefono simulato il caricamento della pagina scende da circa 1,05 s a 0,44 s.

### Limiti noti della 3.9
- I tipi di errore sono deduzioni.
  - Un errore lento può essere anche un calcolo sbagliato non visibile.
  - "Risorsa trascurata" vede solo catture gratis e matti immediati.
- Soglie e pesi (35%, metà della frequenza, 45% del tempo alle debolezze) sono scelte di progetto, non misurate su giocatori.
- La difesa dell'avversario usa la risposta del puzzle Lichess. Le alternative di pari valore le giudica Stockfish con una ricerca breve, che può sbagliare nei casi limite.

## 23. Versione 4.0: la nuova piattaforma

La 4.0 rinnova aspetto e navigazione e aggiunge le modalità che mancavano, senza togliere nulla e con gli stessi dati salvati. Dettagli, audit e verifica in `AUDIT_4.0.md`.

- **Cinque sezioni**: Home, Puzzle, Allena (percorso e repertorio), Gioca (partite e Maestro), Profilo (profilo, competenze, settimana).
- **Sfida del giorno**: 5 puzzle fissi per la giornata: due sui tuoi temi più deboli, poi tre sempre più difficili. Senza aiuti; se salti un giorno non perdi nulla.
- **Per difficoltà**: Facile (−250), Media (0), Difficile (+200), Estrema (+400) rispetto alla tua stima tattica.
- **Tattica mista**: puzzle senza fine con i temi scelti a caso e mai annunciati: il riconoscimento è parte dell'esercizio.
- **Ripeti gli errori**: solo le posizioni sbagliate la cui ripetizione è in scadenza.
- **Gioca da qui**: dopo un puzzle giochi la posizione contro Stockfish 19 alla massima forza.
- **Rivivi la partita**: nel Maestro, ci si ferma su ogni tuo errore e cerchi una mossa migliore prima di vedere quella giusta.
- **Profilo**: le stime interne (con incertezza) sono separate dai rating ufficiali e online, che inserisci tu e che SF19 non modifica.
