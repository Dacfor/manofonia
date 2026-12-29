# Manofonia

![Demo di Manofonia con mani simulate / demo with simulated hands](docs/media/demo.gif)

Anteprima con mani simulate (nessuna webcam). / Preview with simulated hands (no webcam).

## Italiano

Cinque strumenti (theremin, fisarmonica, aria-piano, chitarra, batteria), 18 lezioni, effetti a gesti e registrazione in locale. Nessun account nell’app, nessun upload, nessun microfono. Il progetto è privato: per clonarlo occorre accesso al repository. Se hai già i file, apri un terminale nella cartella con `package.json` e salta le prime due righe.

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

1. Usa una rete Wi-Fi privata condivisa. Ferma il normale server HTTP con Ctrl+C. Se hai già il repository, esegui `git pull --ff-only` e `npm ci`. Avvia `npm run dev:phone` dal Prompt dei comandi Windows o dal terminale Linux. In PowerShell, se necessario, usa `npm.cmd run dev:phone`.
2. Concedi a Node accesso solo sulla rete privata. Copia sul telefono **l’intero indirizzo che compare dopo TELEFONO / PHONE**, incluso `https://` e la porta effettiva. Se ne vedi più di uno scegli l’IPv4 del Wi-Fi del PC (su Windows: `ipconfig`). Non usare localhost, HTTP, l’indirizzo della VPN o un link salvato in precedenza.
3. Se vedi solo HTTP, non cambiare semplicemente il prefisso. Verifica di aver aggiornato il repository e di aver avviato proprio `dev:phone`, non `dev`. Il certificato è autofirmato: verifica l’indirizzo del tuo PC prima di confermare. Se il browser o il sistema non lo consente, prova sul PC. Non disabilitare il firewall. Arresta il server con Ctrl+C.

### Prova con webcam e altoparlanti

1. Parti a volume basso. Scegli la camera e premi **Inizia**. Consenti l’accesso. Se il browser nasconde i nomi, entra con quella predefinita, esci dal palco e scegli dall’elenco aggiornato.
2. Con luce frontale mostra entrambi i palmi, separati, a metà altezza. Sul video a specchio la tua destra deve avere il punto arancione, la sinistra quello verde. La prima nota dovrebbe arrivare entro un minuto.
3. Alza la destra: il suono sale. Alza la sinistra: aumenta il volume. Per invertire i ruoli seleziona la modalità mancino. Con **Calibra area** muovi entrambe le mani insieme dal basso verso l’alto per cinque secondi. Durante la calibrazione non si suona.
4. Prova glide continuo e scale con diverse tonalità. Tieni la mano ferma vicino a un cambio di nota: non deve oscillare tra due note. Controlla anche **M**, il pulsante di silenziamento, il volume generale e il cambio lingua. Cambiando scheda l’audio viene silenziato: premi M per riprendere.
5. Per cinque minuti nascondi a turno ciascuna mano. Dopo 150 ms dall’ultimo rilevamento deve partire un breve rilascio senza note appese. Esci dal palco e verifica che la webcam si disattivi.
6. Annota sistema, browser, GPU/CPU, FPS e latenza. Obiettivo: 30 FPS. I ms misurano preparazione del fotogramma e inferenza, non sensore, uscita audio o latenza totale gesto-suono (obiettivo sotto 100 ms).

Se la GPU non rileva mani per 6 secondi, premi **Prova CPU** sotto il video per riavviare solo il tracking, senza perdere il brano. Aggiungi `?cpu` all’indirizzo per partire in CPU. Cambiando scheda la registrazione termina e l’audio viene silenziato, ma la sessione resta aperta. La calibrazione riguarda theremin, fisarmonica ed effetti. Anteprima ed export rispettano le proporzioni della camera. Trovi gli avvisi di terze parti nella guida.

Se il tracking non parte, controlla `public/hand_landmarker.task` e riesegui `npm ci` (prepara `public/wasm`). Chiudi altri programmi che usano la camera. Se necessario verifica il permesso camera sia nel sistema sia nel sito. Per il suono controlla anche l’uscita audio e che la scheda non sia silenziata.

Su dispositivi lenti il tempo di visibilità parte dall’arrivo del risultato, non dalla cattura. Se manca una mano, la nota scade dopo 150 ms dall’ultimo rilevamento ricevuto. Se il worker non risponde, l’orologio audio impone un limite di sicurezza adattivo fra 150 e 320 ms. Con latenze superiori a questo limite il suono può risultare intermittente.

### Strumenti e lezioni

Scegli lo strumento sul palco in modalità Suona o usa i tasti **1–5**. Il pinch consiste nell’unire pollice e indice, poi separarli per rilasciare la nota. Tieni la mano rivolta verso la camera.

- **1 · Theremin:** altezza e volume come nella prova sopra. Il glide libero è disponibile solo qui.
- **2 · Fisarmonica:** scegli una delle otto fasce in altezza con la destra e tieni il pinch. Sposta la sinistra dal centro verso l’esterno e ritorno per il mantice: da ferma il suono sfuma. Con Mantice facile puoi suonare la melodia anche solo con la destra. Alza da uno a quattro dita della sinistra, pollice escluso, per basso e accordo I, IV, V, vi (i, iv, v, VI in minore naturale). Modalità mancino inverte i ruoli.
- **3 · Aria-piano:** porta il centro del palmo su un tasto, poi fai il pinch. Una chiusura rapida suona più forte. Il tasto resta agganciato fino al rilascio, anche se sposti la mano. Prova due note contemporaneamente con le due mani.
- **4 · Chitarra:** seleziona un accordo con l’altezza della sinistra, poi attraversa le corde con la destra in giù o in su. Una pennata più veloce è più forte. In modalità mancino i ruoli si scambiano. Cambia tonalità e prova i giri I–V–vi–IV oppure i–VI–III–VII in minore. Le sei corde sono sintetizzate senza campioni. Tre lezioni guidano dalla pennata al giro pop.
- **5 · Batteria:** da sinistra a destra, cassa, rullante, charleston e clap. Alza una mano sopra la linea e attraversala verso il basso sul pad scelto. La risalita non suona. La velocità regola l’intensità e le due mani sono indipendenti. Tre lezioni guidano dal primo colpo al ritmo completo.

Apri **Impara** per tre lezioni per ogni strumento e tre in modalità Effetti. Seleziona una lezione e premi Inizia lezione. Segui la sagoma e mantieni il bersaglio finché avanza la barra; ripeti le sequenze fino alla conferma automatica. Le lezioni completate vengono ricordate in questo browser, se consentito. Le lezioni impostano temporaneamente Do maggiore o le assegnazioni predefinite degli effetti. Per queste ultime carica e riproduci un brano, preferibilmente con Ripeti attivo. Alla fine esci dalla lezione per recuperare le tue impostazioni.

### Preset e guida rapida

Premi **?** per la guida e **Esc** per chiuderla. Le impostazioni vengono ripristinate sullo stesso browser e indirizzo: lingua, strumento, tonalità, volumi, BPM, assegnazioni, grafica e opzioni di registrazione. In **Preset locali** scegli una delle tre posizioni e premi Salva o Richiama, fuori dalle lezioni e dalle registrazioni. Salva sostituisce il preset selezionato. Nessun file, identificativo della camera o permesso viene salvato. Se il browser blocca lo spazio locale, puoi ancora suonare.

### Il mio brano

**Mani e valori** è attivo all’avvio anche nelle registrazioni. Mostra le 21 articolazioni, nota e frequenza, volume gestuale o intensità degli effetti assegnati. Disattivalo per tenere solo gli indicatori di posizione sul palco. Il testo non viene specchiato.

1. Dal palco apri un MP3 o WAV locale. Sotto il video compaiono forma d’onda, durata e comandi. Usa Riproduci/Ferma o Spazio (fuori dai campi), Ripeti e i due volumi indipendenti. M silenzia tutto senza fermare il tempo. Uscendo dal palco il file viene rilasciato.
2. In **Suona** il brano non riceve effetti. Seleziona una scala e la tonalità del brano per accordare il theremin, oppure glide libero. La tonalità non traspone il file.
3. In **Effetti** il theremin tace. Alza la destra per aprire il filtro, aprila per la risonanza. Alza la sinistra per il riverbero, allontana le mani per il delay, chiudi il pugno sinistro per ripetere un sedicesimo. Imposta 40–240 BPM o batti più volte il tempo. Il delay dura un quarto.
4. Tieni entrambe le mani aperte e ferme per un secondo per ascoltare il brano originale. Muovile per riprendere. Puoi cambiare gesto, intensità massima e attivazione per ogni effetto. Prova anche a togliere le mani: gli effetti associati devono sparire senza scatti.

### Grafica

Seleziona Scie, Particelle, Anello audio o Neon, oppure usa **V** per passare allo stile successivo. **Auto** ruota ogni 12 secondi. Gli stili seguono le mani e il mix audio, compaiono anche in registrazione e sono indipendenti da Mani e valori. Sotto 20 FPS si riducono scie, particelle e barre. Se necessario seleziona Spenta e disabilita Auto.

### Registrazione video

Le etichette vengono disegnate a 32 px nel file, senza rimpicciolirle con la webcam. **Riempi fotogramma** elimina i margini con un ritaglio centrale nel video esportato, non nell’anteprima: tieni entrambe le mani vicino al centro. Lascia la casella vuota per mantenere l’inquadratura intera.

1. Scegli **9:16** (720×1280) o **16:9** (1280×720). Per tenere entrambe le mani nel video, l’immagine specchiata rimane intera, con margini scuri. I menu non vengono registrati. Puoi includere le guide oppure scegliere **Solo gesti**, che salva gesti e grafica su sfondo scuro, senza riprendere la persona nel file. La webcam serve comunque al tracking.
2. Premi **R** o **Registra**. Il conto alla rovescia dura tre secondi; ripremi per annullarlo. Il brano ha comandi separati: per includere l’inizio, premi Spazio appena compare il timer. Il file riceve il mix finale (M compreso), mai il microfono.
3. Premi di nuovo R e scegli **Scarica ultimo video** in alto. MP4 se disponibile, altrimenti WebM. Restando nella scheda eviti che la registrazione termini in anticipo. Le clip restano in memoria: registrane una breve e salvala prima di ricaricare la pagina o sostituirla con un’altra.
4. Prova entrambi i formati, controlla il sincronismo gesto-suono all’inizio e alla fine, poi verifica l’apertura sul telefono. Se la registrazione non funziona, prova Chrome o Edge aggiornato. Prima di pubblicare controlla i diritti sul brano.

## English

Five local instruments (theremin, accordion, air piano, guitar, drums), 18 lessons, gesture effects and video recording. No app account, uploads or microphone. Cloning requires access to the private repository. If you have the files already, open a terminal beside `package.json` and skip the first two lines.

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

1. Use the same trusted private Wi-Fi. Stop the normal HTTP server with Ctrl+C. For an existing checkout run `git pull --ff-only` and `npm ci`. Start `npm run dev:phone` from Windows Command Prompt or a Linux terminal. In PowerShell use `npm.cmd run dev:phone` if necessary.
2. Allow Node only on private networks. On your phone copy the **complete TELEFONO / PHONE URL** including `https://` and the actual port. If several appear, match the PC’s Wi-Fi IPv4 address (on Windows run `ipconfig`). Do not use localhost, HTTP, VPN addresses or an old bookmark.
3. If you only see HTTP, do not simply change the prefix. Check that the checkout is current and that you started `dev:phone`, not `dev`. The certificate is self-signed: verify your own PC address first. If the browser blocks it, use the desktop version. Do not disable the firewall. Stop with Ctrl+C.

### Check with a real camera and speakers

1. Start with low speaker volume. Choose a camera, press **Start** and allow access. If device names are hidden, start with the default camera, leave the stage and pick from the refreshed list.
2. Show both palms apart at mid-height in good lighting. In the mirror view, your own right hand should have an orange dot, your left a green one. Aim for a first note within one minute.
3. Raise your right hand for pitch, left for volume. Left-handed mode swaps roles. To calibrate, move both hands together from low to high during the five silent seconds.
4. Compare glide with scales in different keys. Hold near a note boundary and check for chatter. Try **M**, the mute button, master volume and language selector. Switching tabs mutes the app; press M to resume.
5. Over five minutes, repeatedly hide either hand. A short release should start 150 ms after the last sighting, with no stuck notes. Leave the stage and check that the camera turns off.
6. Note OS, browser, GPU/CPU, FPS and latency. Target: 30 FPS. The ms readout measures frame preparation and inference only, excluding sensor and audio output. The end-to-end target is under 100 ms.

If the GPU sees no hands for 6 seconds, select **Try CPU** below the video to restart tracking only, keeping the loaded track. Append `?cpu` to the URL to start on CPU. Switching tabs stops recording and mutes sound but keeps the session open. Range calibration applies to theremin, accordion and effects. Preview and export preserve camera proportions. See quick help for third-party notices.

If tracking fails, check `public/hand_landmarker.task` and rerun `npm ci` to populate `public/wasm`. Close other camera apps and check both system and site permissions. Check audio output and tab mute settings if silent.

On slow devices the visibility timer starts when a result arrives, not when the frame was captured. A missing hand expires 150 ms after its last received detection. If the worker stalls, an independent audio clock imposes an adaptive 150–320 ms safety limit. Above that latency the sound may be intermittent.

### Instruments and lessons

Select an instrument in Perform mode or press **1–5**. For a pinch, touch your thumb and index finger together, then separate them to release. Keep the palm facing the camera.

- **1 · Theremin:** control pitch and volume as above. Only this instrument supports free glide.
- **2 · Accordion:** move the right hand up or down to choose one of eight note bands, then pinch and hold. Move your left hand toward and away from the center for bellows. The sound fades when still. Easy bellows lets you play melody with just the right hand. Raise one to four left fingers, excluding the thumb, for bass and I, IV, V or vi chords (i, iv, v, VI in natural minor). Left-handed mode swaps roles.
- **3 · Air piano:** center your palm on a key, then pinch. A faster pinch sounds louder. The key stays locked until release even when your hand moves sideways. Try two simultaneous notes using both hands.
- **4 · Air guitar:** choose a chord with left hand height. Sweep your right palm down or up across the strings. Faster strokes are louder. Left-handed mode swaps roles. Choose a key and try I–V–vi–IV or minor i–VI–III–VII. Six strings are synthesized without samples. Three lessons cover strumming through a pop progression.
- **5 · Air drums:** left to right, kick, snare, hi-hat and clap. Raise your palm above the line and strike down on your chosen pad. The return stroke is silent. Speed controls intensity and both hands work independently. Three lessons cover the first hit through a full groove.

Open **Learn** for three lessons per instrument and three in Effects mode. Pick a lesson and press Start lesson. Follow the hand outline and hold each target until the bar advances. Repeat the sequences until automatic confirmation. Completed lessons are remembered in this browser when allowed. Lessons temporarily select C major or the default effect mappings. For Effects, load and play your own track, preferably with Loop enabled. Exit the lesson to restore your settings.

### Presets and quick help

Press **?** for help and **Esc** to close it. Language, instrument, tuning, volumes, BPM, mappings, visuals and recording options are restored in the same browser at the same address. In **Local presets**, choose one of three slots and Save or Load outside lessons and recordings. Saving replaces the selected preset. Files, camera IDs and permissions are never stored. Playback still works when browser storage is blocked.

### My track

**Hand overlay** starts enabled, including in recordings. It shows all 21 joints, note and frequency, gesture volume or mapped effect intensities. Disable it for just the position dots on stage. Labels are never mirrored.

1. Open a local MP3 or WAV on the stage. Below the video, check the waveform and duration. Use Play/Stop or Space outside form fields, Loop and independent volume sliders. M mutes both without stopping playback. Leaving the stage releases the track.
2. **Perform** leaves the track dry. Set its key and scale to tune the theremin, or use free glide. The key does not transpose the file.
3. **Effects** silences the theremin. Raise the right hand to open the filter, spread its fingers for resonance. Raise the left for reverb, widen hand distance for delay and close the left fist to repeat a sixteenth note. Enter 40–240 BPM or tap the beat several times. Delay uses quarter notes.
4. Hold both hands open and still for one second for the original sound. Move to resume. Remap, limit or toggle individual effects. Remove a hand and check that its effects fade smoothly.

### Visuals

Select Trails, Particles, Spectrum ring or Neon, or press **V** to cycle. **Auto** rotates every 12 seconds. Styles follow the hands and audio mix in live view and recordings independently of Hand overlay. Below 20 FPS trails, particles and spectrum bars are reduced. For minimum load, choose Off and disable Auto.

### Video recording

Labels are rendered at 32 px in the file, independently of camera size. **Fill frame** removes margins with a center crop in the exported video only, not in the preview. Keep both hands near the center. Leave it unchecked to keep the full frame.

1. Pick **9:16** (720×1280) or **16:9** (1280×720). The full mirrored frame fits between dark margins to keep both hands visible. Menus are never captured. Choose optional guides or **Gestures only** to save gestures and graphics on a dark background without a camera image. Tracking still requires the camera.
2. Press **R** or **Record** for a three-second countdown. Press again to cancel. Playback is independent: press Space when the timer appears to include the start of your track. Recording uses the final mix (including M), never the microphone.
3. Press R again and use **Download latest video** at the top. The browser tries MP4 first, then WebM. Keep the tab visible or capture stops. Clips stay in memory: record a short one and save it before reloading or replacing it with another.
4. Check both orientations, gesture/audio sync at the start and end, and phone playback. Try an up-to-date Chrome or Edge if recording fails. Check music rights before posting.

## Verifiche / Checks

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Vitest usa dati sintetici e simulazioni di DOM, worker e dispositivi. Non sostituisce le prove reali sopra. / Vitest uses synthetic inputs and simulated DOM, worker and device APIs. It does not replace the hardware checks above.

La verifica TypeScript include app, test e configurazione Vite. La CI privata ripete test e build su push e proposte di modifica a main. Il workflow Pages è solo manuale, limitato a main e non abilita Pages. Non è necessario per suonare. Prima di qualsiasi pubblicazione verifica diritti, impostazioni di accesso e avvisi delle dipendenze.

TypeScript checks the app, tests and Vite config. Private CI runs tests and build for pushes and pull requests to main. The Pages workflow is manual only, restricted to main and does not enable Pages. You do not need Pages to play. Review rights, access settings and dependency notices before any publication.

## Crediti / Credits

- [Licenza MIT / MIT license](LICENSE): codice originale / original code. [Avvisi di terzi / Third-party notices](public/THIRD_PARTY_NOTICES.txt) e [Apache 2.0](public/Apache-2.0.txt): modello e runtime MediaPipe / MediaPipe model and runtime.

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision), [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) e [modello locale / local model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). WASM e modello serviti in locale, senza CDN a runtime. / Model and WASM served locally without a runtime CDN.
- [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), Web Audio API, [Vitest](https://vitest.dev/), [jsdom](https://github.com/jsdom/jsdom).
- [Specifiche / Specification](docs/SPECIFICHE.md). Nessuna pubblicazione automatica. / No automatic publishing.
