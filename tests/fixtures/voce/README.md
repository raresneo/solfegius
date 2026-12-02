# Înregistrări reale de voce

Fiecare înregistrare de aici trece prin același lanț ca microfonul din aplicație (fereastra analizorului, `detectPitch`,
`toRaw`, analizele din `src/voce`) și e comparată cu ce s-a cântat de fapt. Testul e `tests/voce-wave.test.ts` și rulează
la `npm test`. Cât timp dosarul e gol, testul pe înregistrări reale apare ca sărit.

## Cum adaugi o înregistrare

1. Înregistrează cu telefonul un singur exercițiu, cum l-ai face în aplicație: telefonul la 30–50 cm, câteva secunde.
   Spune sau notează ce ai cântat: nota, dacă a fost cu vibrato, dacă a coborât.
2. Pune fișierul aici, cu un nume care spune ce e: `rares-la3-vibrato.m4a`.
3. Vezi ce aude aplicația și fă fișierul de așteptări:

   ```
   npm run wave -- tests/fixtures/voce/rares-la3-vibrato.m4a --kind nota --target La3 --note "Rareș, iPhone, 40 cm, sufragerie" --write
   ```

   Fișierele m4a și mp3 sunt convertite în WAV cu ffmpeg. Fără ffmpeg, convertește de mână:
   `ffmpeg -i fisier.m4a -ac 1 -ar 48000 -c:a pcm_s16le fisier.wav`.
4. Deschide `rares-la3-vibrato.json` și verifică „expect”. E ce a măsurat aplicația, cu marje. Dacă știi că ai cântat
   altceva (de exemplu ai ținut nota dreaptă, dar aplicația vede vibrato), scrie ce e adevărat. Testul va pica, și
   exact asta arată unde trebuie reglată analiza.
5. Pune în repo fișierul `.wav` și `.json`. Originalul m4a nu e necesar.

## Feluri de înregistrări (`kind`)

| kind | Ce cânți | Ce poți fixa în „expect” |
| :-- | :-- | :-- |
| `nota` | o notă ținută | `center`, `drift`, `inTol`, `onset`, `scoop`, `vibRate`, `vibExtent`, `vibKind`, `straightFirst`, `vibLater`, `held`, `ok` |
| `messa` | piano, crescendo, decrescendo pe aceeași notă | `rise`, `fall`, `peakAt`, `pitchShift`, `held` |
| `sirena` | alunecare de jos în sus și înapoi | `low`, `high`, `span`, `gaps`, `jumps`, `ok` |
| `staccato` | cinci note scurte | `count`, `onPitch`, `noteDur`, `spread`, `ok` |
| `suflu` | o notă cât ține aerul | `breathSec`, `drift`, `fade`, `ok` |
| `zgomot` | nimic: camera goală, vorbit, tuse | `voiced` (cât din timp aplicația crede că aude o notă) |

La toate: `voiced`, `heard` (nota auzită, cu octava ei), `octaveErrors` (cât din cadre sar o octavă), `level`, `noise`.

Numerele se dau ca interval `[min, max]`. Textele, `true`, `false` și `null` se compară exact.

```json
{
  "kind": "nota",
  "target": "La3",
  "tol": 25,
  "note": "Rareș, iPhone, 40 cm, sufragerie",
  "expect": { "heard": "La³", "center": [-10, 10], "vibRate": [5, 6.5], "vibKind": "natural", "octaveErrors": [0, 0.02], "ok": true }
}
```

Alte câmpuri: `from` și `to` (secunde, ca să iei doar o bucată), `fps` (120 pentru telefoanele cu ecran rapid).

## Ce nu acoperă

Un memo vocal nu e identic cu microfonul din browser: aplicația cere sunetul fără reducere de zgomot și fără control
automat al volumului, iar aplicațiile de înregistrat le pot aplica. Notele și vibrato-ul se văd la fel; nivelurile
(`level`, `noise`, `fade`) pot diferi.
