# Spielergebnis-Ansicht 2.0 – Spezifikation (Entwurf)

Status: **[planned]**, alle Fragen entschieden (siehe Abschnitt 10). Nichts davon ist implementiert. Ergänzt den Abschnitt "Game result and history view" in `docs/game-spec.md`; sobald Regeln feststehen oder umgesetzt sind, wird dort der Status nachgezogen.

Ziel: Die Ergebnisansicht wird zu einem "Match-Replay" wie in League of Legends: Man spult durch das Spiel und sieht nicht nur Spieler und Spuren, sondern auch **Joker, Fallen, Reveals, Zonenalarme und Fänge** genau dann auf der Karte, wenn sie im Spiel passiert sind, jeweils mit ihrem Lebenszyklus. Filter halten die Karte übersichtlich. Danach folgen ein Statistik-Scoreboard und Komfortfunktionen (Ereignis-Sprünge, Spieler folgen, Team-Sicht).

## 1. Ausgangslage (heute implementiert)

- `GET /api/games/{sessionId}/result` liefert Zeiten, Spielfeld, Route, Spieler mit Ausgang und `track` (5-s-ausgedünnt) sowie `events` (koordinatenfreie Timeline: Start, Joker-Nutzungen mit Art/Nutzer/Zeit, Falle ausgelöst, Zonenalarm, Fang, Ziel, Ende).
- Die Ergebnisansicht zeigt eine Replay-Karte (Punkte mit Initial, 30-min-Schweif, Team-Farben), Legende, Zeit-Slider, Play/Pause, Geschwindigkeit 10×/60×/300×, Vollbild sowie eine Timeline-Karte als Liste.
- **Nicht** im Ergebnis: Joker-Ergebnisse (Punkte, Zellen, Peilungen, Snapshots, Fallen-Auslösung), Reveals, Skizzen, Zellen der Zonenalarme, Fang-/Zielmarker.
- Gespeichert ist bereits fast alles, was gebraucht wird:
  - `jokers`: Art, Team/Nutzer, `UsedAt`, Zelle (queryZone), Punkt (fakePosition, trap, Kompass-Ursprung), `Found`, `Bearings`, `TriggeredAt`, Snapshot-Positionen (`joker_positions`).
  - `reveals`: jeder Reveal pro Läufer mit Zeitpunkt und gezeigter Position. (Hinweis: `game-spec.md` beschreibt Reveals noch als "nicht gespeichert, abgeleitet" – das ist veraltet und wird beim ersten Schritt korrigiert.)
  - `zone_alerts`: Läufer, Jäger, Zelle, Zeit.
- **Skizzen gehören nicht zum Spielergebnis** (Entscheidung Q3): Sie bleiben ein reines In-Game-Werkzeug und werden weder ausgeliefert noch im Replay gezeigt; ihre Speicherung bleibt unverändert.

## 2. Grundsätze

- **Zugriff wie bisher:** alles nur nach Spielende, nur mit der vollständigen Spiel-ID, ohne Anmeldung. Während des Spiels ändert sich an der Sichtbarkeit nichts.
- **Nach Spielende ist alles offen** (Entscheidung Q1): Die Ergebnisansicht zeigt auch, was im Spiel geheim war: echte Position hinter einer Fake-Position, welcher Läufer eine Falle ausgelöst hat, wem welche Kompass-Peilung galt, wer in einem Snapshot zu sehen war. Ausnahme: Skizzen (siehe oben).
- **Eine Wahrheit:** Die Ergebnis-Daten kommen aus denselben gespeicherten Joker-/Reveal-/Alarm-Daten wie das Spiel, keine zweite Ereignistabelle.
- **Serverzeiten:** Alle Lebenszyklus-Zeitpunkte sind Serverzeiten; die App rechnet nur "Millisekunden seit Start" um.
- **Native UI:** Bedienelemente mit `@expo/ui` (SwiftUI auf iOS, Jetpack Compose auf Android), wie in den bestehenden Komponenten (`segmented.tsx`, `slider.tsx`, `jokers-sheet.tsx`, `map-controls.tsx`). Kartenobjekte bleiben `react-native-maps` (Marker, Circle, Polygon, Polyline).
- **Kleine Schritte:** Umsetzung in der Reihenfolge aus Abschnitt 9, je Schritt Review.

## 3. Karten-Ebenen und Lebenszyklen

Zeit `t` = Replay-Zeit. "Sichtbar ab/bis" bezieht sich auf `t`. Farben: Läufer blau, Jäger-Team-Farben wie heute (`palette.json`), Route cyan. Ein Objekt eines Jäger-Teams trägt dessen Farbe; Läufer-Joker blau.

Damit die Karte bei langem Spiel nicht vollläuft, gibt es zwei Darstellungen:
- **aktiv** (volle Deckkraft) während des Lebenszyklus; Ergebnisse, die einen Moment zeigen (Läufer/Jäger zeigen, Zone abfragen, Kompass, Fallen-Auslösung, Reveal-Wirkung), sind **5 min Spielzeit** aktiv,
- **Nachleuchten**: nach Ende des Lebenszyklus noch eine Weile abgeschwächt sichtbar, dann ausgeblendet. Nachleuchtdauer (Entscheidung Q2): **10 min Spielzeit** für Joker und Reveals, **2 min** für Zonenalarme (Option "Vergangene Ereignisse dauerhaft zeigen" im Filter, siehe 4).

| Objekt | Erscheint | Zustände / Lebenszyklus | Verschwindet | Darstellung |
|---|---|---|---|---|
| **Falle** (trap) | `usedAt` | wartend (grau) bis `activeAt` = +20 min → scharf (orange) → ausgelöst bei `triggeredAt` (rot, 5 min aktiv) | Spielende (ausgelöst: nach Nachleuchten) | 100-m-Kreis in Status-Farbe wie im Spiel; Punkt mit "!" in Team-Farbe in der Mitte; bei Auslösung gestrichelte Linie zum auslösenden Läufer **[implementiert]** |
| **Läufer zeigen** (showRunners) | `usedAt` | Snapshot der Läuferpositionen | nach Nachleuchten | Augen-Pins in Team-Farbe, Titel = Läufername **[implementiert]** |
| **Jäger zeigen** (showHunters) | `usedAt` | Snapshot aller Jäger | nach Nachleuchten | Augen-Pins blau, Titel = Jägername **[implementiert]** |
| **Zone abfragen** (queryZone) | `usedAt` | Ergebnis ja/nein | nach Nachleuchten | Zelle grün/rot wie im Spiel, Pin ✓/✗ in Team-Farbe **[implementiert]** |
| **Kompass** | `usedAt` | Ursprung + Pfeile | nach Nachleuchten | Pfeile in Team-Farbe (eine Zellbreite); an der Pfeilspitze ein Punkt mit Läufer-Initial **[implementiert]** |
| **Nur Zone** (zoneOnly) | `revealAt` | wirkt beim nächsten Reveal | nach Nachleuchten nach dem Reveal | Erst beim Reveal: Zelle gelb hervorgehoben, in der der Läufer laut Track war, Pin in Läuferfarbe; vor dem Reveal kein Kartenobjekt (steht in der Timeline) **[implementiert]** |
| **Fake-Position** | `usedAt` | wartet → wirkt beim nächsten Reveal | nach Nachleuchten nach dem Reveal (ohne Reveal: ab Fang/Ziel des Läufers) | Pin am Fake-Punkt; beim Reveal gestrichelte Linie Fake↔echte Position ("Jäger sahen hier, war aber dort") **[implementiert]** |
| **Reveal** (periodisch) | Reveal-Zeit | – | nächster Reveal desselben Läufers (dann Nachleuchten) | Nummerierter Marker wie im Spiel der Jäger, Läuferfarbe hohl; Puls über allen Läufern zur Reveal-Zeit |
| **Zonenalarm** | `at` | – | nach Nachleuchten (2 min) | Zelle kurz aufblinken + Linie Läufer↔Jäger |
| **Fang** | `runner.endedAt` | – | Spielende | Schwarzer ×-Pin an der letzten Position statt des Punkts **[implementiert]** |
| **Ziel erreicht** | `runner.endedAt` | – | Spielende | ✓-Pin in Läuferfarbe an der letzten Position statt des Punkts **[implementiert]** |

Tippen auf ein Kartenobjekt zeigt (nativer Marker-Callout) Art, Team/Spieler, Uhrzeit und Zustand, z. B. "Falle · Wölfe · 10:08:00 · scharf ab 10:28:00 · ausgelöst um 11:02:13 durch Ada". Abgeschwächte Objekte: Pins mit geringerer Deckkraft, Linien/Kreise/Zellen mit transparenter Farbe.

## 4. Filter

Erreichbar über einen Filter-Button an der Karte (inline und Vollbild), öffnet ein natives Bottom Sheet (bestehendes `@expo/ui/community/bottom-sheet`). Die Wahl gilt für inline und Vollbild gemeinsam (wie die Replay-Uhr). Nicht gespeichert, Standard beim Öffnen: alles an außer Reveals.

**4.1 Teams und Spieler**
- Ein Schalter pro Team: "Läufer", je Jäger-Team (mit Farbpunkt). Ein ausgeschaltetes Team blendet seine Spieler, Schweife **und** seine Joker/Fallen aus.
- Aufklappbar je Team: einzelne Spieler an/aus.
- Schnellaktionen: "Alle", "Nur dieses Team" (Long-Press/Menü).

**4.2 Ebenen**
- Joker: Gesamtschalter + je Art (Läufer zeigen, Zone abfragen, Kompass, Falle, Jäger zeigen, Nur Zone, Fake-Position).
- Reveals, Zonenalarme, Fang/Ziel-Marker, Schweife.
- Schweiflänge: 5 / 15 / 30 min / ganz.
- "Vergangene Ereignisse dauerhaft zeigen" (statt Nachleuchten).

**4.3 Team-Sicht ("Fog of War")** – Auswahl "Sicht": *Alles* (Standard) / *Läufer* / *Jäger-Team X*. Zeigt nur, was diese Seite zum Zeitpunkt `t` im Spiel wusste:
- Läufer: alle Läufer live, eigene Joker, Jäger nur über "Jäger zeigen"-Snapshots, eigene Zonenalarme.
- Jäger-Team: eigene Mitglieder live, Läufer nur als Reveals (inkl. Fake/Nur-Zone-Effekt) und eigene Joker-Ergebnisse.
- Das ist die "Was wusste wer wann?"-Ansicht und macht Fakes und knappe Entkommen sichtbar. Läuft vollständig in der App aus den Ergebnisdaten. Die Sicht eines einzelnen Spielers ist vorerst nicht geplant (Q7).

**Native Umsetzung**
- iOS: Sheet mit SwiftUI `Form`/`Section`, `Toggle` je Eintrag, `DisclosureGroup` für Spieler je Team, `Picker` (Segmented) für Schweiflänge und Sicht.
- Android: `ModalBottomSheet`-Inhalt mit `ListItem` + `Switch`, `FilterChip`-Reihen (`FlowRow`) für Joker-Arten, `SingleChoiceSegmentedButtonRow` für Schweiflänge/Sicht.
- Zusätzlich direkt unter der Karte eine Chip-Zeile der Teams für schnelles An/Aus (Android `FilterChip`, iOS `Toggle` mit Button-Stil in `HStack`), damit der häufigste Filter ohne Sheet geht.
- Die Legende wird Teil dieser Chip-Zeile (Farbpunkt + Name), ersetzt die heutige statische Legende.

## 5. Backend-/API-Erweiterungen

Alle Erweiterungen nur in `GET /api/games/{sessionId}/result` (neue Felder, required wo nicht anders genannt). Die koordinatenfreie `events`-Timeline bleibt unverändert (sie wird auch für Zuschauer live genutzt). Neue Daten kommen als eigene strukturierte Listen mit Spieler-/Team-Bezug.

**5.1 `jokers`** – alle Joker-Nutzungen, älteste zuerst, nach `kind` diskriminiert (wie `JokerUse` im Spielzustand, plus Besitzer):
- gemeinsam: `kind`, `usedAt`, `hunterTeam` (Jäger-Joker) bzw. `usedBy: {playerId, name}` (Läufer-Joker).
- `showRunners` / `showHunters`: `positions: [{playerId, latitude, longitude, accuracyMeters, recordedAt}]` (mit Spieler-ID).
- `queryZone`: `cell`, `found`.
- `compass`: `origin`, `bearings: [{degrees, playerId?}]` (gespeicherte Peilungen; `playerId` fehlt, wenn kein Läuferbericht passt).
- `trap`: `point`, `activeAt`, optional `triggeredAt` und `triggeredBy: {playerId, name}`.
- `zoneOnly` / `fakePosition`: optional `revealAt` (der Reveal, auf den er wirkte; fehlt, wenn vor Spielende kein Reveal mehr kam); `fakePosition` zusätzlich `point`.

**5.2 `reveals`** pro Läufer-Eintrag in `players[]`: `[{at, position? , zone?, outside?, fake?}]` – was die Jäger gesehen haben (wie im Jäger-Spielzustand) plus `fake: true`, wenn die Position eine Fake-Position war. Die echte Position ergibt sich aus dem Track.

**5.3 Zonenalarme** – `zoneAlerts: [{at, runner, hunter, hunterTeam, cell}]` (Zelle zusätzlich zum Timeline-Event).

**5.4 Fang/Ziel** – kein neues Feld nötig: die Position ergibt sich aus dem letzten Trackpunkt (Track endet beim Fang/Ziel), die Zeit aus `runner.endedAt`.

**5.5 Grenzen/Größe:** `maxItems` je Liste aus den Allowances ableiten (Joker: höchstens 5 Nutzungen je Art und Besitzer, Fake-Position je Läufer; Zonenalarme: höchstens Läufer × Jäger). Antwort bleibt gzip-komprimiert.

**5.6 Doku/Regeln:** `game-spec.md` (Result-Abschnitt: "No cells, joker results, reveals" wird ersetzt; "no sketches" bleibt), OpenAPI und Client regenerieren, Controller-/Service-/Domain-Tests, Fixture `devfixture` um Fallen-Auslösung, Reveals und Zonenalarme mit Zelle erweitern.

## 6. Zeitleiste und Navigation (LoL-artig)

- **Ereignis-Markierungen am Slider:** kleine farbige Striche über dem Zeit-Slider für Fang, Ziel, Joker, Falle ausgelöst, Zonenalarm (Farbe = Team). Der native Slider kann keine Markierungen; sie werden als schmale RN-View-Leiste direkt darüber gezeichnet (einzige nicht-native Ausnahme, nur Darstellung). Gefiltert wie die Karte.
- **Vorheriges/nächstes Ereignis:** zwei Icon-Buttons neben Play/Pause (iOS `ControlGroup`/`Button` mit SF Symbols, Android `IconButton`s). Springt zu `at - 5 s`, damit man das Ereignis passieren sieht.
- **Ereignis-Feed ("Kill-Feed"):** oben auf der Karte (bestehendes Glass-HUD-Muster) die letzten 3 Ereignisse vor `t`, je ca. 2 min Spielzeit sichtbar, z. B. "🪤 Falle von Wölfe ausgelöst – Ada".
- **Timeline-Karte klickbar:** jeder Eintrag springt zur Zeit (iOS `List`/`Button`, Android `ListItem` mit `clickable`), aktueller Eintrag hervorgehoben.
- **Spieler folgen:** Tippen auf einen Spieler (Marker-Callout oder Scoreboard) → "Folgen"; Karte zentriert mitlaufend, Chip "Folgt: Ada ✕" zum Beenden.
- **Geschwindigkeiten:** bleiben 10×/60×/300× (Q5).

## 7. Scoreboard und Statistiken (nach Spielende, aus Ergebnisdaten in der App berechnet)

- **Scoreboard-Karte** (ersetzt die heutigen Läufer-/Jäger-Listen): je Team ein Abschnitt; je Spieler Name, Ausgang (gefangen/Ziel mit Uhrzeit), zurückgelegte Strecke, Ø-Geschwindigkeit, Joker benutzt. Läufer zusätzlich "Überlebenszeit" und "knappstes Entkommen" (geringster Abstand zu einem Jäger, mit Zeit → Tippen springt hin).
- **Team-Zusammenfassung:** Jäger-Teams: Strecke gesamt, Joker genutzt/erlaubt, Fallen gesetzt/ausgelöst, Abfragen ✓/✗.
- **Highlights ("Schlüsselmomente")** (Entscheidung Q6): automatisch erkannte Momente als Liste mit Sprungziel: Fang, Ziel, Fallen-Auslösung und **knappes Entkommen**. Knapp = Abstand eines aktiven Läufers zu einem Jäger **unter 100 m**, berechnet auf den interpolierten Tracks; ein Highlight je Annäherung (erst wieder, nachdem der Abstand über 100 m gestiegen ist), mit dem kleinsten Abstand und dessen Zeitpunkt. Hinweis in der Ansicht, dass GPS-Ungenauigkeit den Wert verfälschen kann. Fake-Positionen sind über die Karten-Ebene sichtbar, kein eigenes Highlight (nicht objektiv entscheidbar, ob ein Team getäuscht wurde).
- **Heatmap (optional):** Gitterzellen nach Aufenthaltsdauer eingefärbt, je Team umschaltbar (Ebene im Filter).
- **Abstandsdiagramm** (Entscheidung Q8): Abstand jedes Läufers zum nächsten Jäger über die Zeit ("Gold-Graph"), Linie je Läufer in Läuferfarbe, 100-m-Linie als Referenz, Ereignis-Markierungen wie am Slider, Tippen springt zur Zeit, aktuelle Replay-Zeit als senkrechte Linie. `@expo/ui` hat keine Diagramme; dafür kommt `react-native-svg` hinzu (mit `npx expo install`). Letzter Schritt, nach dem Scoreboard.
- **Kein Sieger/Ranking**, solange Scoring in `game-spec.md` offen ist.
- Native: iOS `Form`/`Section` mit `LabeledContent`-artigen Zeilen bzw. `Gauge` für "Joker genutzt x/y"; Android `Card` + `ListItem`, `LinearProgressIndicator`.

## 8. Nicht-Ziele

- Keine Live-Anzeige dieser Daten während des Spiels, keine Änderung der Spieler-/Zuschauer-Sichtbarkeit.
- Kein Export (Video/GPX), keine Teilen-Links (eigene Planung), kein Sieger.
- Keine neue Ereignistabelle; Timeline bleibt abgeleitet.
- Keine Skizzen im Ergebnis/Replay (Q3).

## 9. Vorgeschlagene Schritte (je ein Review)

1. **Backend: Joker-Details im Ergebnis** (5.1) inkl. `triggeredBy` und `revealAt`, Tests, OpenAPI/Client neu generiert, `game-spec.md` angepasst. **[implementiert]**
2. **App: Joker-Ebenen im Replay** mit Lebenszyklen aus Abschnitt 3 (reine Funktionen in `replay.ts` + Tests, dann Karte), Fang-×/Ziel-✓. **[implementiert; nicht auf Gerät getestet]**
3. **App: Filter** (Team-Chips + Filter-Sheet für Teams/Spieler/Ebenen/Schweif).
4. **Backend + App: Reveals** (5.2) inkl. Fake/Nur-Zone-Darstellung.
5. **Backend + App: Zonenalarm-Zellen** (5.3).
6. **App: Navigation** (Slider-Markierungen, vor/zurück, klickbare Timeline, Ereignis-Feed).
7. **App: Team-Sicht / Fog of War** (4.3).
8. **App: Scoreboard, Statistiken, Highlights** (7), danach optional Folgen und Heatmap.
9. **App: Abstandsdiagramm** mit `react-native-svg` (7).

## 10. Entscheidungen und offene Fragen

Entschieden:
- **Q1 Geheimnisse nach Spielende:** Ja, alles offen (auslösender Läufer, Kompass-Zuordnung, Snapshot-Spieler, echte Position hinter Fakes).
- **Q2 Nachleuchtdauer:** 10 min Spielzeit für Joker/Reveals, 2 min für Zonenalarme.
- **Q3 Skizzen:** Nicht Teil des Spielergebnisses; keine Schemaänderung.
- **Q6 Highlights:** Fang, Ziel, Fallen-Auslösung, knappes Entkommen unter 100 m.
- **Q8 Diagramme:** Abstandsdiagramm mit `react-native-svg`.
- **Q5 Geschwindigkeiten:** Vorerst keine weitere Stufe (bleibt 10×/60×/300×).
- **Q7 Team-Sicht:** "Alles / Läufer / Jäger-Team X" reicht vorerst; die Sicht eines einzelnen Spielers ist eine mögliche spätere Erweiterung.

Offen: keine.
