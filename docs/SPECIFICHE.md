# Manofonia: specifiche complete

Versione 1.2 · 29 dicembre 2026 · Scadenza: **2 gennaio 2027** · Sviluppatore: una persona

## 1. Obiettivo

Web app leggera in cui si suona con le mani davanti alla webcam, si modificano con i gesti gli effetti sul proprio brano, si imparano le basi con mini lezioni e si registra un video per i social.

- Windows e Linux, nel browser (Chrome, Edge, Chromium). Firefox da provare.
- Interfaccia in italiano e inglese fin dalla prima versione, con selettore lingua (predefinita quella del browser) e testi, lezioni incluse, in file separati.
- Elaborazione locale: un server Vite serve i file statici in sviluppo. Nessun backend applicativo, account nell’app, caricamento di video o microfono.
- Prova sperimentale sul telefono via HTTPS in rete privata con `npm run dev:phone`. Non è un’app mobile nativa. Istruzioni nel [README](../README.md).
- Fuori ambito: FL Studio e MIDI, plugin VST, app desktop, Apple Watch.

## 2. Priorità

| Livello | Contenuto |
|---|---|
| **P0 implementato** | Tracking, theremin, brano con effetti a gesti, registrazione |
| **P1 implementato** | Fisarmonica, aria-piano, mini lezioni, scie e particelle |
| **Estensioni implementate** | Chitarra, batteria, quattro stili, preset locali, guida rapida e prove HTTPS |
| **Non attivo** | Pubblicazione Pages; solo configurazione per eventuale avvio manuale |
| **Futuro** | Arpa, accordi avanzati, sfondo sostituito, effetti OpenCV, import/export preset JSON, PWA offline, MIDI e DAW |

## 3. Schermate

1. **Avvio:** pulsante "Inizia" (attiva audio e camera), scelta della camera, spiegazione dei permessi.
2. **Palco:** video specchiato, zone suonabili, strumento attivo, volumi, registrazione, "Silenzia tutto".
3. **Il mio brano:** caricamento, forma d'onda semplice, tonalità, BPM, assegnazione degli effetti.
4. **Impara:** elenco delle lezioni per strumento e avanzamento.

Tasti rapidi: Spazio play/stop brano, R registra/termina, M silenzia, 1–5 cambia strumento in Suona, V cambia stile, ? apre la guida, Esc la chiude.

Preferenze e lezioni completate vengono ricordate in localStorage se disponibile. Tre slot richiamano configurazioni di strumenti, grafica, registrazione ed effetti. Sono esclusi file, fotogrammi e identificativi dei dispositivi. URL diversi (anche porta o protocollo) hanno archivi separati.

## 4. Gesti comuni

| Segnale | Calcolo | Uso |
|---|---|---|
| Posizione X, Y | Centro del palmo | Nota, parametro |
| Pinch | Distanza pollice-indice divisa per la grandezza della mano | Suona, seleziona |
| Apertura | Distanza media delle dita dal palmo | Filtro, espressione |
| Dita alzate | Conteggio | Accordo, registro |
| Distanza tra le mani | Tra i due palmi | Delay |
| Attraversamento verticale | Velocità, direzione e isteresi rispetto a una linea | Pennate o colpi |

- Filtro One Euro contro il tremolio; soglie con isteresi.
- Calibrazione di 5 secondi per l'area di gioco.
- Correzione destra/sinistra con video specchiato e opzione per mancini.
- Per le note sostenute, una mano assente scade 150 ms dopo l’ultimo risultato positivo ricevuto. In attesa del worker la scadenza di sicurezza varia da 150 a 320 ms, con rilascio programmato anche sul clock audio. Pennate e percussioni hanno inviluppi a decadimento naturale.

## 5. Strumenti

### Theremin (P0)
- Mano destra: altezza. Mano sinistra: volume.
- Glide libero oppure note agganciate a scala e tonalità.

### Fisarmonica (P1)
- **Mantice:** mano sinistra che si allontana e si avvicina al centro. La velocità del movimento dà il volume; da ferma, il suono sfuma.
- **Melodia:** altezza della mano destra su 8 note della scala; pinch per suonare.
- **Bassi e accordi:** 1-4 dita della sinistra scelgono I, IV, V, vi oppure i, iv, v, VI in minore naturale.
- **Modalità facile:** il mantice resta sempre attivo.
- **Suono:** due oscillatori leggermente scordati, filtro e attacco morbido, senza campioni pesanti.

### Aria-piano (P1)
- 8 tasti grandi della scala scelta; il pinch suona, la velocità di chiusura dà l'intensità.

### Chitarra (4)
- La sinistra sceglie con l’altezza una delle quattro fasce d’accordo. La destra attraversa le corde nei due sensi con intensità proporzionale alla velocità. I ruoli si scambiano nella modalità mancino.
- Sei corde sintetizzate con Karplus–Strong, senza campioni esterni. Giri trasponibili I–V–vi–IV maggiore e i–VI–III–VII minore.

### Batteria (5)
- Quattro zone da sinistra: cassa, rullante, charleston, clap. Ogni mano colpisce verso il basso, la velocità dà l’intensità, la risalita è silenziosa. Oscillatori e rumore filtrato, senza campioni esterni.

## 6. Il mio brano: effetti con i gesti

Si carica un MP3 o WAV (il file resta nel browser). Play, stop, ripetizione, volume del brano e volume dello strumento separati.

Due modalità: **Suona** (strumento sopra il brano, brano invariato) e **Effetti** (le mani trasformano il brano).

| Gesto predefinito | Effetto |
|---|---|
| Altezza mano destra | Filtro passa-basso |
| Apertura mano destra | Risonanza |
| Altezza mano sinistra | Riverbero |
| Distanza tra le mani | Delay a tempo di BPM |
| Pugno sinistro | Stutter a tempo |
| Due mani aperte e ferme 1 s | Ritorno al suono originale |

- Ogni gesto è riassegnabile da un menu e ogni effetto ha intensità massima e on/off.
- Tonalità e BPM si impostano a mano; pulsante "tap tempo".
- Un limiter finale evita picchi; le variazioni sono graduali per evitare clic.

## 7. Mini lezioni

18 lezioni di durata variabile secondo il ritmo di chi suona: istruzione breve, sagoma del gesto, prova con bersaglio e conferma automatica. Per strumenti sostenuti serve mantenere il bersaglio; per chitarra e batteria conta il singolo colpo corretto.

| Corso | Lezione 1 | Lezione 2 | Lezione 3 |
|---|---|---|---|
| Theremin | Nota e volume | Fermarsi sulle note | Una melodia breve |
| Fisarmonica | Muovere il mantice | Suonare 5 note | Melodia con accordi |
| Aria-piano | Il pinch | Scala | Una melodia breve |
| Chitarra | La pennata | Due accordi | Giro pop |
| Batteria | Il primo colpo | Cassa e rullante | Ritmo completo |
| Effetti | Filtro | Riverbero e delay | Un passaggio sul tuo brano |

Le lezioni sono descritte in file JSON. Si usano melodie di pubblico dominio o originali.

## 8. Visual e registrazione

- Overlay attivo di default: 21 articolazioni, valori e nomi degli effetti. Scie, particelle, anello audio e neon reagiscono a mani e mix finale; rotazione automatica opzionale ogni 12 secondi.
- Colori delle mani e opzione "Solo gesti" per registrare su sfondo scuro senza immagine della webcam.
- Registrazione con audio finale in 9:16 (720×1280) o 16:9 (1280×720), conto alla rovescia di tre secondi. Inquadratura intera predefinita o ritaglio centrale opzionale del file. Etichette a 32 px.
- Si salva in MP4 se il browser lo consente, altrimenti in WebM.
- I menu non sono mai inclusi. Le guide sono opzionali. La registrazione si ferma cambiando scheda.

## 9. Tecnologia

| Parte | Scelta |
|---|---|
| Base | TypeScript + Vite, interfaccia in HTML e CSS senza framework pesanti |
| Mani | [MediaPipe Hand Landmarker](https://developers.google.com/mediapipe/) in un Web Worker |
| Audio | Web Audio API, senza Tone.js |
| Grafica | Canvas 2D; WebGL solo dove serve |
| OpenCV.js | Non incluso |
| Test | Vitest, jsdom, dati sintetici e simulazioni; prove reali separate |
| Distribuzione | Repository privato, nessuna pubblicazione automatica |

**Perché OpenCV è facoltativo:** MediaPipe copre già le mani, e OpenCV.js è pesante. Una [compilazione ridotta a pochi moduli pesa circa 4,2 MB di WASM](https://dev.to/loklok5/how-we-built-a-100-client-side-photo-merger-heic-decoder-panorama-stitcher-with-canvas-and-20ig), le [build complete superano 10 MB](https://github.com/haoking/opencvjs/blob/master/CHANGELOG.md).

```
src/
  tracking/      camera e worker
  gestures/      segnali e filtri
  instruments/   theremin, fisarmonica, piano, chitarra e batteria
  audio/         synth, brano, effetti
  lessons/       motore e file JSON
  visuals/       effetti grafici
  recorder/      video e audio
  ui/            schermate e testi
```

## 10. Prestazioni (obiettivi da verificare)

- Tracking fino a due mani, 640 px sul lato lungo, proporzioni native anche per gesti, overlay ed export. Calibrazione solo per theremin, fisarmonica ed effetti.
- Obiettivo tracking 30 FPS. Sotto 20 FPS si riducono i dettagli della grafica. Gli overlay seguono i risultati di tracking, la registrazione punta a 30 FPS.
- Latenza gesto-suono sotto 100 ms.
- Primo caricamento sotto 20 MB, senza OpenCV.
- GPU con fallback CPU in caso di errore o rendering software noto. Forzatura via `?cpu` oppure pulsante dopo 6 s senza mani su GPU. La guida include gli avvisi di terze parti.
- Watchdog di 90 s in avvio, poi 15 s, sospeso a scheda nascosta. Il cambio scheda interrompe la registrazione e silenzia senza scaricare il brano.

## 11. Errori da gestire

Camera negata o occupata, nessuna camera, file audio non leggibile, modello non scaricato, registrazione non supportata, FPS troppo bassi: per ciascuno un messaggio chiaro e cosa fare.

## 12. Piano originale e verifiche

Il piano seguente è storico, non una conferma dei collaudi. Per le funzionalità implementate vedere la sezione 2. La pubblicazione è sospesa.

| Giorno | Lavoro | Controllo |
|---|---|---|
| Mar 29 | Base, camera, tracking, theremin | La nota segue la mano |
| Mer 30 | Brano ed effetti a gesti | Il filtro si controlla sul proprio brano |
| Gio 31 | Registrazione, fisarmonica, aria-piano | Video scaricato con audio |
| Ven 1 | Lezioni, visual, predisposizione Pages | Controllo della build locale |
| Sab 2 | Solo correzioni, README, video demo | Prova su Windows e Linux |

Verifica automatica: `npm ci`, `npm test`, `npm run build`. La build controlla anche i tipi dei test e della configurazione Vite. La CI esegue i controlli ad ogni push e pull request verso main.

## 13. Criteri di accettazione

- Un nuovo utente suona la prima nota entro 1 minuto dall'apertura.
- Nessuna nota appesa dopo 5 minuti di prova.
- Gli effetti cambiano senza clic né scatti.
- Il video ha audio sincronizzato e si apre sul telefono.
- Le lezioni 1 si completano senza aiuto.

## 14. Pubblicazione

- README bilingue, [licenza MIT del codice originale](../LICENSE) e [avvisi MediaPipe](../public/THIRD_PARTY_NOTICES.txt). Conservare gli avvisi e controllare i termini prima di distribuire.
- Il workflow Pages è solo manuale, vincolato a main e con conferma esplicita. Non abilita il servizio. Il repository rimane privato e non è richiesta alcuna pubblicazione.
- [AirKeys](https://github.com/theFinex/airkeys) e [Handel](https://github.com/chris-wozniczek/handel) sono MIT: se si riusa codice, si conserva il loro avviso.
- Nessun brano personale nel repo.
- Per i video social, controllare i diritti sui brani sotto contratto con etichette.

## 15. Istruzioni per il modello che sviluppa

1. Lavorare per fasi nell'ordine del piano; ogni fase deve funzionare e avere un commit.
2. Non passare a P1 finché P0 non è provato con una webcam vera.
3. Usare un solo agente, senza riscritture non richieste.
4. A fine fase: cosa è fatto, come provarlo, cosa manca.
5. Le prove con camera e suono le fa l'autore: servono indicazioni precise su cosa controllare.
