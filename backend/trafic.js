const stations = require("./stations.json");

const ligne = "line:IDFM:C01371";
const quais = new Set(stations.flatMap(station => station.quais));
const poles = new Set(stations.map(station => "stop_area:IDFM:" + station.id));

function concerneLaLigne(impact) {
    const objet = impact.pt_object;
    return objet.id === ligne ||
        objet.route?.line?.id === ligne ||
        impact.impacted_section?.line?.id === ligne ||
        impact.impacted_rail_section?.line?.id === ligne ||
        quais.has(objet.id);
}

function texteSimple(texte) {
    return texte.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
}

function preparerTrafic(rapport) {
    if (rapport.error || !Array.isArray(rapport.traffic_reports) || !Array.isArray(rapport.disruptions)) {
        throw new Error("Rapport PRIM incomplet");
    }

    const perturbations = [];
    for (const incident of rapport.disruptions) {
        if (!["active", "future", "past"].includes(incident.status)) throw new Error("Statut PRIM inconnu");
        if (incident.status !== "active" || incident.tags?.includes("Ascenseur")) continue;
        const impacts = incident.impacted_objects;
        if (!impacts.length) throw new Error("Périmètre PRIM absent");
        // Une autre ligne peut partager la station. Les références précises ont priorité.
        const stationSeule = impacts.every(i => i.pt_object.id.startsWith("stop_area:")) &&
            impacts.some(i => poles.has(i.pt_object.id));
        if (!stationSeule && !impacts.some(concerneLaLigne)) continue;

        const messages = incident.messages ?? [];
        const titre = messages.find(m => m.channel?.types?.includes("notification") || m.channel?.types?.includes("title"));
        const detail = messages.find(m => m.channel?.types?.includes("web"));
        const message = texteSimple(detail?.text || titre?.text || messages[0]?.text || incident.severity?.name || "Perturbation signalée");
        const titreSimple = titre ? texteSimple(titre.text) : null;
        if (perturbations.some(p => p.titre === titreSimple && p.message === message)) continue;
        perturbations.push({
            titre: titreSimple,
            message,
            effet: incident.severity?.effect ?? null
        });
    }

    return {
        etat: perturbations.length > 0 ? "perturbe" : "aucune_perturbation_signalee",
        dateConsultation: new Date().toISOString(),
        perturbations
    };
}

async function obtenirTrafic(clePrim) {
    const url = `https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/lines/${ligne}/traffic_reports`;
    const reponse = await fetch(url, {
        headers: { apiKey: clePrim },
        redirect: "error",
        signal: AbortSignal.timeout(10000)
    });
    if (!reponse.ok) throw new Error("Rapport PRIM indisponible");
    return preparerTrafic(await reponse.json());
}

module.exports = { obtenirTrafic, preparerTrafic };
