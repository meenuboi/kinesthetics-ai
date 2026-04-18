# Kinesthetics AI

Robotics data infrastructure company. We deploy human operators to collect robot training data and deliver day-1 ready datasets to robotics teams training manipulation policies.

## Business Context

**Services**
- Deploy human operators for robot training data collection
- Collection modalities: egocentric video, UMI (Universal Manipulation Interface), teleoperation
- Hardware: multi-modal sensor rig (PIKA Pro-class), edge compute on-site

**Software pipeline** (Neuracore-inspired)
1. Ingestion — capture from sensors/operators
2. Sync — time-align multi-modal streams
3. Process — annotation, filtering, quality checks
4. Store — structured dataset storage
5. Deliver — dataset export/API for customer consumption

**Customer profile**: Robotics teams training manipulation policies who need structured, high-quality datasets without building their own collection infrastructure.

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Entry point**: `src/main.jsx`
- **Main file**: `src/App.jsx`
- **Styles**: `src/App.css`, `src/index.css`
- **No external UI libraries** — all UI is hand-rolled CSS
- **Icons**: SVG sprite at `public/icons.svg` (referenced via `<use href="/icons.svg#...">`)
- **Assets**: `src/assets/` (hero image, logos)

## Dev Commands

```bash
npm run dev       # start dev server with HMR
npm run build     # production build
npm run preview   # preview production build
npm run lint      # ESLint
```

## Conventions

- JSX files use `.jsx` extension
- ES modules throughout (`"type": "module"` in package.json)
- No component library — write plain CSS, no Tailwind, no shadcn, no MUI
- Keep components in `src/`; create subdirectories as the project grows (e.g., `src/components/`, `src/sections/`)
