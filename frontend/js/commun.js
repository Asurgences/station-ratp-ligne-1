async function recupererStations() {

    const reponse = await fetch("https://station-ratp-ligne-1-api.vercel.app/api/stations");

    const stations = await reponse.json();

    console.log(stations);

    const select = document.getElementById("station");

    for (let i = 0; i < stations.length; i++) {

        const option = document.createElement("option");

        option.textContent = stations[i].nom;

        option.value = stations[i].adresse;

        select.appendChild(option);

    }

}

recupererStations();

const menuStation = document.getElementById("station");

menuStation.addEventListener("change", function() {

    const stationChoisie = menuStation.value;

    console.log(stationChoisie);

});

const boutonQuaiA = document.getElementById("quaiA");

boutonQuaiA.addEventListener("click", function() {

    const stationChoisie = menuStation.value;

    if (stationChoisie === "") {
        alert("Veuillez choisir une station");
        return;
    }

    window.location.href = "quai.html?station="
        + encodeURIComponent(stationChoisie)
        + "&direction=A";

});

const boutonQuaiB = document.getElementById("quaiB");

boutonQuaiB.addEventListener("click", function() {

    const stationChoisie = menuStation.value;

    if (stationChoisie === "") {
        alert("Veuillez choisir une station");
        return;
    }

    window.location.href = "quai.html?station="
        + encodeURIComponent(stationChoisie)
        + "&direction=B";

});

const boutonLigne = document.getElementById("ligne");

boutonLigne.addEventListener("click", function() {

    const stationChoisie = menuStation.value;

    if (stationChoisie === "") {
        alert("Veuillez choisir une station");
        return;
    }

    window.location.href = "ligne.html?station="
        + encodeURIComponent(stationChoisie);

});

const boutonStation = document.getElementById("ficheStation");

boutonStation.addEventListener("click", function() {

    const stationChoisie = menuStation.value;

    if (stationChoisie === "") {
        alert("Veuillez choisir une station");
        return;
    }

    window.location.href = "station.html?station="
        + encodeURIComponent(stationChoisie);

});