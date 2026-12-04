# Merry Quizmas

Ein Weihnachts-Quizrennen für die Klasse: Bis zu 8 Teams fahren mit Rentier-Schlitten vom Nordpol zu den Weihnachtsbäumen.

## Regeln
- Für jede richtige Antwort fährt der Schlitten ein Feld weiter.
- Über einen Berg kommt ein Team erst mit 2 richtigen Antworten.
- Nach 2 oder 3 falschen Antworten (einstellbar) geht es ein Feld zurück.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | Aufbau der Seite und Grafiken (SVG) |
| `css/style.css` | Farben, Layout, Animationen |
| `js/fragen.js` | Beispielfragen (Format: `Frage \| richtig \| falsch \| falsch \| falsch`) |
| `js/app.js` | Spiellogik, Bibliothek, Claude-Fragengenerator |

## Veröffentlichen mit GitHub Pages
Settings → Pages → „Deploy from a branch“ → `main` / `(root)`.

Die Quiz-Bibliothek wird im Browser gespeichert (localStorage). Über „Exportieren“ und „Importieren“ lassen sich die Quizze auf andere Geräte übertragen.
