# Changelog

All versions of Dithergrain Tab. Each has a release on GitHub; versions marked "Build not preserved" have notes but no download.

## [1.5.0] - 2026-12-17

- New grain engine. Characters now take their colour from the light under them, so colour reads as colour. Two grids: where detail is needed (fins, rings, sparks) the field switches to half-size cells. Bright cells get a soft square of their own light behind the character.
- Every background redrawn:
  - Koi pond: real koi shapes (body, pectoral and pelvic fins, split tail) in eight varieties (kohaku, showa, tancho, sanke, ogon, asagi, chagoi, platinum). The body follows the path its head took and bends like a fish. Burst-and-glide swimming, food, ripples, lily pads with veins, lotus flowers and shadows.
  - Orbit: the Sun with limb darkening and a corona, eight planets with their own surfaces (Earth and its Moon, Jupiter's bands and spot, Saturn's rings), Kepler orbits, an asteroid belt and comets.
  - Night: stars by brightness and colour, a stippled dust band, a ridge with airglow, meteors.
  - Tide: moon and moonlit sea in perspective, glitter, a breaking shore line.
  - Contour: a real map: fine lines that follow the slope, colours by height, hillshade.
  - Snow: three depths, gusts, a snow bank, and snow that settles on the glass.
  - Embers: a fire with moving tongues, logs, sparks that cool from white to red, smoke.
  - Aurora: curtains with fine rays, green to violet with a pink hem, mountains and a lake reflection.
  - Drift: fog banks lit from above, with motes.
- New background: Dithergrain, the design system's own picture. A lit ball in ordered-dither squares on a dotted floor. Press it and it hops.
- Glass: one glass system. The search bar's dark box is gone; the field shows through the glass. Menus, the settings sheet, the pill and the undo bar are glass too.
- Settings: background choices are live previews; the sheet uses the same glass, hairlines and spacing throughout.
- Clock: Scramble now slows like a reel and counts into the new digit; Split-flap cards are glass instead of black.
- Colour is now the default; glass Tint default 30, Grain 20.


## [1.2.0] - 2026-12-16

- Frosted glass: every word and button sits on a sharp, borderless pane of frosted glass. The background melts into soft light behind it. Settings: Behind text (Frosted glass or Plain), Frost, Tint (how dark the glass is), Grain.
- Orbit is larger and sits across from the text: right of left-aligned text, left of right-aligned, centered behind centered text.
- Greeting: Fit one line (gets smaller only if it would run off the page) or Wrap, with its own size.
- Settings: a Simple / Advanced switch, two equal halves that fit the sidebar; the panel opens faster.
- Top row: the date can sit in the left or right corner; the bookmarks row can be Auto, Left, Center or Right. Centered means centered on the screen.
- Greetings: about 80 new lines. Every new tab gets a fresh line for the time of day, and a line is not repeated until the others have had their turn.
- Rain is now green Matrix rain.
- Dark only: the light theme is removed. Glow is removed.
- Click effects (comets, shooting stars and the like) are off by default; turn them on under Background.
- Every background's motion reworked, with attention to how things really move:
  - Koi: steer by wander, edges, neighbours, food and the pointer; swim in tail-beat bursts and glide; leave a wake; nudge the lily pads, which drift and slow.
  - Embers: one gusting wind leans the flames and carries the smoke; each spark is lifted by its own heat, dragged by the air, cools from white to gold, orange and red, then sinks; logs pop now and then.
  - Orbit: elliptical orbits by Kepler's laws (faster near the sun); nearer planets draw larger; planets lit as spheres; the ring and the moon pass in front of and behind their planet; a comet swings past the sun now and then, its tail pointing away from it.
  - Aurora: two curtains with a sharp lower hem that fades upward; folds travel along them, rays drift and flicker, green low, violet high, pink on the hem when strongest.
  - Drift: one wind carries all the fog, near banks faster than far ones, warped so they billow.
  - Night: gentler twinkling; meteors flare and burn out partway across; the dust band is stippled.
  - Matrix rain: brighter heads and smoother fading tails.
  - Tide: several wave trains, each at the speed its length gives in deep water, with sharp crests, foam and falling spray.
  - Contour: lines stay one thickness on steep and gentle ground; the map drifts slowly.
  - Snow: flakes at different depths flutter as they fall and are carried by gusting wind.


## [1.0.0] - 2026-12-16

- Three new backgrounds, each with its own intro. Embers: a fire along the bottom, coals and rising sparks that cool from gold to red; it catches from one falling spark and spreads outward. Orbit: a sun, five planets on tilted orbits, a ringed giant, a moon and a belt of rocks; the sun ignites and the orbits are drawn from the inside out. Aurora: curtains of light over a ridge of hills that unfurl from left to right after the stars come out. Press the field for sparks, a comet or a surge of light.
- Color mode (Settings, Background): many inks at once, not one tint. Koi in four patterns, cyan water, green pads; gold, orange and red fire; violet and pink fog; teal and deep blue sea; and so on. Monochrome stays the default.
- Amount per background: how many koi, stars, sparks, snowflakes; how thick the fog or heavy the rain.
- Cell size now changes detail only. Smaller cells draw the same fish, waves and planets with more characters; they no longer grow or shrink with the cells.
- Three new clock changes: Dissolve (the old digit breaks into the background's characters), Scramble and Split-flap.
- Date format (long, short, numeric, ISO), °C or °F, background by time of day (one for the day, one for the night, with the times you pick), and Hold still on battery.
- Widgets, all optional: notes saved as you type, a focus timer (15, 25 or 50 minutes) that rings the background when done, and recently closed tabs.
- Settings redesigned: a sheet with sections in a side list and its own controls (choice strips, switches, tick meters, short menus) in place of the old sliders.
- Small windows: the clock and greeting shrink gently with the window instead of in step with it, so they stay readable.
- New icon: a disc lit from the top left that breaks into grain, in the toolbar, the extensions page and the tab.


## [0.7.0] - 2026-12-16

> Build not preserved. Only these notes remain.

- New background: Koi pond. Koi swim under lily pads with fins and a swinging tail, light moves on the water, drops ring out. Press the water to feed them; they follow the pointer when it is near.
- Intros rebuilt from scratch. Each background now builds itself: stars ignite from the middle and two shooting stars cross on Night, the shower starts column by column on Rain, the sea rises on Tide, height lines draw in from the lowest on Contour, a flurry settles into a slow fall on Snow, fog condenses on Drift, a drop ripples out and the koi swim in on Koi pond. The page arrives once the field is half built. Entrance is now Background, Quick (double speed) or None; the old Warp, Bloom, Drop, Scatter and Sweep settings become Background.
- Clear space: the field is cut away at an even distance around every line of text and every button, following their real outlines. New setting Look, Clear space (Tight 6 px, Normal 12 px, Roomy 20 px). Each top-row button gets its own clear space instead of one band across the page.
- The date and weather lose their box and border, so they match the clock, search and buttons.
- Fonts: the Shortcuts, Search and Info font settings now reach the top-row buttons, More, the search field and suggestions, which used to keep their own font. All three font settings show in Simple mode.
- Shortcuts: right-click menu on every shortcut, including the starter ones, with Open in new tab, Copy address, Rename, Move left or right and Remove (Undo for six seconds).
- Settings panel: fixed height, so it no longer jumps when you switch tabs; the segmented controls no longer draw guide lines across rows. Change field and Play on now say they take effect from the next tab.
- Backgrounds polished: Drift has finer detail and moves sideways; Night has brighter stars that sparkle; Rain has near and far drops and splashes; Tide has a bright surface line and spray; Contour has dotted shoulders between lines; Snow has near and far flakes and a growing drift.

- First listed under 0.6.0 in later changelogs, but not in the 0.6.0 build: top-row buttons shrink to fit as many as possible, with long names cut short (full name on hover), and only what still doesn't fit goes into `[ More ]`. Folder buttons: tick Folder button on a bookmark folder in the picker and it becomes `[ Name/ ]` in the row, opening a menu of what's in the folder now.

## [0.6.0] - 2026-12-16

- Shortcuts are the library's bracket buttons, in a row along the top. `[ More ]` holds what doesn't fit and the rest of your bookmarks. Bookmark-picked shortcuts follow renames and disappear when the bookmark is deleted.
- Bookmark picker with checkboxes in Settings, Shortcuts (optional `bookmarks` permission).
- Settings: one switch size, missing card and row borders restored, wider panel so all seven tabs fit, Widgets renamed Info.
- Date and weather sit in a box again (Settings, Info, Box behind it) so the field can't run through them.
- Glow redone: a separate light pass over the field, so halos no longer cover the letters; clean type glows with a text shadow.
- Light mode: the field has its own darker inks and heavier glyphs, so Night, Snow and Drift show up.
- Entrance "Match field" (new default): stars and shooting stars on Night, pouring columns on Rain, a rising sea on Tide, settling flakes on Snow, a map drawn by height on Contour, rolling fog on Drift. Switching fields plays the new field's entrance.
- Many more greetings, by time of day, weekday and a few dates.
- Readability: text, borders and spacing checked in both themes; outer edges of boxes and menus at 3:1 or better; one clear cell kept around text and a small gap around boxes.
- Security and quality: tighter content security policy; shortcut, bookmark and imported addresses limited to http and https; imported settings checked key by key; weather requests sent without cookies or referrer; the field stops scanning the page while the tab is hidden and skips work when nothing moved.


## [0.5.0] - 2026-12-16

- Settings: Center piece is a dropdown so nothing is cut off; Play intro keeps the panel open.
- Glow: a CRT-style glow on each ASCII character, no haze over the field. Dark theme only.
- Logos: Helium and Chrome shown with their wordmarks (Wordmark switch); thin strokes thickened, more contrast on Chrome.
- Shortcuts: smaller tiles (S 96x56, M 120x72, L 150x88); every row, including Add, follows the alignment.
- Greeting: Your name field and a Lines option (One or Two). One line stretches to the screen edges.
- Frame rate: Display mode follows the screen's refresh rate (60, 120, 144 Hz and up), dropping to 30 fps if frames stay below 42 fps.
- Checked at 1440x900, 1280x720, 760x560, 800x1200 portrait and 2560x1080 ultrawide.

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

