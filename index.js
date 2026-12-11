/* Importarea modulului Express */
const express = require("express");
const path = require("path");
const fs = require("fs");

/* Crearea aplicației Express */
const app = express();

/* Configurarea portului serverului */
const port = 8080;

/* Obiectul global al aplicației */
const obGlobal = {
    obErori: null,
    mentenanta: false
};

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

/* Ruta pentru favicon */
app.get("/favicon.ico", function(req, res) {
    res.sendFile(path.join(__dirname, "resurse", "ico", "favicon.ico"));
});

/* Rutele paginii principale */
app.get(["/", "/index", "/home"], function(req, res) {
    res.render("pagini/index");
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