/* Gestionarea temelor site-ului */

/* Elementele de selectare a temei */
const selectorTema = document.getElementById("selector-tema");
const butonTema = document.getElementById("buton-tema");
const iconitaTema = document.getElementById("iconita-tema");

/* Temele disponibile */
const temeDisponibile = ["light", "dark", "sepia"];

/* Pictogramele corespunzătoare temelor */
const pictogrameTeme = {
    light: "fa-sun",
    dark: "fa-moon",
    sepia: "fa-book-open"
};

/* Sincronizarea controalelor cu tema activă */
function actualizeazaControaleTema(tema) {
    selectorTema.value = tema;

    iconitaTema.classList.remove(
        "fa-sun",
        "fa-moon",
        "fa-book-open"
    );

    iconitaTema.classList.add(pictogrameTeme[tema]);

    const mesaj = tema === "dark"
        ? "Comută la tema clasică"
        : "Comută la tema întunecată";

    butonTema.setAttribute("aria-label", mesaj);
    butonTema.title = mesaj;
}

/* Aplicarea și memorarea temei selectate */
function aplicaTema(tema, memoreaza = true) {
    if (!temeDisponibile.includes(tema)) {
        tema = "light";
    }

    document.documentElement.dataset.tema = tema;

    document.documentElement.dataset.bsTheme =
        tema === "dark" ? "dark" : "light";

    actualizeazaControaleTema(tema);

    if (memoreaza) {
        try {
            localStorage.setItem("tema", tema);
        } catch {
            // Tema rămâne activă chiar dacă stocarea nu este disponibilă.
        }
    }
}

/* Selectarea directă a unei teme */
selectorTema.addEventListener("change", function() {
    aplicaTema(selectorTema.value);
});

/* Comutarea rapidă între tema clasică și întunecată */
butonTema.addEventListener("click", function() {
    const temaCurenta =
        document.documentElement.dataset.tema;

    const temaNoua = temaCurenta === "dark"
        ? "light"
        : "dark";

    aplicaTema(temaNoua);
});

/* Inițializarea controalelor */
aplicaTema(
    document.documentElement.dataset.tema || "light",
    false
);

/* Resincronizarea temei la revenirea pe o pagină */
window.addEventListener("pageshow", function() {
    try {
        const temaSalvata =
            localStorage.getItem("tema") || "light";

        aplicaTema(temaSalvata, false);
    } catch {
        // Se păstrează tema activă dacă stocarea nu este disponibilă.
    }
});