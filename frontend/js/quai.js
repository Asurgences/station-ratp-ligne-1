const direction = parametres.get("direction");
const panneau = element("etat-passages");
const horaires = document.querySelector(".horaires");
let passages = [];
let origineHorloge;

function indiquer(texte) {
    panneau.textContent = texte;
    panneau.hidden = !texte;
    horaires.hidden = Boolean(texte);
}

function afficherAttentes() {
    // Seule une nouvelle réponse change l’ordre des rames.
    const maintenant = origineHorloge + performance.now();
    indiquer(passages.length ? "" : "Aucun passage annoncé");
    [element("premier-passage"), element("second-passage")].forEach((champ, i) => {
        const minutes = Math.floor((Date.parse(passages[i]?.heurePassage) - maintenant) / 60000);
        const valeur = passages[i] ? Math.max(0, minutes) : "—";
        champ.textContent = valeur;
        champ.parentElement.classList.toggle("long", String(valeur).length > 1);
        champ.nextElementSibling.hidden = !passages[i];
    });
}

async function chargerPassages() {
    try {
        const donnees = await lire("passages?station=" + adresse);
        const calcul = Date.parse(donnees.dateCalcul);
        origineHorloge = (Number.isFinite(calcul) ? calcul : Date.now()) - performance.now();
        passages = donnees["quai" + direction];
        afficherAttentes();
    } catch {
        passages = [];
        indiquer("Horaires indisponibles");
    }
}

async function afficherQuai() {
    const destinations = {A: "La Défense", B: "Château de Vincennes"};
    element("direction").textContent = ["A","B"].includes(direction) ? destinations[direction] : "Direction inconnue";
    indiquer("Chargement…");
    try {
        const stations = await lire("stations");
        const index = stations.findIndex(s => s.adresse === station);
        element("nom-station").textContent = stations[index]?.nom || "Station inconnue";
        if (index < 0 || !["A","B"].includes(direction)) return indiquer("Vérifiez la station et la direction");
        const suivant = stations[index + (direction === "A" ? -1 : 1)];
        element("prochain-arret").textContent = suivant?.nom.replace(" (Le Marais)", "") || "Terminus";
        if (!suivant) {
            document.querySelector(".prochain-arret span").hidden = true;
            return indiquer("Terminus • Aucun départ dans ce sens");
        }
        // Les minutes évoluent localement entre deux lectures du flux PRIM.
        actualiser(chargerPassages, 10000);
        setInterval(() => { if (passages.length) afficherAttentes(); }, 1000);
    } catch {
        element("nom-station").textContent = "Station indisponible";
        indiquer("Horaires indisponibles");
    }
}
afficherQuai();
