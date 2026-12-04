# Vocea · antrenorul de voce adaptiv (v0.4.0)

Tab-ul **Voce** (`#/voce`) e un antrenor de intonație și control vocal care se mulează pe nivelul tău, de la primul „a” ținut până la nivel de conservator. Totul rulează pe telefon, cu microfonul; nimic nu pleacă de pe dispozitiv (profilul stă în `localStorage`, cheia `solfegius.voce.v1`).

## Pe scurt

- **Test de plasare (~4 min)**: trei note ținute la ±50 de cenți, apoi o scară de cinci sunete la 72 de bătăi pe minut și ±25. Din abaterea tipică, din scară și din vibrato propune un nivel între V1 și V6. V7 și V8 le alegi tu sau cu profesorul.
- **8 niveluri** (V1 Nota potrivită … V8 Nivel de conservator). Fiecare are toleranța de pornire, cât ții nota, tempo-ul, câte note pe bătaie, tiparele vocalizelor și ce exerciții se deschid: messa di voce de la V5, agilitatea de la V6.
- **Toleranța se strânge singură**: trei reușite la rând o strâng cu o treaptă (50, 40, 35, 30, 25, 20, 15, 12, 10 cenți), o greșeală o lărgește. Așa rămâi în zona în care reușești cam 80% din încercări. Nu strânge sub pragul nivelului următor; când îl atingi, aplicația îți propune să urci.
- **Zona de lucru** vine din ambitusul stabil de azi (un ton deasupra notei celei mai joase, un ton și jumătate sub cea mai înaltă). Nu e o clasificare de voce: fachul îl stabilește profesorul, după timbru și passaggio.

## Exercițiile

| Exercițiu | Ce măsoară | Ce îți spune |
|---|---|---|
| Nota ținută | centrul notei (mediana), timpul în toleranță, alunecarea (cenți pe secundă), atacul (de jos, de sus, cât durează până intri pe notă), vibrato-ul (rată și amplitudine) | „Centrul +8 cenți, în toleranță”, „cobori 12 cenți pe secundă, spre final mai mult aer”, „atacul vine de jos” |
| Vocaliza | fiecare notă pe mijlocul ei (fără primul sfert, tranziția, și fără ultimele 10%), pe metronom, urcând pe semiton | note verzi și roșii, cele mai departe numite; peste un semiton scrie „altă notă” |
| Messa di voce | volumul relativ (dB față de început), unde vine vârful, dacă intonația se mută în forte | „crescendo clar +9 dB”, „în forte ai urcat 20 de cenți: crește doar volumul” |
| Agilitate | aceleași note judecate pe mijloc, la tempo mai mare și două sau patru note pe bătaie | ca la vocaliză |
| Ambitusul | nota de vorbire, apoi semiton cu semiton în sus și în jos; contează nota ținută curat o secundă | ambitusul stabil de azi și zona de lucru |

**Vibrato-ul nu e o greșeală.** Nota se judecă pe centrul ei netezit (fereastră de 0,4 s), nu cadru cu cadru. Vibrato-ul se măsoară separat și se compară cu al tău de obicei, nu cu o normă. Pentru orientare: la cântăreții lirici profesioniști rata e în jur de 5,5–6,5 oscilații pe secundă, iar amplitudinea în medie în jur de ±70 de cenți, cu variații mari de la un cântăreț la altul.

**Octava nu contează** la nota ținută și la vocalize: o voce bărbătească pe Do³ e corectă pentru un Do⁴. Ambitusul folosește înălțimea reală.

## Siguranța vocii

- Înainte de primul exercițiu al zilei: „Cum îți simți vocea azi?” Cu **răgușeală sau durere** exercițiile se blochează și primești respirația de scenă; dacă răgușeala ține mai mult de două săptămâni sau apare brusc, mergi la ORL sau foniatru. Cu **voce obosită**: 5 minute, zona comodă, fără forte.
- Minutele cu microfonul se numără pe zi; la 10 minute primești pauză de 3–5 minute.
- Ambitusul nu forțează extremele: te oprești oricând cu „Mă opresc aici”.

## Unde e codul

- `src/voce/analysis.ts`: logică pură, testată în node: cadre, centru, alunecare, atac, vibrato, messa, niveluri, adaptare, plasare, vocalize, zona de lucru, nume de note.
- `src/voce/store.ts`: profilul vocal (nivel, toleranță, ambitus, istoric, starea vocii, minutele pe zi).
- `src/voce/live.ts`: microfonul (aceeași detecție de înălțime ca restul aplicației) și graficul live cu banda de toleranță.
- `src/voce/run.ts`: exercițiile ca bucăți refolosibile (notă, vocaliză, messa, ambitus).
- `src/voce/index.ts`: hub-ul, profilul, istoricul și ecranele.
- `public/voce.css`: stilurile.
- Teste: `tests/voce-trainer.test.ts` (15 teste pe date sintetice: vibrato 5,5 Hz ±45 recunoscut și acceptat la ±20, alunecare −10 c/s, atac de jos, notă falsă, messa, adaptare, plasare) și `tests/e2e/voce.mjs` (Chromium cu microfon simulat: un Do⁴ cu vibrato de 5,5 Hz și ±40 de cenți, cu armonice; 9 pași, de la hub la testul de plasare).

## Surse

- Levitt, H. (1971). Transformed up-down methods in psychoacoustics. *JASA* 49, 467–477. Regula „3 jos / 1 sus” converge spre ~79% reușite.
- Leek, M. R. (2001). Adaptive procedures in psychophysical research. *Perception & Psychophysics* 63(8), 1279–1292.
- Prame, E. (1994). Measurements of the vibrato rate of ten singers. *JASA* 96(4), 1979–1984.
- Prame, E. (1997). Vibrato extent and intonation in professional Western lyric singing. *JASA* 102(1), 616–621.

## Urmează

Antrenorul de auz pe același model: plasare, niveluri de la treptele gamei până la atonal, toate tonalitățile și cheile, do fix sau do mobil, repetiție spațiată pe tipul de greșeală.

## Tehnică vocală și „La ce te ajută” (v0.6.0)

Fiecare exercițiu de voce are acum un card „La ce te ajută” (`HELP` din `src/voce/tehnici.ts`): ce este, la ce te ajută (3–4 puncte), la ce folosește pe scenă, semnul că a mers și ce eviți. Cardul e deschis prima dată și strâns după ce ai făcut exercițiul măcar o dată.

Patru exerciții noi, în hub la „Tehnică vocală”. Toate folosesc același ecran (`takeRunner` din `src/voce/tech.ts`): asculți nota, cânți, aplicația arată ce a măsurat.

| Exercițiu | Ce faci | Ce măsoară |
| :-- | :-- | :-- |
| Vibrato natural | trei note: liber, ton drept apoi liber, piano | viteza și lărgimea oscilației; dacă apare la comandă; dacă rămâne la fel la piano |
| Sirena | aluneci de jos în sus și înapoi, pe „ng”, „u” sau buze vibrând | semitonuri acoperite, opriri, salturi și nota la care sare vocea |
| Atacul curat | cinci note scurte pe „ha”, apoi pe „a” | câte note, câte în toleranță, cât de lungi, dacă toate cad în același loc |
| Suflul lung | o notă comodă, ținută cât e plăcut | secunde, scăderea volumului, mutarea notei, față de cel mai bun timp al tău |

Vibrato-ul nu primește notă de trecere. Verdictele („regulat”, „rar”, „des”, „larg”, „discret”, „ton drept”) folosesc repere din înregistrări de cânt clasic: 4,5–7 oscilații pe secundă și ±20–120 de cenți (Prame 1994, 1997). Sunt orientative. Aplicația spune explicit că vibrato-ul nu se fabrică din maxilar sau abdomen și că „ton drept” nu e o greșeală.

Limite cunoscute:

- La sirenă, un salt de exact o octavă e tratat ca eroare a detectorului, nu ca ruptură a vocii.
- La suflul lung, volumul e relativ (microfonul telefonului), nu decibeli reali; ține telefonul la aceeași distanță.
- Pragurile (0,25 s pentru oprire, 2 semitonuri pentru salt, 0,08 s de liniște între notele scurte) sunt alese pe semnal sintetic și pot cere reglaj pe voce reală.

Teste: `tests/voce-tehnici.test.ts` și pașii noi din `tests/e2e/voce.mjs`.

## Test pe înregistrări reale (v0.6.1)

`tests/voce-wave.test.ts` trece forme de undă prin același lanț ca microfonul: fereastra analizorului (`MIC_WINDOW`), `detectPitch`, `toRaw` (folosit și de `live.ts`), apoi analizele din `analysis.ts` și `tehnici.ts`. Are două părți:

- **voce sintetică realistă** (`tests/lib/synth.ts`): armonice prin formanții unei vocale, respirație, tremur de înălțime și de volum, zgomot de cameră, brum de 50 Hz. Acoperă voci de la bas la sopran, vibrato, nota care coboară, atacul de jos, messa di voce, sirena, atacul curat, suflul lung, camera goală;
- **înregistrări reale** din `tests/fixtures/voce/`: fiecare `nume.wav` are alături `nume.json` cu felul exercițiului și ce se așteaptă. Cât timp dosarul e gol, testul apare ca sărit.

`npm run wave -- fișier.m4a --kind nota --target La3 --write` arată ce aude aplicația într-o înregistrare, pe sferturi de secundă, și face fișierul de așteptări. Pașii sunt în `tests/fixtures/voce/README.md`.

Ce a arătat deja testul, pe voce sintetică:

- amplitudinea vibrato-ului afișată e cam 85% din cea cântată, pentru că fereastra de 43 ms netezește vârfurile;
- când vibrato-ul pornea după o secundă, viteza ieșea cu 0,6–0,7 mai mică (5,6 apărea ca 4,9–5,0). Reparat în v0.10.0: se numără doar cel mai lung șir de oscilații mari, fără tremurul dinaintea vibrato-ului. Pe 60 de combinații abaterea e de cel mult 0,2 pe secundă;
- la messa di voce cu vibrato larg (±70 de cenți), aplicația putea spune „În forte ai coborât” cu până la 25 de cenți, deși nota stătea pe loc, iar testul pe ecran al messei pica din când în când. Reparat în v0.10.0: centrul notei se ia de pe curba netezită. Pe 112 combinații mutarea falsă e de cel mult 3 cenți, iar o urcare reală de 30 de cenți tot se vede. Măsurătorile se refac cu `node tests/diag/vibrato.ts`;
- granița dintre „ton drept” și „vibrato discret” depinde de cât tremură firesc vocea. Asta se stabilește doar cu înregistrări reale.

## Încălzirea ghidată (v0.7.0)

`#/voce/incalzire`, prima în „Antrenamentul de azi” și pe cartonașul de pe Azi. Un ghid vocal spune fiecare pas, pianul cântă tiparul, microfonul arată dacă vocea răspunde. Pașii și textele sunt în `src/voce/incalzire.ts`, ecranul în `src/voce/warm.ts`.

| Pas | Ce faci | Interactiv |
| :-- | :-- | :-- |
| Trezește corpul | umeri, maxilar | cronometru de 40 s, pornește după instrucțiune |
| Aerul | 4 s inspiri, 8 s expiri pe „sss”, cinci respirații | cerc care crește și scade, semnal sonor la fiecare schimbare |
| Buzele vibrate | două alunecări de jos în sus și înapoi | microfon: cât ai acoperit, dacă s-a oprit sunetul |
| Mormăit pe cinci note | sol-fa-mi-re-do pe „mmm”, de trei ori pe semiton | pianul cântă tiparul, apoi cânți pe metronom; nota cu nota |
| Sirena pe „ng” | alunecare pe tot ambitusul comod | microfon: semitonuri, trecerea, opriri |
| Vocala deschisă | arpegiu pe „a”, de trei ori pe semiton | ca la mormăit |
| Nota de control | o notă comodă, 4 s | centrul, stabilitatea, vibrato-ul |

- **Scurtă** (4 pași, în jur de 4 minute: aer, buze, mormăit, control) sau **completă** (7 pași, în jur de 6 minute). Cu vocea obosită pornește pe scurtă; cu răgușeală e oprită, ca restul exercițiilor.
- **De unde pornesc tiparele**: din zona de lucru măsurată la Ambitus (un ton peste josul ei). Fără ambitus, alegi „Voce gravă · Do³” sau „Voce înaltă · La³”. „Mai jos” și „Mai sus” mută tonica și alegerea se ține minte.
- **Toleranța** e largă (cel puțin ±40 de cenți): la încălzire contează senzația, nu precizia. Verdictele sunt blânde, iar buzele vibrate neauzite de microfon nu sunt o greșeală.
- **Rezumatul** spune „Vocea e caldă” doar dacă ai cântat cel puțin 60% din pașii cu voce și nota de control a stat pe loc. Pașii săriți sunt numiți.
- **Ghidul vocal**: clipurile cu vocea lui Rareș (`scripts/voce.ts` le generează și pentru `WARM_SAYS`, 8 texte, în jur de 750 de caractere). Până sunt generate citește vocea în română a telefonului; fără ea, pașii rămân scriși. Orice atingere în exercițiu oprește ghidul, ca microfonul să nu-l audă.

Ordinea (corp, aer, gură aproape închisă, alunecări, vocală deschisă) urmează practica obișnuită de încălzire; exercițiile cu tractul vocal semi-închis (buze vibrate, pai, mormăit) sunt cele mai studiate (Titze 2006, „Voice training and therapy with a semi-occluded vocal tract”, JSLHR 49).
