#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
output="$script_dir/legion-kb-rgb.zip"

rm -f "$output"
(
    cd "$script_dir"
    zip -q "$output" \
        metadata.json \
        extension.js \
        prefs.js \
        schemas/org.gnome.shell.extensions.legion-kb-rgb.gschema.xml
)

echo "Created $output"
