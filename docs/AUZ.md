# Auzul · antrenorul de auz adaptiv (v0.5.0)

Tab-ul **Auz** (`#/auz`). Întrebări de auz care se adaptează la tine, de la treptele I–V în Do major (E1) până la serii atonale (E8, nivel de conservator). Totul rulează local, fără cont și fără fișiere audio: sunetul e sintetizat.

## Cum se adaptează

- **Test de plasare** (~4 min): trei întrebări pe nivel, din ce aduce nou fiecare nivel. Treci mai departe cu două corecte din trei. Pornești de la primul nivel netrecut, cel mult E6. E7 și E8 se câștigă sau le alegi tu.
- **Repetiție spațiată pe fiecare element** (cutii Leitner, `src/lib/srs.ts`): „cvarta urcând”, „treapta VII în minor”, „acordul semimicșorat” au fiecare propria cutie. Ce greșești revine mai des, ce știi se rărește. Ce e nou la nivelul tău are pondere de 1,6.
- **Confuzii**: aplicația ține minte cu ce ai confundat fiecare element („confunzi 4p ↑ cu 5p, de 4 ori”) și le arată la **Punctele slabe**, cu o serie doar din ce greșești.
- **Nivelul următor**: propus când la fiecare fel de exercițiu de la nivelul tău ai cel puțin 12 răspunsuri recente și 85% corecte (din ultimele 20). La nivel nou numărătoarea pornește de la zero.
- După un răspuns greșit asculți **ce era** și **ce ai ales**, de pe aceeași notă de pornire.

## Nivelurile

| Nivel | Nume | Ce aduce nou |
| --- | --- | --- |
| E1 | Tonica și primele trepte | treptele I–V în Do major după cadență; cânți I, III, V |
| E2 | Gama majoră | treptele VI, VII; intervale urcătoare (2m, 2M, 3m, 3M, 4p, 5p, 8p); serii de 2 note; cânți II, IV |
| E3 | Toate tonalitățile și minorul | orice tonalitate majoră sau minoră; toate intervalele simple urcând și coborând; major și cele trei minoruri; serii de 3 note |
| E4 | Armonic: intervale și triade | intervale armonice; triade majoră, minoră, micșorată, mărită |
| E5 | Răsturnări și cadențe | sextă și cvartsextă; cadența autentică, plagală, întreruptă, semicadența; serii de 4 note |
| E6 | Septime și cromatism | cinci acorduri de septimă; trepte alterate (♭II, ♭III, ♯IV, ♭VI, ♭VII); cadențe în minor; pentatonica |
| E7 | Moduri și intervale compuse | dorian, frigian, lidian, mixolidian, locrian; none și decime; răsturnările septimei de dominantă; serii de 5 note |
| E8 | Atonal | serii fără tonalitate în care numești fiecare interval; gama în tonuri, octatonica |

## Exercițiile

- **Trepte**: cadența I–IV–V–I fixează tonalitatea, apoi o notă. Recunoști treapta după funcție, nu după distanță.
- **Cântă treapta**: cadență, apoi cânți treapta cerută, fără notă de referință. Microfonul măsoară nota stabilă (0,7 s) și îți spune ce treaptă ai cântat de fapt și cu câți cenți. Toleranța vine din profilul vocal (cel puțin ±35). Minutele cântate se adună la Vocea; cu răgușeală notată azi, exercițiul e blocat.
- **Intervale**: urcând, coborând, armonic. Fiecare variantă e urmărită separat.
- **Serii de note**: asculți, apoi numești treptele în ordine (primul pas spre dicteu). La E8 seriile sunt atonale și numești intervalele.
- **Game și moduri**, **Acorduri** (cu buton „Arpegiat”), **Cadențe** (acordul din mijloc variază, ca să nu ghicești după el).

## Cum numești treptele

Setare în hub: **I II III** (cifre romane), **Do mobil** (tonica e Do, în minor La) sau **Do fix** (numele reale ale notelor din tonalitate, scrise corect: Fa♯ în Re major, Fa× în sol♯ minor). Do fix e practica din conservatoarele românești; Do mobil ajută la auzul funcțional. Poți alterna.

## Fișiere

- `src/auz/core.ts`: conținut, niveluri, întrebări, adaptare, plasare. Logică pură, testată în `tests/auz.test.ts`.
- `src/auz/play.ts`: redarea. `src/auz/store.ts`: profilul (`localStorage`, cheia `solfegius.auz.v1`).
- `src/auz/index.ts`: ecranele. `public/auz.css`: stilurile.
- `tests/e2e/auz.mjs`: test cap-coadă; răspunsul corect se citește din `data-answer`, microfonul e simulat.

## Legături cu restul aplicației (v0.5.0)

- Pe **Azi**, cartonașele Vocea și Auzul duc direct la următorul exercițiu nefăcut azi.
- În **Vocea**, „Cântă din auz” apare în antrenamentul de azi.
- În **Progres** apar nivelul vocal și cel de auz; „Resetează progresul” le șterge și pe ele.

## Surse

Vezi `docs/CERCETARE.md` și `docs/VOCE.md`. Scara adaptivă și pragurile sunt alegeri de proiectare, nu norme: pornesc de la auzul funcțional (trepte după cadență), de la practica Do fix din învățământul românesc și de la repetiția spațiată.

## Ce nu e verificat

Pragurile pentru „Cântă treapta” sunt verificate doar cu voce sintetică. Pe voce reală pot cere reglaj.
