<p align="center">
  <img src="./docs/banner.svg" alt="MONOLITH" width="100%" />
</p>

# MONOLITH

<p align="center">
  <a href="./README.md">English</a> · <a href="./README.it.md">Italiano</a>
</p>

MONOLITH is an offline-first Android app and installable PWA for tasks, habits, focus sessions, notes and mood. It starts with an empty database, asks for your name, language and theme on first launch, and keeps all data on your device. The interface is available in English, Italian, Spanish, French, German and Portuguese. There is no account, cloud or telemetry; the app only uses the network if you enable optional GitHub Gist sync. A disposable public demo is available at `?demo=1` or `/demo`.

<p align="center">
  <img alt="License: Apache 2.0" src="https://img.shields.io/badge/License-Apache--2.0-C9A227?style=flat-square" />
  <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=04191f" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" />
</p>

<p align="center">
  <a href="https://github.com/Jaskirat025/monolith/releases/latest">
    <img alt="Download the Android APK" src="https://img.shields.io/badge/Download-Android%20APK-D8B46A?style=for-the-badge&logo=android&logoColor=0B1917" />
  </a>
</p>

## Preview

<a href="./docs/promo/monolith-promo.mp4">
  <img src="./docs/promo/monolith-promo.gif" alt="MONOLITH preview" width="100%" />
</a>

A 25-second promo rendered from code. It is also available as a [16:9 MP4](./docs/promo/monolith-promo.mp4), a [9:16 vertical MP4](./docs/promo/monolith-promo-vertical.mp4), a [1:1 square MP4](./docs/promo/monolith-promo-square.mp4), and [landscape](./docs/promo/monolith-poster.png) / [vertical](./docs/promo/monolith-poster-vertical.png) / [square](./docs/promo/monolith-poster-square.png) posters. The source is in [`promo/`](./promo); run `npm run promo` to rebuild the videos, posters and GIF.

## Screenshots

<p align="center">
  <img src="./docs/screenshots/onboarding.png" alt="First-run setup" width="19%" />
  <img src="./docs/screenshots/today.png" alt="Today" width="19%" />
  <img src="./docs/screenshots/tasks.png" alt="Tasks" width="19%" />
  <img src="./docs/screenshots/habits.png" alt="Habits" width="19%" />
  <img src="./docs/screenshots/notes.png" alt="Notes" width="19%" />
</p>

From left to right: first-run setup, Today, Tasks, Habits and Notes. The screenshots are captured with a fresh browser profile; run `npm run dev` and `npm run screenshots` to regenerate them.

## Features

- First launch asks for your name, lets you pick one of six languages (English, Italiano, Español, Français, Deutsch, Português) and choose Midnight Emerald or Pure OLED. The language is detected from your device and can be changed at any time in Settings. Nothing is preloaded, but you can load sample data from Settings if you want to explore the app.
- The interface, dates, number formats, omni-bar tokens and sample data are localized. Switching language updates the app immediately.
- Tasks support nested subtasks, priorities, tags, due dates and times, recurring schedules, swipe actions, drag-to-reorder, a Pomodoro timer and full-screen Ambient Focus.
- Habits can be check-off, numeric or timed. Each one has a progress ring, streak tracking, streak freezes, a 52-week heatmap and a gentle strength score (exponentially weighted completion over up to 365 days). A missed yesterday can be repaired once per rolling week.
- Notes support Markdown checklists, pinning, search and a calendar strip. A note or checklist item can be promoted to a task.
- The quick capture bar on Today understands natural tokens like `#tag`, `!high`, `today 18:00` and `every day`. The command palette opens with <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd>.
- **Deep Focus and Monolith Mode.** Ambient Focus offers 25/40/60/90-minute sessions and zero-asset procedural soundscapes (brown noise, rain, fireplace, deep drone) synthesized with the Web Audio API. Monolith Mode (default 40 minutes) seals the session: Escape and accidental exits are ignored, and pausing, ending, resetting or closing needs a deliberate 4-second hold. On Android it can also seal distracting apps, turn on Do Not Disturb and show a full-screen seal with one or two 5-minute emergency unlocks per session.
- **Share cards, Wrapped and focus pledge.** Render a Week recap, yearly Wrapped, Focus pledge or thermal-paper offline receipt entirely on-device as PNG cards, then share via the Android share sheet, the Web Share API or download. A printable QR/NFC focus card starts Monolith Mode with `monolith://focus?min=N&monolith=1` on Android, or a web link in any browser.
- **Interoperability.** Export Obsidian-ready Markdown, CSV and notes in a ZIP, and dated tasks as an `.ics` calendar. Import `.md`, `.markdown`, `.txt`, `.csv` and `.zip` files from Notion, Obsidian, Todoist or TickTick; imports append with duplicate protection and never leave the device.
- **Public demo.** Open `?demo=1` or `/demo` to explore with sample data in a fully separate sandbox (its own IndexedDB database and localized storage namespace) that never touches the real app; add `?lang=it` (or `en`, `es`, `fr`, `de`, `pt`) for shareable localized demos.
- **Android extras.** The Android app adds a home-screen widget with today's plan, a share target for capturing text, Quick Settings tiles for Monolith Mode and quick capture, launcher shortcuts, a foreground focus-timer notification and the app-sealing layer. The PWA degrades gracefully with all non-native features.
- Data stays on the device. JSON export/import and optional GitHub Gist sync are available in Settings.

## Deep Focus and Monolith Mode

Ambient Focus is the full-screen focus timer available on Android and the web. Soundscapes are synthesized locally (no audio files, no network), and sessions can run 25, 40, 60 or 90 minutes. Monolith Mode is the sealed variant: it uses the configured length (40 minutes by default), ignores <kbd>Esc</kbd> and accidental exits, and gates pause, end, reset and close behind a 4-second hold.

On Android, Monolith Mode can additionally:

- seal apps you pick from the launchable-app picker while the session is active, showing a full-screen MONOLITH seal that requires a 4-second hold or an emergency unlock (1–2 per session, each granting a 5-minute grace period);
- turn on Do Not Disturb when notification policy access is granted, and restore it afterwards;
- keep an ongoing notification with the remaining focus time through a foreground service.

These native capabilities are optional and work only with local data:

- **Accessibility service.** `AppBlockerAccessibilityService` checks which package is in the foreground only while a focus session is active and opens the seal overlay if that package is in your blocked list. It never reads screen content, keystrokes or notifications and sends nothing off the device. Enable it from Android Settings → Accessibility; the app links there.
- **Do Not Disturb access.** Requested through notification policy access and only toggled while Monolith Mode is running.
- **Notifications.** Android 13+ asks for notification permission so the ongoing focus-timer notification can be shown.

The app discovers launchable apps through a standard launcher `<queries>` declaration and does not request `QUERY_ALL_PACKAGES`. Without these permissions, or on the web/PWA, everything else keeps working and Settings explains which controls are Android-only.

## Languages

MONOLITH ships with six interface languages: English, Italiano, Español, Français, Deutsch and Português. On first launch the app picks the first supported language from the device settings and falls back to English. You can switch language during onboarding or later from Settings; the choice is saved locally and included in JSON backups. Dates and weekday/month labels use the browser's `Intl` formatting for the selected language, and sample data is generated in that language when loaded.

To add another language, create a catalog in `src/i18n/messages/`, register it in `src/i18n/locales.ts` and `src/i18n/index.ts`, and add its sample content to `src/i18n/sample.ts`.

## Omni-bar syntax

Type into the capture bar on **Today** and the tokens resolve live below the input. The canonical English tokens work in every language, and each language also accepts its own words.

| Input | Result |
| --- | --- |
| `Ship the release notes #work !high today 18:00` | Task, high priority, tag `work`, due today at 18:00 |
| `Book flights tomorrow` | Task due tomorrow |
| `Stretch every day` | Recurring task, daily |
| `Inbox zero weekdays` | Recurring task, Monday to Friday |
| `/n Architecture notes #dev` | Note created immediately |
| `/h Read 30m` | Timed habit, 30-minute target |
| `/h Water 8 glasses` | Numeric habit, 8 glasses |
| `/f 45 Deep work` | Opens Ambient Focus with a 45-minute session |

Localized examples:

| Language | Examples |
| --- | --- |
| Italiano | `/nota Idee #casa` · `/abitudine Leggi 20 pagine` · `/fuoco 40 minuti` · `Domani !alta Chiama Mario` · `Medita ogni giorno` |
| Español | `/nota Ideas #casa` · `/hábito Leer 20 páginas` · `/enfoque 40 minutos` · `Mañana !alta Llama a Mario` · `Medita cada día` |
| Français | `/nota Idées #maison` · `/habitude Lire 20 pages` · `/concentration 40 minutes` · `Demain !haute Appeler Mario` · `Méditer chaque jour` |
| Deutsch | `/notiz Ideen #zuhause` · `/gewohnheit Lesen 20 Seiten` · `/fokus 40 minuten` · `Morgen !hoch Mario anrufen` · `Meditieren jeden tag` |
| Português | `/nota Ideias #casa` · `/hábito Ler 20 páginas` · `/foco 40 minutos` · `Amanhã !alta Ligar para o Mario` · `Meditar todos os dias` |

Canonical tokens: `#tag` · `!high` `!med` `!low` · `today` `tomorrow` · `HH:MM` · `every day` `weekdays` · prefixes `/n` `/h` `/f`. Localized tokens cover modes (`/nota`, `/abitudine`, `/fuoco`…), priorities (`!alta`, `!haute`, `!hoch`…), dates (`domani`, `mañana`, `demain`, `morgen`, `amanhã`), recurrence (`ogni giorno`, `cada día`, `chaque jour`, `jeden tag`, `todos os dias`), weekdays and units (`bicchieri`, `vasos`, `verres`, `Gläser`, `copos`, `pagine`, `minuti`…).

## Android

The latest signed APK (version 1.1.0, versionCode 2) is attached to [GitHub Releases](https://github.com/Jaskirat025/monolith/releases/latest). It requires Android 8.0 or newer. Copy the APK to your phone and open it; allow installation from this source if Android asks. The app works fully offline.

The project is a Vite/React PWA wrapped with Capacitor 9 (`android/`). The WebView loads the bundled web assets, so no server is needed at runtime. The custom Capacitor plugin `MonolithNative` bridges the web store to the Java layer: app sealing, foreground focus service, Do Not Disturb, widget updates, pending launch actions (share target, deep links, widget/tile/shortcut extras) and the file share sheet. The web/PWA build treats every native call as a safe no-op.

Android entry points include the home-screen widget, Quick Settings tiles for Monolith Mode and quick capture, launcher shortcuts (Monolith, Capture, Wrapped, Receipt), the text share target, and the `monolith://` deep-link scheme (`monolith://focus?min=40&monolith=1`, `monolith://wrapped`, `monolith://receipt`, `monolith://share?text=...`).

### Build from source

```bash
npm install
npm run build
npx cap sync android

cd android
./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

On Windows use `gradlew.bat` with JDK 21 (`JAVA_HOME`) and the Android SDK (`ANDROID_HOME`).

### Signed release

Create a keystore inside `android/`:

```bash
cd android
keytool -genkey -v -keystore monolith-release.jks -alias monolith -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties` (it is ignored by Git):

```properties
storeFile=monolith-release.jks
storePassword=your-store-password
keyAlias=monolith
keyPassword=your-key-password
```

Run `cd android && ./gradlew assembleRelease`. The signed APK is written to `android/app/build/outputs/apk/release/app-release.apk`. Keep the `.jks` file and passwords backed up, because Android only accepts updates signed with the same key.

Install an APK on a connected phone with `adb install -r MONOLITH-1.1.0.apk`.

## Web / PWA

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # typechecks, then builds dist/ with the service worker
npm run preview
```

Open the production build on a phone and choose **Add to Home Screen**. The manifest includes shortcuts to capture a task, start a 25-minute focus session and open habits.

### Public demo

Append `?demo=1` or open `/demo` on any deployment — for example `https://your-host/?demo=1&lang=it` or `https://your-host/demo?lang=fr` — to open a disposable sandbox with sample data. It skips onboarding, seeds one localized sample set per local day, uses its own IndexedDB database (`monolith-demo`) and `monolith.demo.*` localStorage namespace, and shows a banner with an **Open clean app** button. The real app still starts empty and is never modified by the demo. Supported `lang` values are `en`, `it`, `es`, `fr`, `de` and `pt`.

## Storage and backup

- Content is stored in an IndexedDB database named `monolith`, managed with Dexie. The profile name, language, theme, timer, ambient sound, focus preferences (blocked apps, Monolith length, emergency unlocks) and sync credentials are kept in `localStorage` on the same device.
- **Export** creates `monolith-backup-YYYY-MM-DD-HHMM.json` with all six tables and preferences, including your name, language and theme.
- **Import** validates the file before replacing local data and reports errors if the file is invalid.
- **Gist sync** is optional. Create a GitHub token with the `gist` scope, leave the Gist ID empty on the first push, then copy the returned ID to other devices. The token and ID stay in `localStorage`.
- **Interoperability exports** (Markdown/CSV ZIP and ICS) are separate from JSON backups and are meant for Obsidian, Notion, spreadsheets and calendars; the ZIP `notes/` folder is ready to open as an Obsidian vault.
- **Clear all data** empties the database. **Load sample data** in Settings fills it with example tasks, habits, notes and history in the selected language.
- **Demo mode** uses a separate `monolith-demo` database and `monolith.demo.*` storage keys, so it never mixes with real data.

## Project structure

```text
src/          React app, Dexie database, features, store and styles
src/components/ Reusable UI, Ambient Focus, share cards, QR/NFC card, slow unlock
src/features/ Today, tasks, habits, notes and settings views
src/utils/    Native bridge, share-card canvas, interop (ZIP/CSV/ICS), habit strength, ambient audio, demo/storage
src/i18n/     Message catalogs, locale detection and localized sample data
android/      Capacitor Android project (native Java layer in android/app/src/main/java/app/monolith)
promo/        Promo video source and fonts
docs/         Banner, screenshots and rendered promo assets
scripts/      Icon, screenshot, promo and GIF scripts
public/       PWA icons and manifest
```

Design tokens and UI rules are documented in [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server on `127.0.0.1:5173` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run build` | Typecheck and build the production PWA |
| `npm run icons` | Regenerate PWA and Android icons from `public/icon.svg` |
| `npm run android:sync` | Build, then run `cap sync android` |
| `npm run android:apk` | Build the debug APK |
| `npm run promo` | Render the promo videos, posters and GIF (requires Google Chrome) |
| `npm run promo:gif` | Rebuild only `docs/promo/monolith-promo.gif` from the landscape MP4 |
| `npm run screenshots` | Capture onboarding and the app screens into `docs/screenshots` (requires the dev server) |

## Contributing

Pull requests and issues are welcome. Run `npm run typecheck` and `npm run build` before opening a PR, and keep UI changes consistent with [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).

## License

[Apache-2.0](./LICENSE) © 2026 Jaskirat025.

Bundled fonts: Plus Jakarta Sans and JetBrains Mono, SIL Open Font License (license texts in [`promo/fonts/`](./promo/fonts)). Icons: [Lucide](https://lucide.dev) (ISC).
