const parametres = new URLSearchParams(location.search);
const station = parametres.get("station");
const adresse = encodeURIComponent(station || "");
const element = id => document.getElementById(id);

async function lire(chemin) {
    const reponse = await fetch("/api/" + chemin, {signal: AbortSignal.timeout(18000)});
    if (!reponse.ok) throw new Error("HTTP " + reponse.status);
    return reponse.json();
}

function creer(balise, classe, texte = "") {
    const objet = document.createElement(balise);
    objet.className = classe;
    objet.textContent = texte;
    return objet;
}

function afficherIndices(conteneur, correspondances) {
    const indicesFigma = ["Metro-M", "Metro-5", "Metro-8", "Metro-11", "Metro-14", "RER", "RER-A", "RER-D"];
    for (const mode of ["Métro", "RER"]) {
        if (!correspondances[mode]?.length) continue;
        const prefixe = mode === "Métro" ? "Metro" : "RER";
        const symbole = mode === "Métro" ? "Metro-M" : "RER";
        for (const nom of [symbole, ...correspondances[mode].map(n => prefixe + "-" + n)]) {
            const image = creer("img", "indice");
            const dossier = indicesFigma.includes(nom) ? "figma" : "Composants/10-Indices";
            image.src = "assets/" + dossier + "/" + nom + ".svg";
            image.alt = nom === symbole ? mode : nom.split("-")[1];
            conteneur.append(image);
        }
    }
}

function actualiser(action, delai) {
    let minuterie;
    let enCours = false;
    async function lancer() {
        if (document.hidden || enCours) return;
        enCours = true;
        const debut = performance.now();
        try {
            await action();
        } finally {
            enCours = false;
            // Mesurer entre deux départs de requête, sans requêtes concurrentes.
            if (!document.hidden) {
                minuterie = setTimeout(lancer, Math.max(0, delai - (performance.now() - debut)));
            }
        }
    }
    document.addEventListener("visibilitychange", () => {
        clearTimeout(minuterie);
        lancer();
    });
    lancer();
}

async function afficherTrafic() {
    const titre = element("titre-trafic");
    const message = element("message-trafic");
    try {
        const trafic = await lire("trafic");
        if (trafic.etat === "aucune_perturbation_signalee") {
            titre.textContent = "Trafic normal";
            message.textContent = "Sur toute la ligne 1";
        } else if (trafic.etat === "perturbe") {
            titre.textContent = "Trafic perturbé";
            message.textContent = trafic.perturbations.map(p => p.message || p.titre).join(" • ");
        } else throw new Error();
    } catch {
        titre.textContent = "Information trafic";
        message.textContent = "Information indisponible";
    }
    message.classList.toggle("detail", message.textContent.length > 28);
}

if (element("heure")) {
    const horloge = new Intl.DateTimeFormat("fr-FR", {
        hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris"
    });
    const afficherHeure = () => element("heure").textContent = horloge.format(new Date());
    afficherHeure();
    setInterval(afficherHeure, 1000);

    const navigation = creer("nav", "navigation");
    const suffixe = "?station=" + adresse;
    const liens = {
        Accueil: "./" + suffixe, "Quai A": "quai.html" + suffixe + "&direction=A",
        "Quai B": "quai.html" + suffixe + "&direction=B",
        Ligne: "ligne.html" + suffixe, Station: "station.html" + suffixe
    };
    for (const [nom, chemin] of Object.entries(liens)) {
        const lien = creer("a", "", nom);
        lien.href = chemin;
        if (lien.href === location.href) lien.setAttribute("aria-current", "page");
        navigation.append(lien);
    }
    document.querySelector(".mention").prepend(navigation);
}
if (element("titre-trafic")) actualiser(afficherTrafic, 120000);
