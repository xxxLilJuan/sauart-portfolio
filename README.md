# SauArt portfolio

Artūro Saulio portfolio svetainė. Visi failai veikia be priklausomybių ir papildomo kompiliavimo.

## Atidarymas per GitHub Desktop

1. Išskleisk ZIP į aplanką, kurį naudosiesi redaguodamas svetainę.
2. GitHub Desktop pasirink **File → Add Local Repository** ir nurodyk išskleistą aplanką `sauart-portfolio`.
3. Vietinei peržiūrai atidaryk `index.html` naršyklėje.

## Paskelbimas

1. GitHub Desktop paspausk **Publish repository**. Jei naudoji nemokamą GitHub planą, pasirink viešą saugyklą, kad galėtum įjungti GitHub Pages.
2. GitHub saugykloje atidaryk **Settings → Pages**, pasirink **Deploy from a branch**, tada **main → / (root) → Save**.
3. Patikrink GitHub Pages nuorodą. Kai būsi pasiruošęs prijungti domeną, tame pačiame lange prie **Custom domain** įrašyk `sauart.eu`. Domeno DNS nustatymuose įvesk GitHub Pages įrašus. Kai DNS patvirtintas ir sertifikatas paruoštas, įjunk **Enforce HTTPS**.

[GitHub Pages domeno prijungimo instrukcija](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## Atnaujinimas

- `index.html` — tekstai, projektų kortelės ir nuorodos. Naują kortelę gali įdėti nukopijavęs esamą `article.project`. Filtrui naudok `data-category="3d"` arba `data-category="video"`.
- `style.css` — spalvos, išdėstymas ir mobilioji versija.
- `script.js` — projektų filtravimas.
- `favicon.svg` — naršyklės skirtuko piktograma.

Išsaugojęs pakeitimus, per GitHub Desktop paspausk **Commit to main → Push origin**. GitHub Pages paskelbs naują versiją.
