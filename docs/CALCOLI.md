# Regole di calcolo

Tutte le formule sono in `src/lib/` e coperte dai test (`npm test`).

## Costi delle ricette — `lib/recipes/math.ts`, `lib/stock/units.ts`

- Costo ricetta = somma di quantità × costo per unità di ogni ingrediente.
- Costo per porzione = costo ricetta ÷ porzioni.
- Margine teorico = (prezzo netto − costo per porzione) ÷ prezzo netto. Il prezzo netto è il prezzo di vendita diviso per (1 + IVA), oppure il prezzo così com'è se nelle impostazioni è disattivato **Margine sul prezzo al netto dell'IVA**.
- Prezzo suggerito = costo per porzione ÷ (1 − margine obiettivo), più IVA se il margine è sul netto.
- Un ingrediente collegato a un prodotto costa: prezzo del prodotto ÷ contenuto per unità di vendita, convertito nell'unità della ricetta.
- Peso e volume usano la stessa scala: 1 g = 1 ml, cl = 10, tsp = 5, tbsp = 15, oz = 28,35 g, lb = 453,6 g, fl oz = 28,41 ml, pint = 568,3 ml (misure UK). Le unità che non si convertono (per esempio pz verso kg) mantengono il costo scritto a mano, e la scheda segnala il costo incompleto.
- Le unità scritte come parole italiane (`pz`, `porz`, `mazzo`, `confezione`) si salvano così, perché il codice le usa come chiavi, e si **mostrano nella lingua di chi legge**: in inglese pc, ptn, bunch e pack (`unitText` in `lib/stock/units.ts`). Scritte a mano, anche le forme inglesi (pc, pcs, piece, each, ptn, portion, bunch, pack) valgono come le italiane nei calcoli.
- L'acqua non conta mai come costo mancante.
- **Costo mancante o incompleto** (`costState`): «mancante» se nessun ingrediente ha un costo, «incompleto» se qualche riga con una quantità non ce l'ha. Un costo mancante si mostra «—», mai £0.00, e il margine dice «Costo mancante»; un costo incompleto si mostra con ⚠ e il margine avvisa che quello vero è più basso. Nell'ordinamento per costo le ricette senza costi vanno in fondo.
- **Medie**: il costo medio per porzione (pagina Ricette e menu) conta solo le ricette con i costi; senza nessuna è «—». Food cost e margine medio del menu lasciano fuori i piatti senza costi, e il menu segnala quanti piatti non hanno costi e quanti li hanno incompleti.
- **Prodotti senza prezzo** (`hasPrice` in `lib/stock/inventory.ts`): valgono zero in giacenza, fatture e ricette. L'Inventario li mostra «senza prezzo», li conta sotto il valore totale e li filtra con «Senza prezzo»; il report di magazzino avvisa quando ne conta qualcuno, perché giacenza e GP vengono incompleti.
- **Andamento**: il riepilogo avvisa quando piatti venduti hanno costi mancanti o incompleti (il costo teorico viene basso, il GP teorico alto). Nell'analisi menu un piatto senza costi è «Senza costi», con costo e margini «—», e non entra nella media che decide chi rende bene; con costi incompleti ha ⚠. Uno spreco senza costo si mostra «—».

## Scheda prodotto: costo nelle ricette — `lib/stock/preview.ts`

- Costo per unità ricetta = prezzo per unità di vendita ÷ contenuto per unità di vendita, espresso nell'unità ricetta del prodotto. In ricetta i kg diventano g e i litri ml.
- La scheda mostra mentre scrivi: "1 unità di vendita = prezzo, contiene N unità → 1 unità = costo" e "In ricetta: 1 g = costo · 100 g = costo".
- **Avvisi:**
  - Measurement Kilo o Litre con unità ricetta g o ml e contenuto sotto 100: probabilmente doveva essere 1000. Il pulsante "Imposta contenuto 1000" lo corregge.
  - Più di £200 al kg o al litro: quasi sempre un errore di contenuto o di unità. Non blocca il salvataggio, perché zafferano o tartufo possono costare tanto.

## Catalogo ingredienti — `lib/recipes/catalog.ts`

Il magazzino (Inventario) è l'unico catalogo degli ingredienti. Una riga di ricetta dice solo quale prodotto o quale ricetta base usa, la quantità e l'unità.

- **Grammi e millilitri:** le ricette si scrivono in g e ml. Un prodotto contato in kg o l, collegato a una riga, entra in g o ml (90 g di mozzarella, non 0,09 kg). Cambiare l'unità di una riga converte la quantità (0,09 kg → 90 g); una riga vecchia in kg o l viene portata in g o ml alla prima sincronizzazione, con lo stesso costo.
- **Riga collegata a un prodotto:** nome, fornitore, allergeni, tracce ("può contenere"), costo per unità e kcal vengono dal prodotto. Costo e kcal sono convertiti nell'unità della riga (un prodotto a £4/kg usato in g costa £0,004/g). Se le unità non si convertono, la riga tiene il costo e le kcal che aveva.
- **Riga collegata a una ricetta base:** con unità `porz`, il costo è il costo per porzione della base e le kcal quelle per porzione. Allergeni e tracce sono quelli della base.
- **Voce libera** (tipo Esterno, o un nome che non è a magazzino): costo, allergeni e kcal sono quelli scritti nella riga e valgono solo per quella ricetta. Un nome di tipo Prodotto che non è a magazzino impedisce di confermare gli allergeni del piatto; una voce Esterno (per esempio l'acqua) no. "+ Aggiungi al magazzino" apre sotto la riga la scheda prodotto completa, già compilata dalla riga: una riga in g diventa un prodotto a Kg con prezzo e kcal per kg (0,03 €/g → 30 €/kg). Creato il prodotto, la riga si collega; le altre ricette con lo stesso nome si collegano da sole. La ricetta si può salvare anche con voci non a magazzino (tranne Esterno e basi): l'avviso al salvataggio e la campanella in alto a destra le elencano con le ricette che le usano.
- **Sincronizzazione:** all'apertura dell'app e dopo ogni modifica di prodotti, consegne o ricette base, le ricette che non corrispondono al catalogo vengono aggiornate e salvate, solo da chi può modificarle. Una riga vecchia senza collegamento, il cui nome coincide con un prodotto, viene collegata a quel prodotto. Una riga senza tracce non riceve il campo, così le ricette di prima restano identiche.
- **Prodotto eliminato:** nelle ricette che lo usavano resta come voce libera con gli ultimi valori.

## Allergeni — `lib/recipes/allergens.ts`

- **Contiene** = unione degli allergeni delle righe. Dalla ricetta non si toglie nulla.
- **Può contenere** = tracce delle righe (dall'etichetta dei prodotti e dalle basi) più quelle aggiunte in cucina, tolto quello che il piatto già contiene.
- **Stato del piatto**, in quest'ordine:
  1. *senza ingredienti*: allergeni non noti;
  2. *da verificare*: una riga di tipo Prodotto non è a magazzino, oppure un prodotto (anche dentro una base) ha gli allergeni da controllare sull'etichetta;
  3. *da controllare*: nessuna conferma;
  4. *da ricontrollare*: contiene o tracce diversi da quelli confermati (con l'elenco di aggiunti e tolti);
  5. *confermato*.
- **Conferma**: salva data, nome e copia di contiene e tracce. Non si può dare se il piatto è da verificare; una conferma vecchia lasciata spuntata tiene la sua copia, così un cambiamento continua a chiedere il controllo.

## Report Food Stock — `lib/stock/report.ts`

- Valore di una riga = quantità × prezzo. Con la misura **Pezzo**: pezzi ÷ pezzi per confezione × prezzo.
- Apertura = chiusura dell'ultimo report inviato. Senza report: il conteggio in Inventario, altrimenti la giacenza iniziale.
- Totale fatture = consegne registrate nel periodo + quantità aggiunte a mano in Qtà fattura. Se una consegna ha l'importo fattura, vale quello al posto del totale righe. Il campo si può sostituire con l'importo reale.
- Costo del venduto = apertura + fatture + trasferimenti − chiusura. I trasferimenti si possono escludere dalle impostazioni.
- **Solo alimenti**: apertura, fatture, chiusura e costo del venduto contano solo i prodotti alimentari (e le basi). I prodotti di pulizia e i materiali di consumo (`kind`, vedi `lib/stock/kind.ts`) hanno una sezione propria in fondo al report e un conto a parte: usati = apertura + fatture − chiusura, mostrato nel calcolo e nel riepilogo, fuori dal GP. Il report successivo si apre dalla chiusura degli alimenti; la chiusura dei non alimentari resta nelle righe. Un totale fatture scritto a mano vale come totale delle fatture alimentari. La differenza tra importo fattura e totale righe di una consegna resta negli alimenti.
- Vendite nette = vendite inserite. Se le vendite sono inserite IVA inclusa: vendite ÷ (1 + IVA sulle vendite).
- GP = (vendite nette − costo del venduto) ÷ vendite nette.
- Il GP è verde se raggiunge l'obiettivo, rosso se è sotto. Con obiettivo 0 resta neutro.
- Un report inviato conserva le regole GP con cui è stato inviato; cambiare le impostazioni dopo non cambia il suo GP.

## Consegne — `lib/stock/deliveries.ts`

- Contano nel report tutte le consegne dopo la fine dell'ultimo report inviato e fino alla fine del periodo, così un buco tra due periodi non perde merce.
- Una consegna con data entro l'ultimo report inviato è chiusa: per modificarla bisogna riaprire il report.
- Se un prodotto è stato eliminato, il valore della sua consegna resta nel totale fatture.
- Con **Aggiorna il prezzo dei prodotti** attivo, il prezzo del prodotto diventa quello della fattura, a meno che esista una fattura più recente per lo stesso prodotto.

## Inventario — `lib/stock/inventory.ts`

- Giacenza attuale = chiusura dell'ultimo report inviato (o giacenza iniziale) + consegne successive.
- Un conteggio scritto in Inventario sostituisce questa base finché non viene inviato un nuovo report; da quel momento si sommano solo le consegne arrivate dopo il conteggio.
- Le fatture sono in unità di vendita: con la misura Pezzo la quantità ricevuta viene moltiplicata per i pezzi per confezione.
- Da riordinare = livello minimo − giacenza attuale, se positivo. Stato: RIORDINA, OK, oppure "—" senza livello minimo.
- I nuovi prodotti ricevono il codice successivo della serie ING (ING01, ING02…).

## Ricetta dal magazzino

- Disponibile = giacenza attuale in unità di vendita × contenuto per unità.
- Porzioni producibili = quante volte la giacenza copre la quantità scelta di ogni ingrediente (si prende il minimo) × porzioni della ricetta.

## Vendite dalla cassa — `lib/orders/sales.ts`, `lib/orders/orders.ts`

- **Uno scontrino pagato** conta nel giorno di cucina (ora di Londra) in cui arriva, con le righe non stornate: quantità e incasso IVA inclusa. Lo stesso conto ricevuto più volte (pagamento e ordine completato, o pagato in più volte) conta una volta, perché si salva con l'id dell'ordine.
- **Rimborsi** e storni di un ordine già pagato sono scontrini con quantità e incasso negativi.
- **Settimana** = somma per piatto degli scontrini dal lunedì alla domenica. Un piatto della cassa diventa una ricetta così: abbinamento salvato per PLU, poi per nome, poi ricetta con lo stesso nome (senza maiuscole, accenti e punteggiatura). Due nomi della cassa abbinati alla stessa ricetta diventano una riga sola.
- **Non è cibo**: le righe la cui categoria, nome o PLU è in quell'elenco non contano.
- **Incasso della riga**: se una parte delle vendite di quel piatto è arrivata senza prezzo, l'incasso della riga resta vuoto e si usa quantità × prezzo del menu, come per le vendite scritte a mano.
- Da lì valgono le stesse regole delle vendite scritte a mano: netto senza IVA, costo teorico, GP teorico, analisi del menu.
- **Una settimana con scontrini** prende il posto della settimana scritta a mano con lo stesso lunedì.

