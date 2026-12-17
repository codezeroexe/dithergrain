# Dithergrain Tab

A new tab page for Chrome, Helium and other Chromium browsers, built from the Dithergrain design system.

## 2.9.0
- Dithergrain background: Ball option adds Horizon, Cradle, Moon phase (follows the real moon) and Lantern. Scenes sit on the side away from the clock; with centered layout they move lower and smaller.

## 2.8.0
- Dithergrain logo: Bayer-dithered ball beside a Bayer-dithered serif wordmark that sweeps in.
- Dithergrain ball background: new Ball option, Bayer or ASCII globe.
- Sheet settings: tabs in an even 3-column grid, smaller Simple/Advanced switch.

## 2.7.0
- Settings is a full-height Sheet with tabs along the top; it opens on the left when the center block is right-aligned.
- Search can sit apart from the clock: Settings > Search > Place (With clock, Top, Center, Bottom) and Align.
- Setting descriptions cut to the basics.

## 2.6.0
- Info line styles: Plain, Brackets, Cells, Ledger, Prompt, Meters (pixel weather mark), Tab. Settings > Info > Style.
- Weight sliders (Auto or 50 to 900): clock, greeting, logo word, widget big type.

## 2.5.0
- Results panel, ! site list and Shift+Enter cycle strip come in the seven search styles. Each follows the box style by default (Match) or can be set on its own in Settings > Search.
- Bang chip is square, no pill.

## 2.4.0
- Search styles redone: Brackets (refined), Cells, Ruler, Prompt, Crop marks, Tab, Bare. Outline, Filled, Line and Pill removed (old picks fall back to Brackets).
- Search placeholder follows the chosen search font.

## Install (unpacked)
1. Unzip this folder.
2. Open chrome://extensions and turn on Developer mode.
3. Click "Load unpacked" and pick this folder.
4. Open a new tab.

## Use
- Type anywhere to search. `/` focuses the box.
- Bangs: `!yt cats`, `cats !gh`, `!w`, `!r`, `!a`, `!m`, `!so`, `!mdn`, `!npm`, `!x`, `!imdb`, `!sp`, `!tr`, `!ddg`, `!g`. Type `!` to see the list; Tab completes.
- Ctrl K (Cmd K) opens commands.
- Press the field to send a ring. On Night, pressing the sky sends a shooting star. On Koi pond, pressing the water drops food and the koi swim to it.
- Right-click any shortcut, the starter ones included: Open in new tab, Copy address, Rename, Move, Remove.
- Shortcuts sit along the top as word-only bracket buttons, like a bookmarks bar. What doesn't fit, and every bookmark not in the row, is under `[ More ]`; `+ Row` there adds one. Buttons shrink before anything moves into More. A bookmark folder can be a button too (`[ Work/ ]`) that opens a menu of what's inside; folder buttons show in the top row only. Settings, Shortcuts has a checkbox list of your bookmarks and can put the row under the search box instead.
- Settings sit in a sheet on the right, with sections down its left side: Background, Layout, Center, Date and weather, Search, Shortcuts, Widgets, Motion, Data. More options (bottom of the list) shows the finer settings.
- Backgrounds: Drift, Night, Rain, Tide, Contour, Snow, Koi pond, Embers, Orbit, Aurora, Black hole, Dithergrain (the design system's lit ball). Each has its own amount (fish, stars, snow, sparks and so on) and its own Color or Monochrome choice (Dithergrain is monochrome only). Settings shows each one as a small live preview.
- Widgets (all off by default): notes, a focus timer, recently closed tabs.

## Permissions
- `storage`: your settings.
- `bookmarks` (optional): asked only when you press Use bookmarks, and removable from Settings, Shortcuts. Bookmarks are read on this page only and never sent anywhere.
- `sessions` (optional, new in 1.0): asked only when you turn on Recently closed in Settings, Widgets. Used to list and reopen your last closed tabs on this page; nothing is sent anywhere.
- open-meteo.com: weather and city lookup, only if you turn weather on. Nothing else goes over the network.

## Changelog
### 2.3.0
- Plain mode: the field no longer draws over text. Both character layers clear around every part with a margin, and the edge only lightly brightens, like the design system's ASCII field.

### 2.2.0
- Every widget checked at S, M and L: terminal to-do no longer spills out, year dots fit, month grid beside its event list fits at M, world clock and digits fill their large size, timer shows progress.
- Layout editor rebuilt on pointer events (mouse, pen, touch): drag onto a free square or swap with another widget; the grid scales to fit beside the clock and above the panel.
- Each widget's editor bar is fixed: design, S, M, L and remove always sit in the same place.
- Several Google Calendars at once.
- Hours (12 h / 24 h) shows for the greeting's time too.
- Data lists every permission, with Allow and Remove.
- Shortcut styles: Brackets, Cells, Plain, Underline, Terminal, Numbered. Folder labels: Name/, + Name, Name ▾, Name. Folders open as a nested accordion or as sections.
- Simple / Advanced fits its wider rail.

### 2.1.0
- Widgets settings trimmed to: show, edit layout, big type, hours (follow, 12 h, 24 h), week starts, Google Calendar.
- Layout editor: dashed grid of free cells, drag widgets around, drag or click new ones in from a panel of live previews, cycle design and size, save or cancel.
- World clock: empty rows are "+ add city", which opens a city search; hover a city to remove it.
- Calendar reads Google Calendar through its secret iCal address.
- Dither entrances no longer paint a dark box first.
- Every slider has a reset-to-default button; the Simple/Advanced switch has a fixed width.

### 2.0.0
- Widgets are back as a grid of 150px cells: weather (today, week), to-do (list, terminal), timer (digits, sand), day and year, clock (digits, ring, world, words), calendar (next, agenda, month). Each comes in S, M and L.
- The grid fills the space the clock and search leave free: left block puts widgets on the right, right on the left, center on both sides, top below, bottom above.
- Widget big type follows the main clock font or a font of its own; labels stay mono; 12/24 h follows the clock.
- The corner date and weather can be turned off.
- Search finds open tabs (switch to them), history, recently closed tabs and live suggestions, each opt-in.
- Ctrl/Cmd+Enter opens in the background, Alt+Enter opens every ticked site, pasting an address into the empty box opens it.

### 1.6.0
- Settings redrawn in Dithergrain: square cells sharing 1px lines, fill to select, mono section labels.
- Plain mode: the field flows around each part and brightens along its edge, instead of boxes painted over it.
- Resolution replaces cell size: more characters means more detail, not a repeated picture.
- Drift colour schemes: Dusk, Ember, Sea, Moss, Rose, Aurora.
- Black hole: closer and larger, matter streaming round the disk, leans toward the text's side.
- Bare background: a quiet terminal log of the session with a blinking cursor.
- Logos drawn crisp from their vectors on their own pane; glass padding follows the text's size.
- Page text no longer selects on double click. Widgets removed.
- Shift+Enter cycles chosen !bang sites (Google, YouTube, Reddit, ChatGPT, Claude, Wikipedia by default; pick in Settings, Search); let go of Shift to open.
- Search results panel in three looks: Cells (default), Terminal, Split. Box restyled square in mono with the ⌕ mark; Style is a dropdown; cycle sites are checkboxes. Every settings tab follows suit: fonts, clock change, date format, entrance and align are dropdowns (fonts shown in their own face); corner pieces are checkboxes.

### 1.5.0
- Drawing moved to the GPU. The field and the glass are drawn by WebGL shaders straight into the page's canvas; the CPU only works out the scene and fills two small textures. Main-thread time per frame in tests: about 0.4 to 4.7 ms. Falls back to 2D drawing where WebGL is missing.
- Koi redrawn after the way koi read in characters: slim bodies of dense characters that travel with the fish, fins and a long two-lobed tail in hatched strokes that row, trail and swing out of turns. Koi dart away from the pointer.
- New background: Black hole. A thin hot disk seen nearly edge-on, its far side bent over and under the shadow, a photon ring, the near side brighter (Doppler), lensed stars. Press to drop matter in.
- Colour or Monochrome is set per background (Settings, Background, Color). Matrix rain can be monochrome. Dithergrain stays monochrome.
- Glass is frameless: no edge line; each pane fades out over its last few pixels and touching panes run together. Tint now smokes the glass at every setting.
- Each part has its own pane, so the clock's pane hugs the clock.
- The Dither clock change is drawn on a clear canvas, so it never paints a dark box on the glass.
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

### 1.2.0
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

### 1.0.0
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

### 0.7.0
- New background: Koi pond. Koi swim under lily pads with fins and a swinging tail, light moves on the water, drops ring out. Press the water to feed them; they follow the pointer when it is near.
- Intros rebuilt from scratch. Each background now builds itself: stars ignite from the middle and two shooting stars cross on Night, the shower starts column by column on Rain, the sea rises on Tide, height lines draw in from the lowest on Contour, a flurry settles into a slow fall on Snow, fog condenses on Drift, a drop ripples out and the koi swim in on Koi pond. The page arrives once the field is half built. Entrance is now Background, Quick (double speed) or None; the old Warp, Bloom, Drop, Scatter and Sweep settings become Background.
- Clear space: the field is cut away at an even distance around every line of text and every button, following their real outlines. New setting Look, Clear space (Tight 6 px, Normal 12 px, Roomy 20 px). Each top-row button gets its own clear space instead of one band across the page.
- The date and weather lose their box and border, so they match the clock, search and buttons.
- Fonts: the Shortcuts, Search and Info font settings now reach the top-row buttons, More, the search field and suggestions, which used to keep their own font. All three font settings show in Simple mode.
- Shortcuts: right-click menu on every shortcut, including the starter ones, with Open in new tab, Copy address, Rename, Move left or right and Remove (Undo for six seconds).
- Settings panel: fixed height, so it no longer jumps when you switch tabs; the segmented controls no longer draw guide lines across rows. Change field and Play on now say they take effect from the next tab.
- Backgrounds polished: Drift has finer detail and moves sideways; Night has brighter stars that sparkle; Rain has near and far drops and splashes; Tide has a bright surface line and spray; Contour has dotted shoulders between lines; Snow has near and far flakes and a growing drift.

### 0.6.0
- Shortcuts are the library's bracket buttons, in a row along the top. `[ More ]` holds what doesn't fit and the rest of your bookmarks. Bookmark-picked shortcuts follow renames and disappear when the bookmark is deleted.
- Bookmark picker with checkboxes in Settings, Shortcuts (optional `bookmarks` permission).
- Top-row buttons shrink to fit as many as possible; long names are cut short (full name on hover). Only what still doesn't fit goes into `[ More ]`.
- Folder buttons: tick Folder button on a bookmark folder in the picker and it becomes `[ Name/ ]` in the row, opening a menu of what's in the folder now, subfolders included. Folders whose buttons spill show inside `[ More ]`.
- Settings: one switch size, missing card and row borders restored, wider panel so all seven tabs fit, Widgets renamed Info.
- Date and weather sit in a box again so the field can't run through them (replaced in 0.7.0).
- Glow redone: a separate light pass over the field, so halos no longer cover the letters; clean type glows with a text shadow.
- Light mode: the field has its own much darker inks and heavier glyphs.
- Entrance "Match field" (new default): stars and shooting stars on Night, pouring columns on Rain, a rising sea on Tide, settling flakes on Snow, a map drawn by height on Contour, rolling fog on Drift. Switching fields plays the new field's entrance.
- Many more greetings, by time of day, weekday and a few dates.
- Readability: bookmark names in the picker read correctly in light mode; text, borders and spacing checked in both themes; outer edges of boxes and menus at 3:1 or better; one clear cell kept around text and a small gap around boxes.
- Security and quality: tighter content security policy; shortcut, bookmark and imported addresses limited to http and https; imported settings checked key by key; weather requests sent without cookies or referrer; the field stops scanning the page while the tab is hidden and skips work when nothing moved.

## Files
- `js/grain.js`: the grain engine, all eleven backgrounds, the glass and the settings previews. Follows the display refresh rate.
- `js/app.js`: the page.
- `js/dithergrain.js`, `css/dithergrain.css`: the Dithergrain bundle, unchanged.
- `css/tokens.css`: generated from Dithergrain tokens.json.
- Fonts: Geist (SIL Open Font License, see fonts/OFL.txt).
