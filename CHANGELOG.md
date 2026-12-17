# Changelog

All versions of Dithergrain Tab. Each has a release on GitHub; versions marked "Build not preserved" have notes but no download.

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

