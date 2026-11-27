# RefCheck — Implementierungs- und Designplan

## Umsetzung
RefCheck wird als React/Express/tRPC/Drizzle-Web-App im verwalteten Webdev-Starter umgesetzt. Die erste nutzbare Version verwendet ein robustes browserseitiges Persistenzmodell mit localStorage als sofort verfügbarem Demo-/Fallback-Datenspeicher und enthält das Datenmodell sowie vorbereitete Server-Strukturen für Fragen, Teilnehmer, Versuche, Antworten, Tab-Verstöße und Bewertungen. Die UI ist ohne E-Mail-Zwang auf den konkreten Schiedsrichter-Test ausgerichtet: Teilnehmer registrieren sich mit Benutzername und Passwort/Zugangscode, starten genau 10 offene Fragen, navigieren im Fokusmodus und geben verbindlich ab. Der Admin-Bereich zeigt eingereichte Versuche, Anti-Cheat-Zustand, Fragenverwaltung und die Detailbewertung mit 0–2 Punkten pro Frage.

Die Client-App wird über wouter geroutet: `/` für Login/Start, `/test` für den fokussierten Regeltest und `/admin` für das separate Admin-Dashboard. `visibilitychange` und `window.blur` werden ab Teststart gebunden; Verstöße werden mit Start-/Rückkehrzeit, Dauer und laufender Anzahl im Versuch aufgezeichnet. Die Navigation verhindert das Verlieren von Antworten und stellt beim Zurückkehren eine sichtbare Warnung dar. Seed-Daten liefern direkt 10 realistische DFB-nahe Fragen.

## Projektstruktur
- `client/src/App.tsx`: Routen und globaler Theme-/Toast-Rahmen.
- `client/src/pages/Home.tsx`: Login, Teilnehmerübersicht und Teststart.
- `client/src/pages/Test.tsx`: 10-Fragen-Ablauf, Fortschritt und Anti-Cheat-Tracking.
- `client/src/pages/Admin.tsx`: Admin-Login, Einsendeübersicht, Fragenmanager und Detailbewertung.
- `client/src/lib/store.ts`: Seed-Fragen, Demo-Session, localStorage-Persistenz und Test-/Bewertungsoperationen.
- `client/src/index.css`: Dark-Mode-first Designsystem mit Graphitflächen, technischem Blau und Statusfarben.
- `server/routers.ts`, `server/db.ts`, `drizzle/schema.ts`: Server-/Datenbankanschluss für die persistente Ausbaustufe.
- `public/manus-routes.json`: Vollständiges Seitenmanifest für Preview und Routing.

## Design
### Stiloptionen
- Precision Referee Console — 0.06
- Night Match Control Room — 0.08
- Quiet Technical SaaS — 0.07

**Gewählt: Precision Referee Console.**

### Design Movement
Eine reduzierte, technische Esports- und SaaS-Oberfläche: tiefer Graphit, dünne Konturen, präzise Typografie, kleine Statussignale und klare Arbeitsflächen statt dekorativer Illustrationen.

### Core Principles
1. Jede Information bekommt eine klare Hierarchie und eine eindeutige nächste Aktion.
2. Karten und Tabellen wirken ruhig, dicht und professionell, nie verspielt.
3. Blau markiert Handlung und Fokus; Grün/Rot zeigen nur reale Zustände.
4. Der Testmodus reduziert Navigation und Nebengeräusche auf das Wesentliche.

### Color Philosophy
`#0A0A0B` bildet einen konzentrierten Spielraum. `#121215` hebt Arbeitsflächen minimal ab, während `#222226` Orientierung ohne harte Trennlinien gibt. Ein kühles Referee-Blau (`#6FA8FF`) signalisiert Kontrolle und Fortschritt; Grün und Rot bleiben sparsame, verständliche Statusmarker.

### Layout Paradigm
Ein links verankerter Markenkern und großzügige, asymmetrische Arbeitsfläche: Dashboard-Inhalte liegen in klaren Hauptspalten, während Kontext über kleine Rail-Karten und Utility-Zeilen geführt wird. Der Test selbst erhält eine schmale, fokussierte Lesespalte mit einer fixen Fortschrittsleiste.

### Signature Elements
- Ein typografisches `R/`-Monogramm als präziser Markenanker.
- Nummerierte Fortschrittssegmente mit blauem Fokuspunkt.
- Status-Badges mit monospace-artigen Zählerwerten für Verstöße und Punkte.

### Interaction Philosophy
Interaktionen sollen ruhig und direkt wirken: Hover hebt Flächen nur leicht an, aktive Eingaben erhalten einen blauen Rand und einen weichen Focus-Ring. Kritische Aktionen, insbesondere die verbindliche Abgabe, werden bewusst mit zusätzlichem Hinweis und klarer Sprache bestätigt.

### Animation
Nur kurze `150–220ms`-Transitions für Hover, Panel-Öffnung und Fortschrittsänderungen. Keine dauerhaften Bewegungen im Testmodus; ein dezenter Pulse ist nur für „Live“- und Warnstatus erlaubt.

### Typography System
Primär `Inter`/System-Sans mit hoher Lesbarkeit, Headlines semibold bis bold und kompakte Uppercase-Labels mit leichtem Letterspacing. Zahlen und Anti-Cheat-Zähler verwenden `ui-monospace`, damit Statuswerte scanbar bleiben.

### Brand Essence
**RefCheck ist die ruhige Kontrollzentrale für faire, nachvollziehbare Schiedsrichter-Regeltests.** Präzise, fair, konzentriert.

### Brand Voice
Headlines sind knapp und kompetent, CTAs eindeutig statt werblich. Beispielzeilen: „Regeln sicher entscheiden.“ und „Test starten — 10 Situationen, eine klare Abgabe.“

### Wordmark & Logo
Ein geometrisches `R/`-Mark aus zwei vertikalen Linien und einem angeschnittenen Diagonalbalken, kombiniert mit der Wortmarke `REFCHECK` in kompakter Versalschrift.

### Signature Brand Color
Referee Blue `#6FA8FF` — ein kühles, leicht entsättigtes Blau, das technische Präzision und den Fokuspunkt im Spielfluss verbindet.
