# AITZAZ RACING 3D — Mobile Optimized Build

A browser-based real-time 3D driving foundation built with Three.js and Vite.

## Target device profile
The mobile profile is designed to reduce GPU load on entry-level Android devices:
- 30 FPS render cap on touch/mobile devices
- Render pixel ratio capped at 1.0 on mobile
- Real-time shadows and antialiasing disabled on mobile
- Instanced roadside trees, rocks, lane markings and roadside posts
- Four traffic vehicles on mobile
- Reduced environment density and fog distance
- Old scene resources disposed when changing/restarting the world

These are optimization choices, not a guarantee of perfectly smooth performance on every phone. Actual results depend on browser, heat, available memory and background apps.

## Requirements
- Node.js 18 or newer
- A modern browser with WebGL support

## Run locally
```bash
npm install
npm run dev -- --host 0.0.0.0
```
Open the local URL printed by Vite.

## Controls
- W / Arrow Up: accelerate
- S / Arrow Down: brake / reverse
- A,D / Arrow Left,Right: steer
- Space: handbrake / drift
- Shift: nitro
- Escape: pause / resume
- Touch buttons: use the on-screen landscape controls

## Android testing
Open the Vite LAN URL on the phone while both devices are on the same Wi-Fi, or deploy the built project to GitHub Pages. Rotate the phone to landscape and use Chrome. Close other apps before testing.

## GitHub Pages
Run `npm run build` and publish the `dist` folder. `vite.config.js` uses a relative base path so it can be deployed from a repository subpath.

## Current scope
This is a playable 3D driving foundation, not a finished AAA title. Advanced authored GLB car assets, a true minimap, robust AI lane logic, audio, progressive damage, objectives and full garage customization remain future development stages.
