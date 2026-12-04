#!/usr/bin/env python3
"""Instrumentele orchestrei: fotografii reale și sunete reale, din surse libere.

Fotografii: Wikimedia Commons. Pentru fiecare se citesc licența și autorul din API-ul Commons; dacă licența nu e
una liberă (CC0, domeniu public, CC BY, CC BY-SA), fotografia e respinsă. Se scriu pătrate WebP de 480 px.
Sunete: VSCO 2 Community Edition (Versilian Studios, CC0), trei note pe instrument (grav, mediu, acut).
Tot ce s-a luat, cu autor, licență și legătură, ajunge în public/instrumente/index.json. Vezi docs/LICENTE.md.

Rulare: python3 scripts/instrumente.py   (are nevoie de ffmpeg și ImageMagick; GITHUB_TOKEN e opțional)
"""
import html, json, os, re, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request

OUT = "public/instrumente"
UA = "LiricoBot/0.1 (https://github.com/raresneo/solfegius; aplicatie educationala)"
VSCO = "sgossner/VSCO-2-CE"
FREE = re.compile(r"^(CC0|Public domain|CC BY(-SA)? \d\.\d( [a-z]{2})?)$")

# id, fotografia de pe Commons, felul ei („produs” = instrument decupat pe alb; „foto” = fotografie cu fundal), dosarul de sunete
INSTRUMENTS = [
    ("vioara", "File:Violin VL100.png", "produs", "Strings/Solo Violin/Arco Vib"),
    ("violoncel", "File:Cello front side.png", "produs", "Strings/Cello Section/susvib"),
    ("contrabas", "File:AGK bass1 full.jpg", "produs", "Strings/Solo Contrabass/SusVib"),
    ("harpa", "File:Harp MET 1971.152.2.jpeg", "foto", "Strings/Harp"),
    ("flaut", "File:Yamaha Flute YFL-482H.tif", "produs", "Woodwinds/Flute/susvib"),
    ("oboi", "File:Yamaha Oboe YOB-831.tif", "produs", "Woodwinds/Oboe/Vib"),
    ("clarinet", "File:Yamaha Clarinet YCL-457II-22.png", "produs", "Woodwinds/Clarinet/susLong"),
    ("fagot", "File:Yamaha Bassoon YFG-812 II.tif", "produs", "Woodwinds/Bassoon/vib"),
    ("corn", "File:Yamaha Horn YHR-667V.png", "produs", "Brass/F Horn/sus"),
    ("trompeta", "File:Yamaha Trumpet YTR-8335LA.tif", "produs", "Brass/Trumpet/susvib"),
    ("trombon", "File:Yamaha Tenor trombone YSL-882OR.tif", "produs", "Brass/Tenor Trombone/vib"),
    ("tuba", "File:Yamaha Contrabass tuba YBB-641.tif", "produs", "Brass/Tuba/sus"),
    ("timpani", "File:Dresden - Timpani kettle drums in the Semper Opera House - 2517.jpg", "foto", "Percussion/Timpani"),
]

SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
NOTE = re.compile(r"(?:^|_)([A-G])(#?)(-?\d)(?=_|\.)")


def get(url, token=None):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **({"Authorization": f"Bearer {token}"} if token else {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def run(*cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(f"{cmd[0]}: {p.stderr.strip()[-400:]}")
    return p.stderr + p.stdout


def strip_tags(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


# ───────── fotografii ─────────

def commons_info(title):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": title, "prop": "imageinfo",
        "iiprop": "url|size|extmetadata", "iiurlwidth": 1400, "iiurlheight": 1400,
        "iiextmetadatafilter": "LicenseShortName|LicenseUrl|Artist|Credit",
    })
    pages = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"]
    page = next(iter(pages.values()))
    if "imageinfo" not in page:
        raise RuntimeError(f"nu există pe Commons: {title}")
    ii = page["imageinfo"][0]
    meta = {k: v.get("value", "") for k, v in ii.get("extmetadata", {}).items()}
    licence = meta.get("LicenseShortName", "").strip()
    if not FREE.match(licence):
        raise RuntimeError(f"licență neacceptată pentru {title}: „{licence}”")
    author = strip_tags(meta.get("Artist", "")) or strip_tags(meta.get("Credit", ""))
    if not author and licence not in ("CC0", "Public domain"):
        raise RuntimeError(f"fără autor pentru {title}, iar licența {licence} cere atribuire")
    return {
        "title": title, "page": ii["descriptionurl"], "thumb": ii.get("thumburl") or ii["url"],
        "licence": licence, "licenceUrl": meta.get("LicenseUrl", ""), "author": author[:160] or "autor nespecificat",
    }


def size_of(path):
    w, h = run("identify", "-format", "%w %h", path + "[0]").split()[:2]
    return int(w), int(h)


def make_photo(src, dst, kind):
    """Pătrat de 480 px. „produs”: fundal alb, tăiat pe contur; instrumentele lungi și subțiri se așază pe diagonală."""
    tmp = dst + ".png"
    if kind == "foto":
        run("convert", src + "[0]", "-auto-orient", "-resize", "480x480^", "-gravity", "center", "-extent", "480x480", tmp)
    else:
        run("convert", src + "[0]", "-auto-orient", "-background", "white", "-alpha", "remove", "-alpha", "off",
            "-bordercolor", "white", "-border", "2", "-fuzz", "6%", "-trim", "+repage", tmp)
        w, h = size_of(tmp)
        args = []
        if max(w, h) / max(1, min(w, h)) >= 2.4:
            # vertical: capătul de sus merge spre dreapta-sus; orizontal: capătul din dreapta urcă
            args = ["-background", "white", "-rotate", "42" if h > w else "-42", "-fuzz", "6%", "-trim", "+repage"]
        run("convert", tmp, *args, "-resize", "432x432", "-background", "white", "-gravity", "center", "-extent", "480x480", tmp)
    run("convert", tmp, "-quality", "82", dst)
    os.remove(tmp)
    if size_of(dst) != (480, 480):
        raise RuntimeError(f"{dst} nu e 480 × 480")


# ───────── sunete ─────────

def midi_of(name):
    m = NOTE.search(name)
    return None if not m else 12 * (int(m.group(3)) + 1) + SEMI[m.group(1)] + (1 if m.group(2) else 0)


def pick_notes(names):
    """Trei note (grav, mediu, acut) dintre fișierele unui dosar: câte una pe înălțime, cântată tare sau mediu."""
    by_pitch = {}
    for n in sorted(names):
        m = midi_of(n)
        if m is None or not n.lower().endswith(".wav") or re.search(r"_(p|pp|ppp)[_.]", n):
            continue
        best = by_pitch.get(m)
        loud = bool(re.search(r"_(mf|f)[_.]", n))
        if best is None or (loud and not re.search(r"_(mf|f)[_.]", best)):
            by_pitch[m] = n
    pitches = sorted(by_pitch)
    if len(pitches) < 3:
        raise RuntimeError(f"doar {len(pitches)} înălțimi găsite")
    last = len(pitches) - 1
    idx = sorted({round(last * 0.2), round(last * 0.5), round(last * 0.8)})
    if len(idx) < 3:
        idx = [0, last // 2, last]
    return [by_pitch[pitches[i]] for i in idx]


def levels(path, chain):
    log = run("ffmpeg", "-hide_banner", "-nostdin", "-i", path, "-af", chain + ",volumedetect", "-f", "null", "-")
    mean = re.search(r"mean_volume: (-?[\d.]+) dB", log)
    peak = re.search(r"max_volume: (-?[\d.]+) dB", log)
    if not mean or not peak:
        raise RuntimeError(f"nu pot măsura {path}")
    return float(mean.group(1)), float(peak.group(1))


def make_sound(src, dst, seconds=1.8):
    chain = (f"silenceremove=start_periods=1:start_duration=0:start_threshold=-48dB,atrim=0:{seconds},"
             f"afade=t=in:st=0:d=0.008,afade=t=out:st={seconds - 0.35}:d=0.35")
    mean, peak = levels(src, chain)
    # aceeași tărie medie pentru toate, fără să treacă vârful de −1,5 dB
    gain = min(-21 - mean, -1.5 - peak)
    run("ffmpeg", "-hide_banner", "-nostdin", "-loglevel", "error", "-y", "-i", src, "-af", f"{chain},volume={gain:.1f}dB",
        "-ar", "44100", "-ac", "2", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact",
        "-c:a", "libmp3lame", "-q:a", "5", dst)
    dur = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dst).strip())
    if dur < 0.5:
        raise RuntimeError(f"{dst} are doar {dur:.2f} s")
    return round(dur, 2)


def vsco_list(path, token):
    url = f"https://api.github.com/repos/{VSCO}/contents/{urllib.parse.quote(path)}"
    return [e["name"] for e in json.loads(get(url, token)) if e["type"] == "file"]


def main():
    os.makedirs(OUT, exist_ok=True)
    token = os.environ.get("GITHUB_TOKEN")
    tmp = tempfile.mkdtemp()
    items, problems = [], []
    for iid, title, kind, folder in INSTRUMENTS:
        entry = {"id": iid}
        try:
            info = commons_info(title)
            raw = os.path.join(tmp, iid + "-foto")
            open(raw, "wb").write(get(info["thumb"]))
            make_photo(raw, f"{OUT}/{iid}.webp", kind)
            entry["photo"] = {k: info[k] for k in ("title", "page", "author", "licence", "licenceUrl")}
        except Exception as e:  # noqa: BLE001
            problems.append(f"{iid} · fotografie · {e}")
        names = []
        try:
            names = vsco_list(folder, token)
            picked = pick_notes(names)
            sounds = []
            for k, name in enumerate(picked, 1):
                raw = os.path.join(tmp, f"{iid}-{k}.wav")
                open(raw, "wb").write(get(f"https://raw.githubusercontent.com/{VSCO}/master/{urllib.parse.quote(folder + '/' + name)}"))
                sounds.append({"file": f"{iid}-{k}.mp3", "source": f"{folder}/{name}", "seconds": make_sound(raw, f"{OUT}/{iid}-{k}.mp3")})
            entry["sounds"] = sounds
        except Exception as e:  # noqa: BLE001
            problems.append(f"{iid} · sunete · {e} · în dosar: {', '.join(names[:60]) or 'nimic'}")
        items.append(entry)
        print(iid, "foto" if "photo" in entry else "FĂRĂ FOTO", "sunete" if "sounds" in entry else "FĂRĂ SUNETE", flush=True)
    manifest = {
        "sounds": {"source": "VSCO 2 Community Edition, Versilian Studios (Sam Gossner, Simon Dalzell), CC0 1.0",
                   "url": f"https://github.com/{VSCO}"},
        "instruments": items,
    }
    json.dump(manifest, open(f"{OUT}/index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if problems:
        print("\nPROBLEME:\n" + "\n".join(problems))
        sys.exit(1)


if __name__ == "__main__":
    main()
