# SAFESPOT

SAFESPOT maps environmental safety indicators at stops in Kuala Kangsar, Perak: fuel stations, R&R areas, lay-bys and recreation parks. It helps drivers and passengers decide where to stop. Administrators review submitted assessments before they appear on the map.

## Features

- Map explorer with a score marker for each location (Leaflet, OpenStreetMap tiles)
- Location detail with a breakdown of each safety indicator
- Side-by-side comparison of up to 3 locations
- Assessment form for new locations, held as pending until an admin approves it
- Safety literacy section and an ISO 7010 symbol guide
- Admin dashboard behind Firebase Auth
- Light and dark themes, offline page through a service worker

## Tech stack

React 19, Vite 6, Firebase (Firestore, Storage, Auth, App Check, Hosting), Leaflet.

## Getting started

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

### Environment variables

Create `.env.local` with these values. Without them, the app runs in local storage mode with seed data.

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY=
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Run unit tests |
| `npm run test:rules` | Test Firestore rules in the emulator |

## Deploy

```bash
npm run build
npx firebase deploy
```

## Project structure

```
src/
  components/   UI screens and widgets
  services/     data store, location model, Firebase access
  config/       safety symbol definitions
  data/         seed locations
  utils/        scoring and service worker registration
public/         icons, ISO 7010 symbols, photos, service worker
tests/          unit and Firestore rules tests
```
