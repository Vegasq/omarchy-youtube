#!/bin/bash
# Set up YouTube for Omarchy:
#   1. generate the theme CSS from the current Omarchy palette
#   2. install a theme-set hook so it regenerates when you switch themes
#
# Loading the extension itself is a one-time manual step in Chromium — see the
# instructions printed at the end.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOOK_DIR="$HOME/.config/omarchy/hooks/theme-set.d"
HOOK="$HOOK_DIR/youtube-omarchy-theme"

"$ROOT/bin/omarchy-youtube-theme"

mkdir -p "$HOOK_DIR"
cat > "$HOOK" <<HOOKEOF
#!/bin/bash
# Regenerate the YouTube for Omarchy palette whenever the theme changes.
exec "$ROOT/bin/omarchy-youtube-theme"
HOOKEOF
chmod +x "$HOOK"
echo "installed theme hook: $HOOK"

cat <<MSG

Load the extension (once):

  1. chromium --new-window chrome://extensions
  2. enable "Developer mode" (top right)
  3. "Load unpacked" -> $ROOT

It then applies to every Chromium window on this profile, including the
SUPER+SHIFT+Y web app.

Keys inside the YouTube window:

  f          toggle tile mode (video fills the tile, window stays tiled)
  Shift+F    real fullscreen (takes over the monitor, as before)
  z          zoom to fill — crop the video to the tile, no letterboxing
  Esc        leave tile mode
  Alt+S      settings

MSG
