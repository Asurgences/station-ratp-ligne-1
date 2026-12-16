import { interroger, ligne } from './prim.js'
import stations from '../donnees/stations.json' with { type: 'json' }

export function trierPassages(donnees, maintenant = Date.now()) {
  const livraison = donnees.Siri.ServiceDelivery.StopMonitoringDelivery[0]
  if (livraison.ErrorCondition || String(livraison.Status) === 'false') throw new Error('Données de passage indisponibles')
  const quais = { Aller: [], Retour: [] }
  for (const visite of livraison.MonitoredStopVisit ?? []) {
    const trajet = visite.MonitoredVehicleJourney
    if (trajet.LineRef.value !== 'STIF:Line::' + ligne + ':') continue
    const arret = trajet.MonitoredCall
    const direction = trajet.DirectionRef?.value
    if (!Object.hasOwn(quais, direction)) continue
    if (['cancelled', 'noReport'].includes(arret.DepartureStatus) || arret.DepartureBoardingActivity === 'noBoarding') continue
    const heure = Date.parse(arret.ExpectedDepartureTime ?? arret.ExpectedArrivalTime)
    if (!Number.isFinite(heure) || heure < maintenant) continue
    quais[direction].push({
      heure,
      destination: trajet.DestinationName?.[0]?.value,
      aQuai: arret.VehicleAtStop === true
    })
  }
  for (const trains of Object.values(quais)) trains.sort((a, b) => a.heure - b.heure)
  return quais
}

export function lireTrafic(rapport) {
  const reference = 'line:IDFM:' + ligne
  const alertes = []
  for (const incident of rapport.disruptions) {
    if (incident.status !== 'active') continue
    const concerneLigne = incident.impacted_objects.some(objet =>
      objet.pt_object?.id === reference || objet.pt_object?.route?.line?.id === reference ||
      objet.impacted_section?.line?.id === reference || objet.impacted_rail_section?.line?.id === reference)
    const lieALigne = rapport.traffic_reports.some(reseau =>
      reseau.lines?.some(l => l.id === reference && l.links?.some(lien => lien.id === incident.id)))
    if (!concerneLigne && !lieALigne) continue
    const message = incident.messages.find(m => m.channel.types.includes('web')) ?? incident.messages[0]
    const texte = message?.text.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim()
    alertes.push(texte || incident.severity.name)
  }
  return [...new Set(alertes)]
}

export async function passages(id) {
  const requete = new URLSearchParams({ MonitoringRef: 'STIF:StopArea:SP:' + id + ':', LineRef: 'STIF:Line::' + ligne + ':' })
  return trierPassages(await interroger('stop-monitoring?' + requete))
}

export async function trafic() {
  return lireTrafic(await interroger('v2/navitia/lines/line:IDFM:' + ligne + '/traffic_reports'))
}

export { stations }
