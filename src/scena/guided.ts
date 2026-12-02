// „Începe aici”: exerciții din carte desfăcute pentru începători în pași concreți.
// Fiecare pas: ce faci (citit și cu voce), de ce îl faci, o ilustrație și cât timp. sec = 0 înseamnă „cât ai nevoie”.

export const ARTS = [
  'stand', 'sit', 'fist', 'release', 'shoulders', 'breath', 'scan', 'walk', 'push', 'calc', 'think', 'dot',
  'circle-s', 'circle-m', 'circle-l', 'papers', 'mime', 'door', 'barricade', 'note', 'film', 'speak', 'memory',
  'pair', 'score', 'metro', 'bag', 'write',
] as const;
export type ArtName = (typeof ARTS)[number];

/** Unelte interactive în pași: ce poate măsura aplicația, peste ce cere cartea. */
export const DO_KINDS = [
  'tension', 'ease-effort', 'ease-free', 'returns', 'count5', 'watch-real', 'watch-mime', 'verbs', 'key', 'guess',
  'trac-before', 'trac-after', 'pacer', 'marks', 'thoughts', 'rec-1', 'rec-2', 'rec-3', 'compare',
  'lib-text', 'lib-quiz', 'lib-plan', 'ladder', 'fear', 'diffs',
  // al doilea val din carte
  'lens', 'line-a', 'line-b', 'super', 'serve', 'flow', 'vowels', 'dose',
] as const;
export type DoKind = (typeof DO_KINDS)[number];

export interface GStep {
  say: string;
  sec: number;
  art: ArtName;
  /** de ce faci pasul și ce urmărești în el, pe înțelesul unui începător */
  why: string;
  tip?: string;
  /** poză proprie pentru pas, când desenul comun nu arată destul (de exemplu privirea pentru fiecare gând) */
  pic?: string;
  /** unealta interactivă din pas: măsori, bifezi sau notezi ce ai făcut */
  do?: DoKind;
  /** metronom în timpul pasului */
  bpm?: number;
}

export interface Guided {
  id: string;
  title: string;
  /** exercițiul din carte pe care îl desface; lipsește la exercițiile din cercetare */
  ex?: string;
  /** sursa exercițiilor din cercetare (docs/CERCETARE.md) */
  src?: string;
  why: string;
  /** „Acest exercițiu te ajută:” și lista, fiecare rând începe cu „să” */
  helps: string[];
  /** ce antrenezi: elementul din carte, spus simplu */
  skill: string;
  /** la ce îți folosește pe scenă, ca artist liric */
  stage: string;
  /** cum știi că exercițiul a mers */
  sign: string;
  need: string;
  avoid: string;
  steps: GStep[];
  ask: string[];
}

export const GUIDED: Guided[] = [
  {
    id: 'corp-liber', ex: 'P1-VI-02', title: 'Corpul liber: controlorul muscular',
    why: 'Încordarea în plus îți blochează vocea și gândul. Înveți să o găsești și să o lași, oriunde ai fi.',
    helps: [
      'să cânți fără încordare în gât, maxilar și umeri, deci cu o voce mai liberă și mai rotundă;',
      'să observi singur, pe loc, unde se strâng mușchii când apare tracul;',
      'să te destinzi în câteva secunde, discret, chiar în mijlocul scenei;',
      'să stai drept cu minimum de efort: postură bună fără încordare în plus.',
    ],
    skill: 'Controlorul muscular: un „paznic” interior care observă singur unde se strâng mușchii fără rost și le dă drumul.',
    stage: 'Înainte de o frază grea sau când vine emoția, maxilarul, gâtul și umerii se strâng și vocea se îngustează. Cu controlorul pornit le simți și le lași în câteva secunde, fără să se vadă din sală.',
    sign: 'Respiri mai jos și mai liniștit, maxilarul e moale, iar umerii coboară singuri când îi verifici.',
    need: 'Un scaun și doi pași liberi în jur.',
    avoid: 'Nu te prăbuși. Păstrezi doar încordarea de care ai nevoie ca să stai drept.',
    steps: [
      { art: 'stand', sec: 20, say: 'Stai în picioare, cu tălpile la lățimea umerilor. Brațele atârnă liber pe lângă corp.', why: 'Pornești dintr-o poziție neutră. Ea e reperul cu care compari tot ce urmează.' },
      { art: 'fist', sec: 8, say: 'Strânge tare pumnul drept. Ține strâns.', why: 'Exagerezi încordarea ca s-o recunoști ușor. Când știi cum se simte tare, o prinzi și când e mică.', tip: 'Simte încordarea cum urcă până în cot.' },
      { art: 'release', sec: 12, say: 'Dă drumul încet. Observă cum mâna se înmoaie și se încălzește.', why: 'Înveți drumul invers: cum se simte un mușchi care se eliberează. Căldura și greutatea din mână sunt semnul.' },
      { art: 'shoulders', sec: 8, say: 'Ridică umerii spre urechi. Ține.', why: 'La cântăreți, tracul se adună întâi în umeri. Îi încordezi conștient ca să le simți locul.' },
      { art: 'breath', sec: 12, say: 'Lasă umerii să cadă și expiră lung pe gură.', why: 'Expirația lungă ajută mușchii să se lase. Pe scenă folosești aceeași legătură: expiri și cobori umerii.' },
      { art: 'scan', sec: 40, do: 'tension', say: 'Plimbă atenția de sus în jos: frunte, maxilar, gât, umeri, burtă, genunchi. Unde găsești încordare, las-o.', why: 'Acesta e controlorul muscular propriu-zis: treci prin corp ca un scanner și repari ce găsești. Pe scenă îl faci în câteva secunde.', tip: 'Maxilarul și umerii sunt locurile unde se ascunde cel mai des.' },
      { art: 'sit', sec: 30, say: 'Așază-te pe scaun. Păstrează doar mușchii care te țin drept. Restul, liberi.', why: 'Verifici că poți fi liber și într-o poziție nouă. Destins nu înseamnă moale: păstrezi exact cât te ține drept.' },
      { art: 'walk', sec: 40, say: 'Ridică-te și mergi prin cameră. La fiecare câțiva pași, verifică umerii și maxilarul.', why: 'Pe scenă te miști, deci controlorul trebuie să lucreze și în mers, nu doar când stai.' },
    ],
    ask: ['Ai găsit cel puțin o încordare de care nu știai?', 'Ai lăsat-o fără să te prăbușești?', 'Ai păstrat controlul și în mers?'],
  },
  {
    id: 'pianul', ex: 'P1-VI-01', title: 'Pianul și mintea încordată',
    why: 'Simți pe pielea ta că un corp încordat nu mai poate gândi. De aceea destinderea vine înaintea oricărui rol.',
    helps: [
      'să înțelegi din corp, nu din teorie, de ce încordarea blochează gândul și vocea;',
      'să recunoști clipa în care forțezi o notă, ca să poți da drumul la timp;',
      'să-ți păstrezi memoria și atenția libere în momentele grele ale rolului;',
      'să găsești sunetul liber, fără efort în plus, ca reper pentru toate repetițiile.',
    ],
    skill: 'Legătura dintre încordare și gând: un corp încordat blochează atenția, memoria și vocea.',
    stage: 'Explică de ce, când forțezi o notă sau te crispezi de emoție, uiți textul și nu mai auzi orchestra. Destinderea vine înaintea oricărui rol.',
    sign: 'Calculul și nota au ieșit vizibil mai ușor cu corpul liber decât în efort.',
    need: 'Un perete solid.',
    avoid: 'Împinge moderat și nu-ți ține respirația. Dacă ai probleme de spate, sari peste efort.',
    steps: [
      { art: 'push', sec: 12, say: 'Pune palmele pe perete și împinge tare, ca și cum ai muta un pian.', why: 'Creezi o încordare mare, ca aceea dintr-un trac puternic. Ai nevoie de ea ca să compari.' },
      { art: 'calc', sec: 15, do: 'ease-effort', say: 'Împinge în continuare și calculează în minte: șaptesprezece ori trei.', why: 'Pui gândul la lucru în timpul încordării. Vei observa că mintea se blochează sau merge greu.' },
      { art: 'breath', sec: 10, say: 'Dă drumul. Respiră liniștit.', why: 'Scoți încordarea și pornești corpul de la zero înainte de a doua probă.' },
      { art: 'calc', sec: 12, do: 'ease-free', say: 'Acum, cu corpul liber, calculează din nou: șaptesprezece ori trei.', why: 'Același calcul, alt corp. Diferența pe care o simți e lecția exercițiului.', tip: 'Răspunsul e 51. A fost mai ușor?' },
      { art: 'push', sec: 10, pic: 'push-sing', say: 'Împinge din nou în perete și cântă o notă comodă, pe vocala a.', why: 'Acum încerci vocea în încordare: auzi cum nota devine strânsă și scurtă.' },
      { art: 'speak', sec: 12, say: 'Dă drumul și cântă aceeași notă cu corpul liber. Ascultă diferența.', why: 'Aceeași notă fără efort în plus. Acesta e sunetul pe care îl cauți pe scenă.', tip: 'Vocea liberă sună mai rotund și ține mai mult.' },
      { art: 'stand', sec: 20, say: 'Compară cele două momente. În efort gândul se bloca. Pe scenă se întâmplă la fel când forțezi.', why: 'Pui în cuvinte ce ai simțit, ca să recunoști data viitoare momentul în care forțezi.' },
    ],
    ask: ['Ai simțit cum se blochează gândul în timp ce împingeai?', 'Ți-a fost mai ușor să gândești cu corpul liber?'],
  },
  {
    id: 'punct-luminos', ex: 'P1-V-05', title: 'Punctul luminos',
    why: 'Atenția scenică începe cu un singur obiect. Când ai un punct clar, privirile din sală nu te mai trag.',
    helps: [
      'să-ți ții atenția pe un singur obiect, fără să te lași tras de sală sau de lumini;',
      'să-ți aduci repede atenția înapoi când fuge, fără panică;',
      'să te liniștești înainte de intrare cu un singur punct de concentrare;',
      'să privești relaxat, fără ochi holbați, lucru care se vede și din sală.',
    ],
    skill: 'Obiectul atenției: îți ții atenția pe un singur lucru ales de tine, fără să te încordezi.',
    stage: 'Sala întunecată, luminile și privirile publicului îți fură atenția. Când ai un punct clar pe care lucrezi, sala nu te mai trage.',
    sign: 'Ai stat tot mai mult pe punct și te-ai întors la el fără să te enervezi.',
    need: 'O cameră în care poți stinge lumina. Ecranul telefonului devine punctul luminos.',
    avoid: 'Nu holba ochii. Privești relaxat, ca la o lumânare.',
    steps: [
      { art: 'stand', sec: 15, say: 'Stinge lumina în cameră și așază telefonul în fața ta, la nivelul ochilor.', why: 'Refaci condiția din carte: în întuneric, un singur punct luminos atrage atenția de la sine.' },
      { art: 'dot', sec: 40, say: 'Privește punctul luminos de pe ecran. Pentru tine există doar el.', why: 'Antrenezi atenția pe un singur obiect. Tot restul devine fundal, ca sala când ești pe scenă.' },
      { art: 'dot', sec: 30, say: 'Observă-l în detaliu: marginea, strălucirea, cum crește și scade.', why: 'Atenția rămâne vie doar dacă descoperi ceva. Detaliile îi dau de lucru și nu o lasă să fugă.' },
      { art: 'dot', sec: 40, do: 'returns', say: 'Când gândul fuge, observă unde a fugit, apoi întoarce-te la punct.', why: 'Partea cea mai importantă e întoarcerea. Pe scenă atenția fuge mereu; contează cât de repede o aduci înapoi.', tip: 'Revenirea e exercițiul, nu greșeala.' },
      { art: 'write', sec: 20, say: 'Aprinde lumina. Cât de liniștit erai când aveai un singur obiect al atenției?', why: 'Legi liniștea de un singur obiect al atenției, ca s-o poți chema și pe scenă.' },
    ],
    ask: ['Ai putut ține privirea pe punct fără să te încordezi?', 'Te-ai întors la punct de fiecare dată când a fugit gândul?'],
  },
  {
    id: 'cercuri', ex: 'P1-V-11', title: 'Cercurile atenției',
    why: 'Când te pierzi pe scenă, strângi cercul: atenția pe ce e aproape. Apoi îl lărgești din nou, pas cu pas.',
    helps: [
      'să ai o salvare când te pierzi pe scenă: strângi atenția pe ce e aproape;',
      'să treci controlat de la partener la toată scena, fără să te împrăștii;',
      'să fii „singur în public”: concentrat în scenă, chiar dacă te privesc sute de oameni;',
      'să-ți porți atenția cu tine în mișcare, ca pe un reflector.',
    ],
    skill: 'Cercurile atenției: mic, mijlociu și mare. Alegi cât spațiu cuprinzi cu atenția.',
    stage: 'Când te sperii sau te pierzi pe scenă, strângi cercul pe partener sau pe un obiect apropiat și îți revii. Apoi îl lărgești spre toată scena. Stanislavski îi spune „singurătate în public”.',
    sign: 'Te-ai liniștit când ai strâns cercul și ai putut ține atenția vie și în cercul mare.',
    need: 'O masă și un scaun, într-o cameră obișnuită.',
    avoid: 'Nu sări direct la cercul mare. Lărgești doar cât poți ține atenția vie.',
    steps: [
      { art: 'circle-s', sec: 40, say: 'Cercul mic: doar mâinile tale și masa. Observă textura, culoarea, temperatura.', why: 'Cercul mic e cel mai ușor de ținut și cel mai liniștitor. E refugiul tău.' },
      { art: 'circle-m', sec: 40, do: 'count5', say: 'Cercul mijlociu: tot ce e la doi pași de tine. Numește în gând cinci obiecte.', why: 'Lărgești atenția fără s-o pierzi. Când numești obiectele, atenția rămâne concretă.' },
      { art: 'circle-l', sec: 40, say: 'Cercul mare: toată camera. Ușa, fereastra, colțurile, sunetele de afară.', why: 'Cercul mare e cel mai greu, pentru că atenția se împrăștie. Aici îți simți limita de acum.' },
      { art: 'circle-s', sec: 30, say: 'Înapoi în cercul mic. Simte cum te liniștești când cercul se strânge.', why: 'Exersezi salvarea: când te pierzi, revii în cercul mic și te liniștești.' },
      { art: 'walk', sec: 40, say: 'Ridică-te și mergi. Cercul mic merge cu tine, ca un cerc de lumină în jurul corpului.', why: 'Pe scenă te miști, iar cercul trebuie să meargă cu tine, ca un reflector care te urmărește.' },
    ],
    ask: ['Ai simțit diferența dintre cercul mic și cel mare?', 'Când te-ai pierdut, ai știut să strângi cercul?'],
  },
  {
    id: 'banii', ex: 'P1-VIII-06', title: 'Numărarea banilor, real apoi imaginar',
    why: 'Adevărul pe scenă vine din acțiuni mici și exacte. Faci întâi cu obiecte reale, apoi refaci fiecare detaliu fără ele.',
    helps: [
      'să lucrezi credibil cu obiecte imaginare sau de recuzită: scrisori, pahare, flori;',
      'să împarți orice acțiune în pași mici și logici, pe care publicul îi crede;',
      'să-ți antrenezi memoria mâinilor: greutatea, forma și ordinea gesturilor;',
      'să-ți dai seama ce detalii sari când te grăbești sau ai emoții.',
    ],
    skill: 'Acțiunea fizică adevărată și memoria gesturilor: orice acțiune e făcută din pași mici, logici, într-o ordine.',
    stage: 'Pe scenă folosești des obiecte imaginare sau de recuzită: o scrisoare, un pahar, un portret. Publicul te crede doar dacă mâinile tale știu greutatea, forma și ordinea gesturilor.',
    sign: 'Varianta fără foi a avut același ritm, aceleași pauze și aceleași detalii ca varianta reală.',
    need: 'Câteva foi de hârtie sau bancnote, prinse cu un elastic.',
    avoid: 'Nu sări peste detalii ca să termini repede. Detaliul e tot exercițiul.',
    steps: [
      { art: 'papers', sec: 0, do: 'watch-real', say: 'Ia teancul real. Scoate elasticul, netezește foile și numără-le una câte una.', why: 'Faci acțiunea pe bune ca să afli toți pașii mici din care e făcută. Ei sunt partitura pe care o vei repeta.' },
      { art: 'think', sec: 20, say: 'Ține minte cât cântăresc, cum se îndoaie și unde ții degetul mare.', why: 'Fixezi senzațiile: greutatea, textura, poziția degetelor. Fără ele, mima devine generală și falsă.' },
      { art: 'mime', sec: 0, do: 'watch-mime', say: 'Pune foile deoparte. Refă totul cu mâinile goale, în același ritm, detaliu cu detaliu.', why: 'Acum lucrezi ca pe scenă, cu un obiect imaginar. Te sprijini pe memoria mâinilor, nu pe o imagine vagă.' },
      { art: 'mime', sec: 45, say: 'Mai fă o dată, mai încet. Unde ai sărit un detaliu?', why: 'Încetinirea arată golurile. Fiecare detaliu sărit e un loc unde publicul nu te-ar crede.', tip: 'Elasticul și netezirea sunt detaliile uitate cel mai des.' },
    ],
    ask: ['Ai refăcut elasticul și netezirea, nu doar numărarea?', 'Mâinile au păstrat greutatea și forma foilor?'],
  },
  {
    id: 'daca', ex: 'P1-III-11', title: '„Dacă” magic: cineva e după ușă',
    why: '„Dacă” nu te obligă să crezi. Te întreabă ce ai face tu. Răspunsul e o acțiune, nu o emoție jucată.',
    helps: [
      'să intri în situația personajului prin acțiune, nu prin grimase sau emoție jucată;',
      'să-ți pornești imaginația pe loc, cu o singură întrebare: ce aș face eu dacă…?',
      'să lași emoția să vină singură din ce faci, ca să fie adevărată;',
      'să schimbi complet sensul unei scene schimbând o singură presupunere.',
    ],
    skill: '„Dacă” magic: întrebarea „ce aș face eu dacă…?”, care te mută din „joc” în acțiune reală.',
    stage: 'În loc să cânți „frica” sau „bucuria” personajului, te întrebi ce ai face tu în situația lui și faci acel lucru. Emoția vine din acțiune, nu din grimase.',
    sign: 'Ai făcut acțiuni concrete, iar starea s-a schimbat singură când ai schimbat „dacă”.',
    need: 'O cameră cu o ușă.',
    avoid: 'Nu juca frica pe față. Fă ce ai face cu adevărat și lasă emoția să vină singură.',
    steps: [
      { art: 'door', sec: 20, say: 'Stai lângă ușă. E camera ta, e seară și ești singur.', why: 'Pornești din realitate: camera ta, ora ta. „Dacă” prinde cel mai bine pe ceva adevărat.' },
      { art: 'think', sec: 20, say: 'Acum: dacă după ușa asta ar fi cineva periculos, ce ai face? Primul lucru concret.', why: 'Nu te întreb ce simți, ci ce faci. Întrebarea „ce aș face?” trezește imediat atenția și corpul.' },
      { art: 'barricade', sec: 45, say: 'Fă acțiunea: încuie, pune scaunul în dreptul ușii, stinge lumina. Fă, nu juca.', why: 'Acțiunea concretă e motorul. Faci pe bune, iar corpul crede situația înaintea minții.' },
      { art: 'think', sec: 20, say: 'Schimbă „dacă”: după ușă e un prieten pe care nu l-ai văzut de ani de zile.', why: 'Aceeași cameră, alt „dacă”. Observi cum o singură presupunere schimbă tot sensul.' },
      { art: 'door', sec: 40, pic: 'door-friend', say: 'Fă acțiunea potrivită: cum te apropii de ușă, cum o deschizi.', why: 'Verifici că și bucuria vine tot din acțiune: cum te apropii, cum deschizi, nu un zâmbet pus pe față.' },
      { art: 'write', sec: 20, say: 'Observă: emoția a venit din acțiune, fără să o forțezi?', why: 'Îți fixezi regula de bază: acțiunea cheamă emoția, nu invers.' },
    ],
    ask: ['Ai făcut acțiuni concrete, nu ai jucat frica?', 'S-a schimbat totul când s-a schimbat „dacă”?'],
  },
  {
    id: 'situatii', ex: 'P1-III-16', title: 'Situațiile propuse: cine, unde, când, de ce',
    why: 'Orice acțiune are sens doar în situația ei. Construiești situația pas cu pas, apoi o simți în cea mai simplă acțiune.',
    helps: [
      'să știi mereu cine ești, unde, când și ce vrei, în orice arie sau scenă;',
      'să intri pe scenă „din viață”, cu ce s-a întâmplat chiar înainte, nu de la zero;',
      'să umpli preludiile, pauzele și interludiile cu acțiuni care au sens;',
      'să vezi cum o singură schimbare de situație schimbă ritmul și gesturile.',
    ],
    skill: 'Situațiile propuse: tot ce dă sens unei acțiuni, adică cine ești, unde, când, ce s-a întâmplat înainte și ce vrei.',
    stage: 'Orice arie are o situație: cine cântă, cui, unde, după ce întâmplare. Când o ai clară, știi ce faci în preludiu, în pauze și între fraze.',
    sign: 'Aceeași acțiune simplă a arătat altfel când ai schimbat un singur lucru din situație.',
    need: 'Telefonul pentru notițe și ceva de căutat într-o geantă.',
    avoid: 'Nu inventa o poveste lungă. Patru răspunsuri concrete ajung.',
    steps: [
      { art: 'note', sec: 40, say: 'Alege cine ești, unde și la ce oră. De exemplu: student, pe peronul gării, la miezul nopții.', why: 'Construiești temelia: cine ești, un loc și un moment concret. Fără ele, acțiunea plutește în gol.' },
      { art: 'note', sec: 30, say: 'Ce s-a întâmplat chiar înainte? De exemplu: ai pierdut ultimul tren.', why: 'Ce s-a întâmplat înainte îți dă starea cu care intri. Pe scenă nu începi niciodată de la zero.' },
      { art: 'note', sec: 30, say: 'Ce vrei acum, într-un verb? De exemplu: vreau să ajung acasă înainte de dimineață.', why: 'Dorința îți dă direcția. Un verb îți spune ce să faci; o stare nu îți spune nimic.' },
      { art: 'bag', sec: 60, say: 'Fă o acțiune simplă în această situație: caută ceva în geantă, verifică telefonul, privește în jur.', why: 'Pui situația în corp. Cele mai mici acțiuni arată dacă situația e vie sau doar gândită.' },
      { art: 'bag', sec: 45, say: 'Schimbă un singur lucru: e ziua, în amiaza mare. Refă aceeași acțiune. Ce s-a schimbat?', why: 'Schimbi un singur lucru și observi cum se schimbă ritmul, privirea și grija gesturilor.' },
    ],
    ask: ['Ai avut răspunsuri concrete la cine, unde, când și de ce?', 'S-a schimbat acțiunea când s-a schimbat situația?'],
  },
  {
    id: 'viziuni', ex: 'P2-VI-01', title: 'Filmul interior: vezi ce spui',
    why: 'Cuvântul spus fără imagine e gol. Când vezi ce spui, publicul vede și el.',
    helps: [
      'să spui și să cânți textul văzând imagini, ca vorbele să nu sune goale;',
      'să schimbi firesc culoarea vocii de la un cuvânt la altul;',
      'să faci publicul să „vadă” ce spui;',
      'să înveți mai repede textul unei arii noi, legând fiecare cuvânt de o imagine.',
    ],
    skill: 'Viziunile interioare, „filmul” din mintea ta: pentru fiecare cuvânt important vezi o imagine concretă.',
    stage: 'Textul ariei prinde viață când vezi ce spui. Culoarea vocii, accentele și privirea se schimbă singure, iar publicul „vede” și el.',
    sign: 'Cuvintele au sunat diferit unul de altul, pentru că fiecare avea imaginea lui.',
    need: 'Un loc liniștit și textul ariei tale.',
    avoid: 'Nu căuta imaginea perfectă. Prima imagine concretă e bună.',
    steps: [
      { art: 'film', sec: 25, say: 'Închide ochii. Spune în gând: nor. Vezi un nor anume: culoarea, forma, unde e pe cer.', why: 'Începi cu un cuvânt ușor. Antrenezi reflexul: un cuvânt înseamnă o imagine, nu o definiție.' },
      { art: 'film', sec: 25, say: 'Acum: război. O imagine concretă, nu ideea de război.', why: 'Un cuvânt abstract te tentează să rămâi la idee. Îl obligi să devină o imagine anume.' },
      { art: 'film', sec: 25, say: 'Acum: liliac. Floarea, mirosul, locul unde crește.', why: 'Adaugi și alte simțuri, ca mirosul și locul. Cu cât imaginea e mai bogată, cu atât cuvântul sună mai plin.' },
      { art: 'speak', sec: 40, say: 'Deschide ochii și spune cele trei cuvinte cu voce tare, rar, văzând imaginile.', why: 'Legi imaginea de voce. Ascultă cum fiecare cuvânt capătă altă culoare.' },
      { art: 'speak', sec: 60, say: 'Ia primul vers din aria ta. Pentru fiecare cuvânt important, vezi o imagine, apoi spune versul.', why: 'Aplici direct pe repertoriu. Așa lucrezi de acum orice text nou.' },
    ],
    ask: ['Ai văzut o imagine concretă pentru fiecare cuvânt?', 'S-a schimbat felul în care ai spus cuvântul?'],
  },
  {
    id: 'memorie', ex: 'P1-IX-02', title: 'Memoria simțurilor',
    why: 'Emoția nu se comandă. O chemi prin detalii ale simțurilor: lumină, miros, sunet, atingere.',
    helps: [
      'să chemi o emoție reală, ca tandrețea, dorul sau bucuria, fără s-o forțezi sau s-o mimezi;',
      'să-ți faci „chei” de simț pe care le folosești într-o secundă, înainte de frază;',
      'să-ți asculți corpul: respirația și fața îți arată când emoția e adevărată;',
      'să lucrezi în siguranță, cu amintiri plăcute, nu cu răni.',
    ],
    skill: 'Memoria emoțională prin simțuri: emoția nu se comandă, dar o chemi prin detaliile concrete ale unei amintiri.',
    stage: 'Când o arie cere tandrețe sau dor și nu le simți pe loc, folosești un detaliu de simț ca momeală pentru emoție, în loc să o mimezi.',
    sign: 'Corpul a răspuns singur: respirația, fața sau mâinile s-au schimbat fără să forțezi.',
    need: 'Un scaun comod și cinci minute fără grabă.',
    avoid: 'Alege o amintire plăcută. Nu lucra singur cu amintiri dureroase.',
    steps: [
      { art: 'sit', sec: 20, say: 'Stai comod. Alege o amintire plăcută și concretă: o zi de vară, o masă în familie.', why: 'O amintire plăcută și precisă e sigură și ușor de readus. Când stai comod, atenția se întoarce spre interior.' },
      { art: 'memory', sec: 30, say: 'Ce vedeai? Lumina, culorile, locul în care stăteai.', why: 'Pornești de la văz, simțul cel mai ușor. Detaliile vizuale te duc înapoi în acel loc.' },
      { art: 'memory', sec: 30, say: 'Ce auzeai? Ce miros era în aer?', why: 'Sunetul și mai ales mirosul trezesc amintirea mai puternic decât orice idee.' },
      { art: 'memory', sec: 30, say: 'Ce simțea pielea: soarele, vântul, o mână?', why: 'Atingerea leagă amintirea de corp. Aici începe de obicei să apară emoția.' },
      { art: 'breath', sec: 30, say: 'Observă corpul acum: respirația, fața, mâinile. Nu forța nimic, doar observă.', why: 'Doar observi ce s-a schimbat. Dacă forțezi, emoția devine jucată.' },
      { art: 'write', sec: 30, do: 'key', say: 'Reține un singur detaliu care a adus amintirea cel mai puternic. Pe el îl folosești pe scenă.', why: 'Un singur detaliu e cheia pe care o iei pe scenă. Îl chemi într-o secundă, înainte de frază.' },
    ],
    ask: ['Ai găsit detalii concrete pentru cel puțin două simțuri?', 'A răspuns corpul fără să forțezi?'],
  },
  {
    id: 'comunicare', ex: 'P1-X-05', title: 'Comunicarea fără cuvinte',
    why: 'Înainte de text, comunici cu privirea și cu gândul. Partenerul simte ce vrei de la el, chiar în tăcere.',
    helps: [
      'să păstrezi legătura cu partenerul în duete și în pauzele dintre fraze;',
      'să transmiți intenția prin privire și atenție, fără gesturi în plus;',
      'să schimbi gândul și să se vadă în ochi, nu în grimase;',
      'să cânți cuiva, nu doar lângă cineva.',
    ],
    skill: 'Comunicarea și „iradierea”: transmiți un gând partenerului prin privire și atenție, fără cuvinte și fără gesturi.',
    stage: 'În duete și în pauzele dintre fraze, legătura cu partenerul trebuie să continue. Dacă se rupe, publicul vede doi oameni care cântă alături, nu unul către celălalt.',
    sign: 'Privirea s-a schimbat când s-a schimbat gândul, iar partenerul a ghicit măcar un gând.',
    need: 'Un partener sau fotografia unei persoane dragi.',
    avoid: 'Fără grimase sau gesturi. Doar gândul și privirea lucrează.',
    steps: [
      { art: 'pair', sec: 20, say: 'Așază-te în fața partenerului sau a fotografiei. Privește ochii.', why: 'Stabilești contactul. Fără el nu ai pe cine să influențezi.' },
      { art: 'pair', sec: 30, pic: 'pair-vino', say: 'Transmite în gând, fără gesturi: vino lângă mine.', why: 'O dorință simplă, adresată cuiva. Privirea se umple singură când știi ce vrei de la celălalt.' },
      { art: 'pair', sec: 30, pic: 'pair-pleaca', say: 'Schimbă gândul: pleacă. Același chip, alt gând.', why: 'Un gând opus, pe același chip. Observi cum se schimbă privirea fără să schimbi fața.' },
      { art: 'pair', sec: 30, pic: 'pair-iarta', say: 'Acum: iartă-mă.', why: 'Un gând mai fin și mai vulnerabil. Antrenezi nuanța, nu doar contrastul.' },
      { art: 'write', sec: 30, do: 'guess', say: 'Partenerul ghicește care gând a fost primul. Singur, observă când ai simțit că gândul ajunge.', why: 'Verificarea arată dacă gândul a ajuns. Comunicarea adevărată înseamnă că celălalt primește ceva.' },
    ],
    ask: ['Ai transmis fără grimase și fără gesturi?', 'S-a schimbat privirea când s-a schimbat gândul?'],
  },
  {
    id: 'bucati', ex: 'P1-VII-01', title: 'Bucăți și sarcini pe aria ta',
    why: 'Un rol mare se joacă pe bucăți mici. Fiecare bucată are un verb: ce vrea personajul acolo.',
    helps: [
      'să nu te pierzi într-o arie lungă, pentru că o împarți în bucăți clare;',
      'să știi ce vrei în fiecare bucată, cu un verb pe care îl poți juca;',
      'să schimbi culoarea vocii, privirea și tempo-ul acolo unde se schimbă ținta;',
      'să ai o hartă a rolului pentru repetiții, pentru dirijor și pentru regizor.',
    ],
    skill: 'Bucăți și sarcini: împarți rolul în bucăți după ce vrea personajul și dai fiecăreia un verb.',
    stage: 'O arie lungă nu se mai cântă „la grămadă”. Fiecare bucată are o țintă clară, iar schimbarea țintei schimbă culoarea vocii și privirea.',
    sign: 'Fiecare bucată are verbul ei, iar când treci la următoarea simți clar schimbarea.',
    need: 'Textul ariei tale și un creion.',
    avoid: 'Nu scrie stări, ca „trist”. Scrie verbe, ca „vreau să conving”.',
    steps: [
      { art: 'score', sec: 60, say: 'Citește textul ariei. Împarte-l în trei bucăți: unde se schimbă ce vrea personajul.', why: 'Găsești structura. O bucată nouă începe acolo unde personajul vrea altceva.' },
      { art: 'score', sec: 60, do: 'verbs', say: 'Pentru fiecare bucată scrie un verb. De exemplu: vreau să conving, vreau să ascund, vreau să cer iertare.', why: 'Verbul e sarcina, adică o acțiune pe care o poți face. Nu poți juca „trist”, dar poți să ceri iertare.' },
      { art: 'speak', sec: 60, say: 'Spune textul primei bucăți gândindu-te doar la verbul ei.', why: 'Verifici că verbul te conduce. Textul capătă o direcție, nu doar o stare.' },
      { art: 'speak', sec: 60, say: 'Treci la a doua bucată. Schimbi verbul și se schimbă tot: privirea, tempo-ul, vocea.', why: 'Exersezi trecerea. Pe scenă, aici se vede dacă personajul merge undeva.' },
      { art: 'write', sec: 0, say: 'Notează bucățile și verbele în Partitura rolului, din Scena.', why: 'Fixezi ce ai descoperit, ca să ai la repetiții și să poți schimba conștient.' },
    ],
    ask: ['Ai împărțit aria în bucăți după ce vrea personajul?', 'Ai numit fiecare bucată cu un verb, nu cu o stare?'],
  },
  {
    id: 'tempo', ex: 'P2-VIII-12', title: 'Tempo-ritmul: aceeași acțiune, altă grabă',
    why: 'Aceeași acțiune spune altceva în alt tempo. Tempo-ritmul interior se vede în corp înainte să cânți o notă.',
    helps: [
      'să simți tempo-ritmul interior al personajului, separat de tempo-ul muzicii;',
      'să umpli o muzică fixă cu grabă sau liniște reală, din motiv, nu jucată;',
      'să-ți controlezi respirația și privirea când situația te presează;',
      'să intri pe scenă în tempo-ul potrivit încă de la primul pas.',
    ],
    skill: 'Tempo-ritmul: viteza și ritmul interior al acțiunii, care se văd în corp înainte de orice notă.',
    stage: 'Același preludiu înseamnă altceva dacă personajul are tot timpul sau abia așteaptă. Tempo-ritmul interior îți dă intrarea și pauzele, chiar pe o muzică fixă.',
    sign: 'Graba a venit din motiv: respirația și privirea s-au schimbat, nu doar viteza mâinilor.',
    need: 'O geantă și câteva obiecte de pus în ea.',
    avoid: 'Nu juca graba. Dă-ți un motiv real și lasă motivul să schimbe tempo-ul.',
    steps: [
      { art: 'metro', sec: 40, bpm: 50, say: 'Mergi prin cameră pe metronom: un pas pe fiecare bătaie, lent.', why: 'Simți un tempo dat din afară. E ca muzica: tempo-ul e fix, tu îl umpli.' },
      { art: 'metro', sec: 40, bpm: 100, say: 'Mai repede. Aceeași cameră, alt tempo. Ce se schimbă în corp?', why: 'Același spațiu, alt tempo. Observi cum se schimbă respirația, privirea și starea.' },
      { art: 'bag', sec: 60, say: 'Fă-ți geanta încet. Ai toată ziua la dispoziție.', why: 'Tempo-ritmul interior vine dintr-un motiv: ai timp. Gesturile devin atente și liniștite.' },
      { art: 'bag', sec: 60, pic: 'bag-rush', say: 'Acum trenul pleacă în trei minute. Aceeași geantă. Nu juca graba, fă-o.', why: 'Un motiv nou schimbă tempo-ul din interior. Nu grăbești mâinile, ci te presează situația.' },
      { art: 'write', sec: 20, say: 'Ce s-a schimbat în respirație și în privire?', why: 'Tempo-ritmul adevărat se vede în respirație și în privire. Le observi ca să le recunoști pe scenă.' },
    ],
    ask: ['Ai simțit tempo-ul în tot corpul, nu doar în picioare?', 'Graba a venit din motiv, nu din joc?'],
  },
  // Din cercetare: ce completează cartea pentru artistul liric (docs/CERCETARE.md).
  {
    id: 'privitor', ex: 'P1-IV-14', title: 'Imaginația: din privitor devii participant',
    why: 'Poți să-ți imaginezi o scenă în trei feluri: o privești, te vezi pe tine în ea sau ești înăuntru. Doar din al treilea fel poți acționa. Le încerci pe toate trei, pe locul ariei tale.',
    helps: [
      'să intri în situația ariei, nu doar să te gândești la ea;',
      'să recunoști când „te privești cântând” în loc să fii acolo;',
      'să ai ce face în introducerea orchestrei, înainte de prima notă;',
      'să pornești prima frază dintr-un loc concret, nu din gol.',
    ],
    skill: 'Imaginația activă: treci din spectator al propriei închipuiri în participant. Cartea numește starea aceasta „eu sunt”.',
    stage: 'Înaintea ariei ai câteva măsuri de orchestră. Dacă în ele ești deja în camera, grădina sau strada personajului, prima frază vine de la un om care se află undeva, nu de la un cântăreț care își așteaptă intrarea.',
    sign: 'În al treilea fel nu te mai vezi din afară: vezi ce e în fața ta, iar corpul vrea singur să facă un gest mic.',
    need: 'Un loc liniștit și aria la care lucrezi. Ajunge să știi unde se petrece.',
    avoid: 'Nu forța imagini spectaculoase. Un singur obiect văzut limpede face mai mult decât un decor întreg în ceață.',
    steps: [
      { art: 'sit', sec: 20, say: 'Așază-te comod. Alege locul în care se petrece aria ta: o cameră, o grădină, o stradă.', why: 'Imaginația are nevoie de o temă precisă. Fără un loc anume, gândul fuge sau adoarme.' },
      { art: 'film', sec: 40, say: 'Închide ochii. Privește locul ca pe un film: îl vezi din afară, de pe scaunul tău.', why: 'Acesta e primul fel, privitorul. E comod, dar ești doar spectator și nu ai nimic de făcut acolo.' },
      { art: 'think', sec: 40, say: 'Acum vezi-te pe tine în film. Privește-te din afară cum stai sau mergi prin locul acela.', why: 'Al doilea fel: te vezi ca pe un actor. Pe scenă seamănă cu a te asculta cântând. Încă nu ești înăuntru.' },
      { art: 'door', sec: 50, say: 'Intră. Nu te mai vezi pe tine: vezi ce e în fața ta, ce e la stânga, pe ce calci.', why: 'Al treilea fel, participantul. Cât vezi locul prin ochii tăi, corpul începe să creadă că e acolo.', tip: 'Dacă imaginea se pierde, întreabă-te: ce e la un pas de mine?' },
      { art: 'mime', sec: 30, say: 'Rămâi înăuntru și fă un singur lucru mic: atinge un obiect, deschide ceva, așază-te.', why: 'Acțiunea e dovada că ai intrat. Privitorul nu poate atinge nimic din film, participantul poate.' },
      { art: 'write', sec: 0, do: 'lens', say: 'În care dintre cele trei feluri ai simțit că poți face ceva? Notează și ce ai făcut acolo.', why: 'Numești diferența ca să o recunoști data viitoare. Aplicația ține minte de câte ori ai ajuns înăuntru.' },
      { art: 'speak', sec: 30, pic: 'sing-start', say: 'Deschide ochii, ridică-te și cântă prima frază din același loc, văzut prin ochii tăi.', why: 'Legi imaginea de sunet. Fraza pornește de la un om aflat undeva, iar asta se vede din sală.' },
    ],
    ask: ['Ai simțit diferența dintre a privi și a fi înăuntru?', 'Ai făcut un gest mic în locul imaginat?', 'Prima frază a pornit din acel loc?'],
  },
  {
    id: 'linie', ex: 'P1-XIII-02', title: 'Linia neîntreruptă: din note faci o frază',
    why: 'Note separate nu fac un cântec. Abia când le legi apare linia, iar cu ea apare și viața frazei. Cânți aceleași cinci note în ambele feluri, iar aplicația îți arată diferența.',
    helps: [
      'să cânți fraze, nu note puse una după alta;',
      'să vezi pe ecran unde ți se rupe linia;',
      'să ții gândul personajului pe toată fraza, nu doar pe notele grele;',
      'să respiri unde cere fraza, nu unde se termină aerul.',
    ],
    skill: 'Linia neîntreruptă: sunetul, atenția și gândul curg fără goluri de la începutul frazei până la sfârșitul ei.',
    stage: 'Legato înseamnă mai mult decât tehnică. Când gândul se oprește între note, se oprește și sunetul. O frază dusă cu un singur gând ține sala atentă până la ultima silabă.',
    sign: 'La a doua variantă aplicația arată sunet aproape continuu și nicio oprire, iar ție ți se pare că ai cântat un singur lucru, nu cinci.',
    need: 'Microfonul telefonului și cinci note comode, de exemplu Do, Re, Mi, Re, Do, pe vocala „a”.',
    avoid: 'Nu împinge aerul ca să legi. Legi cu gândul și cu un flux egal, la un volum comod.',
    steps: [
      { art: 'stand', sec: 20, say: 'Stai drept și liber. Alege cinci note comode, de exemplu Do, Re, Mi, Re, Do, pe vocala a.', why: 'Cu note ușoare, toată atenția rămâne pe legătura dintre ele, nu pe înălțime.' },
      { art: 'note', sec: 0, do: 'line-a', say: 'Pornește microfonul și cântă cele cinci note separat, cu o oprire clară după fiecare.', why: 'Faci intenționat varianta ruptă, ca să ai cu ce compara. Aplicația numără opririle.' },
      { art: 'breath', sec: 20, say: 'Respiră liniștit. Gândește cele cinci note ca pe un singur drum, cu un singur capăt.', why: 'Linia pornește din gând. Dacă gândești cinci lucruri, cânți cinci lucruri.' },
      { art: 'note', sec: 0, do: 'line-b', pic: 'sing-start', say: 'Pornește microfonul și cântă aceleași note legat, dintr-o singură respirație, fără nicio oprire.', why: 'Acum sunetul nu se mai oprește între note. Aplicația pune cele două variante una sub alta.', tip: 'Du gândul spre ultima notă încă de la prima.' },
      { art: 'score', sec: 45, say: 'Ia o frază din aria ta. Spune textul cu un singur gând, apoi cânt-o la fel, până la capăt.', why: 'Muți linia de pe vocaliză pe muzica ta. Gândul dus până la capăt ține și sunetul.' },
      { art: 'think', sec: 30, say: 'Întreabă-te unde s-a rupt linia: la o respirație, la o notă grea sau când a fugit gândul?', why: 'Ruptura are mereu o cauză. Când o știi, știi ce să repeți mâine.' },
    ],
    ask: ['A doua variantă a sunat ca o singură frază?', 'Ai dus gândul până la ultima notă?', 'Știi unde ți se rupe linia în aria ta?'],
  },
  {
    id: 'supratema', ex: 'P1-XV-01', title: 'Supratema: ce vrea personajul în toată aria',
    why: 'Fiecare bucată are verbul ei, dar toate trebuie să ducă undeva. Locul acela e supratema: ce vrea personajul de la început până la sfârșit. O spui cu un verb și verifici dacă bucățile o servesc.',
    helps: [
      'să știi într-o propoziție de ce cânți aria aceasta;',
      'să legi bucățile între ele, ca aria să nu sune a fragmente;',
      'să renunți la gesturile și accentele care nu duc nicăieri;',
      'să ai un reper când te pierzi: te întorci la ce vrei.',
    ],
    skill: 'Supratema și acțiunea de la un capăt la altul: un singur scop mare, spus cu un verb, spre care merg toate sarcinile mici.',
    stage: 'Când știi ce vrea personajul în toată aria, fiecare frază capătă direcție. Publicul nu mai vede bucăți frumoase, vede un om care merge spre ceva.',
    sign: 'Poți spune supratema dintr-o suflare, începe cu „vreau să”, iar cele mai multe bucăți duc spre ea.',
    need: 'Aria la care lucrezi. Te ajută dacă ai făcut deja „Bucăți și sarcini pe aria ta”.',
    avoid: 'Nu alege o stare, de exemplu „vreau să fiu fericită”. O stare nu se poate juca. Alege ceva ce faci cuiva.',
    steps: [
      { art: 'score', sec: 30, say: 'Gândește-te la aria ta de la prima până la ultima frază. Ce vrea personajul în tot acest timp?', why: 'Cauți un singur scop mare. Întrebarea privește toată aria, nu o frază anume.' },
      { art: 'write', sec: 0, do: 'super', say: 'Scrie supratema, începând cu „vreau să”. Folosește un verb pe care îl poți face cuiva.', why: 'Verbul îți dă ceva de făcut. Aplicația te oprește dacă ai scris o stare în loc de o acțiune.', tip: 'Exemple: vreau să-l conving să rămână, vreau să-mi iau rămas bun.' },
      { art: 'think', sec: 30, say: 'Verifică dacă supratema se potrivește cu toată aria sau doar cu o parte. Dacă nu, lărgește-o.', why: 'O supratemă adevărată cuprinde și începutul, și sfârșitul. Altfel e doar sarcina unei bucăți.' },
      { art: 'write', sec: 0, do: 'serve', say: 'Ia bucățile ariei, una câte una. Marchează-le pe cele care duc spre supratemă.', why: 'Așa vezi linia acțiunii. Bucata care trage în altă parte are alt verb sau arată că supratema nu e bună.' },
      { art: 'memory', sec: 30, say: 'Caută ecoul tău: când ai vrut și tu același lucru de la cineva? O singură amintire, pe scurt.', why: 'Supratema prinde viață când o recunoști în tine. Rămâi la ideea autorului și îi adaugi căldura ta.' },
      { art: 'speak', sec: 40, say: 'Spune supratema cu voce tare, apoi cântă prima și ultima frază a ariei cu ea în gând.', why: 'Verifici pe sunet. Dacă începutul și sfârșitul merg spre același scop, aria are un singur drum.' },
    ],
    ask: ['Supratema ta începe cu „vreau să” și e un verb?', 'Cele mai multe bucăți duc spre ea?', 'Ai simțit direcția când ai cântat prima și ultima frază?'],
  },
  {
    id: 'mercur', ex: 'P2-IV-05', title: 'Mercurul: mișcarea care curge',
    why: 'Un gest sacadat arată trac. Un gest care curge arată un om liber. Îți imaginezi o picătură de mercur care trece prin braț, încheietură cu încheietură, iar brațul o urmează.',
    helps: [
      'să ai gesturi line, fără smucituri, chiar și când ai emoții;',
      'să simți fiecare încheietură a brațului, nu brațul dintr-o bucată;',
      'să ridici brațul pe scenă fără să ridici și umărul;',
      'să miști brațul în timp ce cânți fără să strici respirația.',
    ],
    skill: 'Plastica: mișcarea pornește dinăuntru și curge neîntrerupt prin încheieturi, ca o energie care trece prin corp.',
    stage: 'În operă gesturile sunt puține și se văd de departe. Un braț care se ridică lin, cât ține fraza, spune mai mult decât trei gesturi grăbite.',
    sign: 'Brațul se desface fără opriri și fără smucituri, umărul rămâne jos, iar la a doua încercare ai mai puține întreruperi.',
    need: 'Loc cât să întinzi un braț în lateral.',
    avoid: 'Nu ține brațul țeapăn și nu grăbi picătura. Dacă umărul urcă spre ureche, lasă-l jos și reia.',
    steps: [
      { art: 'stand', sec: 20, say: 'Stai drept, cu brațele pe lângă corp. Lasă umerii jos și respiră liniștit.', why: 'Mișcarea lină pornește dintr-un corp liber. Un umăr încordat rupe curgerea încă de la început.' },
      { art: 'release', sec: 30, say: 'Închipuie-ți o picătură de mercur în vârful degetului mijlociu de la mâna dreaptă. Simte-i greutatea.', why: 'Dai atenției un obiect precis de urmărit. Unde merge atenția, merge și mișcarea.' },
      { art: 'scan', sec: 0, do: 'flow', say: 'Pornește mercurul. Picătura urcă de la degete la umăr și coboară înapoi, iar brațul se desface după ea.', why: 'Brațul urmează picătura, încheietură cu încheietură. Apeși de fiecare dată când mișcarea s-a rupt.', tip: 'Fiecare încheietură se mișcă abia când ajunge picătura la ea.' },
      { art: 'stand', sec: 40, say: 'Fă același drum cu brațul stâng, în ritmul tău, fără să te uiți la ecran.', why: 'Verifici că ai învățat mișcarea și nu ai urmat doar ecranul. Brațul mai puțin îndemânatic cere mai multă atenție.' },
      { art: 'shoulders', sec: 20, say: 'Verifică umerii și gâtul. Dacă s-au ridicat în timpul mișcării, lasă-i jos.', why: 'Încordarea se strecoară când ești atent la altceva. Controlul de după o prinde.' },
      { art: 'speak', sec: 40, say: 'Cântă o frază lungă și ridică un braț lin, cât ține fraza. Gestul se termină odată cu sunetul.', why: 'Legi gestul de muzică. Un gest de lungimea frazei arată firesc, iar respirația rămâne liberă.' },
    ],
    ask: ['Ai simțit picătura trecând prin fiecare încheietură?', 'Umărul a rămas jos?', 'Gestul a ținut cât fraza?'],
  },
  {
    id: 'vocale', ex: 'P2-V-06', title: 'Vocalele: aceeași notă, cinci culori',
    why: 'Fiecare vocală are forma și culoarea ei. Dacă una cade sau se stinge, cuvântul se pierde. Ții aceeași notă pe a, e, i, o, u, iar aplicația îți arată care vocală coboară sau slăbește.',
    helps: [
      'să păstrezi nota în același loc când se schimbă vocala;',
      'să afli care vocală îți cade sau îți sună mai slab;',
      'să se înțeleagă textul fără să strici linia vocii;',
      'să dai fiecărei vocale o culoare, nu doar un volum.',
    ],
    skill: 'Dicțiunea cântată: vocalele sunt egale ca susținere și înălțime, dar diferite prin culoare.',
    stage: 'Textul unei arii stă pe vocale. Când „i” se îngustează și „u” se înfundă, sala aude note, dar nu cuvinte. Vocalele egale duc textul până în ultimul rând.',
    sign: 'Aplicația arată diferențe mici între vocale, sub 15 cenți și sub 4 decibeli, iar ție nota ți se pare neschimbată când treci de la una la alta.',
    need: 'Microfonul telefonului, ținut la aceeași distanță tot exercițiul, și o notă comodă din mijlocul vocii.',
    avoid: 'Nu forța vocalele închise ca să sune la fel de tare. Caută-le locul, nu le împinge.',
    steps: [
      { art: 'stand', sec: 20, say: 'Stai drept și liber. Alege o notă comodă din mijlocul vocii și ține telefonul la o palmă de gură.', why: 'O notă ușoară și o distanță fixă fac măsurătoarea corectă. Compari vocalele, nu distanța față de microfon.' },
      { art: 'speak', sec: 30, say: 'Spune rar, fără să cânți: a, e, i, o, u. Simte cum se schimbă gura și limba la fiecare.', why: 'Întâi simți forma fiecărei vocale în vorbire. Cartea cere să cauți forma sonoră a fiecăreia.' },
      { art: 'note', sec: 0, do: 'vowels', pic: 'sing-start', say: 'Pornește microfonul și cântă aceeași notă pe a, e, i, o, u, când îți arată ecranul fiecare vocală.', why: 'Aplicația măsoară înălțimea și tăria fiecărei vocale și ți-o arată pe cea care coboară sau slăbește.', tip: 'Schimbă doar gura. Aerul și nota rămân la fel.' },
      { art: 'breath', sec: 20, say: 'Respiră. Uită-te la vocala cea mai slabă și gândește-o în același loc cu a.', why: 'Corectezi o singură vocală o dată. Așa știi exact ce ai schimbat.' },
      { art: 'speak', sec: 40, say: 'Cântă a pe nota ta în trei feluri: bucuros, îngrijorat, tandru. Schimbi culoarea, nu volumul.', why: 'Aceasta e partea din carte: vocala poartă starea. Culoarea se schimbă prin intenție, nu prin tărie.' },
      { art: 'score', sec: 40, say: 'Ia un vers din aria ta. Cântă-l doar pe vocalele lui, apoi cu toate consoanele.', why: 'Muți vocalele egale în textul tău. Consoanele se așază apoi pe o linie deja făcută.' },
    ],
    ask: ['Nota a rămas pe loc la toate vocalele?', 'Știi care vocală îți cade sau slăbește?', 'Ai schimbat culoarea fără să schimbi volumul?'],
  },
  {
    id: 'perspectiva', ex: 'P2-VII-02', title: 'Perspectiva: nu da tot din prima frază',
    why: 'Personajul nu știe ce urmează, dar tu știi. Dacă dai tot de la început, nu mai ai cu ce crește. Îți desenezi aria pe bucăți și hotărăști cât dai în fiecare.',
    helps: [
      'să ai rezervă de voce și de emoție pentru culminație;',
      'să construiești o creștere pe care sala o simte;',
      'să nu obosești vocea în prima jumătate a ariei;',
      'să știi dinainte unde e vârful și cum ajungi la el.',
    ],
    skill: 'Perspectiva artistului: vezi toată aria dinainte și împarți gradat forța, culoarea și emoția, cât timp personajul trăiește doar clipa.',
    stage: 'O arie cântată de la început la maximum nu mai are unde merge. Cu perspectivă, prima frază lasă loc, iar culminația vine ca un vârf, nu ca o repetare.',
    sign: 'Pe harta ta e un singur vârf, nu în prima bucată, iar după ce cânți îți rămâne și voce, și suflu.',
    need: 'Aria la care lucrezi, împărțită în trei până la cinci bucăți.',
    avoid: 'Nu confunda rezerva cu lipsa de implicare. Ești prezent în toate bucățile, doar mijloacele cresc treptat.',
    steps: [
      { art: 'score', sec: 30, say: 'Parcurge aria în gând, de la prima frază la ultima. Unde e momentul cel mai puternic?', why: 'Întâi găsești vârful. Tot restul se măsoară față de el.' },
      { art: 'write', sec: 0, do: 'dose', say: 'Pentru fiecare bucată a ariei alege cât dai, de la unu la cinci. Privește desenul care iese.', why: 'Vezi aria ca pe o hartă. Aplicația îți spune dacă ai un singur vârf și dacă începutul are rezervă.' },
      { art: 'think', sec: 30, say: 'Personajul nu știe sfârșitul, tu îl știi. Ce păstrezi pentru vârf: forță, culoare sau tempo?', why: 'Desparți ce simte personajul de ce plănuiește artistul. Pe scenă, cele două merg în paralel.' },
      { art: 'speak', sec: 45, say: 'Cântă prima frază la nivelul ales pe hartă, nu mai mult. Simte cât loc îți rămâne.', why: 'Cel mai greu e să începi cu măsură. Exersezi exact fraza în care de obicei dai prea mult.' },
      { art: 'note', sec: 45, say: 'Cântă trecerea spre vârf și vârful. Crește treptat, fără salt brusc.', why: 'Verifici că drumul spre culminație e o pantă, nu o treaptă. Creșterea treptată se simte mai puternic.' },
      { art: 'breath', sec: 20, say: 'Respiră și verifică: ți-a rămas voce și suflu după vârf?', why: 'Rezerva rămasă e semnul că ai dozat bine. Dacă ești golit, coboară începutul cu o treaptă.' },
    ],
    ask: ['Ai un singur vârf pe hartă?', 'Prima frază a lăsat loc de creștere?', 'Ți-a rămas rezervă după vârf?'],
  },
  {
    id: 'respiratie', title: 'Respirația de scenă: 6 pe minut și rutina de 4 minute',
    src: 'respirație de rezonanță (Lehrer și Gevirtz 2014), încălzire semiocluzată (Titze 2006), rutină înainte de scenă',
    why: 'Tracul grăbește respirația și strânge gâtul. O respirație lentă, cu expirația mai lungă, calmează corpul în câteva minute, iar rutina îți dă aceiași pași înainte de fiecare intrare.',
    helps: [
      'să-ți calmezi corpul în câteva minute înainte de o audiție sau de o intrare;',
      'să ai o rutină fixă, aceeași de fiecare dată, care îi spune corpului că urmează scena;',
      'să-ți încălzești vocea ușor, fără să o obosești;',
      'să vezi pe cifre cât îți scade tracul după rutină.',
    ],
    skill: 'Respirația de rezonanță: în jur de 6 respirații pe minut, cu expirația mai lungă decât inspirația, plus o rutină scurtă de pregătire.',
    stage: 'În culise, cu cinci minute înainte de intrare: respiri lent, faci câteva sunete pe „v” sau „m”, îți vezi prima frază și primul gest, apoi intri cu atenția pe partener, nu pe frică.',
    sign: 'Nota de trac a scăzut după rutină, iar umerii și maxilarul sunt mai liberi decât la început.',
    need: 'Un loc unde poți sta liniștit câteva minute.',
    avoid: 'Nu forța aerul și nu-l ține în piept. Dacă amețești, revino la respirația obișnuită.',
    steps: [
      { art: 'stand', sec: 0, do: 'trac-before', say: 'Stai comod, cu tălpile pe podea. Cât de tare e tracul acum, de la 0 la 10?', why: 'Notezi punctul de plecare. La final compari și vezi cât te-a ajutat rutina.' },
      { art: 'sit', sec: 90, do: 'pacer', say: 'Urmărește cercul: inspiri pe nas cât crește, expiri pe gură cât scade. Patru secunde intră, șase ies.', why: 'Expirația mai lungă încetinește pulsul și calmează corpul. În jur de șase respirații pe minut efectul e cel mai mare.', tip: 'Lasă burta și coastele să se miște, nu umerii.' },
      { art: 'breath', sec: 45, pic: 'straw', say: 'Expiră pe un „vvv” lung și ușor, apoi pe un „mmm” cu buzele închise. Fără să împingi.', why: 'Sunetele cu gura aproape închisă încălzesc vocea cu efort mic. Sunt încălzirea cea mai blândă înainte de cântat.', tip: 'Poți folosi și un pai: sufli sunetul prin el.' },
      { art: 'think', sec: 30, pic: 'sing-start', say: 'Închide ochii. Vezi unde intri, la cine te uiți și auzi în minte prima ta frază.', why: 'Repetiția în minte, cât mai aproape de scena reală, pregătește corpul. Pe scenă nu mai e prima dată.' },
      { art: 'pair', sec: 20, pic: 'circle2', say: 'Deschide ochii și alege cui trimiți prima frază: partenerului sau unui punct din sală.', why: 'Atenția pe un om sau pe un loc din afara ta lasă corpul să lucreze singur. Atenția pe tine îl încurcă.' },
      { art: 'write', sec: 0, do: 'trac-after', say: 'Cât e tracul acum, de la 0 la 10?', why: 'Vezi pe cifre ce a schimbat rutina. Dacă a scăzut, ai o unealtă pe care o poți folosi oriunde.' },
    ],
    ask: ['Ai putut urmări cercul fără să forțezi aerul?', 'A scăzut tracul măcar cu un punct?', 'Știi acum cui trimiți prima frază?'],
  },
  {
    id: 'interludiu', title: 'Monologul interior pe interludiu',
    src: 'Goldovsky, Bringing Opera to Life; Ostwald, Acting for Singers; monologul interior din studiourile de operă',
    why: 'În operă orchestra cântă des fără tine: introducerea, pauzele, interludiile. Publicul te vede și atunci. Dacă personajul tău gândește pe muzică, intrarea vine firesc, nu ca un semnal tehnic.',
    helps: [
      'să nu mai „aștepți” intrarea, ci să trăiești pe muzica orchestrei;',
      'să intri în prima frază dintr-un gând, nu dintr-o numărătoare;',
      'să citești în muzică schimbările din personaj;',
      'să umpli pauzele lungi fără grimase și fără gesturi în plus.',
    ],
    skill: 'Monologul interior pe muzică: legi fiecare schimbare din orchestră de un gând al personajului, spus în minte la persoana întâi.',
    stage: 'La introducerea unei arii sau într-un interludiu, publicul vede un om care gândește și decide, iar prima notă cântată e urmarea firească a gândului.',
    sign: 'Ai un gând pentru fiecare schimbare din muzică, iar intrarea ți s-a părut o decizie, nu un semnal.',
    need: 'Înregistrarea ariei tale, cu introducerea sau un interludiu orchestral, pe alt dispozitiv sau în căști.',
    avoid: 'Nu ilustra fiecare instrument cu gesturi. Gândul e în minte; corpul doar îl lasă să se vadă.',
    steps: [
      { art: 'score', sec: 0, pic: 'interlude', say: 'Pune înregistrarea la începutul introducerii sau al unui interludiu orchestral din aria ta.', why: 'Alegi bucata de muzică în care personajul e pe scenă, dar nu cântă. Acolo lucrezi azi.' },
      { art: 'film', sec: 0, pic: 'interlude', do: 'marks', say: 'Ascultă și apasă de fiecare dată când se schimbă ceva: mai tare, mai încet, altă culoare, alt tempo.', why: 'Schimbările din muzică sunt schimbări în personaj. Compozitorul ți-a scris deja unde se întâmplă ceva.', tip: 'De obicei sunt între două și cinci schimbări.' },
      { art: 'note', sec: 0, do: 'thoughts', say: 'Pentru fiecare schimbare, scrie ce gândește personajul, la persoana întâi. O propoziție scurtă.', why: 'Gândul la persoana întâi e acțiune interioară: „trebuie să-i spun”, „nu mai pot tăcea”. Pe el îl duci pe scenă.' },
      { art: 'think', sec: 60, say: 'Ascultă din nou. Spune gândurile în minte, exact pe schimbări. Fața și corpul rămân liniștite.', why: 'Legi gândul de muzică. Publicul vede gândul în privire și în respirație, fără să faci nimic în plus.' },
      { art: 'speak', sec: 30, pic: 'sing-start', say: 'La ultima schimbare, ia aer ca personajul care tocmai a decis ceva și cântă prima frază.', why: 'Respirația personajului leagă gândul de sunet. Așa prima notă devine o decizie, nu un start.' },
      { art: 'write', sec: 0, say: 'Mai fă o dată, fără să te uiți la notițe. Ce s-a schimbat în intrare?', why: 'A doua oară gândurile sunt ale tale, nu ale hârtiei. Atunci se văd cel mai bine.' },
    ],
    ask: ['Ai găsit măcar două schimbări în muzică?', 'Ai avut un gând pentru fiecare?', 'Intrarea a venit dintr-un gând, nu dintr-o numărătoare?'],
  },
  {
    id: 'cercul2', title: 'Al doilea cerc: cânți cuiva, nu în gol',
    src: 'Patsy Rodenburg, The Second Circle; atenția îndreptată în afară (Chua et al. 2021)',
    why: 'Există trei feluri de a fi pe scenă: închis în tine, împins spre toată lumea sau în contact cu cineva. Doar al treilea se simte viu din sală. Îl înveți comparând toate trei.',
    helps: [
      'să cânți cuiva anume, nu „spre sală” în general;',
      'să recunoști când te închizi în tine sau când împingi sunetul;',
      'să-ți auzi singur diferența, din înregistrări;',
      'să ai prezență pe scenă fără să forțezi vocea.',
    ],
    skill: 'Prezența în al doilea cerc: energia și atenția merg spre un om anume și se întorc de la el, ca într-o conversație adevărată.',
    stage: 'În arii adresate cuiva, în duete și chiar în concert: alegi un om sau un punct, îi trimiți fraza și aștepți să o primească. Sala simte că se întâmplă ceva între oameni.',
    sign: 'În înregistrări, varianta din al doilea cerc sună cea mai vie și cea mai credibilă, fără să fie cea mai tare.',
    need: 'O frază scurtă din aria ta și microfonul telefonului.',
    avoid: 'Nu confunda al doilea cerc cu volumul mare. E vorba de direcție și de contact, nu de forță.',
    steps: [
      { art: 'stand', sec: 20, say: 'Alege o frază din aria ta, de cel mult zece cuvinte, pe care o știi pe de rost.', why: 'O frază scurtă și sigură îți lasă toată atenția pentru felul în care o trimiți.' },
      { art: 'speak', sec: 0, pic: 'circle1', do: 'rec-1', say: 'Primul cerc: spune sau cântă fraza spre tine, cu privirea în jos, ca și cum ai vorbi singur. Înregistrează.', why: 'Simți cum e să fii închis în tine. Mulți cântăreți ajung aici din trac, fără să știe.' },
      { art: 'speak', sec: 0, pic: 'circle3', do: 'rec-3', say: 'Al treilea cerc: trimite fraza spre toată lumea și spre nimeni anume, ca un anunț la gară. Înregistrează.', why: 'Simți cum e să împingi energia peste oameni. Sună tare, dar nimeni nu se simte vizat.' },
      { art: 'pair', sec: 0, pic: 'circle2', do: 'rec-2', say: 'Al doilea cerc: trimite fraza unui singur om, la doi pași de tine, și așteaptă să o primească. Înregistrează.', why: 'Acesta e contactul adevărat. Ești deschis, trimiți și primești înapoi.', tip: 'Dacă ești singur, alege un obiect la nivelul ochilor și vorbește-i ca unui om.' },
      { art: 'write', sec: 0, pic: 'playback', do: 'compare', say: 'Ascultă cele trei înregistrări. Pe care ai crede-o dacă ai fi în sală?', why: 'Urechea ta e cel mai bun judecător. Când auzi diferența, corpul o ține minte mai ușor.' },
      { art: 'walk', sec: 40, say: 'Mergi prin cameră și spune fraza de trei ori, în al doilea cerc, de fiecare dată altui obiect.', why: 'Pe scenă te miști, iar contactul trebuie să rămână. Exersezi să-l muți de la un om la altul.' },
    ],
    ask: ['Ai simțit diferența dintre cele trei cercuri?', 'Ai ales din înregistrări varianta din al doilea cerc?', 'Ai păstrat contactul și în mers?'],
  },
  {
    id: 'libret', title: 'Libretul pe de rost: reamintire, nu recitire',
    src: 'reamintire activă și repetiție spațiată (Cepeda et al. 2006; Katz, Ando și Wiseheart 2021); memorarea prin sens (Noice și Noice 2006)',
    why: 'Recitirea dă senzația că știi. Doar încercarea de a-ți aminti, fără text în față, fixează cu adevărat cuvintele. Iar dacă revii la ele tot mai rar, rămân luni, nu zile.',
    helps: [
      'să înveți textul ariei mai repede și să-l ții minte mai mult;',
      'să poți porni de oriunde din arie, nu doar de la început;',
      'să nu mai uiți textul pe scenă când apare tracul;',
      'să știi exact când să repeți: azi, apoi după 1, 3, 7, 14 și 30 de zile.',
    ],
    skill: 'Reamintirea activă spațiată: îți scoți singur textul din memorie, pornind din locuri alese la întâmplare, la intervale tot mai mari.',
    stage: 'Pe scenă tracul blochează textul învățat doar „la rând”. Textul pe care l-ai scos din memorie de multe ori, din puncte diferite, rezistă și sub presiune.',
    sign: 'Ai spus corect cel puțin trei versuri din cinci fără să te uiți, pornind din locuri alese de aplicație.',
    need: 'Textul ariei tale, scris sau copiat în telefon.',
    avoid: 'Nu te uita la text înainte să încerci. Greșeala urmată de verificare te ajută mai mult decât recitirea.',
    steps: [
      { art: 'note', sec: 0, do: 'lib-text', say: 'Scrie sau lipește textul ariei, câte un vers pe rând. Aplicația îl ține minte.', why: 'Ai nevoie de text doar o dată. De aici încolo aplicația ți-l ascunde și te întreabă.' },
      { art: 'speak', sec: 60, say: 'Citește tot textul o dată, cu voce tare, rar, gândindu-te la ce înseamnă fiecare vers.', why: 'Textul înțeles se ține minte mult mai bine decât un șir de silabe. Sensul e cârligul memoriei.' },
      { art: 'think', sec: 0, pic: 'recall', do: 'lib-quiz', say: 'Aplicația îți arată doar începutul unui vers ales la întâmplare. Spune versul întreg, apoi verifică.', why: 'Încercarea de a-ți aminti e exercițiul. Pornind de oriunde, nu mai depinzi de versul dinainte.', tip: 'Răspunde cinstit: „nu încă” te ajută mai mult decât un „am știut” grăbit.' },
      { art: 'write', sec: 0, do: 'lib-plan', say: 'Vezi când revii. Fiecare recapitulare reușită împinge următoarea mai departe în timp.', why: 'Repetiția la intervale tot mai mari e cel mai sigur mod de a ține un text luni de zile.' },
    ],
    ask: ['Ai încercat fiecare vers înainte să te uiți?', 'Ai știut cel puțin trei din cinci?', 'Știi ziua următoarei recapitulări?'],
  },
  {
    id: 'expunere', title: 'Scara expunerii: tracul scade treaptă cu treaptă',
    src: 'terapie cognitiv comportamentală și expunere gradată pentru tracul muzicienilor (Faur et al. 2022; Kenny 2011)',
    why: 'Tracul nu dispare evitând scena, ci urcând spre ea în pași mici. Cânți pe o treaptă până când tracul scade, apoi urci una. Notezi cifrele ca să vezi progresul.',
    helps: [
      'să scazi tracul de audiție sau de concert, cu pași mici și siguri;',
      'să afli ce gând te sperie de fapt și să-l verifici;',
      'să cânți până la capăt, orice s-ar întâmpla pe drum;',
      'să vezi pe cifre, de la o săptămână la alta, cum se micșorează tracul.',
    ],
    skill: 'Expunerea gradată: te apropii în trepte de situația care te sperie, rămâi pe fiecare până când tracul scade și verifici gândul care te sperie.',
    stage: 'Ajungi la audiție sau la concert după ce ai cântat deja de multe ori sub presiune: filmat, în fața unui om, în fața câtorva. Scena nu mai e prima expunere.',
    sign: 'Nota de trac de după e mai mică decât cea de dinainte sau mai mică decât data trecută pe aceeași treaptă.',
    need: 'Aria ta și ce cere treapta de azi: telefonul pentru filmare sau un om care ascultă.',
    avoid: 'Nu sări trei trepte deodată. Dacă tracul trece de 8, coboară o treaptă. Tracul foarte mare sau atacurile de panică se lucrează cu un specialist.',
    steps: [
      { art: 'stand', sec: 0, pic: 'audience', do: 'ladder', say: 'Alege treapta de azi. Rămâi pe ea până când tracul scade, apoi urci una.', why: 'Pașii mici fac expunerea suportabilă. O treaptă prea mare te face să eviți, iar evitarea crește tracul.' },
      { art: 'think', sec: 0, do: 'trac-before', say: 'Gândindu-te la treapta de azi, cât de tare e tracul acum, de la 0 la 10?', why: 'Fără cifră nu vezi progresul. Tracul pare mereu la fel de mare, chiar când scade.' },
      { art: 'note', sec: 0, do: 'fear', say: 'Ce te sperie exact? Scrie gândul într-o propoziție, apoi scrie ce s-ar întâmpla realist.', why: 'Gândul care sperie e de obicei exagerat: „dacă greșesc, s-a terminat”. Scris lângă varianta realistă, își pierde din putere.' },
      { art: 'sit', sec: 60, do: 'pacer', say: 'Un minut de respirație lentă. Inspiri cât crește cercul, expiri cât scade.', why: 'Calmezi corpul cât să poți cânta, nu ca să fugi de trac. Tracul poate rămâne; tu cânți oricum.' },
      { art: 'speak', sec: 0, pic: 'audience', say: 'Cântă aria pe treapta aleasă, de la cap la coadă, fără să te oprești, orice ar fi.', why: 'Să mergi mai departe după o greșeală e abilitatea cea mai importantă pe scenă. Aici o exersezi pe bune.' },
      { art: 'write', sec: 0, do: 'trac-after', say: 'Cât e tracul acum, de la 0 la 10? S-a întâmplat ce te temeai?', why: 'Compari cifrele și verifici gândul. De cele mai multe ori, ce te speria nu s-a întâmplat sau n-a fost grav.' },
    ],
    ask: ['Ai cântat până la capăt fără să te oprești?', 'A scăzut tracul față de început sau față de data trecută?', 'Ai verificat dacă s-a întâmplat ce te speria?'],
  },
  {
    id: 'iesire', title: 'Ieșirea din rol: lași personajul pe scenă',
    src: 'ieșirea din rol (Bailey și Dickinson 2016), practică din dramaterapie',
    why: 'Un rol greu te poate urmări acasă: furia, tristețea sau neliniștea personajului rămân în corp. Câteva minute de ieșire din rol te întorc la tine.',
    helps: [
      'să nu duci acasă emoțiile grele ale personajului;',
      'să revii la tine după o repetiție sau un spectacol intens;',
      'să poți lucra roluri grele fără să te epuizezi;',
      'să separi clar ce e al personajului și ce e al tău.',
    ],
    skill: 'Ieșirea din rol: te întorci conștient la propria identitate prin corp, voce și cuvinte, după ce ai jucat un personaj.',
    stage: 'După o arie dramatică, după repetiția generală sau după spectacol: înainte să pleci din sală, îți iei înapoi numele, corpul și ziua de azi.',
    sign: 'Respiri liniștit, te simți din nou tu, iar emoția personajului nu mai stă în corp.',
    need: 'Cinci minute după o repetiție, un spectacol sau un exercițiu cu emoții puternice.',
    avoid: 'Dacă o emoție nu trece nici după câteva ore sau te tulbură des, vorbește cu un specialist.',
    steps: [
      { art: 'stand', sec: 20, say: 'Spune cu voce tare numele tău, ziua de azi și locul în care ești.', why: 'Numele, data și locul te ancorează în realitate. Sunt lucrurile pe care personajul nu le are.' },
      { art: 'release', sec: 30, pic: 'shake', say: 'Scutură mâinile, umerii și picioarele, ca după un antrenament. Lasă corpul să-și revină la forma lui.', why: 'Personajul are o postură și o încordare a lui. Le scuturi ca să se întoarcă ale tale.' },
      { art: 'note', sec: 0, do: 'diffs', say: 'Numește trei lucruri care sunt ale personajului, nu ale tale. De exemplu: el e gelos, eu nu.', why: 'Când spui clar diferența, mintea închide rolul. Emoția rămâne a lui, nu a ta.' },
      { art: 'breath', sec: 30, say: 'Trei respirații lente. La fiecare expirație lași o parte din personaj pe scenă.', why: 'Expirația lungă calmează corpul după efortul emoțional. Imaginea te ajută să închizi rolul.' },
      { art: 'walk', sec: 30, pic: 'derole', say: 'Fă ceva obișnuit și al tău: bea apă, uită-te pe fereastră, gândește-te ce mănânci diseară.', why: 'Un gest banal din viața ta e cel mai rapid drum înapoi. Corpul înțelege că spectacolul s-a terminat.' },
    ],
    ask: ['Ai spus numele, ziua și locul cu voce tare?', 'Ai găsit trei diferențe între tine și personaj?', 'Te simți din nou tu?'],
  },
];

export const guidedById = (id: string): Guided | undefined => GUIDED.find((g) => g.id === id);
export const guidedFor = (exId: string): Guided | undefined => GUIDED.find((g) => g.ex === exId);
export const totalSec = (g: Guided): number => g.steps.reduce((a, s) => a + s.sec, 0);
/** cheia de scor în progresul comun */
export const guideKey = (id: string): string => `scena/G-${id}`;
