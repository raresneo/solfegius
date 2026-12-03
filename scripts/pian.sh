#!/usr/bin/env bash
# Pianul aplicației: 19 note reale, o notă la terță mică, din Salamander Grand Piano V3
# (Yamaha C5, autor Alexander Holm, licență CC BY 3.0). Vezi docs/LICENTE.md.
# Ia înregistrările originale (FLAC 48 kHz), taie liniștea de la început, păstrează primele secunde,
# aplică ACELAȘI câștig tuturor (echilibrul natural dintre registre rămâne) și scrie MP3 în public/pian/.
# Rulare: bash scripts/pian.sh   (are nevoie de curl și ffmpeg)
set -euo pipefail
SRC="${PIAN_SRC:-https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/Samples}"
OUT="public/pian"
TMP="${PIAN_TMP:-/tmp/pian-src}"
VEL="${PIAN_VEL:-10}"
# nume:midi:secunde păstrate
NOTES="A1:33:4 C2:36:4 D#2:39:4 F#2:42:4 A2:45:4 C3:48:4 D#3:51:3.5 F#3:54:3.5 A3:57:3.5 C4:60:3.5 D#4:63:3.5 F#4:66:3.5 A4:69:3 C5:72:3 D#5:75:3 F#5:78:2.5 A5:81:2.5 C6:84:2.5 D#6:87:2.5"
mkdir -p "$OUT" "$TMP"
chain() { echo "silenceremove=start_periods=1:start_duration=0:start_threshold=-55dB,atrim=0:$1,afade=t=out:st=$(awk "BEGIN{print $1-0.6}"):d=0.6"; }

top=-99
for item in $NOTES; do
  IFS=: read -r name midi secs <<<"$item"
  f="$TMP/$midi.flac"
  if [ ! -s "$f" ]; then curl -fsSL --retry 3 -o "$f" "$SRC/${name/\#/%23}v$VEL.flac"; fi
  log=$(ffmpeg -hide_banner -nostdin -i "$f" -af "$(chain "$secs"),volumedetect" -f null - 2>&1) || { echo "$log" | tail -5 >&2; exit 1; }
  m=$(awk '/max_volume/ {print $(NF-1)}' <<<"$log")
  [ -n "$m" ] || { echo "nu pot măsura $name" >&2; echo "$log" | tail -5 >&2; exit 1; }
  top=$(awk "BEGIN{print ($m>$top)?$m:$top}")
done
gain=$(awk "BEGIN{print -1.5-($top)}")
echo "vârf comun $top dB, câștig $gain dB"

list=""
for item in $NOTES; do
  IFS=: read -r name midi secs <<<"$item"
  ffmpeg -hide_banner -nostdin -loglevel error -y -i "$TMP/$midi.flac" -af "$(chain "$secs"),volume=${gain}dB" \
    -ar 44100 -ac 2 -map_metadata -1 -fflags +bitexact -flags:a +bitexact -c:a libmp3lame -q:a 4 "$OUT/$midi.mp3"
  list="$list${list:+, }$midi"
done
printf '{\n "source": "Salamander Grand Piano V3, Alexander Holm, CC BY 3.0",\n "layer": %s,\n "gainDb": %s,\n "notes": [%s]\n}\n' "$VEL" "$gain" "$list" > "$OUT/index.json"
du -sh "$OUT"
