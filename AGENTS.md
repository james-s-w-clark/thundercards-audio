# ⚡ ThunderCards (`AGENTS.md`)

Project context, architecture invariants, and workflow rules for **ThunderCards** (*"Flashcards that you hear first."*) — a zero-dependency static web prototype for eyes-free Mandarin audio-first recall drills controlled by Bluetooth headphone earcup gestures via the browser **Media Session API**.

## 1. Product Purpose & UX Contract

- **Core thesis:** Validate eyes-free SRS / audio-first spaced recall drills while walking or commuting using Bluetooth headphone earcup gestures (tested primarily against **Bose NC700** and **Sony WH-1000XM3**) without unlocking or looking at the phone.
- **Branding & trademark hygiene:** Always use our own brand voice (**"ThunderCards — Flashcards that you hear first."**) and generic method terms (*audio-first recall*, *timed recall pause*, *speak-aloud drills*) in user-facing copy, `<title>`, and metadata — avoid third-party trademarks (e.g., Pimsleur) in UI/marketing copy.
- **Interaction mapping (Bluetooth AVRCP -> Browser `MediaSession` -> Drill Engine):**
  - **Swipe forward** (`nexttrack` / `seekforward`) -> **Got it!** (ascending chime, increment completed count, advance immediately to next card).
  - **Swipe backward** (`previoustrack` / `seekbackward`) -> **Again + Slow Replay** (descending chime, requeue card `+2` slots ahead in `state.queue`, immediately replay Mandarin answer slower at `max(0.65, baseRate - 0.2)`).
  - **Double-tap** (`play` / `pause`) -> Configurable via `#tapModeSelect`:
    - `reveal` (default): **Reveal / Replay Answer** (reveals answer early during think pause, or replays slower if already revealed) while keeping the silent `<audio>` loop alive so mobile OSes never drop AVRCP routing.
    - `pause`: **Pause / Resume Session**.
- **Desktop / keyboard parity:** `ArrowRight` = Got it, `ArrowLeft` = Again, `Space` = Reveal / Replay (disabled while typing inside `textarea`, `input`, or `select`).

## 2. Repo Map

| Path | Responsibility |
| :--- | :--- |
| `public/index.html` | Single-page semantic markup: live drill stage, session controls, custom deck input, and live AVRCP event monitor |
| `public/app.js` | Self-contained IIFE: built-in Mandarin decks (`DECKS`), silent WAV generator, Web Audio chimes, Web Speech (`speechSynthesis`) TTS wrapper, Screen Wake Lock, `navigator.mediaSession` bindings, and drill state machine |
| `public/styles.css` | Zero-framework responsive mobile-first CSS using modern `light-dark()` tokens, system CJK font stack, and `prefers-reduced-motion` support |
| `mise.toml` | Local dev task (`dev`) |
| `.github/workflows/deploy-pages.yml` | GitHub Actions workflow deploying `public/` to GitHub Pages on push to `main` |
| `README.md` | Human-facing overview, headphone gesture table, features, and local dev / deploy quickstart |

## 3. Critical Technical Invariants (Do Not Break)

1. **Silent WAV `<audio>` anchor is mandatory for Bluetooth gestures:**
   - Mobile and desktop browsers (`iOS Safari`, `Android Chrome`, `macOS Chrome/Safari`) **do not** route Bluetooth AVRCP transport events (`nexttrack`, `previoustrack`, `play`, `pause`) to a tab that only uses `window.speechSynthesis` or short Web Audio oscillators.
   - `createSilentWavUrl()` + `startSilentAudio()` plays a looping in-memory 8 kHz PCM silent WAV at `volume = 0.01` with `playsinline` whenever a drill is active.
   - **User-gesture requirement:** `startSilentAudio()` and `ensureAudioCtx()` **must** be triggered synchronously/directly from a user gesture (`#startStopBtn` click) so mobile autoplay policies permit playback.
   - **Double-tap `pause` trap:** When `#tapModeSelect` is set to `"reveal"`, a headphone double-tap often emits `pause` from the OS. `handleHeadphoneTap()` intentionally resumes `state.silentAudio.play()` and forces `navigator.mediaSession.playbackState = "playing"` so the OS does not tear down the lock-screen / AVRCP session.
2. **Web Speech (`speechSynthesis`) reliability invariants:**
   - **Never call `cancel()` and `speak()` synchronously in the same tick:** Chrome/Safari frequently drop the new utterance or wedge `speechSynthesis`. Only call `cancel()` when `speaking || pending`, and delay `speak()` by `~60ms` when cancellation was needed.
   - **Prefer `localService` voices first:** Chrome's remote cloud voices (`localService === false`) frequently stall or silently fail after `cancel()` or outside fresh user gestures.
   - **Retain `state.activeUtterance`:** Holding a reference prevents Chrome GC from dropping `onend`/audio mid-flight.
   - **Utterance cancellation token (`state.utteranceToken`):** `window.speechSynthesis.cancel()` fires `onend` / `onerror` asynchronously across browsers. Always guard post-`await speak(...)` transitions with `stillActive` (`myToken === state.utteranceToken`) plus `state.running && !state.paused && state.currentCard === card` so rapid headphone swipes never advance or reveal stale cards.
3. **Zero-build, zero-dependency architecture:**
   - Keep `public/` directly runnable by any static file server (`python3 -m http.server` or Cloudflare Workers Static Assets) with **no** bundler, `npm install`, or framework build step unless explicitly requested by the user.
   - Escape any user/card text interpolated into `innerHTML` via `escapeHtml()` (or prefer `textContent`).
4. **Mandarin deck quality conventions:**
   - Built-in decks target natural conversational Mandarin (HSK 3->4 micro-Pimsleur, habit-breaker contrasts like `过` vs completed `了`, `餐厅` vs `酒店`, minimal `的`, `没` without `了`, and listening-first drills).
   - Every card has `{ en, zh, py }` with tone-marked Pinyin (`py`) and natural simplified Chinese punctuation (`zh`).

## 4. Local Dev & GitHub Pages Hosting

- **Commands:**
  ```bash
  mise run dev        # Serve public/ locally at http://localhost:8788
  ```
- **GitHub Pages (`https://james-s-w-clark.github.io/thundercards-audio/`):**
  - Pushing to `main` automatically deploys `public/` via [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml).
  - **HTTPS requirement on mobile:** Real iOS/Android headphone testing requires either `localhost` (USB port-forwarding) or an `https://` origin (GitHub Pages) so `navigator.wakeLock` and `navigator.mediaSession` work reliably on lock screens.

## 5. Verification Checklist Before Finishing Changes

- **Syntax check JS:** Run `node --check public/app.js` (or `mise exec --` equivalent) after editing `public/app.js` to guarantee zero syntax errors.
- **Browser & console verification:** For UI, audio, or state-machine edits, serve `public/` locally (`mise run dev`), exercise Start -> Think timer -> Reveal -> Again (`ArrowLeft`) -> Got It (`ArrowRight`) -> Stop, and confirm:
  - Zero console errors.
  - Lock-screen / `navigator.mediaSession.metadata` and `playbackState` update cleanly across phases (`idle` -> `prompt` -> `thinking` -> `answer`).
  - AVRCP / action events log cleanly in `#eventLog`.
  - Light and dark color schemes (`light-dark()`) remain legible with good contrast on mobile viewports (`375x812`).
- **Git hygiene:** Keep commits small, atomic, and conventional (`feat:`, `fix:`, `docs:`, `chore:`); never commit `.env` files, tokens, or `.wrangler/` cache artifacts.
