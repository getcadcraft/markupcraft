---
title: Calibra una tavola e misura
summary: Imposta la scala di ogni tavola da un preset o da una quota nota, poi misura lunghezze, aree con perimetri e conteggi.
keywords: calibra, scala, imposta scala, misura, lunghezza, distanza, quota, area, piedi quadrati, perimetro, conteggio, computo, quantità, righello, aritmetica, calcolo, più, frazione
from: bb4335da
---

Lunghezze e aree richiedono la scala della tavola. MarkupCraft mantiene una scala **per tavola**: calibra ogni tavola che misuri. I conteggi non richiedono una scala.

La barra di stato mostra la scala della tavola corrente, oppure "Non calibrata".

## Scegli una scala dall'elenco

Usa questa opzione quando il PDF è a grandezza reale (un foglio 24 × 36 che si stampa a 24 × 36) e il disegno riporta la sua scala.

1. Fare clic sul pulsante della scala nella barra di stato ("Non calibrata"). Si apre la finestra "Scala della tavola".
2. In {{ui:Scala}}, scegliere la scala: architettonica (1/32" = 1'-0" fino a 3" = 1'-0"), ingegneristica (1" = 10' fino a 1" = 100') o metrica (1:1 fino a 1:1000).
3. Scegliere {{ui:Imposta scala}}.

Risultato: la barra di stato mostra la scala, per esempio `1/4" = 1'-0"`. Le scale architettoniche mostrano le lunghezze in piedi e pollici, le scale ingegneristiche in piedi decimali, le scale metriche fino a 1:50 in millimetri e da 1:100 in metri.

:::warning
Un preset è corretto solo se il PDF non è stato ridotto. Un set in mezza scala, o una tavola "adatta alla pagina" al momento della creazione, con un preset risulta misurato in modo errato. Calibrare invece da una quota nota, e in ogni caso verificare una quota.
:::

## Calibra da una quota nota

Usarla per set in mezza scala, tavole scansionate, dettagli a scale insolite, o per verificare un preset.

1. Individuare una quota lunga affidabile, oppure una barra di scala grafica.
2. Scegliere {{ui:Calibra}} nel gruppo {{ui:Misura}} (oppure scegliere {{ui:Indica due punti}} nella finestra "Scala della tavola").
3. Fare clic su un estremo della quota, poi sull'altro. (Oppure trascinare da un estremo all'altro.) Ingrandire prima per maggiore precisione; {{key:Shift}} mantiene la linea a passi di 45°.
4. La finestra indica quanto distano i punti sulla carta e chiede "Quanto distano in realtà?". Digitare la {{ui:Distanza reale}}, per esempio `24'-0"`, `12' 6 1/2"`, `7.2 m` o `900 mm`.
5. Scegliere come vengono mostrate le lunghezze in {{ui:Mostra le lunghezze in}}: {{ui:Piedi e pollici}}, {{ui:Piedi decimali}}, {{ui:Pollici}}, {{ui:Metri}} o {{ui:Millimetri}}.
6. Scegliere {{ui:Imposta scala}}.

Risultato: la barra di stato mostra "Calibrata: 24'-0" su 1.00 in" (la lunghezza reale e la lunghezza sulla carta), e lo strumento con cui si stava per misurare torna attivo. Ogni modo di digitare una lunghezza è descritto in [Unità e lunghezze](topic:units-and-scales).

La distanza reale può anche essere un piccolo calcolo: `12'6"+3/4"`, `(24'-0")/3` o `2*450mm`. Usare `+ - * /` e le parentesi; un numero senza unità conta nell'unità indicata in {{ui:Mostra le lunghezze in}} (piedi per {{ui:Piedi e pollici}}). {{ui:Imposta scala}} usa il risultato.

Se MarkupCraft non riesce a leggere quanto digitato, la finestra lo segnala: 'Questa non è una lunghezza riconosciuta da MarkupCraft. Valori validi: 24'-0", 12' 6 1/2", 7.2 m o 900 mm.' Un calcolo che non riesce a risolvere indica il motivo e il punto, per esempio "Una parentesi non è chiusa (carattere 5)."

## Misura una lunghezza

1. Scegliere {{ui:Lunghezza}} ({{key:M}}).
2. Fare clic sull'inizio, poi sulla fine. Oppure trascinare dall'inizio alla fine. {{key:Shift}} la mantiene a passi di 45°.

Risultato: una linea di quota con i tratti e la lunghezza scritta sopra. La barra di stato la ripete ("Lunghezza: 12'-6 1/2" (1/4" = 1'-0")."), e {{ui:Proprietà}} la mostra sotto {{ui:Lunghezza}}. Piedi e pollici sono arrotondati al 1/16" più vicino.

Se la tavola non ha ancora una scala, scegliere {{ui:Lunghezza}} passa a {{ui:Calibra}} e la barra di stato lo spiega: "Calibrare prima questa tavola: indicare due punti a distanza nota oppure scegliere la sua scala. Poi misurare." Dopo aver impostato la scala, {{ui:Lunghezza}} torna attivo.

## Mostra il valore senza sfondo

Il valore di una misura di solito si trova su una piccola macchia del colore della carta, così la linea di quota non attraversa le cifre. In una pianta affollata, quella macchia può nascondere il tratto o il testo sotto di sé.

1. Selezionare la misura (oppure scegliere prima lo strumento, per impostarlo per ogni nuova misura).
2. In {{ui:Proprietà}}, sotto "Stile", deselezionare {{ui:Sfondo etichetta}}.

Risultato: la macchia scompare e il disegno si vede intorno alle cifre. Il valore di una lunghezza si sposta appena sopra la sua linea, così la linea non lo attraversa. Vale per {{ui:Lunghezza}}, {{ui:Angolo}}, {{ui:Area}} e {{ui:Conteggio}}, viene salvato nel PDF, e MarkupCraft ricorda l'impostazione dello strumento in questo browser. Selezionare di nuovo {{ui:Sfondo etichetta}} per riportare la macchia.

## Schizza in scala

Su una tavola calibrata si possono digitare lunghezze reali mentre si disegna una {{ui:Linea}}, una {{ui:Freccia}}, una {{ui:Lunghezza}}, una {{ui:Polilinea}}, un {{ui:Poligono}}, una {{ui:Nuvola libera}}, un'{{ui:Area}} o uno spazio:

1. Fare clic sul primo punto.
2. Indirizzare il puntatore nella direzione del segmento successivo e digitare la sua lunghezza, per esempio `16` (nell'unità della tavola), `12'6"` o `3.5 m`. Mentre si digita, si apre una casella vicino al puntatore.
3. Premere {{key:Enter}}. Il punto si colloca a quella distanza, nella direzione del puntatore.

Per impostare la direzione con precisione, aggiungere `<` e un angolo in gradi: `8 < 90` va a 8 piedi dritto verso l'alto, `4<0` a destra, `10 < 225` in basso e a sinistra, come si vede la tavola (comprese le pagine ruotate). Continuare a digitare lunghezze per gli angoli successivi, e completare la forma come al solito. {{key:Esc}} chiude la casella senza collocare un punto.

## Misura un angolo

1. Scegliere {{ui:Angolo}} ({{key:X}}).
2. Fare clic sull'estremità di un braccio, poi sul vertice, poi sull'estremità dell'altro braccio.

Risultato: i due bracci, un piccolo arco nel vertice e l'angolo in gradi, con un decimo di precisione (da 0° a 180°). Un angolo non richiede una scala. {{ui:Proprietà}} lo mostra sotto {{ui:Angolo}}, e l'elenco, il CSV e il BCF lo riportano.

Un {{ui:Arco}} ({{key:O}}) su una tavola calibrata mostra anche la sua lunghezza lungo la curva in {{ui:Proprietà}}.

## Misura un'area e il suo perimetro

1. Scegliere {{ui:Area}} ({{key:Q}}).
2. Fare clic su ogni angolo della stanza o della zona.
3. Terminare con un doppio clic, {{key:Enter}} oppure un clic destro (doppio tocco su touch). {{key:Backspace}} elimina l'ultimo angolo.

Risultato: un contorno ombreggiato con l'area e "P" con il perimetro al centro, per esempio "128.00 sq ft" e "P 48'-0"". Le scale in piedi danno piedi quadrati, quelle in pollici pollici quadrati, quelle in metri metri quadrati, quelle in millimetri millimetri quadrati. Un'area richiede almeno tre angoli.

### Vuoti

Per escludere un pilastro, un vano o un cortile, selezionare l'area e scegliere {{ui:Aggiungi un vuoto}} in {{ui:Proprietà}}. Fare clic sugli angoli del vuoto all'interno dell'area e terminare come per un'area. Il vuoto resta aperto (senza ombreggiatura), la sua area viene sottratta e i suoi bordi si aggiungono al perimetro: una stanza di 16' × 8' con un vuoto di 4' × 4' riporta "112.00 sq ft" e "P 64'-0"". Aggiungerne quanti servono; non possono sovrapporsi tra loro né attraversare il contorno dell'area. {{ui:Rimuovi vuoti}} li elimina tutti, e {{key:Mod+Z}} ne annulla uno.

## Conta gli elementi

1. Scegliere {{ui:Conteggio}} ({{key:U}}).
2. In {{ui:Proprietà}}, digitare un {{ui:Nome del gruppo}}, per esempio "Scarichi a pavimento". (Resta per la volta successiva.)
3. Fare clic su ogni elemento della tavola.

Risultato: ogni clic aggiunge un punto numerato; il primo punto porta un'etichetta come "Scarichi a pavimento: 7", e la barra di stato mantiene il totale parziale.

- **Avviare un altro gruppo:** premere {{key:Esc}} una volta (annulla la selezione), cambiare il {{ui:Nome del gruppo}}, e fare clic di nuovo.
- **Aggiungere a un gruppo esistente:** selezionare prima il gruppo, poi scegliere {{ui:Conteggio}} e fare clic.
- **Rimuovere un segno:** con il gruppo selezionato, tenere premuto {{key:Shift}} e fare clic sul punto. Rimuovere l'ultimo punto elimina il gruppo. Su uno schermo touch senza tastiera, usare {{key:Mod+Z}} oppure {{ui:Annulla}}.
- **Rinominare un gruppo:** selezionarlo e modificare il {{ui:Nome del gruppo}} in {{ui:Proprietà}}.

Un gruppo di conteggio appartiene a una sola tavola. I conteggi su più tavole compaiono come gruppi separati nell'elenco delle annotazioni.

## Cambia o rimuovi una scala

Fare clic sul pulsante della scala nella barra di stato. La finestra mostra la scala attuale; si può sceglierne un'altra, scegliere {{ui:Indica due punti}}, oppure scegliere {{ui:Rimuovi scala}}.

Le lunghezze e le aree già disegnate vengono **misurate di nuovo** con la nuova scala subito. {{ui:Annulla}} ripristina la vecchia scala.

## Dove finiscono i numeri

- {{ui:Proprietà}} mostra i valori della misura selezionata.
- La scheda {{ui:Annotazioni}} elenca ogni valore, e il suo CSV ha una colonna "Misura". Vedi [L'elenco delle annotazioni](topic:markups-list-and-export).
- Il PDF salvato mantiene la scala nella pagina e scrive lunghezze e aree come commenti di misura, così gli altri programmi PDF che li riconoscono possono mostrarli. Vedi [Cosa viene salvato nel PDF](topic:what-the-pdf-keeps).

Per un computo metrico completo con voci, composizioni e prezzi, usare TakeoffCraft: MarkupCraft misura per la revisione, non per la stima.
