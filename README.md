# SauArt portfolio

Artūro Saulio portfolio svetainė. Svetainė naudoja HTML, CSS ir „JavaScript“. Kompiliavimo žingsnio nėra. 3D peržiūros biblioteka „model-viewer“ 4.1.0 su licencija saugoma aplanke `vendor/model-viewer/`.

## Atidarymas per GitHub Desktop

1. Išskleisk ZIP į aplanką, kurį naudosiesi redaguodamas svetainę.
2. GitHub Desktop pasirink **File → Add Local Repository** ir nurodyk išskleistą aplanką `sauart-portfolio`.
3. Vietinei peržiūrai saugyklos šaknyje paleisk `node preview.mjs` ir naršyklėje atidaryk [127.0.0.1:8000](http://127.0.0.1:8000/). Serveriui reikia „Node.js“. Jį sustabdyti gali klavišais **Ctrl+C**.

Serveris palaiko vaizdo failų užklausas dalimis, todėl naršyklė gali persukti filmus.

## Paskelbimas

1. GitHub Desktop paspausk **Publish repository**. Jei naudoji nemokamą GitHub planą, pasirink viešą saugyklą, kad galėtum įjungti GitHub Pages.
2. GitHub saugykloje atidaryk **Settings → Pages**, pasirink **Deploy from a branch**, tada **main → / (root) → Save**.
3. Patikrink GitHub Pages nuorodą. Kai būsi pasiruošęs prijungti domeną, tame pačiame lange prie **Custom domain** įrašyk `sauart.eu`. Domeno DNS nustatymuose įvesk GitHub Pages įrašus. Kai DNS patvirtintas ir sertifikatas paruoštas, įjunk **Enforce HTTPS**.

[GitHub Pages domeno prijungimo instrukcija](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## Atnaujinimas

- `data/projects.json` — projektų pavadinimai, vaidmenys, kategorijos, medijos keliai ir papildomi pavyzdžiai.
- `assets/projects/` — projektų viršeliai, klipai, modeliai ir „Emotions Lighting“ spalvų seka.
- `index.html`, `project.html` — pagrindinis puslapis ir projekto puslapio šablonas. Tiesioginės nuorodos naudoja `project.html?id=projekto-id`.
- `style.css`, `script.js`, `media.js` — išdėstymas, projektų išvedimas ir medijos valdikliai.

### 3D modelių tekstūros

Jeigu modelis turi kelis medžiagų sluoksnius ar medžiagas, eksportuok iš „Blender“ į **glTF Binary (.glb)** su įterptomis tekstūromis ir pakeisk projekto `model.glb`. Lenkto paviršiaus šešėliavimui prieš eksportą gali naudoti **Shade Auto Smooth** arba **Shade Smooth by Angle**, priklausomai nuo „Blender“ versijos.
Eksportavęs modelį su savo medžiagomis, iš jo įrašo pašalink numatytąją `"modelFinish": "clay"` peržiūros parinktį, jei ji nurodyta.

Vienos medžiagos modeliui PNG, JPG ar WEBP tekstūras galima laikyti jo projekto aplanke, pvz. `assets/projects/medieval-knight/textures/`. Tuomet į to projekto įrašą faile `data/projects.json` pridėk `modelTextures` su `baseColor` ir, jei turi, `normal`:

```json
"modelTextures": {
  "baseColor": "./assets/projects/medieval-knight/textures/base-color.webp",
  "normal": "./assets/projects/medieval-knight/textures/normal.png"
}
```

`modelTextures` taip pat priima `metallic`, `roughness` ir `occlusion` žemėlapius. Arenose `modelMaterials` susieja kiekvieną GLB medžiagą pagal jos pavadinimą su atitinkamu `baseColor` failu. Keliuose išlaikyk tikslų aplankų raidžių dydį, pvz. `Textures` ir `textures`.

Išsaugojęs pakeitimus, per GitHub Desktop paspausk **Commit to main → Push origin**. GitHub Pages paskelbs naują versiją.
