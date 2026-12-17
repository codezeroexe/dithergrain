# Dithergrain Tab

A new tab page for Chrome, Helium and other Chromium browsers, built from the Dithergrain design system.

## Install (unpacked)
1. Unzip this folder.
2. Open chrome://extensions and turn on Developer mode.
3. Click "Load unpacked" and pick this folder.
4. Open a new tab.

## Use
- Type anywhere to search. `/` focuses the box.
- Bangs: `!yt cats`, `cats !gh`, `!w`, `!r`, `!a`, `!m`, `!so`, `!mdn`, `!npm`, `!x`, `!imdb`, `!sp`, `!tr`, `!ddg`, `!g`. Type `!` to see the list; Tab completes.
- Ctrl K (Cmd K) opens commands.
- Press the field to send a ring. On Night, pressing the sky sends a shooting star.
- Settings: field style (Drift, Night, Rain, Tide, Contour, Snow), cell size, speed, density, pointer light, theme, clock face, 12/24 h, load effect, default search, weather city, export and import.

## Files
- `js/grain.js`: the 60 fps field (all six styles).
- `js/app.js`: the page.
- `js/dithergrain.js`, `css/dithergrain.css`: the Dithergrain bundle, unchanged.
- `css/tokens.css`: generated from Dithergrain tokens.json.
- Fonts: Geist (SIL Open Font License, see fonts/OFL.txt).
