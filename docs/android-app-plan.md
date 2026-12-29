# ThunderCards Android Companion — Architecture & Build Plan

**Goal:** A thin, native Kotlin Android companion app — **"Flashcards that you hear first"** — that reads your **real AnkiDroid decks**, runs a true **screen-off / pocket-safe audio recall loop**, and accepts **Bluetooth headphone swipes (Bose NC700 / Sony WH-1000XM3)** *or* **Bluetooth HID 1–4 remotes (8BitDo Micro)**, writing grades straight back into AnkiDroid so FSRS scheduling and AnkiWeb sync remain 100% intact.

---

## 1. Existing Open Source (OSS) Landscape

Before writing code from scratch, check what already exists:

### `Timmahoney2000/Flashdrive` (Closest Existing OSS Project)
- **Repo:** https://github.com/Timmahoney2000/Flashdrive
- **What it already proves:**
  - Connects directly to **AnkiDroid's public `ContentProvider` API** (`Settings → Advanced → Enable AnkiDroid API`) — no deck export/import needed.
  - Runs an independent background/lock-screen audio service (`AnkiAutoService.kt`) with `MediaSession` controls and **Android Auto** integration.
  - Properly handles **Android Audio Focus** (pauses automatically for calls, Spotify, or navigation prompts).

### Broader Ecosystem Using `FlashCardsContract.ReviewInfo`
Auditing GitHub shows AnkiDroid's review API is battle-tested across many specialized companions, while **eyes-free walking + Bluetooth headphone-swipe audio** remains wide open:

| Project | Stars / Activity | Focus | Gap vs. ThunderCards |
| :--- | :---: | :--- | :--- |
| **[`Timmahoney2000/Flashdrive`](https://github.com/Timmahoney2000/Flashdrive)** | ★2 · Jul 2026 | Hands-free TTS + `MediaSession` + Android Auto | Car-dashboard first, React Native wrapper, not tuned for walking headphone-swipe Mandarin drills / slow replay |
| **[`warleysr/pronki`](https://github.com/warleysr/pronki)** | ★22 · Dec 2025 | Pronunciation practice using real AnkiDroid decks (`AnkiDroidAPI.kt`) | Screen-on UI, not pocket/AVRCP |
| **[`unalkalkan/AnkiDroid-Companion`](https://github.com/unalkalkan/AnkiDroid-Companion)** | ★59 · Nov 2026 | Extra AnkiDroid utility helpers | Utility toolkit, not an audio player |
| **[`wlky/AnkiDroid-Wear`](https://github.com/wlky/AnkiDroid-Wear)** & **`nikosavola/Wear-for-AnkiDroid`** | ★65 · Dec 2026 | Wear OS smartwatch companions syncing grades back to AnkiDroid | Wrist-screen focused |
| **[`sypianski/garmanki`](https://github.com/sypianski/garmanki)** | ★6 · Dec 2026 | Garmin watch companion (`AnkiDroidClient.kt`) | Watch-based |
| **[`BenoitMarchand/Micro_Review_for_AnkiDroid`](https://github.com/BenoitMarchand/Micro_Review_for_AnkiDroid)** | Play Closed Test | Quick card bursts from lock screen / notifications / widgets | Visual micro-reviews |
| **[`ankimcp/ankidroid-mcp`](https://github.com/ankimcp/ankidroid-mcp)** | ★4 · Dec 2026 | MCP bridge for Claude/ChatGPT/Gemini voice/chat reviews | Requires AI voice chat + tunnel, not offline/zero-cost |

### Upstream AnkiDroid Stance (Why Companion Apps Exist)
- AnkiDroid (`ankidroid/Anki-Android`, GPL-3.0) explicitly declined screen-off / background review in Issue [#5112](https://github.com/ankidroid/Anki-Android/issues/5112) (*"No, AnkiDroid is not going to be adding screen off functionality... it's a whole 'nother thing"*).
- AnkiDroid's reviewer is tied to a foreground `Activity` + `WebView`, so maintainers intentionally expose `FlashCardsContract` for independent companions instead of bloating core.

### Hardware Note: Why People Buy Stouchi / 8BitDo Remotes (and Why They Fit ThunderCards Better)
- Most buyers of the **Stouchi Anki ring** or **8BitDo Micro** are **med/law students** doing 500–1,000 visual cards/day on an iPad, laptop, desk, treadmill, or in bed—using the remote purely for posture/ergonomics so they don't reach for the screen/keyboard.
- For **commuting/walking with AnkiDroid**, a remote alone still hits AnkiDroid's screen-off limitation (requiring *Blackr* black-screen overlays). Paired with **ThunderCards' screen-off `MediaSessionService`**, however, a tiny ring or 8BitDo Micro actually makes total sense when you want full 1–4 FSRS grading without raising your hand to swipe headphones.

- **Where ThunderCards differs (why a dedicated FOSS Kotlin build still makes sense):**
  1. **Walking + headphone-swipe UX first** (NC700/XM3 AVRCP `next`/`previous`/`play-pause` mapped to *Got it*, *Again + slow Mandarin replay*, and *Reveal/Replay*), rather than car-dashboard Android Auto first.
  2. **Language-learner audio loop:** Bilingual TTS (`en-GB` prompt → configurable think pause → `zh-CN` answer + slow replay), plus playback of **embedded Anki `[sound:*.mp3]` clips** when present instead of TTS-only.
  3. **Pure lightweight Kotlin + Media3** (Flashdrive wraps a React Native / JS shell around native Android services; a pure Kotlin app is smaller, faster, and easier to maintain).
  4. **Dual input support:** Works eyes-free with **2-button headphone swipes** (mapping to Anki's `Again (1)` and `Good (3)` — which pairs cleanly with FSRS!) *and* optionally supports **4-button HID remotes** (8BitDo Micro `1–4`).

> **Smart Phase 0:** Sideload a release APK from `Timmahoney2000/Flashdrive` for 10 minutes on your Android phone first to verify how smoothly AnkiDroid's API behaves with your actual Mandarin deck on your current Android version.

---

## 2. Verified AnkiDroid API Integration (`FlashCardsContract`)

AnkiDroid exposes a stable `ContentProvider` API (`com.ichi2.anki.api`, authority `content://com.ichi2.anki.flashcards`) that supports **both reading due cards and submitting 1–4 review grades**:

- **Permission required:** `com.ichi2.anki.permission.READ_WRITE_DATABASE` (user grants once + enables *AnkiDroid API* in `Settings → Advanced`).
- **List decks:** Query `FlashCardsContract.Deck.CONTENT_ALL_URI` (`DECK_ID`, `DECK_NAME`, `DECK_COUNTS`).
- **Fetch due review queue:** Query `FlashCardsContract.ReviewInfo.CONTENT_URI` with selection `"limit=?, deckID=?"` and args `arrayOf("20", deckId.toString())`.
- **Read card content:** Query `FlashCardsContract.Note.CONTENT_URI` / `Card` projections to extract the fields (`flds`), strip HTML, detect `[sound:filename.mp3]` tags, and resolve card front/back templates.
- **Submit a grade (`1=Again, 2=Hard, 3=Good, 4=Easy`):**
  ```kotlin
  val values = ContentValues().apply {
      put(FlashCardsContract.ReviewInfo.NOTE_ID, noteId)
      put(FlashCardsContract.ReviewInfo.CARD_ORD, cardOrd)
      put(FlashCardsContract.ReviewInfo.EASE, ease) // 1..4
      put(FlashCardsContract.ReviewInfo.TIME_TAKEN, elapsedMs)
  }
  contentResolver.update(FlashCardsContract.ReviewInfo.CONTENT_URI, values, null, null)
  ```
- **Bury / Suspend:** Same `update()` call with `BURY = 1` or `SUSPEND = 1` (omitting `EASE` and `TIME_TAKEN`).

> **Gotcha to verify in Phase 1:** Confirm how AnkiDroid's media directory (`collection.media`) is accessed under Android Scoped Storage (SAF folder pick vs. TTS-only fallback) if your Mandarin cards contain pre-recorded native MP3s.

---

## 3. Core Android Architecture (Kotlin + Media3)

```text
┌────────────────────────────────────────────────────────────────┐
│  Jetpack Compose UI (Deck Picker, Field Mapper, Pause/Speed)   │
│  Binds to MediaController (optional — UI can be backgrounded)  │
└──────────────────────────────┬─────────────────────────────────┘
                               │ Media3 MediaController
┌──────────────────────────────▼─────────────────────────────────┐
│  ThunderPlaybackService : MediaSessionService                  │
│  foregroundServiceType="mediaPlayback" (screen-off safe!)      │
│                                                                │
│  ├── MediaSession (AVRCP: NC700/XM3 swipes + Lock Screen UI)   │
│  ├── AudioFocusManager (auto-pause on calls / Maps nav)        │
│  ├── DrillStateMachine (Prompt → Think → Answer → Grade)       │
│  ├── AudioEngine                                               │
│  │     ├── Silent A2DP keep-alive track (zero standby clip)    │
│  │     ├── Android TextToSpeech (en-GB + zh-CN, slow replay)   │
│  │     ├── Chime tones (SoundPool / ToneGenerator)             │
│  │     └── Optional ExoPlayer for [sound:*.mp3] card audio     │
│  └── AnkiRepository (FlashCardsContract ContentResolver)       │
└────────────────────────────────────────────────────────────────┘
```

### Key Technical Decisions
1. **AndroidX Media3 (`MediaSessionService`)**: Standard modern replacement for legacy `MediaBrowserServiceCompat`. Handles lock-screen metadata, notification controls, and Bluetooth AVRCP (`COMMAND_SEEK_TO_NEXT`, `COMMAND_SEEK_TO_PREVIOUS`, `COMMAND_PLAY_PAUSE`) cleanly with the screen off.
2. **A2DP Keep-Alive**: Play an ultra-quiet/silent looping PCM buffer via `AudioTrack` during active think pauses so Bose NC700 / Sony XM3 never enter Bluetooth standby and clip the first syllable of Mandarin TTS.
3. **Headphone-Friendly 2-Button FSRS Mode**:
   - **Swipe Forward (`NEXT`)** → `EASE = 3` (**Good**) + ascending chime → next card.
   - **Swipe Back (`PREVIOUS`)** → `EASE = 1` (**Again**) + descending chime + slow `0.75×` Mandarin replay (and optionally wait for a forward swipe or auto-advance after replay).
   - **Double-Tap (`PLAY_PAUSE`)** → Configurable: *Reveal / Replay early* or *Pause / Resume*.
   - *(Note: FSRS works very well with binary Again/Good grading — many FSRS power users deliberately avoid Hard/Easy anyway.)*
4. **Optional HID 1–4 Grading**: When the app is foregrounded (or via a lightweight key handler), accept `1/2/3/4` or 8BitDo Micro buttons for full 4-grade reviews.

---

## 4. Phased Build Roadmap

### Phase 0 — Validation (Zero Code)
- Test the live web prototype (`https://james-s-w-clark.github.io/thundercards-audio/`) on 2–3 real walks with your NC700/XM3.
- Optionally sideload `Timmahoney2000/Flashdrive` to verify AnkiDroid API permissions and TTS voice quality on your Android phone.

### Phase 1 — Walking MVP (1–2 Weekends)
- Minimal Kotlin + Jetpack Compose project (`minSdk 26`, `targetSdk 35`).
- `AnkiRepository`: request `READ_WRITE_DATABASE`, list decks, fetch due cards, submit `Again (1)` / `Good (3)`.
- Simple **Field Mapping** screen per note type (e.g., *"Prompt = Meaning, Answer = Hanzi, Pinyin = Pinyin"* — saved in `DataStore`).
- `ThunderPlaybackService` (`MediaSessionService`) with Android `TextToSpeech`, silent A2DP keep-alive, chimes, and NC700/XM3 swipe handling with the screen locked in your pocket.

### Phase 2 — Real-World Language Polish
- **Embedded `[sound:...]` playback** via SAF access to `AnkiDroid/collection.media` (falls back to TTS when no audio file exists).
- **Audio Focus ducking/pausing** for incoming calls and Google Maps walking directions.
- **Session summary notification** (cards reviewed, Again %, streak).
- **Slow-replay toggle** and configurable repeat count (e.g., speak Mandarin answer 2× at `1.0×` then `0.8×`).

### Phase 3 — Optional Distribution / Side-Project Angle
- Clean onboarding flow (detects if AnkiDroid is installed and deep-links to enabling the API).
- Release open-source on GitHub / F-Droid, or low-friction paid/supporter release on Google Play (£2.99–£4.99 one-time unlock — a very natural fit for Anki power users who already buy £20 remotes!).
