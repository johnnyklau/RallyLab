# RallyLab

RallyLab is a 3D volleyball play viewer for coaches. You place players on a court and link them to show the ball's path, then orbit the camera to see the play from any angle. It works on phones and on desktop.

Built with React, [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) and [drei](https://github.com/pmndrs/drei), using Vite and TypeScript.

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

Requires Node 18+.

```sh
npm install
npm run dev       # start the dev server
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
npm run lint      # type-check only
```

## Using it

1. On the **Play Library** screen, click **+ New Play**, or open the example play.
2. Switch to **Editing** and use **+ Add** to place points and blockers. Drag them to move them.
3. Click **+ Add Link**, then tap two points to connect them. Open **Links** to adjust each arc.
4. Switch back to **Viewing** to orbit the camera. Drag to rotate, pinch or scroll to zoom, and drag with two fingers to pan. **Recenter** resets the camera.

## Project layout

```
src/
├── App.tsx              # switches between the Library and Editor screens; owns the play library
├── storage.ts           # localStorage load/save, first-run example play, JSON import/export
├── types.ts             # data model types (Library, PlayEntry, PlayData, ...)
├── constants.ts         # court geometry, role definitions, camera presets, responsive sizes
├── hooks/               # useHistory (undo/redo) and useResponsive
└── screens/
    ├── LibraryScreen.tsx, PlayCard.tsx
    ├── EditorScreen.tsx
    └── editor/          # 3D scene (Scene, Court, Net, PointOrb, BlockerMesh, LinkTube, ...) and the editor UI around it
```

## Docs

- [`docs/design-spec.md`](docs/design-spec.md) is the full design and behavior spec: layout, colors, scene geometry, interaction model, data schema and the places where the code differs from it.
- [`Volleyball Play Viewer.dc.html`](Volleyball%20Play%20Viewer.dc.html) is the original HTML/JS prototype. It's kept for reference only and doesn't run here, because it needs a runtime that isn't included.
- [`AGENTS.md`](AGENTS.md) sets up the issue tracker, triage labels and domain docs for coding agents.
