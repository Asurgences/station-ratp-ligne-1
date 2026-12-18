async function afficherPlan() {
    const liste = element("liste-stations");
    element("direction").textContent = "Château de Vincennes";
    try {
        const stations = await lire("stations");
        const index = stations.findIndex(s => s.adresse === station);
        if (index < 0) {
            liste.textContent = "Station inconnue";
            return;
        }
        element("depart").textContent = stations[index].nom;
        const debut = Math.max(0, Math.min(index - 2, stations.length - 5));
        for (const arret of stations.slice(debut, debut + 5)) {
            const ligne = creer("div", "station-ligne");
            const nom = arret.nom.replace(" (Le Marais)", "");
            ligne.append(creer("span", "point-station"), creer("strong", "nom-station", nom));
            if (arret.adresse === station) {
                ligne.classList.add("station-active");
                ligne.append(creer("span", "position", "Vous êtes ici"));
            }
            const indices = creer("div", "indices");
            ligne.append(indices);
            liste.append(ligne);
            lire("station?station=" + encodeURIComponent(arret.adresse)).then(fiche => {
                afficherIndices(indices, fiche.correspondances);
                if (indices.childElementCount) ligne.classList.add("liaison");
                if (nom.length > 18 || indices.childElementCount > 5 || (arret.adresse === station && indices.childElementCount >= 5)) ligne.classList.add("dense");
            }).catch(() => indices.textContent = "Correspondances indisponibles");
        }
    } catch {
        liste.textContent = "Plan indisponible";
    }
}
afficherPlan();
