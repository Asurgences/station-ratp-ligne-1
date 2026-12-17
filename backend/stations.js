const liste = require("./stations.json");

// « Hôtel de Ville » et « hotel-de-ville » donnent la même adresse.
function normaliser(nom) {
    return nom.trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const stations = liste.map(station => ({
    id: station.id,
    nom: station.nom,
    adresse: normaliser(station.nom)
}));

function trouverStation(valeur) {
    if (typeof valeur !== "string") return undefined;
    const adresse = normaliser(valeur);
    return stations.find(station => station.adresse === adresse || station.id === valeur);
}

module.exports = { stations, trouverStation };
