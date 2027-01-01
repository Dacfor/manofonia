# Manofonia: specifiche complete

Applicazione open source sperimentale. Le prove automatiche e con mani simulate non sostituiscono quelle con webcam reale, ancora limitate. Il funzionamento su telefono non è confermato.

## 1. Obiettivo

Web app leggera in cui si suona con le mani davanti alla webcam, si modificano con i gesti gli effetti sul proprio brano, si imparano le basi con mini lezioni e si registra un video per i social.

- Windows e Linux, nel browser (Chrome, Edge, Chromium). Firefox da provare.
- Interfaccia in italiano e inglese fin dalla prima versione, con selettore lingua (predefinita quella del browser) e testi, lezioni incluse, in file separati.
- Elaborazione locale: un server Vite serve i file statici in sviluppo. Nessun backend applicativo, account nell’app, caricamento di video o microfono.
- Prova sperimentale sul telefono via HTTPS in rete privata con `npm run dev:phone`. Non è un’app mobile nativa. Istruzioni nel [README](../README.md).
- Uscita Web MIDI opzionale verso una DAW come FL Studio o un sintetizzatore. Fuori ambito: plugin VST, app desktop, Apple Watch.

## 2. Funzionalità

Cinque strumenti sintetizzati, effetti gestuali su un brano locale, 18 lezioni, quattro stili grafici e registrazione con audio. Il [README](../README.md) descrive l’avvio e i comandi principali.

## 3. Schermate

1. **Avvio:** pulsante "Inizia" (attiva audio e camera), scelta della camera, spiegazione dei permessi, nome e gesto di base dello strumento che si aprirà (l’ultimo salvato).
2. **Palco:** video specchiato, zone suonabili, strumento attivo, volumi, registrazione, "Silenzia tutto".
3. **Il mio brano:** caricamento, forma d'onda semplice, tonalità, BPM, assegnazione degli effetti.
4. **Impara:** elenco delle lezioni per strumento e avanzamento.

Tasti rapidi fuori dai campi di testo o numerici e dai menu (caselle e cursori non li sospendono): Spazio play/stop brano, R registra/termina, M silenzia, 1–5 cambia strumento in Suona, V cambia stile, ? apre la guida, Esc la chiude. Su un pulsante o una casella, Spazio attiva quel controllo.

Da tastiera ogni controllo mostra lo stesso anello di focus; i bordi di menu, campi numerici e pulsante di uscita hanno contrasto di almeno 3:1 sullo sfondo. La nota corrente, che cambia di continuo, non viene annunciata ai lettori di schermo.

Preferenze e lezioni completate vengono ricordate in localStorage se disponibile. Tre slot richiamano configurazioni di strumenti, grafica, registrazione, effetti, canale MIDI e silenziamento interno. La scelta della porta MIDI (ID) è locale e indipendente dai preset. Sono esclusi file, fotogrammi e identificativi delle webcam. Origini diverse (host, porta o protocollo) hanno archivi separati.

## 4. Gesti comuni

| Segnale | Calcolo | Uso |
|---|---|---|
| Posizione X, Y | Centro del palmo | Nota, parametro |
| Pinch | Distanza pollice-indice divisa per la grandezza della mano | Suona, seleziona |
| Apertura | Distanza media delle dita dal palmo | Risonanza, pugno |
| Dita alzate | Conteggio | Accordo |
| Distanza tra le mani | Tra i due palmi | Delay |
| Attraversamento verticale | Velocità, direzione e isteresi rispetto a una linea | Pennate o colpi |

- Filtro One Euro contro il tremolio; soglie con isteresi.
- Calibrazione di 5 secondi per l'area di gioco.
- Correzione destra/sinistra con video specchiato e opzione per mancini.
- Se il modello assegna la stessa etichetta a due mani, restano entrambe attive: quella più a sinistra sul palco specchiato vale come sinistra. Con etichette diverse conta sempre l’etichetta, anche a mani incrociate.
- Per le note sostenute, una mano assente scade 150 ms dopo l’ultimo risultato positivo ricevuto. In attesa del worker la scadenza di sicurezza varia da 150 a 320 ms, con rilascio programmato anche sul clock audio. Pennate e percussioni hanno inviluppi a decadimento naturale.

## 5. Strumenti

### Theremin (1)
- Mano destra: altezza. Mano sinistra: volume.
- Glide libero oppure note agganciate a scala e tonalità.

### Fisarmonica (2)
- **Mantice:** mano sinistra che si allontana e si avvicina al centro. La velocità del movimento dà il volume; da ferma, il suono sfuma.
- **Melodia:** altezza della mano destra su 8 note della scala; pinch per suonare.
- **Bassi e accordi:** 1-4 dita della sinistra scelgono I, IV, V, vi oppure i, iv, v, VI in minore naturale.
- **Modalità facile:** il mantice resta sempre attivo.
- **Suono:** due oscillatori leggermente scordati, filtro e attacco morbido, senza campioni pesanti.

### Aria-piano (3)
- 8 tasti grandi della scala scelta; il pinch suona, la velocità di chiusura dà l'intensità.

### Chitarra (4)
- La sinistra sceglie con l’altezza una delle quattro fasce d’accordo. La destra attraversa le corde nei due sensi con intensità proporzionale alla velocità. I ruoli si scambiano nella modalità mancino.
- Sei corde sintetizzate con Karplus–Strong, senza campioni esterni. Un filtro passa-tutto nell’anello corregge la frazione di campione del periodo: ogni corda resta entro un centesimo di semitono a 44,1 e 48 kHz. Giri trasponibili I–V–vi–IV maggiore e i–VI–III–VII minore.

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

### Uscita Web MIDI

- Solo dopo attivazione manuale si richiede accesso senza SysEx. Nessun ingresso MIDI. Il [README](../README.md) riporta collegamenti e mappatura. Test solo con porta simulata, non con FL Studio reale.
- Canale 1–16, tranne batteria General MIDI sul 10 (36, 38, 42, 39; durata 65 ms). Niente riattacco per note mantenute della tastiera. Fisarmonica: CC 11 e velocity dal mantice.
- Theremin: velocity 1–127 dal volume della mano a ogni attacco, CC 11 per le variazioni continue, rilascio a volume ≤ 0,1. Glide con bend a 14 bit fino a ±2 semitoni, poi riattacco sulla nuova nota. Chitarra: corde a intervalli di 8 ms secondo la direzione, rilascio alla pennata successiva, al cambio accordo o dopo 1,6 s.
- Effetti sulla base in riproduzione: CC 20–24 per filtro, risonanza, riverbero, delay e stutter. Ogni CC vale 0 se l’effetto è spento o entrambe le mani escono dall’inquadratura. CC e bend quantizzati senza ripetizioni a valore costante.
- Arresto: Note Off, CC 123 e bend al centro sul canale usato. Anche in caso di perdita delle mani, cambio strumento o destinazione, scheda nascosta e uscita dal palco. Se la porta si scollega si ritenta il ripristino alla riconnessione. La registrazione interna non acquisisce l’audio della DAW.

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
- Ordine di preferenza del formato: MP4 con H.264 e AAC, MP4 con i codec predefiniti del browser, WebM con VP8 e Opus, WebM generico. Si usa il primo che il browser dichiara e avvia davvero.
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
| Licenza | [MIT](../LICENSE) per il codice originale; [avvisi di terze parti](../public/THIRD_PARTY_NOTICES.txt) per MediaPipe |

```
src/
  tracking/      camera e worker
  gestures/      segnali e filtri
  instruments/   theremin, fisarmonica, piano, chitarra e batteria
  audio/         synth, brano, effetti
  midi/          mappatura e uscita Web MIDI
  lessons/       motore e file JSON
  visuals/       effetti grafici
  recorder/      video e audio
  ui/            schermate e testi
```

## 10. Prestazioni (obiettivi da verificare)

- Tracking fino a due mani, 640 px sul lato lungo, proporzioni native anche per gesti, overlay ed export. Calibrazione solo per theremin, fisarmonica ed effetti.
- Obiettivo tracking 30 FPS. Sotto 20 FPS con latenza media inferiore a 35 ms si suggerisce più luce senza ridurre la grafica. Da 50 ms di latenza si alleggerisce la grafica e si segnala il tracking lento. Il ritorno avviene sotto 35 ms per il tracking e da 23 FPS per la webcam. Ogni transizione richiede due misure consecutive, circa un secondo ciascuna.
- Latenza gesto-suono sotto 100 ms.
- Primo caricamento sotto 20 MB, senza OpenCV.
- GPU con fallback CPU in caso di errore o rendering software noto. Forzatura via `?cpu` oppure pulsante dopo 6 s senza mani su GPU. La guida include gli avvisi di terze parti.
- Watchdog di 90 s in avvio, poi 15 s, sospeso a scheda nascosta. Il cambio scheda interrompe la registrazione e silenzia senza scaricare il brano.

## 11. Errori da gestire

Camera negata o occupata, nessuna camera, file audio non leggibile, modello non scaricato, registrazione non supportata, FPS troppo bassi: per ciascuno un messaggio chiaro e cosa fare.

## 12. Verifiche

I test automatici usano coordinate sintetiche e simulazioni di browser, worker e dispositivi. La [guida ai contributi](../CONTRIBUTING.md) descrive i comandi di verifica.

Per le prove reali, annotare sistema, browser, webcam, CPU o GPU, FPS e latenza visualizzata. Il valore in millisecondi misura preparazione del fotogramma e inferenza, non la latenza totale fra gesto e suono.

- Nascondere le mani a turno e controllare che non restino note attive.
- Verificare gli effetti e il ritorno al suono originale con un brano utilizzabile per la prova.
- Provare entrambi i formati di registrazione, controllando allineamento delle mani e sincronismo audio.
- Cambiare scheda per almeno 20 secondi: il brano deve restare disponibile al ritorno.
