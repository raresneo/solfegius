// „Începe aici”: exerciții din carte desfăcute pentru începători în pași concreți.
// Fiecare pas: ce faci (citit și cu voce), de ce îl faci, o ilustrație și cât timp. sec = 0 înseamnă „cât ai nevoie”.

export const ARTS = [
  'stand', 'sit', 'fist', 'release', 'shoulders', 'breath', 'scan', 'walk', 'push', 'calc', 'think', 'dot',
  'circle-s', 'circle-m', 'circle-l', 'papers', 'mime', 'door', 'barricade', 'note', 'film', 'speak', 'memory',
  'pair', 'score', 'metro', 'bag', 'write',
] as const;
export type ArtName = (typeof ARTS)[number];

/** Unelte interactive în pași: ce poate măsura aplicația, peste ce cere cartea. */
export const DO_KINDS = ['tension', 'ease-effort', 'ease-free', 'returns', 'count5', 'watch-real', 'watch-mime', 'verbs', 'key', 'guess'] as const;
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
  /** exercițiul din carte pe care îl desface */
  ex: string;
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
];

export const guidedById = (id: string): Guided | undefined => GUIDED.find((g) => g.id === id);
export const guidedFor = (exId: string): Guided | undefined => GUIDED.find((g) => g.ex === exId);
export const totalSec = (g: Guided): number => g.steps.reduce((a, s) => a + s.sec, 0);
/** cheia de scor în progresul comun */
export const guideKey = (id: string): string => `scena/G-${id}`;
