---
title: Impostazioni di MarkupCraft
summary: Cambia il nome, il colore e lo spessore delle nuove annotazioni, dove la funzione incolla mette le copie, e le unità per le lunghezze e per la posizione sulla tavola.
keywords: impostazioni, preferenze, opzioni, nome, autore, colore, colore predefinito, spessore di linea, spessore, sottile, spesso, incolla, incolla al puntatore, offset, unità, metrico, millimetri, pollici, piedi, reimposta, cerca impostazioni, trova un'impostazione
from: 08cbdc8e
---

Aprire {{ui:Impostazioni}} con l'ingranaggio nella barra in alto, oppure premere {{key:Mod+,}}. La prima scheda, {{ui:MarkupCraft}}, contiene le impostazioni proprie di questa app; {{ui:Generali}} contiene quelle che condividono tutte le app di CadCraft (tema, barra degli strumenti, pannelli). Le impostazioni di MarkupCraft esistono solo nell'app: si cambiano qui, e questo browser le ricorda (vedi [Cosa resta in questo browser](topic:browser-storage)). Una modifica ha effetto subito; non c'è nulla da salvare.

## Il nome

{{ui:Nome sulle annotazioni}} è il nome che ogni nuova annotazione e risposta porta, e che i PDF salvati mostrano come autore del commento. È lo stesso nome del pulsante all'estremità destra della barra di stato; si può cambiare in uno dei due posti. Le annotazioni già disegnate mantengono il nome con cui sono state create. Vedi [Impostare il nome dell'autore](topic:set-your-name).

## Nuove annotazioni

- **{{ui:Colore delle annotazioni}}** è il colore con cui iniziano le nuove penne, linee, frecce, rettangoli, ellissi, polilinee, poligoni, nuvole, callout e testi (rosso all'inizio). Evidenziatori, note, timbri, lunghezze, aree e conteggi mantengono i propri colori, perché i loro colori indicano ciò che sono.
- **{{ui:Linee sottili}}, {{ui:Normale}}, {{ui:Linee spesse}}** rendono le linee di quelle stesse annotazioni la metà più sottili, invariate, oppure una volta e mezza più spesse.

Un colore o uno spessore scelto per uno strumento in {{ui:Proprietà}} (con quello strumento attivo e nulla selezionato) prevale su queste impostazioni. Gli strumenti dell'[archivio degli strumenti](topic:tool-chest) mantengono il proprio stile. Le annotazioni già disegnate non cambiano: selezionarle e modificarle in {{ui:Proprietà}}.

## Incolla

Dove {{key:Mod+V}} mette ciò che è stato copiato:

- **{{ui:Sul puntatore}}** (l'inizio): con il puntatore sulla tavola, la copia viene centrata dove punta. Con il puntatore altrove, si colloca accanto all'originale.
- **{{ui:Accanto alla copia}}**: sempre un po' in basso e a destra dell'originale, con un passo in più a ogni incollatura.

Il pulsante {{ui:Incolla}} e {{key:Mod+Shift+V}} ({{ui:Incolla nella stessa posizione}}) funzionano allo stesso modo con entrambe le scelte. Vedi [Copia, incolla e duplica](topic:select-and-edit#copy-paste-and-duplicate).

## Misure

- **{{ui:Mostra le lunghezze in}}** è l'unità che la finestra della scala propone per prima quando si calibra da due punti: piedi e pollici, piedi decimali, pollici, metri o millimetri. Le tavole già calibrate mantengono la loro unità. Vedi [Calibra una tavola e misura](topic:calibrate-and-measure).
- **{{ui:Posizione sulla tavola}}** sceglie pollici o millimetri per la posizione del puntatore in basso a sinistra dello schermo. È una posizione sulla carta, non una distanza reale.

## Ripristina

{{ui:Reimposta impostazioni di MarkupCraft}} in fondo alla finestra riporta queste impostazioni, e le impostazioni di pannelli e barra degli strumenti in {{ui:Generali}}, allo stato iniziale. Mantiene il nome, perché indica chi si è e non come si preferisce lavorare, e mantiene i colori scelti nel pannello di ogni strumento.

## Cerca nelle impostazioni

Digitare nella casella **Cerca impostazioni** in cima a {{ui:Impostazioni}} (oppure premere {{key:Ctrl+F}} con Impostazioni aperte) per trovare un'impostazione senza sapere in quale scheda o sezione si trovi. La ricerca guarda il nome dell'impostazione, il suo testo di aiuto e il nome della sezione in cui si trova, in entrambe le schede. Ogni parola digitata restringe l'elenco; una sezione il cui nome corrisponde mostra tutto ciò che contiene. Mentre si cerca, l'elenco delle sezioni si fa da parte e ogni risultato viene mostrato uno dopo l'altro, con le parti ripiegate che contengono un risultato aperte. Se nulla corrisponde, Impostazioni dice "Nessuna impostazione corrisponde". Premere {{key:Esc}} per svuotare la casella (premerlo di nuovo per chiudere Impostazioni), oppure scegliere una scheda per tornare alla vista normale.
