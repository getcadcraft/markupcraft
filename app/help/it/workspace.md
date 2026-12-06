---
title: Un giro dello schermo
summary: La barra degli strumenti, l'elenco delle tavole, l'area della tavola, i cinque pannelli a destra e la barra di stato, con i loro nomi a schermo.
keywords: schermo, layout, barra degli strumenti, pannelli, barra laterale, miniature, proprietà, barra di stato, interfaccia, schermo intero, tema, modalità scura
from: 953b3e99
---

MarkupCraft riempie la finestra del browser. Dall'alto in basso e da sinistra a destra:

## La barra in alto

La sottile barra sopra tutto appartiene alla famiglia CadCraft, non a MarkupCraft stesso. Contiene:

- il nome dell'app e la versione in uso,
- {{ui:Info su MarkupCraft}}, che apre la pagina dell'app sul sito,
- {{ui:Guida}}, che apre questa guida in un pannello laterale (oppure premere {{key:F1}}),
- {{ui:Salva per l'uso offline}}, che mantiene in questo browser MarkupCraft, il suo lettore e scrittore PDF e questa guida, così si apre senza connessione; poi indica "Pronto offline" (vedi [Lavorare offline](common:offline)),
- il pulsante della modalità schermo ({{ui:Schermo intero}}), e
- {{ui:Impostazioni}} (oppure {{key:Mod+,}}), con una scheda {{ui:MarkupCraft}} per le impostazioni di questa app e {{ui:Generali}} per quelle condivise da ogni app CadCraft (vedi [Impostazioni di MarkupCraft](topic:settings)), e
- {{ui:Carta}} e {{ui:Modello}}, i temi chiaro e scuro. In {{ui:Modello}} le tavole sono disegnate chiaro su scuro; le annotazioni mantengono i propri colori.

Il pulsante della modalità schermo, o {{key:Ctrl+Shift+F}}, passa tra tre modalità: normale, schermo intero, e schermo intero con le barre nascoste. Con le barre nascoste, spostare il puntatore sul bordo superiore dello schermo (oppure toccare lì) e tornano. Questa scorciatoia usa il tasto Control su ogni computer, anche sui Mac.

:::note
A schermo intero, {{key:Esc}} fa uscire anche il browser dallo schermo intero. Se si voleva solo annullare un disegno, premere di nuovo {{key:Ctrl+Shift+F}} per tornare a schermo intero.
:::

## La barra degli strumenti

Sotto la barra in alto, gli strumenti sono raggruppati ed etichettati. {{ui:File}} e {{ui:Modifica}} vengono per primi nella barra degli strumenti, poi i gruppi di strumenti:

| Gruppo | Pulsanti |
|---|---|
| File | {{ui:Apri}}, {{ui:Salva}}, {{ui:Chiudi}} |
| Seleziona | {{ui:Seleziona}}, {{ui:Pan}} |
| Disegna | {{ui:Penna}}, {{ui:Evidenzia}}, {{ui:Linea}}, {{ui:Freccia}}, {{ui:Rettangolo}}, {{ui:Ellisse}}, {{ui:Polilinea}}, {{ui:Poligono}} |
| Revisiona | {{ui:Nuvola}}, {{ui:Nuvola libera}} |
| Annota | {{ui:Callout}}, {{ui:Testo}}, {{ui:Nota}}, {{ui:Timbro}} |
| Misura | {{ui:Calibra}}, {{ui:Lunghezza}}, {{ui:Area}}, {{ui:Conteggio}} |
| Modifica | {{ui:Annulla}}, {{ui:Ripristina}}, {{ui:Copia}}, {{ui:Incolla}}, e {{ui:Altro}}: {{ui:Taglia}}, {{ui:Copia}}, {{ui:Incolla}}, {{ui:Incolla nella stessa posizione}}, {{ui:Duplica}}, {{ui:Elimina}}, {{ui:Seleziona tutto}}, {{ui:Deseleziona tutto}} |

Lo strumento in uso appare premuto. Tenere il puntatore su un pulsante per vedere il suo tasto (per esempio "Rettangolo (R)"); il menu {{ui:Altro}} elenca accanto a ciascun comando il suo tasto. I pulsanti che non possono agire in questo momento sono attenuati: {{ui:Copia}} finché non si seleziona un'annotazione, {{ui:Incolla}} finché non si copia qualcosa. Un piccolo punto dopo {{ui:Salva}} indica che alcune annotazioni non sono ancora salvate. L'elenco completo dei tasti è in [Tastiera e mouse](topic:keyboard).

Uno strumento resta attivo dopo che si è disegnato con esso, così si possono disegnare più nuvole di seguito. Premere {{key:Esc}} (due volte se la nuova annotazione è ancora selezionata) oppure {{key:V}} per tornare a {{ui:Seleziona}}.

## L'elenco delle tavole (a sinistra)

{{ui:Tavole}} elenca ogni pagina di ogni PDF aperto. Ogni riga mostra una piccola immagine della tavola, il suo nome, il suo numero di tavola o il file e la pagina, e quante annotazioni ha. Il conteggio dopo il titolo è il numero di tavole.

- Fare clic su una riga per mostrare quella tavola.
- Digitare in {{ui:Cerca tavole}} per filtrare per nome della tavola, numero di tavola o nome del file. Premere {{key:Enter}} per aprire la prima corrispondenza.

I nomi delle tavole vengono dal PDF quando ce l'hanno. Vedi [Aprire un set di piani e spostarsi tra le tavole](topic:open-a-plan-set).

## L'area della tavola (al centro)

La tavola su cui si lavora. Prima che qualcosa sia aperto mostra "Aprire un set di piani" con un pulsante {{ui:Apri PDF}}. Trascinare PDF ovunque qui per aprirli.

Sotto la tavola, una barra stretta contiene:

- le frecce della tavola precedente e successiva, e "3 di 12: A-101 — Pianta" (tenere il puntatore sopra per vedere il file e la pagina),
- la riduzione dello zoom, la casella dello zoom (digitare una percentuale e premere {{key:Enter}}; 100% è la grandezza reale su uno schermo tipico), l'ingrandimento,
- {{ui:Adatta alla pagina}} e {{ui:Adatta alla larghezza}}.

Ogni tavola ricorda il proprio zoom mentre il set è aperto.

Quando si confrontano due tavole, qui compare una legenda: "Solo nella tavola vecchia", "Solo nella tavola nuova" e "In entrambe". Vedi [Confrontare due revisioni](topic:compare-revisions).

## I pannelli (a destra)

Cinque schede:

| Scheda | Cosa mostra |
|---|---|
| {{ui:Proprietà}} | L'annotazione selezionata: autore, date, valori misurati, stato, oggetto, testo, commento, stile, le sue risposte e la sua voce della punch list. Con uno strumento di disegno attivo e nulla di selezionato, le impostazioni che useranno le nuove annotazioni. Con nulla di selezionato e {{ui:Seleziona}} attivo, la tavola: numero, titolo, da dove è stato letto il nome, formato della carta, scala e {{ui:Rinomina tavola}}. |
| {{ui:Annotazioni}} | Ogni annotazione nel set aperto, con filtri, ed esportazioni {{ui:CSV}} e {{ui:BCF}}. Vedi [L'elenco delle annotazioni](topic:markups-list-and-export). |
| {{ui:Punch list}} | Voci numerate della punch list con assegnatario, scadenza e stato. Vedi [Creare una punch list](topic:punch-list). |
| {{ui:Strumenti}} | L'archivio degli strumenti: strumenti salvati e con stile. Vedi [L'archivio degli strumenti](topic:tool-chest). |
| {{ui:Confronta}} | Sovrapporre due tavole. Vedi [Confrontare due revisioni](topic:compare-revisions). |

## La barra di stato (in basso)

- A sinistra, dove si trova il puntatore sulla tavola, in pollici (o millimetri, in [Impostazioni](topic:settings)) sulla carta.
- Al centro, i messaggi: cosa si aspetta uno strumento, cosa è appena stato salvato, perché qualcosa è stato rifiutato. **Leggerla quando qualcosa non succede.**
- Il pulsante della scala della tavola ("Non calibrata", oppure la scala). Fare clic per impostare la scala. Vedi [Calibra una tavola e misura](topic:calibrate-and-measure).
- Il proprio nome ("Impostare il nome" finché non lo si dà). Fare clic per cambiarlo.

## Su uno schermo piccolo

Sotto circa 1180 pixel di larghezza i pannelli si restringono e le immagini delle tavole si riducono. Su uno schermo da telefono le parti si impilano: barra degli strumenti (da scorrere di lato), la tavola, la barra di stato, i pannelli, poi l'elenco delle tavole in fondo. Un tablet in orizzontale mantiene il layout completo.
