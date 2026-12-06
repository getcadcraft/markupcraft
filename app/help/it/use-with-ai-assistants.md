---
title: Usare MarkupCraft con un assistente IA
summary: Far elencare a un assistente IA o a uno script le annotazioni di un set, aggiungerne di semplici, impostarne lo stato, rispondere ed esportare l'elenco, con permessi, connessione tramite CadCraft Studio e registro delle attività.
keywords: ia, assistente, agente, mcp, model context protocol, script, automazione, annotazioni, revisione, permessi, disconnetti, attività
from: 0c91d83c
---

## Cosa si impara

Come consentire a un assistente IA (oppure a uno script scritto dall'utente) di lavorare con MarkupCraft, e come decidere ciò che gli è consentito modificare.

MarkupCraft non ha **nessuna IA propria** e non invia nulla a nessuno. L'assistente lo fornisce l'utente: qualsiasi programma che parla il Model Context Protocol (MCP). MarkupCraft gli offre solo strumenti, e la scelta di quali spetta all'utente.

## Attivarlo

1. Aprire {{ui:Impostazioni}} (l'ingranaggio nella barra dell'app, oppure {{key:Mod+,}}) e andare alla scheda {{ui:MarkupCraft}}.
2. Sotto {{ui:Assistenti}}, selezionare **Consenti agli assistenti IA e agli script di usare MarkupCraft**. È disattivato finché non lo si fa.
3. Scegliere cosa può fare: **Lettura** è selezionata all'inizio; selezionare **Modifica**, **Salva** o **Esporta** solo quando servono.

Gli strumenti fuori dai permessi selezionati non vengono offerti all'assistente, e se ne chiede uno comunque, MarkupCraft lo rifiuta e lo scrive nel registro delle attività. Spegnere l'interruttore termina subito ogni connessione; {{ui:Reimposta impostazioni di MarkupCraft}} lo spegne anch'esso.

## Collegare l'assistente

Gli assistenti si collegano tramite **CadCraft Studio** sul computer: Studio avvia un piccolo server raggiungibile solo da questo computer, protetto da un token che genera ogni volta che si avvia. In Studio, scegliere {{ui:Collega un assistente}} e copiare indirizzo e token nell'assistente (Studio mostra le impostazioni esatte da incollare). Non condividere mai il token.

:::note
Una scheda del browser non può aprire una connessione per un assistente: nelle app del browser l'interruttore non ha effetto finché non si usa CadCraft Studio sul computer.
:::

## Si resta al comando

- **Ogni modifica è un passo di annullamento**, etichettato con il nome dell'assistente (per esempio "Assistente: aggiungi cloudrect"). {{key:Mod+Z}} annulla in blocco l'ultima modifica dell'assistente.
- **Si sa quando è collegato.** Un pulsante nella barra dell'app indica il nome dell'assistente mentre è collegato; fare clic per vedere cosa può fare, oppure per **Disconnetti**.
- **Attività.** {{ui:Impostazioni}} › {{ui:MarkupCraft}} › {{ui:Assistenti}} › {{ui:Attività}} elenca ogni chiamata: quando, quale strumento, eseguita o rifiutata. {{ui:Salva il registro}} ne conserva una copia.

## Cosa può chiedere un assistente

| Strumento | Permesso | Cosa fa |
|---|---|---|
| `pdf_open` | Lettura | Apre un PDF tramite `path` da una cartella consentita, come fa {{ui:File}} › {{ui:Apri}}, e dice quali tavole ha portato |
| `app_info`, `sheets_list` | Lettura | I set aperti, le loro tavole e quante annotazioni ha ciascuna |
| `markups_list` | Lettura | Le annotazioni con tipo, tavola, testo, commento, misura, stato, autore e risposte, filtrate per tavola, stato, tipo o autore |
| `markup_add` | Modifica | Aggiunge a una tavola un rettangolo, una nuvola, un'ellisse, una casella di testo, una nota, una linea o una freccia |
| `markup_status`, `markup_reply` | Modifica | Imposta lo stato di un'annotazione (registrato nel suo thread, firmato dall'assistente); aggiunge un commento a un thread |
| `markups_export` | Esporta | Il CSV o il BCF dell'elenco {{ui:Annotazioni}} di ciò che l'elenco mostra (con i suoi filtri impostati); in Studio può scrivere il file in una cartella consentita |
| `tasks_list` | Lettura | Le annotazioni che sono attività: assegnatario (persona o assistente), giorno di scadenza, stato, collegamento, come si sono chiuse. `assignee: "assistant"` elenca il lavoro in attesa di un assistente |
| `task_set`, `task_clear` | Modifica | Rendono un'annotazione un'attività o la modificano (titolo, assegnatario, scadenza, stato, collegamento); tolgono l'attività |
| `tasks_check` | Modifica | Chiudono le attività la cui area di disegno collegata o l'elemento del modello è davvero cambiato; passare gli stati degli elementi letti dall'altra app |
| `revisions_changes` | Lettura | L'elenco semplice di ciò che è cambiato tra due set di piani aperti, da riformulare con parole proprie |
| `pins_list`, `decision_add` | Lettura, Modifica | Note vocali (durata, autore, quando, didascalia; mai il suono né la trascrizione) e decisioni; fissa una decisione e sostituisce una precedente |
| `redline_export`, `redline_answer` | Esporta, Modifica | Scrive il file redline per il disegnatore; applica le risposte del disegnatore |

Un'annotazione che un assistente aggiunge gli attribuisce come autore il nome che il programma dell'assistente si assegna, seguito da "(assistente)", oppure da "(assistente per <nome>)" dopo aver impostato il nome del revisore. Le modifiche di stato e le risposte sono firmate allo stesso modo. Ciascuna è un passo di annullamento. Salvare il PDF annotato resta a carico dell'utente: usare {{ui:Salva}} come al solito.

Senza aprire MarkupCraft, il server MCP di CadCraft elenca le annotazioni di un PDF in una cartella indicata (`markups_list`), e `cadcraft info Set.pdf` le stampa dalla riga di comando.

## Su un server senza schermo

Studio può girare su un computer Linux senza schermo: `cadcraft-studio --headless --root ~/sheets --allow read,edit,save,export`. Non serve aprire le impostazioni né scegliere una cartella: le app si avviano da sole. L'assistente apre MarkupCraft con `studio_apps_open`, apre un PDF dalla cartella `--root` (`pdf_open`), elenca le tavole e le annotazioni, aggiunge e risponde alle annotazioni, e le scrive come CSV o BCF nella cartella `--root` (`markups_export`). Può raggiungere solo quella cartella, e solo ciò che `--allow` indica. I passaggi completi, la riga di comando e il modo in cui un assistente si collega sono nella guida di Studio: **Eseguire Studio su un server senza schermo** (nella finestra iniziale di Studio, premere {{key:F1}}).

## Se qualcosa non funziona

- **L'assistente non vede strumenti di MarkupCraft:** controllare che l'interruttore sia acceso in questa finestra, e che la finestra sia aperta in Studio.
- **"needs the edit permission":** selezionare **Modifica** sotto {{ui:Assistenti}}, poi chiedere di nuovo. (Messaggio: richiede il permesso di modifica.)
- **Errori "401" o "token":** il token è cambiato (Studio è stato riavviato, oppure {{ui:Nuovo token}}). Copiare il nuovo token nelle impostazioni dell'assistente.

## Cominciare con ciò che può fare, e lavori lunghi

Prima di iniziare, un assistente collegato tramite Studio può chiedere una panoramica: quali app sono aperte e accettano assistenti, cosa è consentito in ciascuna, cosa possono leggere, modificare, salvare o esportare gli strumenti di ciascuna app (una riga per ciascuno), quali solo verificano, le unità con cui lavora l'app, i flussi di lavoro pronti che la accompagnano, e quali strumenti vanno insieme (per esempio: provare prima una modifica con un'anteprima, poi eseguire un controllo). È costruita da ciò che le app e gli add-on consentiti offrono in questo momento, quindi non è mai obsoleta.

L'assistente viene anche avvisato quando la lista cambia. Quando si apre un'app, si attivano o disattivano gli assistenti, si cambia ciò che è consentito, o si concedono o tolgono gli strumenti di un add-on, un assistente collegato con il comando di connessione di Studio ne viene informato entro pochi secondi e chiede la nuova lista da solo. Uno che si collega con indirizzo e token vede il cambiamento la volta successiva che lo chiede.

I lavori lunghi indicano a che punto sono e possono essere interrotti. Quando un assistente smette di attendere una chiamata lunga, Studio smette di attendere anch'esso e dice all'app di fermarsi. Una modifica già in corso viene completata, non lasciata a metà, quindi resta un unico passo che si può annullare. Le note di avanzamento raggiungono gli assistenti che usano il server a riga di comando; tramite Studio non ancora.

## Vedi anche

- [Ricette per assistenti IA](common:assistants-recipes): esempi svolti, ciascuno con gli strumenti che richiama.
