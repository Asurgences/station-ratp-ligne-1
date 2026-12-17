// Récupération de la station actuelle

const stationNavigation = new URLSearchParams(
    window.location.search
).get("station");

const adresseStation = encodeURIComponent(stationNavigation || "");

// Création du menu de navigation

const navigation = document.createElement("nav");

navigation.classList.add("navigation");

navigation.innerHTML = `
    <a href="index.html">Accueil</a>

    <a href="quai.html?station=${adresseStation}&direction=A">
        Quai A
    </a>

    <a href="quai.html?station=${adresseStation}&direction=B">
        Quai B
    </a>

    <a href="ligne.html?station=${adresseStation}">
        Ligne
    </a>

    <a href="station.html?station=${adresseStation}">
        Station
    </a>
`;

document.querySelector(".mention").appendChild(navigation);