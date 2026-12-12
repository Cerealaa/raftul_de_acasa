/* Importarea modulului Express */
const express = require("express");
const path = require("path");
const fs = require("fs");
const sass = require("sass");
const sharp = require("sharp");

/* Crearea aplicației Express */
const app = express();

/* Configurarea portului serverului */
const port = 8080;

/* Obiectul global al aplicației */
const obGlobal = {
    obErori: null,
    mentenanta: false,
    folderScss: path.join(__dirname, "resurse", "scss"),
    folderCss: path.join(__dirname, "resurse", "css"),
    obGalerie: null
};

// console.log(obGlobal.folderScss);
// console.log(obGlobal.folderCss);

/* Inițializarea informațiilor despre erori */
function initErori() {
    const caleFisier = path.join(__dirname, "resurse", "json", "erori.json");
    const continutFisier = fs.readFileSync(caleFisier, "utf-8");

    obGlobal.obErori = JSON.parse(continutFisier);

    const caleBaza = obGlobal.obErori.cale_baza;

    obGlobal.obErori.eroare_default.imagine = path.posix.join(
        caleBaza,
        obGlobal.obErori.eroare_default.imagine
    );

    for (let eroare of obGlobal.obErori.info_erori) {
        eroare.imagine = path.posix.join(caleBaza, eroare.imagine);
    }
}

initErori();

// console.log(obGlobal.obErori);

/* Inițializarea informațiilor despre galerie */
function initGalerie() {
    const caleJson = path.join(__dirname, "resurse", "json", "galerie.json");
    const continut = fs.readFileSync(caleJson, "utf8");

    obGlobal.obGalerie = JSON.parse(continut);

    const folderGalerie = path.join(__dirname, obGlobal.obGalerie.cale_galerie);

    if (!fs.existsSync(folderGalerie) || !fs.statSync(folderGalerie).isDirectory()) {
        console.error("Directorul galeriei nu există sau nu este valid:", folderGalerie);
        return;
    }

    for (let imagine of obGlobal.obGalerie.imagini) {
        const caleImagine = path.join(folderGalerie, imagine.cale_relativa);

        if (!fs.existsSync(caleImagine) || !fs.statSync(caleImagine).isFile()) {
            console.error("Imaginea galeriei lipsește sau nu este un fișier:", caleImagine);
        }
    }
}

initGalerie();

// console.log(obGlobal.obGalerie.cale_galerie);
// console.log(obGlobal.obGalerie.imagini.length);

/* Generarea variantelor redimensionate ale imaginilor */
async function genereazaImagini(imagine) {
    try {
        const folderGalerie = path.join(__dirname, obGlobal.obGalerie.cale_galerie);

        const folderMedii = path.join(folderGalerie, "imagini_medii");
        const folderMici = path.join(folderGalerie, "imagini_mici");

        fs.mkdirSync(folderMedii, { recursive: true });
        fs.mkdirSync(folderMici, { recursive: true });

        const caleOriginala = path.join(folderGalerie, imagine.cale_relativa);
        const caleMedie = path.join(folderMedii, imagine.cale_relativa);
        const caleMica = path.join(folderMici, imagine.cale_relativa);

        if (!fs.existsSync(caleOriginala)) {
            throw new Error("Imaginea originală nu există.");
        }

        if (!fs.existsSync(caleMedie)) {
            await sharp(caleOriginala)
                .resize(320, 240)
                .toFile(caleMedie);
        }

        if (!fs.existsSync(caleMica)) {
            await sharp(caleOriginala)
                .resize(240, 180)
                .toFile(caleMica);
        }

        return true;
    } catch (eroare) {
        console.error("Eroare la prelucrarea imaginii:", imagine.cale_relativa, eroare.message);
        return false;
    }
}

// Testarea filtrării imaginilor pentru toate cele 24 de ore
// for (let ora = 0; ora < 24; ora++) {
//     const imagini = filtreazaImagini(ora);

//     console.log("Ora:", ora, "| Număr de imagini:", imagini.length);
// }

/* Selectarea imaginilor în funcție de ora curentă */
// function filtreazaImagini() {
//    const oraCurenta = new Date().getHours();

function filtreazaImagini(oraCurenta = new Date().getHours()) {

    const imaginiFiltrate = obGlobal.obGalerie.imagini.filter(function(imagine) {
        return imagine.intervale_ore.some(function(interval) {
            return oraCurenta >= interval[0] && oraCurenta <= interval[1];
        });
    });

    // if (imaginiFiltrate.length % 2 !== 0) {
    //     imaginiFiltrate.pop();
    // }

    return imaginiFiltrate;
}

// Testarea filtrării imaginilor în funcție de oră
// const oreTest = [0, 7, 8, 14, 17, 18, 23];

// for (let ora of oreTest) {
//     const imagini = filtreazaImagini(ora);

//     console.log("Ora:", ora);
//     console.log("Număr de imagini:", imagini.length);
//     console.log(imagini.map(imagine => imagine.nume_imag));
// }

/* Pregătirea imaginilor pentru afișarea galeriei */
// async function pregatesteGalerie() {
//     const imaginiSelectate = filtreazaImagini();

async function pregatesteGalerie(oraCurenta = new Date().getHours()) {
    const imaginiSelectate = filtreazaImagini(oraCurenta);
    const imaginiValide = [];

    for (let imagine of imaginiSelectate) {
        const rezultat = await genereazaImagini(imagine);

        if (rezultat) {
            imaginiValide.push(imagine);
        }
    }

    if (imaginiValide.length % 2 !== 0) {
        imaginiValide.pop();
    }

    return imaginiValide;
}

/* Testarea galeriei pentru toate orele zilei */
// async function testeazaGalerie() {
//     for (let ora = 0; ora < 24; ora++) {
//         const imaginiFiltrate = filtreazaImagini(ora);
//         const imaginiPregatite = await pregatesteGalerie(ora);

//         console.log(
//             "Ora:", ora,
//             "| Selectate:", imaginiFiltrate.length,
//             "| Afișate:", imaginiPregatite.length,
//             "| Număr par:", imaginiPregatite.length % 2 === 0
//         );
//     }
// }

// testeazaGalerie();

/* Afișarea personalizată a erorilor */
function afisareEroare(res, identificator, titlu, text, imagine) {
    const eroare = obGlobal.obErori.info_erori.find(
        element => element.identificator === identificator
        // function(element) {
            // return element.identificator === identificator;
            // }
    );

    const eroareDefault = obGlobal.obErori.eroare_default;

    const titluFinal = titlu ?? eroare?.titlu ?? eroareDefault.titlu;
    const textFinal = text ?? eroare?.text ?? eroareDefault.text;
    const imagineFinal = imagine ?? eroare?.imagine ?? eroareDefault.imagine;

    if (eroare?.status) {
        res.status(eroare.identificator);
    }

    res.render("pagini/eroare", {
        titlu: titluFinal,
        text: textFinal,
        imagine: imagineFinal
    });
}

/* Compilarea fișierelor SCSS în CSS */
function compileazaScss(caleScss, caleCss) {
    if (!path.isAbsolute(caleScss)) {
        caleScss = path.join(obGlobal.folderScss, caleScss);
    }

    if (!caleCss) {
        caleCss = path.parse(caleScss).name + ".css";
    }

    if (!path.isAbsolute(caleCss)) {
        caleCss = path.join(obGlobal.folderCss, caleCss);
    }

    if (fs.existsSync(caleCss)) {
        const timestamp = Date.now();
        const numeBackup = path.parse(caleCss).name + "_" + timestamp + ".css";
        const folderBackup = path.join(__dirname, "backup", "resurse", "css");
        const caleBackup = path.join(folderBackup, numeBackup);

        try {
            fs.mkdirSync(folderBackup, { recursive: true });
            fs.copyFileSync(caleCss, caleBackup);
        } catch (eroare) {
            console.error("Eroare la realizarea backupului:", eroare.message);
            return;
        }
    }

    const rezultat = sass.compile(caleScss, {
        loadPaths: [path.join(__dirname, "node_modules")],
        quietDeps: true,
        silenceDeprecations: ["import"]
    });
    fs.writeFileSync(caleCss, rezultat.css);
}

/* Configurarea motorului de șabloane EJS */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

/* Preluarea adresei IP a utilizatorului */
app.use(function(req, res, next) {
    res.locals.ip = req.ip;
    next();
});

/* Interzicerea accesului direct la fișierele EJS */
app.use(function(req, res, next) {
    let cale;

    try {
        cale = decodeURIComponent(req.path);
    } catch (eroare) {
        return afisareEroare(res, 400);
    }

    if (/\.ejs$/i.test(cale)) {
        return afisareEroare(res, 400);
    }

    next();
});

/* Interzicerea accesului direct la directoarele cu resurse */
app.use("/resurse", function(req, res, next) {
    const directorResurse = path.join(__dirname, "resurse");
    const cale = path.resolve(directorResurse, "." + req.path);

    if (cale !== directorResurse &&
        !cale.startsWith(directorResurse + path.sep)) {
        return afisareEroare(res, 403);
    }

    if (fs.existsSync(cale) && fs.statSync(cale).isDirectory()) {
        return afisareEroare(res, 403);
    }

    next();
});

/* Configurarea resurselor statice */
app.use("/resurse", express.static(path.join(__dirname, "resurse")));

/* Gestionarea modului de mentenanță */
app.use(function(req, res, next) {
    if (obGlobal.mentenanta) {
        res.set("Retry-After", "3600");
        return afisareEroare(res, 503);
    }
    next();
});

/* Afișarea căilor directoarelor și fișierului */
console.log("Directorul fișierului index.js:", __dirname);
console.log("Calea fișierului index.js:", __filename);
console.log("Directorul curent de lucru:", process.cwd());

/* Crearea automată a directoarelor necesare */
const vect_foldere = ["temp", "logs", "backup", "fisiere_uploadate"];
for (let folder of vect_foldere) {
    const caleFolder = path.join(__dirname, folder);

    if (!fs.existsSync(caleFolder)) {
        fs.mkdirSync(caleFolder);
    }
}

/* Compilarea automată a fișierelor SCSS la pornirea serverului */
const fisiereScss = fs.readdirSync(obGlobal.folderScss);

for (let fisier of fisiereScss) {
    if (fisier.endsWith(".scss")) {
        try {
            compileazaScss(fisier);
        } catch (eroare) {
            console.error("Eroare la compilarea SCSS:", eroare.message);
        }
    }
}

/* Monitorizarea modificărilor fișierelor SCSS */
const temporizatoareScss = {};

fs.watch(obGlobal.folderScss, function(eveniment, fisier) {
    if (fisier && fisier.endsWith(".scss")) {
        clearTimeout(temporizatoareScss[fisier]);

        temporizatoareScss[fisier] = setTimeout(function() {
            const caleScss = path.join(obGlobal.folderScss, fisier);

            if (fs.existsSync(caleScss)) {
                try {
                    compileazaScss(fisier);
                } catch (eroare) {
                    console.error("Eroare la compilarea SCSS:", eroare.message);
                }
            }

            delete temporizatoareScss[fisier];
        }, 200);
    }
});

/* Ruta pentru favicon */
app.get("/favicon.ico", function(req, res) {
    res.sendFile(path.join(__dirname, "resurse", "ico", "favicon.ico"));
});

/* Rutele paginii principale */
app.get(["/", "/index", "/home"], async function(req, res) {
    try {
        const imaginiGalerie = await pregatesteGalerie();

        res.render("pagini/index", {
            imaginiGalerie: imaginiGalerie,
            caleGalerie: obGlobal.obGalerie.cale_galerie
        });
    } catch (eroare) {
        console.error("Eroare la pregătirea galeriei:", eroare.message);
        afisareEroare(res, 500);
    }
});

/* Ruta paginii dedicate galeriei */
app.get("/galerie", async function(req, res) {
    try {
        const imaginiGalerie = await pregatesteGalerie();

        res.render("pagini/galerie", {
            imaginiGalerie: imaginiGalerie,
            caleGalerie: obGlobal.obGalerie.cale_galerie
        });
    } catch (eroare) {
        console.error("Eroare la pregătirea galeriei:", eroare.message);
        afisareEroare(res, 500);
    }
});

/* Gestionarea paginilor retrase definitiv */
app.get("/oferte-black-friday", function(req, res) {
    afisareEroare(res, 410);
});

/* Ruta generală pentru paginile site-ului */
app.get("/*pagina", function(req, res) {
    const pagina = req.params.pagina.join("/");

    if (!/^[a-zA-Z0-9_-]+$/.test(pagina) || pagina === "eroare") {
        return afisareEroare(res, 404);
    }

    res.render("pagini/" + pagina, function(eroare, rezultatRandare) {
        if (eroare) {
            if (eroare.message.startsWith("Failed to lookup view")) {
                afisareEroare(res, 404);
            } else {
                console.error(eroare);
                afisareEroare(res, 500);
            }
        } else {
            res.send(rezultatRandare);
        }
    });
});

/* Pornirea serverului */
app.listen(port, function() {
    console.log("Serverul rulează la http://localhost:" + port);
});