/* Importarea modul */
const express = require("express");
const path = require("path");
const fs = require("fs");
const sass = require("sass");
const sharp = require("sharp");
const { Pool } = require("pg");

/* Încărcarea variabilelor de mediu */
process.loadEnvFile(path.join(__dirname, ".env"));

/* Configurarea conexiunii la baza de date */
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

/* Gestionarea erorilor pool-ului de conexiuni */
pool.on("error", function(eroare) {
    console.error("Eroare neașteptată în pool-ul PostgreSQL:", eroare.message);
});

/* Testarea conexiunii la baza de date */
async function testeazaConexiuneBD() {
    try {
        const rezultat = await pool.query(`
            SELECT
                current_database() AS baza_date,
                current_user AS utilizator,
                (SELECT COUNT(*) FROM carti) AS numar_carti,
                (SELECT COUNT(*) FROM seturi) AS numar_seturi,
                (SELECT COUNT(*) FROM asociere_set) AS numar_asocieri
        `);

        console.log("Conexiunea la baza de date a fost realizată cu succes!");
        console.table(rezultat.rows);
    } catch (eroare) {
        console.error("Eroare la conectarea la baza de date:", eroare.message);
    }
}

// testeazaConexiuneBD();

/* Verificarea disponibilității bazei de date */
pool.query("SELECT 1")
    .then(function() {
        console.log("Baza de date PostgreSQL este disponibilă.");
    })
    .catch(function(eroare) {
        console.error("Baza de date PostgreSQL nu este disponibilă:", eroare.message);
    });

/* Preluarea categoriilor de cărți */
async function preiaCategorii() {
    const rezultat = await pool.query(`
        SELECT unnest(enum_range(NULL::gen_carti)) AS categorie
    `);

    return rezultat.rows.map(element => element.categorie);
}

/* Formatarea denumirilor categoriilor */
function formateazaCategorie(categorie) {
    if (categorie === "actiune") {
        return "Acțiune";
    }

    return categorie.charAt(0).toUpperCase() + categorie.slice(1);
}

// Testarea preluării categoriilor
// preiaCategorii()
//     .then(function(categorii) {
//         console.log("Categorii disponibile:", categorii);
//     })
//     .catch(function(eroare) {
//         console.error("Eroare la preluarea categoriilor:", eroare.message);
//     });

/* Formatarea limbii cărților */
function formateazaLimba(limba) {
    const denumiri = {
        romana: "Română",
        engleza: "Engleză"
    };

    return denumiri[limba] ?? limba ?? "Nespecificată";
}

/* Formatarea tipului de copertă */
function formateazaCoperta(coperta) {
    const denumiri = {
        brosata: "Broșată",
        cartonata: "Cartonată"
    };

    return denumiri[coperta] ?? coperta ?? "Nespecificată";
}

/* Formatarea datei în limba română */
function formateazaData(data) {
    if (!data) {
        return "Nespecificată";
    }

    const zile = [
        "Duminică", "Luni", "Marți", "Miercuri",
        "Joi", "Vineri", "Sâmbătă"
    ];

    const luni = [
        "Ianuarie", "Februarie", "Martie", "Aprilie",
        "Mai", "Iunie", "Iulie", "August",
        "Septembrie", "Octombrie", "Noiembrie", "Decembrie"
    ];

    const ziSaptamana = zile[data.getDay()];
    const zi = data.getDate();
    const luna = luni[data.getMonth()];
    const an = data.getFullYear();

    return `${ziSaptamana} ${zi} ${luna} ${an}`;
}

/* Formatarea prețurilor */
function formateazaPret(pret) {
    return Number(pret).toLocaleString("ro-RO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " lei";
}

/* Formatarea tematicilor cu diacritice */
function formateazaTematici(tematici) {
    if (!tematici || tematici.length === 0) {
        return "Nespecificate";
    }

    const denumiri = {
        "adolescenta": "adolescență",
        "aventura": "aventură",
        "calatorie in timp": "călătorie în timp",
        "cenzura": "cenzură",
        "competitie": "competiție",
        "conspiratie": "conspirație",
        "dezvoltare personala": "dezvoltare personală",
        "educatie": "educație",
        "emotii": "emoții",
        "extraterestri": "extratereștri",
        "imaginatie": "imaginație",
        "incredere": "încredere",
        "independenta": "independență",
        "invazie": "invazie",
        "monstri": "monștri",
        "muzica": "muzică",
        "natura": "natură",
        "perseverenta": "perseverență",
        "pirati": "pirați",
        "politica": "politică",
        "razboi": "război",
        "razbunare": "răzbunare",
        "recunostinta": "recunoștință",
        "roboti": "roboți",
        "sarbatori": "sărbători",
        "scoala": "școală",
        "spatiu": "spațiu",
        "speranta": "speranță",
        "stiinta": "știință",
        "supravietuire": "supraviețuire",
        "tradare": "trădare"
    };

    return tematici
        .map(tematica => denumiri[tematica] ?? tematica)
        .join(", ");
}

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
    obGalerie: null,
    intervalNoutati: 7,
    numarMaximNoutati: 6,
    folderBackup: path.join(__dirname, "backup"),
    vechimeMaximaBackup: 1440,
    intervalCuratareBackup: 5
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

/* Curățarea recursivă a backupurilor vechi */
function curataBackupuri(folder = obGlobal.folderBackup) {
    const limitaVechime =
        Date.now() - obGlobal.vechimeMaximaBackup * 60 * 1000;

    try {
        const elemente = fs.readdirSync(folder, {
            withFileTypes: true
        });

        for (const element of elemente) {
            const caleElement = path.join(folder, element.name);

            try {
                if (element.isDirectory()) {
                    curataBackupuri(caleElement);
                } else if (element.isFile()) {
                    const informatii = fs.lstatSync(caleElement);

                    if (
                        informatii.isFile() &&
                        informatii.mtimeMs < limitaVechime
                    ) {
                        fs.unlinkSync(caleElement);

                        console.log(
                            "Backup vechi șters:", caleElement
                        );
                    }
                }
            } catch (eroare) {
                console.error(
                    "Eroare la procesarea backupului:",
                    caleElement,
                    eroare.message
                );
            }
        }
    } catch (eroare) {
        console.error(
            "Eroare la citirea folderului de backup:",
            folder,
            eroare.message
        );
    }
}

/* Configurarea motorului de șabloane EJS */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

/* Preluarea adresei IP a utilizatorului */
app.use(function(req, res, next) {
    res.locals.ip = req.ip;
    next();
});

/* Transmiterea categoriilor către șabloanele EJS */
app.use(async function(req, res, next) {
    res.locals.formateazaCategorie = formateazaCategorie;
    res.locals.formateazaLimba = formateazaLimba;
    res.locals.formateazaCoperta = formateazaCoperta;
    res.locals.formateazaData = formateazaData;
    res.locals.formateazaPret = formateazaPret;
    res.locals.formateazaTematici = formateazaTematici;
    res.locals.categorii = [];

    if (req.path.startsWith("/resurse/") || req.path === "/favicon.ico") {
        return next();
    }

    try {
        // console.log("Preluare categorii pentru:", req.path);
        res.locals.categorii = await preiaCategorii();
    } catch (eroare) {
        console.error("Eroare la preluarea categoriilor:", eroare.message);
    }

    next();
});

// Testarea formatării categoriilor
// console.log(
//     ["actiune", "SF", "romance", "pentru copii", "fantasy"]
//         .map(formateazaCategorie)
// );

/* Preluarea cărților din baza de date */
async function preiaCarti(categorie = null) {
    let interogare = `
        SELECT carti.*,
            pret = MIN(pret) OVER (PARTITION BY gen_carte)
                AS cel_mai_ieftin,
            data_adaugare BETWEEN
                LOCALTIMESTAMP - ($1::integer * INTERVAL '1 day')
                AND LOCALTIMESTAMP
                AS este_noua
        FROM carti
    `;
    const parametri = [obGlobal.intervalNoutati];

    if (categorie !== null) {
        interogare += " WHERE gen_carte = $2";
        parametri.push(categorie);
    }

    interogare += " ORDER BY id";

    const rezultat = await pool.query(interogare, parametri);

    return rezultat.rows;
}

/* Preluarea datelor necesare filtrelor din catalog */
async function preiaDateFiltre(categorie = null) {
    const rezultat = await pool.query(`
        WITH carti_filtrate AS (
            SELECT *
            FROM carti
            WHERE ($1::gen_carti IS NULL OR gen_carte = $1)
        )
        SELECT
            MIN(pret) AS pret_minim,
            MAX(pret) AS pret_maxim,
            MAX(CHAR_LENGTH(titlu)) AS lungime_maxima_titlu,
            MAX(CHAR_LENGTH(descriere)) AS lungime_maxima_descriere,
            MIN(data_adaugare) AS data_minima,
            MAX(data_adaugare) AS data_maxima,

            ARRAY(
                SELECT DISTINCT autor
                FROM carti_filtrate
                WHERE autor IS NOT NULL
                ORDER BY autor
            ) AS autori,

            ARRAY(
                SELECT DISTINCT limba::text
                FROM carti_filtrate
                WHERE limba IS NOT NULL
                ORDER BY limba::text
            ) AS limbi,

            ARRAY(
                SELECT DISTINCT tip_coperta
                FROM carti_filtrate
                WHERE tip_coperta IS NOT NULL
                ORDER BY tip_coperta
            ) AS tipuri_coperta,

            ARRAY(
                SELECT DISTINCT unnest(tematici) AS tematica
                FROM carti_filtrate
                ORDER BY tematica
            ) AS tematici

        FROM carti_filtrate
    `, [categorie]);

    return rezultat.rows[0];
}

/* Testarea preluării datelor pentru filtre */
// async function testeazaDateFiltre() {
//     try {
//         const dateCatalog = await preiaDateFiltre();

//         console.log("Filtre pentru toate cărțile:");
//         console.dir(dateCatalog, { depth: null });

//         const dateFantasy = await preiaDateFiltre("fantasy");

//         console.log("Filtre pentru categoria Fantasy:");
//         console.dir(dateFantasy, { depth: null });
//     } catch (eroare) {
//         console.error("Eroare la preluarea datelor pentru filtre:",
//             eroare.message);
//     }
// }

// testeazaDateFiltre();

/* Preluarea unei cărți după ID */
async function preiaCarteDupaId(id) {
    const interogare = `
        SELECT carti.*,
            data_adaugare BETWEEN
                LOCALTIMESTAMP - ($1::integer * INTERVAL '1 day')
                AND LOCALTIMESTAMP
                AS este_noua
        FROM carti
        WHERE id = $2
    `;

    const parametri = [obGlobal.intervalNoutati, id];

    const rezultat = await pool.query(interogare, parametri);

    return rezultat.rows[0] ?? null;
}

/* Preluarea cărților similare */
async function preiaCartiSimilare(idCarte) {
    const rezultat = await pool.query(`
        SELECT c.*,
               (
                   SELECT COUNT(*)::integer
                   FROM (
                       SELECT unnest(c.tematici)
                       INTERSECT
                       SELECT unnest(referinta.tematici)
                   ) AS comune
               ) AS tematici_comune
        FROM carti c
        JOIN carti referinta ON referinta.id = $1
        WHERE c.id_opera <> referinta.id_opera
            AND c.gen_carte = referinta.gen_carte
        ORDER BY
            tematici_comune DESC,
            (c.autor = referinta.autor) DESC NULLS LAST,
            (c.limba = referinta.limba) DESC NULLS LAST,
            ABS(c.pret - referinta.pret) ASC,
            c.id ASC
        LIMIT 4
    `, [idCarte]);

    return rezultat.rows;
}

/* Preluarea edițiilor alternative ale unei cărți */
async function preiaEditiiAlternative(idCarte) {
    const rezultat = await pool.query(`
        SELECT c.id,
               c.titlu,
               c.limba,
               c.pret,
               c.stoc
        FROM carti c
        JOIN carti referinta ON referinta.id = $1
        WHERE c.id_opera = referinta.id_opera
            AND c.id <> referinta.id
        ORDER BY c.limba
    `, [idCarte]);

    return rezultat.rows;
}

/* Testarea preluării edițiilor alternative */
async function testeazaEditiiAlternative() {
    try {
        for (let id of [108, 109, 1, 30, 59]) {
            console.log("Ediții alternative pentru ID:", id);

            const editii = await preiaEditiiAlternative(id);

            console.table(editii);
        }
    } catch (eroare) {
        console.error("Eroare la preluarea edițiilor alternative:",
            eroare.message);
    }
}

// testeazaEditiiAlternative();

/* Testarea preluării cărților similare */
async function testeazaCartiSimilare() {
    try {
        const carti = await preiaCartiSimilare(108);

        console.log("Total cărți similare:", carti.length);

        console.table(carti.map(carte => ({
            id: carte.id,
            titlu: carte.titlu,
            autor: carte.autor,
            categorie: carte.gen_carte,
            limba: carte.limba,
            tematici: carte.tematici.join(", "),
            tematici_comune: carte.tematici_comune,
            pret: carte.pret
        })));
    } catch (eroare) {
        console.error("Eroare la preluarea cărților similare:",
            eroare.message);
    }
}

// testeazaCartiSimilare();

/* Testarea preluării unei cărți după ID */
async function testeazaPreluareCarte() {
    try {
        const carte = await preiaCarteDupaId(108);

        console.log("Carte existentă:");
        console.log(carte);

        const carteInexistenta = await preiaCarteDupaId(999999);

        console.log("Carte inexistentă:");
        console.log(carteInexistenta);
    } catch (eroare) {
        console.error("Eroare la preluarea cărții:", eroare.message);
    }
}

// testeazaPreluareCarte();

/* Preluarea celor mai recente cărți */
async function preiaNoutati() {
    const interogare = `
        SELECT id, titlu, autor, imagine, data_adaugare
        FROM carti
        WHERE data_adaugare BETWEEN
            LOCALTIMESTAMP - ($1::integer * INTERVAL '1 day')
            AND LOCALTIMESTAMP
        ORDER BY data_adaugare DESC, id ASC
        LIMIT $2
    `;

    const parametri = [
        obGlobal.intervalNoutati,
        obGlobal.numarMaximNoutati
    ];

    const rezultat = await pool.query(interogare, parametri);

    return rezultat.rows;
}

/* Testarea preluării noutăților */
async function testeazaPreluareNoutati() {
    try {
        const noutati = await preiaNoutati();

        console.log("Total noutăți:", noutati.length);

        console.table(noutati.map(carte => ({
            id: carte.id,
            titlu: carte.titlu,
            data_adaugare: carte.data_adaugare
        })));
    } catch (eroare) {
        console.error("Eroare la preluarea noutăților:", eroare.message);
    }
}

// testeazaPreluareNoutati();

/* Preluarea seturilor de cărți */
async function preiaSeturi(idCarte = null) {
    const rezultat = await pool.query(`
        SELECT s.*,
               COUNT(c.id)::integer AS numar_carti,
               SUM(c.pret) AS pret_initial,
               JSON_AGG(
                   JSON_BUILD_OBJECT(
                       'id', c.id,
                       'titlu', c.titlu,
                       'autor', c.autor,
                       'imagine', c.imagine,
                       'pret', c.pret
                   ) ORDER BY c.id
               ) AS carti
        FROM seturi s
        JOIN asociere_set a ON s.id = a.id_set
        JOIN carti c ON a.id_produs = c.id
        WHERE (
            $1::integer IS NULL
            OR EXISTS (
                SELECT 1
                FROM asociere_set a2
                WHERE a2.id_set = s.id
                    AND a2.id_produs = $1
            )
        )
        GROUP BY s.id
        ORDER BY s.id
    `, [idCarte]);

    const seturi = rezultat.rows;

    for (let set of seturi) {
        set.pret_initial = Number(set.pret_initial);
        set.reducere = Math.min(5, set.numar_carti) * 5;

        set.pret_final = Number(
            (set.pret_initial * (1 - set.reducere / 100)).toFixed(2)
        );
    }

    return seturi;
}

/* Testarea preluării seturilor */
async function testeazaPreluareSeturi() {
    try {
        const seturi = await preiaSeturi();

        console.log("Total seturi:", seturi.length);

        console.table(seturi.map(set => ({
            id: set.id,
            nume: set.nume_set,
            carti: set.numar_carti,
            pret_initial: set.pret_initial.toFixed(2),
            reducere: set.reducere + "%",
            pret_final: set.pret_final.toFixed(2),
            stoc: set.stoc
        })));

        console.log("Cărțile din primul set:");
        console.table(seturi[0].carti);
    } catch (eroare) {
        console.error("Eroare la preluarea seturilor:", eroare.message);
    }
}

// Apel temporar pentru testare
// testeazaPreluareSeturi();

// Testarea preluării cărților
async function testeazaPreluareCarti() {
    try {
        const toateCartile = await preiaCarti();

        console.log("Total cărți:", toateCartile.length);

        const categorii = await preiaCategorii();

        for (let categorie of categorii) {
            const carti = await preiaCarti(categorie);

            console.log(
                formateazaCategorie(categorie) + ":",
                carti.length
            );
        }
    } catch (eroare) {
        console.error("Eroare la preluarea cărților:", eroare.message);
    }
}

// testeazaPreluareCarti();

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

/* Fișierul JavaScript Bootstrap */
app.get("/bootstrap/bootstrap.bundle.min.js", function(req, res) {
    res.sendFile(path.join(
        __dirname,
        "node_modules",
        "bootstrap",
        "dist",
        "js",
        "bootstrap.bundle.min.js"
    ));
});

/* Acces la fișierele Bootstrap Icons */
app.use("/bootstrap-icons", express.static(
    path.join(__dirname, "node_modules", "bootstrap-icons", "font")
));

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
        const noutati = await preiaNoutati();

        res.render("pagini/index", {
            imaginiGalerie: imaginiGalerie,
            caleGalerie: obGlobal.obGalerie.cale_galerie,
            noutati: noutati
        });
    } catch (eroare) {
        console.error("Eroare la încărcarea paginii principale:", eroare.message);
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
        console.error("Eroare la încărcarea galeriei:", eroare.message);
        afisareEroare(res, 500);
    }
});

/* Ruta paginii Catalog */
app.get("/catalog", async function(req, res) {
    const categorie = req.query.categorie ?? null;

    try {
        if (categorie !== null) {
            const categorii = await preiaCategorii();

            if (!categorii.includes(categorie)) {
                return afisareEroare(res, 400);
            }
        }

        const carti = await preiaCarti(categorie);
        const dateFiltre = await preiaDateFiltre(categorie);

        /* Calcularea numărului de noutăți din categoria curentă */
        dateFiltre.numar_noutati = carti.filter(
            carte => carte.este_noua
        ).length;

        // console.log("Categorie:", categorie ?? "Toate cărțile");
        // console.log("Număr noutăți:", dateFiltre.numar_noutati);

        // const cartiNoi = carti.filter(carte => carte.este_noua);

        // console.log("Total cărți:", carti.length);
        // console.log("Cărți noi:", cartiNoi.length);

        // console.table(cartiNoi.map(carte => ({
        //     id: carte.id,
        //     titlu: carte.titlu,
        //     categorie: carte.gen_carte,
        //     este_noua: carte.este_noua,
        //     cel_mai_ieftin: carte.cel_mai_ieftin
        // })));

        res.render("pagini/catalog", {
            carti: carti,
            categorieSelectata: categorie,
            dateFiltre: dateFiltre
        });
    } catch (eroare) {
        console.error("Eroare la încărcarea catalogului:", eroare.message);
        afisareEroare(res, 500);
    }
});

/* Ruta paginii individuale a cărții */
app.get("/carte/:id", async function(req, res) {
    const id = Number(req.params.id);

    if (!/^\d+$/.test(req.params.id) ||
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647) {
        return afisareEroare(res, 400);
    }

    try {
        const carte = await preiaCarteDupaId(id);

        if (carte === null) {
            return afisareEroare(res, 404);
        }

        const seturi = await preiaSeturi(id);
        const cartiSimilare = await preiaCartiSimilare(id);
        const editiiAlternative = await preiaEditiiAlternative(id);

        res.render("pagini/carte", {
            carte: carte,
            seturi: seturi,
            cartiSimilare: cartiSimilare,
            editiiAlternative: editiiAlternative
        });
    } catch (eroare) {
        console.error("Eroare la încărcarea cărții:", eroare.message);
        afisareEroare(res, 500);
    }
});

/* Ruta pentru preluarea detaliilor unei cărți în format JSON */
app.get("/api/carte/:id", async function(req, res) {
    const id = Number(req.params.id);

    if (!/^\d+$/.test(req.params.id) ||
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647) {
        return res.status(400).json({
            eroare: "Identificator invalid."
        });
    }

    try {
        const carte = await preiaCarteDupaId(id);

        if (carte === null) {
            return res.status(404).json({
                eroare: "Cartea nu a fost găsită."
            });
        }

        res.json({
            ...carte,
            categorie_formatata: formateazaCategorie(carte.gen_carte),
            limba_formatata: formateazaLimba(carte.limba),
            coperta_formatata: formateazaCoperta(carte.tip_coperta),
            tematici_formatate: formateazaTematici(carte.tematici),
            data_formatata: formateazaData(carte.data_adaugare),
            pret_formatat: formateazaPret(carte.pret)
        });
    } catch (eroare) {
        console.error("Eroare la preluarea detaliilor cărții:",
            eroare.message);

        res.status(500).json({
            eroare: "Eroare internă a serverului."
        });
    }
});

/* Ruta pentru pagina seturilor de cărți */
app.get("/seturi", async function(req, res) {
    try {
        const seturi = await preiaSeturi();

        res.render("pagini/seturi", {
            seturi: seturi
        });
    } catch (eroare) {
        console.error("Eroare la încărcarea seturilor:", eroare.message);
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

/* Curățarea periodică a backupurilor */
setInterval(
    curataBackupuri,
    obGlobal.intervalCuratareBackup * 60 * 1000
);

/* Pornirea serverului */
app.listen(port, function() {
    console.log("Serverul rulează la http://localhost:" + port);
});