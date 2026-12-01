# Scena · pregătirea artistului liric după Stanislavski

Sursa: K. S. Stanislavski, **„Munca actorului cu sine însuși”** (ediția românească, PDF de 451 de pagini), ambele părți: *trăirea* și *întruchiparea*.
Toate exercițiile din carte sunt în aplicație, capitol cu capitol, cu **pagina din PDF** de unde vin: **346 de exerciții, 199 de concepte, 112 texte**.

## Cum au fost extrase

Cartea a fost citită integral, capitol cu capitol. Fiecare exercițiu, studiu, joc, improvizație sau experiment pe care Torțov și Rahmanov îl fac cu elevii a devenit o fișă: rezumatul fidel, pașii, durata, de ce ai nevoie (singur, partener, grup, scenă), cum îl aplici la operă și întrebările de autoevaluare. Variantele („acum același lucru, dar...”) sunt fișe separate, legate de exercițiul de bază. Citatele au fost verificate automat față de textul cărții.

Datele sunt în `src/data/scena/` (un tuplu pe exercițiu, format descris în `types.ts`).

## Ce face aplicația cu fiecare exercițiu

| Mod | Exerciții | Ce face aplicația |
|---|---:|---|
| Cronometru | 37 | Faze cronometrate, semnal jos la trecere (nu „ding”), ecranul rămâne aprins |
| Mișcare | 25 | La fel, pe fazele mișcării (mers, plastică, energia prin corp) |
| Atenție | 14 | Cercurile atenției desenate, de la punct la cercul mare, fiecare cu timpul lui |
| Observație | 9 | Joc pe ecran cu scor automat (obiecte + culori) sau observație „în jurul tău” scrisă în jurnal |
| Tempo-ritm | 37 | Metronom 20–220, timpi, subdiviziuni până la 24, **mai multe metronoame deodată** ca la Torțov; la 11 tipare din carte îți notează bătăile și scade întârzierea constantă a căștilor |
| Voce | 38 | Înregistrezi „duble” cu variantele cerute, te asculți, vezi pauzele (câte, cât de lungi), nivelul în dB și diferența față de dubla dinainte |
| Text | 17 | Marchezi pauze logice (\|), psihologice (‖) și accente; compară cu soluția lui Torțov unde cartea o dă, apoi rostești cu marcajele tale |
| „Dacă” | 41 | Situații propuse (cine, unde, când, ce s-a întâmplat, ce vrei, ce te oprește) + exemplele din carte, cu cronometru de improvizație |
| Acțiune | 58 | Acțiuni fizice (și cu obiecte imaginare), cronometru și punctele de control |
| Jurnal | 38 | Viziuni interioare, memorie emoțională, biografia rolului; se salvează în jurnal, export .md |
| Rol | 26 | Notițe pe rolul activ, legate de partitura rolului |
| Fișă | 6 | Fișa și notițele tale |

**Fezabilitate:** 5 exerciții le verifică aplicația complet, 238 le ghidează (tu te autoevaluezi pe criteriile din carte), **103 cer partener, grup sau scenă**: pentru ele aplicația dă fișa și partea pe care o poți pregăti singur, iar după repetiție revii pentru autoevaluare.

## Ecrane

- **Scena** (tab nou): toaleta actorului, uneltele, progresul, cele 29 de capitole.
- **Toaleta actorului** (~15 min): câte un exercițiu din corp, atenție, voce, tempo-ritm și imaginație, în ordinea „ritualului de cincisprezece minute” din carte. Fiecare zi ia următoarele exerciții netrecute, deci parcurge toată cartea. Capitolele I–II (greșelile elevului) nu intră.
- **Înainte de scenă**: controlorul mușchilor, cercul mic, toaleta sufletului, tempo-ritmul din cabină, cu supratema și prima sarcină din rolul activ.
- **Partitura rolului**: situațiile propuse, „dacă”, supratema, acțiunea principală și contra-acțiunea, bucăți cu sarcină, obstacol, obiectul comunicării, viziuni, subtext și tempo-ritm interior, perspectiva, caracterizarea, memoria emoțională. Export Markdown (Obsidian).
- **Fișe**: cele 199 de concepte în 5 pachete, cu repetiție spațiată.
- **Texte din carte**: frazele, versurile și situațiile pe care lucrează Torțov, cu soluția lui, de rostit și înregistrat.
- **Jurnal** și **Catalog** (căutare + filtre).

Progresul intră în seria de zile și în ecranul Progres. Totul rămâne pe telefon.

## Teste

- `tests/scena.test.ts`: catalogul complet, antrenamentul zilnic, bătăile (inclusiv întârzierea AirPods), pauzele din voce, marcarea textului, observația, situațiile, exportul.
- `tests/e2e/scena.mjs`: fiecare ecran cap-coadă în Chromium, cu microfon simulat (voce 0,8 s, liniște 0,7 s).

## Începe aici (exerciții ghidate)

Primele 12 exerciții din carte desfăcute pentru începători (`src/scena/guided.ts`; alte 6 au venit în v0.6.0, vezi mai jos): corpul liber, pianul, punctul luminos, cercurile atenției, numărarea banilor, „dacă” magic, situațiile propuse, filmul interior, memoria simțurilor, comunicarea fără cuvinte, bucăți și sarcini, tempo-ritmul. Fiecare pas are o instrucțiune scurtă, un desen SVG animat (`ui/art.ts`, desenat în cod), timpul lui și, unde trebuie, metronom. Instrucțiunea e citită cu vocea în română a telefonului (`ui/voice.ts`, Web Speech, pe dispozitiv); fără voce în română rămân textul și semnalul sonor. Scorul intră în progres sub `scena/G-<id>`.

### Vocea lui Rareș și pozele (v0.3.3)

Instrucțiunile sunt citite cu vocea ElevenLabs „Rareș Pantis povestitor”: clipurile MP3 sunt generate o singură dată de `.github/workflows/media.yml` (`scripts/voce.ts`) și stau în `public/voce/`, cu lista în `public/voce/index.json`. Cheia unui clip e `sayHash(text)` din `src/scena/media.ts`: dacă schimbi textul unui pas, rulezi din nou workflow-ul și se generează doar clipurile noi. Cheia API stă numai în secretul `ELEVENLABS_API_KEY` din GitHub, niciodată în aplicație. Fără clip (offline, lipsă), aplicația cade pe vocea telefonului, apoi pe text.

18 pași au poză cu Rareș (lista `FOTO` din `src/scena/media.ts`), generată în Higgsfield cu elementul „Rares-(ME)”; sursele sunt în `scripts/foto-surse.json`, iar `scripts/foto.ts` le aduce ca webp de 720 px în `public/foto/`. Respirația, scanarea, punctul, cercurile, metronomul, notițele și partitura rămân desene animate, pentru că arată mișcare și tempo. Dacă o poză nu se încarcă, apare desenul.

Ca să regenerezi: GitHub › Actions › media › Run workflow (opțional „1” ca să refaci toate clipurile), sau schimbi `media/cerere.txt` pe o ramură.

### Explicat pentru începători și unelte în pași (v0.3.4)

Fiecare exercițiu ghidat spune pe ecranul de început „Acest exercițiu te ajută” (3–4 puncte concrete, `helps`), ce antrenezi (`skill`), la ce îți folosește pe scenă (`stage`) și cum știi că a mers (`sign`). Fiecare pas are „De ce” (`why`): ce urmărești în el. Zece pași au o unealtă interactivă (`do`, în `src/scena/ui/gdo.ts`), care măsoară ce cartea doar cere: harta încordării (unde o găsești de obicei), cât de greu a fost calculul în efort față de liber, revenirile la punctul luminos, cele cinci obiecte din cercul mijlociu, cronometrul real față de mimă la numărarea banilor (verdict de ritm), verbele bucăților cu avertizare la cuvinte de stare, cheia de simț din memoria emoțională și ghicitul partenerului. Sesiunile se păstrează pe dispozitiv (`solfegius.scena.ghid`, ultimele 30 pe exercițiu) și apar la final la „Ce ai notat azi”.

Toate desenele au acum poză cu Rareș, în afară de punctul luminos (acolo ecranul întunecat e exercițiul). Peste pozele de respirație, scanare, cercuri și metronom rămâne mișcarea animată. Șase pași au poză proprie (`pic`): privirea pentru „vino lângă mine”, „pleacă”, „iartă-mă”, graba la geantă, bucuria la ușă și nota cântată în efort.

Ce completează cartea și ce urmează în aplicație: [CERCETARE.md](CERCETARE.md).

### Din cercetare: valul 1 (v0.3.5)

Șase exerciții ghidate noi, după cele 12 din carte, alese din `docs/CERCETARE.md` (câmpul `src` în loc de `ex`): respirația de scenă (6 pe minut și rutina de 4 minute), monologul interior pe interludiu, al doilea cerc, libretul pe de rost prin reamintire spațiată, scara expunerii pentru trac și ieșirea din rol. Unelte noi în `gdo.ts`: nota de trac 0–10 înainte și după, ghidul de respirație 4 + 6 secunde cu vibrație, marcarea schimbărilor din muzică și gândul personajului pe fiecare, trei înregistrări (primul, al treilea și al doilea cerc) cu ascultare și alegere, textul libretului (`solfegius.scena.libret`), ecranul negru cu începutul versului și recapitulările în zilele 1, 3, 7, 14, 30, scara de 8 trepte cu treapta propusă, gândul care sperie lângă varianta realistă, diferențele dintre tine și personaj. Logica fără DOM e în `gcheck.ts` (testată).

### Din carte: valul 2 (v0.6.0)

Șase exerciții ghidate noi, din capitole care nu aveau niciunul. Stau între primele 12 din carte și cele din cercetare, deci „Începe aici” are acum 18 din carte și 6 din cercetare. Fiecare are unealta lui (`src/scena/ui/gdo2.ts`, verificările în `src/scena/gcheck2.ts`):

| Exercițiu | Din carte | Unealta |
| :-- | :-- | :-- |
| Imaginația: din privitor devii participant | P1-IV-14, cap. IV | `lens`: în care dintre cele trei feluri ai putut face ceva; ține minte de câte ori ai ajuns „înăuntru” |
| Linia neîntreruptă | P1-XIII-02, cap. XIII | `line-a`, `line-b`: microfonul desenează fraza, numără opririle de peste 0,25 s și compară varianta separată cu cea legată |
| Supratema | P1-XV-01, cap. XV | `super`: respinge stările, cere un verb; `serve`: bucățile (din „Bucăți și sarcini”) care duc sau nu spre supratemă |
| Mercurul | P2-IV-05, Plastica | `flow`: picătura trece prin cinci încheieturi, 8 secunde pe drum; numeri întreruperile și compari cu data trecută |
| Vocalele | P2-V-06, Dicțiunea și canto | `vowels`: aceeași notă pe a, e, i, o, u; arată vocala care coboară cu peste 15 cenți sau slăbește cu peste 4 dB |
| Perspectiva | P2-VII-02, cap. VII | `dose`: cât dai în fiecare bucată, de la 1 la 5; cere un singur vârf, care să nu fie prima bucată |

Uneltele cu microfon folosesc același detector ca antrenorul de voce (`src/voce/live.ts`). Nu sunt poze noi: pașii refolosesc pozele existente. Clipurile de voce pentru cei 37 de pași noi se generează cu `media.yml` (aproximativ 3.200 de caractere ElevenLabs).

Vocalele și linia sunt legate și din tab-ul Voce, la „Din carte, pentru voce”. Teste: `tests/carte2.test.ts` și `tests/e2e/carte.mjs`.
