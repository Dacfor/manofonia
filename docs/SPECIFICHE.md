# Manofonia: specifiche complete

Versione 1.1 · 29 dicembre 2026 · Scadenza: **2 gennaio 2027** · Sviluppatore: una persona

## 1. Obiettivo

Web app leggera in cui si suona con le mani davanti alla webcam, si modificano con i gesti gli effetti sul proprio brano, si imparano le basi con mini lezioni e si registra un video per i social.

- Windows e Linux, nel browser (Chrome, Edge, Chromium). Firefox da provare.
- Interfaccia in italiano e inglese fin dalla prima versione, con selettore lingua (predefinita quella del browser) e testi, lezioni incluse, in file separati.
- Tutto in locale: nessun server, nessun account, nessun video caricato online.
- Fuori ambito: FL Studio e MIDI, plugin VST, app desktop, Apple Watch, telefoni.

## 2. Priorità

| Livello | Contenuto |
|---|---|
| **P0, indispensabile** | Tracking, theremin, brano con effetti a gesti, registrazione, pubblicazione |
| **P1, per il 2 gennaio** | Fisarmonica, aria-piano, mini lezioni, scie e particelle |
| **P2, se avanza tempo** | Batteria in aria, sfondo sostituito, effetti con OpenCV, preset JSON, uso offline |
| **Dopo** | Arpa o chitarra, accordi avanzati, export MIDI, uscita verso DAW, Apple Watch |

## 3. Schermate

1. **Avvio:** pulsante "Inizia" (attiva audio e camera), scelta della camera, spiegazione dei permessi.
2. **Palco:** video specchiato, zone suonabili, strumento attivo, volumi, registrazione, "Silenzia tutto".
3. **Il mio brano:** caricamento, forma d'onda semplice, tonalità, BPM, assegnazione degli effetti.
4. **Impara:** elenco delle lezioni per strumento e avanzamento.

Tasti rapidi: Spazio play/stop, R registra, M silenzia, 1-3 cambia strumento.

## 4. Gesti comuni

| Segnale | Calcolo | Uso |
|---|---|---|
| Posizione X, Y | Centro del palmo | Nota, parametro |
| Pinch | Distanza pollice-indice divisa per la grandezza della mano | Suona, seleziona |
| Apertura | Distanza media delle dita dal palmo | Filtro, espressione |
| Dita alzate | Conteggio | Accordo, registro |
| Distanza tra le mani | Tra i due palmi | Mantice, ampiezza |

- Filtro One Euro contro il tremolio; soglie con isteresi.
- Calibrazione di 5 secondi per l'area di gioco.
- Correzione destra/sinistra con video specchiato e opzione per mancini.
- Mano assente per oltre 150 ms: le note collegate si chiudono.

## 5. Strumenti

### Theremin (P0)
- Mano destra: altezza. Mano sinistra: volume.
- Glide libero oppure note agganciate a scala e tonalità.

### Fisarmonica (P1)
- **Mantice:** mano sinistra che si allontana e si avvicina al centro. La velocità del movimento dà il volume; da ferma, il suono sfuma.
- **Melodia:** altezza della mano destra su 8 note della scala; pinch per suonare.
- **Bassi e accordi:** 1-4 dita della sinistra scelgono I, IV, V, vi.
- **Modalità facile:** il mantice resta sempre attivo.
- **Suono:** due oscillatori leggermente scordati, filtro e attacco morbido, senza campioni pesanti.

### Aria-piano (P1)
- 8 tasti grandi della scala scelta; il pinch suona, la velocità di chiusura dà l'intensità.

### Batteria (P2)
- 4 zone (cassa, rullante, charleston, clap); colpo dall'alto verso il basso.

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

Ogni lezione dura 1-3 minuti: istruzione breve, sagoma del gesto, prova con bersaglio, conferma automatica.

| Corso | Lezione 1 | Lezione 2 | Lezione 3 |
|---|---|---|---|
| Theremin | Nota e volume | Fermarsi sulle note | Una melodia breve |
| Fisarmonica | Muovere il mantice | Suonare 5 note | Melodia con accordi |
| Aria-piano | Il pinch | Scala | Una melodia breve |
| Effetti | Filtro | Riverbero e delay | Un passaggio sul tuo brano |

Le lezioni sono descritte in file JSON. Si usano melodie di pubblico dominio o originali.

## 8. Visual e registrazione

- Scie sulle dita e particelle che reagiscono a note e volume del brano.
- Temi di colore per strumento; opzione "solo effetti" senza video della persona.
- Registrazione di video più audio finale, 9:16 o 16:9, con conto alla rovescia.
- Si salva in MP4 se il browser lo consente, altrimenti in WebM.
- Zone di gioco e menu hanno un'opzione per non comparire nel video.

## 9. Tecnologia

| Parte | Scelta |
|---|---|
| Base | TypeScript + Vite, interfaccia in HTML e CSS senza framework pesanti |
| Mani | [MediaPipe Hand Landmarker](https://developers.google.com/mediapipe/) in un Web Worker |
| Audio | Web Audio API e Tone.js |
| Grafica | Canvas 2D; WebGL solo dove serve |
| OpenCV.js | Facoltativo, caricato solo per effetti di movimento (optical flow) o contorni |
| Test | Vitest per gesti e logica musicale; dati di mani registrati per le prove |
| Pubblicazione | GitHub Pages |

**Perché OpenCV è facoltativo:** MediaPipe copre già le mani, e OpenCV.js è pesante. Una [compilazione ridotta a pochi moduli pesa circa 4,2 MB di WASM](https://dev.to/loklok5/how-we-built-a-100-client-side-photo-merger-heic-decoder-panorama-stitcher-with-canvas-and-20ig), le [build complete superano 10 MB](https://github.com/haoking/opencvjs/blob/master/CHANGELOG.md).

```
src/
  tracking/      camera e worker
  gestures/      segnali e filtri
  instruments/   theremin, fisarmonica, piano
  audio/         synth, brano, effetti
  lessons/       motore e file JSON
  visuals/       effetti grafici
  recorder/      video e audio
  ui/            schermate e testi
```

## 10. Prestazioni (obiettivi da verificare)

- Camera per il tracking a 640×480, massimo 2 mani.
- Tracking a 30 FPS (20 in modalità leggera); grafica a 60 o 30 FPS.
- Latenza gesto-suono sotto 100 ms.
- Primo caricamento sotto 20 MB, senza OpenCV.
- GPU se disponibile, altrimenti CPU; con FPS bassi si riducono prima gli effetti grafici.

## 11. Errori da gestire

Camera negata o occupata, nessuna camera, file audio non leggibile, modello non scaricato, registrazione non supportata, FPS troppo bassi: per ciascuno un messaggio chiaro e cosa fare.

## 12. Piano

| Giorno | Lavoro | Controllo |
|---|---|---|
| Mar 29 | Base, camera, tracking, theremin | La nota segue la mano |
| Mer 30 | Brano ed effetti a gesti | Il filtro si controlla sul proprio brano |
| Gio 31 | Registrazione, fisarmonica, aria-piano | Video scaricato con audio |
| Ven 1 | Lezioni, visual, pubblicazione | Il link pubblico funziona |
| Sab 2 | Solo correzioni, README, video demo | Prova su Windows e Linux |

Se si resta indietro si taglia in quest'ordine: P2, aria-piano, lezioni 2 e 3.

## 13. Criteri di accettazione

- Un nuovo utente suona la prima nota entro 1 minuto dall'apertura.
- Nessuna nota appesa dopo 5 minuti di prova.
- Gli effetti cambiano senza clic né scatti.
- Il video ha audio sincronizzato e si apre sul telefono.
- Le lezioni 1 si completano senza aiuto.

## 14. Pubblicazione

- README con GIF, istruzioni, licenza MIT e crediti.
- [AirKeys](https://github.com/theFinex/airkeys) e [Handel](https://github.com/chris-wozniczek/handel) sono MIT: se si riusa codice, si conserva il loro avviso.
- Nessun brano personale nel repo.
- Per i video social, controllare i diritti sui brani sotto contratto con etichette.

## 15. Istruzioni per il modello che sviluppa

1. Lavorare per fasi nell'ordine del piano; ogni fase deve funzionare e avere un commit.
2. Non passare a P1 finché P0 non è provato con una webcam vera.
3. Usare un solo agente, senza riscritture non richieste.
4. A fine fase: cosa è fatto, come provarlo, cosa manca.
5. Le prove con camera e suono le fa l'autore: servono indicazioni precise su cosa controllare.
