---
title: Neuerungen in 0.9 (früher)
summary: Notizen und eine Ablagefläche, die nie gedruckt werden, verschlüsselte private Notizen und eine bereinigte Kopie für den Kunden, Stapel-Verknüpfungen für einen ganzen Plansatz, ein Bogenwerkzeug mit zehn Methoden, das Folgen eines anderen Prüfers in Live und eine Korrektur für gelöschte Markierungen, die in der gespeicherten PDF bleiben.
keywords: Neuerungen 0.9, frühere Version, Neuerungen, was ist neu, 0.9, Versionshinweise, Änderungsprotokoll, Notizen, Ablagefläche, private Notizen, Passphrase, verschlüsselt, Notizen ausblenden, Notizen einblenden, bereinigte Kopie, Momentaufnahme, Stapel-Verknüpfungen, Blattverweise, Blätter verknüpfen, Schriftfeld, Blattnummer, Nachtrag, neu nummerieren, PDF-Verknüpfung, Bogen, Bogenmethoden, Dreipunktbogen, Radius, folgen, mir folgen, Live, Klassenansicht, Teilnehmerliste, gelöschte Markierung, Tooltips, Registerkartentitel, Änderungen, 0.8, 0.8.1, Version, neue Funktionen, Aufgabe, Aufgaben, Zugewiesen an, Fälligkeitstag, überfällig, Jetzt prüfen, was sich geändert hat, Revisionen, Vergleichen, Sprachnotiz, Entscheidung, Redline, Antwortdatei, Zeichner, Assistent, MCP, Probleme, Sprachen, Eingabegeräte, Trackpad, Symbolleistenzeilen, Eigenschaftstabelle, Aktualisierung
from: 751d6655
---

Das hat sich in MarkupCraft 0.9 gegenüber 0.8.1 geändert. Die Hauptidee: Ihre Arbeitsnotizen bleiben von der Seite fern, die der Kunde erhält, und ein ganzer Plansatz kann in einem Durchgang verknüpft werden.

## Neu

### Notizen, Ablagefläche und private Notizen

- **Die Ablagefläche.** Der Bereich um jedes Blatt ist ein Schreibtisch: Alles, was neben dem Blatt gezeichnet, getippt oder eingefügt wird, ist eine Notiz und wird nie gedruckt. Wählen Sie {{ui:Ablagefläche anzeigen}}, um für Platz herauszuzoomen, oder {{ui:Momentaufnahme auf die Ablagefläche}}, ziehen Sie einen Rahmen und wählen Sie dann {{ui:Auf die Ablagefläche}}, um ein Bild eines Teils der Zeichnung neben das Blatt zu legen. Eine Momentaufnahme ist ein Bild und ändert sich nicht, wenn sich das Blatt ändert. Siehe [Notizen, Ablagefläche und private Notizen](topic:notes-and-pasteboard).
- **Notizen ein- und ausblenden.** Jede Markierung kann eine Notiz sein: Setzen Sie {{ui:Neue Markierungen sind}} im Reiter {{ui:Notizen}} oder {{ui:Diese Markierung ist}} in {{ui:Eigenschaften}}. {{key:Shift+H}} oder der Schalter {{ui:Notizen}} unter dem Blatt blendet alle Notizen auf einmal ein oder aus. Notizen werden beim Drucken, bei reduzierten Kopien, Listen und Exporten ausgelassen, und andere PDF-Leser zeigen sie nicht. Ihre gespeicherte PDF behält sie für das nächste Öffnen in MarkupCraft.
- **Private Notizen.** Wählen Sie {{ui:Passphrase festlegen}}, dann machen Sie eine Markierung zu {{ui:Eine private Notiz}}. Sie wird in der Datei mit einer Passphrase von mindestens 10 Zeichen verschlüsselt. Eine Wiederherstellung gibt es nicht: Niemand, auch wir nicht, kann sie ohne die Passphrase öffnen. {{ui:Sperren}} legt private Notizen weg. {{ui:Auf diesem Gerät entsperrt bleiben}} ist standardmäßig aus.
- **Eine bereinigte Kopie speichern.** {{ui:Bereinigte Kopie speichern}} entfernt jede Notiz, jede private Notiz und alles auf der Ablagefläche. Verwenden Sie es für die Datei, die an den Kunden geht.

### Einen ganzen Satz verknüpfen

- **Stapel-Verknüpfungen.** Wählen Sie {{ui:Seiten}} › {{ui:Stapelverknüpfungen…}} oder {{ui:Blattverweise verknüpfen…}} unter {{ui:Text suchen}} im Panel {{ui:Blätter}}. Schritt 1 listet die Nummer und den Namen jedes Blatts, wie sie aus seinem Schriftfeld gelesen wurden; korrigieren Sie falsche. Schritt 2 listet die gefundenen Verweise auf, etwa `3/A-501` oder `DETAIL 2 ON A-501`. {{ui:Wird verknüpft}} zeigt Blatt und Ansicht für jeden, {{ui:Nicht verknüpft}} zeigt Nummern, zu denen kein offenes Blatt existiert, und {{ui:Verknüpfungen erstellen}} macht alle in einem Rückgängig-Schritt. Führen Sie es nach einem Nachtrag oder einer Neunummerierung erneut aus; Verknüpfungen, die Sie von Hand gemacht haben, werden nie verändert. Eine Verknüpfung mit einer Ansicht wird als PDF-Verknüpfung gespeichert, damit andere Leser auch das Detail öffnen. Siehe [Blattverknüpfungen](topic:sheet-links).

### Zeichnen

- **Bogen, zehn Methoden.** Das Werkzeug {{ui:Bogen}} ({{key:O}}) hat jetzt ein Feld {{ui:Bogenmethode}} über dem Blatt mit zehn Arten, einen Bogen zu zeichnen. Winkel, Länge, Radius und Richtung können angeklickt oder eingegeben werden. Siehe [Einen Bogen auf zehn Arten zeichnen](topic:draw-an-arc).

### Gemeinsam arbeiten

- **Einem Prüfer folgen.** Wählen Sie in einer Live-Sitzung {{ui:Folgen}} neben dem Namen einer Person. Dann bewegt sich Ihre Ansicht mit ihrer; wenn Sie selbst verschieben oder zoomen, hört es auf. Der Host kann {{ui:Alle bitten, mir zu folgen}} wählen. Die Teilnehmerliste zeigt die Farbe und den Namen jeder Person, das Blatt, auf dem sie ist, und wann ihre letzte Änderung war. Siehe [Einem anderen Prüfer in einer Live-Sitzung folgen](topic:follow-in-live).

## In jeder App

- Tooltips sind Bootstrap-Tooltips, der Starthinweis lässt sich schließen, Registerkartenleisten scrollen, wenn sie überlaufen, und Browser-Registerkartentitel lauten `<Dokument> — MarkupCraft | CadCraft`.
- Ein Panel mit mehreren Abschnitten öffnet einen und schließt die anderen. Ein Schloss neben dem Pfeil hält einen offen. Ein Schalter in den Einstellungen schaltet das aus.
- Jede App startet mit einer Standardsammlung von Bibliotheksobjekten.
- Gewichts- und Temperatureinheiten sind in den Einheiten-Einstellungen verfügbar.

## Behoben

- **Gelöschte Markierungen bleiben in der gespeicherten PDF nicht mehr lesbar.** Beim Speichern wurde eine gelöschte oder umgeschriebene Anmerkung von ihrer Seite genommen, das Objekt mit seinem Text blieb jedoch in der Datei. Jetzt löscht das Speichern diese Objekte. Dateien, die frühere Builds gespeichert haben, enthalten sie noch, bis Sie sie erneut speichern.

## Ehrliche Grenzen

- Stapel-Verknüpfungen wurden an unseren eigenen Testsätzen erprobt. Echte Sätze zeichnen Blasen auf viele Arten, daher können auf einem Kundensatz einige Ansichten übersehen werden. Gescannte Blätter brauchen zuerst {{ui:Text lesen (OCR)…}}.
- Notizen, private Notizen und die Ablagefläche wurden in einem Headless-Browser und an unseren eigenen Dateien getestet, nicht mit einem großen echten Vektorsatz und nicht in einer echten Live-Sitzung zu zweit. Eine Passphrase zu ändern ist nicht umgesetzt. Builds älter als 0.9 zeigen keine Notizen.
- Die Klassenansicht ist die Teilnehmerliste. Sie wurde nicht mit einer echten Lehrkraft und echten Schülerinnen und Schülern erprobt.
- Andere Sprachen als Englisch sind maschinelle Entwürfe, bis sie eine Person mit dieser Muttersprache geprüft hat.
- Windows-Installer sind nicht code-signiert (Weitere Informationen, dann Trotzdem ausführen). Das macOS-Disk-Image ist nicht notarisiert (rechte Taste, dann Öffnen).

## Früher: 0.8 und 0.8.1

Das hat sich in MarkupCraft 0.8 und 0.8.1 gegenüber 0.7 geändert. Das große Neue ist, dass eine Markierung eine Aufgabe sein kann, die jemand oder Ihr eigener Assistent erledigt, und die sich selbst schließt, wenn sich die Zeichnung wirklich ändert.

### Neu

**Markierungen, die handeln**

- **Eine Markierung zur Aufgabe machen.** Wählen Sie eine oder mehrere Markierungen, öffnen Sie den Reiter {{ui:Aufgaben}} und wählen Sie {{ui:Auswahl zur Aufgabe machen}}. Eine Aufgabe hat einen Titel, eine Person oder Ihren verbundenen Assistenten, der sie erledigt, einen optionalen Fälligkeitstag und einen Status. Sie behält ihren Platz auf dem Blatt und ihren Verlauf. Siehe [Eine Markierung zur Aufgabe machen](topic:markups-that-act).
- **Aufgaben, die sich selbst schließen.** Eine Aufgabe kann den Zeichnungsbereich innerhalb ihrer Markierung beobachten. Öffnen Sie eine neuere Revision des Blatts und wählen Sie {{ui:Jetzt prüfen}}. Haben sich die Linien in diesem Bereich um mehr als eine Haaresbreite geändert, wird die Aufgabe als erledigt markiert, ihre Markierung wird abgeschlossen, und eine Notiz im Verlauf sagt, was sich geändert hat. Ein neuer Datumsstempel oder Linien, die sich um weniger als 1.5 Punkte verschoben haben, zählen nicht. Eine Aufgabe kann stattdessen ein Modellelement beobachten: Ihr Assistent meldet das Element mit `tasks_check`, und eine spätere Meldung, die abweicht, oder ein gelöschtes Element schließt die Aufgabe. Ein Rückgängig-Schritt öffnet sie wieder.
- **Die Arbeit finden.** Filtern Sie die Liste {{ui:Aufgaben}} nach Status und danach, für wen sie ist, einschließlich {{ui:Überfällig}}. Wählen Sie {{ui:Zugewiesen an}}, dann {{ui:Assistent}}, um zu sehen, was auf Ihren Assistenten wartet. Eine Aufgabe nach ihrem Fälligkeitstag wird als Warnung im Panel {{ui:Probleme}} angezeigt. {{ui:CSV}} exportiert die Liste. Aufgaben werden mit der Markierung in der PDF gespeichert und reisen über Live wie andere Markierungseigenschaften.

**Was sich geändert hat, als einfache Liste**

- **Änderungen auflisten.** Öffnen Sie den Reiter {{ui:Vergleichen}}, dann {{ui:Ganzen Satz vergleichen}}, wählen Sie die frühere und die spätere Datei und wählen Sie {{ui:Änderungen auflisten}}. Die Liste beginnt mit einer Anzahl und behandelt dann jedes geänderte Blatt, die größte Änderung zuerst: wo auf dem Blatt, wie groß (in echten Einheiten sowie in Papierzoll auf einem kalibrierten Blatt), ob Linien hinzugefügt oder entfernt wurden, wie viele Markierungen dort liegen und welche Wörter erschienen oder verschwanden. {{ui:Liste kopieren}} legt sie in die Zwischenablage, und {{ui:CSV}} schreibt eine Zeile je Änderung. Siehe [Auflisten, was sich zwischen Revisionen geändert hat](topic:what-changed-in-words).

**Sprachnotizen und Entscheidungen**

- **Sprachnotizen.** Wählen Sie im Reiter {{ui:Notizen}} {{ui:Sprachnotiz aufnehmen}}, dann {{ui:Aufnahme beenden}}. Aufnahmen enden nach zwei Minuten von selbst. Die Notiz wird in der Mitte des Blatts angeheftet. Sie ziehen sie an den richtigen Ort und tippen eine Beschriftung in {{ui:Eigenschaften}}, und {{ui:Abspielen}} in der Liste spielt sie ab. Die Aufnahme wird in der PDF gespeichert.
- **Entscheidungen.** {{ui:Entscheidung anheften}} schreibt einen oder zwei Sätze auf das Blatt. Ersetzt sie eine frühere Entscheidung, wählen Sie diese bei {{ui:Sie ersetzt}}: Die alte bleibt, als Ersetzt markiert, und verweist auf die neue. Ein Rückgängig-Schritt nimmt sie zurück. Siehe [Sprachnotizen und Entscheidungen auf einem Blatt anheften](topic:voice-notes-and-decisions).

**Redline zur Revision**

- **Senden und beantworten.** Öffnen Sie im Reiter {{ui:Aufgaben}} {{ui:Redline zur Revision}}, geben Sie die Revision ein, gegen die die Markierungen sind, und wählen Sie {{ui:Redline-Datei exportieren}}. Sie erhalten eine Datei `.redline.json` mit einem Eintrag pro offener Markierung: Blatt, Position (als Bruchteile des Blatts, damit eine Neuplotierung in anderer Größe weiterhin passt), Wörter, Autor, Verlauf und ihre Aufgabe. Wer die Änderungen zeichnet, antwortet mit Akzeptiert, Abgelehnt oder Erledigt in einer Datei `.redline-answers.json`. {{ui:Antwortdatei laden…}} gibt jeder Markierung diesen Status und die Notiz des Zeichners, als ein Rückgängig-Schritt. Siehe [Markierungen als Redline an den Zeichner senden](topic:redline-to-revision).

**KI-Assistenten**

- **Mehr Werkzeuge.** Ein Assistent, den Sie über CadCraft Studio verbunden haben, kann Aufgaben auflisten (`tasks_list`), eine erstellen oder ändern (`task_set`), die Aufgabe entfernen (`task_clear`), eine gegen eine neuere Revision oder ein Element prüfen (`tasks_check`) und die einfache Liste der Änderungen zwischen zwei offenen Planständen lesen (`revisions_changes`). Er bekommt nur die Werkzeuge, die Sie unter dem Schalter Assistenten angehakt haben, und jede Änderung ist ein Rückgängig-Schritt. Siehe [MarkupCraft mit einem KI-Assistenten verwenden](topic:use-with-ai-assistants).

### In jeder App

- **Sprachen.** CadCraft Studio hat jetzt 54 Sprachen. Zehn sind neu: Litauisch, Lettisch, Bosnisch, Marathi, Telugu, Albanisch, Afrikaans, Filipino, Swahili und Usbekisch. Alle nicht-englischen sind maschinelle Entwürfe, bis eine Person mit dieser Muttersprache sie liest.
- **Eingabegeräte.** {{ui:Einstellungen}} › {{ui:Global}} › {{ui:Eingabegeräte}} legt fest, was ein Trackpad, die Seitentasten Ihrer Maus, ein Stift, Fingertipps, eine 3D-Maus, ein Game-Controller oder ein MIDI-Controller tut, für jede App oder nur für diese. Solange Sie nichts ändern, funktioniert jedes Gerät wie zuvor. Siehe [Trackpad, 3D-Maus oder Controller verwenden](common:input-devices).
- **Symbolleistenzeilen.** {{ui:Einstellungen}} › {{ui:Allgemein}} › {{ui:Symbolleistenzeilen}} hat {{ui:Umbrechen}} (Standard), {{ui:2 Zeilen}} und {{ui:1 Zeile}}, damit die Zeichnung mehr Platz bekommt. Siehe [Panels anordnen](common:arrange-panels).
- **Eigenschaftstabelle.** Die Stilfelder einer Markierung verwenden das gemeinsame Raster mit einklappbaren Kategorien und Spalten für Bezeichnung und Wert.
- **Panel Probleme.** Warnungen der App, etwa eine überfällige Aufgabe, sammeln sich in einem Panel {{ui:Probleme}}.
- **Live und Add-ons.** Live-Sitzungen werden unter [Gemeinsam live arbeiten](common:work-together-live) beschrieben. Die Add-on-Liste, die Ihrem Konto folgt, steht unter [Add-ons und Ihre Kontoliste](common:addons-basics).
- **Ihre KI verbinden.** CadCraft Studio ist die Zentrale für Ihren eigenen Assistenten: einmal verbinden für alle acht Apps. Die Apps enthalten keine eigene KI.

### In 0.8.1 behoben

- **Studio kann die Sprache während des Betriebs wechseln.** Zuvor blieben die Desktop-App und die gepackten Ausgaben auf Englisch. Dies ist noch nicht auf jeder Plattform getestet. Sagen Sie uns Bescheid, wenn die Sprache nicht wechselt.
- Studio-0.8-Installationen werden 0.8.1 über {{ui:Einstellungen}} › {{ui:Updates}} angeboten.

### Noch nicht in dieser Version

- **Nicht code-signiert.** Die Windows-Installer und das macOS-.dmg haben noch keine Signatur. Unter Windows wählen Sie, wenn SmartScreen den Installer anhält, {{ui:Weitere Informationen}} und dann {{ui:Trotzdem ausführen}}. Auf einem Mac klicken Sie mit der rechten Taste auf CadCraft Studio und wählen {{ui:Öffnen}}. Store-Builds sind zurückgestellt.
- **Die Verbindung zu Ihrer KI ist an manchen Stellen unfertig.** Ein-Klick-Verbindung in Studio, der gehostete Connector für Browser-Assistenten und Ihr eigener API-Schlüssel in Studio sind für dieses Release nicht zugesagt. Die Aufgabenschleife wurde getestet, aber noch nicht mit einem echten Assistenten.
- **Aufgabenprüfungen brauchen dieselbe Seitengröße.** Ein Blatt, das in anderer Größe neu geplottet wird, passt nicht, daher schließen sich seine Aufgaben nicht. Blätter werden nach Blattnummer gepaart, sonst nach Seitenposition.
- **Sprachnotizen sind nur Aufnahmen.** Es gibt kein Transkript. Ein Assistent sieht Länge, Autor und Beschriftung einer Notiz, nicht den Ton. Die Aufnahme wurde mit einem simulierten Mikrofon in einem Headless-Browser geprüft. Ein echtes Mikrofon auf Telefon, Tablet oder Laptop steht noch aus.
- **Berechnungsblätter und Gründe in einer PDF** werden in einem privaten Eintrag der Datei gehalten. Ein älteres MarkupCraft ignoriert diesen Eintrag und verwirft ihn beim nächsten Speichern der Datei. Öffnen und speichern Sie solche Dateien daher mit 0.8 oder neuer.
- **Die Seite des Zeichners bei Redlines.** Dass CadCraft die Redline-Datei liest und beantwortet, ist noch nicht umgesetzt.
- **Andere Sprachen.** Die App-Leiste auf Tamil läuft um 528 px über.

Alles Übrige steht unter [Was noch nicht umgesetzt ist](topic:not-built-yet). Zum Release davor siehe [Neuerungen in 0.7](topic:whats-new-0-7).
