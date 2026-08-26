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

## Short description (132 char limit, currently 116)

> Fill your tile with the video instead of taking over the whole monitor, and
> repaint YouTube with your Omarchy theme.

## Detailed description

> Omarchy runs YouTube as a Chromium web app in a tiling window manager. That
> creates a gap: YouTube only knows two sizes, embedded-in-the-page and
> fullscreen. Fullscreen calls the browser's Fullscreen API, which promotes the
> window to cover the entire monitor and pulls it out of the tiling layout.
> There is no way to say "just fill this tile with the video".
>
> This extension adds that missing third state.
>
> TILE MODE
> Press f and the player fills the window edge to edge. No Fullscreen API, no
> layout change — the window stays exactly where your tiling layout put it, so
> the video sits next to your terminal instead of swallowing the screen.
> Shift+F still gives you real fullscreen when you want it.
>
> ZOOM TO FILL
> A tile is almost never 16:9, so a letterboxed video wastes it on black bars.
> Press z to crop the video to the tile's real aspect ratio.
>
> OMARCHY THEMING
> All 22 stock Omarchy palettes are built in, mapped onto YouTube's own design
> tokens so the whole app is recolored, not just a few buttons — including the
> five light themes. Pick one from the settings overlay. If you install from
> source instead, a helper script and theme hook follow your live Omarchy theme
> automatically.
>
> KEYS
> f — toggle tile mode
> Shift+F — real fullscreen
> z — zoom to fill
> Esc — leave tile mode
> Alt+S — settings
>
> The web app window has no toolbar, and therefore no extension popup, which is
> why settings live behind a keyboard shortcut.
>
> No accounts, no tracking, no network requests. Source: https://github.com/Vegasq/omarchy-youtube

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
