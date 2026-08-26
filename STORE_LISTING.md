# Chrome Web Store listing

Copy for the developer dashboard, kept in the repo so it stays in sync with
what the extension actually does. Build the upload with `./bin/package`.

## Identity

- **Name:** Omarchy Tile Mode for YouTube
- **Category:** Functionality & UI
- **Language:** English

The name deliberately does not lead with "YouTube". Chrome Web Store branding
policy and YouTube's own brand guidelines both object to a third-party listing
that puts another product's trademark first, which is a common rejection.

## Short description

132 char limit, currently 116. Same string as `description` in
manifest.json — keep the two in sync.

```
Fill your tile with the video instead of taking over the whole monitor, and repaint YouTube with your Omarchy theme.
```

## Detailed description

16,000 char limit, currently 2690. The store renders this as plain text,
so the section headings are caps rather than markdown.

```
Omarchy runs YouTube as a Chromium web app, which means it is an ordinary window in your tiling layout. That exposes a gap in YouTube itself: it only knows two sizes. Either the player sits in the middle of the page surrounded by a sidebar, a comment section and a masthead, or you press f and it calls the browser's Fullscreen API — which promotes the window to cover your entire monitor and yanks it out of the tiling layout.

Neither is what you want. You want the video to fill the tile you already gave it.

This extension adds that missing third state.

TILE MODE

Press f and the player fills the window edge to edge. No Fullscreen API, no layout change, no monitor takeover. The window stays exactly where your tiling layout put it, so the video sits next to your terminal instead of swallowing the screen.

Shift+F is left alone and still gives you real fullscreen for the times you actually want it.

Videos open in tile mode automatically. You can turn that off.

ZOOM TO FILL

A tile is almost never 16:9. Fit a widescreen video into a tall or narrow one and you get black bars down two sides — you asked for the whole tile and got two thirds of it.

Press z to crop the video to the tile's real aspect ratio instead. It fills the space completely.

OMARCHY THEMING

All 22 stock Omarchy palettes are built in, light themes included. Pick one from the settings overlay and YouTube is recolored to match your desktop.

The colors are mapped onto YouTube's own internal design tokens rather than a handful of hand-picked elements, so the recoloring reaches the whole app — menus, chips, dialogs, the player scrubber — and keeps working across YouTube's redesigns.

Installing from source instead of the store gets you one thing this build cannot do: a hook that follows your live Omarchy theme, so switching desktop themes recolors YouTube with it. A store-installed extension lives in a signed, read-only directory, which leaves nowhere for that to be written. Hence the picker.

KEYBOARD

f — toggle tile mode
Shift+F — real fullscreen
z — zoom to fill
Esc — leave tile mode
Alt+S — settings

Double-clicking the player toggles tile mode too, since YouTube's double-click otherwise means fullscreen.

Settings live behind Alt+S rather than a toolbar button because the whole point is the web app window, and that window has no toolbar to put a button in.

PRIVACY

No accounts, no tracking, no telemetry, no network requests of any kind. The only preferences stored are your own settings, kept locally in the browser. Nothing is ever transmitted.

Free and open source under the MIT license.

Source, issues and the from-source install: https://github.com/Vegasq/omarchy-youtube
```

## Privacy tab

**Single purpose:** Change how the YouTube player is laid out and colored
inside a tiling window manager — add a mode that fills the browser window with
the video without entering monitor fullscreen, and restyle the page to match
the user's desktop theme.

**Permission justification — `storage`:** Stores the user's own preferences
(tile mode on/off, zoom-to-fill, selected palette) via `chrome.storage.local`
so they persist across windows. Nothing is transmitted anywhere.

**Host permissions:** none declared. The content script is declared statically
against `*://*.youtube.com/*` in the manifest, which does not require a
separate host permission grant.

**Remote code:** No. Everything executed ships in the package.

**Data collection:** None. Tick nothing on the data disclosure form. The
extension makes no network requests of any kind; its only `fetch` calls read
its own bundled files via `chrome.runtime.getURL`.

## Screenshots

At least one is required: 1280x800 or 640x400, PNG or JPEG. Worth having three:

1. A video in tile mode next to a terminal — this is the whole pitch, and it
   only reads if the neighbouring tile is visible, so capture the full screen.
2. The same video with zoom-to-fill on, showing the black bars gone.
3. The `Alt+S` settings overlay with the palette picker open.

Capture and size them with:

```bash
hyprshot -m output -o /tmp -f shot.png
magick /tmp/shot.png -resize 1280x800^ -gravity center -extent 1280x800 shot-store.png
```

A 440x280 small promo tile is optional but makes the listing look finished.

## Submission checklist

- [ ] `./bin/package` and upload `dist/omarchy-tile-mode-for-youtube-<v>.zip`
- [ ] Verify the zip contains no `bin/`, no `install.sh`, no `theme.generated.css`
- [ ] Paste the copy above, set category and language
- [ ] Upload screenshots
- [ ] Fill the privacy tab, declare no data collection
- [ ] Set the repo URL in the detailed description and the homepage field
- [ ] Submit; first review typically takes a few days
