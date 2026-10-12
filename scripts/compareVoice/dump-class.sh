#!/bin/bash
run="$1"; shift
here="$(cd "$(dirname "$0")" && pwd)"
for c in "$@"; do
  echo "======== $c"
  cat "$here/forecasts/winter/$c.txt"; echo
  for v in plain worse better; do
    echo "### $v"
    for s in 1 2 3; do sed -n 's/^[0-9]*\. //p' "$run/$c/$v-s$s.md"; done
  done
done
