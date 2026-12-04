#!/usr/bin/env bash
# Pianul aplicației: 19 note reale, o notă la terță mică, din Salamander Grand Piano V3
# (Yamaha C5, autor Alexander Holm, licență CC BY 3.0). Vezi docs/LICENTE.md.
# Ia înregistrările originale (FLAC 48 kHz, două microfoane deasupra corzilor), păstrează pentru fiecare notă
# microfonul la care se aude mai tare (cele două sunt defazate: adunate se anulează, iar în căști nota ar sări
# dintr-o parte în alta), taie liniștea de la început, păstrează primele secunde, aplică ACELAȘI câștig tuturor
# și scrie MP3 mono în public/pian/. După regenerare se remăsoară cu: node tests/diag/pian.ts
# Rulare: bash scripts/pian.sh   (are nevoie de curl și ffmpeg)
set -euo pipefail
SRC="${PIAN_SRC:-https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/Samples}"
OUT="public/pian"
TMP="${PIAN_TMP:-/tmp/pian-src}"
VEL="${PIAN_VEL:-10}"
# nume:midi:secunde păstrate
NOTES="A1:33:4 C2:36:4 D#2:39:4 F#2:42:4 A2:45:4 C3:48:4 D#3:51:3.5 F#3:54:3.5 A3:57:3.5 C4:60:3.5 D#4:63:3.5 F#4:66:3.5 A4:69:3 C5:72:3 D#5:75:3 F#5:78:2.5 A5:81:2.5 C6:84:2.5 D#6:87:2.5"
mkdir -p "$OUT" "$TMP"
# $1 = canal (0 stânga, 1 dreapta), $2 = secunde
chain() { echo "pan=mono|c0=c$1,silenceremove=start_periods=1:start_duration=0:start_threshold=-55dB,atrim=0:$2,afade=t=out:st=$(awk "BEGIN{print $2-0.6}"):d=0.6"; }
# $1 = fișier, $2 = canal, $3 = secunde → „medie vârf” în dB
levels() {
  local log
  log=$(ffmpeg -hide_banner -nostdin -i "$1" -af "$(chain "$2" "$3"),volumedetect" -f null - 2>&1) || { echo "$log" | tail -5 >&2; return 1; }
  awk '/mean_volume/ {m=$(NF-1)} /max_volume/ {x=$(NF-1)} END {if (m == "" || x == "") exit 1; print m, x}' <<<"$log"
}

top=-99
picks=""
for item in $NOTES; do
  IFS=: read -r name midi secs <<<"$item"
  f="$TMP/$midi.flac"
  if [ ! -s "$f" ]; then curl -fsSL --retry 3 -o "$f" "$SRC/${name/\#/%23}v$VEL.flac"; fi
  read -r meanL maxL < <(levels "$f" 0 "$secs") || { echo "nu pot măsura $name (stânga)" >&2; exit 1; }
  read -r meanR maxR < <(levels "$f" 1 "$secs") || { echo "nu pot măsura $name (dreapta)" >&2; exit 1; }
  if awk "BEGIN{exit !($meanR > $meanL)}"; then ch=1; m=$maxR; else ch=0; m=$maxL; fi
  picks="$picks $midi:$ch"
  top=$(awk "BEGIN{print ($m>$top)?$m:$top}")
done
gain=$(awk "BEGIN{print -1.5-($top)}")
echo "vârf comun $top dB, câștig $gain dB, microfoane:$picks"

list=""
mics=""
for item in $NOTES; do
  IFS=: read -r name midi secs <<<"$item"
  ch=$(tr ' ' '\n' <<<"$picks" | awk -F: -v m="$midi" '$1 == m {print $2}')
  ffmpeg -hide_banner -nostdin -loglevel error -y -i "$TMP/$midi.flac" -af "$(chain "$ch" "$secs"),volume=${gain}dB" \
    -ar 44100 -ac 1 -map_metadata -1 -fflags +bitexact -flags:a +bitexact -c:a libmp3lame -q:a 2 "$OUT/$midi.mp3"
  list="$list${list:+, }$midi"
  mics="$mics${mics:+, }$ch"
done
printf '{\n "source": "Salamander Grand Piano V3, Alexander Holm, CC BY 3.0",\n "layer": %s,\n "gainDb": %s,\n "notes": [%s],\n "mics": [%s]\n}\n' "$VEL" "$gain" "$list" "$mics" > "$OUT/index.json"
du -sh "$OUT"
