const express = require("express");
const dotenv = require("dotenv");
const chemin = require("node:path");
const preparerPassages = require("./passages");
const { stations, trouverStation } = require("./stations");
const { obtenirTrafic } = require("./trafic");
const fiches = require("./fiches.json");

// Le fichier .env se trouve à la racine du dépôt.
dotenv.config({ path: chemin.join(__dirname, "..", ".env"), quiet: true });

// Seul le résultat du contrôle apparaît dans le terminal.
const clePrim = process.env.CLE_PRIM?.trim();
if (clePrim) {
    console.log("Clé PRIM chargée.");
} else {
    console.warn("Clé PRIM absente ou vide. Vérifie CLE_PRIM dans le fichier .env.");
}

const application = express();
const port = process.env.PORT || 3000;

// Les données sont publiques. Aucun cookie ni identifiant client n'est nécessaire.
application.disable("x-powered-by");
application.use("/api", (requete, reponse, suite) => {
    reponse.set("Access-Control-Allow-Origin", "*");
    suite();
});

// En local, le même serveur distribue les écrans et les données.
application.use(express.static(chemin.join(__dirname, "..", "frontend")));

application.get("/api/stations", (requete, reponse) => {
    reponse.json(stations);
});

application.get("/api/trafic", async (requete, reponse) => {
    reponse.set("Cache-Control", "no-store");
    const indisponible = { etat: "indisponible", erreur: "Info trafic indisponible." };
    if (!clePrim) return reponse.status(503).json(indisponible);

    try {
        const trafic = await obtenirTrafic(clePrim);
        reponse.json(trafic);
    } catch (erreur) {
        const code = erreur.name === "TimeoutError" ? 504 : 502;
        reponse.status(code).json(indisponible);
    }
});

// Les fiches et les passages utilisent les mêmes règles de sélection de station.
application.get(["/api/station", "/api/passages", "/api/test-prim"], (requete, reponse, suite) => {
    reponse.set("Cache-Control", "no-store");
    // L'ancienne adresse de test continue de fonctionner pour Châtelet.
    const choix = requete.path === "/api/test-prim" ? "chatelet" : requete.query.station;
    if (typeof choix !== "string" || !choix.trim()) {
        return reponse.status(400).json({ erreur: "Indique une seule station, par exemple ?station=bastille." });
    }
    const station = trouverStation(choix);
    if (!station) {
        return reponse.status(404).json({ erreur: "Station inconnue sur la ligne 1. Consulte /api/stations." });
    }

    reponse.locals.station = station;
    suite();
});

application.get("/api/station", (requete, reponse) => {
    const station = reponse.locals.station;
    const fiche = fiches[station.id];
    if (!fiche) return reponse.status(503).json({ erreur: "Fiche station indisponible." });
    reponse.json({ station, ...fiche });
});

application.get(["/api/passages", "/api/test-prim"], async (requete, reponse) => {
    const station = reponse.locals.station;
    if (!clePrim) {
        return reponse.status(503).json({ erreur: "Clé PRIM non configurée." });
    }

    const url = new URL("https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring");
    url.searchParams.set("MonitoringRef", `STIF:StopArea:SP:${station.id}:`);
    url.searchParams.set("LineRef", "STIF:Line::C01371:");

    try {
        const reponsePrim = await fetch(url, {
            headers: { apiKey: clePrim },
            redirect: "error",
            signal: AbortSignal.timeout(10000)
        });

        if (!reponsePrim.ok) {
            return reponse.status(502).json({ erreur: "Échec de la requête PRIM.", codePrim: reponsePrim.status });
        }

        const donnees = await reponsePrim.json();
        const suivi = donnees.Siri?.ServiceDelivery?.StopMonitoringDelivery?.[0];
        // PRIM peut signaler une erreur dans le JSON malgré un code HTTP 200.
        if (String(suivi?.Status) !== "true" || suivi.ErrorCondition) {
            return reponse.status(502).json({ erreur: "PRIM n’a pas confirmé le suivi de la station." });
        }

        const visites = suivi.MonitoredStopVisit ?? [];
        const dateCalcul = Date.now();
        const passages = preparerPassages(visites, dateCalcul, station.id);

        // Sur la ligne 1, Aller mène à La Défense et Retour à Château de Vincennes.
        const quaiA = passages.filter((passage) => passage.sens === "Aller");
        const quaiB = passages.filter((passage) => passage.sens === "Retour");

        reponse.json({
            message: `PRIM a répondu pour ${station.nom}, ligne 1.`,
            station,
            dateReponse: suivi.ResponseTimestamp,
            dateCalcul: new Date(dateCalcul).toISOString(),
            nombrePassages: passages.length,
            passages,
            quaiA,
            quaiB
        });
    } catch (erreur) {
        if (erreur.name === "TimeoutError") {
            return reponse.status(504).json({ erreur: "PRIM n’a pas répondu en 10 secondes." });
        }
        reponse.status(502).json({ erreur: "Impossible de lire la réponse de PRIM." });
    }
});

application.use((requete, reponse) => {
    reponse.status(404).json({ erreur: "Route inconnue." });
});

// En local, Node démarre le serveur. En production, Vercel s'en charge.
if (require.main === module) {
    application.listen(port, "127.0.0.1", (erreur) => {
        if (erreur) {
            const raison = erreur.code === "EADDRINUSE" ? `Le port ${port} est déjà utilisé.` : erreur.message;
            console.error("Démarrage impossible.", raison);
            process.exitCode = 1;
            return;
        }
        console.log(`Serveur lancé sur http://localhost:${port}`);
    });
}

module.exports = application;
