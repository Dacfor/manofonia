# Manofonia

## Italiano

Theremin ed effetti a gesti, in locale. Nessun account nell’app, nessun upload, nessun microfono. Il progetto è privato: per clonarlo occorre accesso al repository. Se hai già i file, apri un terminale nella cartella con `package.json` e salta le prime due righe.

### Avvio

Installa [Node.js](https://nodejs.org/) 22.13+ o 24 LTS con npm e [Git](https://git-scm.com/). Usa Chrome, Edge o Chromium aggiornato. Per la prima installazione serve Internet.

Windows (Prompt dei comandi, cmd.exe):

```bat
git clone https://github.com/Dacfor/manofonia.git
cd manofonia
npm ci
npm run dev
```

Linux (terminale):

```sh
git clone https://github.com/Dacfor/manofonia.git
cd manofonia
npm ci
npm run dev
```

Apri [localhost:5173](http://localhost:5173/) o l’indirizzo Local indicato da Vite. Non aprire index.html direttamente. In seguito basta `npm run dev`. Ctrl+C arresta il server locale.

### Prova dal telefono

Computer e telefono sulla stessa rete Wi-Fi: esegui `npm run dev:phone`, consenti l’accesso alla rete privata se Windows lo chiede e apri sul telefono l’indirizzo `https://…:5173` indicato come Network. Il certificato è autofirmato: accetta l’avviso solo per questo indirizzo del tuo computer. Ferma il server con Ctrl+C a fine prova.

### Prova con webcam e altoparlanti

1. Parti a volume basso. Scegli la camera e premi **Inizia**. Consenti l’accesso. Se il browser nasconde i nomi, entra con quella predefinita, esci dal palco e scegli dall’elenco aggiornato.
2. Con luce frontale mostra entrambi i palmi, separati, a metà altezza. Sul video a specchio la tua destra deve avere il punto arancione, la sinistra quello verde. La prima nota dovrebbe arrivare entro un minuto.
3. Alza la destra: il suono sale. Alza la sinistra: aumenta il volume. Per invertire i ruoli seleziona la modalità mancino. Con **Calibra area** muovi entrambe le mani insieme dal basso verso l’alto per cinque secondi. Durante la calibrazione non si suona.
4. Prova glide continuo e scale con diverse tonalità. Tieni la mano ferma vicino a un cambio di nota: non deve oscillare tra due note. Controlla anche **M**, il pulsante di silenziamento, il volume generale e il cambio lingua. Cambiando scheda l’audio viene silenziato: premi M per riprendere.
5. Per cinque minuti nascondi a turno ciascuna mano. Dopo 150 ms dall’ultimo rilevamento deve partire un breve rilascio senza note appese. Esci dal palco e verifica che la webcam si disattivi.
6. Annota sistema, browser, GPU/CPU, FPS e latenza. Obiettivo: 30 FPS. I ms misurano preparazione del fotogramma e inferenza, non sensore, uscita audio o latenza totale gesto-suono (obiettivo sotto 100 ms).

Se il tracking non parte, controlla `public/hand_landmarker.task` e riesegui `npm ci` (prepara `public/wasm`). Chiudi altri programmi che usano la camera. Se necessario verifica il permesso camera sia nel sistema sia nel sito. Per il suono controlla anche l’uscita audio e che la scheda non sia silenziata.

### Il mio brano

**Mani e valori** è attivo all’avvio anche nelle registrazioni. Mostra le 21 articolazioni, nota e frequenza, volume gestuale o intensità degli effetti assegnati. Disattivalo per tenere solo gli indicatori di posizione sul palco. Il testo non viene specchiato.

1. Dal palco apri un MP3 o WAV locale. Sotto il video compaiono forma d’onda, durata e comandi. Usa Riproduci/Ferma o Spazio (fuori dai campi), Ripeti e i due volumi indipendenti. M silenzia tutto senza fermare il tempo. Uscendo dal palco il file viene rilasciato.
2. In **Suona** il brano non riceve effetti. Seleziona una scala e la tonalità del brano per accordare il theremin, oppure glide libero. La tonalità non traspone il file.
3. In **Effetti** il theremin tace. Alza la destra per aprire il filtro, aprila per la risonanza. Alza la sinistra per il riverbero, allontana le mani per il delay, chiudi il pugno sinistro per ripetere un sedicesimo. Imposta 40–240 BPM o batti più volte il tempo. Il delay dura un quarto.
4. Tieni entrambe le mani aperte e ferme per un secondo per ascoltare il brano originale. Muovile per riprendere. Puoi cambiare gesto, intensità massima e attivazione per ogni effetto. Prova anche a togliere le mani: gli effetti associati devono sparire senza scatti.

### Grafica

Seleziona Scie, Particelle, Anello audio o Neon, oppure usa **V** per passare allo stile successivo. **Auto** ruota ogni 12 secondi. Gli stili seguono le mani e il mix audio, compaiono anche in registrazione e sono indipendenti da Mani e valori. Sotto 20 FPS si riducono scie, particelle e barre. Se necessario seleziona Spenta e disabilita Auto.

### Registrazione video

1. Scegli **9:16** (720×1280) o **16:9** (1280×720). Per tenere entrambe le mani nel video, l’immagine specchiata rimane intera, con margini scuri. I menu non vengono registrati. Puoi includere le guide oppure scegliere **Solo gesti**, che salva soltanto gli indicatori delle mani su sfondo scuro, senza riprendere la persona nel file. La webcam serve comunque al tracking.
2. Premi **R** o **Registra**. Il conto alla rovescia dura tre secondi; ripremi per annullarlo. Il brano ha comandi separati: per includere l’inizio, premi Spazio appena compare il timer. Il file riceve il mix finale (M compreso), mai il microfono.
3. Premi di nuovo R e scegli **Scarica ultimo video** in alto. MP4 se disponibile, altrimenti WebM. Restando nella scheda eviti che la registrazione termini in anticipo. Le clip restano in memoria: registrane una breve e salvala prima di ricaricare la pagina o sostituirla con un’altra.
4. Prova entrambi i formati, controlla il sincronismo gesto-suono all’inizio e alla fine, poi verifica l’apertura sul telefono. Se la registrazione non funziona, prova Chrome o Edge aggiornato. Prima di pubblicare controlla i diritti sul brano.

## English

Local two-hand theremin and gesture effects. No app account, uploads or microphone. Cloning requires access to the private repository. If you have the files already, open a terminal beside `package.json` and skip the first two lines.

### Start

Install [Node.js](https://nodejs.org/) 22.13+ or 24 LTS with npm and [Git](https://git-scm.com/). Use an up-to-date Chrome, Edge or Chromium browser. The initial installation needs Internet access.

Windows (Command Prompt, cmd.exe) and Linux (terminal) use the same commands:

```sh
git clone https://github.com/Dacfor/manofonia.git
cd manofonia
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/) or the Local URL printed by Vite, not index.html directly. On subsequent runs use just `npm run dev`. Ctrl+C stops the local server.

### Testing on a phone

With computer and phone on the same Wi-Fi, run `npm run dev:phone`, allow private network access if Windows asks, and open the `https://…:5173` Network address on the phone. The certificate is self-signed: accept the warning only for your own computer. Stop the server with Ctrl+C when done.

### Check with a real camera and speakers

1. Start with low speaker volume. Choose a camera, press **Start** and allow access. If device names are hidden, start with the default camera, leave the stage and pick from the refreshed list.
2. Show both palms apart at mid-height in good lighting. In the mirror view, your own right hand should have an orange dot, your left a green one. Aim for a first note within one minute.
3. Raise your right hand for pitch, left for volume. Left-handed mode swaps roles. To calibrate, move both hands together from low to high during the five silent seconds.
4. Compare glide with scales in different keys. Hold near a note boundary and check for chatter. Try **M**, the mute button, master volume and language selector. Switching tabs mutes the app; press M to resume.
5. Over five minutes, repeatedly hide either hand. A short release should start 150 ms after the last sighting, with no stuck notes. Leave the stage and check that the camera turns off.
6. Note OS, browser, GPU/CPU, FPS and latency. Target: 30 FPS. The ms readout measures frame preparation and inference only, excluding sensor and audio output. The end-to-end target is under 100 ms.

If tracking fails, check `public/hand_landmarker.task` and rerun `npm ci` to populate `public/wasm`. Close other camera apps and check both system and site permissions. Check audio output and tab mute settings if silent.

### My track

**Hand overlay** starts enabled, including in recordings. It shows all 21 joints, note and frequency, gesture volume or mapped effect intensities. Disable it for just the position dots on stage. Labels are never mirrored.

1. Open a local MP3 or WAV on the stage. Below the video, check the waveform and duration. Use Play/Stop or Space outside form fields, Loop and independent volume sliders. M mutes both without stopping playback. Leaving the stage releases the track.
2. **Perform** leaves the track dry. Set its key and scale to tune the theremin, or use free glide. The key does not transpose the file.
3. **Effects** silences the theremin. Raise the right hand to open the filter, spread its fingers for resonance. Raise the left for reverb, widen hand distance for delay and close the left fist to repeat a sixteenth note. Enter 40–240 BPM or tap the beat several times. Delay uses quarter notes.
4. Hold both hands open and still for one second for the original sound. Move to resume. Remap, limit or toggle individual effects. Remove a hand and check that its effects fade smoothly.

### Visuals

Select Trails, Particles, Spectrum ring or Neon, or press **V** to cycle. **Auto** rotates every 12 seconds. Styles follow the hands and audio mix in live view and recordings independently of Hand overlay. Below 20 FPS trails, particles and spectrum bars are reduced. For minimum load, choose Off and disable Auto.

### Video recording

1. Pick **9:16** (720×1280) or **16:9** (1280×720). The full mirrored frame fits between dark margins to keep both hands visible. Menus are never captured. Choose optional guides or **Gestures only** to save hand markers on a dark background without a camera image. Tracking still requires the camera.
2. Press **R** or **Record** for a three-second countdown. Press again to cancel. Playback is independent: press Space when the timer appears to include the start of your track. Recording uses the final mix (including M), never the microphone.
3. Press R again and use **Download latest video** at the top. The browser tries MP4 first, then WebM. Keep the tab visible or capture stops. Clips stay in memory: record a short one and save it before reloading or replacing it with another.
4. Check both orientations, gesture/audio sync at the start and end, and phone playback. Try an up-to-date Chrome or Edge if recording fails. Check music rights before posting.

## Verifiche / Checks

```sh
npm test
npm run build
npm run preview
```

Vitest usa dati sintetici e simulazioni di DOM, worker e dispositivi. Non sostituisce le prove reali sopra. / Vitest uses synthetic inputs and simulated DOM, worker and device APIs. It does not replace the hardware checks above.

## Crediti / Credits

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision), [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) e [modello locale / local model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). WASM e modello serviti in locale, senza CDN a runtime. / Model and WASM served locally without a runtime CDN.
- [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), Web Audio API, [Vitest](https://vitest.dev/), [jsdom](https://github.com/jsdom/jsdom).
- [Specifiche / Specification](docs/SPECIFICHE.md). Le fasi successive non sono incluse. / Later phases are not included.
