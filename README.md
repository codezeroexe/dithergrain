<p align="center"><img src="docs/banner.png" alt="Dithergrain Tab" width="100%"></p>

<p align="center">
<a href="builds/dithergrain-tab-4.6.1-chrome.zip?raw=1"><img src="docs/badges/chrome.svg" alt="Available for Chrome" height="48"></a>
&nbsp;
<a href="builds/dithergrain-tab-4.6.1-firefox.zip?raw=1"><img src="docs/badges/firefox.svg" alt="Available for Firefox" height="48"></a>
</p>

# Dithergrain Tab

A new tab page for Chrome, Helium, Firefox and other browsers, built from the Dithergrain design system. Behind the clock, search and widgets runs a live field of characters, drawn on the graphics chip and following your display's refresh rate. There are 19 backgrounds, including koi pond, black hole, solar system, aurora, embers, tide, drift, Matrix rain, snow, contour map, the Dithergrain ball scenes, and your own picture turned into dither ASCII. Each background builds itself with its own entrance.

<p align="center"><img src="docs/screens/hole.webp" alt="Black hole" width="100%"></p>

## Download
The latest build is 4.6.1.

| Browser | Build | How to install |
|---|---|---|
| Chrome, Helium, Edge, Brave and other Chromium browsers | [dithergrain-tab-4.6.1-chrome.zip](builds/dithergrain-tab-4.6.1-chrome.zip?raw=1) | Unzip it. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick the unzipped folder. |
| Firefox 140 or later | [dithergrain-tab-4.6.1-firefox.zip](builds/dithergrain-tab-4.6.1-firefox.zip?raw=1) | Open `about:debugging`, This Firefox, **Load Temporary Add-on**, and pick the zip. This build has not been run in Firefox yet (the 4.5 Firefox build passed Mozilla's add-ons linter), and it is not signed, so Firefox removes it when it closes. |

Every earlier build, from 0.5.0 on, is in [builds/archive](builds/archive). Changes per version are on the [Releases](../../releases) page.

## Screens

**Entrance.** Each background builds itself when a tab opens.

<img src="docs/screens/intro-hole.webp" alt="Black hole entrance" width="100%">

**Koi pond.** Press the water to feed the koi.

<img src="docs/screens/koi.webp" alt="Koi pond" width="100%">

**Orbit**

<img src="docs/screens/orbit.webp" alt="Orbit" width="100%">

**Aurora**

<img src="docs/screens/aurora.webp" alt="Aurora" width="100%">

**Embers**

<img src="docs/screens/embers.webp" alt="Embers" width="100%">

**Tide**

<img src="docs/screens/tide.webp" alt="Tide" width="100%">

**Drift**

<img src="docs/screens/drift.webp" alt="Drift" width="100%">

**Settings.** Every background with its own colours, glow and controls. Find a setting, or reset one section.

<img src="docs/screens/settings.webp" alt="Settings" width="100%">

**Widgets.** Weather, clocks, to-do, calendar, focus timer and day progress. Add, drag and resize them in the picker.

<img src="docs/screens/picker.webp" alt="Widget picker" width="100%">

## Repository
- `src/`: the code. `field/` draws the background in a worker (`field/gpu/` on the graphics chip, `field/scenes/` on the processor where there is none), `ui/` is the page and its settings, `widgets/` the widgets, `css/` one stylesheet per part.
- `static/`: the page, fonts and icons.
- `extension/`: the built Chromium extension, ready to load. Do not edit it: change `src/` and run `npm run build`.
- `test/`: calendar rules, and the built extension driven in a real Chromium (`npm test`).
- `builds/`: the latest Chromium and Firefox zips; `builds/archive/` holds every earlier build.
- `docs/`: banner, badges and screen previews.

Fonts: Geist (SIL Open Font License, see `extension/fonts/OFL.txt`). The Helium and Chrome logo shapes used from v0.4.0 on come from GPL-3.0 sources and are trademarks of their owners.
