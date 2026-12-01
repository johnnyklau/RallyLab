# RallyLab

[![CI](https://github.com/johnnyklau/RallyLab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/johnnyklau/RallyLab/actions/workflows/ci.yml?query=branch%3Amain)
[![CodeQL](https://github.com/johnnyklau/RallyLab/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/johnnyklau/RallyLab/actions/workflows/github-code-scanning/codeql)

RallyLab is a 3D volleyball play viewer for coaches. You place players on a court and link them to show the ball's path, then orbit the camera to see the play from any angle. It works on phones and on desktop.

**Live demo: [rallylab.vercel.app](https://rallylab.vercel.app)**

![The example play in View mode: a passer, setter and hitter linked by glowing ball-path arcs over a wireframe court, with a blocker at the net](docs/screenshots/view-mode.jpg)

Built with React 19, [three.js](https://threejs.org), [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) and [drei](https://github.com/pmndrs/drei), using Vite and TypeScript. Tested with [Vitest](https://vitest.dev).

## Features

- **Play library:** create, rename, delete and open saved plays. A first run starts with an example play (Pass → Set → Hit).
- **Points for each role:** Server, Passer, Setter, Hitter and Hitting Point. Each role has its own color, height, movement limits and maximum count.
- **Blockers:** up to 3 at the net. They slide along the net only.
- **Ball-path links:** each link between two points is drawn as a parabolic arc. You can adjust a link's arc height or make it straight.
- **View and Edit modes:** in View mode you orbit, pan and zoom the camera. In Edit mode the camera is locked, so you can drag pieces without moving it.
- **Undo and redo** for every edit.
- **Saved in the browser:** plays are stored in `localStorage` on this device only. There's no backend and no account. Use JSON export and import to back up plays or move them to another device.
- **Responsive layout:** below 820px wide, the edit controls appear in a bottom sheet. On wider screens they appear in a sidebar.

## Getting started

Requires Node 24 or newer. `package.json` sets this in `engines`, and npm warns on older versions.

```sh
npm install
npm run dev       # start the dev server
npm test          # run the unit tests once
npm run lint      # lint with oxlint
npm run typecheck # type-check with tsc
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
```

## Tests and CI

The unit tests sit next to the code they cover:

- `src/storage.test.ts` covers loading and importing:
  - the first-run example play
  - damaged saved data, which is never overwritten and is backed up
  - import checks: repeated ids, links to missing points, and skipped plays
- `src/constants.test.ts` covers each role's movement limits and spawn positions, and the 820px mobile/desktop breakpoint.

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request and every push to `main`. It does a clean `npm ci` on Node 24, then lint, the type-check, the unit tests and the build. GitHub's CodeQL code scanning also runs on the repo.

Linting uses [oxlint](https://oxc.rs/docs/guide/usage/linter) with its TypeScript, React, React Hooks, import and Vitest rules (`.oxlintrc.json`). typescript-eslint doesn't support TypeScript 7 yet, and oxlint parses TypeScript itself.

## Using it

![Edit mode: the sidebar lists the pieces on court and the links, with the Passer → Setter link expanded to show its arc-height slider](docs/screenshots/edit-mode.jpg)

1. On the **Play Library** screen, click **+ New Play**, or open the example play.
2. Switch to **Editing** and use **+ Add** to place points and blockers. Drag them to move them.
3. Click **+ Add Link**, then tap two points to connect them. Open **Links** to adjust each arc.
4. Switch back to **Viewing** to orbit the camera. Drag to rotate, pinch or scroll to zoom, and drag with two fingers to pan. **Recenter** resets the camera.

## Project layout

```
src/
├── App.tsx              # switches between the Library and Editor screens; owns the play library
├── storage.ts           # localStorage load/save, import checks, damaged-data backup, JSON import/export
├── *.test.ts            # Vitest unit tests
├── types.ts             # data model types (Library, PlayEntry, PlayData, ...)
├── constants.ts         # court geometry, role definitions, camera presets, responsive sizes
├── hooks/               # useHistory (undo/redo) and useResponsive
└── screens/
    ├── LibraryScreen.tsx, PlayCard.tsx
    ├── EditorScreen.tsx
    └── editor/          # 3D scene (Scene, Court, Net, PointOrb, BlockerMesh, LinkTube, ...) and the editor UI around it
```

## Docs

- [`docs/design-spec.md`](docs/design-spec.md) has the design notes: layout, colors, scene geometry, the interaction model, the data schema, and where the app differs from the original prototype.
- [`docs/prototype/`](docs/prototype/) holds that prototype, a single HTML/JS file. It's kept for reference and doesn't run, because the component runtime it was written for isn't in this repo.
- [`AGENTS.md`](AGENTS.md) sets up the issue tracker, triage labels and domain docs for coding agents.

## How it was built

RallyLab was built with help from [Claude Code](https://claude.com/claude-code). Commits it contributed to carry a `Co-Authored-By: Claude` trailer, and the agent setup it uses is in `AGENTS.md` and `docs/agents/`. Pull requests, from #1 on, record how each change was checked.

## License

[MIT](LICENSE)
