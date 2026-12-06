---
title: Einstellungen von MarkupCraft
summary: Ändern Sie Ihren Namen, die Farbe und Linienstärke neuer Markierungen, wohin Einfügen Kopien setzt, sowie die Einheiten für Längen und die Blattposition.
keywords: Einstellungen, Voreinstellungen, Optionen, Name, Autor, Farbe, Standardfarbe, Linienstärke, dick, dünn, einfügen, am Zeiger, Versatz, Einheiten, metrisch, Millimeter, Zoll, Fuß, zurücksetzen, Einstellungen durchsuchen, Einstellung finden
from: 08cbdc8e
---

Öffnen Sie {{ui:Einstellungen}} mit dem Zahnrad in der Leiste oben oder mit {{key:Mod+,}}. Der erste Reiter, {{ui:MarkupCraft}}, enthält die Einstellungen dieser App. {{ui:Allgemein}} enthält die, die alle CadCraft-Apps gemeinsam nutzen (Design, Symbolleiste, Panels). Die Einstellungen von MarkupCraft gelten nur in dieser App: Sie ändern sie hier, und dieser Browser merkt sie sich (siehe [Was in diesem Browser bleibt](topic:browser-storage)). Eine Änderung wirkt sofort; es gibt nichts zu speichern.

## Ihr Name

{{ui:Name auf Markierungen}} ist der Name, den jede neue Markierung und Antwort trägt, und den gespeicherte PDFs als Autor des Kommentars anzeigen. Es ist derselbe Name wie in der Schaltfläche am rechten Ende der Statusleiste. Ändern Sie ihn an einer der beiden Stellen. Bereits gezeichnete Markierungen behalten den Namen, mit dem sie erstellt wurden. Siehe [Ihren Autorennamen festlegen](topic:set-your-name).

## Neue Markierungen

- **{{ui:Markierungsfarbe}}** ist die Farbe, mit der neue Stifte, Linien, Pfeile, Rechtecke, Ellipsen, Polylinien, Polygone, Wolken, Hinweise und Texte beginnen (zu Beginn Rot). Hervorhebungen, Notizen, Stempel, Längen, Flächen und Zählungen behalten ihre eigenen Farben, weil ihre Farben ausdrücken, was sie sind.
- **{{ui:Dünne Linien}}, {{ui:Normal}}, {{ui:Dicke Linien}}** machen die Linien derselben Markierungen halb so breit, wie sie sind, unverändert oder um die Hälfte breiter.

Eine Farbe oder Linienstärke, die Sie für ein Werkzeug in {{ui:Eigenschaften}} wählen (wenn dieses Werkzeug aktiv ist und nichts gewählt ist), hat Vorrang vor diesen. Werkzeuge aus dem [Werkzeugkasten](topic:tool-chest) behalten ihren eigenen Stil. Bereits gezeichnete Markierungen ändern sich nicht: Wählen Sie sie aus und ändern Sie sie in {{ui:Eigenschaften}}.

## Einfügen

Wohin {{key:Mod+V}} das Kopierte setzt:

- **{{ui:Am Zeiger}}** (der Ausgangspunkt): Mit dem Zeiger auf dem Blatt landet die Kopie zentriert an der Stelle, auf die er zeigt. Liegt der Zeiger woanders, landet sie neben dem Original.
- **{{ui:Neben der Kopie}}**: immer ein Stück nach unten und rechts vom Original, bei jedem Einfügen einen Schritt weiter.

Die Schaltfläche {{ui:Einfügen}} und {{key:Mod+Shift+V}} ({{ui:An gleicher Position einfügen}}) funktionieren bei beiden Einstellungen gleich. Siehe [Kopieren, einfügen und duplizieren](topic:select-and-edit#copy-paste-and-duplicate).

## Messungen

- **{{ui:Längen anzeigen in}}** ist die Einheit, die der Dialog zum Maßstab zuerst anbietet, wenn Sie über zwei Punkte kalibrieren: Fuß und Zoll, Dezimalfuß, Zoll, Meter oder Millimeter. Bereits kalibrierte Blätter behalten ihre Einheit. Siehe [Blatt kalibrieren und messen](topic:calibrate-and-measure).
- **{{ui:Position auf dem Blatt}}** wählt Zoll oder Millimeter für die Zeigerposition unten links auf dem Bildschirm. Es ist eine Position auf dem Papier, keine reale Entfernung.

## Zurücksetzen

{{ui:MarkupCraft-Einstellungen zurücksetzen}} unten im Dialog setzt diese Einstellungen sowie die Panel- und Symbolleisten-Einstellungen unter {{ui:Allgemein}} auf den Ausgangszustand zurück. Ihr Name bleibt erhalten, weil er sagt, wer Sie sind, und nicht, wie Sie gerne arbeiten. Auch die Farben, die Sie im eigenen Panel jedes Werkzeugs gewählt haben, bleiben erhalten.

## Einstellungen durchsuchen

Geben Sie im Feld **Einstellungen durchsuchen** oben in {{ui:Einstellungen}} ein (oder drücken Sie {{key:Ctrl+F}}, während die Einstellungen offen sind), um eine Einstellung zu finden, ohne zu wissen, in welchem Reiter oder Abschnitt sie steht. Die Suche prüft den Namen der Einstellung, ihren Hilfetext und den Namen des Abschnitts, in dem sie steht, in beiden Reitern. Jedes Wort, das Sie eingeben, engt die Liste ein. Ein Abschnitt, dessen eigener Name passt, zeigt alles darin. Während Sie suchen, weicht die Liste der Abschnitte zurück, und jeder Treffer wird nacheinander angezeigt; eingeklappte Teile mit einem Treffer werden geöffnet. Passt nichts, zeigen die Einstellungen „Keine Einstellung passt“. Drücken Sie {{key:Esc}}, um das Feld zu leeren (drücken Sie erneut, um die Einstellungen zu schließen), oder wählen Sie einen Reiter, um zur normalen Ansicht zurückzukehren.
