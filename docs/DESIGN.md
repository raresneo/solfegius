# Design: sticlă lichidă pe negru (v0.8.0)

Aplicația se numește **Lirico** de la v0.8.0. Arată ca o aplicație de iPhone din generația iOS 27, fără să depindă de vreo bibliotecă.

## Reguli

- **Fundal negru curat**, cartonașe `--panel` (#1c1c1e), suprafețe ridicate `--panel2`, margine fină `--line` de 1 px. Fără umbre pline dedesubt.
- **Sticlă** (`--glass`, `--glass-fx`, `--glass-shadow`) doar pe ce plutește: bara de jos, butonul înapoi, banda lecției, bula „Începe”, mesajele scurte. Margine definită, reflex sus, muchie închisă jos.
- **Fonturi**: `--font` și `--font-title` (San Francisco pe iPhone), `--font-read` (serif, pentru textul de citit și de rostit), `--font-num` (rotunjit, pentru cifre mari: scor, cronometru, nota cântată).
- **Titlu mare** pe ecranele principale (34 px). Când iese din vedere, numele lui trece în bara de sus.
- **Butoane capsulă**: auriu plin pentru acțiunea principală, gri translucid pentru secundar, auriu translucid (`.btn.ghost`) pentru terțiar. La apăsare se strâng (scale), nu coboară.
- **Bara de jos** e o capsulă plutitoare; tab-ul activ are fundal mai închis și culoarea aurie.
- **Accesibilitate**: `prefers-reduced-transparency` scoate sticla, `prefers-contrast` întărește marginile și textul secundar, `prefers-reduced-motion` oprește animațiile.

## Unde

`public/styles.css` ține variabilele și componentele de bază. `scena.css`, `voce.css` și `auz.css` folosesc aceleași variabile; nu defini culori de fundal noi acolo.

## Iconița

`public/icon.svg` (favicon), `icon-180.png` (iPhone), `icon-192.png` și `icon-512.png` (manifest). PNG-urile au fundal plin: iOS decupează singur colțurile.

## Ce a rămas cu numele vechi, intenționat

Cheile din `localStorage` (`solfegius.*`), numele pachetului și depozitul. Schimbarea lor ar șterge progresul de pe telefon.

## Realism (v0.9.0)

- **Partitura e hârtie.** Portativul stă pe o foaie caldă, cu cerneală închisă, singurul loc deschis la culoare din aplicație. Semnele sunt contururi de gravură (Bravura), nu forme desenate de mână. Culorile de stare (nota curentă, corect, greșit) sunt mai închise pe foaie decât pe fundalul negru, ca să rămână lizibile.
- **Claviatura e un obiect.** Clape de fildeș cu umbră la bază, clape negre cu muchie lucioasă, fâșia roșie de fetru sus. Clapa atinsă se lasă în jos. Aurul înseamnă „sună acum”, verdele și roșul înseamnă răspuns.
- **Sunetul e al unui pian adevărat**, cu o sală mică în jur. Cu microfonul pornit sala se oprește, ca să nu ajungă coada ei în microfon.
- La citire și dicteu, alegerea „Nume” sau „Clape” se ține minte.

## Instrumentele orchestrei (v0.10.0)

- **Fotografii reale, sunete reale.** Nicio ilustrație și niciun sunet sintetizat: instrumentul din fotografie e cel care se aude. Fotografiile stau pe cartonașe deschise, ca partitura: al doilea loc deschis la culoare din aplicație.
- **Răspunzi pe fotografie**, nu pe un buton cu text. Cartonașul corect primește contur verde, cel ales greșit contur roșu, iar după o greșeală instrumentul corect se mai aude o dată.
- **Trei note, nu una.** Un motiv grav, mediu, acut (în ordine schimbată la fiecare întrebare) arată timbrul pe tot registrul. Suflătorii și arcușul cântă notele pe rând; harpa și timpanii sunt lăsați să răsune.
- **De la ușor la greu:** întâi variante din familii diferite, apoi fiecare familie, la urmă toată orchestra cu rude din aceeași familie printre variante. În familie variantele stau mereu în aceeași ordine: asculți, nu cauți butonul.
- **Atribuirea e la vedere:** fișa fiecărui instrument arată autorul și licența fotografiei, cu legătură la sursă.
