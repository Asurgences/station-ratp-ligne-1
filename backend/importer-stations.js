const { writeFile } = require("node:fs/promises");
const chemin = require("node:path");
require("dotenv").config({ path: chemin.join(__dirname, "..", ".env"), quiet: true });

async function importerStations() {
    const url = "https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/lines/line:IDFM:C01371/routes?depth=3";
    const reponse = await fetch(url, {
        headers: { apiKey: process.env.CLE_PRIM.trim() },
        redirect: "error",
        signal: AbortSignal.timeout(15000)
    });
    if (!reponse.ok) throw new Error("Import PRIM impossible, code " + reponse.status);

    // On sélectionne le parcours complet, puis on l'oriente d'ouest en est.
    const { routes } = await reponse.json();
    const parcours = routes.find(route => route.stop_points.length === 25);
    if (!parcours) throw new Error("Parcours complet de la ligne 1 introuvable.");
    const arrets = parcours.stop_points;
    if (Number(arrets[0].coord.lon) > Number(arrets.at(-1).coord.lon)) arrets.reverse();

    // Une fermeture peut être signalée sur un seul quai, sans mentionner la ligne.
    const tousLesArrets = routes.flatMap(route => route.stop_points);
    const stations = arrets.map(arret => ({
        id: arret.stop_area.id.split(":").at(-1),
        nom: arret.name,
        quais: [...new Set(tousLesArrets
            .filter(point => point.stop_area.id === arret.stop_area.id)
            .map(point => point.id))].sort()
    }));
    if (new Set(stations.map(station => station.id)).size !== 25) {
        throw new Error("Identifiants de station en double.");
    }
    await writeFile(chemin.join(__dirname, "stations.json"), JSON.stringify(stations, null, 2) + "\n");
    console.log(stations.length, "stations importées depuis PRIM.");
}

importerStations();
