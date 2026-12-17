function preparerPassages(visites, maintenant = Date.now()) {
    const passages = [];

    for (const visite of visites) {
        const trajet = visite.MonitoredVehicleJourney;
        const arret = trajet.MonitoredCall;
        const heureArriveePrevue = arret?.ExpectedArrivalTime;
        const arrivee = Date.parse(heureArriveePrevue);

        // On ignore les horaires inutilisables, les arrivées passées et les annulations.
        if (!Number.isFinite(arrivee) || arrivee < maintenant) continue;
        if (arret.ArrivalStatus === "cancelled" || arret.DepartureStatus === "cancelled") continue;

        const tempsAttente = Math.floor((arrivee - maintenant) / 60000);
        passages.push({
            sens: trajet.DirectionRef?.value ?? null,
            destination: trajet.DestinationName?.[0]?.value ?? null,
            heureArriveePrevue,
            tempsAttente
        });
    }

    // Deux métros peuvent avoir la même attente en minutes, mais arriver à des secondes différentes.
    passages.sort((a, b) => Date.parse(a.heureArriveePrevue) - Date.parse(b.heureArriveePrevue));
    return passages;
}

module.exports = preparerPassages;
