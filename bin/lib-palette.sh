# Shared palette extraction for the Omarchy theme scripts.
# Maps the keys of an Omarchy colors.toml onto the --omy-* variable set that
# src/native.css and src/tile.css consume. Sourced, not executed.

# Read one string key out of the flat top-level table.
_palette_val() {
  sed -n "s/^[[:space:]]*$2[[:space:]]*=[[:space:]]*\"\([^\"]*\)\".*/\1/p" "$1" | head -1
}

# First non-empty key wins, so a partial palette still yields a complete set.
_palette_pick() {
  local file="$1" key v
  shift
  for key in "$@"; do
    v="$(_palette_val "$file" "$key")"
    [[ -n $v ]] && {
      printf '%s' "$v"
      return
    }
  done
}

# palette_vars <colors.toml> -> "name<TAB>value" lines
palette_vars() {
  local f="$1"
  printf 'mode\t%s\n' "$(_palette_pick "$f" mode || echo dark)"
  printf 'accent\t%s\n' "$(_palette_pick "$f" accent blue bright_blue)"
  printf 'bg\t%s\n' "$(_palette_pick "$f" background dark_background)"
  printf 'bg_dark\t%s\n' "$(_palette_pick "$f" dark_background background)"
  printf 'bg_darker\t%s\n' "$(_palette_pick "$f" darker_background dark_background background)"
  printf 'bg_light\t%s\n' "$(_palette_pick "$f" lighter_background selection background)"
  printf 'fg\t%s\n' "$(_palette_pick "$f" foreground bright_foreground)"
  printf 'fg_dark\t%s\n' "$(_palette_pick "$f" dark_foreground muted foreground)"
  printf 'fg_light\t%s\n' "$(_palette_pick "$f" light_foreground foreground)"
  printf 'muted\t%s\n' "$(_palette_pick "$f" muted selection dark_foreground)"
  printf 'selection\t%s\n' "$(_palette_pick "$f" selection lighter_background muted)"
  printf 'red\t%s\n' "$(_palette_pick "$f" red bright_red)"
}
