# Omarchy Tile Mode for YouTube

A Chromium extension for the `SUPER + SHIFT + Y` YouTube web app on
[Omarchy](https://omarchy.org).

## Why

The web app launches as `chromium --app=https://youtube.com/`, so it is a plain
Hyprland window in the tiling layout. YouTube only knows two sizes: embedded in
the page, or fullscreen. Fullscreen calls the Fullscreen API, which makes
Hyprland promote the window to cover the whole monitor — it leaves the tile
entirely. There is no built-in way to say "just fill this tile with the video".

This extension adds that missing state, and repaints YouTube with your Omarchy
palette on the way.

## Tile mode

Tile mode lifts the player out of the page as a viewport-sized fixed element:
the video fills the window edge to edge while the window stays exactly where the
tiling layout put it. No Fullscreen API, no layout change.

| Key | Action |
| --- | --- |
| `f` | Toggle tile mode |
| `Shift+F` | Real fullscreen (takes over the monitor, unchanged) |
| `z` | Zoom to fill — crop the video to the tile instead of letterboxing |
| `Esc` | Leave tile mode |
| `Alt+S` | Settings overlay |

Double-clicking the player toggles tile mode too, since YouTube's double-click
otherwise means fullscreen.

`z` matters more than it sounds: a tile is rarely 16:9, so a letterboxed video
leaves black bars down two sides. Zoom-to-fill crops to the tile's real aspect
ratio.

Videos open in tile mode automatically; turn that off in `Alt+S`.

The `--app` window has no toolbar, and therefore no extension popup, which is
why the settings live behind a keyboard shortcut.

## Scope

The extension only activates in the web app window. YouTube in a normal browser
tab is left completely alone — no theme, no tile mode, no rebound keys.

It tells the two apart by window type: `chromium --app=` opens a window with no
tab strip and no omnibox, which Chromium reports as an app window rather than a
normal one. A content script can't see that, so a service worker answers the
question; it reads nothing but the window's type.

Turn off **Only in the web app window** in `Alt+S` to run everywhere. That
shortcut still works in a dormant tab, so the setting can't lock you out.

## Install

### From source (recommended on Omarchy)

```bash
git clone https://github.com/Vegasq/omarchy-youtube.git
cd omarchy-youtube
./install.sh
```

Then load it once in Chromium:

1. `chromium --new-window chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → this directory

It loads across the whole Chromium profile, but only acts in the web app
window — see [Scope](#scope).

This path gets live theme following: `install.sh` installs a hook in
`~/.config/omarchy/hooks/theme-set.d/`, so switching your Omarchy theme
regenerates the extension's palette. Open windows pick it up on reload.

### From the Chrome Web Store

Install, and pick your palette under **Palette** in `Alt+S`. All 22 stock
Omarchy themes are bundled.

Store installs cannot follow your live theme. The extension directory is signed
and read-only, so the generator script has nowhere to write — hence the picker.
If you switch themes often, install from source instead.

## Theming

Omarchy publishes the active palette as TOML at
`~/.local/state/omarchy/current/theme/colors.toml`. `bin/omarchy-youtube-theme`
reads it and writes `src/theme.generated.css`: a small block of `--omy-*`
variables. `bin/omarchy-bundle-themes` does the same across every installed
theme, producing `src/themes.json` for store builds.

`src/native.css` then maps those onto YouTube's own `--yt-spec-*` design tokens.
That layer is where YouTube's entire component library resolves its colors, so
overriding it reskins the whole app from one place rather than chasing
individual components across redesigns.

Each palette carries its `mode`, so the five light Omarchy themes flip
`color-scheme` rather than painting light colors into a shell that still reports
itself as dark.

Every variable has a hardcoded fallback, so the extension is correct before any
of these scripts has run.

## Layout

```
manifest.json               MV3 manifest
src/content.js              tile mode, key handling, palette resolution, settings
src/worker.js               service worker: is this an app window or a normal tab?
src/tile.css                the fill-the-tile player layout
src/native.css              Omarchy palette mapped onto --yt-spec-* tokens
src/theme.generated.css     generated from the active theme (source installs)
src/themes.json             all installed palettes, bundled (store builds)
bin/lib-palette.sh          shared colors.toml -> --omy-* mapping
bin/omarchy-youtube-theme   active theme  -> theme.generated.css
bin/omarchy-bundle-themes   all themes    -> themes.json
bin/package                 build the Web Store zip
install.sh                  generate palette + install the theme-set hook
STORE_LISTING.md            Web Store copy and submission checklist
```

## License

MIT
