// „Începe aici”: exerciții din carte desfăcute pentru începători în pași concreți.
// Fiecare pas: ce faci (citit și cu voce), o ilustrație și cât timp. sec = 0 înseamnă „cât ai nevoie”.

export const ARTS = [
  'stand', 'sit', 'fist', 'release', 'shoulders', 'breath', 'scan', 'walk', 'push', 'calc', 'think', 'dot',
  'circle-s', 'circle-m', 'circle-l', 'papers', 'mime', 'door', 'barricade', 'note', 'film', 'speak', 'memory',
  'pair', 'score', 'metro', 'bag', 'write',
] as const;
export type ArtName = (typeof ARTS)[number];

export interface GStep {
  say: string;
  sec: number;
  art: ArtName;
  tip?: string;
  /** metronom în timpul pasului */
  bpm?: number;
}

export interface Guided {
  id: string;
  title: string;
  /** exercițiul din carte pe care îl desface */
  ex: string;
  why: string;
  need: string;
  avoid: string;
  steps: GStep[];
  ask: string[];
}

export const GUIDED: Guided[] = [
  {
    id: 'corp-liber', ex: 'P1-VI-02', title: 'Corpul liber: controlorul muscular',
    why: 'Încordarea în plus îți blochează vocea și gândul. Înveți să o găsești și să o lași, oriunde ai fi.',
    need: 'Un scaun și doi pași liberi în jur.',
    avoid: 'Nu te prăbuși. Păstrezi doar încordarea de care ai nevoie ca să stai drept.',
    steps: [
      { art: 'stand', sec: 20, say: 'Stai în picioare, cu tălpile la lățimea umerilor. Brațele atârnă liber pe lângă corp.' },
      { art: 'fist', sec: 8, say: 'Strânge tare pumnul drept. Ține strâns.', tip: 'Simte încordarea cum urcă până în cot.' },
      { art: 'release', sec: 12, say: 'Dă drumul încet. Observă cum mâna se înmoaie și se încălzește.' },
      { art: 'shoulders', sec: 8, say: 'Ridică umerii spre urechi. Ține.' },
      { art: 'breath', sec: 12, say: 'Lasă umerii să cadă și expiră lung pe gură.' },
      { art: 'scan', sec: 40, say: 'Plimbă atenția de sus în jos: frunte, maxilar, gât, umeri, burtă, genunchi. Unde găsești încordare, las-o.', tip: 'Maxilarul și umerii sunt locurile unde se ascunde cel mai des.' },
      { art: 'sit', sec: 30, say: 'Așază-te pe scaun. Păstrează doar mușchii care te țin drept. Restul, liberi.' },
      { art: 'walk', sec: 40, say: 'Ridică-te și mergi prin cameră. La fiecare câțiva pași, verifică umerii și maxilarul.' },
    ],
    ask: ['Ai găsit cel puțin o încordare de care nu știai?', 'Ai lăsat-o fără să te prăbușești?', 'Ai păstrat controlul și în mers?'],
  },
  {
    id: 'pianul', ex: 'P1-VI-01', title: 'Pianul și mintea încordată',
    why: 'Simți pe pielea ta că un corp încordat nu mai poate gândi. De aceea destinderea vine înaintea oricărui rol.',
    need: 'Un perete solid.',
    avoid: 'Împinge moderat și nu-ți ține respirația. Dacă ai probleme de spate, sari peste efort.',
    steps: [
      { art: 'push', sec: 12, say: 'Pune palmele pe perete și împinge tare, ca și cum ai muta un pian.' },
      { art: 'calc', sec: 15, say: 'Împinge în continuare și calculează în minte: șaptesprezece ori trei.' },
      { art: 'breath', sec: 10, say: 'Dă drumul. Respiră liniștit.' },
      { art: 'calc', sec: 12, say: 'Acum, cu corpul liber, calculează din nou: șaptesprezece ori trei.', tip: 'Răspunsul e 51. A fost mai ușor?' },
      { art: 'push', sec: 10, say: 'Împinge din nou în perete și cântă o notă comodă, pe vocala a.' },
      { art: 'speak', sec: 12, say: 'Dă drumul și cântă aceeași notă cu corpul liber. Ascultă diferența.', tip: 'Vocea liberă sună mai rotund și ține mai mult.' },
      { art: 'stand', sec: 20, say: 'Compară cele două momente. În efort gândul se bloca. Pe scenă se întâmplă la fel când forțezi.' },
    ],
    ask: ['Ai simțit cum se blochează gândul în timp ce împingeai?', 'Ți-a fost mai ușor să gândești cu corpul liber?'],
  },
  {
    id: 'punct-luminos', ex: 'P1-V-05', title: 'Punctul luminos',
    why: 'Atenția scenică începe cu un singur obiect. Când ai un punct clar, privirile din sală nu te mai trag.',
    need: 'O cameră în care poți stinge lumina. Ecranul telefonului devine punctul luminos.',
    avoid: 'Nu holba ochii. Privești relaxat, ca la o lumânare.',
    steps: [
      { art: 'stand', sec: 15, say: 'Stinge lumina în cameră și așază telefonul în fața ta, la nivelul ochilor.' },
      { art: 'dot', sec: 40, say: 'Privește punctul luminos de pe ecran. Pentru tine există doar el.' },
      { art: 'dot', sec: 30, say: 'Observă-l în detaliu: marginea, strălucirea, cum crește și scade.' },
      { art: 'dot', sec: 40, say: 'Când gândul fuge, observă unde a fugit, apoi întoarce-te la punct.', tip: 'Revenirea e exercițiul, nu greșeala.' },
      { art: 'write', sec: 20, say: 'Aprinde lumina. Cât de liniștit erai când aveai un singur obiect al atenției?' },
    ],
    ask: ['Ai putut ține privirea pe punct fără să te încordezi?', 'Te-ai întors la punct de fiecare dată când a fugit gândul?'],
  },
  {
    id: 'cercuri', ex: 'P1-V-11', title: 'Cercurile atenției',
    why: 'Când te pierzi pe scenă, strângi cercul: atenția pe ce e aproape. Apoi îl lărgești din nou, pas cu pas.',
    need: 'O masă și un scaun, într-o cameră obișnuită.',
    avoid: 'Nu sări direct la cercul mare. Lărgești doar cât poți ține atenția vie.',
    steps: [
      { art: 'circle-s', sec: 40, say: 'Cercul mic: doar mâinile tale și masa. Observă textura, culoarea, temperatura.' },
      { art: 'circle-m', sec: 40, say: 'Cercul mijlociu: tot ce e la doi pași de tine. Numește în gând cinci obiecte.' },
      { art: 'circle-l', sec: 40, say: 'Cercul mare: toată camera. Ușa, fereastra, colțurile, sunetele de afară.' },
      { art: 'circle-s', sec: 30, say: 'Înapoi în cercul mic. Simte cum te liniștești când cercul se strânge.' },
      { art: 'walk', sec: 40, say: 'Ridică-te și mergi. Cercul mic merge cu tine, ca un cerc de lumină în jurul corpului.' },
    ],
    ask: ['Ai simțit diferența dintre cercul mic și cel mare?', 'Când te-ai pierdut, ai știut să strângi cercul?'],
  },
  {
    id: 'banii', ex: 'P1-VIII-06', title: 'Numărarea banilor, real apoi imaginar',
    why: 'Adevărul pe scenă vine din acțiuni mici și exacte. Faci întâi cu obiecte reale, apoi refaci fiecare detaliu fără ele.',
    need: 'Câteva foi de hârtie sau bancnote, prinse cu un elastic.',
    avoid: 'Nu sări peste detalii ca să termini repede. Detaliul e tot exercițiul.',
    steps: [
      { art: 'papers', sec: 60, say: 'Ia teancul real. Scoate elasticul, netezește foile și numără-le una câte una.' },
      { art: 'think', sec: 20, say: 'Ține minte cât cântăresc, cum se îndoaie și unde ții degetul mare.' },
      { art: 'mime', sec: 60, say: 'Pune foile deoparte. Refă totul cu mâinile goale, în același ritm, detaliu cu detaliu.' },
      { art: 'mime', sec: 45, say: 'Mai fă o dată, mai încet. Unde ai sărit un detaliu?', tip: 'Elasticul și netezirea sunt detaliile uitate cel mai des.' },
    ],
    ask: ['Ai refăcut elasticul și netezirea, nu doar numărarea?', 'Mâinile au păstrat greutatea și forma foilor?'],
  },
  {
    id: 'daca', ex: 'P1-III-11', title: '„Dacă” magic: cineva e după ușă',
    why: '„Dacă” nu te obligă să crezi. Te întreabă ce ai face tu. Răspunsul e o acțiune, nu o emoție jucată.',
    need: 'O cameră cu o ușă.',
    avoid: 'Nu juca frica pe față. Fă ce ai face cu adevărat și lasă emoția să vină singură.',
    steps: [
      { art: 'door', sec: 20, say: 'Stai lângă ușă. E camera ta, e seară și ești singur.' },
      { art: 'think', sec: 20, say: 'Acum: dacă după ușa asta ar fi cineva periculos, ce ai face? Primul lucru concret.' },
      { art: 'barricade', sec: 45, say: 'Fă acțiunea: încuie, pune scaunul în dreptul ușii, stinge lumina. Fă, nu juca.' },
      { art: 'think', sec: 20, say: 'Schimbă „dacă”: după ușă e un prieten pe care nu l-ai văzut de ani de zile.' },
      { art: 'door', sec: 40, say: 'Fă acțiunea potrivită: cum te apropii de ușă, cum o deschizi.' },
      { art: 'write', sec: 20, say: 'Observă: emoția a venit din acțiune, fără să o forțezi?' },
    ],
    ask: ['Ai făcut acțiuni concrete, nu ai jucat frica?', 'S-a schimbat totul când s-a schimbat „dacă”?'],
  },
  {
    id: 'situatii', ex: 'P1-III-16', title: 'Situațiile propuse: cine, unde, când, de ce',
    why: 'Orice acțiune are sens doar în situația ei. Construiești situația pas cu pas, apoi o simți în cea mai simplă acțiune.',
    need: 'Telefonul pentru notițe și ceva de căutat într-o geantă.',
    avoid: 'Nu inventa o poveste lungă. Patru răspunsuri concrete ajung.',
    steps: [
      { art: 'note', sec: 40, say: 'Alege cine ești, unde și la ce oră. De exemplu: student, pe peronul gării, la miezul nopții.' },
      { art: 'note', sec: 30, say: 'Ce s-a întâmplat chiar înainte? De exemplu: ai pierdut ultimul tren.' },
      { art: 'note', sec: 30, say: 'Ce vrei acum, într-un verb? De exemplu: vreau să ajung acasă înainte de dimineață.' },
      { art: 'bag', sec: 60, say: 'Fă o acțiune simplă în această situație: caută ceva în geantă, verifică telefonul, privește în jur.' },
      { art: 'bag', sec: 45, say: 'Schimbă un singur lucru: e ziua, în amiaza mare. Refă aceeași acțiune. Ce s-a schimbat?' },
    ],
    ask: ['Ai avut răspunsuri concrete la cine, unde, când și de ce?', 'S-a schimbat acțiunea când s-a schimbat situația?'],
  },
  {
    id: 'viziuni', ex: 'P2-VI-01', title: 'Filmul interior: vezi ce spui',
    why: 'Cuvântul spus fără imagine e gol. Când vezi ce spui, publicul vede și el.',
    need: 'Un loc liniștit și textul ariei tale.',
    avoid: 'Nu căuta imaginea perfectă. Prima imagine concretă e bună.',
    steps: [
      { art: 'film', sec: 25, say: 'Închide ochii. Spune în gând: nor. Vezi un nor anume: culoarea, forma, unde e pe cer.' },
      { art: 'film', sec: 25, say: 'Acum: război. O imagine concretă, nu ideea de război.' },
      { art: 'film', sec: 25, say: 'Acum: liliac. Floarea, mirosul, locul unde crește.' },
      { art: 'speak', sec: 40, say: 'Deschide ochii și spune cele trei cuvinte cu voce tare, rar, văzând imaginile.' },
      { art: 'speak', sec: 60, say: 'Ia primul vers din aria ta. Pentru fiecare cuvânt important, vezi o imagine, apoi spune versul.' },
    ],
    ask: ['Ai văzut o imagine concretă pentru fiecare cuvânt?', 'S-a schimbat felul în care ai spus cuvântul?'],
  },
  {
    id: 'memorie', ex: 'P1-IX-02', title: 'Memoria simțurilor',
    why: 'Emoția nu se comandă. O chemi prin detalii ale simțurilor: lumină, miros, sunet, atingere.',
    need: 'Un scaun comod și cinci minute fără grabă.',
    avoid: 'Alege o amintire plăcută. Nu lucra singur cu amintiri dureroase.',
    steps: [
      { art: 'sit', sec: 20, say: 'Stai comod. Alege o amintire plăcută și concretă: o zi de vară, o masă în familie.' },
      { art: 'memory', sec: 30, say: 'Ce vedeai? Lumina, culorile, locul în care stăteai.' },
      { art: 'memory', sec: 30, say: 'Ce auzeai? Ce miros era în aer?' },
      { art: 'memory', sec: 30, say: 'Ce simțea pielea: soarele, vântul, o mână?' },
      { art: 'breath', sec: 30, say: 'Observă corpul acum: respirația, fața, mâinile. Nu forța nimic, doar observă.' },
      { art: 'write', sec: 30, say: 'Reține un singur detaliu care a adus amintirea cel mai puternic. Pe el îl folosești pe scenă.' },
    ],
    ask: ['Ai găsit detalii concrete pentru cel puțin două simțuri?', 'A răspuns corpul fără să forțezi?'],
  },
  {
    id: 'comunicare', ex: 'P1-X-05', title: 'Comunicarea fără cuvinte',
    why: 'Înainte de text, comunici cu privirea și cu gândul. Partenerul simte ce vrei de la el, chiar în tăcere.',
    need: 'Un partener sau fotografia unei persoane dragi.',
    avoid: 'Fără grimase sau gesturi. Doar gândul și privirea lucrează.',
    steps: [
      { art: 'pair', sec: 20, say: 'Așază-te în fața partenerului sau a fotografiei. Privește ochii.' },
      { art: 'pair', sec: 30, say: 'Transmite în gând, fără gesturi: vino lângă mine.' },
      { art: 'pair', sec: 30, say: 'Schimbă gândul: pleacă. Același chip, alt gând.' },
      { art: 'pair', sec: 30, say: 'Acum: iartă-mă.' },
      { art: 'write', sec: 30, say: 'Partenerul ghicește care gând a fost primul. Singur, observă când ai simțit că gândul ajunge.' },
    ],
    ask: ['Ai transmis fără grimase și fără gesturi?', 'S-a schimbat privirea când s-a schimbat gândul?'],
  },
  {
    id: 'bucati', ex: 'P1-VII-01', title: 'Bucăți și sarcini pe aria ta',
    why: 'Un rol mare se joacă pe bucăți mici. Fiecare bucată are un verb: ce vrea personajul acolo.',
    need: 'Textul ariei tale și un creion.',
    avoid: 'Nu scrie stări, ca „trist”. Scrie verbe, ca „vreau să conving”.',
    steps: [
      { art: 'score', sec: 60, say: 'Citește textul ariei. Împarte-l în trei bucăți: unde se schimbă ce vrea personajul.' },
      { art: 'score', sec: 60, say: 'Pentru fiecare bucată scrie un verb. De exemplu: vreau să conving, vreau să ascund, vreau să cer iertare.' },
      { art: 'speak', sec: 60, say: 'Spune textul primei bucăți gândindu-te doar la verbul ei.' },
      { art: 'speak', sec: 60, say: 'Treci la a doua bucată. Schimbi verbul și se schimbă tot: privirea, tempo-ul, vocea.' },
      { art: 'write', sec: 0, say: 'Notează bucățile și verbele în Partitura rolului, din Scena.' },
    ],
    ask: ['Ai împărțit aria în bucăți după ce vrea personajul?', 'Ai numit fiecare bucată cu un verb, nu cu o stare?'],
  },
  {
    id: 'tempo', ex: 'P2-VIII-12', title: 'Tempo-ritmul: aceeași acțiune, altă grabă',
    why: 'Aceeași acțiune spune altceva în alt tempo. Tempo-ritmul interior se vede în corp înainte să cânți o notă.',
    need: 'O geantă și câteva obiecte de pus în ea.',
    avoid: 'Nu juca graba. Dă-ți un motiv real și lasă motivul să schimbe tempo-ul.',
    steps: [
      { art: 'metro', sec: 40, bpm: 50, say: 'Mergi prin cameră pe metronom: un pas pe fiecare bătaie, lent.' },
      { art: 'metro', sec: 40, bpm: 100, say: 'Mai repede. Aceeași cameră, alt tempo. Ce se schimbă în corp?' },
      { art: 'bag', sec: 60, say: 'Fă-ți geanta încet. Ai toată ziua la dispoziție.' },
      { art: 'bag', sec: 60, say: 'Acum trenul pleacă în trei minute. Aceeași geantă. Nu juca graba, fă-o.' },
      { art: 'write', sec: 20, say: 'Ce s-a schimbat în respirație și în privire?' },
    ],
    ask: ['Ai simțit tempo-ul în tot corpul, nu doar în picioare?', 'Graba a venit din motiv, nu din joc?'],
  },
];

export const guidedById = (id: string): Guided | undefined => GUIDED.find((g) => g.id === id);
export const guidedFor = (exId: string): Guided | undefined => GUIDED.find((g) => g.ex === exId);
export const totalSec = (g: Guided): number => g.steps.reduce((a, s) => a + s.sec, 0);
/** cheia de scor în progresul comun */
export const guideKey = (id: string): string => `scena/G-${id}`;
