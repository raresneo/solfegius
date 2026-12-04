# Licențe și surse

Codul aplicației e al proiectului. Patru lucruri vin din afară și sunt folosite sub licențele lor: pianul, fotografiile instrumentelor, sunetele instrumentelor și semnele de partitură.

## Pianul

**„Salamander Grand Piano V3” de Alexander Holm**, licență [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/).
Un Yamaha C5 înregistrat cu două microfoane AKG C414 deasupra corzilor, 16 trepte de tărie, o notă la terță mică.
Sursa folosită: <https://github.com/sfzinstruments/SalamanderGrandPiano> (FLAC, 48 kHz, 24 de biți).

Ce am schimbat (licența cere să spunem):

- am luat 19 note (La¹ … Re♯⁶) dintr-o singură treaptă de tărie, a zecea;
- din cele două microfoane am păstrat, pentru fiecare notă, pe cel la care se aude mai tare. Cele două sunt defazate: adunate pe un difuzor mono se anulează parțial (Do⁵ pierdea 8 dB), iar în căști nota sărea dintr-o parte în alta;
- am tăiat liniștea de la început, am păstrat primele 2,5 până la 4 secunde, cu stingere pe ultimele 0,6;
- același câștig pentru toate notele (4,1 dB), apoi MP3 mono;
- la redare, fiecare notă e adusă cu fundamentala exact la La = 440 (pianul e acordat „întins”, basul cu până la 11 cenți mai jos, acutul cu până la 8 mai sus) și la aceeași tărie; notele dintre cele înregistrate se obțin din cea mai apropiată, mutată cu cel mult un semiton.

Fișierele sunt în `public/pian/`, făcute de `scripts/pian.sh`. Măsurătorile sunt în `src/lib/piano.ts`, refăcute cu `npm run pian`.

Atribuirea apare și în aplicație, pe ecranul Progres.

## Instrumentele orchestrei

### Fotografiile

Sunt fotografii reale de pe [Wikimedia Commons](https://commons.wikimedia.org/). `scripts/instrumente.py` citește autorul și licența fiecăreia din API-ul Commons și o respinge dacă licența nu e una liberă (CC0, domeniu public, CC BY sau CC BY-SA). Ce a citit ajunge în `public/instrumente/index.json`, de unde aplicația arată autorul și licența în fișa fiecărui instrument, cu legătură la pagina fotografiei.

| Instrument | Fotografia | Autor, cum apare pe Commons | Licență |
| --- | --- | --- | --- |
| Vioară | [Violin VL100.png](https://commons.wikimedia.org/wiki/File:Violin_VL100.png) | Just plain Bill | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| Violoncel | [Cello front side.png](https://commons.wikimedia.org/wiki/File:Cello_front_side.png) | Georg Feitscher | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Contrabas | [AGK bass1 full.jpg](https://commons.wikimedia.org/wiki/File:AGK_bass1_full.jpg) | User:AndrewKepert | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Harpă | [Harp MET 1971.152.2.jpeg](https://commons.wikimedia.org/wiki/File:Harp_MET_1971.152.2.jpeg) | Creator:J. F. Brown & Co. | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| Flaut | [Yamaha Flute YFL-482H.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Flute_YFL-482H.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Oboi | [Yamaha Oboe YOB-831.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Oboe_YOB-831.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Clarinet | [Yamaha Clarinet YCL-457II-22.png](https://commons.wikimedia.org/wiki/File:Yamaha_Clarinet_YCL-457II-22.png) | File:Yamaha Clarinet YCL-457II-22.tiff: Yamaha Corporation; remove backround: Habitator terrae | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Fagot | [Yamaha Bassoon YFG-812 II.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Bassoon_YFG-812_II.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Corn | [Yamaha Horn YHR-667V.png](https://commons.wikimedia.org/wiki/File:Yamaha_Horn_YHR-667V.png) | File:Yamaha Horn YHR-667V.tif: Yamaha Corporation; remove backround: Habitator terrae | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Trompetă | [Yamaha Trumpet YTR-8335LA.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Trumpet_YTR-8335LA.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Trombon | [Yamaha Tenor trombone YSL-882OR.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Tenor_trombone_YSL-882OR.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Tubă | [Yamaha Contrabass tuba YBB-641.tif](https://commons.wikimedia.org/wiki/File:Yamaha_Contrabass_tuba_YBB-641.tif) | Yamaha Corporation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Timpani | [Civic Orchestra of Chicago Timpani.jpg](https://commons.wikimedia.org/wiki/File:Civic_Orchestra_of_Chicago_Timpani.jpg) | sheila miguez from Chicago, IL | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |

Ce am schimbat (licențele CC BY și CC BY-SA cer să spunem): fiecare fotografie e adusă la un pătrat de 480 px, WebP. Instrumentele fotografiate pe alb sunt tăiate pe contur, iar cele lungi și subțiri (flaut, oboi, clarinet, fagot, trompetă, trombon) sunt rotite pe diagonală ca să încapă mai mari. Timpanii sunt decupați pătrat din mijlocul fotografiei. Harpa e întreagă, cu margini de culoarea fundalului.

Fotografiile sub CC BY-SA rămân, și în forma decupată din `public/instrumente/`, sub aceeași licență CC BY-SA. Licența lor nu se întinde asupra codului aplicației.

### Sunetele

**VSCO 2 Community Edition** de Versilian Studios (Sam Gossner, Simon Dalzell), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Sursa: <https://github.com/sgossner/VSCO-2-CE>. CC0 nu cere atribuire; autorii o roagă, așa că apare aici și în aplicație.

Câte trei note pe instrument (grav, mediu, acut; la timpani trei tobe), primele 1,8 secunde din fiecare, cu stingere pe ultimele 0,35, aduse la aceeași tărie medie, MP3. Fișierul din care vine fiecare notă e scris în `public/instrumente/index.json`. Violoncelul e partida de violoncele, nu un instrument singur: ediția liberă nu are violoncel solo. Din același motiv lipsește viola.

Fișierele sunt făcute de `scripts/instrumente.py` din lista `scripts/instrumente.json` (pe GitHub: workflow-ul `instrumente`).

## Semnele de partitură

**Fontul Bravura**, Copyright © Steinberg Media Technologies GmbH, cu numele rezervat „Bravura”, licență [SIL Open Font License 1.1](https://openfontlicense.org/).
Sursa: <https://github.com/steinbergmedia/bravura>, versiunea 1.482.

Aplicația nu încarcă fontul. `scripts/glifuri.py` scoate din el contururile a 31 de semne (cheia sol, cheia fa, cifrele de măsură, capetele de notă, steagurile, alterațiile, punctul, pauzele) și le scrie ca trasee SVG în `src/lib/glyphs.ts`, împreună cu dimensiunile și ancorele din metadatele SMuFL ale fontului.

Fișierul `src/lib/glyphs.ts` este o lucrare derivată din font și rămâne sub aceeași licență, SIL OFL 1.1. Nu poartă numele „Bravura” ca nume de font și nu se vinde separat. Textul licenței:

```
Copyright © Steinberg Media Technologies GmbH (http://www.steinberg.net/),
with Reserved Font Name "Bravura".

This Font Software is licensed under the SIL Open Font License, Version 1.1.

-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INCIDENTAL, OR CONSEQUENTIAL DAMAGES,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
