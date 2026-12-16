const element = id => document.getElementById(id)
const parametres = new URLSearchParams(location.search)
const heureParis = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit'
})

async function demander(type, station = '') {
  const reponse = await fetch('/api/info?' + new URLSearchParams({ type, station }))
  if (!reponse.ok) throw new Error('Données indisponibles')
  return reponse.json()
}

function afficherListe(id, textes, vide) {
  for (const texte of textes.length ? textes : [vide]) {
    const ligne = document.createElement('li')
    ligne.textContent = texte
    element(id).append(ligne)
  }
}

function dater(date) {
  element('etat').textContent = 'Données à ' + heureParis.format(date) + ' · Rechargez pour actualiser'
}

async function afficherQuai(station, terminus, sens) {
  element('quai').hidden = false
  element('direction').textContent = 'Direction ' + terminus.nom
  if (station.id === terminus.id) {
    element('etat').textContent = 'Terminus · Départs sur l’autre quai'
    return
  }
  const { resultat, date } = await demander('passages', station.id)
  dater(date)
  const trains = resultat[sens].filter(train => train.heure >= date)
  const textes = trains.map(train => {
    const minutes = Math.floor((train.heure - date) / 60000)
    const attente = train.aQuai ? 'À quai' : minutes < 1 ? 'Moins de 1 min' : minutes + ' min'
    return attente + ' · ' + (train.destination || terminus.nom) + ' · ' + heureParis.format(train.heure)
  })
  afficherListe('passages', textes, 'Aucun départ annoncé')
}

async function afficherLigne(stations, station) {
  element('ligne').hidden = false
  for (const arret of stations) {
    const point = document.createElement('li')
    point.textContent = arret.nom
    if (station.id === arret.id) {
      point.setAttribute('aria-current', 'location')
      const repere = document.createElement('strong')
      repere.textContent = ' · Vous êtes ici'
      point.append(repere)
    }
    element('plan').append(point)
  }
  const { resultat, date } = await demander('trafic')
  dater(date)
  afficherListe('trafic', resultat, 'Aucune perturbation en cours signalée sur la ligne 1')
}

function afficherStation(station) {
  element('fiche').hidden = false
  element('etat').textContent = ''
  afficherListe('correspondances', station.correspondances, 'Aucune correspondance ferroviaire répertoriée')
  afficherListe('sorties', station.sorties, 'Sorties non renseignées')
  afficherListe('services', station.services.map(s => s.nom + ' · environ ' + s.metres + ' m'), 'Aucun service répertorié à moins de 500 m')
}

async function demarrer() {
  const stations = await demander('stations')
  for (const station of stations) element('station').add(new Option(station.nom, station.id))
  const id = parametres.get('station') ?? stations[0].id
  const ecran = parametres.get('ecran') ?? 'b'
  const station = stations.find(s => s.id === id)
  element('ecran').options[0].text = 'Quai A · ' + stations[0].nom
  element('ecran').options[1].text = 'Quai B · ' + stations.at(-1).nom
  if (!station || !['a', 'b', 'ligne', 'station'].includes(ecran)) {
    element('etat').textContent = 'Lien invalide. Choisissez une station et un écran.'
    return
  }
  element('station').value = id
  element('ecran').value = ecran
  element('nom').textContent = station.nom
  document.title = station.nom + ' · ' + element('ecran').selectedOptions[0].text
  if (ecran === 'station') return afficherStation(station)
  if (ecran === 'ligne') return afficherLigne(stations, station)
  if (ecran === 'a') return afficherQuai(station, stations[0], 'Aller')
  return afficherQuai(station, stations.at(-1), 'Retour')
}

demarrer().catch(() => {
  element('etat').textContent = 'Données indisponibles. Rechargez la page dans un instant.'
})
