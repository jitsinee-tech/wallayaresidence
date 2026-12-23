#!/bin/bash
# Makes the small AVIF copies the site serves: NAME-800.avif and NAME-1600.avif,
# plus NAME-2400.avif for the hero render and the masterplans.
# The JPG originals stay as the fallback. Run after adding or replacing photos (macOS only, uses sips).
# Only new or changed photos are converted, four at a time:
#   tools/make-avif.sh            (FORCE=1 tools/make-avif.sh converts everything again)
# Width and height are kept even: browsers cannot open large AVIF files with an odd size.
cd "$(dirname "$0")/.." || exit 1
make_one() { # file width quality
  local out="${1%.jpg}-$2.avif" w=$2 h nw nh
  [ -z "$FORCE" ] && [ "$out" -nt "$1" ] && return
  read -r nw nh < <(sips -g pixelWidth -g pixelHeight "$1" | awk '/pixel/ {printf "%s ", $2} END {print ""}')
  [ "$nw" -lt "$w" ] && w=$nw
  w=$((w / 2 * 2)); h=$(((w * nh / nw + 1) / 2 * 2))
  sips -s format avif -s formatOptions "$3" --resampleHeightWidth "$h" "$w" "$1" --out "$out" >/dev/null || echo "FAILED $out"
}
export -f make_one
# Photos used on the pages, plus the three construction months shown
{
  grep -ohE 'assets/(img|plans|masterplan)/[A-Za-z0-9_./-]+\.jpg' index.html ru.html | grep -vE '/team/|og-image'
  ls assets/img/construction/*.jpg | sed -E 's/(20[0-9]{2}-[0-9]{2}).*/\1/' | sort -u | tail -3 | while read -r m; do ls "$m"*.jpg; done
  ls assets/masterplan/floor-*.jpg
} | sort -u | while read -r f; do
  q=60; case $f in assets/masterplan/*|assets/plans/*) q=70;; esac
  echo "$f 800 $q"; echo "$f 1600 $q"
  case $f in assets/masterplan/*|assets/img/exterior-2.jpg) echo "$f 2400 $q";; esac
done | xargs -P 4 -L 1 bash -c 'make_one "$@"' _
