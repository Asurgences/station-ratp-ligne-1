const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { setImmediate: attendre } = require("node:timers/promises");

const scripts = ["navigation", "quai"].map(nom =>
    readFileSync(join(__dirname, "../frontend/js", nom + ".js"), "utf8")
).join("\n");

async function ouvrirQuai(t, latence) {
    t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"] });
    const appels = [];
    const champs = {};
    const document = {
        hidden: false,
        addEventListener(nom, action) { this[nom] = action; },
        querySelector() { return {}; },
        getElementById(id) {
            if (["heure", "titre-trafic"].includes(id)) return null;
            return champs[id] ??= { parentElement: { classList: { toggle() {} } }, nextElementSibling: {} };
        }
    };
    const origine = Date.parse("2026-12-18T10:00:00Z");
    async function fetch(url) {
        if (url === "/api/stations") return Response.json([{ nom: "Saint-Paul" }, { adresse: "bastille" }]);
        assert.equal(url, "/api/passages?station=bastille");
        appels.push(Date.now());
        await new Promise(resolve => setTimeout(resolve, latence));
        const maintenant = origine + Date.now();
        return Response.json({
            dateCalcul: new Date(maintenant),
            quaiA: [5, 270, 450].map(s => origine + s * 1000)
                .filter(h => h >= maintenant).map(h => ({ heurePassage: new Date(h) }))
        });
    }
    runInNewContext(scripts, {
        location: { search: "?station=bastille&direction=A" }, document, fetch,
        performance: { now: Date.now }, Date, URLSearchParams, AbortSignal,
        setTimeout, clearTimeout, setInterval
    });
    await attendre();
    return {
        appels, document,
        attentes: () => [champs["premier-passage"].textContent, champs["second-passage"].textContent],
        async avancer(ms) { t.mock.timers.tick(ms); await attendre(); }
    };
}

test("Quai : 10 s entre les appels malgré la latence, changement de rame à la réponse", async t => {
    const { appels, attentes, avancer } = await ouvrirQuai(t, 350);
    await avancer(350);
    assert.deepEqual(attentes(), [0, 4]);
    await avancer(9650);
    assert.deepEqual(appels, [0, 10000]);
    assert.deepEqual(attentes(), [0, 4]);
    await avancer(350);
    assert.deepEqual(attentes(), [4, 7]);
    await avancer(9650);
    assert.deepEqual(appels, [0, 10000, 20000]);
});

test("Quai : pas de chevauchement ni de lecture en arrière-plan", async t => {
    const { appels, document, avancer } = await ouvrirQuai(t, 12000);
    await avancer(11000);
    assert.deepEqual(appels, [0]);
    document.hidden = true;
    document.visibilitychange();
    await avancer(15000);
    assert.deepEqual(appels, [0]);
    document.hidden = false;
    document.visibilitychange();
    assert.deepEqual(appels, [0, 26000]);
});
