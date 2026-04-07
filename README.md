# Particle Studio

Interactive particle playground built with React + Vite. It includes a macOS Tahoe-inspired Glass UI control panel for generating live particle scenes.

## Features

- Chaos and procedural presets: `chaos`, `orbit`, `rain`, `disperse`
- Text mode: particles can compose custom words or multiline phrases
- Image mode: upload a local photo and build a silhouette + density scene from it
- Live tuning for physics, spacing, glow, opacity, particle tint, and background themes
- Full-screen canvas with pointer interaction layered on top of every scene

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. In my validation run it started on:

```text
http://127.0.0.1:4173/
```

## Production build

```bash
npm run build
```

The build output is generated in `dist/`.

## Project structure

- `src/App.tsx` — full-screen demo shell and Glass control panel
- `src/components/ParticleField.tsx` — reusable particle canvas component
- `src/lib/sceneTargets.ts` — text, image, and procedural scene target generators
- `ParticleField.tsx` — re-export entry for the reusable component
