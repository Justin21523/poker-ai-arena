# Poker AI Arena

## Project Overview

Poker AI Arena is a browser-based card-game AI sandbox built with React, Phaser, TypeScript, and Zustand. It currently focuses on playable Old Maid and Big Two modes, with AI decision traces and debug tools that make the engine easier to inspect.

## Problem Statement

Card-game AI projects are often hard to evaluate because the decision logic is hidden inside the game loop. This project exposes game state, legal actions, AI behavior, and render flow in a browser demo so the implementation can be reviewed without installing a desktop game engine.

## Target Users

- Interviewers reviewing frontend/game architecture.
- Developers experimenting with rule-based and behavior-tree AI.
- Students learning how React state, Phaser rendering, and game rules can work together.

## Features

- React/Vite single-page game shell.
- Phaser table rendering for game scenes.
- Old Maid and Big Two game mode registry.
- Rule-based and behavior-tree AI interfaces.
- Zustand stores for UI, game state, and debug settings.
- Debug panel for revealing cards and inspecting AI decisions.
- Production build stabilized for TypeScript 6.
- GitHub Pages deployment workflow.
- Repeatable screenshot and demo video capture script.

## Demo Preview

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Live Demo

Planned GitHub Pages URL:

```text
https://justin21523.github.io/poker-ai-arena/
```

## Screenshots

Generated screenshots are stored in:

```text
docs/demo/screenshots/
```

## Demo Video

The demo capture workflow records:

```text
docs/demo/video/demo-walkthrough.webm
docs/demo/video/demo-walkthrough.mp4
```

## Architecture

```mermaid
flowchart TD
  A[React app shell] --> B[Zustand UI store]
  A --> C[Game lobby]
  C --> D[GameEngine]
  D --> E[Game mode registry]
  E --> F[Old Maid rules]
  E --> G[Big Two rules]
  D --> H[AI players]
  D --> I[State events]
  I --> J[React HUD]
  I --> K[Phaser scene]
```

## User Flow

1. Open the menu.
2. Enter the lobby.
3. Choose a game mode and AI setup.
4. Start a game.
5. Watch the Phaser table and React HUD update from the same game state.
6. Use debug tools to inspect AI decisions or reveal cards.

## Data Flow

`GameEngine` owns the canonical game state and delegates rules to `src/games/*`. AI players receive legal actions and return decisions. Zustand stores expose the current state to React components. Phaser scenes subscribe to state changes and render the table.

## Tech Stack

- React 19
- Vite 8
- TypeScript 6
- Phaser 4
- Zustand
- Immer
- Tailwind CSS 4
- ESLint

## Installation

```bash
npm install
```

## Local Development

```bash
npm run dev
```

## Environment Variables

No environment variables are required.

For GitHub Pages builds:

```bash
GITHUB_PAGES=true npm run build
```

## Folder Structure

```text
src/core/       Framework-agnostic game engine, cards, AI helpers
src/games/      Old Maid and Big Two modes
src/phaser/     Phaser config, scenes, and render objects
src/components/ React layout, HUD, game, debug, and UI components
src/store/      Zustand stores
src/types/      Shared domain types
docs/demo/      Generated screenshots and video
scripts/        Demo capture workflow
```

## Main Routes / Pages

| Route | Purpose |
|---|---|
| `/` | Single-page game app with menu, lobby, game canvas, HUD, modal, and debug panel |

## Design System

The app uses a game-focused dark interface, high-contrast HUD panels, compact controls, and canvas-first table presentation. The surrounding React UI keeps debug controls visible without covering the main game.

## Mock Data

The app does not use external mock data. Demo state is generated locally from rules, seeded randomness, and AI player behavior.

## Testing

```bash
npm run lint
```

There is no dedicated automated gameplay test suite yet.

## Build

```bash
npm run build
```

Current build status: passing. Vite reports a large chunk warning because Phaser and game logic are bundled together.

## Deployment

The repo includes a GitHub Pages workflow that builds `dist/` and deploys it through GitHub Actions.

## Known Limitations

- Playable scope is Old Maid and Big Two.
- Additional typed game IDs are future expansion points, not complete modes.
- The game is more comfortable on desktop than on small mobile screens.
- Canvas gameplay needs more keyboard and screen-reader affordances.
- Bundle size should be improved with code splitting if the project grows.

## Future Improvements

- Add unit tests for game rules and AI legal-action selection.
- Code-split game modes and Phaser scenes.
- Add keyboard shortcuts for core gameplay actions.
- Improve mobile game controls.
- Add a replay viewer for seeded games.

## What I Learned

This project practices the boundary between deterministic game rules, AI decision logic, React state, and Phaser rendering. The portfolio upgrade also improved build stability and made the demo repeatable through screenshots, video, and GitHub Pages deployment.
