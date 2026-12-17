const express = require("express");
const dotenv = require("dotenv");
const chemin = require("node:path");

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

application.get("/", (requete, reponse) => {
    reponse.send("Le serveur fonctionne !");
});

application.get("/api/test-prim", async (requete, reponse) => {
    reponse.set("Cache-Control", "no-store");
    if (!clePrim) {
        return reponse.status(503).json({ erreur: "Clé PRIM non configurée." });
    }

    // Pour ce premier test, on interroge uniquement Châtelet sur la ligne 1.
    const url = new URL("https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring");
    url.searchParams.set("MonitoringRef", "STIF:StopArea:SP:71264:");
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

        // Chaque visite PRIM correspond à un passage à Châtelet.
        const visites = suivi.MonitoredStopVisit ?? [];
        const passages = visites.map((visite) => {
            const trajet = visite.MonitoredVehicleJourney;
            const arret = trajet.MonitoredCall;

            return {
                sens: trajet.DirectionRef?.value ?? null,
                destination: trajet.DestinationName?.[0]?.value ?? null,
                heureArriveePrevue: arret?.ExpectedArrivalTime ?? null
            };
        });

        // Sur la ligne 1, Aller mène à La Défense et Retour à Château de Vincennes.
        const quaiA = passages.filter((passage) => passage.sens === "Aller");
        const quaiB = passages.filter((passage) => passage.sens === "Retour");

        reponse.json({
            message: "PRIM a répondu pour Châtelet, ligne 1.",
            dateReponse: suivi.ResponseTimestamp,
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

application.listen(port, "127.0.0.1", () => {
    console.log(`Serveur lancé sur http://localhost:${port}`);
});
