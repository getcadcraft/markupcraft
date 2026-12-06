---
title: Menüs, Tasten und Maus
summary: Wählen Sie die eigene Symbolleiste von MarkupCraft, eine Menüleiste für die PDF-Prüfung oder ein Menüband, geben Sie jedem Werkzeug eine eigene Taste, verschieben Sie Werkzeuge zwischen Menüs und legen Sie fest, was das Rad und die Maustasten tun.
keywords: Menüstil, Menüs, Menüleiste, Symbolleiste, Menüband, Registerkarten, PDF-Prüfung, Tastenkürzel, Tastenbelegung, Tasten, anpassen, neu belegen, Maus, Rad, umkehren, Zoomrichtung, mittlere Taste, rechte Taste, verschieben, Pan, Export, Import, Wechsel, vertraut
from: d1e1c133
---

Die Werkzeuge von MarkupCraft sind gleich, egal auf welchem Weg Sie sie erreichen. Ein **Menüstil** bestimmt nur, wo sie auf dem Bildschirm stehen, wie sie dort heißen und mit welchen Tasten sie gewählt werden. Wählen Sie einen in {{ui:Einstellungen}} ({{key:Mod+,}}) › {{ui:MarkupCraft}} › {{ui:Menüs, Tasten und Maus}}. Die Änderung wirkt sofort, und dieser Browser merkt sie sich.

## Die drei Stile

| Stil | Was Sie erhalten |
|---|---|
| {{ui:MarkupCraft}} | Die eigene Symbolleiste von MarkupCraft ({{ui:Datei}}, {{ui:Bearbeiten}}, {{ui:Auswahl}}, Zeichnen, Überarbeiten, Beschriften, {{ui:Messen}}) und ihre Ein-Buchstaben-Tasten: {{key:V}} Auswahl, {{key:H}} Pan, {{key:P}} Stift, {{key:I}} Hervorhebung, {{key:L}} Linie, {{key:A}} Pfeil, {{key:R}} Rechteck, {{key:E}} Ellipse, {{key:C}} Wolke, {{key:K}} Hinweis, {{key:T}} Text, {{key:N}} Notiz, {{key:S}} Stempel, {{key:M}} Länge, {{key:Q}} Fläche, {{key:U}} Zählen. Der Ausgangspunkt. |
| {{ui:PDF-Prüfung}} | Eine Menüleiste ({{ui:Datei}}, {{ui:Bearbeiten}}, {{ui:Ansicht}}, {{ui:Dokument}}, {{ui:Markierung}}, {{ui:Messen}}, {{ui:Prüfen}}, {{ui:Fenster}}) über einer Reihe von Prüfwerkzeugen, mit Tasten, so belegt, wie PDF-Prüfprogramme ihre belegen: {{key:V}} Auswahl, {{key:Shift+V}} Pan, {{key:H}} Hervorhebung, {{key:Q}} Hinweis, {{key:N}} Polygon, {{key:Shift+N}} Polylinie, {{key:Shift+T}} Notiz, {{key:Shift+A}} Bogen, und die Messungen auf {{key:Alt+Shift}}: {{key:Alt+Shift+K}} kalibrieren, {{key:Alt+Shift+L}} Länge, {{key:Alt+Shift+G}} Winkel, {{key:Alt+Shift+A}} Fläche, {{key:Alt+Shift+C}} Zählen. {{key:Alt+L}} öffnet die Markierungsliste. Die mittlere Taste verschiebt das Blatt; ein Rechtsklick nicht. |
| {{ui:Menüband}} | Registerkarten, nach der Arbeit benannt: {{ui:Markieren}} (auswählen, zeichnen, Wolken, Hinweise, Text, Notizen, Stempel), {{ui:Messen}}, {{ui:Bearbeiten}}, {{ui:Prüfen}} (die Markierungsliste und ihre Exporte, BCF-Themen, die Mängelliste, Baustellendatensätze, der Werkzeugkasten, Vergleichen), {{ui:Seiten}} und {{ui:Ansicht}}, mit {{ui:Datei}} und Schnellschaltflächen zum Öffnen, Speichern, Rückgängig und Wiederholen. Die Werkzeuge behalten die Ein-Buchstaben-Tasten von MarkupCraft. Eine Schaltfläche für ein nicht geöffnetes Panel öffnet zuerst dieses Panel. |

Jeder Stil behält die {{key:Mod}}-Tasten: {{key:Mod+Z}}, {{key:Mod+Y}}, {{key:Mod+S}}, {{key:Mod+O}}, {{key:Mod+P}}, {{key:Mod+C}}, {{key:Mod+X}}, {{key:Mod+V}}, {{key:Mod+D}}, {{key:Mod+A}}, {{key:Mod+F}}, {{key:Mod+0}} für Seite einpassen und {{key:Mod+9}} für Breite einpassen. {{key:PageUp}} und {{key:PageDown}} wechseln das Blatt.

:::tip
Eine Taste, die zum eigenen Layout von MarkupCraft gehört, aber nicht zum gewählten Stil, tut nichts. Die Statusleiste sagt dann, wohin ihr Werkzeug gewandert ist („In PDF-Prüfung ist Hinweis Q“). {{key:Delete}}, {{key:Esc}}, {{key:Enter}}, {{key:Tab}}, {{key:Space}} und die Pfeile behalten immer ihre Bedeutung. Während Sie in einem Textfeld, einem Hinweis oder einer Notiz tippen, gehört jede Taste dem Text; Zahlen, die beim Zeichnen getippt werden, öffnen weiterhin das Längenfeld.
:::

## Eigene Einstellungen

1. Wählen Sie den Stil, der Ihren Wünschen am nächsten kommt, und klicken Sie auf {{ui:Anpassen…}}.
2. Suchen Sie unter {{ui:Tasten und Menüs}} ein Werkzeug (das Suchfeld hilft). Klicken Sie auf {{ui:Taste hinzufügen}} und drücken Sie die Taste oder zwei Tasten nacheinander für eine Zwei-Buchstaben-Taste. Klicken Sie auf eine Taste, um sie zu entfernen.
3. Bei der Menüleiste verschiebt {{ui:Wo er steht}} das Werkzeug in ein anderes Menü oder zu {{ui:Nur Tasten}}.
4. Stellen Sie unter {{ui:Maus}} das Rad und die Tasten ein, mit denen das Blatt verschoben wird.
5. Geben Sie dem Stil einen Namen und klicken Sie auf {{ui:Speichern}}.

Wenn Sie einen eingebauten Stil speichern, entsteht Ihre eigene Kopie („Meine PDF-Prüfung“); der eingebaute Stil ändert sich nie. Eine Taste, die zwei Werkzeugen zugewiesen ist, wird rot angezeigt und muss behoben werden, bevor Sie speichern können.

## Maus

- **Mausrad**: {{ui:Nach oben scrollen vergrößert}} (der Ausgangspunkt) oder {{ui:Nach oben scrollen verkleinert}}, und wie schnell. Eine Pinch-Geste auf dem Trackpad zoomt immer in die Richtung, in die sich Ihre Finger bewegen.
- **Blatt verschieben mit**: der mittleren Taste, der rechten Taste oder beiden. {{key:Space}} und Ziehen sowie das Werkzeug {{ui:Pan}} verschieben immer; die linke Taste zeichnet und wählt sonst, daher ändert das Ankreuzen hier nichts.
- MarkupCraft hat keine 3D-Ansicht, daher tun die 3D-Schaltflächen hier nichts.

## Mitnehmen

{{ui:Exportieren}} speichert den verwendeten Stil als kleine Datei `.ccinput.json`. {{ui:Importieren…}} fügt eine hinzu, von einem anderen Computer oder aus dem Team. Eine importierte Datei kann nur auf die eigenen Werkzeuge von MarkupCraft verweisen: Alles andere wird weggelassen und in der Statusleiste gezählt. {{ui:Diesen Stil löschen}} entfernt einen eigenen Stil.

:::note
Diese Einstellungen bleiben in diesem Browser. {{ui:Diesen Stil in jeder App verwenden}} unter den Stilkarten sorgt dafür, dass jede App im passenden Stil öffnet: {{ui:PDF-Prüfung}} gehört zu den Menüleisten-Stilen der anderen Apps, {{ui:Menüband}} zu deren Menübändern und die eigene Symbolleiste von MarkupCraft zu deren Symbolleisten. Eine App ohne passenden Stil behält ihren eigenen.
:::

:::tip
Die Oberflächenstile unter {{ui:Einstellungen}} › {{ui:Global}} › {{ui:Oberflächenstil}} ({{ui:Menüband und Projektbrowser}}, {{ui:Werkzeugpalette und Infofeld}}) bauen ihr Menüband aus den Registerkarten des Stils {{ui:Menüband}} und ihre Werkzeugpalette aus der Symbolleiste von MarkupCraft auf. So funktioniert jedes Werkzeug dort gleich.
:::

Siehe auch: [Tastatur und Maus](topic:keyboard) · [Einstellungen von MarkupCraft](topic:settings) · [Umstieg von anderer Markup-Software](topic:coming-from)
