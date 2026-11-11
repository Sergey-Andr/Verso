#!/bin/bash
run="$1"; shift
here="$(cd "$(dirname "$0")" && pwd)"
season=winter
case "$(basename "$run")" in spring-*) season=spring ;; esac
answers() {
  for v in plain worse better; do
    echo "### $v"
    for s in 1 2 3; do
      f="$1/$v-s$s.md"
      if ! grep -q '^[0-9]*\. ' "$f" 2>/dev/null; then echo "!! нет ответа: $f" >&2; status=1; continue; fi
      sed -n 's/^[0-9]*\. //p' "$f"
    done
  done
}
status=0
for c in "$@"; do
  echo "======== $c"
  if [ -d "$here/forecasts/$season/$c" ]; then
    for fc in $(ls "$here/forecasts/$season/$c"/d*.txt | sort -V); do
      d="$(basename "$fc" .txt)"
      echo "---- $d: $(cat "$fc")"
      answers "$run/$c/$d"
    done
  else
    cat "$here/forecasts/$season/$c.txt"; echo
    answers "$run/$c"
  fi
done
exit $status
