import { writeFile } from 'node:fs/promises'
import { interroger, ligne } from '../backend/prim.js'

async function exporter(jeu, champs, filtre = '') {
  const parametres = new URLSearchParams({ select: champs, where: filtre, limit: '-1' })
  const reponse = await fetch('https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/' +
    jeu + '/exports/json?' + parametres, { signal: AbortSignal.timeout(45000) })
  if (!reponse.ok) throw new Error(jeu + ' HTTP ' + reponse.status)
  return reponse.json()
}

const { routes } = await interroger('v2/navitia/lines/line:IDFM:' + ligne + '/routes?depth=3')
const parcours = routes.sort((a, b) => b.stop_points.length - a.stop_points.length)[0].stop_points
// La ligne 1 est parcourue d'ouest en est.
if (+parcours[0].coord.lon > +parcours.at(-1).coord.lon) parcours.reverse()
const [gares, relations, acces, ventes, sanitaires] = await Promise.all([
  exporter('emplacement-des-gares-idf', 'id_ref_zdc,id_ref_zda,idrefligc,res_com'),
  exporter('relations-acces', 'zdaid,accid'),
  exporter('acces', 'accid,accshortname,accname', "accisexit='true'"),
  exporter('points-de-vente', 'pdvname,pdvtypename,point_geo'),
  exporter('sanitaires-reseau-ratp', 'station,localisation,coord_geo', "accessible_au_public='oui'")
])

function distance(a, b) {
  // Approximation locale en mètres en Île-de-France.
  return Math.round(Math.hypot((a.lon - b.lon) * 73000, (a.lat - b.lat) * 111200))
}

const stations = parcours.map(arret => {
  const id = arret.stop_area.id.split(':').at(-1)
  const pole = gares.filter(g => String(g.id_ref_zdc) === id)
  const zones = pole.map(g => String(g.id_ref_zda))
  const correspondances = pole.filter(g => g.idrefligc !== ligne).map(g => g.res_com).filter(Boolean)
  const identifiants = relations.filter(r => zones.includes(r.zdaid)).map(r => r.accid)
  const sorties = acces.filter(a => identifiants.includes(a.accid))
    .sort((a, b) => a.accshortname - b.accshortname)
    .map(a => [a.accshortname || '', a.accname].join(' ').trim())
  const services = [
    ...ventes.map(v => ({ nom: [v.pdvtypename, v.pdvname?.replace(/ \d{6}$/, '')].filter(Boolean).join(' · '), position: v.point_geo })),
    ...sanitaires.map(s => ({ nom: 'Toilettes · ' + (s.localisation || s.station), position: s.coord_geo }))
  ].filter(s => s.position).map(s => ({ nom: s.nom, metres: distance(arret.stop_area.coord, s.position) }))
    .filter(s => s.metres <= 500).sort((a, b) => a.metres - b.metres)
    .filter((service, index, liste) => liste.findIndex(s => s.nom === service.nom) === index)
    .slice(0, 5)
  return { id, nom: arret.name, correspondances: [...new Set(correspondances)],
    sorties: [...new Set(sorties)], services }
})
if (stations.length !== gares.filter(g => g.idrefligc === ligne).length ||
    new Set(stations.map(s => s.id)).size !== stations.length || !stations.length) {
  throw new Error('Parcours incomplet, ancien fichier conservé')
}
console.table(stations.map(s => [s.nom, s.correspondances.join(', '), s.sorties.length, s.services.length]))
await writeFile('donnees/stations.json', JSON.stringify(stations, null, 2) + '\n')
