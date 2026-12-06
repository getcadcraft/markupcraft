---
title: MarkupCraft mit einem KI-Assistenten verwenden
summary: Lassen Sie Ihren eigenen KI-Assistenten oder ein Skript die Markierungen eines Satzes auflisten, einfache hinzufügen, ihren Status setzen, antworten und die Liste exportieren: Berechtigungen, Verbindung über CadCraft Studio und das Aktivitätsprotokoll.
keywords: KI, Assistent, Agent, MCP, Model Context Protocol, Skript, Automatisierung, Markierungen, Prüfung, Berechtigungen, trennen, Aktivität
from: 0c91d83c
---

## Was Sie lernen

Wie Sie einem KI-Assistenten (oder einem Skript, das Sie geschrieben haben) erlauben, mit MarkupCraft zu arbeiten, und wie Sie entscheiden, was er anfassen darf.

MarkupCraft hat **keine eigene KI** und sendet nichts irgendwohin. Sie bringen den Assistenten mit: jedes Programm, das das Model Context Protocol (MCP) spricht. MarkupCraft stellt ihm nur Werkzeuge bereit, und Sie wählen, welche.

## Einschalten

1. Öffnen Sie {{ui:Einstellungen}} (das Zahnrad in der App-Leiste oder {{key:Mod+,}}) und gehen Sie zum Reiter {{ui:MarkupCraft}}.
2. Setzen Sie unter {{ui:Assistenten}} einen Haken bei **KI-Assistenten und Skripte MarkupCraft verwenden lassen**. Bis dahin ist es ausgeschaltet.
3. Wählen Sie, was er darf: **Lesen** ist zu Beginn angehakt. Setzen Sie einen Haken bei **Bearbeiten**, **Speichern** oder **Exportieren** nur, wenn Sie sie brauchen.

Werkzeuge außerhalb der angehakten Berechtigungen werden dem Assistenten nicht angeboten. Fragt er trotzdem danach, lehnt MarkupCraft ab und schreibt es ins Aktivitätsprotokoll. Das Ausschalten des Schalters beendet alle Verbindungen sofort; {{ui:MarkupCraft-Einstellungen zurücksetzen}} schaltet ihn ebenfalls aus.

## Assistenten verbinden

Assistenten verbinden sich über **CadCraft Studio** auf Ihrem Computer: Studio betreibt einen kleinen Server, den nur dieser Computer erreichen kann, geschützt durch ein Token, das er bei jedem Start erzeugt. Wählen Sie in Studio {{ui:Assistent verbinden}} und kopieren Sie die Adresse und das Token in Ihren Assistenten. Studio zeigt die genauen Einstellungen, die Sie einfügen müssen. Geben Sie das Token niemals weiter.

:::note
Ein Browser-Tab kann keine Verbindung für einen Assistenten öffnen: In den Browser-Apps hat der Schalter keine Wirkung, bis Sie CadCraft Studio auf Ihrem Computer verwenden.
:::

## Sie behalten die Kontrolle

- **Jede Änderung ist ein Rückgängig-Schritt**, benannt mit dem Namen, den der Assistent dafür trägt (zum Beispiel „Assistent: cloudrect hinzufügen“). {{key:Mod+Z}} nimmt die letzte Änderung des Assistenten als Ganzes zurück.
- **Sie erkennen, wenn einer verbunden ist.** Eine Schaltfläche in der App-Leiste nennt den Assistenten, solange er verbunden ist. Klicken Sie darauf, um zu sehen, was er darf, oder um ihn zu **trennen**.
- **Aktivität.** {{ui:Einstellungen}} › {{ui:MarkupCraft}} › {{ui:Assistenten}} › {{ui:Aktivität}} listet jeden Aufruf auf: wann, welches Werkzeug, erledigt oder abgelehnt. {{ui:Protokoll speichern}} behält eine Kopie.

## Was ein Assistent anfragen kann

| Werkzeug | Berechtigung | Was es tut |
|---|---|---|
| `pdf_open` | Lesen | Öffnet eine PDF über `path` aus einem erlaubten Ordner, wie {{ui:Datei}} › {{ui:Öffnen}} es tut, und sagt, welche Blätter es geladen hat |
| `app_info`, `sheets_list` | Lesen | Die geöffneten Sätze, ihre Blätter und wie viele Markierungen jedes hat |
| `markups_list` | Lesen | Die Markierungen mit Art, Blatt, Text, Kommentar, Messung, Status, Autor und Antworten, gefiltert nach Blatt, Status, Art oder Autor |
| `markup_add` | Bearbeiten | Fügt einem Blatt ein Rechteck, eine Wolke, eine Ellipse, ein Textfeld, eine Notiz, eine Linie oder einen Pfeil hinzu |
| `markup_status`, `markup_reply` | Bearbeiten | Setzt den Status einer Markierung (im Verlauf protokolliert, vom Assistenten signiert). Fügt einen Kommentar zu einer Unterhaltung hinzu |
| `markups_export` | Exportieren | Die CSV oder BCF der Liste {{ui:Markierungen}} mit dem, was die Liste zeigt (ihre Filter, wie Sie sie gesetzt haben). In Studio kann sie die Datei in einen von Ihnen erlaubten Ordner schreiben |
| `tasks_list` | Lesen | Die Markierungen, die Aufgaben sind: Verantwortlicher (Person oder Assistent), Fälligkeitstag, Status, Verknüpfung und wie sie abgeschlossen wurde. `assignee: "assistant"` listet die Arbeit, die auf einen Assistenten wartet |
| `task_set`, `task_clear` | Bearbeiten | Macht eine Markierung zur Aufgabe oder ändert sie (Titel, Verantwortlicher, Fälligkeit, Status, Verknüpfung). Entfernt die Aufgabe |
| `tasks_check` | Bearbeiten | Schließt Aufgaben, deren verknüpfter Zeichnungsbereich oder Modellelement sich wirklich geändert hat. Übergeben Sie die Elementzustände, die Sie aus der anderen App gelesen haben |
| `revisions_changes` | Lesen | Die einfache Liste der Änderungen zwischen zwei geöffneten Planständen, um sie mit eigenen Worten wiederzugeben |
| `pins_list`, `decision_add` | Lesen, Bearbeiten | Sprachnotizen (Länge, wer, wann, Beschriftung; nie der Ton, kein Transkript) und Entscheidungen. Eine Entscheidung anheften und eine frühere ersetzen |
| `redline_export`, `redline_answer` | Exportieren, Bearbeiten | Schreibt die Redline-Datei für den Zeichner. Wendet die Antworten des Zeichners an |

Eine Markierung, die ein Assistent hinzufügt, nennt ihn als Autor: den Namen, den das Assistentenprogramm sich selbst gibt, gefolgt von „(Assistent)“, oder von „(Assistent für <Ihr Name>)“, sobald Sie Ihren Prüfernamen gesetzt haben. Seine Statusänderungen und Antworten sind ebenso signiert. Jede ist ein Rückgängig-Schritt. Das Speichern der markierten PDF bleibt bei Ihnen: verwenden Sie {{ui:Speichern}} wie gewohnt.

Ohne MarkupCraft zu öffnen, listet der CadCraft-MCP-Server die Markierungen einer PDF in einem Ordner, den Sie nennen (`markups_list`). `cadcraft info Set.pdf` gibt sie in der Befehlszeile aus.

## Auf einem Server ohne Bildschirm

Studio kann auf einem Linux-Computer ohne Bildschirm laufen: `cadcraft-studio --headless --root ~/sheets --allow read,edit,save,export`. Einstellungen müssen nicht geöffnet werden, und kein Ordner muss gewählt werden: Die Apps starten von selbst. Ihr Assistent öffnet MarkupCraft mit `studio_apps_open`, öffnet eine PDF aus dem Ordner `--root` (`pdf_open`), listet die Blätter und Markierungen auf, fügt Markierungen hinzu und beantwortet sie, und schreibt sie als CSV oder BCF in den Ordner `--root` (`markups_export`). Er erreicht nur diesen Ordner und nur das, was `--allow` nennt. Die vollständigen Schritte, die Befehlszeile und wie sich ein Assistent verbindet, stehen in der Hilfe von Studio: **Studio auf einem Server ohne Anzeige betreiben** (auf dem Startfenster von Studio drücken Sie {{key:F1}}).

## Wenn etwas nicht funktioniert

- **Der Assistent sieht keine Werkzeuge von MarkupCraft:** prüfen Sie, ob der Schalter in diesem Fenster eingeschaltet ist und das Fenster in Studio offen ist.
- **„needs the edit permission“:** setzen Sie unter {{ui:Assistenten}} einen Haken bei **Bearbeiten** und fragen Sie dann erneut.
- **„401“- oder „token“-Fehler:** das Token hat sich geändert (Studio wurde neu gestartet oder {{ui:Neues Token}}). Kopieren Sie das neue Token in die Einstellungen des Assistenten.

## Mit dem beginnen, was er kann, und lange Aufgaben

Bevor er beginnt, kann ein über Studio verbundener Assistent einen Überblick anfordern: welche Apps geöffnet sind und Assistenten annehmen, was Sie in jeder erlaubt haben, was die Werkzeuge jeder App lesen, ändern, speichern oder exportieren können (eine Zeile zu jedem), welche nur prüfen, die Einheiten, mit denen die App arbeitet, die fertigen Abläufe dazu und welche Werkzeuge zusammengehören (zum Beispiel: eine Änderung zuerst mit einer Vorschau testen, dann eine Prüfung ausführen). Die Übersicht entsteht aus dem, was die Apps und Ihre erlaubten Add-ons gerade anbieten, daher ist sie nie veraltet.

Der Assistent erfährt auch, wenn sich diese Übersicht ändert. Öffnen Sie eine App, schalten Sie Assistenten ein oder aus, ändern Sie die Erlaubnisse oder erlauben bzw. entziehen Sie die Werkzeuge eines Add-ons, wird ein Assistent, der über den Verbindungsbefehl von Studio verbunden ist, innerhalb weniger Sekunden informiert und fragt die neue Übersicht von sich aus ab. Einer, der sich über Adresse und Token verbindet, sieht die Änderung beim nächsten Abfragen.

Lange Aufgaben zeigen, wie weit sie sind, und können gestoppt werden. Gibt ein Assistent das Warten auf einen langen Aufruf auf, hört auch Studio auf zu warten und weist die App an, anzuhalten. Eine Änderung, die bereits vorgenommen wird, wird fertiggestellt und nie halb erledigt hinterlassen, sodass sie weiterhin ein einzelner Schritt ist, den Sie rückgängig machen können. Die Fortschrittsmeldungen erreichen Assistenten, die über den Befehlszeilen-Server laufen. Über Studio sind sie noch nicht verfügbar.

## Siehe auch

- [Rezepte für KI-Assistenten](common:assistants-recipes): ausgearbeitete Beispiele, jeweils mit den Werkzeugen, die sie aufrufen.
