# TODO — RefCheck

## Teilnehmerzugang und Startübersicht
- [x] Teilnehmer melden sich mit Name, Passwort und einem vom Admin vergebenen Zugangscode an; es wird keine E-Mail abgefragt und keine Verifizierung benötigt.
- [x] Der Admin kann einen neuen, schwer erratbaren Teilnehmer-Zugangscode erzeugen und speichern.
- [ ] Nach dem Login sieht der Teilnehmer eine Übersicht mit Testumfang, Dauerhinweis, Anti-Cheat-Hinweis und der Aktion zum Start des Regeltests.

## Regeltest und Abgabe
- [ ] Der Test besteht aus genau 10 offenen realistischen Fußball-Regelfragen.
- [ ] Jede Frage besitzt ein großzügiges Freitextfeld für Antwort und Begründung.
- [ ] Der Test bietet einen Fortschrittsbalken für Frage 1 bis 10 sowie Zurück- und Weiter-Navigation.
- [ ] Am Ende kann der Teilnehmer den vollständigen Versuch verbindlich abgeben.
- [ ] Antworten und Abgabezustand bleiben beim Navigieren und beim erneuten Laden persistent erhalten.

## Anti-Cheat-Tracking
- [x] Vor Testbeginn informiert eine Warnung über Zeitmessung und Tabwechsel.
- [x] Ab Bestätigung überwacht die App `visibilitychange`, `window.onblur`, `window.focus` und `pagehide`.
- [x] Ein Verstoß wird sofort beim Verlassen gespeichert und beim Zurückkehren um Rückkehrzeitpunkt und Dauer ergänzt.
- [x] Beim Zurückkehren erscheint eine deutliche Warnmeldung.
- [x] Jede Frage speichert ihre eigene Nutzungszeit; diese Zeit wird in Test und Admin-Auswertung angezeigt.
- [x] Jeder Verstoß speichert Startzeitpunkt, Rückkehrzeitpunkt, Dauer und laufende Anzahl am Testversuch.
- [ ] Teilnehmer und Admin sehen den Anti-Cheat-Zustand mit sauberem Badge oder Warn-Badge und exakten Zeitstempeln.

## Admin-Dashboard
- [ ] `/admin` bietet einen separaten geschützten Admin-Login.
- [ ] Die Auswertungsübersicht zeigt Teilnehmername, Abgabezeitpunkt, Anti-Cheat-Status und Bewertungsstatus.
- [ ] Der Fragen-Manager kann die 10 Fragen bearbeiten und speichern.
- [ ] Die Detailauswertung zeigt alle 10 Fragen, Teilnehmerantworten, 0–2-Punktefelder und optionale Admin-Kommentare.
- [ ] Das Gesamtergebnis wird gespeichert und als bewertet angezeigt.

## Persistenz und Startdaten
- [ ] Fragen, Benutzer, Antworten, Versuche, Verstöße und Bewertungen werden persistent gespeichert; der Client nutzt für die sofort testbare Oberfläche localStorage und die Server-/Drizzle-Struktur ist vorbereitet.
- [ ] Beim ersten Start werden 10 realistische Beispiel-Regelfragen aus dem Fußball-Schiedsrichterbereich angelegt.
- [x] Der Admin kann festlegen, von wann bis wann der Test geöffnet ist; außerhalb dieses Fensters wird der Teststart blockiert.
- [x] Impressum und Datenschutz sind über eigene Routen und Footer-Links erreichbar.
- [x] Der Admin legt einen gemeinsamen Termin fest, ab dem Teilnehmer:innen ihre Ergebnisse sehen.
- [x] Fragezeit und Gesamtzeit werden auch nach einem Tabwechsel anhand realer Zeitstempel weitergeführt.
- [x] Der Admin kann pro Frage und zusätzlich als Gesamtkommentar Rückmeldungen speichern.
- [x] Die Teilnehmerverwaltung kann Personen samt zugehörigen Versuchen aus der Gruppe entfernen.
- [x] Zusätzliche Werkzeuge: Bestehensgrenze, Ergebnisstatus, Gesamtzeit, Ergebnis-Prozent/Score, CSV-Export, „nur offen“-Filter, Zugangscode kopieren, Zugangscode neu erzeugen und sichtbarer Verfügbarkeitsstatus.
- [x] Testergebnisse lassen sich im Adminbereich als druckfertiger PDF-Bericht exportieren.
