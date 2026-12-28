# Entwicklungsnotiz

## Thema → Datei

| Thema | Datei |
|---|---|
| Karte (Kopf, Formular, Checkliste, Packliste, Ersparnis, Info) | `peBs-urlaubsmodus.js` |
| Gemeinsame peBs-Bausteine (Position halten, Aktualisieren-Knopf, `pebsStand`) | `peBs-urlaubsmodus-bausteine.js` |

## Stand

- Die Karte läuft beim Nutzer aus `www/peBs-urlaubsmodus/` als Dashboard-Ressource. Vor Änderungen immer die Datei aus
  Home Assistant als Grundlage nehmen, nicht blind diese hier.
- Ablauf, Ankunft, Wache und Licht-Simulation sind Automationen mit Helfern „peBs Urlaub …“ in Home Assistant.
- Abgehakt wird in einem input_text (Kürzel mit Komma, höchstens 255 Zeichen).
- Ersparnis = Heizstrom je Gradtag (14 Tage) × Absenkung × Tage mit Absenkung × Strompreis.
- Batterien = mittlerer Verbrauch der letzten 21 Tage bis zur Rückkehr hochgerechnet; Sprünge nach oben zählen nicht.
- Termine: mehrtägige Einträge und Titel mit 4 oder mehr Wiederholungen bleiben weg.

## Ab 1.1.0

- **Zwei Dateien:** Die Karte importiert die Bausteine mit `?v=`. Bei Änderungen `VERSION`, `?v=` der Dashboard-Ressource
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

## Nächster Schritt: Integration

- Helfer und Automationen nach `custom_components/` übernehmen, Entitäten über die Einrichtung wählen lassen.
- Merkwerte (Sollwerte, Schalter) müssen Neustarts überstehen; jeder Schritt läuft nur einmal und wird wiederholt, wenn die
  Wärmepumpe ihn nicht übernommen hat.
- Übrige gemeinsame peBs-Bausteine (✕ zum Leeren, Speichern, Weitergeben) und orange Menü-Zahl ergänzen.
- Erst umstellen, wenn kein Urlaub läuft. Dann die alten Automationen abschalten, sonst steuern zwei.

## Veröffentlichung: Lizenz, Haftungsausschluss, keine echten Daten

Das Repo ist öffentlich. Keine Namen, Orte, Termine, Kalender- oder Entitätskennungen des Nutzers ablegen.
