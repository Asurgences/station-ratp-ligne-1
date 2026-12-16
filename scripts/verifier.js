import { stations, passages, trafic } from '../backend/voyageurs.js'
console.log('Alertes actives', await trafic())
for (const station of stations) {
  try {
    const { Aller, Retour } = await passages(station.id)
    console.log(station.nom, Aller.length, Retour.length, Aller[0]?.destination, Retour[0]?.destination)
  } catch (erreur) {
    console.error(station.nom, erreur.message)
    process.exitCode = 1
  }
  await new Promise(fin => setTimeout(fin, 500))
}
