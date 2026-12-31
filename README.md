<p align="center">
  <img src="docs/banner.webp" alt="Dithergrain Tab: a new tab page drawn in grain, here the black hole background" width="100%">
</p>

<p align="center">
  <a href="builds/dithergrain-tab-4.7.1-chrome.zip?raw=1"><img src="docs/badges/chrome.svg" alt="Download for Chrome" height="52"></a>
  &nbsp;
  <a href="builds/dithergrain-tab-4.7.1-firefox.zip?raw=1"><img src="docs/badges/firefox.svg" alt="Download for Firefox" height="52"></a>
</p>

<p align="center">
  <img alt="version" src="https://img.shields.io/badge/version-4.7.1-ededed?style=flat-square&labelColor=0a0a0a">
  <img alt="backgrounds" src="https://img.shields.io/badge/backgrounds-19-F0A050?style=flat-square&labelColor=0a0a0a">
  <img alt="browsers" src="https://img.shields.io/badge/Chromium%20%C2%B7%20Firefox%20140%2B-9CC8F0?style=flat-square&labelColor=0a0a0a">
</p>

---

## What is this?

Dithergrain Tab replaces your browser's new tab page with a live picture drawn entirely in characters. A black hole bends its own light, koi glide under lily pads, the aurora folds over a lake, and every one of them is made of grain: little letters and dots lit from inside.

On top sit a clock, a search box you can type into from anywhere (with `!yt`, `!gh` and other shortcuts), your bookmarks, and glass widgets for the weather, clocks, a calendar, a to-do list and a focus timer.

The backgrounds come from **Dithergrain**, a design system of one ink on one ground. The settings, menus and buttons are plain controls on frosted glass, in the manner of **Nihilum**, whose Ripple is one of the backgrounds.

## See it

<table>
<tr>
<td width="62%"><img src="docs/screens/intro-hole.webp" alt="The black hole building itself as the tab opens"></td>
<td><b>Every tab arrives</b><br><br>Each background builds itself when a tab opens: the black hole's disk ignites and wraps around it, stars come out over the night sky, the sea rises on Tide. Then the clock, search and widgets appear.</td>
</tr>
<tr>
<td><img src="docs/screens/koi.webp" alt="Koi pond"></td>
<td><b>Koi pond</b><br><br>Koi swim in bursts and glides under lily pads and lotus flowers. Press the water and they come to feed.</td>
</tr>
<tr>
<td><img src="docs/screens/orbit.webp" alt="Orbit"></td>
<td><b>Orbit</b><br><br>A sun with its corona, and planets with rings and moons on their orbits.</td>
</tr>
<tr>
<td><img src="docs/screens/aurora.webp" alt="Aurora"></td>
<td><b>Aurora</b><br><br>Curtains of light with fine rays, green low and violet high, mirrored in a lake.</td>
</tr>
<tr>
<td><img src="docs/screens/embers.webp" alt="Embers"></td>
<td><b>Embers</b><br><br>A fire leaning in the wind. Sparks rise, cool from white to red and fall.</td>
</tr>
<tr>
<td><img src="docs/screens/tide.webp" alt="Tide"></td>
<td><b>Tide</b><br><br>A moonlit sea with glitter on the water.</td>
</tr>
<tr>
<td><img src="docs/screens/drift.webp" alt="Drift"></td>
<td><b>Drift</b><br><br>Fog banks carried by one wind, light against dark.</td>
</tr>
<tr>
<td><img src="docs/screens/ripple.webp" alt="Ripple"></td>
<td><b>Ripple</b><br><br>One shape and its own outline, repeated outward in characters. Four palettes, or three colours of your own for the lines, the ground and the shape, with glow and bloom set apart.</td>
</tr>
<tr>
<td><img src="docs/screens/settings.webp" alt="Settings"></td>
<td><b>Settings</b><br><br>Every background has its own colours, glow and controls, shown as still previews. Find any setting by typing, or reset a single section.</td>
</tr>
<tr>
<td><img src="docs/screens/picker.webp" alt="Widget picker"></td>
<td><b>Widgets</b><br><br>Weather, world clocks, to-do, calendar, focus timer and day progress, on glass. Add, drag and resize them in the picker.</td>
</tr>
</table>

Also: Night, Matrix rain, Snow, Contour, Bare, the Dithergrain ball scenes (Globe, Horizon, Cradle, Moon phase, Lantern), and **Your image**, which turns a picture of your own into slowly moving dither ASCII.

## Download

| Browser | Build | Install |
|---|---|---|
| Chrome, Helium, Edge, Brave and other Chromium browsers | [dithergrain-tab-4.7.1-chrome.zip](builds/dithergrain-tab-4.7.1-chrome.zip?raw=1) | Unzip it. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick the unzipped folder. |
| Firefox 140 or later | [dithergrain-tab-4.7.1-firefox.zip](builds/dithergrain-tab-4.7.1-firefox.zip?raw=1) | Open `about:debugging`, This Firefox, **Load Temporary Add-on**, and pick the zip. This build has not been run in Firefox yet (the 4.5 Firefox build passed Mozilla's add-ons linter), and it is not signed, so Firefox removes it when it closes. |

Every earlier build, from 0.5.0 on, is in [builds/archive](builds/archive). Changes per version are on the [Releases](../../releases) page.

## Repository
- `src/`: the code. `field/` draws the background in a worker (`field/gpu/` on the graphics chip, `field/scenes/` on the processor where there is none), `ui/` is the page and its settings, `widgets/` the widgets, `css/` one stylesheet per part.
- `static/`: the page, fonts and icons.
- `extension/`: the built Chromium extension, ready to load. Do not edit it: change `src/` and run `npm run build`.
- `test/`: calendar rules, and the built extension driven in a real Chromium (`npm test`).
- `builds/`: the latest Chromium and Firefox zips; `builds/archive/` holds every earlier build.
- `docs/`: banner, badges and screen previews.

The Chrome and Firefox marks on the download buttons come from [Simple Icons](https://simpleicons.org) (CC0) and are trademarks of Google and Mozilla.

Fonts: Geist (SIL Open Font License, see `extension/fonts/OFL.txt`). The Helium and Chrome logo shapes used from v0.4.0 on come from GPL-3.0 sources and are trademarks of their owners.
