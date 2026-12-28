# Entwicklungsnotiz

## Thema → Datei

| Thema | Datei |
|---|---|
| Karte (Kopf, Formular, Checkliste, Ersparnis, Info) | `peBs-urlaubsmodus.js` |

## Stand

- Die Karte läuft beim Nutzer aus `www/peBs-urlaubsmodus/` als Dashboard-Ressource. Vor Änderungen immer die Datei aus
  Home Assistant als Grundlage nehmen, nicht blind diese hier.
- Ablauf, Ankunft, Wache und Licht-Simulation sind Automationen mit Helfern „peBs Urlaub …“ in Home Assistant.
- Abgehakt wird in einem input_text (Kürzel mit Komma, höchstens 255 Zeichen).
- Ersparnis = Heizstrom je Gradtag (14 Tage) × Absenkung × Tage mit Absenkung × Strompreis.
- Batterien = mittlerer Verbrauch der letzten 21 Tage bis zur Rückkehr hochgerechnet; Sprünge nach oben zählen nicht.
- Termine: mehrtägige Einträge und Titel mit 4 oder mehr Wiederholungen bleiben weg.

## Nächster Schritt: Integration

- Helfer und Automationen nach `custom_components/` übernehmen, Entitäten über die Einrichtung wählen lassen.
- Merkwerte (Sollwerte, Schalter) müssen Neustarts überstehen; jeder Schritt läuft nur einmal und wird wiederholt, wenn die
  Wärmepumpe ihn nicht übernommen hat.
- Gemeinsame peBs-Bausteine (Position halten, ✕ zum Leeren, Speichern, Weitergeben) und orange Menü-Zahl ergänzen.
- Erst umstellen, wenn kein Urlaub läuft. Dann die alten Automationen abschalten, sonst steuern zwei.

## Veröffentlichung: Lizenz, Haftungsausschluss, keine echten Daten

Das Repo ist öffentlich. Keine Namen, Orte, Termine, Kalender- oder Entitätskennungen des Nutzers ablegen.
