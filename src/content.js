/* ---------------------------------------------------------------------------
 * YouTube for Omarchy — content script
 *
 * The problem this solves: in the `--app` YouTube window, YouTube's own
 * fullscreen (`f`) calls the Fullscreen API, which makes Hyprland promote the
 * window to monitor fullscreen and rip it out of the tiling layout. There is
 * no built-in way to say "just fill this tile with the video".
 *
 * Tile mode is that missing state: the player fills the window, the window
 * stays exactly where the tiling layout put it.
 * ------------------------------------------------------------------------- */

const DEFAULTS = {
  appOnly: true, // only take over in the chromeless --app window
  autoTile: true, // enter tile mode automatically when a video opens
  fill: false, // crop the video to the tile instead of letterboxing
  remapF: true, // f -> tile mode, Shift+F -> real (monitor) fullscreen
  nativeChrome: true, // Omarchy scrollbars, full-width grid
  theme: true, // repaint YouTube with the Omarchy palette
  themeName: "auto", // "auto" = follow the live Omarchy theme; else a bundled name
};

// Used when neither a generated palette nor the requested bundled name exists.
const FALLBACK_THEME = "tokyo-night";

let settings = { ...DEFAULTS };
let tiled = false;
let toastTimer = null;

/* --- window classification -----------------------------------------------
 *
 * Omarchy's SUPER+SHIFT+Y runs `chromium --app=https://youtube.com/`: a window
 * with no tab strip and no omnibox. That window is what this extension is for.
 * YouTube in an ordinary tab should stay ordinary YouTube, so by default we go
 * dormant everywhere else.
 *
 * The authoritative answer comes from the service worker, which can see the
 * window type. That is a message round-trip, and the palette needs to be on
 * :root before the first paint, so guess synchronously from the height the
 * browser spends on its own UI and correct once the real answer lands. A
 * tabbed window spends ~80-120px on the tab strip and omnibox; an app window
 * spends none.
 */

const BROWSER_UI_HEIGHT = 50;

let isAppWindow = guessAppWindow();

function guessAppWindow() {
  const ui = window.outerHeight - window.innerHeight;
  return !(ui > BROWSER_UI_HEIGHT); // unmeasurable -> assume app window
}

function detectAppWindow() {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type: "omy-window-type" }, (res) => {
        if (chrome.runtime.lastError || !res || !res.windowType) {
          resolve(guessAppWindow());
          return;
        }
        // Anything that is not the tabbed browser -- "app", "popup", "panel"
        // -- is a chromeless window, and which of those a given Chromium
        // build reports for `--app=` has moved around between versions.
        resolve(res.windowType !== "normal");
      });
    } catch {
      resolve(guessAppWindow());
    }
  });
}

function active() {
  return isAppWindow || !settings.appOnly;
}

/* --- settings ------------------------------------------------------------ */

function load() {
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get("omy", (got) => {
        if (!chrome.runtime.lastError && got && got.omy) {
          settings = { ...DEFAULTS, ...got.omy };
        }
        resolve();
      });
    } catch {
      resolve();
    }
  });
}

function save() {
  try {
    chrome.storage.local.set({ omy: settings });
  } catch {
    /* storage unavailable: settings stay per-window */
  }
}

function set(key, value) {
  settings[key] = value;
  save();
  if (!active() && tiled) exitTile(true);
  applyClasses();
  // appOnly included: leaving a normal tab alone means dropping the palette too.
  if (key === "theme" || key === "themeName" || key === "appOnly") applyPalette();
}

/* --- class plumbing ------------------------------------------------------ */

function applyClasses() {
  const html = document.documentElement;
  const on = active();
  html.classList.toggle("omy-native", on && !!settings.nativeChrome);
  html.classList.toggle("omy-theme", on && !!settings.theme);
  html.classList.toggle("omy-tile", on && tiled);
  html.classList.toggle("omy-tile-fill", on && tiled && !!settings.fill);
}

/* The palette is applied at runtime rather than declared in the manifest so
 * that `omarchy-youtube-theme` can rewrite it and a new window picks it up
 * without reloading the extension.
 *
 * Two sources, in order:
 *   "auto"  -> src/theme.generated.css, written from the live Omarchy theme.
 *              Only exists in an unpacked install; a Web Store copy lives in a
 *              read-only directory that no script can write into.
 *   a name  -> src/themes.json, the palettes bundled at build time. This is
 *              what store installs use, picked from the settings overlay.
 */

let themesCache = null;

async function bundledThemes() {
  if (themesCache) return themesCache;
  try {
    const res = await fetch(chrome.runtime.getURL("src/themes.json"));
    themesCache = res.ok ? await res.json() : {};
  } catch {
    themesCache = {};
  }
  return themesCache;
}

function paletteToCss(palette) {
  const body = Object.entries(palette)
    .map(([k, v]) => `  --omy-${k.replace(/_/g, "-")}: ${v};`)
    .join("\n");
  return `:root {\n${body}\n}`;
}

function writePalette(css) {
  let style = document.getElementById("omy-theme-vars");
  if (!style) {
    style = document.createElement("style");
    style.id = "omy-theme-vars";
    (document.head || document.documentElement).appendChild(style);
  }
  style.textContent = css;
  // Every palette carries --omy-mode, so light themes can flip color-scheme
  // instead of being painted as light colours inside a dark shell.
  const mode = getComputedStyle(document.documentElement)
    .getPropertyValue("--omy-mode")
    .trim();
  document.documentElement.classList.toggle("omy-light", mode === "light");
}

async function applyPalette() {
  if (!active()) {
    const style = document.getElementById("omy-theme-vars");
    if (style) style.remove();
    document.documentElement.classList.remove("omy-light");
    return;
  }
  if (settings.themeName === "auto") {
    try {
      const url = chrome.runtime.getURL("src/theme.generated.css");
      const res = await fetch(`${url}?v=${performance.now()}`);
      if (res.ok) {
        const css = await res.text();
        if (css.includes("--omy-accent")) {
          writePalette(css);
          return;
        }
      }
    } catch {
      /* fall through to the bundled palettes */
    }
  }
  const themes = await bundledThemes();
  const palette = themes[settings.themeName] || themes[FALLBACK_THEME];
  if (palette) writePalette(paletteToCss(palette));
}

/* --- tile mode ----------------------------------------------------------- */

function player() {
  return document.querySelector("#movie_player");
}

/* Hide everything outside the player's own subtree.
 *
 * Walking up from the player and hiding each ancestor's siblings covers every
 * overlay -- masthead, live chat, the theater-mode metadata row, engagement
 * panels -- without naming any of them, so it does not rot when YouTube
 * renames a container or introduces a new layout. Trying to enumerate them in
 * CSS meant a new bug for every page variant. */

const HIDDEN_CLASS = "omy-hidden";
const OWN_IDS = new Set(["omy-toast", "omy-settings-host", "omy-theme-vars"]);
const NEVER_HIDE = new Set(["STYLE", "SCRIPT", "LINK", "HEAD", "META", "TITLE"]);

let isolationObserver = null;
let isolationTimer = null;

function isolatePlayer() {
  const start = player();
  if (!start) return;
  clearIsolation();
  let node = start;
  while (node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling === node) continue;
      if (OWN_IDS.has(sibling.id)) continue;
      if (NEVER_HIDE.has(sibling.tagName)) continue;
      sibling.classList.add(HIDDEN_CLASS);
    }
    node = node.parentElement;
  }
}

function clearIsolation() {
  // Snapshot first: getElementsByClassName is live, so removing the class
  // while iterating it skips every other element.
  for (const el of Array.from(document.getElementsByClassName(HIDDEN_CLASS))) {
    el.classList.remove(HIDDEN_CLASS);
  }
}

/* Live chat, engagement panels and endscreens are injected after the page
 * settles, so re-isolate as the DOM changes -- debounced, because YouTube
 * mutates constantly. */
function watchIsolation() {
  if (isolationObserver) return;
  isolationObserver = new MutationObserver(() => {
    clearTimeout(isolationTimer);
    isolationTimer = setTimeout(() => tiled && isolatePlayer(), 250);
  });
  isolationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function unwatchIsolation() {
  if (!isolationObserver) return;
  isolationObserver.disconnect();
  isolationObserver = null;
  clearTimeout(isolationTimer);
}

function isWatch() {
  return location.pathname === "/watch";
}

function enterTile() {
  if (tiled || !player()) return;
  // Real fullscreen and tile mode are mutually exclusive: one owns the
  // monitor, the other owns the tile.
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  tiled = true;
  applyClasses();
  isolatePlayer();
  watchIsolation();
  relayout();
  toast(settings.fill ? "Tile · fill" : "Tile");
}

function exitTile(quiet) {
  if (!tiled) return;
  tiled = false;
  unwatchIsolation();
  clearIsolation();
  applyClasses();
  relayout();
  if (!quiet) toast("Tile off");
}

function toggleTile() {
  tiled ? exitTile() : enterTile();
}

function toggleFill() {
  if (!tiled) return;
  set("fill", !settings.fill);
  relayout();
  toast(settings.fill ? "Tile · fill" : "Tile · fit");
}

/* The player computes scrubber and chrome geometry on resize. The window size
 * never changes when we toggle tile mode, so tell it to re-measure. */
function relayout() {
  const fire = () => window.dispatchEvent(new Event("resize"));
  fire();
  setTimeout(fire, 60);
  setTimeout(fire, 300);
}

/* --- toast --------------------------------------------------------------- */

function toast(text) {
  const host = document.body || document.documentElement;
  if (!host) return;
  let el = document.getElementById("omy-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "omy-toast";
    host.appendChild(el);
  }
  el.textContent = text;
  el.dataset.show = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.dataset.show = "0";
  }, 900);
}

/* --- keyboard ------------------------------------------------------------ */

function isTyping(target) {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function onKeyDown(e) {
  if (e.ctrlKey || e.metaKey) return;
  if (isTyping(e.composedPath ? e.composedPath()[0] : e.target)) return;
  if (isTyping(e.target)) return;

  const key = e.key;

  // Alt+S: settings overlay (the only UI reachable in an --app window, which
  // has no toolbar and therefore no extension popup).
  if (e.altKey && (key === "s" || key === "S")) {
    e.preventDefault();
    e.stopImmediatePropagation();
    toggleSettings();
    return;
  }
  if (e.altKey) return;

  // Alt+S above is deliberately outside this gate: with appOnly on, a normal
  // tab is dormant, and the settings overlay is the only way to turn it off.
  if (!active()) return;

  if ((key === "f" || key === "F") && settings.remapF) {
    // Shift+F is left alone so YouTube still gives you real monitor
    // fullscreen when you actually want it.
    if (e.shiftKey) return;
    if (!player()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    toggleTile();
    return;
  }

  if ((key === "z" || key === "Z") && !e.shiftKey && tiled) {
    e.preventDefault();
    e.stopImmediatePropagation();
    toggleFill();
    return;
  }

  if (key === "Escape") {
    if (settingsOpen()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSettings();
      return;
    }
    if (tiled) {
      e.preventDefault();
      e.stopImmediatePropagation();
      exitTile();
    }
  }
}

function onDblClick(e) {
  if (!active() || !settings.remapF) return;
  const path = e.composedPath ? e.composedPath() : [e.target];
  const onPlayer = path.some(
    (n) => n && n.id === "movie_player",
  );
  if (!onPlayer) return;
  // YouTube's double-click means real fullscreen; make it mean tile.
  e.preventDefault();
  e.stopImmediatePropagation();
  toggleTile();
}

/* --- navigation ---------------------------------------------------------- */

function waitForPlayer(timeout = 8000) {
  return new Promise((resolve) => {
    if (player()) return resolve(player());
    const started = performance.now();
    const obs = new MutationObserver(() => {
      const p = player();
      if (p) {
        obs.disconnect();
        resolve(p);
      } else if (performance.now() - started > timeout) {
        obs.disconnect();
        resolve(null);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => {
      obs.disconnect();
      resolve(player());
    }, timeout);
  });
}

async function onNavigate() {
  if (!active() || !isWatch()) {
    exitTile(true);
    return;
  }
  if (!settings.autoTile || tiled) return;
  const p = await waitForPlayer();
  if (p && isWatch() && settings.autoTile) enterTile();
}

/* --- settings overlay ---------------------------------------------------- */

const ROWS = [
  ["autoTile", "Open videos in tile mode", "Fill the tile as soon as a video opens"],
  ["fill", "Zoom to fill", "Crop to the tile instead of letterboxing (z)"],
  ["remapF", "f = tile, Shift+F = fullscreen", "Keep f inside the tiling layout"],
  ["nativeChrome", "Native chrome", "Omarchy scrollbars, full-width grid"],
  ["theme", "Omarchy theme", "Repaint YouTube with the current palette"],
  ["appOnly", "Only in the web app window", "Leave YouTube alone in a normal browser tab"],
];

let panel = null;

function settingsOpen() {
  return !!panel;
}

function toggleSettings() {
  settingsOpen() ? closeSettings() : openSettings();
}

function closeSettings() {
  if (panel) panel.remove();
  panel = null;
}

function openSettings() {
  const host = document.createElement("div");
  host.id = "omy-settings-host";
  host.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;";
  const root = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .backdrop { position:absolute; inset:0; background:rgba(0,0,0,.55); }
    .panel {
      position:relative; min-width:360px; max-width:88vw; padding:18px 20px;
      background: var(--bg, #16161e); color: var(--fg, #c0caf5);
      border:1px solid var(--accent, #7aa2f7); border-radius:8px;
      font:14px/1.45 "CaskaydiaMono Nerd Font", ui-monospace, monospace;
      box-shadow:0 10px 40px rgba(0,0,0,.6);
    }
    h1 { margin:0 0 14px; font-size:13px; letter-spacing:.12em;
         text-transform:uppercase; color: var(--accent, #7aa2f7); font-weight:600; }
    label { display:flex; gap:12px; align-items:flex-start; padding:7px 0; cursor:pointer; }
    input { margin:3px 0 0; accent-color: var(--accent, #7aa2f7); width:15px; height:15px; }
    .t { display:block; }
    .d { display:block; font-size:12px; opacity:.6; }
    .picker { display:flex; align-items:center; gap:12px; padding:9px 0 3px; }
    .picker span { flex:1; }
    select {
      font:inherit; font-size:13px; padding:4px 6px; border-radius:4px;
      background: var(--bg, #16161e); color: var(--fg, #c0caf5);
      border:1px solid var(--muted, #414868); max-width:190px;
    }
    footer { margin-top:14px; padding-top:12px; border-top:1px solid var(--muted, #414868);
             font-size:12px; opacity:.65; display:grid; grid-template-columns:auto 1fr; gap:2px 12px; }
    kbd { font-family:inherit; color: var(--accent, #7aa2f7); }
  `;

  const panelEl = document.createElement("div");
  panelEl.className = "panel";
  panelEl.innerHTML = "<h1>Omarchy Tile Mode</h1>";

  for (const [key, title, desc] of ROWS) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!settings[key];
    box.addEventListener("change", () => {
      set(key, box.checked);
      if (key === "fill") relayout();
    });
    const text = document.createElement("span");
    text.innerHTML = `<span class="t"></span><span class="d"></span>`;
    text.querySelector(".t").textContent = title;
    text.querySelector(".d").textContent = desc;
    label.append(box, text);
    panelEl.appendChild(label);
  }

  const picker = document.createElement("div");
  picker.className = "picker";
  const pickerLabel = document.createElement("span");
  pickerLabel.textContent = "Palette";
  const select = document.createElement("select");
  picker.append(pickerLabel, select);
  panelEl.appendChild(picker);

  bundledThemes().then((themes) => {
    const names = Object.keys(themes).sort();
    // "auto" only means anything where a generated palette can exist, i.e. an
    // unpacked install. Offer it regardless; it degrades to the fallback.
    for (const [value, text] of [["auto", "Follow Omarchy theme"]].concat(
      names.map((n) => [n, n]),
    )) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = text;
      opt.selected = settings.themeName === value;
      select.appendChild(opt);
    }
  });

  select.addEventListener("change", () => set("themeName", select.value));

  const footer = document.createElement("footer");
  for (const [k, v] of [
    ["f", "toggle tile mode"],
    ["Shift+F", "real fullscreen"],
    ["z", "zoom to fill"],
    ["Esc", "leave tile mode"],
    ["Alt+S", "these settings"],
  ]) {
    const kb = document.createElement("kbd");
    kb.textContent = k;
    const d = document.createElement("span");
    d.textContent = v;
    footer.append(kb, d);
  }
  panelEl.appendChild(footer);

  const backdrop = document.createElement("div");
  backdrop.className = "backdrop";
  backdrop.addEventListener("click", closeSettings);

  // Inherit the generated palette from the page's :root.
  const cs = getComputedStyle(document.documentElement);
  for (const [from, to, fallback] of [
    ["--omy-bg-dark", "--bg", "#16161e"],
    ["--omy-fg", "--fg", "#c0caf5"],
    ["--omy-accent", "--accent", "#7aa2f7"],
    ["--omy-muted", "--muted", "#414868"],
  ]) {
    panelEl.style.setProperty(to, cs.getPropertyValue(from).trim() || fallback);
  }

  root.append(style, backdrop, panelEl);
  (document.body || document.documentElement).appendChild(host);
  panel = host;
}

/* --- boot ---------------------------------------------------------------- */

(async function init() {
  applyClasses(); // defaults first, so there is no unstyled flash
  await load();
  applyClasses();
  applyPalette();

  // Then confirm the guessed window type and undo the guess if it was wrong.
  const guessed = active();
  isAppWindow = await detectAppWindow();
  if (active() !== guessed) {
    applyClasses();
    applyPalette();
  }

  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("dblclick", onDblClick, true);

  // Real fullscreen wins if the user explicitly asks for it.
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement && tiled) exitTile(true);
    else relayout();
  });

  window.addEventListener("yt-navigate-finish", onNavigate);
  window.addEventListener("popstate", onNavigate);

  // Fallback for SPA transitions that do not emit yt-navigate-finish.
  let lastHref = location.href;
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      onNavigate();
    }
  }, 500);

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.omy) return;
      settings = { ...DEFAULTS, ...changes.omy.newValue };
      if (!active() && tiled) exitTile(true);
      applyClasses();
      applyPalette();
    });
  } catch {
    /* ignore */
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onNavigate, { once: true });
  } else {
    onNavigate();
  }
})();
