# App-Store-Einreichung „Catch me!“ (iOS)

Alles, was für die erste Einreichung von Version 1.0.0 in App Store Connect (ASC) gebraucht wird: Texte zum Einfügen, Screenshot-Plan, Datenschutzangaben, Angaben für App Review und eine Checkliste.

- Stand: 06.12.2026. Apples Vorgaben wurden an diesem Tag auf den unten verlinkten Seiten nachgesehen.
- App: `de.loewenburg.catchme`, ASC-App-ID `6836268484` (aus `app/eas.json`), Version `1.0.0` (`app/app.json`), Build-Nummer wird von EAS remote hochgezählt (`appVersionSource: remote`, `autoIncrement: true`).
- Jede Annahme und jede offene Frage an die Entwickler ist mit **OFFEN:** markiert.

## Quellen bei Apple (abgerufen am 06.12.2026)

| Thema | Seite |
| --- | --- |
| Screenshot-Größen | https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/ |
| Name, Untertitel, Kategorie, Content Rights | https://developer.apple.com/help/app-store-connect/reference/app-information/app-information |
| Werbetext, Beschreibung, Keywords, Neuerungen, URLs, Copyright | https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information |
| App-Datenschutz („Nutrition Label“) | https://developer.apple.com/app-store/app-privacy-details/ |
| Altersfreigabe: Kategorien und Stufen | https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions |
| Altersfreigabe: Fragebogen ausfüllen | https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating |
| Exportkontrolle / Verschlüsselung | https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption |
| App Review Guidelines (2.1, 2.5.4, 4.2, 5.1.1, 5.1.5, 1.2, 1.4) | https://developer.apple.com/app-store/review/guidelines/ |
| EU Digital Services Act (Händlerstatus) | https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements |
| Einreichung bei App Review | https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-for-review |

---

## 1. Store-Texte (Deutsch)

Primärsprache in ASC: **Deutsch**. **OFFEN:** Soll zusätzlich eine englische Lokalisierung angelegt werden? Die App selbst ist zweisprachig (`app/src/i18n/en.json`, `de.json`).

### App-Name (max. 30 Zeichen)

```
Catch me!
```
9 Zeichen. **OFFEN:** Der Name muss im App Store eindeutig sein. Da es bereits einen ASC-Eintrag (`ascAppId`) gibt, ist er vermutlich schon reserviert; bitte in ASC prüfen, unter welchem Namen der Eintrag angelegt wurde.

### Untertitel (max. 30 Zeichen)

```
Fangspiel mit GPS für draußen
```
29 Zeichen. Alternative: `Outdoor-Fangspiel mit GPS` (25 Zeichen).

### Werbetext / Promotional Text (max. 170 Zeichen, jederzeit ohne neue Version änderbar)

```
Kommst du ins Ziel, bevor sie dich kriegen? Läufer gegen Jäger-Teams, echtes Gelände, echte Positionen – mit Jokern, Enthüllungen und Replay nach jedem Spiel.
```
158 Zeichen.

### Beschreibung (max. 4000 Zeichen)

2256 Zeichen. Inhalt aus `website/index.html` übernommen und an den Code angepasst.

```
Kommst du ins Ziel, bevor sie dich kriegen?

Catch me! ist das Fangspiel für draußen – mit dem Smartphone als Spielleiter. Die Läufer schlagen sich quer durchs Gelände vom Start am Südrand zum Ziel am Nordrand durch. Die Jäger-Teams versuchen, sie unterwegs abzufangen. Die App setzt die Regeln durch: Sie zeigt jedem genau das, was er sehen darf, und deckt die Läufer in festen Abständen auf.

DREI ROLLEN
• Läufer: Vom Start zum Ziel, ohne erwischt zu werden. Eure Position sehen die Jäger nur zu festen Zeitpunkten.
• Jäger: In Teams auf der Jagd. Enthüllungen auswerten, Wege abschneiden, Joker clever einsetzen und die Läufer stellen.
• Zuschauer: Live alles sehen, was die Spieler nicht sehen – alle Positionen auf einen Blick.

SO LÄUFT EIN SPIEL AB
1. Spielfeld festlegen: Ein Raster von 3 × 3 bis 12 × 12 Feldern auf die Karte legen, Feldgröße von 100 m bis 5 km, frei drehbar. Vom Stadtpark bis zur ganzen Region.
2. Mitspieler einladen: Je ein sechsstelliger Code für Läufer, Jäger und Zuschauer. Kein Konto, keine Anmeldung.
3. Bereit machen: Die Läufer stellen sich an den Start. Sind alle bereit, startet der Countdown automatisch.
4. Los! Gefangen oder im Ziel? Am Ende gibt’s das Replay.

JOKER FÜR BEIDE SEITEN
Wie viele Joker es gibt, legt ihr beim Erstellen fest.
• Jäger: Läufer zeigen, Zone abfragen, Kompass, Falle
• Läufer: Jäger zeigen, Nur die Zone zeigen, Falsche Position

REPLAY NACH JEDEM SPIEL
Wer wurde wann gefangen, welcher Joker hat gesessen? Nach Spielende spielt das Ergebnis die Wege aller Spieler auf der Karte noch einmal ab – mit Zeitleiste und bis zu 300-facher Geschwindigkeit.

DAS BRAUCHT IHR
Ein Smartphone pro Person, ein paar Freunde und ein Gelände, in dem ihr euch verteilen könnt. Bis zu 30 Spieler pro Spiel.

DATENSCHUTZ
Kein Konto, keine Werbung, kein Tracking. Euer Standort wird nur während eines Spiels geteilt und nur so, wie es die Spielregeln vorsehen. Alle Daten eines Spiels werden 7 Tage nach Spielende automatisch gelöscht.

HINWEIS
Für das Teilen des Standorts bei ausgeschaltetem Bildschirm braucht Catch me! den Standortzugriff „Immer“. Er wird nur genutzt, solange ein Spiel läuft. Achtet beim Spielen auf den Straßenverkehr und spielt nur in Gebieten, in denen das erlaubt und sicher ist.
```

**OFFEN:** Die Website verspricht für Zuschauer und das Ergebnis eine „Zeitleiste aller Ereignisse“, das README nennt die Zeitleiste an einer Stelle noch als nicht umgesetzt. Falls sie in 1.0.0 nicht drin ist, „mit Zeitleiste und“ aus dem Replay-Absatz streichen (Guideline 2.3.1: keine Funktionen beschreiben, die es nicht gibt).

### Keywords (max. 100 Bytes, kommagetrennt, ohne Leerzeichen)

```
Schnitzeljagd,Verstecken,Fangen,Jagd,Läufer,Jäger,Outdoor,Geländespiel,Gruppenspiel,Karte,Joker
```
95 Zeichen = **98 Bytes** (Umlaute zählen in UTF-8 doppelt). Wörter aus Name und Untertitel („Catch“, „Fangspiel“, „GPS“, „draußen“) indiziert Apple ohnehin und stehen deshalb nicht noch einmal drin. Bewusst keine fremden Marken (z. B. „Scotland Yard“, „Mister X“, „Jet Lag“): Guideline 2.3.7 verbietet Markennamen in Keywords.

### Neuerungen in dieser Version (max. 4000 Zeichen)

Bei der allerersten Version zeigt der App Store das Feld nicht an; ASC verlangt es erst ab dem ersten Update. Für den Fall, dass es abgefragt wird (und für TestFlight unter „Was testen?“):

```
Die erste Version von Catch me!: Spielfeld auf die Karte legen, Mitspieler per Code einladen, als Läufer, Jäger oder Zuschauer spielen, sieben Joker und ein Replay nach jedem Spiel.
```

### URLs

Die Website liegt in `website/` und wird per GitHub Pages veröffentlicht (`.github/workflows/pages.yml`). Eine URL steht nirgends im Repository (kein `CNAME`, kein Link im README, die Workflow-URL kommt erst zur Laufzeit). Remote ist `github.com/legorg/catch-me-app`; ohne eigene Domain wäre die Standard-URL `https://legorg.github.io/catch-me-app/`.

| Feld | Wert | Pflicht |
| --- | --- | --- |
| Support-URL | `https://legorg.github.io/catch-me-app/` **OFFEN: URL bestätigen** | ja |
| Marketing-URL | `https://legorg.github.io/catch-me-app/` **OFFEN: URL bestätigen** | nein |
| Datenschutz-URL | `https://legorg.github.io/catch-me-app/datenschutz.html` **OFFEN: URL bestätigen** | ja |

- **OFFEN:** Prüfen, dass die Seiten öffentlich erreichbar sind (GitHub Pages ist bei privaten Repos nur mit bezahltem Plan öffentlich). Apple lehnt nicht funktionierende URLs ab (Guideline 2.1).
- **OFFEN:** Die Support-URL muss zu Kontaktmöglichkeiten führen (Guideline 1.2/1.5: „Published contact information“). `index.html` hat keine Kontaktangabe, nur `datenschutz.html` nennt die E-Mail `bastin.tim@gmail.com`. Vorschlag: auf der Startseite einen Abschnitt „Kontakt / Hilfe“ mit E-Mail ergänzen oder als Support-URL vorerst die Datenschutzseite angeben.
- **OFFEN:** Die Startseite sagt „Bald für Android und iOS“ und „Bald im App Store“. Zum Release durch einen App-Store-Link ersetzen.
- **OFFEN:** Eine Datenschutzerklärung muss laut Guideline 5.1.1(i) **auch in der App** leicht erreichbar sein. Die App verlinkt sie derzeit nirgends (das Menü in `app/src/components/home-menu.tsx` hat nur Sprache, Ergebnis und Entwicklung). Ein Menüpunkt „Datenschutz“, der die URL öffnet, fehlt. Das ist eine Code-Änderung und ein häufiger Ablehnungsgrund.

### Kategorie

| | Vorschlag | Begründung |
| --- | --- | --- |
| Primär | **Spiele**, Unterkategorien **Strategie** und **Abenteuer** | Es ist ein Spiel mit Regeln, Rollen, Jokern und Spielende; Strategie, weil die Jäger aus Enthüllungen und Jokern schließen und die Läufer Joker taktisch einsetzen. Abenteuer passt zum Geländespiel. |
| Sekundär | **Sport** | Das Spiel findet draußen in Bewegung statt (Laufen, Radfahren); dort suchen Leute nach Aktivitäten. Alternative: **Unterhaltung**. |

- **OFFEN:** Sekundärkategorie Sport oder Unterhaltung?
- Hinweis: Apps in der Kategorie Spiele brauchen für **China (Festland)** eine staatliche Lizenznummer. Unter „Preise und Verfügbarkeit“ China ausschließen (siehe Checkliste).

### Copyright (Format laut Apple: Jahr + Rechteinhaber, das ©-Zeichen ergänzt ASC selbst)

```
2026 Tim Bastin & Lennard Görges
```
**OFFEN:** Rechteinhaber bestätigen (Namen aus `website/datenschutz.html` übernommen). Laut `app/LICENSE` gibt es eine Lizenzdatei; prüfen, ob sie zu diesem Copyright passt.

---

## 2. Screenshots

### Was Apple verlangt (Stand 06.12.2026)

Formate: PNG oder JPEG, ohne Transparenz, 1 bis 10 Screenshots pro Gerätegruppe.

| Gerätegruppe in ASC | Geräte (Auswahl) | Hochformat-Pixel | Pflicht? |
| --- | --- | --- | --- |
| iPhone mit Dynamic Island, großes Display („6,9 Zoll“) | iPhone 17 Pro Max, 16 Pro Max, Air, 16 Plus | **1320 × 2868**, 1290 × 2796 oder 1260 × 2736 | **Ja** – entweder diese Gruppe oder 6,5 Zoll ist Pflicht, wenn die App auf dem iPhone läuft |
| iPhone mit Face ID, großes Display („6,5 Zoll“) | iPhone 14 Plus, 13 Pro Max, 11 | 1284 × 2778 oder 1242 × 2688 | Nur Pflicht, wenn es keine 6,9-Zoll-Screenshots gibt |
| iPhone mit Dynamic Island, mittleres Display („6,3 / 6,1 Zoll“) | iPhone 17, 17 Pro, 16, 16 Pro, 15 | **1206 × 2622** oder 1179 × 2556 | Nein – fehlt sie, skaliert Apple die großen Screenshots |
| iPad 13 Zoll | iPad Pro (M5, M4), iPad Air (M2–M4) | **2064 × 2752** oder 2048 × 2732 | **Ja, wenn die App auf dem iPad läuft** |
| iPhone Duo | iPhone Duo | 1398 × 2034 / 2007 × 2853 | Laut Apple ab April 2027 Pflicht für Apps, die mit dem iOS-27.1-SDK gebaut werden – für 1.0.0 noch nicht |

### Passen unsere Screenshots?

- `app/maestro-screenshots/ios/*.png`: 17 Bilder, alle **1206 × 2622** (Simulator „iPhone 17“). Das ist die Größe der **mittleren** iPhone-Gruppe.
- **Für die Pflichtgruppe (6,9 Zoll) reichen sie nicht.** ASC akzeptiert dort nur die exakten Pixelmaße oben. Hochskalieren auf 1320 × 2868 ginge rechnerisch fast verlustfrei (Seitenverhältnis 0,4600 statt 0,4603), sähe aber weich aus und müsste leicht beschnitten werden. Besser neu aufnehmen.
- **Neu aufnehmen mit:** Simulator **„iPhone 17 Pro Max“** (1320 × 2868):
  ```sh
  E2E_SIMULATOR="iPhone 17 Pro Max" make e2e
  ```
  (`scripts/e2e-ios.sh` liest `E2E_SIMULATOR`; der Name muss in `xcrun simctl list devices available` vorkommen, sonst den Simulator in Xcode anlegen. Danach Größe mit `sips -g pixelWidth -g pixelHeight` prüfen.)
- Die vorhandenen 1206 × 2622-Bilder können zusätzlich in der mittleren Gruppe hochgeladen werden, nötig ist das nicht.
- **Android-Screenshots** (`app/maestro-screenshots/android/`) gibt es noch nicht; für iOS irrelevant.

### iPad

`app/app.json` hat `"supportsTablet": true` → die App läuft nativ auf dem iPad, also sind **13-Zoll-iPad-Screenshots (2064 × 2752) Pflicht**. Simulator: **„iPad Pro 13-inch (M5)“** oder „(M4)“.

**OFFEN (Entscheidung vor dem ersten Upload):**
- Entweder iPad unterstützen: Layout auf dem iPad testen (Maestro-Flows sind auf iPhone-Layouts ausgelegt; Hochformat und Querformat sind auf dem iPad erlaubt, siehe `UISupportedInterfaceOrientations~ipad`) und iPad-Screenshots aufnehmen, z. B. `E2E_SIMULATOR="iPad Pro 13-inch (M5)" make e2e`.
- Oder `supportsTablet` auf `false` setzen: Dann läuft die App auf dem iPad im iPhone-Kompatibilitätsmodus und braucht keine iPad-Screenshots. Achtung: Eine einmal veröffentlichte iPad-Unterstützung lässt sich in späteren Updates nicht mehr entfernen – diese Entscheidung also **vor** dem ersten Release treffen.

### Aufnahmehinweise (gelten für die Neuaufnahme)

Beim Durchsehen der aktuellen Bilder aufgefallen:
- Der Countdown „Nächste Aufdeckung“ ist auf mehreren Bildern mitten im Ziffernwechsel aufgenommen (unscharfe Ziffer, z. B. `05-game-hunter.png` „29:5_“, `10`, `11`, `15`, `16-big-game-runner.png` „_:51“). Diese Bilder neu aufnehmen.
- Statusleiste zeigt wechselnde Uhrzeiten (09:08–09:19) und das Standortsymbol. Vorschlag: vor der Aufnahme `xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3` (müsste in `scripts/e2e-ios.sh` ergänzt werden). **OFFEN:** gewünscht?
- `10-joker-show-hunters.png` zeigt den Testnamen „API Hunter“ – für den Store einen echten Spitznamen verwenden.
- Die Joker-Bilder zeigen alle „Aufgebraucht“ und den Zähler 0. Für den Store wirkt ein Joker mit verbleibenden Einsätzen einladender. **OFFEN:** Flow anpassen oder so lassen?
- Das Apple-Karten-Logo und „Legal“ unten links wird auf den Spielbildschirmen teilweise von der Menü-Schaltfläche verdeckt. Unkritisch für die Screenshots, aber Apple verlangt, dass die Kartenattribution sichtbar bleibt.
- Auf den Bildern steht „Tim (du)“ – unproblematisch, wenn gewollt.

### Vorgeschlagene Auswahl und Reihenfolge (10 Stück)

Die ersten drei sieht man in den Suchergebnissen, deshalb stehen die stärksten Kartenbilder vorn. Die Bildunterschriften sind für Text-Overlays gedacht (ASC hat kein Feld für Bildunterschriften; sie müssten ins Bild gesetzt werden). **OFFEN:** Rohe Screenshots hochladen oder mit Rahmen/Überschrift gestalten?

| # | Datei | Bildunterschrift |
| --- | --- | --- |
| 1 | `14-big-game-hunter.png` | Jäger-Teams auf der Jagd durch die ganze Stadt |
| 2 | `04-game-runner.png` | Als Läufer vom Start ins Ziel – ohne erwischt zu werden |
| 3 | `17-big-game-result.png` | Replay: Alle Wege nach dem Spiel noch einmal ansehen |
| 4 | `02-create.png` | Dein Spielfeld: vom Stadtpark bis zur ganzen Region |
| 5 | `03-lobby.png` | Mit einem Code beitreten – ganz ohne Konto |
| 6 | `15-big-game-show-runners.png` | Joker „Läufer zeigen“: Wo stecken sie gerade? |
| 7 | `07-joker-query-zone.png` | Joker „Zone abfragen“: Ist hier ein Läufer? |
| 8 | `08-joker-compass.png` | Joker „Kompass“: Die Richtung verrät sie |
| 9 | `12-joker-fake-position.png` | Läufer-Joker „Falsche Position“: Führ die Jäger in die Irre |
| 10 | `09-joker-trap.png` | Joker „Falle“: Stell ihnen eine Falle |

Nicht ausgewählt: `01-home.png` (wenig Inhalt), `05-game-hunter.png` (leere Karte), `06`, `10`, `11` (ähnlich wie andere Joker), `13-game-result.png` (kleiner als `17`), `16` (Ziffernwechsel).

---

## 3. App-Datenschutz („Nutrition Label“)

Abgeleitet aus Code (`backend/db/store.go`, `backend/game/position.go`, `app/src/background-location.ts`, `app/src/use-location-sharing.ts`, `app/src/game-notifications.ts`) und `website/datenschutz.html`.

Grundlagen aus Apples Definitionen:
- „Erhoben“ (collect) heißt: Daten verlassen das Gerät und sind länger gespeichert, als zur Beantwortung der Anfrage nötig. Gespeicherte IP-Adressen in Logs zählen dazu.
- Personenbezogene Daten im Sinne der DSGVO gelten als „mit der Person verknüpft“ (linked). Alle Spieldaten hängen am Spielernamen eines Spiels → verknüpft.
- „Tracking“ heißt: Verknüpfung mit Daten Dritter zu Werbezwecken oder Weitergabe an Datenhändler. Gibt es nicht.

### Antworten in ASC

**Frage: „Erheben Sie oder Ihre Drittanbieter Daten von dieser App?“ → Ja.**

| Datentyp (ASC) | Erhoben | Verknüpft | Tracking | Zweck | Grundlage |
| --- | --- | --- | --- | --- | --- |
| **Standort → Genauer Standort** | ja | ja | nein | App-Funktionalität | Breiten-/Längengrad mit voller Genauigkeit, Genauigkeit, Zeitpunkt; jede Meldung als Zeile in `positions`; im Vordergrund ab Beitritt, im Hintergrund während des Spiels (alle 5 s / 5 m). Wird anderen Spielern nach Regeln gezeigt und nach Spielende als Replay. |
| **Kontaktinformationen → Name** | ja | ja | nein | App-Funktionalität | Frei gewählter Spielername; das Eingabefeld heißt „Dein Name“, viele tragen den Vornamen ein. **OFFEN:** Alternativ nur als „Nutzer-ID“ (Spitzname/Handle) angeben – vorsichtiger ist, beides anzugeben. |
| **Kennungen → Nutzer-ID** | ja | ja | nein | App-Funktionalität | Spieler-ID und geheimer Spieler-Schlüssel je Spiel (Server speichert nur den SHA-256-Hash), Spielername als Handle. |
| **Nutzerinhalte → Gameplay-Inhalte** | ja | ja | nein | App-Funktionalität | Rolle, Jäger-Teamname, Bereit-Status, gefangen/im Ziel, eingesetzte Joker mit Ergebnissen, Skizzen auf der Karte. |
| **Diagnose → Andere Diagnosedaten** | ja | ja | nein | App-Funktionalität | Server-Protokolle mit IP-Adresse, Pfad, Ergebnis, Dauer, ggf. Spielername/Rolle/Spiel-ID, 90 Tage gespeichert (Datenschutzerklärung 3.5). Apple verlangt, gespeicherte IP-Adressen nach ihrem Verwendungszweck einzuordnen. **OFFEN:** Prüfen, ob die Server-Logs wirklich so aussehen und 90 Tage gelten; falls IPs nicht gespeichert werden, entfällt die Zeile. |

**Nicht erhoben** (mit Begründung):
- Grober Standort: nicht separat; der genaue Standort deckt es ab.
- Geräte-ID / Werbe-ID: keine; keine Analyse-, Werbe- oder Crash-SDKs in `app/package.json`.
- Nutzungsdaten (Produktinteraktion), Analyse, Absturzdaten: keine eigenen. Apples eigene Absturzberichte (TestFlight/Xcode Organizer) muss man nicht angeben.
- E-Mail, Telefon, Kontakte, Fotos, Gesundheit, Finanzen, Suchverlauf, Käufe: nein.
- Benachrichtigungen: nur lokal erzeugt, keine Push-Tokens (`enableRemoteNotifications: false`).
- Karten: Apple Karten (MapKit) lädt Kacheln direkt bei Apple; das ist Apples eigene Verarbeitung.
- Google Places: Der Server schickt nur Koordinaten von Spielfeldzellen, keine Spielerdaten.

**Ergebnis auf der Produktseite:** „Mit dir verknüpfte Daten: Standort, Kontaktinformationen, Kennungen, Nutzerinhalte, Diagnose“. „Daten, die zum Tracking verwendet werden“: keine.

**OFFEN / unsicher:**
- Spiele werden 7 Tage nach Ende gelöscht (`GameRetention = 7 * 24 * time.Hour`, stündlicher Lauf). Das ändert nichts an den Antworten (auch kurzzeitig gespeicherte Daten gelten als erhoben), passt aber zur Beschreibung.
- Ergebnisse sind für jeden abrufbar, der die 32-stellige Spiel-ID kennt (inkl. Namen und Wegen). Das ist keine Weitergabe an Dritte im Sinne des Labels, sollte aber in der Datenschutzerklärung stehen – tut es bereits (3.3).
- Die Privacy-Manifest-Datei (`ios/Catchme/PrivacyInfo.xcprivacy`, generiert) hat `NSPrivacyCollectedDataTypes` leer. Apple prüft das nicht gegen das Label, empfiehlt aber Übereinstimmung. Vorschlag: in `app.json` unter `ios.privacyManifests.NSPrivacyCollectedDataTypes` die Typen oben eintragen. `NSPrivacyTracking: false` stimmt.
- Kein Konto → keine Pflicht zur Kontolöschung in der App (Guideline 5.1.1(v) gilt nur bei Kontoerstellung). Wer ein Spiel vor dem Start verlässt, dessen Daten werden sofort gelöscht.

---

## 4. Berechtigungen und Review-Risiken

### Berechtigungsabfragen der App

| Abfrage | Info.plist-Schlüssel | Text (aus `app/app.json`, Plugin `expo-location`) | Wann |
| --- | --- | --- | --- |
| Standort „Beim Verwenden der App“ | `NSLocationWhenInUseUsageDescription` | „Catch me! shares your position with your teammates during a game and checks that runners start in their start cell.“ | Spielfeld erstellen (Karte auf eigenen Standort) und in der Lobby („Standort erlauben“) |
| Standort „Immer“ | `NSLocationAlwaysAndWhenInUseUsageDescription` | „Catch me! keeps sharing your position with your team while a game runs, even when the screen is off. Sharing stops when you leave the game.“ | In der Lobby („Im Hintergrund teilen“), bevor man bereit sein kann |
| Mitteilungen | – (kein Text nötig) | Systemdialog „… möchte dir Mitteilungen senden“ | Beim Öffnen des Spielbildschirms; nur lokale Hinweise (Enthüllung in X Minuten, Falle, Zonenalarm) |

Weitere vom Build eingetragene Schlüssel mit generischen Expo-Texten, die die App nie abfragt: `NSLocationAlwaysUsageDescription` („Allow $(PRODUCT_NAME) to access your location“, nur für altes iOS), `NSLocationTemporaryUsageDescriptionDictionary` → `ExpoLocationFullAccuracy` (würde nur bei `requestTemporaryFullAccuracy` erscheinen), `NSMotionUsageDescription`. Hintergrundmodi: `location` und `fetch`.

### Risiken bei App Review

1. **„Immer“ ist Voraussetzung zum Mitspielen.** `app/src/use-lobby.ts` setzt `needsBackground`, sobald Hintergrund-Standort verfügbar und nicht erlaubt ist; Text: „Bevor du bereit sein kannst, erlaube den Standortzugriff „Immer“.“ Guideline 5.1.1(iv) verbietet, Nutzer zu unnötigen Freigaben zu zwingen. Begründung für App Review: Ohne Hintergrund-Standort würde ein Spieler mit gesperrtem Handy in der Tasche „einfrieren“, was das Spiel für alle verfälscht. Diese Begründung steht in den Review-Notizen unten. **OFFEN:** Bewusst so lassen (Risiko einer Rückfrage/Ablehnung) oder „Immer“ nur empfehlen und „Beim Verwenden“ zulassen?
2. **Die Zwecktexte sind unvollständig** (Guideline 5.1.1(ii): „clearly and completely describe“). Sie erwähnen nur Teammitglieder; tatsächlich sehen auch gegnerische Jäger die Läufer bei Enthüllungen/Jokern, Läufer per Joker die Jäger, Zuschauer alle, und nach Spielende alle Wege als Replay. Außerdem sind sie nur auf Englisch, obwohl die App Deutsch kann. **OFFEN:** Vorschlag (Code-Änderung in `app/app.json`, Deutsch über Expo `locales`):
   - When in use (EN): „Catch me! shares your position with the other players of your game as the game rules allow (your team, and the opposing team at reveals and jokers), checks that runners stand at the start, and shows everyone's routes in the replay after the game.“
   - Beim Verwenden (DE): „Catch me! teilt deine Position mit den Mitspielern deines Spiels, so wie es die Spielregeln vorsehen (dein Team, die Gegner bei Enthüllungen und Jokern), prüft, ob Läufer am Start stehen, und zeigt nach dem Spiel alle Wege im Replay.“
   - Always (EN): „While a game runs, Catch me! keeps sharing your position even when the screen is off, so the game stays fair for everyone. Sharing stops when you are caught, finish, leave the game screen or the game ends.“
   - Immer (DE): „Während ein Spiel läuft, teilt Catch me! deine Position auch bei ausgeschaltetem Bildschirm, damit das Spiel für alle fair bleibt. Das Teilen endet, wenn du gefangen wirst, im Ziel bist, den Spielbildschirm verlässt oder das Spiel endet.“
3. **Hintergrundmodus `fetch`** wird von `expo-task-manager` eingetragen, die App nutzt aber keinen Background-Fetch. Guideline 2.5.4: Hintergrunddienste nur für ihren Zweck. Selten ein Ablehnungsgrund, aber möglich. **OFFEN:** per Config-Plugin entfernen oder in den Notizen nicht erwähnen.
4. **Typische Rückfrage zu Hintergrund-Standort:** App Review verlangt häufig ein **Video**, das die Funktion zeigt, die den Hintergrund-Standort nutzt, und wo der Nutzer das sieht. **OFFEN:** Ein kurzes Bildschirmvideo (real auf dem Gerät: Lobby → „Immer“ erlauben → Spiel läuft → Bildschirm aus → Mitspieler sieht die Bewegung) vorbereiten und unter „Anhänge“ in App Review Information hochladen oder verlinken.
5. **Nutzerinhalte (Guideline 1.2):** Spielernamen, Jäger-Teamnamen und Skizzen sind für andere Spieler sichtbar, es gibt keinen Filter, kein Melden, kein Blockieren. Abmildernd: Spiele sind privat (nur per Code), nichts ist öffentlich auffindbar, Inhalte verschwinden nach 7 Tagen. Das in den Notizen erwähnen. **OFFEN:** Akzeptiertes Risiko oder mindestens Kontaktangabe/Wortfilter für Namen ergänzen?
6. **Körperliche Sicherheit (Guideline 1.4.5):** Ein Laufspiel im Freien kann als Risiko gesehen werden. Die App weist beim Erstellen darauf hin („Prüfe, ob das ganze Raster zum Spielen im Freien geeignet und erlaubt ist“), die Beschreibung ebenfalls.
7. **Backend muss während der Review laufen** (Guideline 2.1: „turn on your back-end service“), mit HTTPS (ATS: `NSAllowsArbitraryLoads` ist `false`). **OFFEN:** Produktions-URL des Backends (`EXPO_PUBLIC_API_URL` in der EAS-Umgebung „production“) und Überwachung während der Review.
8. **Entwickler-Funktionen** (`DebugAddPlayer`, Menüpunkt „Entwicklung“) sind über `__DEV__` ausgeblendet und erscheinen im Release-Build nicht. Der Server darf in Produktion nicht mit `-test-clock` oder `-test-skip-start-position-check` laufen.

### App Review Information (in ASC eintragen)

- **Anmeldung erforderlich:** Nein (Häkchen „Sign-in required“ **nicht** setzen). Die App hat keine Konten; man tritt mit einem sechsstelligen Code und einem Namen bei.
- **Kontakt:** Vorname, Nachname, Telefon, E-Mail. **OFFEN:** Wer ist Ansprechpartner, welche Telefonnummer? (E-Mail aus der Datenschutzerklärung: `bastin.tim@gmail.com`.)
- **Anhang:** Video zum Hintergrund-Standort (siehe Risiko 4).

#### Vorbereitung durch die Entwickler: Demo-Spiel

Ein Reviewer kann nicht allein und vor Ort als Läufer spielen (Läufer müssen zum „Bereit“ höchstens 50 m vom Startpunkt entfernt stehen; es braucht mindestens einen Läufer und einen Jäger). Die API erlaubt aber **späten Beitritt, solange das Spiel läuft** (`POST /api/players`: „also late while the game runs“), und Spiele bleiben bis 7 Tage nach Start erhalten. Deshalb vor dem Einreichen ein Demo-Spiel auf dem Produktionsserver anlegen und mit simulierten Spielern starten:

```sh
API=https://<OFFEN: Produktions-API>
# Spielfeld bei Apple Park, Cupertino; Start im südlichen, Ziel im nördlichen Randfeld.
curl -s -X POST "$API/api/games" -H 'Content-Type: application/json' -d '{
  "latitude": 37.3349, "longitude": -122.0090, "cellSizeMeters": 500, "gridSize": 6, "rotationDegrees": 0,
  "revealIntervalMinutes": 5,
  "jokers": {"showRunners":{"allowance":3},"queryZone":{"allowance":3},"compass":{"allowance":3},"trap":{"allowance":3},
             "zoneOnly":{"allowance":3},"fakePosition":{"allowance":3},"showHunters":{"allowance":3}},
  "route": {"start": {"latitude": 37.3237, "longitude": -122.0090}, "stop": {"latitude": 37.3461, "longitude": -122.0090}}
}'
# → joinCodes.runner / .hunter / .spectator notieren.
# Läufer-Bot: beitreten, am Start melden, bereit.
curl -s -X POST "$API/api/players" -H 'Content-Type: application/json' -d '{"code":"<RUNNER_CODE>","name":"Lea"}'   # → playerToken
curl -s -X PUT "$API/api/me/position" -H "Authorization: Bearer <RUNNER_TOKEN>" -H 'Content-Type: application/json' \
  -d '{"latitude":37.3237,"longitude":-122.0090,"accuracyMeters":5}'
curl -s -X PUT "$API/api/me/ready" -H "Authorization: Bearer <RUNNER_TOKEN>" -H 'Content-Type: application/json' -d '{"ready":true}'
# Jäger-Bot: beitreten, Team wählen, bereit → 10-Sekunden-Countdown, Spiel läuft.
curl -s -X POST "$API/api/players" -H 'Content-Type: application/json' -d '{"code":"<HUNTER_CODE>","name":"Jonas"}'
curl -s -X PUT "$API/api/me/hunter-team" -H "Authorization: Bearer <HUNTER_TOKEN>" -H 'Content-Type: application/json' -d '{"name":"Alpha"}'
curl -s -X PUT "$API/api/me/ready" -H "Authorization: Bearer <HUNTER_TOKEN>" -H 'Content-Type: application/json' -d '{"ready":true}'
```

- Mittelpunkt/Route sind Annahmen: 6 × 6 Felder à 500 m → Spielfeld ±1,5 km; Start (37.3237) liegt im südlichen, Ziel (37.3461) im nördlichen Randfeld. **OFFEN:** Werte prüfen (Server antwortet 400, wenn die Route nicht in den Randzeilen liegt), Request-Feldnamen gegen `backend/api/openapi.json` prüfen (insbesondere der Body von `PUT /api/me/hunter-team`).
- Damit sich die Läufer-Bots bewegen, während der Review läuft, regelmäßig `PUT /api/me/position` schicken (z. B. kleines Skript per `cron`). `app/.maestro/scripts/players.js` macht das in den Tests, läuft aber nur in Maestro und nutzt die Testuhr. **OFFEN:** Skript für den Produktionsserver bereitstellen und während der Review laufen lassen.
- Das Spiel darf nicht enden, bevor die Review vorbei ist: Es endet erst, wenn der letzte Läufer gefangen ist oder im Ziel ankommt; ein Zeitlimit gibt es nicht. Spätestens 7 Tage nach Start wird es gelöscht – bei längerer Review ein neues anlegen und die Codes in den Notizen aktualisieren.
- Zusätzlich ein zweites, bereits **beendetes** Spiel anlegen (Bot-Läufer `POST /api/me/finish` am Ziel), damit der Reviewer das Replay per Spiel-ID öffnen kann.

#### Notes (Englisch, zum Einfügen)

```
Catch me! is an outdoor chase game for groups of friends who are physically together: runners walk or run across a real area from a start point to a destination, and hunter teams try to catch them. Every player uses their own phone; the app shares positions between the players of one game according to the game rules and reveals the runners to the hunters at fixed intervals.

NO ACCOUNT
The app has no accounts, no login and no in-app purchases. Players join a game with a six-digit code and a nickname. No demo account is needed.

HOW TO TEST ALONE
A real game needs several people at the same place, and runners must physically stand at the start point to get ready. We therefore prepared a running demo game on our production server near Apple Park, with simulated players that keep moving during the review:

1. Open the app. On the start screen, enter the hunter code <HUNTER_CODE> and any name, tap "Beitreten" (Join). The app is shown in German if the device language is German, otherwise in English; the language can be switched in the "..." menu.
2. Choose or create a hunter team, allow location access when asked. You now see the game map with the grid, your own position and your hunter team. The runners are revealed every 5 minutes (counter "Next reveal" at the top).
3. Tap the lightning button to open the jokers (e.g. "Show runners", "Compass", "Query zone", "Trap") and use one; the result appears on the map.
4. To watch everything, join instead with the spectator code <SPECTATOR_CODE>: spectators see all players live and need no location permission.
5. Game results/replay: in the "..." menu on the start screen, choose "View game result" and enter the game ID <ENDED_SESSION_ID> of a finished demo game. The replay plays back all players' routes.
6. You can also create your own game with the "+" button (choose an area on the map and settings); the lobby then shows the runner, hunter and spectator codes. Starting it requires at least one runner standing at the start point and one hunter.

LOCATION AND BACKGROUND LOCATION
Location is the core game mechanic. Foreground location is used from joining a game. While a game is running, players are asked to allow "Always" so that their position keeps being shared with their team when the phone is locked in their pocket - otherwise a player's position would freeze and the game would become unfair for everyone. Background sharing runs only while a game is running and stops automatically when the player is caught, reaches the destination, leaves the game screen, closes the app or the game ends. Spectators share no location. The attached video shows this feature on a device.

Notifications are local only (e.g. "the runners will be revealed in 2 minutes"); there are no push notifications and no remote notification service.

DATA
No ads, no analytics, no tracking. All data of a game (names, positions, jokers, sketches) is deleted automatically 7 days after the game ends. Games are private: they can only be joined with a code shared among the players, and nothing is listed publicly.

Contact: <OFFEN: name, phone, e-mail>
```

**OFFEN:** Platzhalter `<HUNTER_CODE>`, `<SPECTATOR_CODE>`, `<ENDED_SESSION_ID>` und Kontakt ausfüllen. Die englischen Bezeichnungen („Join“, „View game result“, „Next reveal“, „lightning button“) gegen `app/src/i18n/en.json` und die App prüfen.

---

## 5. Altersfreigabe, Exportkontrolle, Content Rights

### Altersfreigabe (Fragebogen in ASC, App-Informationen)

Apple hat den Fragebogen 2025 erweitert (Stufen 4+, 9+, 13+, 16+, 18+). Antworten:

| Bereich | Frage | Antwort |
| --- | --- | --- |
| In-App-Kontrollen | Kindersicherung (Parental Controls) | Nein |
| | Altersprüfung (Age Assurance) | Nein |
| Funktionen | Uneingeschränkter Webzugriff | Nein |
| | Nutzergenerierte Inhalte | **Ja** (Spielernamen, Teamnamen, Skizzen sind für Mitspieler sichtbar) – **OFFEN**, siehe Risiko 5 |
| | Soziale Medien | Nein |
| | Nachrichten und Chat | Nein |
| | Geteilter Standort (Shared Location) | **Ja** |
| | Werbung | Nein |
| Reife Themen | Vulgäre Sprache / derber Humor | Keine |
| | Horror / Angst | Keine |
| | Alkohol, Tabak, Drogen | Keine |
| | Dating und Beziehungen | Nein |
| Medizin / Wellness | Medizinische Informationen | Keine |
| | Gesundheits- oder Wellnessthemen | Nein |
| Sexualität / Nacktheit | alle Fragen | Keine |
| Gewalt | Cartoon- oder Fantasy-Gewalt | Keine (Fangen = Abschlagen, keine Darstellung von Gewalt) |
| | Realistische Gewalt, anhaltende/grafische Gewalt | Keine |
| | Waffen | Keine (der Joker „Falle“ ist eine Zone auf der Karte) |
| Glücksspiel / Zufall | Glücksspiel | Nein |
| | Simuliertes Glücksspiel | Keine |
| | Wettbewerbe (Contests) | Keine |
| | Lootboxen | Nein |
| Alterskategorien | Override / Made for Kids | „Nicht zutreffend“ |
| Age-Suitability-URL | | leer lassen |

Berechnetes Ergebnis: **4+** (nutzergenerierte Inhalte und geteilter Standort lösen keine höhere Stufe aus).

**OFFEN:** Weil Kinder ihren genauen Standort an Mitspieler (auch unbekannte, wenn ein Code weitergegeben wird) senden würden und das Spiel draußen im Verkehr stattfindet, ist ein freiwilliges **Override auf 9+ oder 13+** überlegenswert. „Made for Kids“ auf keinen Fall (Kids-Kategorie hat strenge Regeln, und Standortdaten von Kindern wären problematisch).

### Exportkontrolle / Verschlüsselung

- `app/app.json` setzt bereits `ios.infoPlist.ITSAppUsesNonExemptEncryption: false`. Damit fragt ASC bei Upload, TestFlight und Review **nicht** nach Verschlüsselung.
- Begründung: Die App nutzt nur Verschlüsselung des Betriebssystems – HTTPS über das iOS-Netzwerksystem (ATS erzwingt HTTPS, `NSAllowsArbitraryLoads: false`) und die Schlüsselbund-Ablage über `expo-secure-store`. Keine eigene Krypto-Bibliothek in `app/package.json`. Das SHA-256-Hashing des Spieler-Schlüssels passiert auf dem Server, nicht in der App.
- Falls ASC trotzdem fragt (z. B. weil der Schlüssel in einem Build fehlt), antworten:
  - „What type of encryption algorithms does your app implement?“ → **„None of the algorithms mentioned above“**
  - (ältere Variante: „Does your app use encryption?“ → **Yes**; „Does your app qualify for any of the exemptions…?“ → **Yes** – nur HTTPS/Betriebssystem-Verschlüsselung.)
- Keine Unterlagen nötig, auch keine französische Erklärung (die gilt nur bei nicht vom Betriebssystem bereitgestellter Verschlüsselung).
- **OFFEN:** Bestätigen, dass `EXPO_PUBLIC_API_URL` in der EAS-Umgebung „production“ eine `https://`-URL ist (sonst schlagen in Release-Builds alle Anfragen fehl).

### Content Rights (App-Informationen)

Frage: „Does your app contain, show, or access third-party content?“ → **Ja**, mit Bestätigung, dass die Rechte vorliegen.

Begründung: Die App zeigt Kartenmaterial von Apple Karten (MapKit, unter Apples Bedingungen genutzt, Attribution „Maps / Legal“ wird angezeigt) und Ortsnamen von Google Places als Start/Ziel (über die Google-Places-API unter Googles Bedingungen; Google verlangt eine Attribution, wenn Places-Daten angezeigt werden). **OFFEN:** Prüfen, ob die Anzeige der Places-Namen in der App die Google-Attributionsregeln erfüllt; falls unsicher, hier trotzdem „Ja“ wählen. Mit „Nein“ (nur eigene Inhalte) wäre man wegen der Karten nicht ehrlich.

---

## 6. Checkliste: vom Upload bis „Zur Prüfung eingereicht“

### Vorher (einmalig)

- [ ] Apple-Developer-Mitgliedschaft aktiv, Vereinbarungen in ASC unter „Geschäft“ akzeptiert (für eine kostenlose App reicht die Free-Apps-Vereinbarung; Steuer/Bank nur bei Bezahlinhalten).
- [ ] App-Eintrag in ASC existiert (ID `6836268484`, Bundle-ID `de.loewenburg.catchme`).
- [ ] EAS-Zugangsdaten für iOS (Distribution-Zertifikat, Provisioning-Profil, App-Store-Connect-API-Key für `eas submit`) eingerichtet – `eas credentials` bzw. beim ersten `eas build` interaktiv.
- [ ] EAS-Umgebung „production“: `EXPO_PUBLIC_API_URL` (HTTPS) gesetzt. Der Maps-Schlüssel betrifft nur Android.
- [ ] Produktions-Backend läuft (HTTPS, ohne Testflags), Website mit Datenschutzseite erreichbar.
- [ ] Code-Änderungen entschieden: Datenschutz-Link in der App, Zwecktexte, iPad ja/nein, „Immer“-Pflicht, `fetch`-Hintergrundmodus (siehe oben, alle **OFFEN**).

### Build und Upload

- [ ] `make ios-release` – baut lokal (`eas build -p ios --profile production --local --output build/catch-me.ipa`) und lädt hoch (`eas submit -p ios --profile production --path build/catch-me.ipa`). Alternative: Tag `v*` pushen → `.github/workflows/release.yml` baut beide Plattformen auf EAS mit `--auto-submit`.
- [ ] E-Mail von Apple abwarten, bis der Build in ASC unter **TestFlight** „Bereit zum Testen“ ist (meist 5–30 Minuten). Exportkontrolle wird wegen `ITSAppUsesNonExemptEncryption` nicht abgefragt.
- [ ] Falls ASC Warnungen per E-Mail meldet (z. B. fehlende Info.plist-Texte, Privacy-Manifest), beheben und neu bauen.

### TestFlight

- [ ] Interne Testgruppe anlegen (bis 100 Mitglieder des ASC-Teams, ohne Beta-Review), Build zuweisen, auf echten iPhones installieren.
- [ ] Testplan auf echten Geräten (nicht nur Simulator), mindestens zwei Geräte:
  - [ ] Spiel erstellen, mit Läufer- und Jäger-Code beitreten, Bereit, Countdown, Spiel startet.
  - [ ] Abfragen „Beim Verwenden“ und „Immer“ erscheinen mit den richtigen Texten; Ablehnen führt zu verständlichen Hinweisen.
  - [ ] Bildschirm aus / andere App offen: Position wird weiter geteilt (auf dem zweiten Gerät sichtbar), blauer Standort-Indikator in der Statusleiste.
  - [ ] Lokale Mitteilungen (Enthüllungswarnung, Falle, Zonenalarm) kommen auch bei gesperrtem Bildschirm.
  - [ ] Gefangen / Ziel → Teilen stoppt, Spielende → Ergebnis und Replay.
  - [ ] App beenden und neu öffnen → laufendes Spiel wird fortgesetzt.
  - [ ] Akkuverbrauch über eine echte Spieldauer beobachten.
  - [ ] Falls iPad unterstützt: Layout auf dem iPad.
- [ ] Optional externe Tester: erfordert Beta App Review und unter „Testinformationen“ Beta-Beschreibung, Feedback-E-Mail, Datenschutz-URL und Hinweise für den Reviewer (dieselben Review-Notizen verwenden).

### App-Informationen in ASC

- [ ] Name, Untertitel (Abschnitt 1), Primär-/Sekundärkategorie mit Unterkategorien.
- [ ] Content Rights (Abschnitt 5).
- [ ] Altersfreigabe-Fragebogen (Abschnitt 5).
- [ ] Datenschutz-URL.
- [ ] **App-Datenschutz**: Fragebogen ausfüllen (Abschnitt 3) und **„Veröffentlichen“** klicken – sonst lässt sich nicht einreichen.
- [ ] Optional: Accessibility-Angaben (Barrierefreiheits-Label), freiwillig.
- [ ] **EU-Händlerstatus (DSA)** angeben – ASC fragt spätestens bei der ersten Einreichung. Laut Datenschutzerklärung ist Catch me! ein privates, nicht kommerzielles Hobbyprojekt ohne Einnahmen → voraussichtlich **„kein Händler“**. Als Händler würden Adresse, Telefon und E-Mail auf der EU-Produktseite angezeigt. **OFFEN:** Status selbst festlegen (Apple trifft diese Einschätzung nicht); ggf. rechtlich prüfen.

### Preise und Verfügbarkeit

- [ ] Preis: kostenlos.
- [ ] Länder: alle außer **China (Festland)** (Spiele brauchen dort eine Lizenz). **OFFEN:** Nur Deutschland/DACH zum Start oder weltweit? Der Server steht in Deutschland, die App ist Deutsch/Englisch.
- [ ] Optional: Verfügbarkeit auf Mac mit Apple Silicon / Apple Vision Pro abwählen (die App braucht GPS beim Laufen). **OFFEN.**

### Versionsseite 1.0

- [ ] Screenshots: 6,9-Zoll-iPhone (Pflicht, 1320 × 2868) und ggf. 13-Zoll-iPad (2064 × 2752), Reihenfolge laut Abschnitt 2.
- [ ] Werbetext, Beschreibung, Keywords, Support-URL, Marketing-URL, Copyright.
- [ ] Build auswählen (unter „Build“ den TestFlight-Build hinzufügen).
- [ ] App Review Information: Anmeldung nicht erforderlich, Kontakt, Notizen, Video-Anhang; Demo-Spiel vorher anlegen und Codes eintragen.
- [ ] Release-Option wählen: **manuell freigeben** empfohlen (damit Website und Backend zum Release bereit sind), alternativ automatisch oder zu einem Datum.

### Einreichen

- [ ] Oben rechts „Zur Prüfung hinzufügen“, dann im Entwurf „Zur Prüfung einreichen“.
- [ ] Status wechselt auf „Warten auf Prüfung“. Ab jetzt: Backend laufen lassen, Bot-Skript für das Demo-Spiel laufen lassen, Telefon und E-Mail erreichbar halten.
- [ ] Bei Rückfragen im ASC-Bereich „App Review“ antworten (nicht neu einreichen, wenn nur eine Antwort verlangt ist).
- [ ] Nach „Ausstehende Entwicklerfreigabe“: Website-Texte („Bald im App Store“) auf App-Store-Link umstellen, dann App freigeben.

---

## Sammlung der offenen Punkte

1. Website-URL (GitHub Pages / eigene Domain) bestätigen; Seiten öffentlich? Kontakt auf der Startseite ergänzen.
2. Datenschutz-Link **in der App** fehlt (Guideline 5.1.1(i)).
3. iPad: `supportsTablet` behalten (dann 13-Zoll-Screenshots nötig) oder abschalten – vor dem ersten Release entscheiden.
4. Screenshots mit „iPhone 17 Pro Max“ neu aufnehmen (1320 × 2868); Statusleiste, Ziffernwechsel, „API Hunter“, „Aufgebraucht“ bereinigen.
5. „Immer“-Standort als Pflicht zum Bereitmachen: Risiko bewusst eingehen oder lockern.
6. Zwecktexte der Standortabfragen vervollständigen und auf Deutsch lokalisieren.
7. Hintergrundmodus `fetch` entfernen?
8. Demo-Spiel auf Produktion samt Bot-Skript für die Review; Codes, Spiel-ID und Kontakt in die Notizen; Video zum Hintergrund-Standort.
9. Produktions-API-URL (HTTPS) in der EAS-Umgebung bestätigen.
10. Datenschutz-Label: „Name“ und/oder „Nutzer-ID“; Server-Logs mit IP (90 Tage) wirklich so?
11. Altersfreigabe: nutzergenerierte Inhalte „Ja“; freiwilliges Override auf 9+/13+?
12. Sekundärkategorie (Sport oder Unterhaltung); Copyright-Inhaber; englische Store-Lokalisierung.
13. EU-Händlerstatus; Länderauswahl.
14. „Zeitleiste“ in Beschreibung nur, wenn sie in 1.0.0 enthalten ist.
15. Google-Places-Attribution für Start-/Zielnamen.
