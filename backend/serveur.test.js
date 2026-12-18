const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

// Les tests ne doivent jamais utiliser la vraie clé ni consommer le quota PRIM.
process.env.CLE_PRIM = "test";
const application = require("./index");

test("L’API fonctionne seule sur les 25 stations", async (t) => {
    const serveur = application.listen(0, "127.0.0.1");
    t.after(() => serveur.close());
    await once(serveur, "listening");
    const adresse = "http://127.0.0.1:" + serveur.address().port;
    const appeler = global.fetch;
    const maintenant = Date.parse("2026-12-17T09:00:00+01:00");
    t.mock.method(Date, "now", () => maintenant);

    function visite(sens, embarquement = "boarding") {
        return { MonitoredVehicleJourney: {
            DirectionRef: { value: sens },
            MonitoredCall: {
                ExpectedArrivalTime: "2026-12-17T08:59:00+01:00",
                ExpectedDepartureTime: "2026-12-17T09:03:00+01:00",
                DepartureBoardingActivity: embarquement
            }
        } };
    }

    t.mock.method(global, "fetch", async () => Response.json({
        Siri: { ServiceDelivery: { StopMonitoringDelivery: [{
            Status: true,
            MonitoredStopVisit: [visite("Aller"), visite("Retour"), visite("Aller", "noBoarding")]
        }] } }
    }));

    const reponse = await appeler(adresse + "/api/stations");
    assert.equal(reponse.headers.get("access-control-allow-origin"), "*");
    const stations = await reponse.json();
    assert.equal(stations.length, 25);
    for (const station of stations) {
        const fiche = await appeler(adresse + "/api/station?station=" + station.adresse);
        assert.deepEqual((await fiche.json()).station, station);
    }

    for (const [station, quai, oppose] of [
        ["la-defense", "quaiB", "quaiA"],
        ["chateau-de-vincennes", "quaiA", "quaiB"]
    ]) {
        const resultat = await appeler(adresse + "/api/passages?station=" + station);
        const donnees = await resultat.json();
        assert.equal(Date.parse(donnees.dateCalcul), maintenant);
        assert.equal(donnees[quai].length, 1);
        assert.equal(donnees[quai][0].tempsAttente, 3);
        assert.deepEqual(donnees[oppose], []);
    }
    for (const chemin of ["/.env", "/serveur.js", "/package.json", "/.git/config"]) {
        assert.equal((await appeler(adresse + chemin)).status, 404);
    }
});
