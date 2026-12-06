---
title: Neuerungen in 0.7 (früher)
summary: RFIs, Einreichungen und Bautagebücher in einem neuen Reiter Baustelle, mit Fälligkeitsdaten, überfällig in Rot, CSV und BCF, Offline-Arbeit und Zusammenführen; Assistenten, die Status setzen, antworten und die Liste exportieren; Einheitenlisten, die den Einstellungen folgen; Panels, die sich einklappen lassen, und Dialoge, die sich verschieben lassen.
keywords: Neuerungen 0.7, frühere Version, Versionshinweise, Änderungsprotokoll, Änderungen, 0.7, Version, neue Funktionen, Baustelle, Baustellendatensätze, RFI, Anfrage, Einreichung, Bautagebuch, Tagesbericht, überfällig, Fälligkeitsdatum, Mir zugewiesen, Pin, zusammenführen, offline, Tablet, BCF, CSV, Assistent, MCP, Markierungsstatus, antworten, exportieren, Einheiten, Einheitenlisten, Stern, kalibrieren, kompakt, Panels, Dialoge, Portugiesisch
from: 2f4ed81b
---

Das hat sich in MarkupCraft 0.7 gegenüber 0.6 geändert. Das große Neue sind Baustellendatensätze: RFIs, Einreichungen und Bautagebücher, die neben Ihren Markierungen in der PDF gespeichert werden.

## Neu

### RFIs, Einreichungen und Bautagebücher

- **Der Reiter Baustelle.** Öffnen Sie den Reiter {{ui:Baustelle}} und wählen Sie {{ui:RFI}}, {{ui:Einreichung}} oder {{ui:Bautagebuch}}. Tippen oder klicken Sie auf das Blatt, wo eine RFI oder Einreichung hingehört, und ein Pin markiert die Stelle. Ein Bautagebuch kommt ohne Pin auf das geöffnete Blatt ({{ui:Pin platzieren}} fügt später einen hinzu, {{ui:Pin verschieben}} verschiebt jeden Pin). Jeder Datensatz hat eine eigene Nummer (RFI-0001, SUB-0001, LOG-0001), einen Titel, Text, einen Status, einen Verantwortlichen, ein Fälligkeitsdatum, einen Verlauf von Antworten und eine Liste von Anlagennamen. Siehe [Baustellendatensätze verfolgen](topic:field-records).
- **Sehen, was spät ist.** Filtern Sie die Liste nach Art, Status, Fälligkeitsdatum (überfällig, fällig in 7 Tagen, mit oder ohne Fälligkeitsdatum), diesem Blatt oder allen Blättern, einer Textsuche oder {{ui:Mir zugewiesen}}. Ein Datensatz, dessen Fälligkeitsdatum überschritten ist und der noch wartet, wird **Überfällig** markiert, in Rot, in der Liste und an seinem Pin. Siehe [Finden, was wichtig ist](topic:field-records#find-what-matters).
- **CSV und BCF.** {{ui:CSV}} schreibt die aufgelisteten Datensätze als Tabelle. {{ui:BCF}} schreibt sie als BCF-Themen, jeweils mit einem Schnappschuss ihrer Stelle auf dem Blatt. Beides folgt den Filtern. Siehe [Exportieren](topic:field-records#export).
- **Offline, und zwei Kopien werden eine.** Datensätze werden in der PDF gespeichert und brauchen kein Netzwerk. So kann ein Tablet auf der Baustelle sie hinzufügen, beantworten und speichern. Zurück im Büro verbindet {{ui:Zusammenführen}} die Datensätze einer anderen Kopie derselben PDF anhand ihrer IDs, als ein Rückgängig-Schritt. Siehe [Speichern, Offline-Arbeit und Zusammenführen von Kopien](topic:field-records#save-offline-and-merging-copies).

### KI-Assistenten

- **Mehr, was ein Assistent tun kann.** Ihr eigener Assistent, über CadCraft Studio verbunden, kann jetzt den Status einer Markierung setzen (`markup_status`, im Verlauf protokolliert), in einer Unterhaltung antworten (`markup_reply`) und die Liste {{ui:Markierungen}} als CSV oder BCF exportieren (`markups_export`, was die Liste mit ihren Filtern zeigt). Jede Änderung ist ein Rückgängig-Schritt, signiert mit dem Namen des Assistenten. Siehe [Was ein Assistent anfragen kann](topic:use-with-ai-assistants#what-an-assistant-can-ask-for).

## In jeder App

- **Einheiten.** {{ui:Einstellungen}} › {{ui:Allgemein}} › {{ui:Einheiten}} hat je eine Liste für Länge, Fläche, Volumen, Winkel und Neigung, mit den genauen Größen aus den Definitionen der Einheiten (der US-Survey-Fuß ist eine eigene Einheit). Schalten Sie die Einheiten aus, die Sie nie verwenden, und sie verschwinden aus den Listen. Markieren Sie eine mit einem Stern, und neue Arbeit beginnt darin. Eine Datei behält immer ihre eigene Einheit. In MarkupCraft folgen die Mess- und Positionseinheiten unter {{ui:Einstellungen}} › {{ui:MarkupCraft}} und die Einheit im Kalibrierdialog den Schaltern. Der Stern legt die Messeinheit fest, bis Sie die eigenen Einstellungen von MarkupCraft speichern. Der tatsächliche Abstand, den Sie beim Kalibrieren eingeben, kann die Kennzeichnung einer beliebigen Einheit tragen, etwa `3 yd` oder `1.5 km`. Siehe [Einheiten, eingegebene Werte und die Einheitenlisten](common:unit-lists).
- **Dichteres Layout und Panels, die sich einklappen.** {{ui:Einstellungen}} › {{ui:Allgemein}} › {{ui:Layoutdichte}} › {{ui:Kompakt}} passt mehr auf den Bildschirm. Touchscreens und Telefone behalten ihre großen Schaltflächen. Jedes seitliche Panel hat eine schmale Titelleiste: Ziehen Sie sie, um das Panel anzudocken oder zu lösen. Legen Sie es auf die Leiste eines anderen Panels, um einen Rahmen als Registerkarten zu teilen. Heften Sie es an, damit es zum Rand gleitet, oder blenden Sie es aus und holen Sie es vom Rand zurück. Siehe [Panels anordnen](common:arrange-panels#make-the-layout-denser).
- **Dialoge verschieben sich.** Ziehen Sie einen Dialog an seiner Titelleiste aus dem Weg der Zeichnung; er kommt dorthin zurück, wo Sie ihn verlassen haben. Doppelklicken Sie auf die Titelleiste, um ihn wieder zu zentrieren. Siehe [Einen Dialog verschieben](common:arrange-panels#move-a-dialog).
- **Rezepte für KI-Assistenten.** Zehn ausgearbeitete Anfragen an Ihren eigenen Assistenten (eine Zeichnung aufräumen, einen Satz plotten, Zeichnungen prüfen, einem Modell Fragen stellen, eine Mengenermittlung summieren, eine Bauteilvariante testen …). Jede nennt die Werkzeuge, die sie aufruft, und die nötigen Berechtigungen, und jede wird durch unsere Tests wiederholt. Die Apps enthalten keine KI. Siehe [Rezepte für KI-Assistenten](common:assistants-recipes).
- **Sprachen.** **Português (Portugal)** ist neu unter {{ui:Einstellungen}} › {{ui:Allgemein}} › {{ui:Sprache}}. Diese sowie **Português (Brasil)**, **Español (México)** und **Bahasa Indonesia** haben jetzt jedes Wort der Apps. Sie sind als Entwürfe gekennzeichnet, die noch nicht von einer Person mit dieser Muttersprache geprüft wurden. Hilfethemen sind auf Englisch.
- **CadCraft Studio** sagt, warum eine Updateprüfung fehlschlug (noch keine Datei für Ihr System, kein Netzwerk, eine ungültige Signatur), statt nur „Fertig“ zu melden. Eine geschlossene Karte „Neuerungen“ kommt außerdem nicht zurück, bis es ein neueres Release gibt.

## Noch nicht in dieser Version

- **0.7 ist nicht code-signiert.** Signierung und das Microsoft-Store-Paket wurden auf 0.8 verschoben, weil die Zertifikatsprüfung noch nicht durch ist. Prüfen Sie die SHA-256-Prüfsumme neben jeder Datei auf getcadcraft.com/download. Unter Windows wählen Sie, wenn SmartScreen den Installer anhält, {{ui:Weitere Informationen}} und dann {{ui:Trotzdem ausführen}}. Auf einem Mac klicken Sie beim ersten Mal mit der rechten Taste auf CadCraft Studio und wählen {{ui:Öffnen}}. CadCraft Studio ist noch nicht in einem App-Store, und es gibt noch keinen iPad- oder iPhone-Build.
- Die Winkel- und Neigungslisten unter {{ui:Einheiten}} werden gespeichert, aber noch liest sie kein Feld aus.
- Baustellendatensätze werden in einer Live-Sitzung von CadCraft Studio nicht geteilt (Live-Sitzungen übertragen nur Markierungen). Bringen Sie Kopien mit {{ui:Zusammenführen}} zusammen.
- Zusammenführen übernimmt einen Datensatz als Ganzes aus der zuletzt geänderten Kopie. Haben zwei Personen verschiedene Felder desselben Datensatzes geändert, gewinnen die Felder der späteren Kopie. Verläufe und Anlagennamen werden verbunden.
- Anlagen sind nur Namen; die Dateien bleiben, wo sie sind. Es gibt keine Teams, Benachrichtigungen oder Cloud-Projekte für Datensätze, und Assistenten haben noch keine Werkzeuge für Datensätze.
- Baustellendatensätze wurden in einem Browser in Telefon- und Tablet-Größen getestet, mit abgeschaltetem Netzwerk, aber noch nicht von Hand auf einem echten Tablet.
- Noch aus 0.6: Seitenobjekte in beliebige Winkel drehen, neue Formen direkt in die Seite zeichnen, Schriftart oder -größe einer Linie ändern und Text, der über mehrere Zeilen fließt. Eine gespeicherte Kopie mit Seitenänderungen wurde noch nicht in Acrobat geöffnet.
- Noch aus 0.5: Rückgängig einer Seitenänderung (etwa das Hinzufügen einer leeren Seite), Text aus gescannten Blättern lesen und Live-Sitzungen über Ihr eigenes Netz hinaus.

Alles Übrige steht unter [Was noch nicht umgesetzt ist](topic:not-built-yet).
