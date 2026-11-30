# Design Spec: 3D Volleyball Play Viewer

> This is the original design handoff that RallyLab was built from. The implementation in `src/` now differs from it in a few places:
>
> - **Default camera** is **Broadcast**, not Net Cam. Net Cam starts too close to the net to show the full court in a phone's portrait layout (`DEFAULT_CAMERA_VIEW` in `src/constants.ts`).
> - **Scene fog** is `Fog(0x000000, 32, 75)`, not `14, 34`, so the default court view is fog-free (`src/screens/editor/Scene.tsx`).
> - **Navigation** switches screens with React state. There are no `/play/:id` routes yet.
> - **Net density and camera preset** are fixed constants with no settings UI.

## Overview
A coaching tool for building and reviewing volleyball plays in 3D. A coach places role-based points (server, passer, setter, hitter, hitting point) and up to 3 blockers on a volleyball court, links points together to define the ball's path, and tunes each path segment's arc height. A free-orbiting camera lets you view the play from any angle — including down at court level or from behind the net — on both desktop and mobile (phone-first, but desktop should be equally usable). Plays are saved to a personal library, with JSON export/import for backup and manual transfer between devices.

## About the Design Files
The file in this bundle (`Volleyball Play Viewer.dc.html`) is a **design reference built as a working HTML/JS prototype** — it demonstrates the exact intended look, data model, and interaction behavior, but it is not production code to import as-is. It uses a small proprietary component runtime (`support.js`, not included) to stream-render a single-file "component" — **do not try to run or reference support.js**. Treat the HTML/JS as fully-worked pseudocode: every interaction, camera behavior, geometry choice, and piece of state it implements should be recreated natively in **React** using **`@react-three/fiber`** (React Three Fiber) + **`@react-three/drei`**'s `OrbitControls` for the 3D layer, and ordinary React state/components for the UI chrome. This is the recommended stack — the scene graph, camera setup, and interaction logic below map almost directly onto r3f primitives.

## Fidelity
**High-fidelity.** Colors, spacing, camera framing, and all interaction behavior described below are final — recreate them precisely. The one open area is code structure/organization, which should follow whatever conventions the target repo already uses (or standard React/r3f conventions if this is a fresh project).

## App Structure
Two top-level screens, no routing required (a simple state switch is fine, though real routes — `/` and `/play/:id` — are preferable for shareable URLs and back-button support):

1. **Library** (home screen) — grid of saved plays.
2. **Editor** — the 3D court view for a single open play.

---

## Screen: Library

### Purpose
Landing screen. Lists all saved plays; lets the user create, rename, delete, export, and import plays.

### Layout
- Full-height scrollable page, `background:#000`.
- Content column, `max-width:960px`, centered, `padding:56px 40px 60px` (top/sides/bottom).
- Header row: "Play Library" title (30px/700/white/-0.01em) on the left; on the right, a horizontally wrapping button group: **Import**, **Export All**, **+ New Play**, in that order, `gap:10px`.
- Below the header, if an import just ran, a dismissible-feeling (not actually dismissible, just transient — clear on next action) inline message banner.
- If there are zero plays, a centered empty-state message: "No plays yet — create one to get started." (15px, `rgba(255,255,255,0.4)`, `padding:60px 20px`).
- Play grid: CSS grid, `grid-template-columns: repeat(auto-fill, minmax(250px, 1fr))`, `gap:18px`.

### Components

**Button (Import / Export All)** — pill, `padding:13px 20px`, `border-radius:999px`, `background:rgba(255,255,255,0.06)`, `border:1px solid rgba(255,255,255,0.16)`, text `14px/600/rgba(255,255,255,0.8)`.

**Button (+ New Play)** — pill, `padding:13px 24px`, `background:rgba(63,200,255,0.16)`, `border:1px solid rgba(63,200,255,0.45)`, text `14px/700/#3fc8ff`.

**Import message banner** — `padding:12px 16px`, `border-radius:10px`, `background:rgba(63,200,255,0.1)`, `border:1px solid rgba(63,200,255,0.3)`, text `13px/#3fc8ff`. Content: `"Imported {n} new, updated {n}."` or `"Import failed: not valid JSON."` / `"Import failed: unrecognized file."`.

**Play card** — `background:rgba(255,255,255,0.04)`, `border:1px solid rgba(255,255,255,0.12)`, `border-radius:16px`, `padding:20px`, flex column `gap:10px`, `position:relative`, clicking anywhere opens the play.
- Delete button: 26×26 circle, top-right (`top:12px; right:12px`), `background:rgba(255,255,255,0.08)`, ✕ glyph `13px/rgba(255,255,255,0.55)`. Stops propagation so it doesn't also open the play.
- Name: an inline-editable text input (borderless, transparent bg), `17px/700/white`, `width:82%`. Committing on blur renames the play (empty → falls back to "Untitled Play"). Clicking it must stop propagation (don't open the play).
- Meta line: `"{N} pieces · {N} links"` (singular "piece"/"link" when count is 1), `12px/rgba(255,255,255,0.4)`.
- Updated line: `"Edited {locale date} {locale time}"`, `11px/rgba(255,255,255,0.28)`.

### Interactions
- Click card body → open that play in the Editor.
- Click ✕ → delete the play immediately (no confirm dialog in the reference; consider adding one in production).
- Blur the name field → persist rename.
- Click **+ New Play** → create a new play with empty `points`/`blockers`/`links`, immediately open it in the Editor.
- Click **Export All** → download a JSON file named `volleyball-plays-{YYYY-MM-DD}.json` containing the entire library keyed by play id.
- Click **Import** → open a hidden `<input type="file" accept="application/json">`; on file selection, parse JSON, merge into the library (existing ids get overwritten/updated, new ids get added), persist, and show the result message.

---

## Screen: Editor

### Purpose
View and edit a single play's 3D layout: court, net, role points, blockers, and the ball-path links between points.

### Layout
Full-viewport, absolute-positioned overlay UI on top of a full-bleed canvas:
- `<canvas>` (or r3f `<Canvas>`) fills `position:absolute; inset:0`.
- Top-left: Library-back button + current play name + (in Edit mode) Undo/Redo.
- Top-right: mode toggle (View/Edit) + Recenter.
- Bottom (mobile) or right side panel (desktop): editing controls, only rendered when in Edit mode.
- Top-right, below the mode/recenter row: a one-line contextual hint string.

**Responsive breakpoint: 820px viewport width.** Below it → "mobile" sizing/layout; at or above → "desktop" sizing/layout. Recompute on window resize.

### Design tokens — responsive sizing table

| Token | Mobile (<820px) | Desktop (≥820px) |
|---|---|---|
| Icon button size (undo/redo) | 46px | 36px |
| Icon glyph font size | 19px | 15px |
| Chip delete button size | 30px | 20px |
| Chip label font | 14px | 12px |
| Chip color-dot size | 10px | 8px |
| Small/meta font | 13px | 11px |
| Hint text font | 13px | 12px |
| Pill button padding (V/H) | 14px / 20px | 9px / 16px |
| Pill button font | 15px | 13px |
| Section label font | 12px | 11px |
| Slider row gap | 10px | 6px |
| Safe-area padding (all sides) | `max(20px, env(safe-area-inset-*))` | 20px flat |

**Editing panel container:**
- Mobile: bottom sheet, `position:absolute; bottom:0; left:0; right:0; max-height:58vh`, scrollable, gradient fade from `rgba(0,0,0,0.9)` at the bottom up to transparent, safe-area-aware padding.
- Desktop: persistent right sidebar, `position:absolute; top:0; right:0; bottom:0; width:360px`, scrollable, `padding:100px 24px 24px` (top padding clears the top-right buttons), horizontal gradient fade `rgba(0,0,0,0.88)→transparent` (fades toward the 3D view on the left).

**Hint text position:** top-right, just below the mode/recenter buttons — mobile: `top: calc(safe-area-top + 56px)`; desktop: `top:76px`. Right-aligned, `max-width:260px`, non-interactive (`pointer-events:none`).

### Top bar components
- **← Library** button: pill, same style family as Import/Export buttons above.
- **Current play name**: truncated with ellipsis, `max-width:200px`, `rgba(255,255,255,0.5)`.
- **Undo/Redo** (Edit mode only): circular icon buttons. Disabled visual state (`rgba(255,255,255,0.03)` bg, `rgba(255,255,255,0.25)` glyph) when the respective history stack is empty; active state `rgba(255,255,255,0.1)` bg, white glyph.
- **Mode toggle** ("Viewing" / "Editing"): pill. Viewing state: neutral (`rgba(255,255,255,0.06)` bg). Editing state: amber-tinted (`rgba(255,183,71,0.18)` bg, `rgba(255,183,71,0.55)` border, `#ffb347` text).
- **Recenter** button: neutral pill, resets camera to the current preset's default position/target.

### Editing panel components (Edit mode only)

**Row 1 — mode buttons** (`flex-wrap`, `gap:10px`):
- **+ Add / ✕ Close** toggle — opens/closes the "add a point" menu. Active/open state: `rgba(255,255,255,0.14)` bg.
- **+ Add Link / Cancel Link** toggle — enters/exits linking mode. Disabled (35% opacity, no pointer) if fewer than 2 points exist. Active/linking state: `rgba(63,200,255,0.2)` bg.
- **Links (N) / ✕ Close** toggle — opens/closes the links list, N = current link count.

**Add-role menu** (shown when Add is open) — wrapping row of role chips, each: color dot + `"{Role Label} ({count}/{cap})"`. Disabled (35% opacity, `pointer-events:none`) once that role's cap is reached. Clicking an enabled chip adds one instance of that role at its default spawn position (see Data Model below) and closes the Add menu.

**"On Court" section** — section label (uppercase, `letter-spacing:0.14em`, `rgba(255,255,255,0.45)`), then a wrapping row of chips for every point AND every blocker currently placed: color dot + role label + ✕ delete button. Deleting a point also deletes any links attached to it.

**Links section** (shown when Links menu is open) — **2-column CSS grid** (`grid-template-columns: 1fr 1fr`, `gap:8px`) of link rows. Each row:
- Collapsed: one line, clickable to expand — chevron (▸/▾) + `"{FromRole} → {ToRole}"` label on the left, ✕ delete on the right.
- Expanded: spans **both grid columns** (`grid-column: 1 / -1`) and reveals a "Straight" toggle chip (right-aligned) plus a range slider (0–3, step 0.05) bound to that link's arc height. The slider is visually disabled (35% opacity, `disabled` attribute) when "Straight" is active — a straight link ignores arc height entirely. Slider `accent-color` matches the destination point's role color.

### Contextual hint text (top-right, always visible in Editor)
- Linking mode, no first point chosen: **"Tap a point to link from"**
- Linking mode, first point chosen: **"Tap a second point to complete the link"**
- Edit mode (not linking): **"Drag a point or blocker to move it · Camera locked while editing"**
- View mode: **"Drag to orbit · Pinch or scroll to zoom · Two-finger drag to pan"**

---

## 3D Scene Specification

### Coordinate system & court
- Court is `18 × 9` units (length × width) on the XZ ground plane, centered at the origin. `hw = 9`, `hd = 4.5` (half-length, half-width).
- Net runs along the X=0 plane (across the width, i.e. along Z), splitting the court into two halves: **passing side** = negative X, **serve/landing side** = positive X.
- Court boundary + center line + two attack lines (at X = ±3) are drawn as glowing line+tube pairs (see Visual Style below), color `#ffffff`.

### Net
- Net height: bottom `y=1.0`, top (tape) `y=2.43` (regulation men's net height — adjust if the product should support women's/other).
- Net width: court width + 2 units of overhang on each side (`NET_HALF_W = hd + 1.0`).
- Built from: two end posts (cylinders, with an additive glow halo cylinder around each), a mesh grid of crossing line segments (density configurable — see Camera & Density Options), a solid top tape bar with its own glow, and solid side edge bars.
- Net **mesh density** presets: Fine (60×20 cells), Standard (40×14), Wide (22×8).

### Camera
Perspective camera, `fov=50`, `near=0.1`, `far=200`. Free orbit via OrbitControls-equivalent: damped rotate/zoom/pan, `minDistance=1.5`, `maxDistance=34`, polar angle clamped to just short of the poles (`0.03` to `π−0.04`) so the user can get to court level and near-overhead without flipping.

**Camera presets** (position / look-at target), all oriented so the **passing side (negative X) is toward the camera / near side** — this is a deliberate default, do not mirror it:
- **Net Cam** (default): pos `(-1.6, 2.0, 7.5)`, target `(1.5, 1.7, -1)`.
- **Broadcast**: pos `(-12, 8.5, 14)`, target `(0, 1, 0)`.
- **Baseline Low**: pos `(-9.5, 1.1, 6.5)`, target `(4.5, 1.2, -2)`.

Recenter button resets camera position + orbit target to the active preset's values.

Scene fog: `THREE.Fog(0x000000, near=14, far=34)` for depth cueing on the court/net wireframe — **but role points, blockers, and their glow sprites must opt out of fog** (`material.fog = false`) so they stay fully visible/bright at any distance. (This was a fixed bug in the reference — don't reintroduce it.)

### Visual style — "glowing wireframe" look
Background: pure black (`#000000`). Nothing is textured or lit with real lights — everything is emissive-looking via `MeshBasicMaterial` + `AdditiveBlending`, i.e. a neon/wireframe look, not a naturalistic one.

**Glow line/tube pattern** (used for court lines and net framing): a thin solid `Line` at ~95% opacity layered under a matching `TubeGeometry` tube (radius ~0.035–0.05) at ~15–22% opacity with additive blending and `depthWrite:false` — this produces the soft halo around each line.

**Glow sprite pattern** (used for point orbs and blockers): a canvas-generated radial gradient texture (color at 85% opacity in the center, fading to 35% at 40% radius, to 0 at the edge) applied to a `Sprite` with additive blending. This is the core "glow" visual language — reuse it for every glowing element rather than inventing a new technique.

### Role points
Five point roles, each a small sphere (radius 0.17) plus a glow sprite (scale 1.5×1.5), fixed height, movable in X/Z within role-specific bounds:

| Role | Color | Cap | Fixed Y | Movement bounds |
|---|---|---|---|---|
| Server | `#c792ff` | 1 | 1.6 | Fixed X = `hw + 0.8` (just behind baseline, outside the court); Z clamped to `[-hd, hd]` — moves along the baseline only |
| Passer | `#2ce8a8` | 5 | 1.1 | X ∈ `[-hw, -1.0]`, Z ∈ `[-hd, hd]` (their side of net, margin kept off the net) |
| Setter | `#ffb347` | 1 | 2.2 | Same bounds as Passer |
| Hitter | `#ff5f7e` | 5 | 2.9 | Same bounds as Passer |
| Hitting Point | `#e8e8e8` | 8 | 0.05 | X ∈ `[-hw, hw]`, Z ∈ `[-hd, hd]` — anywhere on the full court (either side) |

"Net margin" for Passer/Setter/Hitter = 1.0 unit kept clear of the net (`xMax = -1.0` on the passing side) so points never crowd the net mesh.

**Default spawn positions** (used both for the "+ New Play" starting layout and whenever a new point of that role is added) — each subsequent added point of the same role offsets by 1.0 along Z, clamped to court bounds:
- Server: `x = hw + 0.8`, `z = clamp(count·1.0 − 1.0)`
- Passer: `x = -6`, `z = clamp(count·1.0)`
- Setter: `x = -1.2`, `z = 1.3` (fixed, doesn't offset — cap is 1 anyway)
- Hitter: `x = -1.4`, `z = clamp(-2.0 + count·1.0)`
- Hitting Point: `x = 5.5`, `z = clamp(-0.6 + count·1.0)`

**Selection/pending-link visual**: while in linking mode with a first point already chosen, that point's orb group scales up to `1.35×` to read as "pending."

### Blockers
Capsule-based mannequin, capped at **3**. Fixed jump height (`y = 2.3`), fixed X at the net (`x = 0.22`, essentially at the net plane on the blocking/passing side), movable **only along Z** (parallel to the net), clamped to `[-hd, hd]`.

Visual construction (color `#3fc8ff` throughout):
- Body: a `CapsuleGeometry(radius=0.3, length=0.95)` scaled `(0.24, 1, 1)` — i.e. flattened in X to read as "facing the net" rather than a round pole. Opacity 0.92, solid (not additive) so it reads as a body, not just glow.
- Two "hands" reaching up: smaller capsules (`CapsuleGeometry(radius=0.09, length=0.42)`), scaled `(0.35,1,1)`, positioned above the body (`bodyTop + 0.32`), offset slightly forward toward the net (`x = -0.1` relative to body) and left/right (`z = ±0.2`), both rotated `+0.22` rad around Z **in the same direction** (both hands tilt together toward the net — do not mirror them, that reads as "arms akimbo" instead of a block).
- Three glow sprites layered on top: one centered on the raised hands (`1.5×1.7`, half-strength alpha), one covering the torso (`1.5×1.9`, half-strength), one at the base/feet (`1.3×1.3`, half-strength).
- Invisible oversized hit-test box (`0.6×1.9×1.0`) at the same position, for touch-friendly dragging — the visible capsule is much thinner than its tap target.

### Links (ball path)
A link connects two existing points (any role, in any combination — including Server→Passer) and renders as a glowing tube following a **parabolic** trajectory:

```
x(t) = lerp(p1.x, p2.x, t)
z(t) = lerp(p1.z, p2.z, t)
y(t) = lerp(p1.y, p2.y, t) + arcHeight · 4t(1−t)
```

This is a true parabola (physically correct projectile shape), not a Catmull-Rom spline through a midpoint — that distinction matters, a spline-through-midpoint produces a subtly wrong/asymmetric curve. `arcHeight` is a per-link float, 0–3, default 1.0, user-adjustable via the slider. If the link's `straight` flag is true, treat `arcHeight` as 0 regardless of its stored value (render a straight line, but preserve the stored slider value for when straight is toggled back off).

Tube: radius 0.025, additive blending, 55% opacity, colored to match the **destination point's** role color.

**Linking interaction flow**:
1. User taps "+ Add Link" → enters linking mode (only available with ≥2 points on court).
2. Tap any point → becomes the pending first point (highlights via scale).
3. Tap the same point again → deselects, back to "pick first point."
4. Tap a second, different point → if a link between these two doesn't already exist (in either direction), create one with default `arcHeight=1.0, straight=false`; exits linking mode automatically. If a link already exists between them, do nothing except still exit linking mode.
5. "Cancel Link" button available at any time to back out without creating anything.

Deleting either endpoint of a link deletes the link too.

---

## Interaction Model — View vs. Edit mode

This is the central interaction decision in the whole app and must be preserved exactly:

- **View mode** (default): all pointer/touch gestures drive the orbit camera (rotate, pan, zoom). Nothing in the scene is draggable. Cursor: grab.
- **Edit mode**: the camera is **completely locked** (controls disabled) so drags can't fight it. Tapping/dragging a point or blocker's hit-mesh moves it (constrained per the bounds tables above — points slide along their allowed ground-plane axes, blockers only along Z). Cursor: pointer.

Do not attempt any "hybrid" gesture disambiguation (e.g. long-press-to-drag while still allowing orbit) — the explicit mode toggle is intentional and is what makes this usable on a phone.

**Drag mechanics**: on pointer-down, raycast against invisible hit-test meshes (radius 0.45 sphere for points, 0.6×1.9×1.0 box for blockers — both meaningfully larger than the visible geometry, this oversizing is required for reliable touch). Establish a mathematical plane to drag along:
- Points with a fixed X (Server): vertical plane at that X.
- Points with a fixed Y (all others): horizontal plane at that Y.
- Blockers: vertical plane at their fixed X.
Then on pointer-move, raycast against that plane and clamp the resulting point to the role's bounds.

## Undo / Redo
Every discrete edit (add/remove point, add/remove blocker, add/remove link, move a point/blocker via drag, change arc height via slider, toggle straight) pushes a full snapshot of `{points, blockers, links}` onto an undo stack *before* the change, and clears the redo stack. A slider drag should only push **one** snapshot per gesture (on pointer-down, not on every `input` event) — don't create an undo entry per animation frame. Undo/redo buttons are disabled (visually + functionally) when their respective stack is empty.

## Persistence

**Storage: `localStorage`, single device, no backend/accounts** (deliberate product decision — this tool is used solo/on one's own phone; simplicity and offline-by-default were prioritized over sync). Key: `vbPlayLibraryV1`. Value: a JSON object keyed by play id:

```ts
type Library = Record<string, PlayEntry>;

interface PlayEntry {
  id: string;            // e.g. "play_<timestamp>"
  name: string;
  updatedAt: number;      // epoch ms
  data: PlayData;
}

interface PlayData {
  points: PlayPoint[];
  blockers: Blocker[];
  links: Link[];
}

interface PlayPoint {
  id: string;             // e.g. "pt<timestamp><rand>"
  role: 'server' | 'passer' | 'setter' | 'hitter' | 'hittingPoint';
  x: number; y: number; z: number;
}

interface Blocker {
  id: string;              // e.g. "bl<timestamp><rand>"
  y: number;                // stored but not user-adjustable in current UI (fixed at 2.3)
  z: number;
}

interface Link {
  id: string;               // e.g. "lk<timestamp><rand>"
  aId: string;               // first point id
  bId: string;               // second point id
  arcHeight: number;         // 0–3
  straight: boolean;
}
```

Save triggers: every commit (see Undo/Redo above) immediately persists the current play's `data` + bumps `updatedAt`. Opening/creating/deleting a play also reads/writes this same key.

**First-run seed data**: if no `vbPlayLibraryV1` key exists yet, seed one example play (`id:"play_example"`, name `"Example: Pass → Set → Hit"`) so a fresh install isn't a totally empty screen:

```json
{
  "points": [
    { "id": "p1", "role": "passer", "x": -6, "y": 1.1, "z": 0 },
    { "id": "p2", "role": "setter", "x": -1.2, "y": 2.2, "z": 1.3 },
    { "id": "p3", "role": "hitter", "x": -1.4, "y": 2.9, "z": -2.0 },
    { "id": "p4", "role": "hittingPoint", "x": 5.5, "y": 0.05, "z": -0.6 }
  ],
  "blockers": [],
  "links": [
    { "id": "l1", "aId": "p1", "bId": "p2", "arcHeight": 1.0, "straight": false },
    { "id": "l2", "aId": "p2", "bId": "p3", "arcHeight": 0.7, "straight": false },
    { "id": "l3", "aId": "p3", "bId": "p4", "arcHeight": 0.35, "straight": false }
  ]
}
```

**Export**: downloads the entire `Library` object as pretty-printed JSON, filename `volleyball-plays-{YYYY-MM-DD}.json`.

**Import**: file picker (`accept="application/json"`), parses the uploaded file as a `Library`-shaped object, merges entry-by-entry into the existing library (matching ids overwrite, new ids are added — this is intentionally a merge, not a replace), persists, and reports counts of "new" vs "updated" plays. Invalid JSON or a non-object payload shows an inline error instead of throwing.

## Global settings (currently exposed as tweakable props in the prototype; consider as user-facing settings or fixed constants in production)
- **Net mesh density**: Fine / Standard / Wide (see Net section above for cell counts).
- **Camera preset**: Net Cam / Broadcast / Baseline Low (see Camera section above).

## Assets
No external image/font/icon assets. All visuals are procedurally generated (Three.js geometries + canvas-drawn gradient textures for glow sprites). Typography: system sans-serif stack (`Helvetica, Arial, sans-serif` in the reference — fine to swap for the target app's existing font stack).

## Files
- `Volleyball Play Viewer.dc.html` — the full working reference implementation (data model, all interaction logic, Three.js scene construction, responsive UI). This is the primary artifact to translate into React + r3f; read it top to bottom, it is the most precise spec available for exact behavior, constant values, and edge cases (e.g. exact bounds-clamping formulas, exact color hex values, exact camera preset numbers) not fully restated above.
