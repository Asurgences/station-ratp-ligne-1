const { writeFile } = require("node:fs/promises");
const chemin = require("node:path");
const { stations } = require("./stations");
require("dotenv").config({ path: chemin.join(__dirname, "..", ".env"), quiet: true });

async function exporter(jeu, champs, filtre = "") {
    const options = new URLSearchParams({ select: champs, where: filtre, limit: "-1" });
    const url = "https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/";
    const reponse = await fetch(url + jeu + "/exports/json?" + options, {
        signal: AbortSignal.timeout(45000)
    });
    if (!reponse.ok) throw new Error(jeu + " indisponible : " + reponse.status);
    const lignes = await reponse.json();
    if (!lignes.length) throw new Error("Source vide : " + jeu);
    return lignes;
}

async function obtenirCorrespondances(id) {
    const url = `https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/stop_areas/stop_area:IDFM:${id}/lines?count=100&depth=1`;
    const reponse = await fetch(url, {
        headers: { apiKey: process.env.CLE_PRIM.trim() },
        redirect: "error",
        signal: AbortSignal.timeout(15000)
    });
    if (!reponse.ok) throw new Error("Erreur PRIM : " + reponse.status);
    const { lines: lignes, pagination } = await reponse.json();
    if (lignes.length !== pagination.total_result || !lignes.some(l => l.id === "line:IDFM:C01371")) {
        throw new Error("Liste des lignes incomplète pour " + id);
    }

    const correspondances = {};
    for (const ligne of lignes) {
        if (ligne.id === "line:IDFM:C01371") continue;
        const mode = ligne.commercial_mode.name;
        const numero = ligne.code || ligne.name;
        if (!correspondances[mode]) correspondances[mode] = [];
        if (!correspondances[mode].includes(numero)) correspondances[mode].push(numero);
    }
    for (const numeros of Object.values(correspondances)) {
        numeros.sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
    }
    return correspondances;
}

function servicesProches(centre, services) {
    const proches = [];
    for (const service of services) {
        if (!service.position || !service.nom) continue;
        // À la latitude de Paris, un degré de longitude vaut environ 73 km.
        const est = (service.position.lon - centre.lon) * 73000;
        const nord = (service.position.lat - centre.lat) * 111200;
        const distance = Math.round(Math.hypot(est, nord));
        if (distance <= 500) proches.push({ type: service.type, nom: service.nom, distance });
    }
    proches.sort((a, b) => a.distance - b.distance);
    return proches.filter((service, index) => proches.findIndex(autre =>
        autre.nom === service.nom && autre.type === service.type) === index).slice(0, 5);
}

async function importerFiches() {
    const [gares, relations, acces, ventes, sanitaires] = await Promise.all([
        exporter("emplacement-des-gares-idf", "id_ref_zdc,id_ref_zda,idrefligc,geo_point_2d"),
        exporter("relations-acces", "zdaid,accid"),
        exporter("acces", "accid,accshortname,accname", "accisexit='true'"),
        exporter("points-de-vente", "pdvname,pdvtypename,point_geo"),
        exporter("sanitaires-reseau-ratp", "station,localisation,coord_geo", "accessible_au_public='oui'")
    ]);
    const services = [
        ...ventes.map(v => ({ type: v.pdvtypename, nom: v.pdvname?.replace(/ \d{6}$/, ""), position: v.point_geo })),
        ...sanitaires.map(s => ({ type: "Toilettes", nom: s.localisation || s.station, position: s.coord_geo }))
    ];

    const fiches = {};
    for (const station of stations) {
        // Un même pôle peut regrouper plusieurs lignes et leurs accès.
        const pole = gares.filter(g => String(g.id_ref_zdc) === station.id);
        const centre = pole.find(g => g.idrefligc === "C01371").geo_point_2d;
        const zones = pole.map(g => String(g.id_ref_zda));
        const identifiants = relations.filter(r => zones.includes(r.zdaid)).map(r => r.accid);
        const sorties = acces.filter(a => identifiants.includes(a.accid))
            .map(a => ({ numero: a.accshortname || null, nom: a.accname }))
            .filter((sortie, index, liste) => liste.findIndex(autre =>
                autre.numero === sortie.numero && autre.nom === sortie.nom) === index)
            .sort((a, b) => a.numero - b.numero);
        if (!sorties.length) throw new Error("Accès manquants pour " + station.nom);
        fiches[station.id] = {
            correspondances: await obtenirCorrespondances(station.id),
            sorties,
            services: servicesProches(centre, services)
        };
    }
    // On remplace le fichier seulement après avoir traité toute la ligne.
    await writeFile(chemin.join(__dirname, "fiches.json"), JSON.stringify(fiches, null, 2) + "\n");
    console.log(stations.length, "fiches importées.");
}

importerFiches();
