const test = require("node:test");
const assert = require("node:assert/strict");
const { preparerTrafic } = require("./trafic");

function alerte(id, statut = "active") {
    return {
        status: statut,
        impacted_objects: [{ pt_object: { id } }],
        severity: { effect: "NO_SERVICE" },
        messages: [
            { channel: { types: ["notification"] }, text: "Travaux" },
            { channel: { types: ["web"] }, text: "<p>Arrêt non desservi</p>" }
        ]
    };
}

function rapport(...alertes) {
    return { traffic_reports: [], disruptions: alertes };
}

test("Une interruption active est lisible et ne figure qu’une fois", () => {
    const incident = alerte("line:IDFM:C01371");
    const trafic = preparerTrafic(rapport(incident, incident));
    assert.equal(trafic.etat, "perturbe");
    assert.deepEqual(trafic.perturbations, [
        { titre: "Travaux", message: "Arrêt non desservi", effet: "NO_SERVICE" }
    ]);
});

test("Une fermeture sur le quai de Châtelet est retenue, celle du métro 4 est écartée", () => {
    const autre = alerte("stop_point:IDFM:463306");
    assert.equal(preparerTrafic(rapport(autre)).perturbations.length, 0);
    assert.equal(preparerTrafic(rapport(alerte("stop_point:IDFM:22087"))).etat, "perturbe");
});

test("Seules les perturbations en cours sur la ligne 1 sont retenues", () => {
    const ascenseur = alerte("stop_area:IDFM:71517");
    ascenseur.tags = ["Ascenseur"];
    const correspondance = alerte("line:IDFM:C01374");
    correspondance.impacted_objects.push({ pt_object: { id: "stop_area:IDFM:71264" } });
    const trafic = preparerTrafic(rapport(ascenseur, correspondance,
        alerte("line:IDFM:C01371", "future"), alerte("line:IDFM:C01371", "past")));
    assert.equal(trafic.etat, "aucune_perturbation_signalee");
    assert.deepEqual(trafic.perturbations, []);
});

test("Une station fermée et un tronçon interrompu sont pris en compte", () => {
    assert.equal(preparerTrafic(rapport(alerte("stop_area:IDFM:71264"))).etat, "perturbe");
    const travaux = alerte("route:exemple");
    travaux.impacted_objects[0].impacted_section = { line: { id: "line:IDFM:C01371" } };
    assert.equal(preparerTrafic(rapport(travaux)).etat, "perturbe");
});

test("Un rapport invalide ne doit pas produire un avis rassurant", () => {
    assert.throws(() => preparerTrafic({}));
    assert.throws(() => preparerTrafic({ ...rapport(), error: {} }));
    assert.throws(() => preparerTrafic(rapport({})));
    assert.equal(preparerTrafic(rapport()).etat, "aucune_perturbation_signalee");
});
