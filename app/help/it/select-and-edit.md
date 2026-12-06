---
title: Seleziona, sposta e modifica le annotazioni
summary: Scegli le annotazioni facendo clic o con una finestra, spostale, ridimensionale, spostale di poco, taglia, copia, incolla, incolla nella stessa posizione, duplica, elimina e annulla.
keywords: seleziona, selezione, seleziona tutto, deseleziona tutto, finestra, intersezione, sposta, ridimensiona, grip, maniglie, spostamento fine, taglia, copia, incolla, incolla nella stessa posizione, duplica, appunti, altra scheda, elimina, annulla, ripristina, modifica
from: 30447468
---

Scegliere prima {{ui:Seleziona}} ({{key:V}}). Anche premere {{key:Esc}} porta lì: la prima pressione annulla la selezione, la successiva torna a {{ui:Seleziona}}.

## Scegliere le annotazioni

:::mouse
- **Una annotazione**: fare clic. Compaiono un riquadro tratteggiato e le maniglie, e {{ui:Proprietà}} la mostra.
- **Aggiungere o rimuovere un'annotazione**: tenere premuto {{key:Shift}} e fare clic.
- **Completamente dentro una finestra**: trascinare da sinistra a destra su una parte vuota della tavola. Vengono scelte solo le annotazioni interamente dentro il riquadro (contorno continuo).
- **Che toccano una finestra**: trascinare da destra a sinistra. Viene scelto tutto ciò che il riquadro tocca (contorno verde tratteggiato).
- **Ellisse o lazo invece di un riquadro**: la freccia accanto a {{ui:Seleziona}} sceglie cosa disegna un trascinamento: {{ui:Rettangolo}} (il riquadro, come sopra), {{ui:Ellisse}} (un'ellisse dentro il riquadro che si trascina) o {{ui:Lazo}} (un anello a mano libera). Vale la stessa regola da sinistra a destra e da destra a sinistra; con l'ellisse o il lazo, {{key:Space}} durante il trascinamento passa tra dentro, toccando e recinto (solo ciò che la linea attraversa). {{ui:Impostazioni}} › {{ui:Trascina per selezionare}} mantiene la stessa scelta.
- **Tutto su questa tavola**: {{key:Mod+A}}, oppure {{ui:Altro}} e poi {{ui:Seleziona tutto}} nel gruppo {{ui:Modifica}} della barra degli strumenti.
- **Niente**: fare clic su uno spazio vuoto, premere {{key:Esc}}, oppure {{ui:Altro}} e poi {{ui:Deseleziona tutto}}.
:::

:::touch
- **Una annotazione**: toccare.
- **Più annotazioni**: trascinare un dito su una parte vuota della tavola per disegnare una finestra. Da sinistra a destra sceglie ciò che è completamente dentro; da destra a sinistra sceglie ciò che tocca.
- Toccare con {{key:Shift}} premuto funziona solo con una tastiera collegata. Senza, usare una finestra.
- Un dito non fa mai il pan in {{ui:Seleziona}}; usare due dita, oppure lo strumento {{ui:Pan}}.
:::

Le annotazioni in sola lettura che arrivano con il file mostrano un riquadro grigio tratteggiato senza maniglie. Possono essere selezionate e avere una risposta, ma non modificate.

## Spostare e ridimensionare

- **Spostare**: trascinare un'annotazione selezionata. Tenere premuto {{key:Shift}} per spostare solo a multipli di 45°. Più annotazioni selezionate si spostano insieme.
- **Ridimensionare**: con un'annotazione selezionata, trascinare una maniglia. Le maniglie quadrate ridimensionano il riquadro (tenere premuto {{key:Shift}} per mantenere le proporzioni); le maniglie tonde spostano un punto d'angolo di una linea, polilinea, poligono, nuvola o misura ({{key:Shift}} per 45°); le maniglie a rombo spostano la punta e la piega di un callout. I tratti a penna si scalano dal loro riquadro.
- **Spostamento fine**: premere i tasti freccia per spostare la selezione di un pixel dello schermo; tenere premuto {{key:Shift}} per dieci. Ogni pressione è un passo di annullamento.

## Cambiare il testo o l'aspetto

- **Testo, callout e note**: fare doppio clic sull'annotazione, oppure premere {{key:Enter}}, oppure scegliere {{ui:Modifica sulla tavola}} in {{ui:Proprietà}}. Digitare, poi fare clic fuori o premere {{key:Mod+Enter}}. {{key:Esc}} annulla la modifica.
- **Timbri**: scegliere un timbro diverso in {{ui:Proprietà}} (il doppio clic apre direttamente {{ui:Proprietà}}).
- **Stile**: {{ui:Colore}}, {{ui:Spessore di linea}}, {{ui:Riempimento}}, {{ui:Opacità}} e {{ui:Dimensione del testo}} sotto "Stile" in {{ui:Proprietà}}. Con più elementi selezionati, {{ui:Proprietà}} mostra i tipi scelti e li cambia tutti insieme.

## Copia, incolla e duplica

Il gruppo {{ui:Modifica}} della barra degli strumenti ha {{ui:Copia}} e {{ui:Incolla}}; il suo menu {{ui:Altro}} contiene tutti questi comandi, ciascuno con il proprio tasto.

| Comando | Tasto | Cosa fa |
|---|---|---|
| {{ui:Taglia}} | {{key:Mod+X}} | Copia le annotazioni selezionate e le elimina |
| {{ui:Copia}} | {{key:Mod+C}} | Copia le annotazioni selezionate |
| {{ui:Incolla}} | {{key:Mod+V}} | Mette una copia sulla tavola in cui ci si trova (dove, sotto) |
| {{ui:Incolla nella stessa posizione}} | {{key:Mod+Shift+V}} | Mette la copia esattamente nel punto da cui è stata copiata: sulla stessa tavola, sopra l'originale; su un'altra tavola, nello stesso punto della carta |
| {{ui:Duplica}} | {{key:Mod+D}} | Crea una copia della selezione un po' in basso e a destra, senza toccare ciò che era stato copiato prima |

**Dove Incolla mette la copia:**

- {{key:Mod+V}} con il puntatore sulla tavola mette la copia centrata dove si trova il puntatore. Spostare il puntatore, premere di nuovo {{key:Mod+V}}, e se ne posiziona un'altra.
- Il pulsante {{ui:Incolla}} (allora il puntatore è sulla barra degli strumenti), oppure {{key:Mod+V}} con il puntatore fuori dalla tavola, la mette un po' in basso e a destra dell'originale. Ogni incollatura della stessa copia avanza un po' di più, così le copie non si nascondono l'una con l'altra. Su un'altra tavola, la prima incollatura cade dove si trovava l'originale sulla sua tavola. Se quel punto è fuori vista, la copia cade al centro della vista.
- Per fare in modo che {{key:Mod+V}} incolli sempre accanto all'originale, scegliere {{ui:Accanto alla copia}} sotto {{ui:Incolla}} in [Impostazioni di MarkupCraft](topic:settings).

Le annotazioni incollate sono selezionate, così si possono trascinare subito. Ogni taglio, incolla o duplicazione è un passo di annullamento: {{key:Mod+Z}} elimina tutta l'incollatura.

Le copie incollate sono nuove annotazioni: prendono il proprio nome, la data di oggi, lo stato Aperta, nessun numero della punch list e un thread vuoto. Il loro tipo, la forma, lo stile, il testo e il commento vengono mantenuti. Le annotazioni in sola lettura che arrivano con il file non possono essere copiate né tagliate.

**Tra schede:** ciò che si copia viene conservato anche in questo browser, così un'altra scheda di MarkupCraft nello stesso browser può incollarlo. Copiare annotazioni non usa gli appunti del computer: non si possono incollare in un altro programma, e il testo copiato altrove non si incolla come annotazione.

**Menu del clic destro:** fare clic destro su un'annotazione (o sulla carta vuota) per {{ui:Taglia}}, {{ui:Copia}}, {{ui:Incolla qui}}, {{ui:Incolla nella stessa posizione}}, {{ui:Duplica}}, {{ui:Elimina}}, {{ui:Salva la selezione come timbro…}}, {{ui:Appiattisci nella pagina al salvataggio}}, {{ui:Inserisci un'immagine qui…}} e {{ui:Seleziona tutto}}. Fare clic destro su un'annotazione non selezionata la seleziona prima. Il trascinamento con il pulsante destro fa ancora il pan. Su uno schermo touch, una pressione prolungata su un'annotazione apre lo stesso menu (sul testo, avvia la modifica del testo). Il tasto Menu oppure {{key:Shift+F10}} lo apre sulla selezione.

Anche il contenuto della pagina selezionato con lo strumento {{ui:Contenuto}} si copia e si incolla: vedi [Modificare le linee, le immagini e il testo della pagina](topic:page-content).

Per copiare una parte della pagina come immagine (un rettangolo, un'ellisse o una forma libera), oppure come sovrapposizione trasparente per un'altra tavola o app, vedi [Copiare un'area della pagina, o una sovrapposizione](topic:copy-an-area).

## Elimina

Premere {{key:Delete}} o {{key:Backspace}}, scegliere {{ui:Altro}} e poi {{ui:Elimina}} nella barra degli strumenti, oppure {{ui:Elimina}} in {{ui:Proprietà}}. La barra di stato indica quante ne sono state eliminate. Le annotazioni in sola lettura del file non vengono mai eliminate ("conservata come nel file").

## Annulla e ripristina

- {{key:Mod+Z}} annulla, {{key:Mod+Y}} o {{key:Mod+Shift+Z}} ripristina. La barra degli strumenti ha {{ui:Annulla}} e {{ui:Ripristina}}.
- La barra di stato dice cosa è stato annullato ("Annullato: spostamento annotazione.").
- L'annullamento copre ogni modifica alle annotazioni, agli stati, alle risposte, alle voci della punch list, alle scale delle tavole e ai nomi delle tavole, fino a 500 passi.
- La cronologia viene cancellata quando si chiude il set.

## Copia annotazioni su altre tavole

Per mettere lo stesso timbro, la stessa nota o la stessa nuvola su più tavole, selezionarla (o più annotazioni) e scegliere {{ui:Copia su altre tavole…}} in {{ui:Proprietà}}. Selezionare le tavole, oppure {{ui:Tutte le tavole}}, e scegliere {{ui:Copia}}. Ogni tavola riceve una copia nello stesso punto della pagina, firmata con il proprio nome. Un {{key:Mod+Z}} le rimuove tutte.
