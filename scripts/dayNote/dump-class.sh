#!/bin/bash
if [ $# -lt 3 ]; then
  echo "usage: scripts/dayNote/dump-class.sh <run dir> <lang> <kNN-cM> [kNN-cM ...]" >&2
  exit 2
fi
run="$1"; lang="$2"; shift 2
here="$(cd "$(dirname "$0")" && pwd)"
season="$(basename "$run")"; season="${season%%-*}"
status=0
for c in "$@"; do
  ex="$here/examples/$lang/$season/$c"
  if [ ! -d "$ex" ]; then echo "!! нет примеров: $ex" >&2; status=1; continue; fi
  echo "======== $lang $c"
  mapfile -t qs < <(grep -v '^[[:space:]]*$' "$ex/questions.txt")
  for fc in $(ls "$ex"/d*.txt | sort -V); do
    d="$(basename "$fc" .txt)"
    echo "---- $d: $(cat "$fc")"
    for i in "${!qs[@]}"; do
      q=$((i + 1))
      echo "  q$q «${qs[$i]}»"
      for f in $(ls "$run/$lang/$c/$d/q$q"-s*.md 2>/dev/null | sort -V); do
        s="$(basename "$f" .md)"; s="${s#*-}"
        if [ ! -s "$f" ]; then echo "!! пустой ответ: $f" >&2; status=1; continue; fi
        echo "    $d/q$q-$s: $(tr '\n' ' ' < "$f" | sed 's/  */ /g; s/ $//')"
      done
    done
  done
done
exit $status
