/* ---------------------------------------------------------------------------
 * Service worker — window classification
 *
 * This extension is built for the chromeless window Omarchy launches with
 * `chromium --app=https://youtube.com/`, not for YouTube in an ordinary tab.
 * A content script cannot see what kind of window it is running in, so it asks
 * here: chrome.windows reports "normal" for the tabbed browser and "app" (or
 * "popup") for a window with no tab strip and no omnibox.
 *
 * Reading `type` needs no permission. The `tabs` permission gates a window's
 * URLs and titles, which this never looks at.
 * ------------------------------------------------------------------------- */

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (!msg || msg.type !== "omy-window-type") return;

  const windowId = sender.tab && sender.tab.windowId;
  if (typeof windowId !== "number" || windowId < 0) {
    respond({ windowType: null });
    return;
  }

  chrome.windows.get(windowId, (win) => {
    respond({ windowType: chrome.runtime.lastError ? null : win.type });
  });
  return true; // respond asynchronously
});
