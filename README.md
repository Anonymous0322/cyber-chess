# CyberChess 3D — Phase 1

A cinematic, fully playable 3D chess prototype built with Next.js (App Router),
TypeScript, Tailwind CSS, Three.js / React Three Fiber and GSAP.

## Features

- Procedural low-poly chess pieces (no external 3D model files)
- Neon cyberpunk arena: obsidian tiles, metallic trim, cyan vs crimson sides
- Tactical high-angle camera with limited orbit / zoom
- Gliding piece movement and tap-to-select / tap-to-move touch controls
- Cinematic capture sequence: camera swoop, attack lunge, neon slash,
  shard shatter, micro-shake and Web Audio sound effects
- Local hotseat and AI opponent (easy / medium / hard)
- Responsive HUD, mobile bottom bar and tactical side panel
- Static export ready for Capacitor Android
- Supabase-authenticated public/private online rooms with live move synchronization

## Requirements

- Node.js 20.9+ (tested with Node 26)
- npm 10+

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production builds

```bash
npm run build     # static export to ./out
npm start         # serve ./out at http://localhost:3000
```

`next.config.ts` uses `output: "export"` and `images.unoptimized`, so the whole
game is plain static files. For Capacitor, copy the contents of `out/` into your
Android project's `webDir` (for example `www/`).

## Controls

| Input | Action |
| --- | --- |
| Tap / click a piece | Select it and show legal moves |
| Tap / click a highlighted square | Move there |
| Drag on the board | Orbit the camera (limited) |
| Mouse wheel / pinch | Zoom (limited) |
| `U` / `F` / `N` / `M` | Undo / flip / new game / mute |
| `Esc` | Close the mobile panel |

## Project structure

```
src/
  app/                 Next.js entry (layout, page, global styles)
  components/
    canvas/            R3F scene, board, pieces, camera director, FX
    ui/                HUD, side panel, mobile bar, dialogs
  store/               Zustand game store (chess.js + UI state)
  utils/               Chess logic, AI, audio, status helpers
scripts/
  serve.mjs            Dependency-free static preview server
```

## Scope

This is Phase 1: the browser/tablet prototype. Accounts, online multiplayer,
progression and store integration are intentionally out of scope.
