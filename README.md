# YourWish — A Little Note 2027

Handcrafted digital surprise letters: create a cloud note with photos and audio, share it by link, and receive end-to-end encrypted replies.

Live site: https://yourwishbd.vercel.app

## Tech stack

- Vite, React 19, TypeScript
- Firebase Firestore + Auth (cloud notes and encrypted replies)
- Vercel Web Analytics
- Deployed on Vercel

## Local development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Environment variables are listed by name in `.env.example` (`GEMINI_API_KEY`, `APP_URL`). Do not commit real values.

## Deployment

Vercel deploys production from the `main` branch: install command `npm install`, build command `npm run build`, output directory `dist` (see `vercel.json`).

## Firebase config note

`firebase-applet-config.json` is the public Firebase web config; it is shipped to the browser by design. Real protection comes from Google Cloud API-key restrictions (HTTP referrer + API restrictions) and the Firestore security rules in `firestore.rules`, not from hiding this file.
