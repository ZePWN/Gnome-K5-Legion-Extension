#!/usr/bin/env bash
set -euo pipefail

uuid='legion-kb-rgb@4jx.github.io'
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# GNOME Shell scans ~/.local/share regardless of XDG_DATA_HOME. This is
# especially important in VS Code terminals, where XDG_DATA_HOME may point
# at application-specific data.
target="$HOME/.local/share/gnome-shell/extensions/$uuid"

mkdir -p "$target/schemas"
cp "$script_dir/metadata.json" "$script_dir/extension.js" "$script_dir/prefs.js" "$script_dir/stylesheet.css" "$target/"
cp "$script_dir/schemas/"*.xml "$target/schemas/"
glib-compile-schemas "$target/schemas"

echo "Installed $uuid to $target"
echo "Restart GNOME Shell (Alt+F2, type r, Enter on X11), then enable it with:"
echo "  gnome-extensions enable $uuid"
