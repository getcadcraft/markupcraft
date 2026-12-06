---
title: Novità nella 0.7 (precedente)
summary: RFI, documenti da approvare e giornali di cantiere in una nuova scheda Cantiere, con scadenze, scaduti in rosso, CSV e BCF, lavoro offline e Unisci; assistenti che impostano stati, rispondono ed esportano l'elenco; liste di unità che seguono le Impostazioni; pannelli che si riordinano da soli e finestre di dialogo che si spostano.
keywords: novità 0.7, versione precedente, note di rilascio, changelog, modifiche, 0.7, versione, nuove funzioni, cantiere, registrazioni di cantiere, rfi, richiesta di informazioni, documento da approvare, giornale di cantiere, scadenza, data di scadenza, assegnati a me, puntina, unisci, offline, tablet, bcf, csv, assistente, mcp, stato dell'annotazione, risposta, esporta, unità, liste di unità, stella, calibra, compatta, pannelli, finestre di dialogo, portoghese
from: 2f4ed81b
---

Questo è ciò che è cambiato in MarkupCraft 0.7, rispetto alla 0.6. La novità principale sono le registrazioni di cantiere: RFI, documenti da approvare e giornali di cantiere conservati nel PDF accanto alle annotazioni.

## Novità

### RFI, documenti da approvare e giornali di cantiere

- **La scheda Cantiere.** Aprire la scheda {{ui:Cantiere}} e scegliere {{ui:RFI}}, {{ui:Documento da approvare}} o {{ui:Giornale di cantiere}}. Toccare o fare clic sulla tavola dove appartiene un RFI o un documento da approvare e una puntina ne segna il punto; un giornale di cantiere va sulla tavola aperta senza puntina ({{ui:Posiziona puntina}} ne aggiunge una in seguito, {{ui:Sposta puntina}} sposta qualsiasi puntina). Ogni registrazione ha un proprio numero (RFI-0001, SUB-0001, LOG-0001), un titolo, un testo, uno stato, un assegnatario, una scadenza, un thread di risposte e un elenco di nomi di allegati. Vedi [Gestire RFI, documenti da approvare e giornali di cantiere](topic:field-records).
- **Vedere cosa è in ritardo.** Filtrare l'elenco per tipo, stato, scadenza (scaduto, in scadenza entro 7 giorni, con o senza data di scadenza), questa tavola o tutte le tavole, una ricerca testuale, oppure {{ui:Assegnati a me}}. Una registrazione oltre la scadenza che è ancora in attesa è contrassegnata come **In ritardo**, in rosso, nell'elenco e sulla sua puntina. Vedi [Trovare ciò che conta](topic:field-records#find-what-matters).
- **CSV e BCF.** {{ui:CSV}} scrive le registrazioni elencate come foglio di calcolo; {{ui:BCF}} le scrive come argomenti BCF, ciascuno con un'istantanea del suo punto sulla tavola. Entrambi seguono i filtri. Vedi [Esportazione](topic:field-records#export).
- **Offline, e due copie diventano una.** Le registrazioni si salvano nel PDF e non richiedono la rete, quindi un tablet in cantiere può aggiungerle, rispondere e salvarle. Tornati in ufficio, {{ui:Unisci}} unisce le registrazioni di un'altra copia dello stesso PDF tramite i loro identificativi, come un unico passo di annullamento. Vedi [Salvataggio, offline e unione delle copie](topic:field-records#save-offline-and-merging-copies).

### Assistenti IA

- **Di più che un assistente può fare.** Un assistente proprio, collegato tramite CadCraft Studio, ora può impostare lo stato di un'annotazione (`markup_status`, registrato nel suo thread), rispondere in un thread (`markup_reply`) ed esportare l'elenco {{ui:Annotazioni}} come CSV o BCF (`markups_export`, ciò che l'elenco mostra con i suoi filtri). Ogni modifica è un passo di annullamento, firmato con il nome dell'assistente. Vedi [Cosa può chiedere un assistente](topic:use-with-ai-assistants#what-an-assistant-can-ask-for).

## In ogni app

- **Unità.** {{ui:Impostazioni}} › {{ui:Generali}} › {{ui:Unità}} ha un elenco per ciascuno di lunghezza, area, volume, angolo e pendenza, con le dimensioni esatte che danno le definizioni delle unità (il piede USA di rilievo è un'unità a sé). Disattivare le unità che non si usano mai le fa uscire dagli elenchi; contrassegnarne una con la stella fa iniziare il nuovo lavoro in quella. Un file mantiene sempre la sua unità. In MarkupCraft, le unità di misura e di posizione in {{ui:Impostazioni}} › {{ui:MarkupCraft}} e l'unità nella finestra di calibrazione seguono gli interruttori; la stella imposta l'unità di misura finché non si salvano le impostazioni proprie di MarkupCraft; e la distanza reale digitata in calibrazione può avere il simbolo di qualunque unità, come `3 yd` o `1.5 km`. Vedi [Unità, valori digitati ed elenchi di unità](common:unit-lists).
- **Un layout più compatto e pannelli che si riordinano.** {{ui:Impostazioni}} › {{ui:Generali}} › {{ui:Densità della disposizione}} › {{ui:Compatta}} fa entrare più cose sullo schermo (gli schermi touch e i telefoni mantengono i pulsanti grandi). Ogni pannello laterale ha una sottile barra del titolo: trascinarla per ancorare o rendere mobile il pannello, rilasciarla sulla barra di un altro pannello per condividere una cornice come schede, fissarla per farla scorrere verso il bordo, oppure nasconderla e riportarla dal bordo. Vedi [Disporre i pannelli](common:arrange-panels#make-the-layout-denser).
- **Le finestre di dialogo si spostano.** Trascinare una finestra di dialogo dalla sua barra del titolo per toglierla dal disegno; torna dove era stata lasciata. Fare doppio clic sulla barra del titolo per centrarla di nuovo. Vedi [Spostare una finestra di dialogo](common:arrange-panels#move-a-dialog).
- **Ricette per assistenti IA.** Dieci richieste svolte per il proprio assistente (sistemare un disegno, impaginare un set, verificare i disegni, fare domande a un modello, totalizzare un computo, provare una variante di un componente…), ciascuna con gli strumenti che richiama e i permessi necessari, e ciascuna riprodotta dai nostri test. Le app non contengono IA. Vedi [Ricette per assistenti IA](common:assistants-recipes).
- **Lingue.** **Português (Portugal)** è nuovo in {{ui:Impostazioni}} › {{ui:Generali}} › {{ui:Lingua}}. Anche **Português (Brasil)**, **Español (México)** e **Bahasa Indonesia** ora hanno ogni parola delle app, come bozze non ancora riviste da un madrelingua. Gli argomenti della guida sono in inglese.
- **CadCraft Studio** dice perché un controllo di aggiornamento è fallito (nessun file per il proprio sistema ancora, nessuna rete, una firma non valida) invece di limitarsi a "Fine", e smette di riportare una scheda Novità chiusa finché non c'è una versione più recente.

## Non ancora in questa versione

- **La 0.7 non è firmata digitalmente.** La firma, e il pacchetto per il Microsoft Store, sono stati spostati alla 0.8 perché la convalida del certificato non è ancora arrivata. Controllare lo SHA-256 accanto a ciascun file su getcadcraft.com/download. Su Windows, se SmartScreen blocca l'installazione, scegliere {{ui:Ulteriori informazioni}}, poi {{ui:Esegui comunque}}. Su un Mac, la prima volta, fare clic destro su CadCraft Studio e scegliere {{ui:Apri}}. CadCraft Studio non è ancora in un negozio di app, e non esiste ancora una versione per iPad o iPhone.
- Gli angoli e le pendenze negli elenchi di {{ui:Unità}} sono salvati, ma nessuna casella li legge ancora.
- Le registrazioni di cantiere non sono condivise nelle sessioni live di CadCraft Studio (le sessioni live portano solo annotazioni); unire le copie con {{ui:Unisci}}.
- {{ui:Unisci}} prende una registrazione intera dalla copia modificata per ultima: se due persone hanno cambiato campi diversi di una stessa registrazione, vincono i campi della copia più recente. Thread e nomi di allegati vengono uniti.
- Gli allegati sono solo nomi; i file restano dove sono. Non ci sono team, notifiche o progetti cloud per le registrazioni, e gli assistenti non hanno ancora strumenti per le registrazioni.
- Le registrazioni di cantiere sono state provate in un browser a dimensioni da telefono e tablet con la rete disconnessa, ma non ancora a mano su un tablet reale.
- Ancora dalla 0.6: ruotare gli oggetti della pagina ad angolo libero, disegnare nuove forme direttamente nella pagina, cambiare il carattere o la dimensione di una linea, e testo che scorre su più righe. Una copia salvata con modifiche alla pagina non è ancora stata aperta in Acrobat.
- Ancora dalla 0.5: annullare una modifica alla pagina (come aggiungere una pagina vuota), leggere il testo da tavole scansionate, e sessioni live oltre la propria rete.

Tutto il resto è in [Cosa non è ancora implementato](topic:not-built-yet).
