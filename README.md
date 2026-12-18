# Quizraster

Quizshow für Streams. Der Spielleiter erstellt einen Raum, die Mitspieler treten mit einem Link bei, buzzern im Browser und schicken ihre Kamera mit. Alles zusammen läuft als fertige 1920×1080-Ausgabe in OBS. Es gibt keine Anmeldung und keinen Server, den du betreiben musst. Gesprochen wird nebenbei über Discord.

## Die drei Links eines Raums

| Link | Wer | Wofür |
|---|---|---|
| **Steuerung** (`#host-CODE`) | Spielleiter | Felder öffnen, richtig/falsch werten, Punkte, Einstellungen. Wird nicht gestreamt. |
| **Stream-Ausgabe** (`#stage-CODE`) | alle, die streamen | Als Browserquelle in OBS: Board, Host-Kamera, Teilnehmer-Kameras, Punkte, Sounds. |
| **Mitspielen** (`#join-CODE`) | Mitspieler | Name, Avatar, Buzzer und eigene Kamera. |

Beide Links lassen sich in der Steuerung oben mit einem Klick kopieren.

## Ablauf

1. Auf der Startseite einen Spielmodus wählen: **Quiz-Board** (eigene Boards mit Kategorien) oder **Buzzer-Runde** (freie Fragen, ohne Board).
2. Den Raum erstellen und den Mitspiel-Link in den Discord schicken.
3. Den Stream-Link in OBS als Browserquelle einfügen (siehe unten).
4. Die Mitspieler geben einen Namen ein, wählen ein Emoji oder laden ein Profilbild hoch und schalten ihre Kamera ein.

## OBS: Stream-Ausgabe einbinden (Host und streamende Teilnehmer)

1. **Quellen → + → Browser**
2. Den Stream-Link als URL einfügen, Breite **1920**, Höhe **1080**
3. **„Audio über OBS steuern“** anhaken, dann kommen die Buzzer-Sounds als eigene Audioquelle in OBS an
4. Die Quelle auf die Szene ziehen, fertig

Streamende Teilnehmer machen genau dasselbe mit demselben Link. Jede Stream-Ausgabe ist eigenständig, also kann jeder die Show in seinem eigenen Stream zeigen.

## OBS Virtual Camera: die eigene Kamera aus OBS schicken

Für alle, die ihre Kamera schon in OBS eingerichtet haben (Zuschnitt, Filter, Greenscreen):

1. Unten rechts bei **Steuerung** auf **„Virtuelle Kamera starten“** klicken.
   Das Zahnrad daneben legt fest, was gesendet wird. Am besten **Quelle** und dort die Kamera-Quelle wählen, dann geht nur die Kamera raus und nicht die ganze Szene.
2. Im Mitspiel-Link unter **Kamera** den Eintrag **„OBS Virtual Camera“** auswählen.
3. Mit den Reglern Zoom und Ausschnitt einstellen. Der Ausschnitt wird für alle Stream-Ausgaben übernommen.

macOS: Beim ersten Start fragt das System nach einer Erlaubnis für die Kameraerweiterung. Wo man sie freigibt, hängt von der Version ab: unter macOS 13/14 bei **Datenschutz & Sicherheit**, unter macOS 15 bei **Allgemein → Anmeldeobjekte & Erweiterungen → Kameraerweiterungen**.

Wer nicht streamt, wählt einfach die normale Webcam aus.

Eine ausführlichere Anleitung steht in der App unter **„Kamera einrichten“**.

## Lokal testen

Kameras im Browser funktionieren nur über `https://` oder über `localhost`. Lokal kann also nur derselbe Rechner seine Kamera schicken; Handys im WLAN können buzzern, aber keine Kamera senden. Für echte Runden mit Freunden die Seite online stellen.

```
cd quizraster
python3 -m http.server 8080
```

Danach `http://localhost:8080` öffnen. Mehrere Mitspieler lassen sich in weiteren Browserfenstern simulieren; für jeden ein privates Fenster nehmen, weil das Profil im Browser gespeichert wird.

## Online stellen mit GitHub Pages (kostenlos)

1. Auf github.com ein neues **Public** Repository anlegen, z. B. `quizraster`.
2. **uploading an existing file** wählen und alle Dateien und Ordner hineinziehen (`index.html`, `app.js`, `style.css`, `config.js`, `.nojekyll`, `vendor/`, `fonts/`), dann **Commit changes**.
3. **Settings → Pages**: Branch `main` und `/ (root)` wählen, **Save**.
4. Nach ein bis zwei Minuten läuft die Seite unter `https://DEIN-NAME.github.io/quizraster/` mit https, und damit funktionieren die Kameras für alle.

## Technik und Grenzen

- **Verbindung:** WebRTC über PeerJS. Die Steuerung ist die Zentrale; Spielstand, Boards und Bilder bleiben im Browser des Spielleiters (IndexedDB). Für den Verbindungsaufbau wird der kostenlose öffentliche PeerJS-Server benutzt, der keine Garantie gibt. Ein eigener lässt sich in `config.js` eintragen.
- **Kameras:** 1280×720, 30 fps, bis 2,5 Mbit/s. Jede Kamera wird direkt an jede offene Stream-Ausgabe geschickt. Bei 6 Mitspielern und 2 streamenden Leuten sendet jeder Mitspieler also 2 Streams (ca. 5 Mbit/s Upload). Bei vielen Stream-Ausgaben wird das schnell zu viel.
- **Netzwerke:** Hinter strengen Firmen- oder Mobilfunknetzen kommt manchmal keine direkte Verbindung zustande. Dann braucht es einen TURN-Server, der in `config.js` unter `iceServers` eingetragen werden kann.
- **Kein Ton über die App:** Gesprochen wird über Discord, die App überträgt nur Bild.

## Rechtliches

- Schrift: Inter Tight (SIL Open Font License, liegt in `fonts/`), auch kommerziell frei nutzbar.
- „Jeopardy!“ ist eine eingetragene Marke von Sony. Den Namen deshalb nicht für das Produkt oder in der Werbung benutzen.
- Impressum und Datenschutz in der App sind Vorlagen mit Platzhaltern. Vor einer öffentlichen Nutzung ausfüllen.
