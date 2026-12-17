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

// Récupération des informations de la station

async function afficherFiche() {

    try {

        const reponse = await fetch(
            API + "/api/station?station=" + encodeURIComponent(station)
        );

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const donnees = await reponse.json();

        document.getElementById("direction").textContent =
            donnees.station.nom;

        afficherCorrespondances(donnees.correspondances);

        afficherSorties(donnees.sorties);

        afficherServices(donnees.services);

    } catch (erreur) {

        console.log(erreur);

        document.getElementById("direction").textContent =
            "Station indisponible";

        document.getElementById("liste-correspondances").textContent =
            "Données indisponibles";

        document.getElementById("liste-sorties").textContent =
            "Données indisponibles";

        document.getElementById("liste-services").textContent =
            "Données indisponibles";
    }
}

// Affichage des sorties

function afficherSorties(sorties) {

    const liste = document.getElementById("liste-sorties");

    liste.textContent = "";

    if (sorties.length === 0) {
        liste.textContent = "Aucune sortie répertoriée";
        return;
    }

    for (let i = 0; i < sorties.length; i++) {

        const ligne = document.createElement("div");
        ligne.classList.add("sortie");

        const numero = document.createElement("span");
        numero.classList.add("numero-sortie");

        if (sorties[i].numero !== null) {
            numero.textContent = sorties[i].numero;
            ligne.appendChild(numero);
        }

        const nom = document.createElement("span");
        nom.textContent = sorties[i].nom;

        ligne.appendChild(nom);

        liste.appendChild(ligne);
    }
}

// Affichage des services à proximité

function afficherServices(services) {

    const liste = document.getElementById("liste-services");

    liste.textContent = "";

    if (services.length === 0) {
        liste.textContent = "Aucun service répertorié";
        return;
    }

    for (let i = 0; i < services.length; i++) {

        const ligne = document.createElement("div");
        ligne.classList.add("service");

        const nom = document.createElement("span");

        nom.textContent = services[i].type + " - " + services[i].nom;

        const distance = document.createElement("span");
        distance.classList.add("distance");

        distance.textContent = services[i].distance + " m";

        ligne.appendChild(nom);
        ligne.appendChild(distance);

        liste.appendChild(ligne);
    }
}

// Affichage des correspondances

function afficherCorrespondances(correspondances) {

    const liste = document.getElementById("liste-correspondances");

    liste.textContent = "";

    for (let mode in correspondances) {

        const groupe = document.createElement("div");
        groupe.classList.add("groupe-correspondances");

        const titre = document.createElement("strong");
        titre.textContent = mode;

        groupe.appendChild(titre);

        const lignes = correspondances[mode];

        for (let i = 0; i < lignes.length; i++) {

            if (mode === "Métro" || mode === "RER") {

                let prefixe;

                if (mode === "Métro") {
                    prefixe = "Metro-";
                } else {
                    prefixe = "RER-";
                }

                const image = document.createElement("img");

                image.src = "assets/Composants/10-Indices/"
                    + prefixe + lignes[i] + ".svg";

                image.alt = mode + " " + lignes[i];

                image.classList.add("logo-correspondance");

                groupe.appendChild(image);

            } else {

                const numero = document.createElement("span");

                numero.textContent = lignes[i];

                groupe.appendChild(numero);
            }
        }

        liste.appendChild(groupe);
    }

    if (liste.children.length === 0) {
        liste.textContent = "Aucune correspondance répertoriée";
    }
}

afficherFiche();