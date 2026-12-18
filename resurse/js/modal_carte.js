/* Inițializarea ferestrei modale */
const elementModalCarte = document.getElementById("modal-carte");
const modalCarte = new bootstrap.Modal(elementModalCarte);

const titluModal = document.getElementById("modal-titlu-carte");
const mesajModal = document.getElementById("modal-mesaj");
const detaliiModal = document.getElementById("modal-detalii-carte");
const linkModal = document.getElementById("modal-link-carte");

let controlerCerere = null;

/* Completarea detaliilor cărții */
function completeazaModalCarte(carte) {
    titluModal.textContent = carte.titlu;

    const imagine = document.getElementById("modal-imagine");

    imagine.src = `/resurse/imagini/imagini_mari/${carte.imagine}`;
    imagine.alt = carte.titlu;

    document.getElementById("modal-autor").textContent =
        carte.autor;

    document.getElementById("modal-descriere").textContent =
        carte.descriere;

    document.getElementById("modal-categorie").textContent =
        carte.categorie_formatata;

    document.getElementById("modal-limba").textContent =
        carte.limba_formatata;

    document.getElementById("modal-tematici").textContent =
        carte.tematici_formatate;

    document.getElementById("modal-coperta").textContent =
        carte.coperta_formatata;

    document.getElementById("modal-pagini").textContent =
        carte.nr_pagini;

    document.getElementById("modal-semn-carte").textContent =
        carte.include_semn_carte ? "Da" : "Nu";

    document.getElementById("modal-data").textContent =
        carte.data_formatata;

    document.getElementById("modal-cod-produs").textContent =
        carte.id;

    document.getElementById("modal-pret").textContent =
        carte.pret_formatat;

    const stocModal = document.getElementById("modal-stoc");
    const inStoc = carte.stoc > 0;

    stocModal.classList.toggle("in-stoc", inStoc);
    stocModal.classList.toggle("stoc-epuizat", !inStoc);

    const iconita = document.createElement("i");

    iconita.className = inStoc
        ? "fa-solid fa-circle-check"
        : "fa-solid fa-circle-xmark";

    iconita.setAttribute("aria-hidden", "true");

    stocModal.replaceChildren(
        iconita,
        inStoc ? "În stoc" : "Stoc epuizat"
    );

    document.getElementById("modal-numar-exemplare").textContent =
        `Exemplare disponibile: ${carte.stoc}`;

    linkModal.href = `/carte/${carte.id}`;

    mesajModal.hidden = true;
    detaliiModal.hidden = false;
    linkModal.hidden = false;
}

/* Deschiderea ferestrei și preluarea datelor */
async function deschideModalCarte(card) {
    cardSelectat = card;
    const id = card.id.replace("artc-", "");

    if (controlerCerere) {
        controlerCerere.abort();
    }

    const controler = new AbortController();
    controlerCerere = controler;

    titluModal.textContent = "Detaliile cărții";
    mesajModal.textContent = "Se încarcă detaliile cărții...";
    mesajModal.hidden = false;
    detaliiModal.hidden = true;
    linkModal.hidden = true;

    modalCarte.show();

    try {
        const raspuns = await fetch(`/api/carte/${id}`, {
            signal: controler.signal
        });

        if (!raspuns.ok) {
            throw new Error(
                "Detaliile cărții nu au putut fi încărcate."
            );
        }

        const carte = await raspuns.json();

        if (!controler.signal.aborted) {
            completeazaModalCarte(carte);
        }
    } catch (eroare) {
        if (controler.signal.aborted) {
            return;
        }

        mesajModal.textContent =
            "A apărut o problemă la încărcarea detaliilor cărții.";

        console.error(eroare.message);
    } finally {
        if (controlerCerere === controler) {
            controlerCerere = null;
            let cardSelectat = null;
        }
    }
}

/* Detectarea clickurilor pe cardurile cărților */
document.getElementById("grid-carti").addEventListener(
    "click", function(event) {
        const card = event.target.closest(".card-carte");

        if (!card || event.target.closest("a, button, input, label")) {
            return;
        }

        deschideModalCarte(card);
    }
);

/* Anularea cererii la închiderea ferestrei */
elementModalCarte.addEventListener("hide.bs.modal", function() {
    if (controlerCerere) {
        controlerCerere.abort();
    }
});

/* Deschiderea ferestrei modale prin tastatură */
document.getElementById("grid-carti").addEventListener(
    "keydown", function(event) {
        const card = event.target.closest(".card-carte");

        if (!card || event.target !== card) {
            return;
        }

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            deschideModalCarte(card);
        }
    }
);

/* Restaurarea focusului după închiderea ferestrei */
elementModalCarte.addEventListener("hidden.bs.modal", function() {
    if (cardSelectat) {
        cardSelectat.focus({ preventScroll: true });
        cardSelectat = null;
    }
});