# Avara Intelligence — SOTY Web Architecture Specification
0. Core Stack & Engineering Guardrails

* Framework: Next.js 16 (App Router) + React 19 + TypeScript.
* 3D & Shaders: `three`, `@react-three/fiber` (v9), `@react-three/drei` (v10), `@react-three/postprocessing`.
* Scroll & Motion: `lenis` (`lenis/react` with `syncTouch: true`) synced to `gsap` (`ScrollTrigger` + `@gsap/react`) for scroll choreography, plus `framer-motion` for DOM UI transitions.
* State Bridge: `zustand` (using `useStore.getState()` inside `useFrame` so 3D and DOM stay synced at 60fps with zero React re-renders).
* Audio: Web Audio API / `howler` (muted by default; opt-in on first user interaction or HUD toggle).

Strict Performance & Quality Rules (Non-Negotiable)

1. Never call `setState` inside `useFrame`. Mutate refs and shader uniforms directly.
2. Single Persistent `<Canvas>`: Mount one fixed full-viewport `<Canvas 'high-performance' 2]} antialias: dpr="{[1," gl="{{" powerPreference: true, }}>` in `app/layout.tsx`. Never unmount WebGL on route/section transitions.
3. Draw Call Budget: Keep active draw calls under 60 per frame. Use `InstancedMesh` for repeated geometry.
4. Asset Compression: All `.glb` models must use Draco/Meshopt compression; textures must use KTX2/WebP.
5. Accessibility & Mobile: Respect `prefers-reduced-motion` (disable camera inertia and shader distortion, snap to clean static frames). Cap mobile DPR at `1.5` and simplify transmission shaders on touch devices.
6. Copywriting Rule: Zero "AI" buzzwords. Never use "AI-powered", "revolutionary", "cutting-edge", or "harness the power of". Use concrete automotive retail operations language.

1. Visual Design System

* Material Identity: Daylight frosted architectural glass + brushed slate aluminum. No dark-mode neon gradients.
* Color Tokens:
   * `--bg-canvas`: `#EEF1F5` (Daylight cool mist)
   * `--bg-surface`: `rgba(255, 255, 255, 0.55)` with `backdrop-filter: blur(20px)`
   * `--border-hairline`: `rgba(28, 35, 49, 0.12)`
   * `--ink-primary`: `#111622` (Deep obsidian slate)
   * `--ink-secondary`: `#4E596F` (Technical slate)
   * `--accent-signal`: `#D96B27` (Precision amber — reserved strictly for active telemetry, stockout alerts, and live indicators)
* Typography:
   * Display / UI: `Satoshi` or `Neue Haas Grotesk` (tight tracking `-0.03em` on headlines).
   * Telemetry / Labels: `JetBrains Mono` or `IBM Plex Mono` (`11px–12px`, uppercase, `0.08em` tracking).

2. Global Persistent HUD Layer (`z-index: 40`)
Fixed to the four corners of the viewport with `pointer-events-none` on the container and `pointer-events-auto` on interactive elements. No traditional top navbar.

* Top-Left: `AVARA INTELLIGENCE` wordmark + live chapter readout (`01 / OVERVIEW` → updates dynamically via ScrollTrigger).
* Top-Right: Minimal text switcher (`DEALMATE` · `RECALL` · `MARKET ENGINE`) + high-contrast pill button `BOOK PILOT` (triggers the Section 06 frosted-glass drawer from anywhere).
* Bottom-Left: `AUDIO: OFF / ON` toggle with a subtle 3-bar CSS waveform indicator.
* Bottom-Right: Vertical scroll progress hairline (`0%–100%`) + subtle camera Z-coordinate readout (`Z: 14.20`).

3. Section-by-Section Engineering Breakdown
Section 01: Preloader & Optical Focus Reveal

* DOM Height: Fixed overlay (`100vw × 100vh`, `z-index: 50`), unmounts after reveal.
* Visuals: Solid `#EEF1F5` canvas. Centered monospace progress counter (`000` → `100`) driven by `THREE.DefaultLoadingManager` / `useProgress()`.
* Transition: Do not slide or fade a curtain. At `100%`, animate a CSS/WebGL `blur(24px) → blur(0px)` optical rack-focus reveal while the hero 3D camera eases from `z = 12` to `z = 7.5` over `1.2s` (`power3.out`).
* Goal: Compile all shaders and upload textures to GPU before scroll unlocks.

Section 02: Umbrella Hero — Spatial Thesis

* Scroll Budget: `120vh`.
* 3D Scene:
   * Centerpiece: A monolithic beveled glass prism (`MeshTransmissionMaterial`, `ior: 1.45`, `roughness: 0.14`, `thickness: 1.8`, subtle `chromaticAberration: 0.04`) suspended over a matte `#E3E8EF` architectural floor plane with soft contact shadows.
   * Lighting: Clean studio daylight HDRI (`<Environment preset="studio"/>` or custom softbox lightformers) + subtle rim light.
   * Interaction: Mouse movement applies damped rotation (`lerp`) to the prism (`±8°` X/Y) and shifts internal light refraction.
* DOM Overlay:
   * Left Column (40% width, vertically centered):
      * Eyebrow: `SYSTEMS FOR AUTOMOTIVE RETAIL`
      * H1: Operating intelligence for India's dealership floor.
      * Subcopy: Turning showroom voice notes, SKU movements, and live registration data into daily execution.
   * Bottom Center: Subtle scroll prompt (`SCROLL TO ENTER` + downward hairline).
* Exit Choreography (Scroll 70% → 100%): Camera pushes directly through the glass prism along the `-Z` axis. Briefly spike chromatic aberration (`0.04 → 0.18 → 0.04`) as the camera crosses the glass threshold into Section 03.

Section 03: The Ecosystem Corridor — Three Encased Vitrines

* Scroll Budget: `320vh` (pinned WebGL camera rail along `-Z` from `z = 0` to `z = -36`).
* 3D Scene: Three sequential frosted-glass architectural vitrines spaced along the Z-axis. Each vitrine holds a distinct procedural 3D artifact:
   1. Vitrine 01 — DEALMATE (`z = -10`): A suspended, slowly rotating cluster of refractive acoustic waveform rings that gently pulse in amplitude (representing WhatsApp voice notes converting into structured lead cards).
   2. Vitrine 02 — RECALL (`z = -22`): A 4×4×2 precision matrix of translucent slate tiles; one tile periodically shifts elevation and glows subtle `#D96B27` amber (representing real-time SKU stockout detection).
   3. Vitrine 03 — MARKET ENGINE (`z = -34`): A layered wireframe-and-glass topographic surface mesh deforming smoothly over time (representing live VAHAN registrations, PM E-DRIVE policy windows, and OEM pricing).
* DOM Overlay (Alternating Left/Right Cards synced to active vitrine):
   * Displays module index (`01 / FLOOR SALES`, `02 / INVENTORY`, `03 / TELEMETRY`), 1-sentence operational value prop, and an `EXPLORE MODULE →` trigger.
   * Hover Interaction: Hovering a vitrine or its card triggers a crisp monospace text-scramble effect on the spec line, increases the artifact's rotation speed slightly, and plays a soft glass-tick sound (if audio is enabled).
   * Click Interaction: Smoothly scrolls/zooms directly into Section 04 with that product tab active.

Section 04: Product Deep-Dive — Opal Tadpole Editorial Discipline

* Scroll Budget: `260vh` (transitions the background to a crisp, high-legibility `#F7F9FC` daylight grid; the 3D canvas subtly recedes into soft ambient background depth).
* Header Switcher: Sticky pill toggle at top of section: `[ DEALMATE ]` | `[ RECALL ]`.
* Interactive Scroll-Scrubbed Floor Simulation (Centerpiece):
   * A centered frosted-glass hardware/interface frame (`max-width: 960px`) pinned for `160vh` while scroll scrubs through 3 states:
   * When `DEALMATE` is active:
      * State 1 (0–33%): Raw 12-second WhatsApp voice note waveform from a showroom executive ("Customer Rajesh, interested in 450X, wants exchange valuation on old Activa, call back tomorrow 4 PM").
      * State 2 (34–66%): Waveform dissolves via Framer Motion layout transition into a structured Lead & Quote Card (Model, Financing Intent, Exchange Flag, Priority Score, Next Action).
      * State 3 (67–100%): Automated WhatsApp follow-up dispatched + manager floor dashboard updated.
   * When `RECALL` is active:
      * State 1 (0–33%): Live dealership SKU inventory grid (models/colors/variants).
      * State 2 (34–66%): Simulated showroom demand spike triggers an amber `#D96B27` stockout warning on a fast-moving variant.
      * State 3 (67–100%): Instant reorder recommendation and stock-transfer alert surfaced to the dealer principal.
* Operational Metrics Strip (Below Simulation): 3-column hairline grid with oversized monospace numbers and terse labels (e.g., `< 15s` Voice-to-CRM Logging, `100%` WhatsApp-Native Floor Adoption, `0` New Apps for Sales Reps).

Section 05: Live Market Telemetry — The Proof Layer

* Scroll Budget: `160vh`.
* 3D Scene: Camera pulls back into an isometric architectural view of an interactive WebGL data sculpture—a grid of translucent glass bars/ribbons representing India's EV two-wheeler and passenger vehicle market signals (VAHAN registration velocity, PM E-DRIVE subsidy shifts, OEM price bands).
* DOM Controls (Floating Frosted Toolbar):
   * Segment toggles: `EV 2W` · `EV 4W` · `POLICY IMPACT`
   * Timeframe scrubber: `Q1` — `Q2` — `Q3` — `Q4`
* Interaction: Hovering any 3D bar/node snaps a razor-sharp monospace tooltip to the cursor showing anonymized regional/OEM metrics. Smoothly interpolates bar heights in `useFrame` when filters change.
* Purpose: Proves to both SOTY judges and dealership principals that Avara runs on real, structured market pipelines.

Section 06: Closing Portal & Pilot Conversion

* Scroll Budget: `100vh`.
* 3D Scene: Camera pulls back to a calm, wide-angle view of the original frosted-glass prism from Section 02, now cleanly framed in the distance as subtle light caustics settle.
* DOM Layout:
   * Headline: Deploy on your showroom floor in 14 days.
   * Two clean side-by-side frosted glass cards:
      1. For Dealership Groups: `START A FLOOR PILOT` → Opens a slide-over frosted-glass drawer directly over the canvas (Name, Dealership Group, City, OEM Brand, WhatsApp Number — zero page redirects).
      2. For Partners & Investors: `REQUEST ARCHITECTURE BRIEF` → Clean inline email/brief request.
   * Minimal Footer: Single-row hairline footer with `BENGALURU, INDIA`, copyright, and direct links.

4. Target Directory Structure
Plaintext





```
src/
├── app/
│   ├── layout.tsx              # Persistent <SceneCanvas />, <SmoothScroll />, <HUD />
│   ├── page.tsx                # Orchestrates Sections 01–06 DOM scroll triggers
│   └── globals.css             # Design tokens, Lenis styles, frosted-glass utilities
├── components/
│   ├── canvas/
│   │   ├── SceneCanvas.tsx     # R3F <Canvas>, lighting, post-processing, camera rig
│   │   ├── HeroPrism.tsx       # Section 02 refractive glass prism
│   │   ├── VitrineCorridor.tsx # Section 03 (DealMate, Recall, Market Engine artifacts)
│   │   └── TelemetryMesh.tsx   # Section 05 interactive 3D market data sculpture
│   ├── dom/
│   │   ├── Preloader.tsx       # Section 01 optical focus reveal
│   │   ├── HUD.tsx             # 4-corner persistent navigation + audio toggle
│   │   ├── FloorSimulator.tsx  # Section 04 scroll-scrubbed DealMate/Recall demo
│   │   ├── PilotDrawer.tsx     # Section 06 frosted-glass conversion drawer
│   │   └── ScrambleText.tsx    # Monospace hover text-scramble utility
│   └── providers/
│       └── SmoothScroll.tsx    # Lenis + GSAP ScrollTrigger sync
├── store/
│   └── useSceneStore.ts        # Zustand store (scrollProgress, activeChapter, activeModule, audioEnabled)
└── lib/
    └── audio.ts                # Web Audio API / Howler micro-sound synthesizer
```

5. Build Order for the Coding Agent

1. Phase 1 (Grey-Box & Scroll Rail): Scaffold Next.js + R3F + Lenis + GSAP + Zustand. Build the persistent `<Canvas>`, the 4-corner HUD, and untextured grey-box placeholders for Sections 02, 03, and 05. Verify 60fps camera movement and scroll sync first.
2. Phase 2 (Shaders & Interactive Product Demo): Upgrade the grey-box meshes to custom frosted glass (`MeshTransmissionMaterial`), build the 3 procedural vitrine artifacts, and implement the Section 04 scroll-scrubbed `FloorSimulator`.
3. Phase 3 (Polish, Audio & Mobile): Add the Section 01 optical preloader, subtle Web Audio hover ticks, `PilotDrawer`, and mobile/reduced-motion fallbacks.
