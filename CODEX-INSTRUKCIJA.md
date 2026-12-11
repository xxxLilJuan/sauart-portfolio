# ArtSau · sauart.eu

Dirbk tiesiogiai atidarytoje vietinėje saugykloje `C:\sauart-portfolio`. Sukurk ir išbandyk veikiančią anglišką Artūro Saulio portfolio svetainę. Redaguok failus vietoje. Pirmiausia patikrink Git būseną ir perskaityk esamus index.html, style.css, script.js bei README. Čia naudojami statiniai HTML, CSS ir JS ir GitHub Pages su sauart.eu domenu. Gerbk esamus naudotojo pakeitimus ir publikavimo nustatymus (.git, CNAME, .nojekyll). Paruošk darbą peržiūrėti GitHub Desktop. Commit ir Push atlieka Artūras.

## Medija

Perskaityk ./data/projects.json. Tai faktinis katalogas su tiksliais keliais, ne maketo pavyzdys. Laukai cover, preview, film, model, palette ir extras[].src yra URL nuo svetainės pagrindinio puslapio. HTML ir JS naudok santykinius URL su / (pvz. ./assets/projects/emotions-lighting/film.mp4). Windows kelias naudojamas tik saugyklai atidaryti. Kurk projekto puslapį project.html?id=... tame pačiame lygyje kaip index.html. Naudok pasirenkamus laukus pagal jų buvimą. Showreel įrašas skirtas pagrindinio ekrano mygtukui. Galerijoje likę devyni projektai. Transliacijų grafikos extras pateik kaip perjungiamus pavyzdžius, Kevin Render kaip papildomą Minions scenos klipą. Nepriskirk nepatvirtintų autorių kreditų. Trijų neutralių GLB aprašuose vartok „Geometry study“. SavorSphere food peržiūra rodo atrinktus tekstūruotus objektus.

## Išdėstymas

- Viršuje fiksuota kompaktiška navigacija: animuotas ArtSau ženklas, Home, Work, About, Contact. Telefone patogus meniu, klaviatūra matomas fokusas.
- Pirmame ekrane didelis „Emotions Lighting“ veidas, šalia vardas, pagrindinė eilutė „One face. Seven ways to make you feel.“ ir trumpas vaidmuo „3D artist, videographer and editor based in Kaunas, Lithuania.“ Veiksmai „Watch showreel“ ir „Explore work“. Showreel atidaro vietinį visą filmą su valdikliais.
- Pirmame ekrane rodyk tikrą cover.webp. Įdėk aiškų emocijų filmo paleidimo valdiklį. Paleidus naudok VISĄ film.mp4 nuo pradžios (galerijos trumpa peržiūra skirta kitam tikslui). Nespėliok emocijų pavadinimų ar skyrių ribų. Jei reikia papildomų viršelių, imk tikrus kadrus iš įkelto filmo.
- Tamsus fonas, šiltai baltas tekstas, viena subtili akcento spalva, DM Sans arba panašus šriftas. Darbų galerija asimetriška: plataus video kortelė šalia siauresnio modelio, kitoje eilėje proporcijos keičiasi. Filtrai All, 3D, Video Editing, Live Production. Laikyk pavadinimus ir vaidmenis matomus, o mažame ekrane naudok vieną stulpelį.
- Užvedus ant statinio paveikslo, trumpa lokali vandens bangelė iš žymeklio vietos. Judinti tik vaizdą. Galima naudoti SVG displacement su lokalia kauke. Išjungti efektą video ir 3D peržiūros metu. Bendro fono gradientas vos juda su žymekliu. Reduced motion režime sustabdyti dekoratyvinį judėjimą ir siūlyti aiškų paleidimą.

## Video ir garsas

- Kai (hover: hover) ir (pointer: fine), pointerenter paleidžia tos kortelės preview.mp4 su playsinline ir loop. Jei previewHasSound, numatytasis garsumas video.volume = 0.4. Gerbk jau pasirinktą lankytojo garsumą ir mute. Neribok pilno filmo iki 40 %.
- Pirmiausia mėgink play() norima garsine būsena. Naršyklei grąžinus NotAllowedError, iškart bandyk paleisti nutildytą peržiūrą ir rodyk prieinamą „Enable sound“ mygtuką. Jo paspaudimo įvykio metu įjunk garsą, nustatyk pasirinktą garsumą (pirmą kartą 0.4) ir paleisk. Jei ir tylus atkūrimas nepavyksta, rodyk viršelį bei rankinį Play. Įsimink mute ir garsumo pasirinkimą per sesiją. Tyliems klipams nerodyk garso įjungimo.
- Vienu metu groja vienas vaizdo šaltinis, įskaitant hero ir viso filmo grotuvą. Pointerleave sustabdo galerijos peržiūrą ir grąžina viršelį. Suvaldyk greitą perėjimą tarp kortelių ir pavėluotus play() rezultatus. Išjungiant kortelę filtru, slepiant skirtuką ar uždarant grotuvą, sustabdyk garsą. Telefone naudok atskirą preview mygtuką. Paspaudus patį video / pavadinimą, atidaryk projekto puslapį. Garso ir peržiūros valdikliai neturi aktyvuoti navigacijos.
- Projekto puslapyje visas filmas turi įprastus atkūrimo valdiklius. Showreel prireikus turi atsarginę nuorodą https://youtu.be/OKwgZ9Kt564 .

## Fonas, sinchronizuotas su emocijų vaizdu

Naudok jau pateiktą ./assets/projects/emotions-lighting/colors.json. samples įrašuose t = sekundės nuo pilno filmo pradžios, color = HEX iš to momento vaizdo. Mėginiai kas 0,25 s. Laiko šaltinis yra video.currentTime. Kas kartą pasirink du gretimus mėginius ir interpoliuok RGB. Pilnam filmui poslinkis 0, trumpam preview.mp4 pridėk 48 s (previewOffset). Kai matomas statinis viršelis, naudok coverTime = 52. Rezultatą įrašyk į tik tos sekcijos CSS kintamąjį ir naudok radialiniam gradientui už filmo. Juodo fono vaizde nepridėk baltos šviesos. Tekstas visada išlieka įskaitomas. Atnaujink per requestVideoFrameCallback arba timeupdate ir po seeked, loadedmetadata, pause, ended bei persukus peržiūrą į pradžią. Sustabdžius spalva lieka ties sustabdyto kadro laiku. Reduced motion režime išjunk parallax ir leisk pasirinkti statinį foną. Trūkstant paletės palik įprastą foną.

## Modeliai ir projekto puslapiai

Ant modelio kortelės pirmiausia cover.webp. Užvedus pelę arba aktyvavus „Explore 3D“, tingiai įkelk tik pasirinkto modelio model.glb per prisegtos versijos model-viewer arba esamą 3D biblioteką. Leisk sukti ir artinti, palik „View project“ atskirai nuo tempimo srities. Telefone aktyvuoti palietus, išsaugoti vertikalų slinkimą. Jei GLB ar WebGL nepasiekiamas, lieka viršelis. Projekto puslapyje aiškiai pateik pilną vaizdą arba modelį, vaidmenį, turimus papildomus kadrus, Back to work, Next project. Tiesioginė nuoroda ir perkrovimas privalo veikti GitHub Pages. About trumpai pristato 3D, filmavimą, montažą bei transliacijas. Contact naudok tik jau žinomus kontaktus, YouTube @SauArt3D ir Instagram @sauart3d.

## Patikra

Paleisk vietinį HTTP serverį iš saugyklos šaknies. Patikrink, ar kiekvienas manifestu nurodytas URL grąžina tinkamą turinį. Išbandyk telefoną ir desktop, naujos sesijos garso blokavimą bei „Enable sound“, 40 % reikšmę, mute išsaugojimą, greitą judėjimą per korteles, modelio tempimą, filtrus ir projekto perkrovimą. Emocijų filme persuk tarp raudonų, žalių ir violetinių kadrų ir įsitikink, kad fonas seka vaizdą ir po seek, pause bei loop. Pateik peržiūros adresą, pakeistus failus ir viską, ko nepavyko patikrinti.
