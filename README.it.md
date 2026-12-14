<p align="center">
  <img src="./docs/banner.svg" alt="MONOLITH" width="100%" />
</p>

# MONOLITH

<p align="center">
  <a href="./README.md">English</a> · <a href="./README.it.md">Italiano</a>
</p>

MONOLITH è un'app Android offline-first e una PWA installabile per attività, abitudini, sessioni di concentrazione, note e umore. Parte con un database vuoto, al primo avvio chiede il tuo nome, la lingua e il tema, e tiene tutti i dati sul tuo dispositivo. L'interfaccia è disponibile in inglese, italiano, spagnolo, francese, tedesco e portoghese. Non ci sono account né server: l'app usa la rete solo se attivi la sincronizzazione opzionale con GitHub Gist.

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

Una promo di 16 secondi generata da codice. È disponibile anche come [MP4 16:9](./docs/promo/monolith-promo.mp4), [MP4 verticale 9:16](./docs/promo/monolith-promo-vertical.mp4) e poster [orizzontale](./docs/promo/monolith-poster.png) / [verticale](./docs/promo/monolith-poster-vertical.png). Il sorgente è in [`promo/`](./promo); esegui `npm run promo` per rigenerare video, poster e GIF.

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
- Le abitudini possono essere di tipo check, numerico o a tempo. Ognuna ha un anello di progresso, conteggio delle serie, freeze per proteggere la serie e una heatmap di 52 settimane.
- Le note supportano checklist Markdown, pin, ricerca e una striscia calendario. Una nota o una voce di checklist può essere promossa ad attività.
- La barra di acquisizione rapida di Oggi riconosce token naturali come `#tag`, `!high`, `today 18:00` e `every day`. La palette dei comandi si apre con <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd>.
- I dati restano sul dispositivo. Esportazione/importazione JSON e sincronizzazione opzionale con GitHub Gist sono disponibili nelle Impostazioni.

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

L'ultimo APK firmato è allegato alle [GitHub Releases](https://github.com/Jaskirat025/monolith/releases/latest). Richiede Android 8.0 o successivo. Copia l'APK sul telefono e aprilo; consenti l'installazione da questa origine se Android lo chiede. L'app funziona completamente offline.

Il progetto è una PWA Vite/React avvolta con Capacitor 9 (`android/`). La WebView carica gli asset web inclusi nel pacchetto, quindi a runtime non serve alcun server.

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

Installa un APK su un telefono collegato con `adb install -r MONOLITH-1.0.0.apk`.

## Web / PWA

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # typechecks, then builds dist/ with the service worker
npm run preview
```

Apri la build di produzione sul telefono e scegli **Aggiungi alla schermata Home**. Il manifest include scorciatoie per acquisire un'attività, avviare una sessione di concentrazione da 25 minuti e aprire le abitudini.

## Archiviazione e backup

- I contenuti sono salvati in un database IndexedDB chiamato `monolith`, gestito con Dexie. Nome del profilo, lingua, tema, timer e credenziali di sincronizzazione sono conservati in `localStorage` sullo stesso dispositivo.
- **Esporta** crea `monolith-backup-YYYY-MM-DD-HHMM.json` con tutte e sei le tabelle e le preferenze, inclusi nome, lingua e tema.
- **Importa** convalida il file prima di sostituire i dati locali e segnala gli errori se il file non è valido.
- **Sincronizzazione Gist** è opzionale. Crea un token GitHub con lo scope `gist`, lascia vuoto l'ID Gist al primo push, poi copia l'ID restituito sugli altri dispositivi. Token e ID restano in `localStorage`.
- **Cancella tutti i dati** svuota il database. **Carica dati di esempio** nelle Impostazioni lo riempie con attività, abitudini, note e cronologia di esempio nella lingua selezionata.

## Struttura del progetto

```text
src/        App React, database Dexie, funzionalità e stili
src/i18n/   Cataloghi dei messaggi, rilevamento lingua e dati di esempio localizzati
android/    Progetto Android Capacitor
promo/      Sorgente della video promo e font
docs/       Banner, screenshot e asset promo renderizzati
scripts/    Script per icone, screenshot, promo e GIF
public/     Icone PWA e manifest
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
