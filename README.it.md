<p align="center">
  <img src="./docs/banner.svg" alt="MONOLITH" width="100%" />
</p>

# MONOLITH

<p align="center">
  <a href="./README.md">English</a> · <a href="./README.it.md">Italiano</a>
</p>

MONOLITH è un'app Android offline-first e una PWA installabile per attività, abitudini, sessioni di concentrazione, note e umore. Parte con un database vuoto, al primo avvio chiede il tuo nome, la lingua e il tema, e tiene tutti i dati sul tuo dispositivo. L'interfaccia è disponibile in inglese, italiano, spagnolo, francese, tedesco e portoghese. Non ci sono account, cloud né telemetria: l'app usa la rete solo se attivi la sincronizzazione opzionale con GitHub Gist. Una demo pubblica usa e getta è disponibile su `?demo=1` o `/demo`.

<p align="center">
  <img alt="Licenza: Apache 2.0" src="https://img.shields.io/badge/License-Apache--2.0-C9A227?style=flat-square" />
  <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=04191f" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" />
</p>

<p align="center">
  <a href="https://github.com/Jaskirat025/monolith/releases/latest">
    <img alt="Scarica l'APK Android" src="https://img.shields.io/badge/Download-Android%20APK-D8B46A?style=for-the-badge&logo=android&logoColor=0B1917" />
  </a>
</p>

## Anteprima

<a href="./docs/promo/monolith-promo.mp4">
  <img src="./docs/promo/monolith-promo.gif" alt="Anteprima di MONOLITH" width="100%" />
</a>

Una promo di 25 secondi generata da codice. È disponibile anche come [MP4 16:9](./docs/promo/monolith-promo.mp4), [MP4 verticale 9:16](./docs/promo/monolith-promo-vertical.mp4), [MP4 quadrato 1:1](./docs/promo/monolith-promo-square.mp4) e poster [orizzontale](./docs/promo/monolith-poster.png) / [verticale](./docs/promo/monolith-poster-vertical.png) / [quadrato](./docs/promo/monolith-poster-square.png). Il sorgente è in [`promo/`](./promo); esegui `npm run promo` per rigenerare video, poster e GIF.

## Screenshot

<p align="center">
  <img src="./docs/screenshots/onboarding.png" alt="Configurazione iniziale" width="19%" />
  <img src="./docs/screenshots/today.png" alt="Oggi" width="19%" />
  <img src="./docs/screenshots/tasks.png" alt="Attività" width="19%" />
  <img src="./docs/screenshots/habits.png" alt="Abitudini" width="19%" />
  <img src="./docs/screenshots/notes.png" alt="Note" width="19%" />
</p>

Da sinistra a destra: configurazione iniziale, Oggi, Attività, Abitudini e Note. Gli screenshot vengono catturati con un profilo browser pulito; esegui `npm run dev` e `npm run screenshots` per rigenerarli.

## Funzionalità

- Al primo avvio l'app chiede il tuo nome, ti fa scegliere una delle sei lingue (English, Italiano, Español, Français, Deutsch, Português) e il tema Midnight Emerald o Pure OLED. La lingua viene rilevata dal dispositivo e può essere cambiata in qualsiasi momento dalle Impostazioni. Non c'è nulla di precaricato, ma puoi caricare i dati di esempio dalle Impostazioni se vuoi esplorare l'app.
- Interfaccia, date, formati numerici, token della barra omni e dati di esempio sono localizzati. Cambiare lingua aggiorna l'app immediatamente.
- Le attività supportano sotto-attività annidate, priorità, tag, scadenze e orari, ricorrenze, azioni con swipe, riordino tramite trascinamento, timer Pomodoro e Ambient Focus a schermo intero.
- Le abitudini possono essere di tipo check, numerico o a tempo. Ognuna ha un anello di progresso, conteggio delle serie, freeze per proteggere la serie, una heatmap di 52 settimane e un punteggio di forza delicato (completamento ponderato esponenzialmente su un massimo di 365 giorni). Un ieri saltato può essere riparato una volta per settimana scorrevole.
- Le note supportano checklist Markdown, pin, ricerca e una striscia calendario. Una nota o una voce di checklist può essere promossa ad attività.
- La barra di acquisizione rapida di Oggi riconosce token naturali come `#tag`, `!high`, `today 18:00` e `every day`. La palette dei comandi si apre con <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd>.
- **Deep Focus e Monolith Mode.** Ambient Focus offre sessioni da 25/40/60/90 minuti e paesaggi sonori procedurali senza asset (rumore marrone, pioggia, camino, drone profondo) sintetizzati con la Web Audio API. Monolith Mode (40 minuti di default) sigilla la sessione: Escape e le uscite accidentali vengono ignorati, e pausa, fine, azzeramento o chiusura richiedono una pressione prolungata deliberata di 4 secondi. Su Android può anche sigillare le app che distraggono, attivare Non disturbare e mostrare un sigillo a schermo intero con uno o due sblocchi di emergenza da 5 minuti per sessione.
- **Card da condividere, Wrapped e promessa di focus.** Genera un riepilogo Settimana, il Wrapped annuale, la Promessa di focus o la ricevuta offline in stile scontrino termico interamente sul dispositivo come immagini PNG, poi condividile tramite il foglio di condivisione Android, la Web Share API o il download. Una card QR/NFC stampabile avvia Monolith Mode con `monolith://focus?min=N&monolith=1` su Android, oppure un link web in qualsiasi browser.
- **Interoperabilità.** Esporta Markdown, CSV e note pronti per Obsidian in uno ZIP, e le attività con scadenza come calendario `.ics`. Importa file `.md`, `.markdown`, `.txt`, `.csv` e `.zip` da Notion, Obsidian, Todoist o TickTick; le importazioni si aggiungono con protezione dai duplicati e non lasciano mai il dispositivo.
- **Demo pubblica.** Apri `?demo=1` o `/demo` per esplorare con dati di esempio in una sandbox completamente separata (con un proprio database IndexedDB e un namespace di archiviazione localizzato) che non tocca mai l'app reale; aggiungi `?lang=it` (o `en`, `es`, `fr`, `de`, `pt`) per demo localizzate condivisibili.
- **Extra Android.** L'app Android aggiunge un widget per la schermata Home con il piano di oggi, una destinazione di condivisione per acquisire testo, riquadri Quick Settings per Monolith Mode e cattura rapida, scorciatoie del launcher, una notifica in primo piano del timer di concentrazione e il livello di sigillo delle app. La PWA funziona comunque con tutte le funzioni non native.
- I dati restano sul dispositivo. Esportazione/importazione JSON e sincronizzazione opzionale con GitHub Gist sono disponibili nelle Impostazioni.

## Deep Focus e Monolith Mode

Ambient Focus è il timer a schermo intero disponibile su Android e sul web. I paesaggi sonori sono sintetizzati localmente (nessun file audio, nessuna rete) e le sessioni possono durare 25, 40, 60 o 90 minuti. Monolith Mode è la variante sigillata: usa la durata configurata (40 minuti di default), ignora <kbd>Esc</kbd> e le uscite accidentali, e richiede una pressione prolungata di 4 secondi per pausa, fine, azzeramento e chiusura.

Su Android, Monolith Mode può inoltre:

- sigillare le app scelte dal selettore delle app avviabili mentre la sessione è attiva, mostrando un sigillo MONOLITH a schermo intero che richiede una pressione di 4 secondi o uno sblocco di emergenza (1–2 per sessione, ciascuno con 5 minuti di tolleranza);
- attivare Non disturbare quando l'accesso ai criteri di notifica è concesso, e ripristinarlo dopo;
- mantenere una notifica in corso con il tempo di concentrazione rimanente tramite un servizio in primo piano.

Queste funzioni native sono opzionali e usano solo dati locali:

- **Servizio di accessibilità.** `AppBlockerAccessibilityService` controlla quale pacchetto è in primo piano solo mentre una sessione di concentrazione è attiva e apre l'overlay di sigillo se quel pacchetto è nella tua lista bloccata. Non legge mai il contenuto dello schermo, i tasti premuti o le notifiche e non invia nulla fuori dal dispositivo. Attivalo da Impostazioni Android → Accessibilità; l'app fornisce il collegamento.
- **Accesso a Non disturbare.** Richiesto tramite l'accesso ai criteri di notifica e attivato solo mentre Monolith Mode è in esecuzione.
- **Notifiche.** Android 13+ chiede il permesso per le notifiche così da poter mostrare la notifica in corso del timer di concentrazione.

L'app scopre le app avviabili tramite una dichiarazione standard `<queries>` del launcher e non richiede `QUERY_ALL_PACKAGES`. Senza questi permessi, o sul web/PWA, tutto il resto continua a funzionare e le Impostazioni spiegano quali controlli sono solo per Android.

## Lingue

MONOLITH include sei lingue per l'interfaccia: English, Italiano, Español, Français, Deutsch e Português. Al primo avvio l'app sceglie la prima lingua supportata tra quelle del dispositivo e ripiega sull'inglese. Puoi cambiare lingua durante la configurazione iniziale o più tardi dalle Impostazioni; la scelta viene salvata in locale e inclusa nei backup JSON. Date, giorni della settimana e mesi usano la formattazione `Intl` del browser per la lingua selezionata, e i dati di esempio vengono generati in quella lingua quando li carichi.

Per aggiungere un'altra lingua, crea un catalogo in `src/i18n/messages/`, registralo in `src/i18n/locales.ts` e `src/i18n/index.ts`, e aggiungi i relativi dati di esempio in `src/i18n/sample.ts`.

## Sintassi della barra omni

Scrivi nella barra di acquisizione di **Oggi** e i token vengono risolti in tempo reale sotto il campo. I token canonici in inglese funzionano in tutte le lingue, e ogni lingua accetta anche le proprie parole.

| Input | Risultato |
| --- | --- |
| `Ship the release notes #work !high today 18:00` | Attività, priorità alta, tag `work`, scadenza oggi alle 18:00 |
| `Book flights tomorrow` | Attività con scadenza domani |
| `Stretch every day` | Attività ricorrente, ogni giorno |
| `Inbox zero weekdays` | Attività ricorrente, dal lunedì al venerdì |
| `/n Architecture notes #dev` | Nota creata immediatamente |
| `/h Read 30m` | Abitudine a tempo, obiettivo 30 minuti |
| `/h Water 8 glasses` | Abitudine numerica, 8 bicchieri |
| `/f 45 Deep work` | Apre Ambient Focus con una sessione da 45 minuti |

Esempi localizzati:

| Lingua | Esempi |
| --- | --- |
| Italiano | `/nota Idee #casa` · `/abitudine Leggi 20 pagine` · `/fuoco 40 minuti` · `Domani !alta Chiama Mario` · `Medita ogni giorno` |
| Español | `/nota Ideas #casa` · `/hábito Leer 20 páginas` · `/enfoque 40 minutos` · `Mañana !alta Llama a Mario` · `Medita cada día` |
| Français | `/nota Idées #maison` · `/habitude Lire 20 pages` · `/concentration 40 minutes` · `Demain !haute Appeler Mario` · `Méditer chaque jour` |
| Deutsch | `/notiz Ideen #zuhause` · `/gewohnheit Lesen 20 Seiten` · `/fokus 40 minuten` · `Morgen !hoch Mario anrufen` · `Meditieren jeden tag` |
| Português | `/nota Ideias #casa` · `/hábito Ler 20 páginas` · `/foco 40 minutos` · `Amanhã !alta Ligar para o Mario` · `Meditar todos os dias` |

Token canonici: `#tag` · `!high` `!med` `!low` · `today` `tomorrow` · `HH:MM` · `every day` `weekdays` · prefissi `/n` `/h` `/f`. I token localizzati coprono modalità (`/nota`, `/abitudine`, `/fuoco`…), priorità (`!alta`, `!haute`, `!hoch`…), date (`domani`, `mañana`, `demain`, `morgen`, `amanhã`), ricorrenza (`ogni giorno`, `cada día`, `chaque jour`, `jeden tag`, `todos os dias`), giorni feriali e unità (`bicchieri`, `vasos`, `verres`, `Gläser`, `copos`, `pagine`, `minuti`…).

## Android

L'ultimo APK firmato (versione 1.1.0, versionCode 2) è allegato alle [GitHub Releases](https://github.com/Jaskirat025/monolith/releases/latest). Richiede Android 8.0 o successivo. Copia l'APK sul telefono e aprilo; consenti l'installazione da questa origine se Android lo chiede. L'app funziona completamente offline.

Il progetto è una PWA Vite/React avvolta con Capacitor 9 (`android/`). La WebView carica gli asset web inclusi nel pacchetto, quindi a runtime non serve alcun server. Il plugin Capacitor personalizzato `MonolithNative` collega lo store web al livello Java: sigillo delle app, servizio di concentrazione in primo piano, Non disturbare, aggiornamento del widget, azioni di avvio in sospeso (destinazione di condivisione, deep link, extra di widget/riquadri/scorciatoie) e foglio di condivisione file. La build web/PWA tratta ogni chiamata nativa come un no-op sicuro.

Le porte d'ingresso Android includono il widget per la schermata Home, i riquadri Quick Settings per Monolith Mode e la cattura rapida, le scorciatoie del launcher (Monolith, Cattura, Wrapped, Ricevuta), la destinazione di condivisione testo e lo schema deep link `monolith://` (`monolith://focus?min=40&monolith=1`, `monolith://wrapped`, `monolith://receipt`, `monolith://share?text=...`).

### Compilazione dai sorgenti

```bash
npm install
npm run build
npx cap sync android

cd android
./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

Su Windows usa `gradlew.bat` con JDK 21 (`JAVA_HOME`) e l'SDK Android (`ANDROID_HOME`).

### Release firmata

Crea un keystore dentro `android/`:

```bash
cd android
keytool -genkey -v -keystore monolith-release.jks -alias monolith -keyalg RSA -keysize 2048 -validity 10000
```

Poi crea `android/keystore.properties` (è ignorato da Git):

```properties
storeFile=monolith-release.jks
storePassword=your-store-password
keyAlias=monolith
keyPassword=your-key-password
```

Esegui `cd android && ./gradlew assembleRelease`. L'APK firmato viene scritto in `android/app/build/outputs/apk/release/app-release.apk`. Conserva una copia del file `.jks` e delle password, perché Android accetta aggiornamenti solo firmati con la stessa chiave.

Installa un APK su un telefono collegato con `adb install -r MONOLITH-1.1.0.apk`.

## Web / PWA

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # typechecks, then builds dist/ with the service worker
npm run preview
```

Apri la build di produzione sul telefono e scegli **Aggiungi alla schermata Home**. Il manifest include scorciatoie per acquisire un'attività, avviare una sessione di concentrazione da 25 minuti e aprire le abitudini.

### Demo pubblica

Aggiungi `?demo=1` oppure apri `/demo` su qualsiasi deployment — per esempio `https://your-host/?demo=1&lang=it` o `https://your-host/demo?lang=fr` — per aprire una sandbox usa e getta con dati di esempio. Salta la configurazione iniziale, carica un set di esempio localizzato una volta per giorno locale, usa un proprio database IndexedDB (`monolith-demo`) e il namespace localStorage `monolith.demo.*`, e mostra un banner con il pulsante **Apri app pulita**. L'app reale parte sempre vuota e non viene mai modificata dalla demo. I valori `lang` supportati sono `en`, `it`, `es`, `fr`, `de` e `pt`.

## Archiviazione e backup

- I contenuti sono salvati in un database IndexedDB chiamato `monolith`, gestito con Dexie. Nome del profilo, lingua, tema, timer, suono ambientale, preferenze di concentrazione (app bloccate, durata Monolith, sblocchi di emergenza) e credenziali di sincronizzazione sono conservati in `localStorage` sullo stesso dispositivo.
- **Esporta** crea `monolith-backup-YYYY-MM-DD-HHMM.json` con tutte e sei le tabelle e le preferenze, inclusi nome, lingua e tema.
- **Importa** convalida il file prima di sostituire i dati locali e segnala gli errori se il file non è valido.
- **Sincronizzazione Gist** è opzionale. Crea un token GitHub con lo scope `gist`, lascia vuoto l'ID Gist al primo push, poi copia l'ID restituito sugli altri dispositivi. Token e ID restano in `localStorage`.
- **Esportazioni di interoperabilità** (ZIP Markdown/CSV e ICS) sono separate dai backup JSON e pensate per Obsidian, Notion, fogli di calcolo e calendari; la cartella `notes/` dello ZIP è pronta da aprire come vault Obsidian.
- **Cancella tutti i dati** svuota il database. **Carica dati di esempio** nelle Impostazioni lo riempie con attività, abitudini, note e cronologia di esempio nella lingua selezionata.
- **Modalità demo** usa un database separato `monolith-demo` e chiavi di archiviazione `monolith.demo.*`, così non si mescola mai ai dati reali.

## Struttura del progetto

```text
src/            App React, database Dexie, funzionalità, store e stili
src/components/ UI riutilizzabile, Ambient Focus, card da condividere, card QR/NFC, sblocco lento
src/features/   Viste Oggi, attività, abitudini, note e impostazioni
src/utils/      Bridge nativo, canvas card, interoperabilità (ZIP/CSV/ICS), forza abitudini, audio ambientale, demo/storage
src/i18n/       Cataloghi dei messaggi, rilevamento lingua e dati di esempio localizzati
android/        Progetto Android Capacitor (livello Java nativo in android/app/src/main/java/app/monolith)
promo/          Sorgente della video promo e font
docs/           Banner, screenshot e asset promo renderizzati
scripts/        Script per icone, screenshot, promo e GIF
public/         Icone PWA e manifest
```

Design token e regole UI sono documentati in [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).

## Script

| Comando | Scopo |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo Vite su `127.0.0.1:5173` |
| `npm run typecheck` | Esegue `tsc --noEmit` |
| `npm run build` | Controlla i tipi e compila la PWA di produzione |
| `npm run icons` | Rigenera le icone PWA e Android da `public/icon.svg` |
| `npm run android:sync` | Compila, poi esegue `cap sync android` |
| `npm run android:apk` | Compila l'APK di debug |
| `npm run promo` | Renderizza video promo, poster e GIF (richiede Google Chrome) |
| `npm run promo:gif` | Rigenera solo `docs/promo/monolith-promo.gif` dall'MP4 orizzontale |
| `npm run screenshots` | Cattura configurazione iniziale e schermate dell'app in `docs/screenshots` (richiede il server di sviluppo) |

## Contribuire

Pull request e issue sono benvenute. Esegui `npm run typecheck` e `npm run build` prima di aprire una PR e mantieni le modifiche UI coerenti con [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).

## Licenza

[Apache-2.0](./LICENSE) © 2026 Jaskirat025.

Font inclusi: Plus Jakarta Sans e JetBrains Mono, SIL Open Font License (testi delle licenze in [`promo/fonts/`](./promo/fonts)). Icone: [Lucide](https://lucide.dev) (ISC).
