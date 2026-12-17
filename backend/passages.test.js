const test = require("node:test");
const assert = require("node:assert/strict");
const preparerPassages = require("./passages");

const maintenant = Date.parse("2026-12-17T14:00:00+01:00");

function visite(heure, statut) {
    return {
        MonitoredVehicleJourney: {
            MonitoredCall: { ExpectedArrivalTime: heure, ArrivalStatus: statut }
        }
    };
}

test("L’attente est arrondie à la minute inférieure", () => {
    const visites = [0, 59, 60, 230].map((secondes) =>
        visite(new Date(maintenant + secondes * 1000).toISOString())
    );
    const passages = preparerPassages(visites, maintenant);
    assert.deepEqual(passages.map(p => p.tempsAttente), [0, 0, 1, 3]);
});

test("Le tri tient compte des secondes et du décalage horaire", () => {
    const premier = "2026-12-17T14:02:05+01:00";
    const second = "2026-12-17T13:02:50Z";
    const passages = preparerPassages([visite(second), visite(premier)], maintenant);
    assert.deepEqual(passages.map(p => p.heureArriveePrevue), [premier, second]);
});

test("Les arrivées passées, inconnues ou annulées sont exclues", () => {
    const visites = [
        visite("2026-12-17T13:59:59+01:00"),
        visite(undefined),
        visite("invalide"),
        visite("2026-12-17T14:10:00+01:00", "cancelled")
    ];
    assert.deepEqual(preparerPassages(visites, maintenant), []);
    assert.deepEqual(preparerPassages([], maintenant), []);
});
