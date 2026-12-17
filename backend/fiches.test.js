const test = require("node:test");
const assert = require("node:assert/strict");
const { stations, trouverStation } = require("./stations");
const fiches = require("./fiches.json");

test("Chaque station possède une fiche et exclut le métro 1 de ses correspondances", () => {
    assert.equal(Object.keys(fiches).length, stations.length);
    for (const station of stations) {
        const { correspondances } = fiches[station.id];
        assert.ok(!correspondances.Métro?.includes("1"));
        for (const lignes of Object.values(correspondances)) {
            assert.equal(new Set(lignes).size, lignes.length);
        }
    }
    assert.deepEqual(fiches[trouverStation("bastille").id].correspondances.Métro, ["5", "8"]);
});

test("Les sorties sont triées et sans doublons", () => {
    for (const { sorties } of Object.values(fiches)) {
        assert.ok(sorties.length > 0);
        assert.equal(new Set(sorties.map(s => JSON.stringify(s))).size, sorties.length);
        assert.ok(sorties.every((s, i) => s.nom && (!i || s.numero >= sorties[i - 1].numero)));
    }
});

test("Les services sont classés par distance dans un rayon de 500 mètres", () => {
    for (const { services } of Object.values(fiches)) {
        assert.ok(services.length <= 5);
        for (const [i, service] of services.entries()) {
            assert.ok(service.type && service.nom);
            assert.ok(service.distance >= 0 && service.distance <= 500);
            if (i > 0) assert.ok(service.distance >= services[i - 1].distance);
        }
    }
});
