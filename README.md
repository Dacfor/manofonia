# Manofonia

Suona con le mani davanti alla webcam, applica effetti a un brano e registra il risultato nel browser.

Play music with your hands in front of a webcam, add effects to a track and record the performance in your browser.

[Italiano](#italiano) · [English](#english) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

![Manofonia: anteprima con mani simulate / preview with simulated hands](docs/media/demo.gif)

Demo con mani simulate, senza webcam. / Simulated hands, no webcam footage.

## Italiano

**Sperimentale.** Test automatici e prove con mani simulate, poche prove con webcam reale. Il funzionamento su telefono non è confermato.

### Avvio rapido

Su Windows o Linux usa [Git](https://git-scm.com/), [Node.js](https://nodejs.org/) 22.13+ o 24 con npm, una webcam e Chrome, Edge o Chromium aggiornato. La prima installazione richiede Internet.

```sh
git clone https://github.com/Dacfor/manofonia.git
cd manofonia
npm ci
npm run dev
```

Se PowerShell blocca `npm`, usa `npm.cmd ci` e `npm.cmd run dev`. Apri l’indirizzo **Local** indicato da Vite, di solito [localhost:5173](http://localhost:5173/), non il file HTML. Per le volte successive basta `npm run dev`; Ctrl+C ferma il server.

Parti a volume basso, premi **Inizia** e consenti la webcam. Mostra entrambi i palmi ben separati in buona luce. Se la GPU non rileva mani per 6 secondi, scegli **Prova CPU** sotto il video senza ricaricare il brano, oppure aggiungi `?cpu` all’indirizzo di avvio.

### Strumenti e comandi

In **Suona** scegli uno strumento con i tasti 1–5. Per il pinch unisci pollice e indice, poi separali per rilasciare la nota.

Le scorciatoie sono sospese nei campi di testo o numerici e nei menu; restano attive su caselle e cursori. Su un pulsante o una casella, Spazio attiva quel controllo.

| Tasto | Strumento | Gesto iniziale |
|---|---|---|
| 1 | Theremin | Alza la destra per salire di nota, la sinistra per aumentare il volume. |
| 2 | Fisarmonica | Scegli l’altezza e fai il pinch con la destra. Muovi la sinistra lateralmente per il mantice. |
| 3 | Aria-piano | Porta il palmo su un tasto e fai il pinch. Puoi suonare con entrambe le mani. |
| 4 | Chitarra | Scegli l’accordo con l’altezza della sinistra. Attraversa le corde con la destra, in su o in giù. |
| 5 | Batteria | Colpisci uno dei quattro pad verso il basso. Più veloce è il gesto, più forte è il colpo. |

- **Impara:** 18 lezioni guidate, tre per strumento e tre per gli effetti. Premi `?` per la guida ed `Esc` per chiuderla.
- **Brano:** apri un MP3 o WAV locale. Usa Spazio per avviare o fermare e `M` per silenziare. In **Effetti** alza la destra per aprire il filtro o la sinistra per il riverbero. Tieni entrambi i palmi aperti e fermi per un secondo per ascoltare l’originale.
- **Video:** `V` cambia stile, `R` avvia o termina la registrazione in 9:16 o 16:9. Scarica la clip (MP4 o WebM) prima di ricaricare. Cambiare scheda ferma la registrazione e silenzia l’audio.
- **Telefono:** ferma il server normale e avvia `npm run dev:phone` solo su una rete Wi-Fi fidata. Sul telefono nella stessa rete apri l’indirizzo completo **TELEFONO / PHONE**, incluso `https://` e porta, non HTTP o localhost. Il certificato è autofirmato: verifica l’IP del PC. Se il browser lo blocca, usa il PC.

### Usare Manofonia con FL Studio o un’altra DAW

L’uscita Web MIDI è sperimentale: testata solo con una porta simulata, non con FL Studio reale. Usa Chrome o Edge su localhost o HTTPS.

1. Crea una porta virtuale, per esempio `Manofonia` con [loopMIDI](https://www.tobias-erichsen.de/software/loopmidi.html) su Windows. Lascia loopMIDI aperto.
2. In FL Studio vai in [Options → MIDI Settings → Input](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/envsettings_midi.htm), seleziona la porta e premi **Enable**. Seleziona uno strumento nella DAW.
3. Sul palco apri **Uscita MIDI**, attivala, consenti l’accesso e scegli la stessa porta. Se senti due strumenti, silenzia il suono interno: la base resta udibile. Il MIDI invia comandi, non audio. Registra il sintetizzatore nella DAW, non nel video di Manofonia.

| Sorgente | Messaggi | Canale |
|---|---|---|
| Aria-piano | Note, velocity dalla rapidità del pinch | 1–16 a scelta |
| Fisarmonica | Melodia, basso e accordo; mantice su velocity e CC 11 | Scelto |
| Theremin | Nota singola: velocity dal volume della mano all’attacco, CC 11 per le variazioni continue. Pitch bend in glide libero (±2 semitoni sul synth) | Scelto |
| Chitarra | Sei note in ordine di pennata, velocity dalla forza | Scelto |
| Batteria | Cassa 36, rullante 38, charleston chiuso 42, clap 39 | 10 fisso |
| Effetti con brano in riproduzione | CC 20 filtro, 21 risonanza, 22 riverbero, 23 delay, 24 stutter, da assegnare nella DAW. Ogni CC vale 0 se l’effetto è spento o le mani escono dall’inquadratura | Scelto |

`M` silenzia anche il MIDI. **Ferma tutte le note** interrompe l’invio finché togli entrambe le mani dall’inquadratura. La porta scelta viene ricordata localmente, ma a ogni nuova sessione devi riattivare l’uscita.

### Come funziona e limiti

Ogni fotogramma della webcam passa a un Web Worker con MediaPipe Hand Landmarker, su GPU con ripiego su CPU. Le 21 articolazioni di ogni mano diventano segnali: posizione filtrata del palmo, pinch, dita alzate, apertura. Gli strumenti li traducono in suono con la Web Audio API e, se attivi l’uscita, in messaggi Web MIDI. La mappa delle cartelle è nelle [specifiche](docs/SPECIFICHE.md#9-tecnologia).

- Il tracking dipende da luce, webcam e scheda grafica. Sotto il video trovi FPS e latenza; se il tracking rallenta, l’app alleggerisce la grafica e lo segnala.
- Il formato della clip dipende dal browser: MP4 con H.264 e AAC dove disponibile, altrimenti MP4 con i codec scelti dal browser oppure WebM. Non tutti i lettori aprono queste varianti.
- I test automatici usano coordinate sintetiche e un browser simulato, senza webcam: verificano la logica, non la qualità del riconoscimento su mani reali.

```sh
npm run typecheck
npm test
npm run build
```

La CI esegue test e build su Node 22 e 24 a ogni push o pull request verso `main`.

### Privacy e contributi

La webcam serve al rilevamento anche con **Solo gesti**, che esclude l’immagine della camera dal video salvato. L’app non richiede account o microfono e non invia immagini, brani o registrazioni a servizi esterni. Modello MediaPipe e WASM sono serviti localmente. Se consentito, il browser ricorda impostazioni, tre preset e progressi in localStorage, non i file.

Per segnalare un problema o proporre modifiche, leggi la [guida ai contributi](CONTRIBUTING.md) e le [specifiche](docs/SPECIFICHE.md). Il codice originale è sotto [licenza MIT](LICENSE). Per MediaPipe consulta gli [avvisi di terze parti](public/THIRD_PARTY_NOTICES.txt) e la [licenza Apache 2.0](public/Apache-2.0.txt).

## English

**Experimental.** Tested with automated checks and simulated hands, with limited real webcam testing. Phone support is unconfirmed.

### Quick start

On Windows or Linux, use [Git](https://git-scm.com/), [Node.js](https://nodejs.org/) 22.13+ or 24 with npm, a webcam and a recent Chrome, Edge or Chromium browser. The initial installation needs internet access.

```sh
git clone https://github.com/Dacfor/manofonia.git
cd manofonia
npm ci
npm run dev
```

If PowerShell blocks `npm`, use `npm.cmd ci` and `npm.cmd run dev`. Open the **Local** URL printed by Vite, usually [localhost:5173](http://localhost:5173/), not the HTML file. Next time, just run `npm run dev`. Press Ctrl+C to stop the server.

Start at low volume, press **Start** and allow camera access. Show both palms apart in good light. If the GPU detects no hands for 6 seconds, select **Try CPU** below the video to keep your track loaded, or append `?cpu` to the startup URL.

### Instruments and controls

In **Perform**, press 1–5 to switch instruments. To pinch, touch your thumb and index finger together, then separate them to release the note.

Shortcuts pause while a text or number field or a menu has focus; they keep working on checkboxes and sliders. On a button or checkbox, Space activates that control.

| Key | Instrument | First gesture |
|---|---|---|
| 1 | Theremin | Raise your right hand for higher pitch and your left for more volume. |
| 2 | Accordion | Set pitch and pinch with your right hand. Move your left hand sideways for the bellows. |
| 3 | Air piano | Move your palm over a key and pinch. You can play with both hands. |
| 4 | Air guitar | Choose a chord with your left hand’s height. Strum up or down with your right. |
| 5 | Air drums | Strike down across one of four pads. Faster hits sound louder. |

- **Learn:** 18 guided lessons, three per instrument and three for effects. Press `?` for help and `Esc` to close it.
- **Track:** open a local MP3 or WAV. Press Space to play or stop and `M` to mute. In **Effects**, raise your right hand to open the filter or your left for reverb. Hold both palms open and still for one second to hear the original.
- **Video:** `V` cycles visual styles. Press `R` to start or stop recording in 9:16 or 16:9. Download the clip (MP4 or WebM) before reloading. Switching tabs stops recording and mutes audio.
- **Phone:** stop the regular server and run `npm run dev:phone` only on trusted Wi-Fi. On a phone on the same network, open the complete **TELEFONO / PHONE** URL including `https://` and port, not HTTP or localhost. The certificate is self-signed, so verify your computer’s IP address. If blocked, use the desktop browser.

### Using Manofonia with FL Studio or another DAW

Web MIDI output is experimental. It has only been tested with a simulated port, not with a real FL Studio session. Use Chrome or Edge on localhost or HTTPS.

1. Create a virtual port, for example `Manofonia` in [loopMIDI](https://www.tobias-erichsen.de/software/loopmidi.html) on Windows. Keep loopMIDI running.
2. In FL Studio, open [Options → MIDI Settings → Input](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/envsettings_midi.htm), select the port and click **Enable**. Select an instrument in your DAW.
3. On stage, expand **MIDI output**, switch it on, allow access and choose the same port. If you hear two instruments, mute the internal instrument. The backing track still plays. MIDI sends commands, not audio. Record the external synth in your DAW, not in Manofonia’s video.

| Source | Messages | Channel |
|---|---|---|
| Air piano | Notes, velocity from pinch speed | Select 1–16 |
| Accordion | Melody, bass and chord; bellows control velocity and CC 11 | Selected |
| Theremin | One note: velocity follows hand volume at note onset, then CC 11 tracks volume continuously. Pitch bend in free glide (set synth range to ±2 semitones) | Selected |
| Guitar | Six notes in strum order, velocity from stroke strength | Selected |
| Drums | Kick 36, snare 38, closed hi-hat 42, clap 39 | Always 10 |
| Effects during track playback | Map CC 20 filter, 21 resonance, 22 reverb, 23 delay and 24 stutter in your DAW. Each CC is 0 when its effect is off or both hands leave the frame | Selected |

`M` also mutes MIDI. **Stop all notes** suspends output until both hands leave the frame. The chosen port is remembered locally, but you must switch output on again for each new session.

### How it works and limits

Each webcam frame goes to a Web Worker running MediaPipe Hand Landmarker on the GPU, with a CPU fallback. The 21 joints of each hand become signals: filtered palm position, pinch, raised fingers and openness. Instruments turn them into sound with the Web Audio API and, if you switch the output on, into Web MIDI messages. The folder map is in the [specification](docs/SPECIFICHE.md#9-tecnologia).

- Tracking depends on light, webcam and graphics hardware. FPS and latency are shown below the video; when tracking slows down, the app lightens the visuals and tells you.
- The clip format depends on the browser: MP4 with H.264 and AAC where available, otherwise MP4 with the browser’s own codecs or WebM. Not every player opens those variants.
- Automated tests use synthetic coordinates and a simulated browser, with no webcam: they check the logic, not recognition quality on real hands.

```sh
npm run typecheck
npm test
npm run build
```

CI runs the tests and the build on Node 22 and 24 for every push or pull request to `main`.

### Privacy and contributions

Tracking requires a webcam even in **Gestures only**, which excludes the camera image from the saved video. The app needs no account or microphone and does not upload frames, tracks or recordings to external services. The MediaPipe model and WASM are served locally. When allowed, the browser remembers settings, three presets and lesson progress in localStorage, not your files.

See the [contribution guide](CONTRIBUTING.md) to report problems or propose changes. The [technical specification](docs/SPECIFICHE.md) is in Italian. Original code is [MIT licensed](LICENSE). For MediaPipe see the [third-party notices](public/THIRD_PARTY_NOTICES.txt) and [Apache 2.0 license](public/Apache-2.0.txt).
