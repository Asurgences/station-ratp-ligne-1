const API = "https://station-ratp-ligne-1-api.vercel.app";

const parametres = new URLSearchParams(window.location.search);

const station = parametres.get("station");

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

// Affichage du plan de la ligne

async function afficherPlan() {

    const liste = document.getElementById("liste-stations");

    try {

        const reponse = await fetch(API + "/api/stations");

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const stations = await reponse.json();

        // Recherche de la station actuelle

        let index = -1;

        for (let i = 0; i < stations.length; i++) {

            if (stations[i].adresse === station) {
                index = i;
                break;
            }
        }

        if (index === -1) {
            liste.textContent = "Station inconnue";
            return;
        }

        // Affichage du nom dans l'en-tête

        document.getElementById("direction").textContent =
            stations[index].nom;

        // Déterminer les cinq stations à afficher

        let debut = index - 2;

        if (debut < 0) {
            debut = 0;
        }

        if (debut > stations.length - 5) {
            debut = stations.length - 5;
        }

        liste.textContent = "";

        // Création des cinq stations

        for (let i = debut; i < debut + 5; i++) {

            const ligne = document.createElement("div");
            ligne.classList.add("station-ligne");

            const point = document.createElement("span");
            point.classList.add("point-station");

            const nom = document.createElement("span");
            nom.classList.add("nom-station");
            nom.textContent = stations[i].nom;

            ligne.appendChild(point);
            ligne.appendChild(nom);

            // Mise en évidence de la station actuelle

            if (i === index) {

                ligne.classList.add("station-active");

                const position = document.createElement("span");
                position.classList.add("position");
                position.textContent = "Vous êtes ici";

                ligne.appendChild(position);
            }

            liste.appendChild(ligne);
        }

    } catch (erreur) {

        console.log(erreur);

        liste.textContent = "Plan indisponible";

        document.getElementById("direction").textContent =
            "Station indisponible";
    }
}

afficherPlan();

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