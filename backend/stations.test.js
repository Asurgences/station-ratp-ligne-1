const test = require("node:test");
const assert = require("node:assert/strict");
const { stations, trouverStation } = require("./stations");

test("Les 25 stations sont accessibles par leur nom, leur adresse et leur identifiant", () => {
    assert.equal(stations.length, 25);
    assert.equal(stations[0].adresse, "la-defense");
    assert.equal(stations.at(-1).adresse, "chateau-de-vincennes");
    for (const station of stations) {
        assert.equal(trouverStation(station.nom), station);
        assert.equal(trouverStation(station.adresse), station);
        assert.equal(trouverStation(station.id), station);
    }
});

test("Les majuscules, espaces et accents sont acceptés", () => {
    assert.equal(trouverStation("  CHÂTELET ").id, "71264");
    assert.equal(trouverStation("hotel de ville").nom, "Hôtel de Ville");
    assert.equal(trouverStation("Château de Vincennes").id, "71634");
});

test("Une demande absente, inconnue ou multiple ne choisit aucune station", () => {
    for (const choix of [undefined, "", "   ", "inconnue", ["nation", "bastille"]]) {
        assert.equal(trouverStation(choix), undefined);
    }
});
