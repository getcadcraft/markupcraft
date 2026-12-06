---
title: Blatt kalibrieren und messen
summary: Legen Sie den Maßstab jedes Blatts über eine Voreinstellung oder ein bekanntes Maß fest und messen Sie danach Längen, Flächen mit Umfängen und Anzahlen.
keywords: kalibrieren, Maßstab, Maßstab festlegen, messen, Länge, Abstand, Bemaßung, Fläche, Quadratfuß, Umfang, zählen, Anzahl, Mengenermittlung, Menge, Lineal, Arithmetik, Berechnung, plus, Bruch
from: bb4335da
---

Längen und Flächen benötigen den Maßstab des Blatts. MarkupCraft speichert den Maßstab **pro Blatt**: Kalibrieren Sie jedes Blatt, das Sie messen. Zählungen benötigen keinen Maßstab.

In der Statusleiste steht der Maßstab des aktuellen Blatts oder „Nicht kalibriert“.

## Einen Maßstab aus der Liste wählen

Verwenden Sie dies, wenn die PDF in voller Größe vorliegt (ein Blatt 24 × 36, das im Maßstab 24 × 36 gedruckt wird) und die Zeichnung ihren Maßstab angibt.

1. Klicken Sie in der Statusleiste auf die Maßstabsschaltfläche („Nicht kalibriert“). Das Feld „Blattmaßstab“ öffnet sich.
2. Wählen Sie unter {{ui:Maßstab}} den Maßstab: Architektur (1/32" = 1'-0" bis 3" = 1'-0"), Ingenieur (1" = 10' bis 1" = 100') oder metrisch (1:1 bis 1:1000).
3. Wählen Sie {{ui:Maßstab festlegen}}.

Ergebnis: Die Statusleiste zeigt den Maßstab, zum Beispiel `1/4" = 1'-0"`. Bei Architektur-Maßstäben zeigen Längen Fuß und Zoll, bei Ingenieur-Maßstäben Dezimalfuß, bei metrischen Maßstäben bis 1:50 Millimeter und ab 1:100 Meter.

:::warning
Eine Voreinstellung ist nur richtig, wenn die PDF nicht verkleinert wurde. Ein halbmaßstäblicher Satz oder ein Blatt, das beim Erstellen auf „Seite einpassen“ gesetzt war, misst mit einer Voreinstellung falsch. Kalibrieren Sie dann über ein bekanntes Maß und prüfen Sie in jedem Fall ein Maß.
:::

## Über ein bekanntes Maß kalibrieren

Verwenden Sie dies bei halbmaßstäblichen Sätzen, gescannten Blättern, Details in ungewöhnlichen Maßstäben oder um eine Voreinstellung zu prüfen.

1. Suchen Sie ein langes Maß, dem Sie vertrauen, oder eine grafische Maßstabsleiste.
2. Wählen Sie {{ui:Kalibrieren}} in der Gruppe {{ui:Messen}} (oder wählen Sie {{ui:Zwei Punkte wählen}} im Feld „Blattmaßstab“).
3. Klicken Sie auf das eine Ende des Maßes, dann auf das andere. (Oder ziehen Sie von einem Ende zum anderen.) Zoomen Sie vorher für Genauigkeit hinein; {{key:Shift}} hält die Linie in 45°-Schritten.
4. Das Feld zeigt, wie weit die Punkte auf dem Papier auseinanderliegen, und fragt: „Wie weit liegen sie in Wirklichkeit auseinander?“ Geben Sie den {{ui:Tatsächlicher Abstand}} ein, zum Beispiel `24'-0"`, `12' 6 1/2"`, `7.2 m` oder `900 mm`.
5. Wählen Sie unter {{ui:Längen anzeigen in}}, wie Längen angezeigt werden: {{ui:Fuß und Zoll}}, {{ui:Dezimale Fuß}}, {{ui:Zoll}}, {{ui:Meter}} oder {{ui:Millimeter}}.
6. Wählen Sie {{ui:Maßstab festlegen}}.

Ergebnis: Die Statusleiste zeigt „Kalibriert: 24'-0" über 1.00 in“ (die tatsächliche Länge und die Länge auf dem Papier), und das Werkzeug, mit dem Sie messen wollten, wird wieder aktiv. Alle Arten, eine Länge einzugeben, finden Sie unter [Einheiten und Längen](topic:units-and-scales).

Der tatsächliche Abstand kann auch eine kleine Berechnung sein: `12'6"+3/4"`, `(24'-0")/3` oder `2*450mm`. Verwenden Sie `+ - * /` und Klammern; eine Zahl ohne Einheit zählt in der Einheit unter {{ui:Längen anzeigen in}} (bei {{ui:Fuß und Zoll}} also in Fuß). {{ui:Maßstab festlegen}} verwendet das Ergebnis.

Wenn MarkupCraft Ihre Eingabe nicht lesen kann, sagt das Feld es: „Das ist keine Länge, die MarkupCraft versteht. Versuchen Sie 24'-0", 12' 6 1/2", 7.2 m oder 900 mm.“ Eine Berechnung, die nicht aufgelöst werden kann, nennt den Grund und die Stelle, zum Beispiel „Eine Klammer ist nicht geschlossen (Zeichen 5).“

## Eine Länge messen

1. Wählen Sie {{ui:Länge}} ({{key:M}}).
2. Klicken Sie auf den Anfang, dann auf das Ende. Oder ziehen Sie vom Anfang zum Ende. {{key:Shift}} hält sie in 45°-Schritten.

Ergebnis: Eine Maßlinie mit Strichen und der Länge darauf. Die Statusleiste wiederholt sie („Länge: 12'-6 1/2" (1/4" = 1'-0")."), und {{ui:Eigenschaften}} zeigt sie unter {{ui:Länge}}. Fuß und Zoll werden auf die nächsten 1/16" gerundet.

Hat das Blatt noch keinen Maßstab, wechselt {{ui:Länge}} zu {{ui:Kalibrieren}}, und die Statusleiste erklärt: „Kalibrieren Sie dieses Blatt zuerst: Wählen Sie zwei Punkte mit bekanntem Abstand oder legen Sie seinen Maßstab fest. Dann messen.“ Nach dem Festlegen des Maßstabs wird {{ui:Länge}} wieder aktiv.

## Den Wert ohne Hintergrund anzeigen

Der Wert einer Messung sitzt normalerweise auf einer kleinen Fläche in der Papierfarbe, damit die Maßlinie nicht durch die Ziffern läuft. Auf einem dichten Plan kann diese Fläche die darunterliegenden Linien oder Texte verdecken.

1. Wählen Sie die Messung aus (oder wählen Sie zuerst das Werkzeug, um es für jede neue Messung festzulegen).
2. Deaktivieren Sie in {{ui:Eigenschaften}} unter „Stil“ {{ui:Hintergrund der Beschriftung}}.

Ergebnis: Die Fläche verschwindet, und die Zeichnung ist um die Ziffern herum sichtbar. Der Wert einer Länge rückt knapp über seine Linie, sodass die Linie ihn nicht kreuzt. Das gilt für {{ui:Länge}}, {{ui:Winkel}}, {{ui:Fläche}} und {{ui:Zählen}}, wird in der PDF gespeichert, und MarkupCraft merkt sich die Einstellung des Werkzeugs in diesem Browser. Setzen Sie {{ui:Hintergrund der Beschriftung}} erneut einen Haken, um die Fläche zurückzuholen.

## Maßstabsgerecht skizzieren

Auf einem kalibrierten Blatt können Sie tatsächliche Längen eingeben, während Sie eine {{ui:Linie}}, einen {{ui:Pfeil}}, eine {{ui:Länge}}, eine {{ui:Polylinie}}, ein {{ui:Polygon}}, eine {{ui:Freie Wolke}}, eine {{ui:Fläche}} oder einen Raum zeichnen:

1. Klicken Sie auf den ersten Punkt.
2. Zeigen Sie in die Richtung des nächsten Segments und geben Sie seine Länge ein, zum Beispiel `16` (in der Einheit des Blatts), `12'6"` oder `3.5 m`. Ein Feld erscheint neben dem Zeiger, während Sie tippen.
3. Drücken Sie {{key:Enter}}. Der Punkt landet in dieser Entfernung in Zeigerrichtung.

Um die Richtung genau festzulegen, fügen Sie `<` und einen Winkel in Grad hinzu: `8 < 90` geht 8 Fuß genau nach oben, `4<0` nach rechts, `10 < 225` nach unten und links, so wie das Blatt betrachtet wird (auch gedrehte Seiten). Geben Sie für die nächsten Ecken weiter Längen ein und schließen Sie die Form wie üblich ab. {{key:Esc}} schließt das Feld, ohne einen Punkt zu setzen.

## Einen Winkel messen

1. Wählen Sie {{ui:Winkel}} ({{key:X}}).
2. Klicken Sie auf das Ende des einen Schenkels, dann auf die Ecke, dann auf das Ende des anderen Schenkels.

Ergebnis: Die beiden Schenkel, ein kleiner Bogen an der Ecke und der Winkel in Grad, auf eine Dezimalstelle genau (0° bis 180°). Ein Winkel benötigt keinen Maßstab. {{ui:Eigenschaften}} zeigt ihn unter {{ui:Winkel}}, und die Liste, CSV und BCF enthalten ihn.

Ein {{ui:Bogen}} ({{key:O}}) zeigt auf einem kalibrierten Blatt außerdem seine Länge entlang der Kurve in {{ui:Eigenschaften}}.

## Eine Fläche und ihren Umfang messen

1. Wählen Sie {{ui:Fläche}} ({{key:Q}}).
2. Klicken Sie auf jede Ecke des Raums oder Bereichs.
3. Beenden Sie mit einem Doppelklick, {{key:Enter}} oder einem Rechtsklick (auf Touch mit Doppeltippen). {{key:Backspace}} entfernt die letzte Ecke.

Ergebnis: Eine schattierte Kontur mit der Fläche und „P“ mit dem Umfang in der Mitte, zum Beispiel „128.00 sq ft“ und „P 48'-0"“. Bei Fuß-Maßstäben ergibt sich Quadratfuß, bei Zoll Quadratzoll, bei Metern Quadratmeter, bei Millimetern Quadratmillimeter. Eine Fläche braucht mindestens drei Ecken.

### Aussparungen

Um eine Stütze, einen Schacht oder einen Innenhof auszunehmen, wählen Sie die Fläche aus und wählen Sie {{ui:Aussparung hinzufügen}} in {{ui:Eigenschaften}}. Klicken Sie innerhalb der Fläche auf die Ecken der Aussparung und beenden Sie wie bei einer Fläche. Die Aussparung bleibt offen (nicht schattiert), ihre Fläche wird abgezogen, und ihre Kanten werden zum Umfang addiert: Ein Raum von 16' × 8' mit einer Aussparung von 4' × 4' ergibt „112.00 sq ft“ und „P 64'-0"“. Fügen Sie so viele hinzu, wie Sie brauchen; sie dürfen sich weder gegenseitig noch die Kontur der Fläche überschneiden. {{ui:Aussparungen entfernen}} nimmt alle heraus, und {{key:Mod+Z}} macht eine rückgängig.

## Dinge zählen

1. Wählen Sie {{ui:Zählen}} ({{key:U}}).
2. Geben Sie in {{ui:Eigenschaften}} einen {{ui:Gruppenname}} ein, zum Beispiel „Bodenabläufe“. (Er bleibt für das nächste Mal erhalten.)
3. Klicken Sie auf jedes Element im Blatt.

Ergebnis: Jeder Klick setzt einen nummerierten Punkt. Der erste Punkt trägt eine Beschriftung wie „Bodenabläufe: 7“, und die Statusleiste zeigt die laufende Summe.

- **Eine weitere Gruppe beginnen:** Drücken Sie einmal {{key:Esc}} (das hebt die Auswahl auf), ändern Sie den {{ui:Gruppenname}} und klicken Sie erneut.
- **Zu einer vorhandenen Gruppe hinzufügen:** Wählen Sie zuerst die Gruppe aus, dann {{ui:Zählen}} und klicken Sie.
- **Eine Markierung entfernen:** Wählen Sie die Gruppe aus, halten Sie {{key:Shift}} gedrückt und klicken Sie auf den Punkt. Wird der letzte Punkt entfernt, verschwindet die Gruppe. Auf einem Touchscreen ohne Tastatur verwenden Sie stattdessen {{key:Mod+Z}} oder {{ui:Rückgängig}}.
- **Eine Gruppe umbenennen:** Wählen Sie sie aus und bearbeiten Sie {{ui:Gruppenname}} in {{ui:Eigenschaften}}.

Eine Zählgruppe gehört zu einem Blatt. Zählungen auf mehreren Blättern erscheinen in der Markierungsliste als getrennte Gruppen.

## Maßstab ändern oder entfernen

Klicken Sie auf die Maßstabsschaltfläche in der Statusleiste. Das Feld zeigt den aktuellen Maßstab; wählen Sie einen anderen, wählen Sie {{ui:Zwei Punkte wählen}} oder wählen Sie {{ui:Maßstab entfernen}}.

Bereits gezeichnete Längen und Flächen werden sofort mit dem neuen Maßstab **neu gemessen**. Rückgängig stellt den alten Maßstab wieder her.

## Wohin die Werte gehen

- {{ui:Eigenschaften}} zeigt die Werte der gewählten Messung.
- Die Registerkarte {{ui:Markierungen}} listet jeden Wert, und ihre CSV hat eine Spalte „Messung“. Siehe [Die Markierungsliste](topic:markups-list-and-export).
- Die gespeicherte PDF behält den Maßstab auf der Seite und schreibt Längen und Flächen als Messkommentare, damit andere PDF-Programme, die Messungen verstehen, sie anzeigen können. Siehe [Was in der PDF gespeichert wird](topic:what-the-pdf-keeps).

Für eine vollständige Mengenermittlung mit Positionen, Baugruppen und Preisen verwenden Sie TakeoffCraft: MarkupCraft misst zur Prüfung, nicht zur Kalkulation.
