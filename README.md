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

Le scorciatoie sono sospese nei campi e nei menu. Su un pulsante, Spazio attiva quel pulsante.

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

Shortcuts pause while a field or menu has focus. On a button, Space activates that button.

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

### Privacy and contributions

Tracking requires a webcam even in **Gestures only**, which excludes the camera image from the saved video. The app needs no account or microphone and does not upload frames, tracks or recordings to external services. The MediaPipe model and WASM are served locally. When allowed, the browser remembers settings, three presets and lesson progress in localStorage, not your files.

See the [contribution guide](CONTRIBUTING.md) to report problems or propose changes. The [technical specification](docs/SPECIFICHE.md) is in Italian. Original code is [MIT licensed](LICENSE). For MediaPipe see the [third-party notices](public/THIRD_PARTY_NOTICES.txt) and [Apache 2.0 license](public/Apache-2.0.txt).
