# Poker AI Arena

A sophisticated web-based platform for playing and testing card game AIs. Built with React, Phaser, and a custom Behavior Tree AI engine.

![Game Screenshot](./public/screenshot.png)

## 🎮 Overview

Poker AI Arena is a multi-game platform designed to demonstrate advanced AI behaviors in various card games. It combines modern web technologies with high-performance game rendering to create an immersive environment for both human players and AI agents.

## 🚀 Features

- **Multi-Game Support**:
    - **Big Two (Choi Dai Di)**: Full implementation with standard rules, complex hand evaluation, and strategic AI.
    - **Old Maid**: A fun, fast-paced game with AI logic.
    - **Extensible Architecture**: Designed to easily add more games like Texas Hold'em, Blackjack, and Hearts.
- **Advanced AI Engine**:
    - **Behavior Trees**: Modular and hierarchical AI decision-making.
    - **Rule-Based AI**: Fast and efficient card play logic.
- **High-Performance Rendering**:
    - Powered by **Phaser 4** for smooth card animations and 2D/3D table environments.
    - Responsive HUD built with **React** and **Tailwind CSS**.
- **State Management**:
    - Robust game state tracking using **Zustand** and **Immer**.
- **Developer Tools**:
    - Built-in Debug Panel and State Inspector for real-time monitoring of AI decisions and game flow.

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, TypeScript
- **Game Engine**: Phaser 4
- **Styling**: Tailwind CSS 4
- **State Management**: Zustand, Immer
- **AI Architecture**: Behavior Trees (Custom Implementation)

## 📦 Getting Started

### Prerequisites

- Node.js (Latest LTS version recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Justin21523/poker-ai-arena.git
   cd poker-ai-arena
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

## 🏗️ Project Structure

- `src/core`: Core logic including the AI engine, card utilities, and base game engine.
- `src/games`: Game-specific implementations (rules, state, and specialized AI).
- `src/phaser`: Phaser scenes, object managers, and asset configurations.
- `src/store`: Global state stores for game, UI, and debugging.
- `src/components`: React components for menus, HUDs, and developer tools.

## 🤝 Contributing

Contributions are welcome! Whether it's adding a new game mode, improving AI behavior, or enhancing the UI, feel free to open a PR.

---
Built with ❤️ by Justin
