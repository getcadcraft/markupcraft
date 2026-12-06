---
title: Ein Rundgang durch den Bildschirm
summary: Die Symbolleiste, die Blattliste, der Blattbereich, die fünf Panels rechts und die Statusleiste, nach ihren Bezeichnungen auf dem Bildschirm.
keywords: Bildschirm, Anordnung, Layout, Symbolleiste, Panels, Seitenleiste, Miniaturansichten, Eigenschaften, Statusleiste, Oberfläche, Vollbild, Design, dunkler Modus
from: 953b3e99
---

MarkupCraft füllt das Browserfenster. Von oben nach unten und von links nach rechts:

## Die Leiste ganz oben

Die dünne Leiste über allem gehört zur CadCraft-Familie, nicht zu MarkupCraft selbst. Sie enthält:

- den App-Namen und die Version, die Sie ausführen,
- {{ui:Über MarkupCraft}}, das die Seite der App auf der Website öffnet,
- {{ui:Hilfe}}, das diese Hilfe in einem Seitenpanel öffnet (oder drücken Sie {{key:F1}}),
- {{ui:Für Offline speichern}}, das MarkupCraft, seinen PDF-Leser und -Schreiber sowie diese Hilfe in diesem Browser behält, damit sie ohne Verbindung öffnet. Danach steht dort „Offline bereit“ (siehe [Offline arbeiten](common:offline)),
- die Schaltfläche für den Bildschirmmodus ({{ui:Vollbild}}), und
- {{ui:Einstellungen}} (oder {{key:Mod+,}}) mit einem Reiter {{ui:MarkupCraft}} für die eigenen Einstellungen dieser App und {{ui:Allgemein}} für die, die alle CadCraft-Apps teilen (siehe [Einstellungen von MarkupCraft](topic:settings)), und
- {{ui:Papier}} und {{ui:Modell}}, das helle und das dunkle Design. In {{ui:Modell}} werden die Blätter hell auf dunkel gezeichnet; Ihre Markierungen behalten ihre eigenen Farben.

Die Schaltfläche für den Bildschirmmodus oder {{key:Ctrl+Shift+F}} schaltet durch drei Modi: normal, Vollbild und Vollbild mit ausgeblendeten Leisten. Sind die Leisten ausgeblendet, bewegen Sie den Zeiger an den oberen Rand des Bildschirms (oder tippen Sie dort), dann gleiten sie zurück. Diese Tastenkombination verwendet auf jedem Computer die Ctrl-Taste, auch am Mac.

:::note
Im Vollbild beendet {{key:Esc}} auch das Vollbild des Browsers. Wollten Sie nur ein Zeichnen abbrechen, drücken Sie {{key:Ctrl+Shift+F}} erneut, um zum Vollbild zurückzukehren.
:::

## Die Symbolleiste

Unter der oberen Leiste sind die Werkzeuge gruppiert und beschriftet. {{ui:Datei}} und {{ui:Bearbeiten}} kommen zuerst auf der Symbolleiste, dann die Werkzeuggruppen:

| Gruppe | Schaltflächen |
|---|---|
| Datei | {{ui:Öffnen}}, {{ui:Speichern}}, {{ui:Schließen}} |
| Auswahl | {{ui:Auswahl}}, {{ui:Pan}} |
| Zeichnen | {{ui:Stift}}, {{ui:Hervorhebung}}, {{ui:Linie}}, {{ui:Pfeil}}, {{ui:Rechteck}}, {{ui:Ellipse}}, {{ui:Polylinie}}, {{ui:Polygon}} |
| Überarbeiten | {{ui:Wolke}}, {{ui:Freie Wolke}} |
| Beschriften | {{ui:Hinweis}}, {{ui:Text}}, {{ui:Notiz}}, {{ui:Stempel}} |
| Messen | {{ui:Kalibrieren}}, {{ui:Länge}}, {{ui:Fläche}}, {{ui:Zählen}} |
| Bearbeiten | {{ui:Rückgängig}}, {{ui:Wiederholen}}, {{ui:Kopieren}}, {{ui:Einfügen}}, und {{ui:Mehr}}: {{ui:Ausschneiden}}, {{ui:Kopieren}}, {{ui:Einfügen}}, {{ui:An gleicher Position einfügen}}, {{ui:Duplizieren}}, {{ui:Löschen}}, {{ui:Alles auswählen}}, {{ui:Auswahl aufheben}} |

Das gerade verwendete Werkzeug sieht gedrückt aus. Halten Sie den Zeiger über eine Schaltfläche, um ihre Taste zu sehen (zum Beispiel „Rechteck (R)“). Das Menü {{ui:Mehr}} listet die Taste jedes Befehls daneben. Schaltflächen, die gerade nicht wirken können, sind abgeblendet: {{ui:Kopieren}}, bis Sie eine Markierung wählen, und {{ui:Einfügen}}, bis etwas kopiert ist. Ein kleiner Punkt nach {{ui:Speichern}} bedeutet, dass einige Markierungen noch nicht gespeichert sind. Die vollständige Tastenliste steht unter [Tastatur und Maus](topic:keyboard).

Ein Werkzeug bleibt aktiv, nachdem Sie damit gezeichnet haben, sodass Sie mehrere Wolken hintereinander zeichnen können. Drücken Sie {{key:Esc}} (zweimal, wenn die neue Markierung noch gewählt ist) oder {{key:V}}, um zu {{ui:Auswahl}} zurückzukehren.

## Die Blattliste (links)

{{ui:Blätter}} listet jede Seite jeder geöffneten PDF. Jede Zeile zeigt ein kleines Bild des Blatts, seinen Namen, seine Blattnummer oder Datei und Seite und wie viele Markierungen es hat. Die Zahl nach der Überschrift ist die Anzahl der Blätter.

- Klicken Sie auf eine Zeile, um dieses Blatt anzuzeigen.
- Tippen Sie in {{ui:Blätter durchsuchen}}, um nach Blattname, Blattnummer oder Dateiname zu filtern. Drücken Sie {{key:Enter}}, um den ersten Treffer zu öffnen.

Blattnamen stammen aus der PDF, wenn sie welche enthält. Siehe [Einen Plansatz öffnen und zwischen Blättern wechseln](topic:open-a-plan-set).

## Der Blattbereich (Mitte)

Das Blatt, an dem Sie arbeiten. Bevor etwas geöffnet ist, steht dort „Einen Plansatz öffnen“ mit einer Schaltfläche {{ui:PDFs öffnen}}. Legen Sie PDFs irgendwo hier ab, um sie zu öffnen.

Unter dem Blatt hat eine schmale Leiste:

- die Pfeile für das vorherige und nächste Blatt sowie „3 von 12: A-101 — Grundriss“ (halten Sie den Zeiger darüber, um Datei und Seite zu sehen),
- verkleinern, das Zoomfeld (geben Sie einen Prozentwert ein und drücken Sie {{key:Enter}}; 100 % ist die Originalgröße auf einem typischen Bildschirm), vergrößern,
- {{ui:Seite einpassen}} und {{ui:Breite einpassen}}.

Jedes Blatt merkt sich seinen eigenen Zoom, solange der Satz geöffnet ist.

Wenn Sie zwei Blätter vergleichen, erscheint hier eine Legende: „Nur auf dem alten Blatt“, „Nur auf dem neuen Blatt“ und „Auf beiden“. Siehe [Zwei Revisionen vergleichen](topic:compare-revisions).

## Die Panels (rechts)

Fünf Reiter:

| Reiter | Was es zeigt |
|---|---|
| {{ui:Eigenschaften}} | Die gewählte Markierung: Autor, Daten, gemessene Werte, Status, Betreff, Text, Kommentar, Stil, ihre Antworten und ihr Mängelpunkt. Mit einem aktiven Zeichenwerkzeug und ohne Auswahl die Einstellungen, die neue Markierungen verwenden werden. Ohne Auswahl und mit aktiver {{ui:Auswahl}} das Blatt: Nummer, Titel, woher der Name stammt, Papiergröße, Maßstab und {{ui:Blatt umbenennen}}. |
| {{ui:Markierungen}} | Jede Markierung im geöffneten Satz, mit Filtern und den Exporten {{ui:CSV}} und {{ui:BCF}}. Siehe [Die Markierungsliste](topic:markups-list-and-export). |
| {{ui:Mängelliste}} | Nummerierte Mängelpunkte mit Verantwortlichem, Fälligkeitsdatum und Status. Siehe [Eine Mängelliste erstellen](topic:punch-list). |
| {{ui:Werkzeuge}} | Der Werkzeugkasten: gespeicherte, gestaltete Werkzeuge. Siehe [Der Werkzeugkasten](topic:tool-chest). |
| {{ui:Vergleichen}} | Zwei Blätter überlagern. Siehe [Zwei Revisionen vergleichen](topic:compare-revisions). |

## Die Statusleiste (unten)

- Links, wo der Zeiger auf dem Blatt ist: die Position auf dem Papier in Zoll (oder Millimetern, unter [Einstellungen](topic:settings)).
- In der Mitte Meldungen: was ein Werkzeug als Nächstes erwartet, was gerade gespeichert wurde, warum etwas abgelehnt wurde. **Lesen Sie sie, wenn etwas nicht passiert.**
- Die Maßstabsschaltfläche des Blatts („Nicht kalibriert“ oder der Maßstab). Klicken Sie darauf, um den Maßstab festzulegen. Siehe [Blatt kalibrieren und messen](topic:calibrate-and-measure).
- Ihr Name („Namen festlegen“, bis Sie einen angeben). Klicken Sie darauf, um ihn zu ändern.

## Auf einem kleinen Bildschirm

Unterhalb von etwa 1180 Pixeln Breite werden die Panels schmaler und die Blattbilder kleiner. Auf einem Bildschirm in Telefongröße stapeln sich die Teile: Symbolleiste (seitlich scrollbar), das Blatt, die Statusleiste, die Panels und unten die Blattliste. Ein Tablet im Querformat behält das volle Layout.
