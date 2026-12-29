# ⚡ ThunderCards

> **Flashcards that you hear first.**

A zero-dependency static web prototype for **eyes-free Mandarin audio-first recall drills** controlled via **Bluetooth headphone earcup gestures** (tested with Bose NC700, Sony WH-1000XM3, and standard AVRCP headsets) using the browser **Media Session API**.

Built for walking/commuting practice: put your phone in your pocket, hear the prompt first, speak aloud during the timed recall window, and swipe your earcup forward or back to grade and pace every card.

## Why L1 → L2 by Default? (Production vs. Recognition)

Most flashcard decks show or play the target language first (Mandarin → English). That trains **passive recognition and listening comprehension**, which is great for understanding input—but it doesn't force your brain to assemble sentences from scratch.

**ThunderCards defaults to L1 → L2 (English → Mandarin)** so every card is a miniature speaking rep:
- **L1 → L2 (English first):** Forces active recall—word choice, grammar, and tones—directly improving **speaking**.
- **L2 → L1 (Mandarin first):** Trains fast audio decoding—directly improving **listening** *(available via the **Listening First** deck)*.

## Headphone & Keyboard Controls

| Headphone Gesture (NC700 / XM3) | Media Session Event | Keyboard Shortcut | Drill Action |
| :--- | :--- | :--- | :--- |
| **Swipe forward** | `nexttrack` / `seekforward` | `→` (`ArrowRight`) | **Got it!** — ascending chime, advance to next card |
| **Swipe backward** | `previoustrack` / `seekbackward` | `←` (`ArrowLeft`) | **Again + Slow Replay** — descending chime, replay Mandarin slower (`-0.20×`), requeue 2 cards ahead |
| **Double-tap** | `play` / `pause` | `Space` | **Reveal / Replay Answer** (default) or **Pause / Resume** (configurable in Session Setup) |

## Features

- **3 Built-in Mandarin Decks + Custom Deck Import:**
  - *Audio-First Recall: Natural Mandarin (HSK 3→4)* — conversational English → Mandarin production prompts.
  - *Habit-Breaker Drills* — targeted contrasts (`过` vs completed `了`, `餐厅` vs `酒店`, minimal `的`, `没` without `了`).
  - *Listening First* — Mandarin audio prompt → recall meaning → English + Mandarin confirmation.
  - *Custom Cards* — paste tab- or `|`-separated `English | 汉字 | Pinyin` lines directly in the UI.
- **Timed Recall Pause:** Configurable `2.5s`, `4.0s`, `6.0s`, or manual wait before auto-revealing the spoken Mandarin answer.
- **Audio & Mobile Ergonomics:**
  - Subtle Web Audio cues distinguishing think-window start, *Got it*, *Again*, and deck completion.
  - Auto-detected `zh-*` Web Speech voices with adjustable Mandarin playback rate (`0.70×`–`1.20×`).
  - Optional Screen Wake Lock (`navigator.wakeLock`) to keep mobile browsers active while drilling.
  - Live **Headphone / AVRCP Event Monitor** panel showing every `MediaSession` event received from your headset.

## How It Claims Bluetooth Headphone Controls

Browsers only route Bluetooth AVRCP transport events (`nexttrack`, `previoustrack`, `play`, `pause`) to a web page while an HTML `<audio>` element is actively playing. Web Speech API (`speechSynthesis`) alone does not claim the OS media session, so ThunderCards Audio generates and loops an in-memory silent PCM WAV blob (`volume = 0.01`) while a drill is active and updates `navigator.mediaSession.metadata` with the current card.

## Research & Plans

- **[AnkiDroid Feasibility Research](./docs/ankidroid-feasibility.md)** — Can Android's AnkiDroid natively handle headphone-swipe, screen-off audio flashcards?
- **[UK Bluetooth HID Remotes Guide](./docs/uk-hid-remotes.md)** — Cheap, quality UK-available Bluetooth remotes (8BitDo Micro, Zero 2, rings) for 1–4 AnkiDroid grading.
- **[Android Companion App Plan](./docs/android-app-plan.md)** — Architecture and roadmap for a native Kotlin `MediaSessionService` companion wired to AnkiDroid's `FlashCardsContract` API (plus OSS prior art like `Flashdrive`).

## Project Structure

```text
.
├── public/
│   ├── index.html    # App shell, controls, custom deck input & AVRCP event log
│   ├── app.js        # Decks, silent WAV anchor, SpeechSynthesis, MediaSession & drill engine
│   └── styles.css    # Mobile-first light/dark UI (CSS light-dark() tokens)
├── wrangler.jsonc    # Cloudflare Workers Static Assets configuration
├── mise.toml         # Pinned wrangler CLI & dev/preview/deploy tasks
└── AGENTS.md         # Architecture invariants & workflow guide for AI coding agents
```

## Local Development & Cloudflare Deployment

**Live deployment (GitHub Pages):** https://james-s-w-clark.github.io/thundercards-audio/

Tooling is managed via [`mise`](https://mise.jdx.dev/):

```bash
mise install        # Install pinned wrangler CLI
mise run dev        # Serve public/ locally at http://localhost:8788
mise run preview    # Preview locally under Cloudflare Workers Static Assets runtime
mise run deploy     # Deploy public/ to Cloudflare Workers Static Assets
```

### Cloudflare Notes

- **Workers Static Assets (not legacy Pages):** Hosted as a Cloudflare Worker (`thundercards-audio`) serving static assets directly from `public/` via [`wrangler.jsonc`](./wrangler.jsonc). Wrangler v4 consolidates new static deployments onto Workers Static Assets — always deploy via `mise run deploy` (`wrangler deploy`), not `wrangler pages deploy`.
- **HTTPS for mobile headset testing:** Mobile browsers (`iOS Safari`, `Android Chrome`) require a secure context (`https://`) for Screen Wake Lock (`navigator.wakeLock`) and reliable lock-screen `MediaSession` controls, so test untethered phone + Bluetooth headphone sessions against the GitHub Pages HTTPS URL.
- **Room to grow on Workers:** Because the project already runs on the Workers platform, server-side endpoints (e.g., high-quality neural Mandarin TTS caching, cloud deck sync, or KV/D1 SRS state) can be added later by pointing `"main"` to a Worker script in `wrangler.jsonc` while keeping static `public/` assets served from the edge.
