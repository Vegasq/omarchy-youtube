# YouTube for Omarchy

A Chromium extension for the `SUPER + SHIFT + Y` YouTube web app on Omarchy.

## Why

The web app is launched as `chromium --app=https://youtube.com/`, so it is a
plain Hyprland window in the tiling layout. YouTube's own fullscreen (`f`) calls
the Fullscreen API, which makes Hyprland promote that window to **monitor**
fullscreen — it leaves the tile entirely. There is no built-in way to say
"just fill this tile with the video", and the app otherwise looks like a browser
tab rather than an Omarchy window.

This extension adds that missing state and repaints YouTube with your Omarchy
palette.

## Tile mode

Tile mode lifts the player out of the page as a viewport-sized fixed element:
the video fills the whole window, edge to edge, while the window stays exactly
where the tiling layout put it. No Fullscreen API, no layout change.

| Key | Action |
| --- | --- |
| `f` | Toggle tile mode |
| `Shift+F` | Real fullscreen (takes over the monitor, unchanged) |
| `z` | Zoom to fill — crop the video to the tile instead of letterboxing |
| `Esc` | Leave tile mode |
| `Alt+S` | Settings overlay |

Double-clicking the player toggles tile mode too (YouTube's double-click
normally means fullscreen).

`z` matters more than it sounds: a tile is rarely 16:9, so a letterboxed video
leaves black bars. Zoom-to-fill crops to the tile's real aspect ratio.

Videos open in tile mode automatically; turn that off in `Alt+S`.

## Theming

Omarchy publishes the active palette as TOML at
`~/.local/state/omarchy/current/theme/colors.toml`. `bin/omarchy-youtube-theme`
reads it and writes `src/theme.generated.css`, a small block of `--omy-*`
variables. The stylesheets map those onto YouTube's own `--yt-spec-*` design
tokens, which reskins the entire app in one place rather than chasing individual
components across YouTube redesigns.

`install.sh` drops a hook in `~/.config/omarchy/hooks/theme-set.d/`, so
switching themes regenerates the CSS; open windows pick it up on reload.

Every variable has a hardcoded fallback, so the extension works before the
script has ever run.

## Install

```bash
./install.sh
```

Then load it once in Chromium:

1. `chromium --new-window chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → this directory

It applies to the whole Chromium profile, including the `--app` window.

## Layout

```
manifest.json               MV3 manifest
src/content.js              tile mode, key handling, settings overlay
src/tile.css                the fill-the-tile player layout
src/native.css              Omarchy palette mapped onto --yt-spec-* tokens
src/theme.generated.css     generated from the active theme
bin/omarchy-youtube-theme   colors.toml -> theme.generated.css
install.sh                  generate theme + install theme-set hook
```

## Notes

- The `--app` window has no toolbar, so there is no extension popup. `Alt+S` is
  the settings UI.
- Settings are stored in `chrome.storage.local` and shared across windows.
