# cocos-2048

A tiny Cocos Creator side project: 2048 + Water Sort, two mini-games switched via one in-game menu.

Built to fill the gaps between vibecoding sessions — those 10-second-to-2-minute waits while the editor compiles, the model thinks, or CI queues. Pressing arrow keys beats scrolling. Nothing fancy, no production aspirations; open-sourced in case anyone wants to lift a piece.

## Screenshots

_Add three screenshots here — main menu, 2048 gameplay, water-sort gameplay._

> By [YHlorra](https://github.com/YHlorra) · [MIT License](LICENSE)

| 2048 | Water Sort |
| --- | --- |
| Classic 4×4 swipe-to-merge. Arrow keys or WASD. | Pour colored liquids between test tubes until each tube holds a single color. Mouse / touch. |
| Score + best score persisted to `localStorage`. | 20-level campaign, undo, restart, deadlock detection, snapshot resume. |

Both games share one Cocos scene and a single menu that switches between them.

---

## Tech stack

- **Engine**: Cocos Creator 3.8.8
- **Language**: TypeScript with `@ccclass` / `@property` decorators; ES module alias `cc`
- **Persistence**: `localStorage` (best score, level progress, in-progress water-sort snapshots)
- **No build step**: scripts under `assets/*/scripts/` are compiled by the Cocos editor on open
- **Embedded tooling**: [funplay-cocos-mcp](https://github.com/FunplayAI/funplay-cocos-mcp) v0.4.0 — optional MCP server so external AI tools can drive the editor (autostart on port 8765). Vendored as a pinned snapshot under [`extensions/funplay-cocos-mcp/`](./extensions/funplay-cocos-mcp); thanks to the upstream maintainers.

The Water Sort engine is split into two layers:

- `assets/water-sort/scripts/core/` — pure TypeScript (`TubeData`, `TubeManager`, `GameManager`, `MoveRecord`, …) with **no Cocos imports**, so the puzzle logic is fully unit-testable
- `assets/water-sort/scripts/view/` — Cocos view layer (`GameScene`, `TubeView`, `InputController`, `AnimationController`, `TubeView`, …) that drives the same `GameManager` instance

The 2048 game keeps the simpler all-in-one style: a `Board` model, a `Tile` visual, and a keyboard `InputController`, all composed from one shell `GameApp` that runs the menu and the gameplay screens.

---

## Running

1. Install [Cocos Creator 3.8.8](https://docs.cocos.com/creator/3.8/manual/en/) (Dashboard → Editor → 3.8.8).
2. Open the Dashboard, **Open** this project folder. The first open regenerates `temp/tsconfig.cocos.json` and populates `assets/scenes/Game.scene/`; before that completes, TypeScript cannot resolve `cc` imports.
3. Wait for the editor to finish compiling scripts (watch the bottom-right status indicator).
4. Hit **▶** in the editor toolbar to launch the Web preview. Use the in-game menu to pick a game.

### Controls

| Game | Keys / input |
| --- | --- |
| 2048 | Arrow keys or WASD |
| Water Sort | Tap a tube to select, tap another to pour. Drag also works. |

### Headless / AI tooling

The embedded MCP server (`extensions/funplay-cocos-mcp/`, port `8765`) lets external tools read scene state and execute scene scripts without the editor UI. See its [README](./extensions/funplay-cocos-mcp/README.md) for the tool list.

---

## Project layout

```
NewProject/
├── assets/
│   ├── common/scripts/         # Shell: menu, 2048 game-over, score persistence
│   ├── game-2048/scripts/      # Board / Tile / keyboard input
│   ├── water-sort/scripts/
│   │   ├── core/               # Pure-TS puzzle logic
│   │   └── view/               # Cocos-bound UI / animation
│   ├── resources/              # Images loaded at runtime
│   ├── scene.scene             # Entry scene (binary)
│   └── settings/v2/packages/   # Editor settings
├── extensions/
│   └── funplay-cocos-mcp/      # Embedded MCP server
├── settings/                   # Editor profile settings
├── package.json                # Cocos project descriptor + npm metadata
├── tsconfig.json               # Extends the editor-generated base tsconfig
└── funplay-cocos-mcp.config.json
```

> Do **not** hand-edit `*.scene`, `*.prefab`, `*.meta` files; they are binary and UUID-bound. Use the Cocos editor or the MCP tools to mutate them.

---

## What's intentionally not in the repo

These are generated locally and live in `.gitignore`:

- `library/`, `temp/`, `build/`, `profiles/`, `local/`, `native` — Cocos-generated
- `node_modules/`
- IDE / editor scratch files (`.vscode/`, `.idea/`)
- AI / agent scratch (`.claude/`, `.opencode/`, `.omc/`, `.trae/`)
- Local research prototypes

---

## Credits

This project stands on two open-source shoulders. Both are MIT-licensed and reused here with attribution preserved:

- **[Cocos Creator](https://www.cocos.com/en/creator)** — the engine. Targets the 3.8.8 LTS line. The runtime, the `cc` module alias, the `UITransform` / `Graphics` / `tween` API surface — none of this project would exist without Cocos's work.
- **[funplay-cocos-mcp](https://github.com/FunplayAI/funplay-cocos-mcp)** — the embedded MCP server under `extensions/funplay-cocos-mcp/`, port 8765. It's what lets AI coding tools drive the editor without a UI. Vendored at upstream 0.4.0 with the full source + LICENSE retained in the bundle; thanks to the FunplayAI maintainers.

The puzzle logic itself (`core/TubeManager`, `core/GameManager`, `game-2048/Board`) is plain TypeScript with no engine imports — hand-written from the rules, no third-party puzzle libraries.

---

## License

[MIT](./LICENSE) © 2026 cocos-2048 contributors.

The bundled [`funplay-cocos-mcp`](./extensions/funplay-cocos-mcp) extension is also MIT, by Funplay — see its own [LICENSE](./extensions/funplay-cocos-mcp/LICENSE).
