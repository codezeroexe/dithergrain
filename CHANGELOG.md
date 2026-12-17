# Changelog

All versions of Dithergrain Tab. Each has a release on GitHub; versions marked "Build not preserved" have notes but no download.

## [0.4.0] - 2026-12-16

> Build not preserved. Only these notes remain.

Polish pass, measured against Shimmer Tab.
- Settings: a compact 372 px popover above the corner buttons, with a Simple/Advanced switch, grouped rows and tabs along the bottom. Background styles picked from thumbnails.
- Pill reduced to round icon buttons.
- No black boxes: the field clears only the cells under each letter, with a lit edge one cell wide.
- Logos: Helium and Chrome from their official vector shapes, drawn by the field itself. No separate shimmer.
- Smaller pieces: the clock is about a third smaller; the word logo is plain type.
- Search: Dither and Halftone styles removed; Brackets is the default.
- Digits take the width of the font's widest digit, so am/pm no longer moves in Sans, Pixel or Serif.
- Bloom applied as one glow over each piece.

## [0.3.0] - 2026-12-16

> Build not preserved. Only these notes remain.

- Clock: the type stays clean; only a changing digit passes through the ASCII dither (Dithergrain's Dither swap). Mono added as a clock font.
- Logo center piece: Dithergrain, Helium, Chrome or your own picture, drawn in characters.
- Search box styles: Dither (default) and Halftone added.
- Tighter spacing, with a Spacing setting (Tight, Normal, Roomy).
- Bloom rebuilt so only bright parts spread light.
- Click and typing ripples off by default (switch under Field).
- Floating pill at the bottom right (Focus, Theme, Settings) opening a panel split into 8 sections: Center, Info, Search, Shortcuts, Field, Motion, Page, Data.
- More to customize: date, time and weather in the corner, under the center piece or hidden; a font choice per part; every pill button, the name and the key legend can be hidden; layout and style changes dither between old and new.

## [0.2.0] - 2026-12-16

> Build not preserved. Only these notes remain.

- Intros: Warp, Bloom, Drop, Scatter or Sweep. After the field comes in, the page arrives piece by piece. Choose when it plays and its speed (0.5x to 2x); Play intro button.
- Changing the field: a new style blooms in from the spot you last pressed. The field can also change on its own each tab, hourly or daily.
- Greeting center piece: a line for the time of day that stays for an hour.
- Quick answers in search: sums and unit conversions (`12*(3+4)^2`, `100 f to c`). Tab copies the answer.
- Undo after removing a shortcut or resetting.
- Quiet when idle: after 8 seconds without input, everything except the center piece and search dithers away.
- Effects: 60 fps, 30 fps or still. If frames stay slow for 3 seconds it steps down to 30 fps.
- Optional CRT-style bloom (no scanlines), off by default.
- Fixed a clock crash and a squeezed search box and shortcut grid on narrow windows.

## [0.1.0] - 2026-12-16

> Build not preserved. Only these notes remain.

First build. A Manifest V3 new tab page with React 18, the Dithergrain bundle and the Geist fonts shipped inside the extension.
- Grain field: a full-screen canvas of characters, capped at 60 fps. It lights up under the pointer and a press sends a ring out from that spot; each key typed in search sends a small ring.
- Six field styles: Drift, Night (default, with flickering stars and shooting stars; press the sky to send one), Rain, Tide, Contour and Snow. Sliders for cell size, speed and density.
- Clock that changes with Roll, in Sans, Pixel or Serif.
- Type-anywhere search with bangs (`!yt`, `!gh` and more), with a Scramble chip for the matched service.
- Shortcuts, weather (open-meteo.com), Ctrl K command menu, toasts.
- Settings drawer built from Dithergrain parts (Dialog, ChoiceCards, Slider, Segmented, PillSwitch, Check, HoldButton), with export and import.
- Page loads with Sweep on the first tab of a session (setting).
- Focus mode removes everything but search; each piece dissolves into characters as it goes.

