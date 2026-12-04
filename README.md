# Merry Quizmas

Ein Weihnachts-Quizrennen für die Klasse: Bis zu 8 Teams fahren mit Rentier-Schlitten vom Nordpol zu den Weihnachtsbäumen.

## Regeln
- Für jede richtige Antwort fährt der Schlitten ein Feld weiter.
- Über einen Berg kommt ein Team erst mit 2 richtigen Antworten.
- Nach 2 oder 3 falschen Antworten (einstellbar) geht es ein Feld zurück.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | Lehrer-Ansicht für den Beamer: Rennbahn, Fragen, QR-Code |
| `mitspielen.html` | Schüler-Ansicht fürs Handy: anmelden, Farbe wählen, antworten |
| `css/style.css` | Farben, Layout, Animationen |
| `css/schueler.css` | Zusätzliche Gestaltung der Handy-Ansicht |
| `js/fragen.js` | Beispielfragen (Format: `Frage \| richtig \| falsch \| falsch \| falsch`) |
| `js/app.js` | Spiellogik, Bibliothek, Claude-Fragengenerator, Handy-Anmeldung |
| `js/schueler.js` | Logik der Handy-Ansicht |
| `js/vendor/peerjs.min.js` | PeerJS 1.5.4 (MIT) – Verbindung Lehrer-PC ↔ Handys |
| `js/vendor/qrcode.js` | qrcode-generator 1.4.4 (MIT) – QR-Code |

## Veröffentlichen mit GitHub Pages
Settings → Pages → „Deploy from a branch“ → `main` / `(root)`.

Die Quiz-Bibliothek wird im Browser gespeichert (localStorage). Über „Exportieren“ und „Importieren“ lassen sich die Quizze auf andere Geräte übertragen.

## Handy-Anmeldung
Der Lehrer-PC öffnet einen Raum mit einem 5-stelligen Code. Die Handys verbinden sich direkt mit dem Lehrer-PC (WebRTC über den kostenlosen PeerJS-Server). Lehrer-PC und Handys brauchen Internet. Der Lehrer-PC muss während des Spiels geöffnet bleiben.
