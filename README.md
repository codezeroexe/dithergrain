<p align="center"><img src="docs/banner.png" alt="Dithergrain Tab" width="100%"></p>

# Dithergrain Tab

A new tab page for Chrome, Helium and other Chromium browsers, built from the Dithergrain design system. The background is a live field of characters (koi pond, black hole, solar system, night sky, aurora, embers, rain, tide, contour map, snow, drift, the Dithergrain ball, or a picture of your own) that follows your display's refresh rate. Clock, search with bangs, bookmark shortcuts, widgets and settings are all made of Dithergrain parts.

## Install
1. Download the zip from the latest [release](../../releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked** and pick the unzipped folder (or the [`extension/`](extension) folder of this repo).
4. Open a new tab.

### Firefox
`npm install && npm run build` writes a Firefox build to `dist/firefox`. Load it from `about:debugging`, This Firefox, **Load Temporary Add-on**, and pick its `manifest.json`. Needs Firefox 140 or later. This build passes the Mozilla add-ons linter but has not been run in Firefox yet.

## Screens

**Koi pond**

<img src="docs/screens/koi.webp" alt="Koi pond" width="100%">

**Black hole**

<img src="docs/screens/hole.webp" alt="Black hole" width="100%">

**Orbit**

<img src="docs/screens/orbit.webp" alt="Orbit" width="100%">

**Aurora**

<img src="docs/screens/aurora.webp" alt="Aurora" width="100%">

**Embers**

<img src="docs/screens/embers.webp" alt="Embers" width="100%">

## Repository
- `src/`: the code. `field/` draws the background in a worker (`field/gpu/` on the graphics chip, `field/scenes/` on the processor where there is none), `ui/` is the page and its settings, `widgets/` the widgets, `css/` one stylesheet per part.
- `static/`: the page, fonts and icons.
- `extension/`: the built Chromium extension, ready to load. Do not edit it: change `src/` and run `npm run build`.
- `test/`: calendar rules, and the built extension driven in a real Chromium (`npm test`).
- `docs/`: banner and screen previews.

Fonts: Geist (SIL Open Font License, see `extension/fonts/OFL.txt`). The Helium and Chrome logo shapes used from v0.4.0 on come from GPL-3.0 sources and are trademarks of their owners.
