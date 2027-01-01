# Laboratorio pattern di SF19: ricerca e progetto

Versione 5.1.0. Questo documento spiega su quali studi si basa il Laboratorio pattern, cosa è stato realizzato davvero nell'app e cosa no.

Ogni affermazione è classificata così:

- **[SOLIDA]**: risultato replicato, con più studi o una meta-analisi.
- **[PARZIALE]**: risultati promettenti ma limitati (pochi studi, campioni piccoli, materiale diverso dagli scacchi).
- **[IPOTESI]**: scelta di progetto di SF19, non verificata da nessuno studio.

Nessun esercizio di SF19 è stato validato su giocatori reali. Le soglie e i pesi del modello sono scelte di progetto, provate solo con allievi simulati nei test automatici.

## 1. Cosa dice la ricerca

### 1.1 Riconoscimento e memoria della posizione

- **[SOLIDA]** I giocatori forti ricordano le posizioni di partita molto meglio dei deboli. Il vantaggio si riduce molto con posizioni casuali: non è memoria generale, ma conoscenza di configurazioni tipiche, i "chunk" (Chase e Simon, 1973).
- **[SOLIDA]** Con posizioni casuali resta un vantaggio piccolo ma reale per i più forti (Gobet e Simon, 1996, Psychonomic Bulletin & Review). La teoria dei "template" estende i chunk a strutture più grandi e flessibili. Secondo una stima, un maestro ne conosce decine di migliaia (Gobet e Simon, 1996, Memory & Cognition; Cognitive Psychology).
- **[SOLIDA]** Specchiare una posizione peggiora il ricordo: un chunk è legato a pezzi precisi su case precise, non a un'idea astratta.
- **Cosa ne deriva per SF19.** Riconoscere un motivo è una conoscenza specifica, che si costruisce vedendo molte posizioni vere. Per questo la memoria della posizione si allena solo su posizioni di partita, mai casuali, e l'app non dice che migliori la memoria in generale.

### 1.2 Fissazione sulla prima idea (effetto Einstellung)

- **[SOLIDA]** Quando una soluzione familiare viene in mente per prima, anche giocatori esperti faticano a vederne una migliore. Gli occhi restano sulle case della prima idea, anche quando il giocatore dice di cercare altro (Bilalić, McLeod e Gobet, 2008, Cognition).
- **[PARZIALE]** Quando la mossa familiare è un errore grave, gli esperti se ne staccano più in fretta (Sheridan e Reingold, 2013, PLoS ONE).
- **Cosa ne deriva per SF19:** gli esercizi "Candidate a confronto" (la mossa forzante che salta all'occhio è peggiore di una tranquilla). L'app misura quante volte scegli la trappola.

### 1.3 Ricerca delle mosse e calcolo

- **[SOLIDA]** La differenza fra forti e deboli sta soprattutto in quali mosse vengono considerate, più che in quanto in profondità si calcola (de Groot, 1946/1965). La profondità di ricerca aumenta con la forza, ma meno di quanto si pensava (Connors, Burns e Campitelli, 2011, Cognitive Science: ne abbiamo trovato solo il riferimento bibliografico).
- **[PARZIALE]** Pensare più a lungo migliora la scelta sia nei giocatori forti sia nei meno forti, nei problemi tattici con una mossa migliore chiara (Moxley, Ericsson, Charness e Krampe, 2012, Cognition). Pensare veloce non è quindi sempre meglio.
- **Cosa ne deriva per SF19.** La velocità non è mai il parametro principale. Le risposte d'istinto (10 secondi) sono poche e servono solo per confrontare intuito e ragionamento, in una misura separata.

### 1.4 Intuizione

- **[SOLIDA, teorica]** L'intuizione è affidabile solo in ambienti regolari, dopo molta pratica con riscontri rapidi e precisi (Kahneman e Klein, 2009, American Psychologist). Gli scacchi sono un ambiente regolare: il riscontro immediato del motore soddisfa la seconda condizione.

### 1.5 Fiducia e metacognizione

- **[SOLIDA]** La metacognizione si misura confrontando, risposta per risposta, la fiducia dichiarata con la correttezza. Vanno separati tre aspetti (Fleming e Lau, 2014, Frontiers in Human Neuroscience):
  - la tendenza generale a sentirsi sicuri (bias);
  - la capacità di distinguere le risposte giuste da quelle sbagliate (sensibilità);
  - la sensibilità rapportata a quanto sei bravo nel compito (efficienza).
- **[SOLIDA, recente]** I giocatori con rating tendono a sopravvalutarsi, soprattutto quelli meno forti. Solo l'11% circa ha raggiunto un anno dopo il rating che si attribuiva (Heck, Benjamin, Simons e Chabris, 2025, Psychological Science). Già Horgan (1992) trovava stime più realistiche nei giocatori più forti.
- **Cosa ne deriva per SF19.** Prima di ogni verifica dichiari quanto sei sicuro, su 3 livelli. L'app mostra la sovrastima (bias) e quanto la fiducia distingue le risposte giuste dalle sbagliate (sensibilità). La misura di SF19 è semplificata: è solo un'indicazione, non il meta-d′ degli studi.

### 1.6 Ripasso, recupero attivo, alternanza

- **[SOLIDA]** Rispondere (recupero attivo) fissa più che rileggere, se il test arriva giorni dopo (Roediger e Karpicke, 2006, Psychological Science).
- **[SOLIDA]** Distribuire il ripasso nel tempo migliora la ritenzione; l'intervallo migliore cresce con il tempo per cui si vuole ricordare (Cepeda e colleghi, 2006, Psychological Bulletin: 839 confronti).
- **[SOLIDA]** Alternare categorie diverse (interleaving) aiuta a distinguerle, soprattutto quando si somigliano (Brunmair e Richter, 2019, Psychological Bulletin, g = 0,42).
- **[PARZIALE per gli scacchi]** Questi studi usano soprattutto parole, concetti e immagini, non posizioni di scacchi. Applicarli agli scacchi è ragionevole, ma non è dimostrato.
- **Cosa ne deriva per SF19:**
  - gli errori tornano nel ripasso dilazionato, a volte in una posizione diversa con lo stesso motivo;
  - non ci sono mai due esercizi dello stesso tipo di fila;
  - ci sono esercizi di contrasto fra posizioni quasi uguali ("Differenza minima", "Funziona o no?").

### 1.7 Trasferimento

- **[SOLIDA]** Allenarsi agli scacchi non migliora capacità generali come intelligenza o memoria scolastica. Contro gruppi di controllo attivi l'effetto è quasi nullo (Sala e Gobet, 2016, Educational Research Review: 24 studi).
- **Cosa ne deriva per SF19.** Nessun esercizio promette benefici fuori dagli scacchi. Il "trasferimento" misurato da SF19 è solo questo: risolvere posizioni nuove con un motivo già allenato.

### 1.8 Cosa non abbiamo trovato

- **"Medvegy":** non abbiamo trovato studi di questo autore su scacchi e cognizione. Non è citato, per non inventare fonti.
- **Carpenter:** i suoi lavori su recupero attivo e ripasso dilazionato vanno nella stessa direzione della sezione 1.6. Non li abbiamo consultati direttamente.
- **Neuroscienze:** nessuna funzione dell'app si basa su risultati neuroscientifici.

## 2. Tassonomia dei pattern in SF19

Le famiglie sono sei. Accanto a ciascuna è indicato cosa è **allenato davvero** nell'app e cosa **non ancora**.

| Famiglia | Allenato davvero | Non ancora |
|---|---|---|
| **A. Tattica** | 24 temi con posizioni verificate (forchetta, inchiodatura assoluta e relativa, infilata, attacco e scacco di scoperta, scacco doppio, raggi X, sovraccarico, deviazione, adescamento, liberazione, interferenza, eliminazione del difensore, mossa intermedia, pezzo in presa, matto sulla traversa, matto in 1 e in più mosse, combinazioni, sacrificio, demolizione, difesa). Le condizioni necessarie si misurano pezzo per pezzo. | Pezzi intrappolati come tema a sé. |
| **B. Strategia** | Pedoni isolati, doppiati, arretrati, passati; case avamposto; pezzo peggiore; mossa tranquilla migliore della forzante. Colonne aperte e maggioranze ci sono nei dati, non ancora nel laboratorio. | Pedoni sospesi, attacco di minoranza, alfiere cattivo, coppia degli alfieri, complessi di colore, profilassi, piani tipici. |
| **C. Relazioni fra pezzi** | Chi difende cosa e quale pezzo tiene in piedi la combinazione ("Condizioni necessarie"); memoria della posizione. | Esercizi dedicati a allineamenti e mobilità. |
| **D. Difesa** | Leggere la minaccia avversaria (709 posizioni); salvare un pezzo attaccato; "Prospettiva avversaria". | Fortezze, scacco perpetuo, semplificazioni. |
| **E. Finali** | Nessun esercizio specifico nel laboratorio (i finali compaiono solo dentro le combinazioni). | Opposizione, triangolazione, Lucena, Philidor: servirebbero le tablebase, non disponibili offline nell'app. |
| **F. Calcolo** | Calcolo alla cieca (523 varianti da 3 a 9 semimosse), visualizzazione (442), candidate a confronto, combinazioni giocate fino in fondo. | Dichiarare a parole la variante calcolata. |

## 3. Gli esercizi del laboratorio

| Tipo | Cosa chiede | Da dove vengono le posizioni | Base |
|---|---|---|---|
| Riconosci il motivo | Dare un nome al motivo senza giocare la mossa. Le alternative sbagliate vengono dallo stesso gruppo di motivi e dalle tue confusioni passate. | Puzzle Lichess già verificati | [PARZIALE] |
| Condizioni necessarie | Toccare il pezzo senza il quale la combinazione non vince più. | lab.json: Stockfish 19 ha tolto ogni pezzo uno per uno e rivalutato la posizione | [IPOTESI] |
| Funziona o no? | Dire se una mossa che sembra un motivo noto vince davvero. Metà delle volte manca una condizione essenziale. Copre anche il riconoscere quando non c'è tattica. | lab.json | [PARZIALE] |
| Differenza minima | Due posizioni diverse per un pezzo solo: in quale funziona? | lab.json | [PARZIALE] |
| Candidate a confronto | Scegliere fra 2-3 mosse, quando la forzante è peggiore di una tranquilla. | lab.json: Stockfish 19 con MultiPV | [SOLIDA] (Einstellung) |
| Prospettiva avversaria | Scegliere la minaccia dell'avversario fra sue mosse plausibili. | threats.json | [PARZIALE] |
| Strutture | Toccare pedoni isolati, doppiati, arretrati, passati, avamposti o il pezzo peggiore. | learn.json (calcolato dalle regole) | [PARZIALE] |
| Memoria della posizione | La posizione sparisce: dove erano re, donne, torri e pezzi minori? | Posizioni di partita vere | [SOLIDA] (memoria specifica) |

Le risposte d'istinto (10 secondi) compaiono ogni tanto in "Riconosci il motivo", "Funziona o no?" e "Candidate a confronto".

**Cosa non è stato fatto**

- "Ricostruzione del pattern" e "fusione di più motivi" non sono tipi a sé. La fusione compare solo quando una posizione ha più temi, e l'app lo segnala.
- La "spiegazione del ragionamento" (passo 5 del ciclo richiesto) non c'è come testo libero: l'app non potrebbe valutarla senza inventare giudizi. Resta la scelta fra candidate.

## 4. Generazione e verifica delle posizioni

Nessuna posizione e nessuna soluzione è scritta da un modello linguistico. La catena è questa.

1. Le posizioni di partenza sono puzzle Lichess già presenti e verificati nell'app.
2. `build/genlab.mjs` usa **Stockfish 19 completo (NNUE)** a profondità 13.
   - Tiene solo le combinazioni che vincono davvero (almeno +2,5).
   - Toglie ogni pezzo, uno per volta. Controlla con chess.js che la posizione resti legale (un re per parte, chi non muove non è sotto scacco, nessun pedone in prima o ottava traversa) e che la mossa resti legale. Poi rivaluta.
   - Un pezzo è **indispensabile** se senza di lui la mossa vale +0,6 o meno.
   - Un pezzo è **irrilevante** se senza di lui la mossa vince ancora ed è ancora la migliore, o quasi.
3. Per le candidate, la migliore dev'essere tranquilla e la trappola forzante dev'essere peggiore di almeno 1,5 pedoni. Si scartano le posizioni in cui un'altra mossa forzante è quasi buona quanto la migliore. Sono accettate come giuste **tutte** le mosse entro 0,4 pedoni dalla migliore.
4. `tests/labdata.test.mjs` ricontrolla ogni posizione di lab.json: legalità, mosse legali, una sola casa diversa fra le coppie, soglie rispettate, niente sottopromozioni come trappola.

Ogni esercizio in lab.json ha questi campi:
- id unico;
- FEN;
- categoria (`kind`);
- tema principale e temi secondari;
- condizioni necessarie (`ess`) e pezzi irrilevanti (`irr`);
- interpretazione sbagliata (la trappola, o la posizione senza una condizione);
- soluzioni accettate;
- varianti principali;
- valutazione di Stockfish 19;
- difficoltà.

L'obiettivo cognitivo e il criterio di valutazione stanno nel tipo (`KINDS` in `app/v5/lab5.js`).

## 5. Personalizzazione

- **Matrice delle debolezze:** ogni combinazione motivo × abilità ha un livello stimato. Le abilità sono sei: riconoscere, condizioni, decidere, avversario, strutture, memoria.
- **Padronanza:** un motivo è "consolidato" solo con tutte queste condizioni:
  - almeno 4 posizioni diverse;
  - almeno 2 giorni diversi;
  - l'80% giuste nelle ultime 6;
  - l'ultima giusta.

  Dopo 3 settimane senza esercizi, o dopo un errore, torna "da verificare". **[IPOTESI]**
- **Abitudini decisionali osservate:**
  - fissazione sulla mossa forzante;
  - chiusura prematura (prima mossa giusta, errore più avanti nella combinazione);
  - minacce trascurate;
  - combinazioni viste dove non ci sono;
  - combinazioni non credute;
  - sicuro ma sbagliato;
  - insicuro ma giusto.

  Sono comportamenti contati, non diagnosi sulla persona. Compaiono solo dopo almeno 8 casi. **[IPOTESI]**
- **Scelta degli esercizi:**
  - più peso ai tipi legati alle celle deboli e alle abitudini segnalate;
  - un po' di esplorazione dei tipi mai provati;
  - mai lo stesso tipo di fila.
- **Difficoltà:** livello della cella, più una regolazione in corsa che punta all'80% di risposte giuste. Sulle fonti della difficoltà:
  - nelle condizioni, la difficoltà del puzzle di origine;
  - nelle candidate, quanto la trappola è vicina alla migliore e se c'è una terza mossa;
  - nella memoria, il numero di pezzi e il tempo di esposizione.

## 6. Le 12 misure del cruscotto

Sono tutte **misure**, cioè conteggi diretti delle tue risposte negli ultimi 30 giorni. I livelli per motivo sono invece **stime** del modello.

1. Riconoscimento dei motivi
2. Precisione tattica
3. Riconoscimento strategico
4. Consapevolezza difensiva
5. Precisione di calcolo
6. Visualizzazione e memoria
7. Trasferimento: giuste su posizioni mai viste, in motivi già allenati almeno 3 volte
8. Calibrazione della fiducia
9. Tempo di riconoscimento (mediana)
10. Ritenzione: ripassi riusciti
11. Errori ripetuti
12. Posizioni nuove

## 7. Limiti

- Nessuna validazione su giocatori reali.
- La profondità 13 di Stockfish è adeguata per combinazioni corte, ma può sbagliare in posizioni molto profonde. Le soglie (+2,5 / +0,6 / 1,5 pedoni) lasciano margine.
- Dire "quale pezzo è indispensabile" semplifica: a volte servono due pezzi insieme, e toglierne uno solo non basta a mostrarlo.
- Con pochi dati, le percentuali del cruscotto oscillano molto.

## Fonti

- Chase, W. G. e Simon, H. A. (1973). Perception in chess. *Cognitive Psychology*, 4, 55-81. [PDF](https://www.gwern.net/doc/psychology/chess/1973-simon.pdf)
- Gobet, F. e Simon, H. A. (1996). Recall of random and distorted chess positions. *Memory & Cognition*, 24(4), 493-503. [Springer](https://link.springer.com/article/10.3758/BF03200937)
- Gobet, F. e Simon, H. A. (1996). Templates in chess memory. *Cognitive Psychology*, 31, 1-40. [PDF](https://gwern.net/doc/psychology/chess/1996-gobet.pdf)
- Bilalić, M., McLeod, P. e Gobet, F. (2008). Why good thoughts block better ones. *Cognition*, 108(3). [PubMed](https://pubmed.ncbi.nlm.nih.gov/18565505/)
- Sheridan, H. e Reingold, E. M. (2013). The mechanisms and boundary conditions of the Einstellung effect in chess. *PLoS ONE*. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3790829/)
- Connors, M. H., Burns, B. D. e Campitelli, G. (2011). Expertise in complex decision making: the role of search in chess 70 years after de Groot. *Cognitive Science*, 35(8). [Murdoch](https://researchportal.murdoch.edu.au)
- Moxley, J. H., Ericsson, K. A., Charness, N. e Krampe, R. T. (2012). The role of intuition and deliberative thinking in experts' superior tactical decision-making. *Cognition*, 124(1). [Weill Cornell](https://vivo.weill.cornell.edu/display/pubid22541584)
- Kahneman, D. e Klein, G. (2009). Conditions for intuitive expertise: a failure to disagree. *American Psychologist*, 64(6). [PubMed](https://pubmed.ncbi.nlm.nih.gov/19739881/)
- Fleming, S. M. e Lau, H. C. (2014). How to measure metacognition. *Frontiers in Human Neuroscience*, 8, 443. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4097944/)
- Heck, P. R., Benjamin, D. J., Simons, D. J. e Chabris, C. F. (2025). Overconfidence in chess. *Psychological Science*. [APS](https://www.psychologicalscience.org/journals/psychological-science/09567976251360747)
- Roediger, H. L. e Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science*, 17(3), 249-255. [PubMed](https://pubmed.ncbi.nlm.nih.gov/16507066/)
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T. e Rohrer, D. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin*, 132, 354-380. [PubMed](https://pubmed.ncbi.nlm.nih.gov/16719566/)
- Brunmair, M. e Richter, T. (2019). Similarity matters: a meta-analysis of interleaved learning. *Psychological Bulletin*. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31556629/)
- Sala, G. e Gobet, F. (2016). Do the benefits of chess instruction transfer to academic and cognitive skills? A meta-analysis. *Educational Research Review*. [LSE](https://researchonline.lse.ac.uk/id/eprint/102237)
- de Groot, A. D. (1946/1965). *Thought and Choice in Chess*. Citato da conoscenza generale, non consultato.
