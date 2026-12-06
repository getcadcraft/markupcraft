---
title: Menu, tasti e mouse
summary: Scegli la barra degli strumenti propria di MarkupCraft, una barra dei menu per la revisione PDF o una barra multifunzione, assegna un tuo tasto a ogni strumento, sposta gli strumenti tra i menu e imposta cosa fanno la rotella e i pulsanti del mouse.
keywords: stile dei menu, menu, barra dei menu, barra degli strumenti, barra multifunzione, schede, revisione pdf, tasti di scelta rapida, scorciatoie, tasti, personalizza, riassegna, mouse, rotella, inverti, direzione dello zoom, pulsante centrale, pulsante destro, pan, esporta, importa, passaggio, familiare
from: d1e1c133
---

Gli strumenti di MarkupCraft sono gli stessi, qualunque sia il modo per raggiungerli. Lo **stile dei menu** decide soltanto dove si trovano sullo schermo, come si chiamano lì e con quali tasti si selezionano. Sceglierne uno in {{ui:Impostazioni}} ({{key:Mod+,}}) › {{ui:MarkupCraft}} › {{ui:Menu, tasti e mouse}}; la modifica è immediata e questo browser la ricorda.

## I tre stili

| Stile | Cosa si ottiene |
|---|---|
| {{ui:MarkupCraft}} | La barra degli strumenti propria di MarkupCraft (File, Modifica, Seleziona, Disegna, Rivedi, Annota, Misura) e i suoi tasti a una lettera: {{key:V}} seleziona, {{key:H}} pan, {{key:P}} penna, {{key:I}} evidenziatore, {{key:L}} linea, {{key:A}} freccia, {{key:R}} rettangolo, {{key:E}} ellisse, {{key:C}} nuvola, {{key:K}} callout, {{key:T}} testo, {{key:N}} nota, {{key:S}} timbro, {{key:M}} lunghezza, {{key:Q}} area, {{key:U}} conteggio. Lo stile predefinito. |
| {{ui:Revisione PDF}} | Una barra dei menu ({{ui:File}}, {{ui:Modifica}}, {{ui:Vista}}, {{ui:Documento}}, {{ui:Annotazione}}, {{ui:Misura}}, {{ui:Revisione}}, {{ui:Finestra}}) sopra una riga di strumenti di revisione, con i tasti disposti come li impostano i programmi di revisione PDF: {{key:V}} seleziona, {{key:Shift+V}} pan, {{key:H}} evidenziatore, {{key:Q}} callout, {{key:N}} poligono, {{key:Shift+N}} polilinea, {{key:Shift+T}} nota, {{key:Shift+A}} arco, e le misure su {{key:Alt+Shift}}: {{key:Alt+Shift+K}} calibra, {{key:Alt+Shift+L}} lunghezza, {{key:Alt+Shift+G}} angolo, {{key:Alt+Shift+A}} area, {{key:Alt+Shift+C}} conteggio. {{key:Alt+L}} apre l'elenco delle annotazioni. Il pulsante centrale fa il pan; il clic destro no. |
| {{ui:Barra multifunzione}} | Schede con nomi legati al lavoro: {{ui:Annota}} (selezione, disegno, nuvole, callout, testo, note, timbri), {{ui:Misura}}, {{ui:Modifica}}, {{ui:Revisione}} (l'elenco delle annotazioni e le sue esportazioni, le segnalazioni BCF, la punch list, le registrazioni di cantiere, l'archivio degli strumenti, confronta), {{ui:Pagine}} e {{ui:Vista}}, con {{ui:File}} e pulsanti rapidi per apri, salva, annulla e ripristina. Gli strumenti mantengono i tasti a una lettera propri di MarkupCraft. Un pulsante per un pannello non aperto apre prima quel pannello. |

Ogni stile mantiene i tasti {{key:Mod}}: {{key:Mod+Z}}, {{key:Mod+Y}}, {{key:Mod+S}}, {{key:Mod+O}}, {{key:Mod+P}}, {{key:Mod+C}}, {{key:Mod+X}}, {{key:Mod+V}}, {{key:Mod+D}}, {{key:Mod+A}}, {{key:Mod+F}}, {{key:Mod+0}} adatta alla pagina e {{key:Mod+9}} adatta alla larghezza; {{key:PageUp}} e {{key:PageDown}} cambiano tavola.

:::tip
Un tasto che appartiene al layout di MarkupCraft ma non allo stile scelto non fa nulla, e la barra di stato indica dove è finito il suo strumento ("In Revisione PDF, Callout è Q"). {{key:Delete}}, {{key:Esc}}, {{key:Enter}}, {{key:Tab}}, {{key:Space}} e le frecce mantengono sempre il loro significato. Mentre si digita in una casella di testo, callout o nota, ogni tasto appartiene al testo, e i numeri digitati durante il disegno aprono comunque la casella delle lunghezze.
:::

## Personalizzare lo stile

1. Scegliere lo stile più vicino a quello desiderato, poi fare clic su {{ui:Personalizza…}}.
2. In {{ui:Tasti e menu}}, trovare uno strumento (la casella di ricerca aiuta). Fare clic su {{ui:Aggiungi un tasto}} e premere il tasto, oppure due tasti di seguito per un tasto a due lettere. Fare clic su un tasto per rimuoverlo.
3. Con la barra dei menu, {{ui:Dove si trova}} sposta lo strumento in un altro menu, oppure in {{ui:Solo tasti}}.
4. In {{ui:Mouse}}, impostare la rotella e i pulsanti che fanno il pan della tavola.
5. Assegnare un nome e fare clic su {{ui:Salva}}.

Salvare uno stile predefinito crea una copia personale ("La mia revisione PDF"); lo stile predefinito non cambia mai. Un tasto assegnato a due strumenti appare in rosso e va corretto prima di poter salvare.

## Mouse

- **Rotella del mouse**: {{ui:Scorrere in avanti ingrandisce}} (l'inizio) oppure {{ui:Scorrere in avanti riduce}}, e con quale velocità. Il pizzico su un trackpad zooma sempre nel verso in cui si muovono le dita.
- **Fare il pan della tavola con**: il pulsante centrale, il pulsante destro o entrambi. {{key:Space}} con il trascinamento e lo strumento {{ui:Pan}} fanno sempre il pan; il pulsante sinistro, altrimenti, disegna e seleziona, quindi selezionarlo qui non cambia nulla.
- MarkupCraft non ha una vista 3D, quindi i pulsanti 3D non fanno nulla qui.

## Portarlo con sé

{{ui:Esporta}} salva lo stile in uso come un piccolo file `.ccinput.json`; {{ui:Importa…}} ne aggiunge uno, da un altro computer o da un collega. Un file importato può puntare solo agli strumenti propri di MarkupCraft: tutto il resto viene escluso e conteggiato nella barra di stato. {{ui:Elimina questo stile}} rimuove uno dei propri.

:::note
Queste impostazioni restano in questo browser. {{ui:Usa questo stile in ogni app}} sotto le schede degli stili fa aprire ogni app nello stile corrispondente: {{ui:Revisione PDF}} va con gli stili a barra dei menu delle altre app, {{ui:Barra multifunzione}} con le loro barre, la barra degli strumenti propria di MarkupCraft con la loro. Un'app senza uno stile corrispondente mantiene il proprio.
:::

:::tip
Gli stili dell'interfaccia in {{ui:Impostazioni}} › {{ui:Globali}} › {{ui:Stile dell'interfaccia}} ({{ui:Barra multifunzione e browser di progetto}}, {{ui:Casella degli strumenti e riquadro informazioni}}) costruiscono la loro barra dalle schede dello stile {{ui:Barra multifunzione}}, e la loro casella degli strumenti dalla barra degli strumenti di MarkupCraft, così ogni strumento funziona allo stesso modo in essi.
:::

Correlati: [Tastiera e mouse](topic:keyboard) · [Impostazioni di MarkupCraft](topic:settings) · [Passare da altri software di annotazione](topic:coming-from)
