# ⚡ VelociType

A fast, minimal **typing speed test** built with vanilla HTML/CSS/JS — no frameworks, no build step, no dependencies.

## Features

- **Live stats** — WPM, accuracy, and countdown update every second while you type
- **Three modes** — 15s / 30s / 60s tests
- **Lyrics mode** — type your favorite song's lyrics in order, like typing out the song; edit `lyrics.js` and paste in any lines you want (they're auto-lowercased and cleaned)
- **Per-character feedback** — correct chars light up, mistakes are underlined in red; full backspace support
- **Smooth caret** — animated caret that follows your typing, with auto-scrolling lines
- **Results screen** — net WPM, raw WPM, accuracy, consistency score, and a canvas-drawn WPM-over-time chart
- **Personal best** — your top score persists via `localStorage`
- **Keyboard-first** — `Tab` instantly restarts; just start typing to begin

## Run it

No install needed — it's static:

```
open index.html          # or just double-click it
```

Or serve it locally:

```
npx serve .
```

## How WPM is calculated

- **Net WPM** = (correct characters ÷ 5) ÷ minutes elapsed
- **Raw WPM** = (all typed characters ÷ 5) ÷ minutes elapsed
- **Accuracy** = correct ÷ (correct + errors)
- **Consistency** = 100 − coefficient of variation of per-second WPM samples

## Stack

| Layer | Choice |
|-------|--------|
| Markup | Plain HTML |
| Styling | Hand-written CSS (custom properties, grid) |
| Logic | Vanilla ES2020 JavaScript |
| Chart | `<canvas>` 2D API |
| Fonts | JetBrains Mono + Inter |
