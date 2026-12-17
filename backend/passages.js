const stations = require("./stations.json");

function preparerPassages(visites, maintenant = Date.now(), idStation) {
    const passages = [];
    const aLaDefense = idStation === stations[0].id;
    const aVincennes = idStation === stations.at(-1).id;

    for (const visite of visites) {
        const trajet = visite.MonitoredVehicleJourney;
        const arret = trajet.MonitoredCall;
        const sens = trajet.DirectionRef?.value ?? null;
        if (arret?.DepartureBoardingActivity === "noBoarding") continue;
        if ((aLaDefense && sens === "Aller") || (aVincennes && sens === "Retour")) continue;

        // Au terminus de départ, la rame peut déjà être à quai.
        const heureArriveePrevue = arret?.ExpectedArrivalTime ?? null;
        const heureDepartPrevue = arret?.ExpectedDepartureTime ?? null;
        const heurePassage = (aLaDefense || aVincennes) ? heureDepartPrevue : heureArriveePrevue;
        const instant = Date.parse(heurePassage);

        // On ignore les horaires inutilisables, les arrivées passées et les annulations.
        if (!Number.isFinite(instant) || instant < maintenant) continue;
        if (arret.ArrivalStatus === "cancelled" || arret.DepartureStatus === "cancelled") continue;

        const tempsAttente = Math.floor((instant - maintenant) / 60000);
        passages.push({
            sens,
            destination: trajet.DestinationName?.[0]?.value ?? null,
            heureArriveePrevue,
            heureDepartPrevue,
            heurePassage,
            tempsAttente
        });
    }

    // Deux métros peuvent avoir la même attente en minutes, mais arriver à des secondes différentes.
    passages.sort((a, b) => Date.parse(a.heurePassage) - Date.parse(b.heurePassage));
    return passages;
}

module.exports = preparerPassages;
