// Vérification manuelle de l'API locale ou publiée, avec trois appels à PRIM pour les passages.
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000");

async function lire(chemin, code = 200) {
    const reponse = await fetch(new URL(chemin, base), { signal: AbortSignal.timeout(20000) });
    assert.equal(reponse.status, code, chemin + " HTTP " + reponse.status);
    if (code === 200) return reponse.json();
}

async function verifier() {
    const stations = await lire("/api/stations");
    assert.equal(stations.length, 25);
    for (const station of stations) {
        const fiche = await lire("/api/station?station=" + station.adresse);
        assert.equal(fiche.station.id, station.id);
    }
    console.log("25 fiches vérifiées");
    await lire("/api/passages", 400);
    await lire("/api/station?station=inconnue", 404);
    await lire("/.env", 404);
    for (const nom of ["la-defense", "chatelet", "chateau-de-vincennes"]) {
        const resultat = await lire("/api/passages?station=" + nom);
        assert.equal(resultat.station.adresse, nom);
        for (const quai of [resultat.quaiA, resultat.quaiB]) {
            assert.ok(quai.every((p, i) => p.tempsAttente >= 0 &&
                (!i || Date.parse(p.heurePassage) >= Date.parse(quai[i - 1].heurePassage))));
        }
        if (nom === "la-defense") assert.equal(resultat.quaiA.length, 0);
        if (nom === "chateau-de-vincennes") assert.equal(resultat.quaiB.length, 0);
        console.log(nom, "passages A et B", resultat.quaiA.length, resultat.quaiB.length);
    }
    console.log("Trafic", (await lire("/api/trafic")).etat);
}

verifier();
