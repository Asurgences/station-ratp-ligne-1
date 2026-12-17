const menu = element("station");

async function chargerMenu() {
    try {
        const stations = await lire("stations");
        for (const choix of stations) menu.add(new Option(choix.nom, choix.adresse));
        if (stations.some(s => s.adresse === station)) menu.value = station;
    } catch {
        const erreur = document.querySelector('[role="status"]');
        erreur.hidden = false;
        erreur.textContent = "Stations indisponibles. Rechargez la page pour réessayer.";
    }
}

for (const bouton of document.querySelectorAll(".ecrans button")) {
    bouton.onclick = () => {
        if (!menu.reportValidity()) return;
        const choix = "?station=" + encodeURIComponent(menu.value);
        const chemins = {
            quaiA: "quai.html" + choix + "&direction=A",
            quaiB: "quai.html" + choix + "&direction=B",
            ligne: "ligne.html" + choix, ficheStation: "station.html" + choix
        };
        location.href = chemins[bouton.id];
    };
}
chargerMenu();
