# SauArt portfolio

Įrankių juostoje naudojama [PBX „Blender“ emblema](https://commons.wikimedia.org/wiki/File:Blenderlogo.svg), pateikta pagal [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Kitų programų emblemos identifikuoja darbe naudojamus įrankius. [Adobe Substance 3D](https://experienceleague.adobe.com/en/docs/substance-3d/general-knowledge/ecosystem/susbtance-3d-app-icons) · [After Effects](https://commons.wikimedia.org/wiki/File:Adobe_After_Effects_CC_icon.svg) · [DaVinci Resolve](https://commons.wikimedia.org/wiki/File:DaVinci_Resolve_17_logo.svg) · [vMix](https://www.vmix.com/logos/)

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

Riterio ir kardo `meshView` nurodo atskirą GLB su originaliomis „Blender“ poligonų briaunomis ir neutralia medžiaga. Peržiūroje **Show mesh** atidaro tinklą, o **Material preview** grąžina tekstūras.

Riterio ir kardo tekstūros svetainės peržiūrai įterptos į `model.glb`. Atnaujindamas šiuos GLB naudok 2048 × 2048 spalvos ir normalės tekstūras bei 1024 × 1024 sujungtą žemėlapį. Jo R kanale laikyk aplinkos šešėliavimą (jei jo nėra, naudok baltą), G kanale šiurkštumą, B kanale metalumą. Originalūs PNG failai skirti pakartotiniam eksportui.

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

Trijų „SavorSphere“ arenų tekstūros įterptos į GLB. Jų `modelView` reikšmės faile `data/projects.json` atitinka `ARENOS.blend` kameras: `Camera` boksui, `Camera.002` balanso arenai ir `Camera.001` sumo arenai. Peržiūroje palik fiksuotą kameros taikinį. Priartinimas ribojamas pagal atstumą ir matymo kampą, horizontalus sukimas ribojamas iki ±18°, o vertikalų diapazoną kiekvienai arenai nustato top ir bottom. Atnaujindamas viršelį naudok tą patį rakursą. Eksportuodamas sumo areną pritaikyk `flat` objekto „Mirror“ modifikatorių. Bokso ir balanso fono dangų nustato `modelEnvironment`. Atskiras `modelLighting` leidžia apšviesti modelį nepriklausomai nuo dangaus. Balanso žiedlapius įjungia `petals`.

Išsaugojęs pakeitimus, per GitHub Desktop paspausk **Commit to main → Push origin**. GitHub Pages paskelbs naują versiją.
