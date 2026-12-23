# Avara Intelligence website

The original brief is in `SPEC.md`. The site has moved on from it in two places: Recall is the dealer and
company view (not stock), and the product section follows one customer through five steps.

```
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build && npm start
```

- **Copy** lives in `src/components/dom/` (one file per section).
- **The loader** (`src/components/dom/Preloader.tsx`) counts real work listed in `src/lib/loading.ts`: fonts, 3D code, shaders, then every camera stop drawn once out of sight. If something is stuck it opens after 20 seconds anyway.
- **The voice note** (Sharma ji) is written once, in `src/lib/note.ts`. The opening and the product section both read it.
- **Lag, Gap, Growth** lines and colours are in `src/lib/split.ts`; the 3D beams are `src/components/canvas/NoteBeams.tsx`.
- **The five product steps** are listed in `src/lib/journey.ts` and drawn in `src/components/dom/FloorSimulator.tsx`.
- **Privacy** is `src/app/privacy/page.tsx`. Its 90 days must match `KEEP_DAYS` in `ops/enquiry-to-sheet.gs`.
- **Camera path** is one table of keyframes in `src/lib/rail.ts`.
- **Market numbers** are in `src/data/ev2w-2025.json` (VAHAN registrations, 2025). Never edit a number without its source.
- **Voice sample**: put a recording in `public/audio/` and set `RECORDING` in `src/lib/voice.ts`. Until then the browser's own voice reads the line.
- **Forms** post to `ENQUIRY_WEBHOOK_URL` and arrive at core@avaraintelligence.com and in a Google Sheet. Setup: `docs/launch.md`. If one can't be delivered, the visitor is offered an email link instead.
- Add `?debug` to the address and read `window.__avara` for draw calls and frame rate.
- **Keep `framer-motion` at 14.14.0**: 15.0.2 throws an uncaught error in section 04 when a step changes mid-flight. Re-test a full-page scroll before upgrading.
