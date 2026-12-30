# AITZAZ RACING 3D — complete replacement package

A lightweight Three.js + Vite browser racing foundation with touch controls and an installable PWA shell.

## Important: replace the repository contents
Upload the contents of this folder to the ROOT of `aaitzaz221/AITZAZ-RACING-3D`, replacing files with the same names. Also upload the hidden `.github/workflows/deploy.yml` path. Do not upload the outer ZIP folder itself.

## GitHub Pages
The included GitHub Actions workflow runs `npm install`, `npm run build`, then deploys the generated `dist` folder. In GitHub: Settings → Pages → Build and deployment → Source → **GitHub Actions**.

## Local development
Requires Node.js 18+.

```bash
npm install
npm run dev
```

## Controls
Touch buttons: left/right, GO, BRAKE, DRIFT, N₂O. Keyboard: arrows/WASD, Space for drift, Shift for nitro, Escape to pause.

## Install as app
After deployment, open the Pages URL in Android Chrome. Use the browser menu → **Install app** or **Add to Home screen** when offered. PWA install support varies by browser. The service worker caches the app shell and same-origin files after they have loaded once; the first visit requires internet.

## Performance note
This is an optimized starter game, not a finished AAA game. It uses procedural 3D geometry, a simple road and traffic loop, and a mobile 30 FPS cap. It has not been benchmarked on every phone; actual performance varies by device, browser and temperature.
