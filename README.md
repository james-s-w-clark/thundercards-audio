# ThunderCards Audio (Headphone-Swipe Prototype)

A zero-dependency static web prototype testing **eyes-free Mandarin micro-Pimsleur drills** controlled via **Bluetooth headphone earcup gestures** (e.g., Bose NC700, Sony WH-1000XM3) using the browser **Media Session API**.

## How Headphone Controls Map

| Earcup Gesture (NC700 / XM3) | Bluetooth AVRCP Event | Action |
| :--- | :--- | :--- |
| **Swipe forward** | `nexttrack` | **Got it!** (mark good, advance to next card) |
| **Swipe backward** | `previoustrack` | **Again / Replay** (replay slower at 0.78×, requeue 2 cards ahead) |
| **Double-tap** | `play` / `pause` | **Reveal / Replay now** (or Pause/Resume, toggleable) |

### Why the silent `<audio>` loop?
Browsers only route Bluetooth AVRCP transport events (`nexttrack`, `previoustrack`, etc.) to a page while an HTML `<audio>` element is actively playing. Web Speech API (`speechSynthesis`) alone does not claim the OS media session, so this prototype loops an in-memory silent WAV blob while a drill is active.

## Local Dev & Deploy

```bash
mise install
mise run dev      # http://localhost:8788
mise run deploy   # Deploy public/ to Cloudflare Pages
```
