// Adresse du serveur API

const API = "https://station-ratp-ligne-1-api.vercel.app";

// Récupération des paramètres de l'URL

const parametres = new URLSearchParams(window.location.search);

const station = parametres.get("station");
const direction = parametres.get("direction");

console.log(station);
console.log(direction);

// Affichage de la direction

if (direction === "A") {
    document.getElementById("direction").textContent = "La Défense";
} else if (direction === "B") {
    document.getElementById("direction").textContent = "Château de Vincennes";
} else {
    document.getElementById("direction").textContent = "Direction inconnue";
}

// Affichage de l'heure actuelle

function afficherHeure() {

    const maintenant = new Date();

    const heure = maintenant.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Paris"
    });

    document.getElementById("heure").textContent = heure;
}

afficherHeure();

setInterval(afficherHeure, 1000);

// Affichage de la station et du prochain arrêt

async function afficherStation() {

    try {

        const reponse = await fetch(API + "/api/stations");

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const stations = await reponse.json();

        for (let i = 0; i < stations.length; i++) {

            if (stations[i].adresse === station) {

                document.getElementById("nom-station").textContent =
                    stations[i].nom;

                let prochain;

                if (direction === "A") {
                    prochain = stations[i - 1];
                } else if (direction === "B") {
                    prochain = stations[i + 1];
                }

                if (prochain) {
                    document.getElementById("prochain-arret").textContent =
                        prochain.nom;
                } else {
                    document.getElementById("prochain-arret").textContent =
                        "Terminus";
                }

                return;
            }
        }

        document.getElementById("nom-station").textContent =
            "Station inconnue";

    } catch (erreur) {

        console.log(erreur);

        document.getElementById("nom-station").textContent =
            "Station indisponible";
    }
}

afficherStation();

// Récupération des prochains passages

async function afficherPassages() {

    try {

        const reponse = await fetch(
            API + "/api/passages?station=" + encodeURIComponent(station)
        );

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const donnees = await reponse.json();

        let passages;

        if (direction === "A") {
            passages = donnees.quaiA;
        } else if (direction === "B") {
            passages = donnees.quaiB;
        } else {
            passages = [];
        }

        // Premier métro

       if (passages[0]) {

        if (passages[0].tempsAttente === 0) {

            document.getElementById("premier-passage").textContent = "<1";

        } else {

            document.getElementById("premier-passage").textContent =
                passages[0].tempsAttente;
        }

        } else {

            document.getElementById("premier-passage").textContent = "--";

        }
                // Second métro

            if (passages[1]) {

            if (passages[1].tempsAttente === 0) {

                document.getElementById("second-passage").textContent = "<1";

            } else {

                document.getElementById("second-passage").textContent =
                    passages[1].tempsAttente;
            }

        } else {

            document.getElementById("second-passage").textContent = "--";

        }

    } catch (erreur) {

        console.log(erreur);

        document.getElementById("premier-passage").textContent = "--";
        document.getElementById("second-passage").textContent = "--";
    }
}

afficherPassages();

setInterval(afficherPassages, 50000);

// Récupération de l'information trafic

async function afficherTrafic() {

    const titre = document.getElementById("titre-trafic");
    const message = document.getElementById("message-trafic");

    try {

        const reponse = await fetch(API + "/api/trafic");

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const trafic = await reponse.json();

        if (trafic.etat === "aucune_perturbation_signalee") {

            titre.textContent = "Information trafic";
            message.textContent =
                "Aucune perturbation signalée sur la ligne 1.";

        } else if (trafic.etat === "perturbe") {

            titre.textContent = "Trafic perturbé";

            let texte = "";

            for (let i = 0; i < trafic.perturbations.length; i++) {

                texte += trafic.perturbations[i].message + " ";
            }

            message.textContent = texte || "Perturbation signalée.";

        } else {

            titre.textContent = "Information trafic";
            message.textContent = "Information indisponible.";
        }

    } catch (erreur) {

        titre.textContent = "Information trafic";
        message.textContent = "Information indisponible.";
    }
}

afficherTrafic();

setInterval(afficherTrafic, 120000);