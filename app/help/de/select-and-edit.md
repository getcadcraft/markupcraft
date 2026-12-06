---
title: Markierungen auswählen, verschieben und ändern
summary: Wählen Sie Markierungen per Klick oder mit einem Fenster, verschieben, skalieren, in kleinen Schritten bewegen, ausschneiden, kopieren, einfügen, an gleicher Position einfügen, duplizieren, löschen und rückgängig machen.
keywords: auswählen, Auswahl, alles auswählen, Auswahl aufheben, Fenster, Kreuzen, verschieben, skalieren, Griffe, Anfasser, in Schritten verschieben, ausschneiden, kopieren, einfügen, an gleicher Position einfügen, duplizieren, Zwischenablage, anderer Reiter, löschen, rückgängig, wiederholen, bearbeiten
from: 30447468
---

Wählen Sie zuerst {{ui:Auswahl}} ({{key:V}}). Auch {{key:Esc}} führt dorthin: Der erste Druck hebt die Auswahl auf, der nächste schaltet zurück auf {{ui:Auswahl}}.

## Markierungen auswählen

:::mouse
- **Eine Markierung:** klicken Sie sie an. Ein gestrichelter Rahmen und Griffe erscheinen, und {{ui:Eigenschaften}} zeigt sie an.
- **Eine hinzufügen oder entfernen:** halten Sie {{key:Shift}} gedrückt und klicken Sie.
- **Vollständig in einem Fenster:** ziehen Sie von links nach rechts auf eine leere Stelle des Blatts. Nur Markierungen, die ganz im Rahmen liegen, werden gewählt (durchgezogene Kontur).
- **Ein Fenster berührend:** ziehen Sie von rechts nach links. Alles, was der Rahmen berührt, wird gewählt (grün, gestrichelte Kontur).
- **Ellipse oder Lasso statt Rahmen:** der Pfeil neben {{ui:Auswahl}} bestimmt, was ein Ziehen zeichnet: {{ui:Rechteck}} (der Rahmen wie oben), {{ui:Ellipse}} (eine Ellipse innerhalb des gezogenen Rahmens) oder {{ui:Lasso}} (eine Freihandschlaufe). Dieselbe Regel für links nach rechts und rechts nach links gilt. Bei Ellipse oder Lasso wechselt {{key:Space}} beim Ziehen zwischen innen, berührend und Zaun (nur was die Linie kreuzt). {{ui:Einstellungen}} › {{ui:Zum Auswählen ziehen}} behält dieselbe Wahl bei.
- **Alles auf diesem Blatt:** {{key:Mod+A}} oder {{ui:Mehr}}, dann {{ui:Alles auswählen}} in der Gruppe {{ui:Bearbeiten}} der Symbolleiste.
- **Nichts:** klicken Sie auf eine leere Stelle, drücken Sie {{key:Esc}} oder wählen Sie {{ui:Mehr}}, dann {{ui:Auswahl aufheben}}.
:::

:::touch
- **Eine Markierung:** tippen Sie darauf.
- **Mehrere:** ziehen Sie mit einem Finger über eine leere Stelle des Blatts, um ein Fenster zu zeichnen. Von links nach rechts wird gewählt, was vollständig enthalten ist; von rechts nach links wird gewählt, was berührt wird.
- Tippen mit gehaltener {{key:Shift}} funktioniert nur mit angeschlossener Tastatur. Ohne Tastatur verwenden Sie ein Fenster.
- Ein Finger verschiebt in {{ui:Auswahl}} nie das Blatt; verwenden Sie zwei Finger oder das Werkzeug {{ui:Pan}}.
:::

Nur lesbare Kommentare, die mit der Datei kamen, zeigen einen grauen gestrichelten Rahmen ohne Griffe. Sie können gewählt und beantwortet, aber nicht geändert werden.

## Verschieben und Größe ändern

- **Verschieben:** ziehen Sie eine gewählte Markierung. Halten Sie {{key:Shift}} gedrückt, um nur in Vielfachen von 45° zu verschieben. Mehrere gewählte Markierungen werden gemeinsam verschoben.
- **Größe ändern:** Wenn eine Markierung gewählt ist, ziehen Sie an einem Griff. Quadratische Griffe ändern die Größe des Rahmens (halten Sie {{key:Shift}}, um die Proportionen zu behalten). Runde Griffe verschieben einen Eckpunkt einer Linie, Polylinie, eines Polygons, einer Wolke oder einer Messung (halten Sie {{key:Shift}} für 45°). Rautenförmige Griffe verschieben die Spitze und den Knick eines Hinweises. Stiftstriche skalieren aus ihrem Rahmen.
- **In kleinen Schritten bewegen:** drücken Sie die Pfeiltasten, um die Auswahl um ein Bildschirmpixel zu verschieben; halten Sie {{key:Shift}} für zehn. Jeder Tastendruck ist ein Rückgängig-Schritt.

## Inhalt oder Aussehen ändern

- **Text, Hinweise und Notizen:** doppelklicken Sie die Markierung, drücken Sie {{key:Enter}} oder wählen Sie {{ui:Auf dem Blatt bearbeiten}} in {{ui:Eigenschaften}}. Tippen Sie, dann klicken Sie außerhalb oder drücken Sie {{key:Mod+Enter}}. {{key:Esc}} bricht die Bearbeitung ab.
- **Stempel:** wählen Sie in {{ui:Eigenschaften}} einen anderen Stempel (ein Doppelklick öffnet {{ui:Eigenschaften}} für Sie).
- **Stil:** {{ui:Farbe}}, {{ui:Linienstärke}}, {{ui:Füllung}}, {{ui:Deckkraft}} und {{ui:Textgröße}} unter „Stil“ in {{ui:Eigenschaften}}. Bei mehreren Auswahlen zeigt {{ui:Eigenschaften}} die gewählten Arten und ändert sie alle auf einmal.

## Kopieren, einfügen und duplizieren

Die Gruppe {{ui:Bearbeiten}} der Symbolleiste hat {{ui:Kopieren}} und {{ui:Einfügen}}. Ihr Menü {{ui:Mehr}} enthält alle diese Befehle mit ihren Tasten.

| Befehl | Taste | Was er tut |
|---|---|---|
| {{ui:Ausschneiden}} | {{key:Mod+X}} | Kopiert die gewählten Markierungen und löscht sie |
| {{ui:Kopieren}} | {{key:Mod+C}} | Kopiert die gewählten Markierungen |
| {{ui:Einfügen}} | {{key:Mod+V}} | Setzt eine Kopie auf das Blatt, auf dem Sie sind (wo, siehe unten) |
| {{ui:An gleicher Position einfügen}} | {{key:Mod+Shift+V}} | Setzt die Kopie genau an die Stelle, von der sie kopiert wurde: auf demselben Blatt auf das Original; auf einem anderen Blatt an dieselbe Stelle auf dem Papier |
| {{ui:Duplizieren}} | {{key:Mod+D}} | Erstellt eine Kopie der Auswahl ein Stück nach unten und rechts, ohne das zuvor Kopierte zu berühren |

**Wo Einfügen die Kopie setzt:**

- {{key:Mod+V}} mit dem Zeiger auf dem Blatt setzt die Kopie zentriert an die Zeigerposition. Bewegen Sie den Zeiger, drücken Sie {{key:Mod+V}} erneut, und Sie setzen eine weitere.
- Die Schaltfläche {{ui:Einfügen}} (dann ist der Zeiger auf der Symbolleiste) oder {{key:Mod+V}} mit dem Zeiger außerhalb des Blatts setzt sie ein Stück nach unten und rechts vom Original. Jedes Einfügen derselben Kopie geht einen Schritt weiter, sodass Kopien einander nie verdecken. Auf einem anderen Blatt landet das erste Einfügen dort, wo sich das Original auf seinem Blatt befand. Liegt diese Stelle außerhalb der Ansicht, landet die Kopie in der Mitte der Ansicht.
- Damit {{key:Mod+V}} immer neben dem Original einfügt, wählen Sie {{ui:Neben der Kopie}} unter {{ui:Einfügen}} in den [Einstellungen von MarkupCraft](topic:settings).

Die eingefügten Markierungen sind gewählt, sodass Sie sie sofort ziehen können. Jedes Ausschneiden, Einfügen oder Duplizieren ist ein Rückgängig-Schritt: {{key:Mod+Z}} nimmt das ganze Einfügen zurück.

Eingefügte Kopien sind neue Markierungen. Sie erhalten Ihren Namen, das heutige Datum, den Status Offen, keine Mängelnummer und eine leere Unterhaltung. Art, Form, Stil, Text und Kommentar bleiben erhalten. Nur lesbare Kommentare aus der Datei können nicht kopiert oder ausgeschnitten werden.

**Zwischen Registerkarten:** Was Sie kopieren, wird auch in diesem Browser gehalten, sodass eine andere MarkupCraft-Registerkarte im selben Browser es einfügen kann. Markierungen zu kopieren nutzt nicht die Zwischenablage des Computers: Sie können sie nicht in ein anderes Programm einfügen, und woanders kopierter Text wird nicht als Markierung eingefügt.

**Rechtsklick-Menü:** Klicken Sie mit der rechten Taste auf eine Markierung (oder auf leeres Papier) für {{ui:Ausschneiden}}, {{ui:Kopieren}}, {{ui:Hier einfügen}}, {{ui:An gleicher Position einfügen}}, {{ui:Duplizieren}}, {{ui:Löschen}}, {{ui:Auswahl als Stempel speichern…}}, {{ui:Beim Speichern in die Seite reduzieren}}, {{ui:Hier ein Bild einfügen…}} und {{ui:Alles auswählen}}. Ein Rechtsklick auf eine nicht gewählte Markierung wählt sie zuerst. Ziehen mit der rechten Taste verschiebt weiterhin. Auf einem Touchscreen öffnet ein langer Druck auf eine Markierung dasselbe Menü (auf Text beginnt er die Bearbeitung des Textes). Die Menütaste oder {{key:Shift+F10}} öffnet es an der Auswahl.

Seiteninhalt, der mit dem Werkzeug {{ui:Inhalt}} gewählt wird, wird ebenfalls kopiert und eingefügt: siehe [Linien, Bilder und Text der Seite selbst ändern](topic:page-content).

Um einen Teil der Seite selbst als Bild zu kopieren (ein Rechteck, eine Ellipse oder eine Freiform) oder als durchscheinende Überlagerung für ein anderes Blatt oder eine andere App, siehe [Einen Bereich der Seite oder eine Überlagerung kopieren](topic:copy-an-area).

## Löschen

Drücken Sie {{key:Delete}} oder {{key:Backspace}}, wählen Sie {{ui:Mehr}} und dann {{ui:Löschen}} in der Symbolleiste oder {{ui:Löschen}} in {{ui:Eigenschaften}}. Die Statusleiste sagt, wie viele gelöscht wurden. Nur lesbare Kommentare aus der Datei werden nie gelöscht („bleibt wie in der Datei“).

## Rückgängig und Wiederholen

- {{key:Mod+Z}} macht rückgängig, {{key:Mod+Y}} oder {{key:Mod+Shift+Z}} wiederholt. Die Symbolleiste hat {{ui:Rückgängig}} und {{ui:Wiederholen}}.
- Die Statusleiste sagt, was rückgängig gemacht wurde („Verschieben der Markierung rückgängig gemacht.“).
- Rückgängig umfasst jede Änderung an Markierungen, Status, Antworten, Mängelpunkten, Blattmaßstäben und Blattnamen, bis zu 500 Schritte.
- Der Verlauf wird gelöscht, wenn Sie den Satz schließen.

## Markierungen auf andere Blätter kopieren

Um denselben Stempel, dieselbe Notiz oder Wolke auf mehrere Blätter zu setzen, wählen Sie sie (oder mehrere Markierungen) aus und wählen Sie {{ui:Auf andere Blätter kopieren…}} in {{ui:Eigenschaften}}. Setzen Sie einen Haken bei den Blättern oder bei {{ui:Alle Blätter}} und wählen Sie {{ui:Kopieren}}. Jedes Blatt erhält eine Kopie an derselben Stelle auf der Seite, signiert mit Ihrem Namen. Ein {{key:Mod+Z}} entfernt sie alle.
