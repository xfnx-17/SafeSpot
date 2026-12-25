# SAFESPOT

**Live site:** https://startleteknologimultimed-a39ca.web.app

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

## Run it locally

```
npm install
npm run dev
npm run build
npm test
```
