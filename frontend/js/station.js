function afficherSorties(sorties) {
    const liste = element("liste-sorties");
    liste.textContent = sorties.length ? "" : "Aucune sortie répertoriée";
    if (sorties.length > 9) liste.classList.add("dense");
    for (const sortie of sorties) {
        const ligne = creer("div", "sortie");
        if (sortie.numero !== null) ligne.append(creer("span", "numero-sortie", sortie.numero));
        const nom = sortie.nom.replace(/^r\. /, "Rue ").replace(/^bd /, "Boulevard ")
            .replace(/^pl\. /, "Place ").replace(" Fbg ", " Faubourg ");
        ligne.append(creer("span", "", nom));
        liste.append(ligne);
    }
}

function afficherServices(services) {
    const liste = element("liste-services");
    liste.textContent = services.length ? "" : "Aucun service répertorié";
    const guichet = services.find(s => s.type === "Guichet Navigo");
    const selection = services.filter(s => s !== guichet);
    if (guichet) selection.unshift(guichet);
    for (const service of selection.slice(0, 2)) {
        const ligne = creer("div", "service");
        ligne.append(creer("strong", "", service.type === "Commerce de proximité" ? service.nom : service.type),
            creer("span", "distance", service.distance + " m"));
        liste.append(ligne);
    }
}

function afficherCorrespondances(correspondances) {
    const liste = element("liste-correspondances");
    liste.replaceChildren();
    const rails = creer("div", "indices");
    afficherIndices(rails, correspondances);
    if (rails.childElementCount) liste.append(rails);
    const bus = correspondances.Bus?.filter(n => !/^N\d/.test(n)) || [];
    if (bus.length) {
        const groupe = creer("div", "bus");
        const logo = creer("img", "indice");
        logo.alt = "Bus";
        logo.src = "assets/figma/Bus.svg";
        const numeros = creer("div", "numeros");
        for (const code of bus.slice(0, 8)) {
            numeros.append(creer("span", "bus-" + code, code));
        }
        groupe.append(logo, numeros);
        liste.append(groupe);
    }
    if (!liste.childElementCount) liste.textContent = "Voir les correspondances en détail";
}

// La fiche synthétique conserve l'accès aux lignes de nuit et aux autres services.
function afficherDetails(fiche) {
    const bouton = creer("button", "details", "Toutes les lignes et services");
    const fenetre = creer("dialog", "fiche");
    const fermer = creer("button", "", "Fermer");
    fenetre.append(fermer, creer("h2", "", fiche.station.nom));
    for (const [mode, lignes] of Object.entries(fiche.correspondances)) {
        fenetre.append(creer("h3", "", mode), creer("p", "", lignes.join(" · ")));
    }
    fenetre.append(creer("h3", "", "Services"));
    for (const service of fiche.services) {
        fenetre.append(creer("p", "", service.type + " – " + service.nom + " · " + service.distance + " m"));
    }
    bouton.onclick = () => fenetre.showModal();
    fermer.onclick = () => fenetre.close();
    document.querySelector(".correspondances").append(bouton);
    document.body.append(fenetre);
}

async function afficherFiche() {
    try {
        const fiche = await lire("station?station=" + adresse);
        element("direction").textContent = fiche.station.nom;
        if (fiche.station.nom.length > 22) element("direction").classList.add("long");
        afficherCorrespondances(fiche.correspondances);
        afficherSorties(fiche.sorties);
        afficherServices(fiche.services);
        afficherDetails(fiche);
    } catch (erreur) {
        element("direction").textContent = ["HTTP 400", "HTTP 404"].includes(erreur.message)
            ? "Station inconnue" : "Station indisponible";
        for (const liste of document.querySelectorAll('[id^="liste-"]')) liste.textContent = "Données indisponibles";
    }
}
afficherFiche();
