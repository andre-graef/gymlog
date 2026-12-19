# GymLog

A small web app for huge gains. Installable PWA (Android + iOS), 8-bit style, syncs with Google Drive.

**App:** https://andre-graef.github.io/gymlog/

## Install on your phone
- **iOS:** open the link in Safari → Share → *Add to Home Screen*
- **Android:** open the link in Chrome → menu → *Install app*

## Develop
```sh
npm install
npm run dev      # http://localhost:5173/gymlog/
npm run build    # output in dist/
npm run icons    # regenerate the logo/icons from scripts/make-icons.mjs
```

## Deploy
Every push to `main` builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`).
One-time: repo **Settings → Pages → Source: GitHub Actions**.

## Google OAuth
Client ID is in `src/auth.ts` (public, no secret). Allowed origins / redirect URIs in Google Cloud:
- `https://andre-graef.github.io` → `https://andre-graef.github.io/gymlog/`
- `http://localhost:5173` → `http://localhost:5173/gymlog/`
