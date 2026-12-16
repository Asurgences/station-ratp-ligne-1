import test from 'node:test'
import assert from 'node:assert/strict'
import { stations, trierPassages, lireTrafic } from '../backend/voyageurs.js'
import repondre from '../api/info.js'

function visite(sens, secondes, statut = 'onTime') {
  return { MonitoredVehicleJourney: {
    LineRef: { value: 'STIF:Line::C01371:' },
    DirectionRef: { value: sens },
    MonitoredCall: { ExpectedDepartureTime: new Date(secondes * 1000).toISOString(), DepartureStatus: statut }
  } }
}

function siri(livraison) {
  return { Siri: { ServiceDelivery: { StopMonitoringDelivery: [livraison] } } }
}

test('Séparation des quais, tri et suppression des départs passés ou annulés', () => {
  const visites = [visite('Aller', 12), visite('Retour', 4), visite('Aller', 1),
    visite('Aller', 5), visite('Retour', 10, 'cancelled'), visite('Inconnu', 9)]
  const quais = trierPassages(siri({ MonitoredStopVisit: visites }), 2000)
  assert.deepEqual(quais.Aller.map(t => t.heure), [5000, 12000])
  assert.deepEqual(quais.Retour.map(t => t.heure), [4000])
})

test('Un échec PRIM se distingue de l’absence de départs', () => {
  assert.throws(() => trierPassages(siri({ ErrorCondition: {} })))
  assert.deepEqual(trierPassages(siri({ Status: true })), { Aller: [], Retour: [] })
})

test('Les alertes sont actives, liées à la ligne et sans doublons', () => {
  const incident = {
    status: 'active', impacted_objects: [{ pt_object: { id: 'line:IDFM:C01371' } }],
    messages: [{ text: '<p>Interruption</p>', channel: { types: ['web'] } }]
  }
  const rapport = { traffic_reports: [], disruptions: [incident, incident,
    { ...incident, status: 'future' }, { ...incident, impacted_objects: [] }] }
  assert.deepEqual(lireTrafic(rapport), ['Interruption'])
  assert.throws(() => lireTrafic({}))
})

test('Les 25 stations ont un identifiant unique, des sorties et des services', () => {
  assert.equal(new Set(stations.map(s => s.id)).size, 25)
  assert.equal(stations.length, 25)
  for (const station of stations) {
    assert.ok(station.nom && station.sorties.length && station.services.length)
    assert.ok(station.services.every(s => s.metres <= 500))
  }
})

test('Une station inconnue est refusée avant tout appel à PRIM', async () => {
  const reponse = { setHeader() {}, end() {} }
  await repondre({ method: 'GET', url: '/api/info?type=passages&station=000' }, reponse)
  assert.equal(reponse.statusCode, 400)
})
