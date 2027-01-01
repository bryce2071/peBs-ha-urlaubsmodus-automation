# Entwicklungsnotiz

## Thema → Datei

| Thema | Datei |
|---|---|
| Karte (Kopf, Reiseplan, Formular, Checkliste, Packliste, Ersparnis, Info, Auswertung) | `peBs-urlaubsmodus.js` |
| Knopf „Wir fahren jetzt los“ (Prüfung vor der Abfahrt) | `peBs-urlaubsmodus-los.js` |
| Punkte ändern, löschen, zurückholen | `peBs-urlaubsmodus-aendern.js` |
| Stile | `peBs-urlaubsmodus-stil.js` |
| Baustein „Weitergeben“ (Claude fragen, Antworten, Teilen) | `peBs-urlaubsmodus-weitergeben.js` |
| Gemeinsame peBs-Bausteine (Position halten, Aktualisieren-Knopf, ✕ zum Leeren, `pebsStand`) | `peBs-urlaubsmodus-bausteine.js` |
| Gemeinsame peBs-Bausteine `PebsKlappen`, `PebsLeiste` (ab 1.5.0) | `peBs-urlaubsmodus-leiste.js` |

## Stand

- Die Karte läuft beim Nutzer aus `www/peBs-urlaubsmodus/` als Dashboard-Ressource. Vor Änderungen immer die Datei aus
  Home Assistant als Grundlage nehmen, nicht blind diese hier.
- Ablauf, Ankunft, Wache und Licht-Simulation sind Automationen mit Helfern „peBs Urlaub …“ in Home Assistant.
- Abgehakt wird in einem input_text (Kürzel mit Komma, höchstens 255 Zeichen).
- Ersparnis = Heizstrom je Gradtag (14 Tage) × Absenkung × Tage mit Absenkung × Strompreis.
- Batterien = mittlerer Verbrauch der letzten 21 Tage bis zur Rückkehr hochgerechnet; Sprünge nach oben zählen nicht.
- Termine: mehrtägige Einträge und Titel mit 4 oder mehr Wiederholungen bleiben weg.

## Ab 1.1.0

- **Mehrere Dateien:** Die Karte importiert Stile und Bausteine mit `?v=`. Bei Änderungen `VERSION`, `?v=` der Dashboard-Ressource
  und, wenn die Bausteine sich ändern, `?v=` in der import-Zeile erhöhen. Bausteine unverändert aus anderen peBs-Karten nehmen.
- **Aktualisieren:** `aktualisieren()` ruft erst `homeassistant.update_entity` für alle Kalender auf, dann `holen()`.
  `_stand` (Zeile „Zuletzt aktualisiert“) ändert sich nur, wenn alle Kalender geantwortet haben. Ohne Knopf alle 10 Minuten.
- **Packliste:** `packliste` in der Kartenkonfiguration, je Bereich `id`, `name`, `icon`, `punkte` (`k` eindeutiges kurzes
  Kürzel, `t` Text, `u` Zusatz, `frei` freiwillig, `live` = `entity`/`attribut`/`nur` für Warnungen aus einem Sensor).
  `{tage}` wird zur Reisedauer. Abgehakt in `entitaeten.eingepackt` (eigener input_text, 255 Zeichen).
- **Eigene Punkte:** `entitaeten.eigene_punkte` = lokale To-do-Liste, live über `todo/item/subscribe`. Die Beschreibung trägt
  „Bereich:“, „Gilt: jede Reise / nur diese Reise“, „Angelegt:“, „Bisher: x von n Reisen abgehakt“. Unbekannter Bereich →
  „Eigene Punkte“. `vergessen` = nach der Rückkehr unter „Hat beim Packen etwas gefehlt?“ eingetragen.
- **Neue Reise** (`neueReise`): einmalige Punkte löschen, übrige wieder öffnen und „Bisher“ hochzählen.
- **Auswerten:** Liste lesen. Oft abgehakte eigene Punkte und Punkte aus `vergessen` dem Nutzer als feste Punkte vorschlagen,
  nie abgehakte zum Löschen. Nichts ohne sein Ja ändern.
- Während im Feld „Hinzufügen“ getippt wird, zeichnet `setze` diesen Teil nicht neu (Tastatur bliebe sonst nicht offen).

## Ab 1.2.0

- **Etappen:** `entitaeten.etappen` = lokale To-do-Liste. Titel = Ort, Fälligkeit = Ankunft, Beschreibung „Weiterfahrt:
  JJJJ-MM-TT“, „Notiz:“, beim Hauptziel „Art: Reiseziel“ (nur mit Datum angelegt). `plan()` sortiert nach Datum, Orte ohne Datum
  bleiben hinter ihrem Vorgänger. Beim Speichern erst alle neu anlegen, dann die alten löschen. `zwischenziele` (input_text)
  bekommt weiter die Orte als Text und dient nur noch als Rückfall.
- **Auswertung durch Claude:** Knopf → `auswerten()` → Dienst `pebs_assistent.frage` (`wann: sofort`, `herkunft` = `QUELLE`).
  Claude läuft über die Aufgabe des peBs Assistenten, liest nur und sieht nur `kontext()` (höchstens 3800 Zeichen, der
  Assistent schneidet bei 4000 ab; die Frage darf 1000 haben). Nach der Reise kommt `ablauf()` aus dem Verlauf dazu.
  Die Antwort zeigt der Baustein „Weitergeben“. Orange Zahl in Menü und Tab macht peBs Menü-Zahlen von selbst über `pfad`.
- **Vorschläge:** Zeilen „NEU (Bereich): Punkt“ und „WEG: Punkt“ in der Antwort werden Knöpfe „Übernehmen“. Nichts ohne Tipp.
- Auswerten geht vor, während und bis 60 Tage nach der Reise, solange keine neue geplant ist (dann sind die Häkchen weg).
- **`vorlauf`** (Tage) an einem Packlisten-Punkt: gelber Hinweis, wenn die Abfahrt näher ist.

- **Ab 1.2.1 `monate`** (Liste 1–12) an einem Packlisten-Punkt: erscheint nur, wenn die Reise in einen dieser Monate fällt
  (Winterausrüstung). Die Frage vor der Abfahrt verlangt immer Wetter, Maut, Fahrzeiten und späte Hotelankunft – Wunsch des
  Nutzers, solche Hinweise bei jeder Reise zu bekommen. Allgemeines gehört fest in die Packliste, Einmaliges in „nur diese Reise“.

## Ab 1.3.0: Knopf „Wir fahren jetzt los“

- Eigene Datei `peBs-urlaubsmodus-los.js` (`losTeil`, an den Prototyp angehängt); bei Änderungen `?v=` in der import-Zeile erhöhen.
- Merkmale an Punkten in `gruppen()`: `auto` = Sensoren bestätigen den Punkt vollständig (Fenster, Garagentor, Haustür), wird
  abgehakt, wenn mindestens eine `live`-Zeile „gut“ und keine „rot“ ist; `pruef` = meldet der Sensor „rot“, zählt der Punkt auch dann, wenn er abgehakt ist.
- Ab 1.3.1 (Wunsch des Nutzers): Fenstersensoren ohne Antwort halten nicht auf. „Alle bis auf n sind zu“ wird abgehakt, die nicht
  prüfbaren Fenster stehen gelb mit Namen daneben. Antwortet kein einziger, wird nicht abgehakt. Batteriepunkte (`batt`) sind in
  der Prüfung nur Info und zählen nicht mit. Ein Ladeziel über 80 % ist nur ein gelber Hinweis, kein „Stopp“.
- Beim Drücken werden Häkchen zurückgenommen, denen ein Sensor widerspricht. Solange die Prüfung offen ist, läuft sie live mit.
- „Losfahren“ setzt die Abfahrt auf jetzt, wenn sie noch in der Zukunft liegt (damit startet die Automation „Ablauf“), und legt
  das Kürzel `los` in „Erledigt“ ab. Der Knopf ist bis 6 Stunden nach der Abfahrt da, solange `los` fehlt.
- Die Karte schaltet Schloss und Garagentor nicht, sie prüft nur.
- Ab 1.3.2 (Wunsch des Nutzers): Überschrift der Packliste heißt „Packliste für den Urlaub:“ (mit Doppelpunkt).

## Ab 1.4.0: Punkte ändern und löschen

- Datei `peBs-urlaubsmodus-aendern.js` (`aendernTeil`, an den Prototyp angehängt). Stift an jedem Punkt, Eingabe in `this._ed`.
- Eigene Punkte: `update_item`/`remove_item` direkt. Feste Punkte: Eintrag in `entitaeten.angepasst` (lokale To-do-Liste),
  Titel = Text, Beschreibung „Kürzel: pack/… oder liste/…“, „Art: geändert/gelöscht“, „Text: wie Original“ (nur der Zusatz ist
  anders), „Zusatz:“, „Gilt:“. Original in Code bzw. Kartenkonfiguration bleibt; Zurückholen = Eintrag löschen.
- **Kürzel fester Punkte nie umbenennen oder neu vergeben**, sonst hängen Änderungen am falschen Punkt.
- `einmal` (Mülltonnen, Termine, Batterien): Änderung gilt nur für diese Reise, `neueReise` räumt sie weg.
- `{tage}` bleibt erhalten: Beim Speichern wird die Zahl der Reisetage vor „Tag…“ wieder zum Platzhalter (nur wenn das Original ihn hat).
- `anpassen()` läuft vor `mitEigenen()`; Prüfung vor der Abfahrt, Zahlen und `kontext()` sehen deshalb nur, was übrig ist.
  Dauerhaft Gelöschtes steht im `kontext()`, damit Claude es nicht wieder vorschlägt.
- In der Prüfung „Wir fahren jetzt los“ gibt es keinen Stift (dritter Parameter von `punkt()`).

## Nächster Schritt: Integration

- Helfer und Automationen nach `custom_components/` übernehmen, Entitäten über die Einrichtung wählen lassen.
- Merkwerte (Sollwerte, Schalter) müssen Neustarts überstehen; jeder Schritt läuft nur einmal und wird wiederholt, wenn die
  Wärmepumpe ihn nicht übernommen hat.
- Übrige gemeinsame peBs-Bausteine (Speichern) und orange Menü-Zahl für die Listen ergänzen.
- Erst umstellen, wenn kein Urlaub läuft. Dann die alten Automationen abschalten, sonst steuern zwei.

## Veröffentlichung: Lizenz, Haftungsausschluss, keine echten Daten

Das Repo ist öffentlich. Keine Namen, Orte, Termine, Kalender- oder Entitätskennungen des Nutzers ablegen.

## Ab 1.4.1 (30.12.2026)

- Auswahl „Unterwegs mit“ (`select name="fahrzeug"`, Optionen des input_select) ist von A bis Z sortiert – Regel für alle
  peBs-Karten. Die Karte hat sonst keine Namenslisten, deshalb ohne den Baustein `PebsAz`; neue Namenslisten ebenso
  sortieren (deutsch, Groß/klein egal, Zahlen nach Wert). Nur `peBs-urlaubsmodus.js` und `?v=` der Dashboard-Ressource
  geändert.

## Ab 1.5.0 (1.1.2027): Fragezeichen über der Karte

- Regel des Nutzers für alle peBs-Karten (30.12.2026): Erklärungen nur hinter einem Fragezeichen rechts über der Karte.
- `PebsKlappen` und `PebsLeiste` (unverändert aus peBs Familienaufgaben 1.25.0) stehen in der neuen Datei
  `peBs-urlaubsmodus-leiste.js` (import mit `?v=1.5.0`). `PebsKlappen.anbinden(r)` in `bauen()`; der eigene Pfeil an
  `summary` im Stil ist weg (Stil `?v=1.5.0`).
- Den Kasten „So funktioniert's“ (`data-t="hilfe"`) gibt es nicht mehr. `zeichnen()` ruft am Ende `plZeichnen()`:
  „Zu dieser Karte“ = `hilfeKarte()`, „Allgemein“ = `hilfeAllgemein()`. Beide liefern Absätze `<p><b>Titel:</b> Text</p>`,
  `hilfeZeilen` macht daraus je eine aufklappbare Zeile (Schlüssel `hk0…`/`ha0…` in `this.auf`). Neue Erklärungen als
  solchen Absatz in `hilfeKarte()` ergänzen.
- Version in der Kopfzeile der Erklärungen (`pebsVersion`). Eigene Einstellungen hat die Karte nicht;
  `pebsEinstellungenPlatz()` für die Schalter von „peBs Menü-Zahlen“.
- „Was ist das und wozu?“ an einzelnen Punkten bleibt am Punkt.
- Geprüft am 1.1.2027 im Test-Browser (echtes Chrome, erfundene Reise, 420 px): Zeile, beide Abschnitte, Aufgeklapptes
  bleibt nach dem Neuzeichnen offen. Nicht geprüft: echtes Home Assistant.

## Ab 1.6.0: Felder im Karten-Editor

- Wunsch des Nutzers (1.1.2027): alles im gewohnten Editor von Home Assistant in Feldern ändern, nie nur im Code.
- Datei `peBs-urlaubsmodus-felder.js`: gemeinsamer Baustein `PebsFelder`, `urlaubFelder()` für `getConfigForm()`, `packAusFeldern`. Jede neue Einstellung dort eintragen. Keine Listen in Listen.
- Die Packliste steht im Dashboard jetzt flach: `packbereiche` (`name`, `icon`, `id`) und `packpunkte` (`t`, `bereich` = Name des
  Bereichs, `u`, `frei`, `monate` als Text, `vorlauf`, `live_entity`/`live_attribut`/`live_nur`, `k`). `packAusFeldern` baut daraus
  `packliste`; die alte Schreibweise gilt weiter. Punkte ohne `k` bekommen ihr Kürzel aus dem Text.
