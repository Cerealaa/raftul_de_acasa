/* Preluarea elementelor necesare */
const randuriOrar = document.querySelectorAll("#tabel-orar tbody tr");
const stareLibrarie = document.getElementById("stare-librarie");

/* Transformarea orei în minute */
function transformaInMinute(ora) {
    const [ore, minute] = ora.split(":").map(Number);

    return ore * 60 + minute;
}

/* Actualizarea orarului și a stării librăriei */
function actualizeazaOrar() {
    const dataCurenta = new Date();

    const ziCurenta = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "Europe/Bucharest"
    }).format(dataCurenta);

    const zileSaptamana = [
        "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
    ];

    const indexZi = zileSaptamana.indexOf(ziCurenta);

    const oraCurenta = new Intl.DateTimeFormat("ro-RO", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "Europe/Bucharest"
    }).format(dataCurenta);

    const minuteCurente = transformaInMinute(oraCurenta);

    let esteDeschis = false;

    for (const rand of randuriOrar) {
        const esteZiCurenta = Number(rand.dataset.zi) === indexZi;

        rand.classList.toggle("zi-curenta", esteZiCurenta);

        if (esteZiCurenta) {
            const deschidere = rand.dataset.deschidere;
            const inchidere = rand.dataset.inchidere;

            if (deschidere && inchidere) {
                esteDeschis =
                    minuteCurente >= transformaInMinute(deschidere) &&
                    minuteCurente < transformaInMinute(inchidere);
            }
        }
    }

    const mesaj = esteDeschis
        ? "Momentan suntem deschiși."
        : "Momentan suntem închiși.";

    if (stareLibrarie.textContent !== mesaj) {
        stareLibrarie.textContent = mesaj;
    }

    stareLibrarie.classList.toggle("deschis", esteDeschis);
    stareLibrarie.classList.toggle("inchis", !esteDeschis);
}

/* Inițializarea și actualizarea periodică a orarului */
actualizeazaOrar();

setInterval(actualizeazaOrar, 1000);