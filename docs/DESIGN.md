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
