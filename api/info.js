import { stations, passages, trafic } from '../backend/voyageurs.js'

const cache = new Map()
async function obtenir(cle, charger) {
  const precedent = cache.get(cle)
  if (precedent?.expiration > Date.now()) return precedent.promesse
  // Deux quais ouverts ensemble partagent le même appel PRIM.
  const promesse = charger().then(resultat => ({ resultat, date: Date.now() }))
  cache.set(cle, { expiration: Date.now() + 15000, promesse })
  try {
    return await promesse
  } catch (erreur) {
    cache.delete(cle)
    throw erreur
  }
}

export default async function repondre(requete, reponse) {
  reponse.setHeader('Content-Type', 'application/json; charset=utf-8')
  reponse.setHeader('Cache-Control', 'no-store')
  function envoyer(code, objet) {
    reponse.statusCode = code
    reponse.end(JSON.stringify(objet))
  }
  if (requete.method !== 'GET') return envoyer(405, { erreur: 'Méthode refusée' })
  const parametres = new URL(requete.url, 'http://localhost').searchParams
  const type = parametres.get('type')
  const id = parametres.get('station')
  if (type === 'stations') return envoyer(200, stations)
  try {
    if (type === 'trafic') return envoyer(200, await obtenir('trafic', trafic))
    if (type === 'passages' && stations.some(s => s.id === id)) {
      return envoyer(200, await obtenir(id, () => passages(id)))
    }
    envoyer(400, { erreur: 'Station ou requête inconnue' })
  } catch {
    envoyer(503, { erreur: 'Données PRIM indisponibles. Rechargez la page dans un instant.' })
  }
}
