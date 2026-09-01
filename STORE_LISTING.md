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

16,000 char limit, currently 3033. The store renders this as plain text,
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

STAYS OUT OF THE WAY

None of this applies to YouTube in a normal browser tab. The extension checks whether it is running in a web app window — one with no tab strip and no address bar — and stays completely dormant otherwise: no theming, no tile mode, no rebound keys. If you want it everywhere, one checkbox in the settings turns that off.

PRIVACY

No accounts, no tracking, no telemetry, no network requests of any kind. The only preferences stored are your own settings, kept locally in the browser. Nothing is ever transmitted.

Free and open source under the MIT license.

Source, issues and the from-source install: https://github.com/Vegasq/omarchy-youtube
```

## Privacy practices tab

Every field below is blocking: the dashboard will not let the item be published
until each is filled in.

### Single purpose description

```
This extension has one purpose: to change how the YouTube player is laid out
and coloured so that it behaves correctly inside a tiling window manager.

It adds a display mode that makes the video fill the browser window without
entering monitor fullscreen, because YouTube's own fullscreen uses the
Fullscreen API, which forces the window to cover the whole screen and removes
it from the tiling layout. It also restyles YouTube's interface to match the
colours of the user's desktop theme.

It activates only in a Chromium application window (one opened with --app,
which has no tab strip or address bar) and stays inactive in ordinary browser
tabs unless the user opts in.

Both behaviours are presentation changes to youtube.com. The extension does
nothing else.
```

### Host permission justification

The extension declares no `host_permissions` key, but the Web Store treats a
content script's `matches` pattern as a host permission, so this field is still
required.

```
The extension declares a single content script matching *://*.youtube.com/*.

Host access to youtube.com is required because the extension's entire function
is to restyle and re-lay-out the YouTube player: it reads the page to find the
player element, applies CSS that resizes it to fill the browser window, and
overrides YouTube's colour tokens to match the user's desktop theme. None of
this is possible without access to the page itself.

No other host is requested. The extension makes no network requests to
youtube.com or anywhere else, and reads no page content beyond what is needed
to locate and restyle the player. Nothing from the page is stored or
transmitted.
```

### Storage justification

```
The storage permission is used to remember the user's own settings via
chrome.storage.local: whether videos open in tile mode, whether the video is
cropped to fill the window, whether the key remapping and restyling are
enabled, and which colour palette is selected.

These are preferences the user sets in the extension's own settings panel. They
are stored locally so they persist across browser windows and restarts. No
browsing data, page content, or personal information is stored, and nothing is
transmitted anywhere.
```

### Background service worker

Not a dashboard field, but reviewers ask about it. No permission is declared for
it: `chrome.windows.get` returns a window's `type` without the `tabs`
permission, which is all the worker reads.

```
The extension includes a service worker with a single responsibility: when a
content script asks, it reports whether the window it is running in is an
application window or a normal browser window, using chrome.windows.get.

This is what allows the extension to stay inactive on YouTube in ordinary
tabs. It reads only the window's type. It does not read tab URLs, titles or
any other tab data, and the `tabs` permission is not requested. The worker
makes no network requests and stores nothing.
```

### Remote code

Answer **"No, I am not using remote code."** Verified against the source: there
is no `eval`, no `new Function`, no injected `<script>`, and no external URL
anywhere in the shipped files. The only two `fetch` calls both read the
extension's own bundled files through `chrome.runtime.getURL`.

If a text box appears:

```
All code executed by the extension is contained in the uploaded package. The
extension does not load, evaluate, or execute any code fetched from a remote
source. Its only two fetch calls read files bundled inside the extension
itself, via chrome.runtime.getURL.
```

### Data usage

On the data collection form, select **nothing** — no categories apply. The
extension makes no network requests of any kind.

Then tick all three certification checkboxes, each of which is true:

- I do not sell or transfer user data to third parties, outside of the approved
  use cases
- I do not use or transfer user data for purposes that are unrelated to my
  item's single purpose
- I do not use or transfer user data to determine creditworthiness or for
  lending purposes

## Publisher settings

Separate from the Privacy tab, on the **Settings** page:

- Enter a publisher contact email, then click through the verification link
  Google sends to it. Both are blocking, and the verification email is easy to
  miss — check spam if it does not arrive.
- The address does not have to match the Google account that owns the listing,
  but it becomes publicly visible on the listing page.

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

Package and listing:

- [ ] `./bin/package`, upload `dist/omarchy-tile-mode-for-youtube-<v>.zip`
- [ ] Verify the zip has no `bin/`, no `install.sh`, no `theme.generated.css`
- [ ] Paste the short and detailed descriptions, set category and language
- [ ] Upload at least one screenshot (three recommended, see above)
- [ ] Optional: 440x280 promo tile

Privacy practices tab (all blocking):

- [ ] Single purpose description
- [ ] Host permission justification for `*://*.youtube.com/*`
- [ ] Storage justification
- [ ] Remote code: "No, I am not using remote code"
- [ ] Data collection form: nothing selected
- [ ] All three data usage certification checkboxes ticked

Settings page (all blocking):

- [ ] Publisher contact email entered
- [ ] Publisher contact email verified via the emailed link

Then submit. First review commonly takes a few days, and can take longer for an
extension that restyles a Google property.
