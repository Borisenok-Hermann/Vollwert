# Vitamika

Ernährungstagebuch als Web-App: Essen eintragen, Vitamine und Mineralstoffe mit dem Tagesbedarf vergleichen, Blutwerte im Verlauf sehen.

- 7.140 Lebensmittel aus dem Bundeslebensmittelschlüssel 4.0
- Lexikon zu Vitaminen, Mineralstoffen, Blutwerten und Begriffen
- 294 Gerichte aus Kasachstan, Russland, China und vielen anderen Ländern, auch auf Russisch auffindbar
- Barcode-Scanner mit Produktdaten von Open Food Facts
- Laborbefund auch als PDF, Vitaminpackung und Nährwerttabelle scannen, die Texterkennung läuft auf dem Gerät
- 41 Blutwerte mit Einordnung, Verlauf und Umrechnung der Einheiten
- Tagesbedarf nach 8 Ländern und Regionen umschaltbar, mit Vergleich je Nährstoff
- Mehrere Profile mit getrennten Daten, Mahlzeiten lassen sich für andere mit eintragen
- Profile auf Wunsch nur mit Werten, ohne Ernährungstipps
- Glas-Design, hell und dunkel
- Withings-Uhr über eine eigene Zwischenstation, ausgeblendet, bis sie eingerichtet ist, siehe `withings/ANLEITUNG.md`
- Tabletten und Präparate zum Abhaken, Trinken, Gewicht, Blutdruck und ein Bericht für die Praxis
- Läuft offline und als App auf dem Home-Bildschirm
- Ohne Konto: Alle Einträge bleiben auf dem Gerät

**Öffnen:** https://borisenok-hermann.github.io/Vollwert/

Die App stellt keine Diagnose und ersetzt keinen ärztlichen Rat.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seite und Aussehen |
| `app.js` | Funktionen |
| `wissen.js` | Tagesbedarf, Blutwerte, Schnellauswahl, Quellen |
| `scan.js` | Texterkennung und Auswertung der Fotos |
| `lebensmittel.csv` | Nährwerte je 100 g |

Kein Build-Schritt.

## Update veröffentlichen

1. In `index.html` bei allen drei Skripten die Nummer hinter `?v=` erhöhen.
2. In `version.json` dieselbe Nummer und unter `neu` einen kurzen Satz eintragen.
3. Bei neuen Lebensmitteln oder neuer Texterkennung in `sw.js` den Namen `vollwert-v1` hochzählen.
4. Pushen. Die App holt sich das Update beim nächsten Öffnen selbst.

## Rechte

© 2026 Dennis Hermann. Alle Rechte vorbehalten, siehe [`LICENSE`](LICENSE). Nährwerte, Schriften und Scanner-Bibliothek haben eigene Lizenzen, die dort stehen.

## Sprachen

Deutsch, Englisch und Russisch. Bearbeitet werden nur `app.js`, `scan.js`, `wissen.js` und `lexikon.js`; die Fassungen `*.en.js` und `*.ru.js` sowie `namen-*.csv` baut `uebersetzung/bau.js` daraus.
