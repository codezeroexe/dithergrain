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
- Shortcuts sit along the top as word-only bracket buttons, like a bookmarks bar. What doesn't fit, and every bookmark not in the row, is under `[ More ]`; `+ Row` there adds one. Buttons shrink before anything moves into More. A bookmark folder can be a button too (`[ Work/ ]`) that opens a menu of what's inside; folder buttons show in the top row only. Settings, Shortcuts has a checkbox list of your bookmarks and can put the row under the search box instead.
- Settings: field style (Drift, Night, Rain, Tide, Contour, Snow), cell size, speed, density, pointer light, theme, clock face, 12/24 h, entrance, default search, weather city, export and import.

## Permissions
- `storage`: your settings.
- `bookmarks` (optional): asked only when you press Use bookmarks, and removable from Settings, Shortcuts. Bookmarks are read on this page only and never sent anywhere.
- open-meteo.com: weather and city lookup, only if you turn weather on. Nothing else goes over the network.

## Changelog
### 0.6.0
- Shortcuts are the library's bracket buttons, in a row along the top. `[ More ]` holds what doesn't fit and the rest of your bookmarks. Bookmark-picked shortcuts follow renames and disappear when the bookmark is deleted.
- Bookmark picker with checkboxes in Settings, Shortcuts (optional `bookmarks` permission).
- Top-row buttons shrink to fit as many as possible; long names are cut short (full name on hover). Only what still doesn't fit goes into `[ More ]`.
- Folder buttons: tick Folder button on a bookmark folder in the picker and it becomes `[ Name/ ]` in the row, opening a menu of what's in the folder now, subfolders included. Folders whose buttons spill show inside `[ More ]`.
- Settings: one switch size, missing card and row borders restored, wider panel so all seven tabs fit, Widgets renamed Info.
- Date and weather sit in a box again (Settings, Info, Box behind it) so the field can't run through them.
- Glow redone: a separate light pass over the field, so halos no longer cover the letters; clean type glows with a text shadow.
- Light mode: the field has its own much darker inks and heavier glyphs.
- Entrance "Match field" (new default): stars and shooting stars on Night, pouring columns on Rain, a rising sea on Tide, settling flakes on Snow, a map drawn by height on Contour, rolling fog on Drift. Switching fields plays the new field's entrance.
- Many more greetings, by time of day, weekday and a few dates.
- Readability: bookmark names in the picker read correctly in light mode; text, borders and spacing checked in both themes; outer edges of boxes and menus at 3:1 or better; one clear cell kept around text and a small gap around boxes.
- Security and quality: tighter content security policy; shortcut, bookmark and imported addresses limited to http and https; imported settings checked key by key; weather requests sent without cookies or referrer; the field stops scanning the page while the tab is hidden and skips work when nothing moved.

## Files
- `js/grain.js`: the 60 fps field (all six styles).
- `js/app.js`: the page.
- `js/dithergrain.js`, `css/dithergrain.css`: the Dithergrain bundle, unchanged.
- `css/tokens.css`: generated from Dithergrain tokens.json.
- Fonts: Geist (SIL Open Font License, see fonts/OFL.txt).
