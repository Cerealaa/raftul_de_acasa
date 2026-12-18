/* Filtrarea cărților din catalog */

// console.log("Scriptul pentru filtrarea catalogului a fost încărcat.");

/* Elementele principale ale secțiunii de filtrare */
const formularFiltre = document.getElementById("formular-filtre");
const containerFiltre = document.getElementById("container-filtre");
const butonFiltrare = document.getElementById("buton-filtrare");
const butonSortareCrescatoare = document.getElementById("buton-sortare-crescatoare");
const butonSortareDescrescatoare = document.getElementById("buton-sortare-descrescatoare");
const butonSortarePersonalizata = document.getElementById("buton-sortare-personalizata");
const butonCalcularePreturi = document.getElementById("buton-calculare-preturi");
const butonResetare = document.getElementById("buton-resetare");
const listaFiltreActive = document.getElementById("lista-filtre-active");
const eliminaFiltruCategorie = document.getElementById("elimina-filtru-categorie");
const numarRezultate = document.getElementById("numar-rezultate");
const mesajFaraRezultate = document.getElementById("mesaj-fara-rezultate");

/* Cărțile din catalog */
const gridCarti = document.getElementById("grid-carti");
const carduriCarti = Array.from(gridCarti.querySelectorAll(".card-carte"));

/* Elementele de paginare */
const containerPaginare = document.getElementById("container-paginare");
const informatiiPaginare = document.getElementById("informatii-paginare");
const listaPaginare = document.getElementById("lista-paginare");
const indicatorPaginaCurenta = document.getElementById("indicator-pagina-curenta");
const butonPaginaAnterioara = document.getElementById("buton-pagina-anterioara");
const butonPaginaUrmatoare = document.getElementById("buton-pagina-urmatoare");

/* Inputurile de filtrare */
const filtruCategorie = document.getElementById("filtru-categorie");
const filtruDescriere = document.getElementById("filtru-descriere");
const filtruAutor = document.getElementById("filtru-autor");
const filtruPret = document.getElementById("filtru-pret");
const filtreLimba = formularFiltre.querySelectorAll('input[name="limba"]');
const filtruNoutati = document.getElementById("filtru-noutati");
const filtruTitlu = document.getElementById("filtru-titlu");
const filtruCoperta = document.getElementById("filtru-coperta");
const filtruTematici = document.getElementById("filtru-tematici");

/* Inputurile de sortare personalizată */
const criteriuSortarePrincipal = document.getElementById("criteriu-sortare-principal");
const criteriuSortareSecundar = document.getElementById("criteriu-sortare-secundar");
const sensuriSortarePrincipala = formularFiltre.querySelectorAll('input[name="sens-sortare-principal"]');
const sensuriSortareSecundara = formularFiltre.querySelectorAll('input[name="sens-sortare-secundar"]');

/* Elemente auxiliare ale filtrelor */
const valoarePret = document.getElementById("valoare-pret");
const listaAutori = document.getElementById("lista-autori");
const eroareTitlu = document.getElementById("eroare-titlu");
const eroareDescriere = document.getElementById("eroare-descriere");
const eroareAutor = document.getElementById("eroare-autor");
const containerEroareFiltre = document.getElementById("container-eroare-filtre");
const eroareFiltre = document.getElementById("eroare-filtre");

/* Starea filtrelor aplicate */
let filtreAplicate = null;
let temporizatorRezultatCalcul = null;

/* Configurarea paginării */
const numarCartiPePagina = 12;
let paginaCurenta = 1;
let numarPagini = 1;

/* Normalizarea textului pentru filtrare */
function normalizeazaText(text) {
    return String(text ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

/* Afișarea unei erori individuale de validare */
function afiseazaEroareInput(input, elementEroare, mesaj) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");

    elementEroare.textContent = mesaj;
}

/* Eliminarea unei erori individuale de validare */
function eliminaEroareInput(input) {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
}

/* Afișarea mesajului general de validare */
function afiseazaEroareGenerala(mesaj) {
    eroareFiltre.textContent = mesaj;
    containerEroareFiltre.classList.remove("d-none");
}

/* Eliminarea mesajului general de validare */
function eliminaEroareGenerala() {
    containerEroareFiltre.classList.add("d-none");
    eroareFiltre.textContent = "";
}

/* Verificarea caracterelor permise în câmpurile textuale */
function contineCaracterePermise(text) {
    return /^[\p{L}\p{M}\p{N} .,;:!?'"’‘„“”()\-–—]*$/u.test(text);
}

/* Validarea filtrului pentru descriere */
function valideazaDescriere() {
    const descriere = filtruDescriere.value;

    if (descriere.length > filtruDescriere.maxLength) {
        afiseazaEroareInput(
            filtruDescriere,
            eroareDescriere,
            "Textul introdus depășește lungimea maximă permisă."
        );

        return false;
    }

    if (!contineCaracterePermise(descriere)) {
        afiseazaEroareInput(
            filtruDescriere,
            eroareDescriere,
            "Textul conține caractere nepermise."
        );

        return false;
    }

    eliminaEroareInput(filtruDescriere);

    return true;
}

/* Validarea filtrului pentru autor */
function valideazaAutor() {
    const autor = normalizeazaText(filtruAutor.value);

    if (autor === "") {
        eliminaEroareInput(filtruAutor);

        return true;
    }

    const autorExistent = Array.from(listaAutori.options).some(
        optiune => normalizeazaText(optiune.value) === autor
    );

    if (!autorExistent) {
        afiseazaEroareInput(
            filtruAutor,
            eroareAutor,
            "Selectează un autor din lista disponibilă sau lasă câmpul necompletat."
        );

        return false;
    }

    eliminaEroareInput(filtruAutor);

    return true;
}

/* Validarea filtrului pentru titlu */
function valideazaTitlu() {
    const titlu = filtruTitlu.value;

    if (titlu.length > filtruTitlu.maxLength) {
        afiseazaEroareInput(
            filtruTitlu,
            eroareTitlu,
            "Titlul depășește lungimea maximă permisă."
        );

        return false;
    }

    if (!contineCaracterePermise(titlu) || /[\r\n]/.test(titlu)) {
        afiseazaEroareInput(
            filtruTitlu,
            eroareTitlu,
            "Titlul conține caractere nepermise sau mai multe rânduri."
        );

        return false;
    }

    eliminaEroareInput(filtruTitlu);

    return true;
}

/* Validarea filtrului pentru preț */
function valideazaPret() {
    const pret = filtruPret.valueAsNumber;
    const pretMinim = Number(filtruPret.min);
    const pretMaxim = Number(filtruPret.max);

    return Number.isFinite(pret) &&
        pret >= pretMinim &&
        pret <= pretMaxim;
}

/* Validarea filtrului pentru limbă */
function valideazaLimba() {
    const limbiSelectate = Array.from(filtreLimba).filter(
        optiune => optiune.checked
    );

    return limbiSelectate.length === 1;
}

/* Validarea filtrului pentru tipul copertei */
function valideazaCoperta() {
    return filtruCoperta.selectedIndex >= 0;
}

/* Validarea filtrului pentru tematici */
function valideazaTematici() {
    return Array.from(filtruTematici.selectedOptions).every(
        optiune => optiune.value.trim() !== "" && !optiune.disabled
    );
}

/* Validarea tuturor filtrelor din formular */
function valideazaFiltre() {
    eliminaEroareGenerala();

    const descriereValida = valideazaDescriere();
    const autorValid = valideazaAutor();
    const titluValid = valideazaTitlu();

    const eroriGenerale = [];

    if (!valideazaPret()) {
        eroriGenerale.push("Prețul selectat nu este valid.");
    }

    if (!valideazaLimba()) {
        eroriGenerale.push("Selectează o opțiune pentru limbă.");
    }

    if (!valideazaCoperta()) {
        eroriGenerale.push("Selectează un tip de copertă valid.");
    }

    if (!valideazaTematici()) {
        eroriGenerale.push("Tematicile selectate nu sunt valide.");
    }

    if (eroriGenerale.length > 0) {
        afiseazaEroareGenerala(eroriGenerale.join(" "));
    }

    return descriereValida &&
        autorValid &&
        titluValid &&
        eroriGenerale.length === 0;
}

/* Eliminarea valorilor textuale invalide restaurate din URL */
function corecteazaFiltreDinUrl() {
    if (!valideazaDescriere()) {
        filtruDescriere.value = "";
        eliminaEroareInput(filtruDescriere);
    }

    if (!valideazaAutor()) {
        filtruAutor.value = "";
        eliminaEroareInput(filtruAutor);
    }

    if (!valideazaTitlu()) {
        filtruTitlu.value = "";
        eliminaEroareInput(filtruTitlu);
    }
}

/* Formatarea prețului în browser */
function formateazaPret(pret) {
    return Number(pret).toLocaleString("ro-RO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " lei";
}

/* Actualizarea valorii afișate pentru slider */
function actualizeazaValoarePret() {
    valoarePret.textContent = formateazaPret(filtruPret.value);
}

filtruPret.addEventListener("input", actualizeazaValoarePret);

actualizeazaValoarePret();

/* Preluarea valorilor curente ale filtrelor */
function preiaValoriFiltre() {
    const limbaSelectata = formularFiltre.querySelector(
        'input[name="limba"]:checked'
    );

    return {
        descriere: filtruDescriere.value.trim(),
        autor: filtruAutor.value.trim(),
        pretMaxim: Number(filtruPret.value),
        limba: limbaSelectata?.value ?? "",
        noutati: !filtruNoutati.disabled && filtruNoutati.checked,
        titlu: filtruTitlu.value.trim(),
        coperta: filtruCoperta.value,
        tematici: Array.from(
            filtruTematici.selectedOptions,
            optiune => optiune.value
        )
    };
}

/* Sincronizarea formularului cu valorile filtrelor */
function seteazaValoriFiltre(filtre) {
    filtruDescriere.value = filtre.descriere;
    filtruAutor.value = filtre.autor;
    filtruPret.value = filtre.pretMaxim;
    filtruNoutati.checked = !filtruNoutati.disabled && filtre.noutati;
    filtruTitlu.value = filtre.titlu;
    filtruCoperta.value = filtre.coperta;

    for (let radio of filtreLimba) {
        radio.checked = radio.value === filtre.limba;
    }

    for (let optiune of filtruTematici.options) {
        optiune.selected = filtre.tematici.includes(optiune.value);
    }

    actualizeazaValoarePret();
}

/* Restaurarea valorilor implicite ale filtrelor */
function reseteazaValoriFiltre() {
    seteazaValoriFiltre({
        descriere: "",
        autor: "",
        pretMaxim: Number(filtruPret.max),
        limba: "",
        noutati: false,
        titlu: "",
        coperta: "",
        tematici: []
    });
}

/* Preluarea proprietăților unei cărți din card */
function preiaDateCarte(card) {
    return {
        descriere: card.querySelector(".descriere-carte").textContent.trim(),
        autor: card.querySelector(".autor-carte").textContent.trim(),
        pret: Number(card.querySelector(".pret-carte").dataset.pret),
        nrPagini: Number(card.querySelector(".nr-pagini").textContent.trim()),
        limba: card.dataset.limba,
        noutate: card.dataset.noutate === "true",
        titlu: card.querySelector(".titlu-carte").textContent.trim(),
        coperta: card.dataset.coperta,
        tematici: JSON.parse(card.dataset.tematici)
    };
}

/* Sincronizarea criteriilor disponibile pentru sortare */
function actualizeazaCriteriiSortare() {
    for (let optiune of criteriuSortarePrincipal.options) {
        optiune.disabled =
            optiune.value === criteriuSortareSecundar.value;
    }

    for (let optiune of criteriuSortareSecundar.options) {
        optiune.disabled =
            optiune.value === criteriuSortarePrincipal.value;
    }
}

/* Restaurarea valorilor implicite ale sortării */
function reseteazaValoriSortare() {
    criteriuSortarePrincipal.value = "titlu";
    criteriuSortareSecundar.value = "raport";

    for (let optiune of sensuriSortarePrincipala) {
        optiune.checked = optiune.value === "asc";
    }

    for (let optiune of sensuriSortareSecundara) {
        optiune.checked = optiune.value === "asc";
    }

    actualizeazaCriteriiSortare();
}

/* Preluarea opțiunilor de sortare personalizată */
function preiaValoriSortare() {
    const sensPrincipal = Array.from(sensuriSortarePrincipala).find(
        optiune => optiune.checked
    );

    const sensSecundar = Array.from(sensuriSortareSecundara).find(
        optiune => optiune.checked
    );

    return {
        criteriuPrincipal: criteriuSortarePrincipal.value,
        criteriuSecundar: criteriuSortareSecundar.value,
        sensPrincipal: sensPrincipal?.value ?? "",
        sensSecundar: sensSecundar?.value ?? ""
    };
}

/* Validarea opțiunilor de sortare personalizată */
function valideazaSortare(sortare) {
    const criteriiPermise = ["titlu", "pret", "nrPagini", "raport"];
    const sensuriPermise = ["asc", "desc"];

    if (!criteriiPermise.includes(sortare.criteriuPrincipal) ||
        !criteriiPermise.includes(sortare.criteriuSecundar)) {
        afiseazaEroareGenerala(
            "Selectează două criterii de sortare valide."
        );

        return false;
    }

    if (sortare.criteriuPrincipal === sortare.criteriuSecundar) {
        afiseazaEroareGenerala(
            "Criteriile de sortare trebuie să fie diferite."
        );

        return false;
    }

    if (!sensuriPermise.includes(sortare.sensPrincipal) ||
        !sensuriPermise.includes(sortare.sensSecundar)) {
        afiseazaEroareGenerala(
            "Selectează o direcție pentru fiecare criteriu de sortare."
        );

        return false;
    }

    return true;
}

/* Compararea a două cărți după un criteriu de sortare */
function comparaCarti(carteA, carteB, criteriu) {
    switch (criteriu) {
        case "titlu":
            return carteA.titlu.localeCompare(
                carteB.titlu,
                "ro",
                { sensitivity: "base" }
            );

        case "pret":
            return carteA.pret - carteB.pret;

        case "nrPagini":
            return carteA.nrPagini - carteB.nrPagini;

        case "raport":
            return carteA.nrPagini / carteA.pret -
                carteB.nrPagini / carteB.pret;

        default:
            return 0;
    }
}

/* Sortarea cărților după două criterii și direcțiile acestora */
function sorteazaCarti(
    sensPrincipal,
    criteriuPrincipal = "titlu",
    criteriuSecundar = "raport",
    sensSecundar = sensPrincipal
) {
    if (!valideazaFiltre()) {
        return;
    }

    const directiePrincipala = sensPrincipal === "asc" ? 1 : -1;
    const directieSecundara = sensSecundar === "asc" ? 1 : -1;
    const carduriSortate = [...carduriCarti];

    carduriSortate.sort(function(cardA, cardB) {
        const carteA = preiaDateCarte(cardA);
        const carteB = preiaDateCarte(cardB);

        const comparatiePrincipala = comparaCarti(
            carteA,
            carteB,
            criteriuPrincipal
        );

        if (comparatiePrincipala !== 0) {
            return comparatiePrincipala * directiePrincipala;
        }

        return comparaCarti(
            carteA,
            carteB,
            criteriuSecundar
        ) * directieSecundara;
    });

    for (let card of carduriSortate) {
        gridCarti.appendChild(card);
    }

    aplicaPaginare(1);
}

/* Restaurarea ordinii inițiale a cărților */
function restaureazaOrdineCarti() {
    for (let card of carduriCarti) {
        gridCarti.appendChild(card);
    }
}

/* Resetarea completă a filtrelor și a sortării */
function reseteazaCatalog() {
    reseteazaValoriFiltre();
    reseteazaValoriSortare();
    restaureazaOrdineCarti();

    valideazaFiltre();
    aplicaFiltre();

    clearTimeout(temporizatorRezultatCalcul);
    temporizatorRezultatCalcul = null;

    const containerRezultat = document.getElementById("rezultat-calcul");

    if (containerRezultat) {
        containerRezultat.remove();
    }
}

/* Calcularea statisticilor pentru prețurile cărților filtrate */
function calculeazaPreturi() {
    const preturi = carduriCarti
        .filter(card => !card.classList.contains("d-none"))
        .map(card => preiaDateCarte(card).pret);

    if (preturi.length === 0) {
        return null;
    }

    const total = preturi.reduce(
        (suma, pret) => suma + pret,
        0
    );

    return {
        numarCarti: preturi.length,
        total: total,
        medie: total / preturi.length,
        minim: Math.min(...preturi),
        maxim: Math.max(...preturi)
    };
}

/* Formatarea valorilor monetare rezultate din calcule */
function formateazaPretCalcul(pret) {
    return pret.toLocaleString("ro-RO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " lei";
}

/* Afișarea temporară a rezultatului calculelor */
function afiseazaRezultatCalcul(rezultat) {
    clearTimeout(temporizatorRezultatCalcul);

    const containerExistent = document.getElementById("rezultat-calcul");

    if (containerExistent) {
        containerExistent.remove();
    }

    const container = document.createElement("div");
    container.id = "rezultat-calcul";
    container.classList.add("ascuns-la-printare");
    container.setAttribute("role", "status");

    const titlu = document.createElement("h3");
    titlu.textContent = "Statistica prețurilor";
    container.appendChild(titlu);

    const mesaj = document.createElement("p");

    if (rezultat === null) {
        mesaj.textContent = "Nu există cărți pentru efectuarea calculelor.";
        container.appendChild(mesaj);
    } else {
        mesaj.textContent = rezultat.numarCarti === 1
            ? "1 carte inclusă în calcul"
            : `${rezultat.numarCarti} cărți incluse în calcul`;

        container.appendChild(mesaj);

        const valori = [
            ["Total", rezultat.total],
            ["Medie", rezultat.medie],
            ["Minim", rezultat.minim],
            ["Maxim", rezultat.maxim]
        ];

        const lista = document.createElement("ul");

        for (const [eticheta, valoare] of valori) {
            const element = document.createElement("li");
            const denumire = document.createElement("strong");

            denumire.textContent = eticheta + ": ";

            element.appendChild(denumire);
            element.appendChild(
                document.createTextNode(formateazaPretCalcul(valoare))
            );

            lista.appendChild(element);
        }

        container.appendChild(lista);
    }

    document.body.appendChild(container);

    temporizatorRezultatCalcul = setTimeout(function() {
        container.remove();
        temporizatorRezultatCalcul = null;
    }, 2000);
}

/* Verificarea condițiilor de filtrare */
function respectaFiltrele(carte, filtre) {
    const respectaDescrierea =
        normalizeazaText(carte.descriere)
            .includes(normalizeazaText(filtre.descriere));

    const respectaAutorul =
        filtre.autor === "" ||
        normalizeazaText(carte.autor) === normalizeazaText(filtre.autor);

    const respectaPretul =
        carte.pret <= filtre.pretMaxim;

    const respectaLimba =
        filtre.limba === "" || carte.limba === filtre.limba;

    const respectaNoutatea =
        !filtre.noutati || carte.noutate;

    const respectaTitlul =
        normalizeazaText(carte.titlu)
            .startsWith(normalizeazaText(filtre.titlu));

    const respectaCoperta =
        filtre.coperta === "" || carte.coperta === filtre.coperta;

    const respectaTematicile =
        filtre.tematici.length === 0 ||
        filtre.tematici.some(tematica => carte.tematici.includes(tematica));

    return respectaDescrierea &&
        respectaAutorul &&
        respectaPretul &&
        respectaLimba &&
        respectaNoutatea &&
        respectaTitlul &&
        respectaCoperta &&
        respectaTematicile;
}

/* Actualizarea numărului de rezultate și a mesajului informativ */
function actualizeazaRezultate() {
    const numarCartiVizibile = carduriCarti.filter(
        card => !card.classList.contains("d-none")
    ).length;

    numarRezultate.textContent = numarCartiVizibile;

    mesajFaraRezultate.classList.toggle(
        "d-none",
        numarCartiVizibile !== 0
    );
}

/* Preluarea cărților care respectă filtrele aplicate */
function preiaCartiFiltrate() {
    return Array.from(
        gridCarti.querySelectorAll(".card-carte")
    ).filter(card => !card.classList.contains("d-none"));
}

/* Afișarea cărților corespunzătoare paginii curente */
function aplicaPaginare(pagina = 1) {
    const cartiFiltrate = preiaCartiFiltrate();
    const numarCarti = cartiFiltrate.length;

    numarPagini = Math.ceil(numarCarti / numarCartiPePagina);

    paginaCurenta = Math.max(
        1,
        Math.min(pagina, numarPagini)
    );

    const indexInceput = (paginaCurenta - 1) * numarCartiPePagina;
    const indexSfarsit = indexInceput + numarCartiPePagina;

    const cartiPaginaCurenta = cartiFiltrate.slice(
        indexInceput,
        indexSfarsit
    );

    for (let card of carduriCarti) {
        card.classList.toggle(
            "ascuns-prin-paginare",
            !cartiPaginaCurenta.includes(card)
        );
    }

    actualizeazaControalePaginare();
}

/* Navigarea către o altă pagină a catalogului */
function schimbaPagina(pagina) {
    aplicaPaginare(pagina);

    document.getElementById("lista-carti").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* Crearea unui buton de paginare pentru desktop */
function creeazaButonPaginare(
    text,
    pagina,
    dezactivat = false,
    activ = false,
    eticheta = ""
) {
    const element = document.createElement("li");
    element.classList.add("page-item");

    const buton = document.createElement("button");
    buton.type = "button";
    buton.classList.add("page-link");
    buton.textContent = text;
    buton.disabled = dezactivat;

    buton.setAttribute(
        "aria-label",
        eticheta || `Pagina ${pagina}`
    );

    if (dezactivat) {
        element.classList.add("disabled");
    }

    if (activ) {
        element.classList.add("active");
        buton.setAttribute("aria-current", "page");
    }

    buton.addEventListener("click", function() {
        schimbaPagina(pagina);
    });

    element.appendChild(buton);

    return element;
}

/* Actualizarea controalelor de paginare */
function actualizeazaControalePaginare() {
    const numarCarti = preiaCartiFiltrate().length;

    containerPaginare.classList.toggle(
        "d-none",
        numarPagini <= 1
    );

    listaPaginare.replaceChildren();

    if (numarPagini <= 1) {
        informatiiPaginare.textContent = "";
        indicatorPaginaCurenta.textContent = "";
        return;
    }

    const inceput = (paginaCurenta - 1) * numarCartiPePagina + 1;
    const sfarsit = Math.min(
        paginaCurenta * numarCartiPePagina,
        numarCarti
    );

    informatiiPaginare.textContent =
        `Se afișează ${inceput}–${sfarsit} din ${numarCarti} de cărți`;

    listaPaginare.appendChild(
        creeazaButonPaginare(
            "‹",
            paginaCurenta - 1,
            paginaCurenta === 1,
            false,
            "Pagina anterioară"
        )
    );

    for (let pagina = 1; pagina <= numarPagini; pagina++) {
        listaPaginare.appendChild(
            creeazaButonPaginare(
                String(pagina),
                pagina,
                false,
                pagina === paginaCurenta
            )
        );
    }

    listaPaginare.appendChild(
        creeazaButonPaginare(
            "›",
            paginaCurenta + 1,
            paginaCurenta === numarPagini,
            false,
            "Pagina următoare"
        )
    );

    indicatorPaginaCurenta.textContent =
        `Pagina ${paginaCurenta} din ${numarPagini}`;

    butonPaginaAnterioara.disabled = paginaCurenta === 1;
    butonPaginaUrmatoare.disabled = paginaCurenta === numarPagini;
}

/* Aplicarea filtrelor asupra cărților din catalog */
function aplicaFiltre() {
    const filtre = preiaValoriFiltre();
    filtreAplicate = filtre;

    for (let card of carduriCarti) {
        const carte = preiaDateCarte(card);
        const respectaConditiile = respectaFiltrele(carte, filtre);

        card.classList.toggle("d-none", !respectaConditiile);
    }

    actualizeazaRezultate();
    actualizeazaMarcajeFiltre(filtre);
    actualizeazaUrlFiltre(filtre);
    aplicaPaginare(1);
}

/* Aplicarea automată a filtrelor la modificarea valorilor */
function aplicaFiltreAutomat() {
    if (!valideazaFiltre()) {
        return;
    }

    aplicaFiltre();
}

/* Identificarea filtrelor active */
function preiaFiltreActive(filtre) {
    const filtreActive = [];

    if (filtre.descriere !== "") {
        filtreActive.push({
            tip: "descriere",
            text: "Descriere: " + filtre.descriere
        });
    }

    if (filtre.autor !== "") {
        filtreActive.push({
            tip: "autor",
            text: "Autor: " + filtre.autor
        });
    }

    if (filtre.pretMaxim < Number(filtruPret.max)) {
        filtreActive.push({
            tip: "pret",
            text: "Preț maxim: " + formateazaPret(filtre.pretMaxim)
        });
    }

    if (filtre.limba !== "") {
        const optiune = Array.from(filtreLimba).find(
            radio => radio.value === filtre.limba
        );

        filtreActive.push({
            tip: "limba",
            text: "Limba: " + optiune.labels[0].textContent.trim()
        });
    }

    if (filtre.noutati) {
        filtreActive.push({
            tip: "noutati",
            text: "Doar cărțile noi"
        });
    }

    if (filtre.titlu !== "") {
        filtreActive.push({
            tip: "titlu",
            text: "Titlu: " + filtre.titlu
        });
    }

    if (filtre.coperta !== "") {
        const optiune = Array.from(filtruCoperta.options).find(
            optiune => optiune.value === filtre.coperta
        );

        filtreActive.push({
            tip: "coperta",
            text: "Copertă: " + optiune.textContent.trim()
        });
    }

    for (let tematica of filtre.tematici) {
        const optiune = Array.from(filtruTematici.options).find(
            optiune => optiune.value === tematica
        );

        filtreActive.push({
            tip: "tematica",
            valoare: tematica,
            text: "Tematică: " + optiune.textContent.trim()
        });
    }

    return filtreActive;
}

/* Crearea unui marcaj pentru un filtru activ */
function creeazaMarcajFiltru(filtru) {
    const marcaj = document.createElement("span");

    marcaj.className = "marcaj-filtru marcaj-dinamic d-inline-flex align-items-center gap-2 bg-primary text-white rounded-pill px-3 py-1";

    const text = document.createElement("span");
    text.textContent = filtru.text;

    const buton = document.createElement("button");
    buton.type = "button";
    buton.dataset.tip = filtru.tip;
    buton.setAttribute("aria-label", "Elimină filtrul " + filtru.text);

    if (filtru.valoare !== undefined) {
        buton.dataset.valoare = filtru.valoare;
    }

    const iconita = document.createElement("i");
    iconita.className = "bi bi-x-lg";
    iconita.setAttribute("aria-hidden", "true");

    buton.appendChild(iconita);
    marcaj.appendChild(text);
    marcaj.appendChild(buton);

    return marcaj;
}

/* Actualizarea marcajelor filtrelor active */
function actualizeazaMarcajeFiltre(filtre) {
    const filtreActive = preiaFiltreActive(filtre);

    const marcajeExistente = Array.from(
        listaFiltreActive.querySelectorAll(".marcaj-dinamic")
    );

    const mesajInactiv = document.getElementById("mesaj-filtre-inactive");

    if (mesajInactiv) {
        mesajInactiv.remove();
    }

    /* Eliminarea marcajelor care nu mai sunt active */
    for (let marcaj of marcajeExistente) {
        const buton = marcaj.querySelector("button");

        const filtruActiv = filtreActive.find(
            filtru => filtru.tip === buton.dataset.tip &&
                filtru.valoare === buton.dataset.valoare
        );

        if (!filtruActiv) {
            marcaj.remove();
        }
    }

    /* Actualizarea marcajelor existente și adăugarea celor noi */
    for (let filtru of filtreActive) {
        const marcajExistent = marcajeExistente.find(marcaj => {
            const buton = marcaj.querySelector("button");

            return buton.dataset.tip === filtru.tip &&
                buton.dataset.valoare === filtru.valoare;
        });

        if (marcajExistent) {
            const text = marcajExistent.querySelector("span");
            const buton = marcajExistent.querySelector("button");

            if (text.textContent !== filtru.text) {
                text.textContent = filtru.text;

                buton.setAttribute(
                    "aria-label",
                    "Elimină filtrul " + filtru.text
                );
            }
        } else {
            listaFiltreActive.appendChild(creeazaMarcajFiltru(filtru));
        }
    }

    /* Afișarea mesajului în lipsa filtrelor active */
    if (!listaFiltreActive.querySelector(".marcaj-filtru")) {
        const mesaj = document.createElement("p");

        mesaj.id = "mesaj-filtre-inactive";
        mesaj.className = "mb-0";
        mesaj.textContent = "Niciun filtru activ.";

        listaFiltreActive.appendChild(mesaj);
    }
}

/* Eliminarea individuală a unui filtru activ */
function eliminaFiltru(tip, valoare) {
    if (!filtreAplicate) {
        return;
    }

    const filtre = { ...filtreAplicate };

    switch (tip) {
        case "descriere":
            filtre.descriere = "";
            break;

        case "autor":
            filtre.autor = "";
            break;

        case "pret":
            filtre.pretMaxim = Number(filtruPret.max);
            break;

        case "limba":
            filtre.limba = "";
            break;

        case "noutati":
            filtre.noutati = false;
            break;

        case "titlu":
            filtre.titlu = "";
            break;

        case "coperta":
            filtre.coperta = "";
            break;

        case "tematica":
            filtre.tematici = filtre.tematici.filter(
                tematica => tematica !== valoare
            );
            break;

        default:
            return;
    }

    seteazaValoriFiltre(filtre);
    if (valideazaFiltre()) {
        aplicaFiltre();
    }
}

/* Construirea URL-ului pentru catalogul complet */
function construiesteUrlCatalog(filtre) {
    const parametri = new URLSearchParams();

    if (filtre) {
        if (filtre.descriere !== "") {
            parametri.set("descriere", filtre.descriere);
        }

        if (filtre.autor !== "") {
            parametri.set("autor", filtre.autor);
        }

        if (filtre.pretMaxim < Number(filtruPret.max)) {
            parametri.set("pret_max", filtre.pretMaxim);
        }

        if (filtre.limba !== "") {
            parametri.set("limba", filtre.limba);
        }

        if (filtre.noutati) {
            parametri.set("noutati", "1");
        }

        if (filtre.titlu !== "") {
            parametri.set("titlu", filtre.titlu);
        }

        if (filtre.coperta !== "") {
            parametri.set("coperta", filtre.coperta);
        }

        for (let tematica of filtre.tematici) {
            parametri.append("tematici", tematica);
        }
    }

    const query = parametri.toString();

    return query ? "/catalog?" + query : "/catalog";
}

/* Schimbarea categoriei cu păstrarea filtrelor */
function schimbaCategoria() {
    const filtre = filtreAplicate ?? preiaValoriFiltre();

    const url = new URL(
        construiesteUrlCatalog(filtre),
        window.location.origin
    );

    if (filtruCategorie.value !== "") {
        url.searchParams.set("categorie", filtruCategorie.value);
    }

    sessionStorage.setItem("redeschideFiltre", "true");
    window.location.href = url.toString();
}

/* Sincronizarea URL-ului cu filtrele aplicate */
function actualizeazaUrlFiltre(filtre) {
    const parametriCurenti = new URLSearchParams(window.location.search);
    const categorie = parametriCurenti.get("categorie");

    const url = new URL(
        construiesteUrlCatalog(filtre),
        window.location.origin
    );

    if (categorie !== null) {
        url.searchParams.set("categorie", categorie);
    }

    window.history.replaceState(null, "", url);
}

/* Recuperarea filtrelor din parametrii URL */
function preiaFiltreDinUrl() {
    const parametri = new URLSearchParams(window.location.search);

    const filtre = {
        descriere: parametri.get("descriere") ?? "",
        autor: parametri.get("autor") ?? "",
        pretMaxim: Number(filtruPret.max),
        limba: parametri.get("limba") ?? "",
        noutati: !filtruNoutati.disabled && parametri.get("noutati") === "1",
        titlu: parametri.get("titlu") ?? "",
        coperta: parametri.get("coperta") ?? "",
        tematici: parametri.getAll("tematici")
    };

    const pretUrl = parametri.get("pret_max");

    if (pretUrl !== null && pretUrl.trim() !== "") {
        const pret = Number(pretUrl);

        if (Number.isFinite(pret)) {
            filtre.pretMaxim = Math.min(
                Number(filtruPret.max),
                Math.max(Number(filtruPret.min), pret)
            );
        }
    }

    /* Verificarea opțiunilor disponibile în formular */
    if (!Array.from(filtreLimba).some(
        radio => radio.value === filtre.limba
    )) {
        filtre.limba = "";
    }

    if (!Array.from(filtruCoperta.options).some(
        optiune => optiune.value === filtre.coperta
    )) {
        filtre.coperta = "";
    }

    filtre.tematici = filtre.tematici.filter(
        tematica => Array.from(filtruTematici.options).some(
            optiune => optiune.value === tematica
        )
    );

    return filtre;
}

/* Revalidarea câmpurilor textuale în timpul corectării */
filtruDescriere.addEventListener("input", function() {
    if (filtruDescriere.classList.contains("is-invalid")) {
        valideazaDescriere();
    }
});

filtruAutor.addEventListener("input", function() {
    if (filtruAutor.classList.contains("is-invalid")) {
        valideazaAutor();
    }
});

filtruTitlu.addEventListener("input", function() {
    if (filtruTitlu.classList.contains("is-invalid")) {
        valideazaTitlu();
    }
});

/* Filtrarea automată la modificarea valorilor */
filtruCategorie.addEventListener("change", schimbaCategoria);
filtruDescriere.addEventListener("change", aplicaFiltreAutomat);
filtruAutor.addEventListener("change", aplicaFiltreAutomat);
filtruPret.addEventListener("change", aplicaFiltreAutomat);
filtruNoutati.addEventListener("change", aplicaFiltreAutomat);
filtruTitlu.addEventListener("change", aplicaFiltreAutomat);
filtruCoperta.addEventListener("change", aplicaFiltreAutomat);
filtruTematici.addEventListener("change", aplicaFiltreAutomat);

/* Filtrarea automată la schimbarea limbii */
for (let optiune of filtreLimba) {
    optiune.addEventListener("change", aplicaFiltreAutomat);
}

/* Confirmarea filtrelor prin Enter în câmpul pentru titlu */
filtruTitlu.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();

        formularFiltre.requestSubmit();
    }
});

/* Aplicarea filtrelor la trimiterea formularului */
formularFiltre.addEventListener("submit", function(event) {
    event.preventDefault();

    if (!valideazaFiltre()) {
        return;
    }

    aplicaFiltre();

    const containerBootstrap = bootstrap.Collapse.getOrCreateInstance(
        containerFiltre,
        { toggle: false }
    );

    containerBootstrap.hide();
});

/* Actualizarea opțiunilor la schimbarea criteriilor de sortare */
criteriuSortarePrincipal.addEventListener(
    "change",
    actualizeazaCriteriiSortare
);

criteriuSortareSecundar.addEventListener(
    "change",
    actualizeazaCriteriiSortare
);

/* Sortarea crescătoare și descrescătoare a cărților */
butonSortareCrescatoare.addEventListener("click", function() {
    sorteazaCarti("asc");
});

butonSortareDescrescatoare.addEventListener("click", function() {
    sorteazaCarti("desc");
});

/* Aplicarea sortării personalizate */
butonSortarePersonalizata.addEventListener("click", function() {
    eliminaEroareGenerala();

    const sortare = preiaValoriSortare();

    if (!valideazaSortare(sortare)) {
        return;
    }

    sorteazaCarti(
        sortare.sensPrincipal,
        sortare.criteriuPrincipal,
        sortare.criteriuSecundar,
        sortare.sensSecundar
    );
});

/* Calcularea și afișarea statisticilor prețurilor */
butonCalcularePreturi.addEventListener("click", function() {
    if (!valideazaFiltre()) {
        return;
    }

    const rezultat = calculeazaPreturi();

    afiseazaRezultatCalcul(rezultat);
});

/* Confirmarea și efectuarea resetării catalogului */
butonResetare.addEventListener("click", function() {
    const confirmare = confirm(
        "Sigur dorești să resetezi toate filtrele și opțiunile de sortare?"
    );

    if (!confirmare) {
        return;
    }

    reseteazaCatalog();
});

/* Navigarea între pagini pe ecranele mici */
butonPaginaAnterioara.addEventListener("click", function() {
    schimbaPagina(paginaCurenta - 1);
});

butonPaginaUrmatoare.addEventListener("click", function() {
    schimbaPagina(paginaCurenta + 1);
});

/* Gestionarea butoanelor de eliminare a filtrelor */
listaFiltreActive.addEventListener("click", function(event) {
    const buton = event.target.closest("button[data-tip]");

    if (!buton) {
        return;
    }

    eliminaFiltru(buton.dataset.tip, buton.dataset.valoare);
});

/* Eliminarea categoriei cu păstrarea filtrelor aplicate */
if (eliminaFiltruCategorie) {
    eliminaFiltruCategorie.addEventListener("click", function(event) {
        event.preventDefault();

        window.location.href = construiesteUrlCatalog(filtreAplicate);
    });
}

/* Restaurarea filtrelor la încărcarea catalogului */
seteazaValoriFiltre(preiaFiltreDinUrl());
corecteazaFiltreDinUrl();
aplicaFiltre();

/* Inițializarea opțiunilor de sortare personalizată */
actualizeazaCriteriiSortare();

/* Redeschiderea formularului după schimbarea categoriei */
if (sessionStorage.getItem("redeschideFiltre") === "true") {
    sessionStorage.removeItem("redeschideFiltre");

    const containerBootstrap = bootstrap.Collapse.getOrCreateInstance(
        containerFiltre,
        { toggle: false }
    );

    containerBootstrap.show();
}

// console.log({
//     formularFiltre,
//     containerFiltre,
//     butonFiltrare,
//     butonResetare,
//     listaFiltreActive,
//     gridCarti
// });

// console.log("Număr de carduri:", carduriCarti.length);

// console.log({
//     filtruDescriere,
//     filtruAutor,
//     filtruPret,
//     filtreLimba,
//     filtruNoutati,
//     filtruTitlu,
//     filtruCoperta,
//     filtruTematici,
//     valoarePret,
//     listaAutori,
//     eroareTitlu
// });

// console.log("Număr opțiuni limbă:", filtreLimba.length);
// console.log("Număr autori:", listaAutori.options.length);
// console.log("Număr tematici:", filtruTematici.options.length);

// console.log(normalizeazaText("Stăpânul Inelelor"));
// console.log(normalizeazaText("ȘCOALĂ"));
// console.log(normalizeazaText("Charlotte Brontë"));
// console.log(normalizeazaText("  Aventură  "));
// console.log(normalizeazaText("ÎNȚELEGERE"));
// console.log(normalizeazaText(null));
// console.log(normalizeazaText(undefined));