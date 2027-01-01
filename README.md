# peBs Urlaubsmodus

Urlaub in Home Assistant planen: Abfahrt, Rückkehr und Ziel eintragen, Checkliste abhaken, den Rest regelt das Haus.

> **Stand:** Noch keine installierbare Integration. Bisher liegt hier nur die Karte `custom:pebs-urlaubsmodus` (1.5.0, sieben Dateien).
> Sie braucht Helfer und Automationen, die noch nicht im Repo sind.

## Was die Karte zeigt

- Abfahrt, Rückkehr, Ziel und Länder
- Reiseplan mit beliebig vielen Zwischenzielen, je mit Ankunft, Weiterfahrt und Notiz
- Knopf „Wir fahren jetzt los“: prüft Fenster, Tor und Tür, hakt Bestätigtes ab und zeigt, was noch offen ist
- Auswertung durch Claude auf Knopfdruck (braucht den peBs Assistenten)
- Checkliste: Haus, Müll, Aquarium, Reise (Vignette und Maut je Land), Batterien, Termine und Lieferungen
- Packliste mit frei wählbaren Bereichen, Mengen passend zur Reisedauer
- Eigene Punkte in jedem Bereich, für jede Reise oder nur für diese
- Jeder Punkt lässt sich ändern und löschen, Gelöschtes zurückholen
- Aktualisieren-Knopf mit Zeitpunkt der letzten Prüfung
- Heizung im Urlaub mit geschätzter Ersparnis
- Was während des Urlaubs automatisch passiert, als reine Info
- Kurze Liste für die Rückkehr

Alle Entitäten, Kalender und Batterien stehen in der Kartenkonfiguration.

## Haftungsausschluss

Privates Hobbyprojekt, kostenlos und ohne Gewähr, Nutzung auf eigene Gefahr. Die zugehörigen Automationen steuern Heizung,
Warmwasser, Türschloss und Licht. Angaben zu Vignette und Maut vor der Fahrt an offizieller Stelle prüfen.

*Private hobby project, provided free of charge and without warranty. Use at your own risk.*
