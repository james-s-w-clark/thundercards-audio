# AnkiDroid Feasibility Research: Hands-Free Headphone-Swipe Audio Flashcards

**Question:** Can the official Android **AnkiDroid** app natively deliver the ThunderCards experience — eyes-free, pocket-locked audio-first flashcards graded with Bluetooth headphone earcup swipes (Bose NC700 / Sony WH-1000XM3)?

**Short Answer:** **Not natively.** AnkiDroid can get *partway* there with TTS + Auto Advance + a screen-stay-awake hack, but it hits **two hard architectural walls** on Android:

1. **No native Bluetooth AVRCP media-button binding** (earcup swipes send Android `MediaSession` / media key events, whereas AnkiDroid's Controls menu binds keyboard/gamepad HID keys).
2. **No screen-off / background review loop** (turning off the screen or locking the phone pauses AnkiDroid's Auto Advance timer and halts TTS).

---

## Capability Comparison Matrix

| Requirement | AnkiDroid (Native) | AnkiDroid + Workarounds | ThunderCards (Web Media Session) | Dedicated Native Android App (`MediaSessionCompat`) |
| :--- | :--- | :--- | :--- | :--- |
| **Audio-first prompts (`en` -> pause -> `zh`)** | Partial (`{{tts}}` + Auto Advance) | Yes | Yes | Yes |
| **NC700 / XM3 earcup swipes (`nexttrack` / `previoustrack`)** | **No** (not detected in Key Binds) | Fragile (Tasker / MacroDroid / External Keyboard Helper Pro) | **Yes** (via silent `<audio>` + Media Session API) | **Yes** (first-class `MediaSessionCompat`) |
| **Screen off / phone locked in pocket** | **No** (pauses timers & TTS) | Workaround only (*Blackr* / OLED black overlay keeping screen awake) | Partial (works on mobile browsers while audio session stays active, varies by OS power policy) | **Yes** (Foreground Service with `mediaPlayback` type) |
| **Avoids Bluetooth standby clipping** | **No** (first ~0.5s of TTS often clipped) | Needs `silence.mp3` hack on cards | **Yes** (continuous silent WAV loop keeps A2DP awake) | **Yes** (continuous audio focus / silent stream) |
| **Full Anki FSRS / deck sync** | **Yes** (native) | **Yes** | Not yet (could import `.apkg` or sync via AnkiWeb/AnkiConnect) | Possible via AnkiDroid ContentProvider API! |

---

## Deep Dive: Where AnkiDroid Breaks Down

### 1. Bluetooth Headphone Gestures vs. HID Keyboards/Gamepads
- AnkiDroid's `Settings -> Controls -> Key Binds` supports **physical keyboards** and **Bluetooth HID gamepads / remotes** (e.g., 8BitDo Zero 2, cheap VR/ring clickers).
- Headphones like the **Bose NC700** and **Sony WH-1000XM3** do **not** act as HID keyboards. Their earcup swipes send **Bluetooth AVRCP** commands (`KEYCODE_MEDIA_NEXT`, `KEYCODE_MEDIA_PREVIOUS`, `KEYCODE_MEDIA_PLAY_PAUSE`), which Android routes to the active `MediaSession` (Spotify, Podcast Addict, Chrome media tab) — not to AnkiDroid's reviewer activity.
- **Workarounds** (Tasker, MacroDroid, or External Keyboard Helper Pro) can intercept media keys and simulate keystrokes/taps into AnkiDroid, but they are brittle across Android updates, require Accessibility permissions, and fight with music/podcast apps.

### 2. Screen-Off / Pocket Lock Kills the Review Loop
- AnkiDroid is designed around an active foreground `Activity`. When the screen turns off or the phone locks, Android suspends the activity, **stopping Auto Advance timers and TTS playback**.
- AnkiDroid maintainers have historically resisted background/lock-screen review modes (both due to Android lifecycle complexity and safety concerns around distracted driving).
- **Workaround:** Enable AnkiDroid's *Keep screen on* + run a black-screen overlay app (e.g., *Blackr*) so the screen stays logically awake in your pocket without accidental touches. This burns more battery than a true background audio service and still doesn't solve NC700/XM3 swipes natively.

### 3. Bluetooth A2DP Standby Clipping
- Many wireless headphones enter low-power audio standby after 2–3 seconds of silence. When AnkiDroid fires a short `{{tts}}` clip, the first syllable (~300–500ms) is frequently cut off while the A2DP stream wakes up.
- ThunderCards avoids this automatically because the low-volume silent WAV loop keeps the A2DP audio channel continuously warm.

---

## Practical Options & Best Path Forward

### Option A: Keep AnkiDroid, Change the Hardware (Fastest if you already live in Anki)
- Buy a tiny **Bluetooth HID remote / ring** (or 8BitDo Micro/Zero 2) paired with AnkiDroid's native Key Binds + Auto Advance + *Blackr* screen overlay.
- **Pros:** Zero dev work, native FSRS scheduling and AnkiWeb sync.
- **Cons:** Extra gadget to carry/charge, pocket screen-on hack, Bluetooth audio clipping.

### Option B: Validate UX with This Web Prototype First (Current Path)
- Use **ThunderCards** (`https://james-s-w-clark.github.io/thundercards-audio/`) on your phone with NC700 / XM3 during a real walk to verify whether **earcup swipes + timed audio recall** actually feels good or feels awkward.
- **Pros:** Zero install, instant iteration, already live.
- **Cons:** Browser `speechSynthesis` voices vary in quality; iOS/Android background tab throttling can still interrupt long pocket sessions.

### Option C: Thin Native Android Companion App Using the AnkiDroid API (Best Long-Term Architecture)
If the web prototype proves the UX is genuinely fun and sticky, the cleanest Android architecture is **not** replacing Anki's SRS database — it's building a tiny native Kotlin companion app that combines:
1. **Android Foreground Service (`mediaPlayback`) + `MediaSessionCompat`**: True lock-screen, screen-off, pocket-safe playback with native NC700/XM3 AVRCP swipe handling and zero browser quirks.
2. **AnkiDroid ContentProvider API** (`com.ichi2.anki.api`): Directly reads your existing AnkiDroid decks/cards on-device and writes review grades back into AnkiDroid's database — keeping all your existing decks, FSRS scheduling, and AnkiWeb sync intact.

---

## Recommendation

1. **Test this web prototype on a walk first** (10–15 minutes with NC700 or XM3) to validate whether swipe-forward / swipe-back grading feels natural.
2. If you love the loop, either:
   - Add **`.apkg` import** (client-side via `fflate` + `sql.js`) to the web app for zero-install testing with your own Mandarin deck, **or**
   - Build a minimal native Android Kotlin companion backed by `MediaSessionCompat` + AnkiDroid's API for true screen-off pocket reliability.
