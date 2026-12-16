export const ligne = 'C01371'

export async function interroger(chemin) {
  if (!process.env.CLE_PRIM) throw new Error('Clé PRIM absente')
  const reponse = await fetch('https://prim.iledefrance-mobilites.fr/marketplace/' + chemin, {
    headers: { apiKey: process.env.CLE_PRIM },
    signal: AbortSignal.timeout(12000),
    redirect: 'error'
  })
  if (!reponse.ok) throw new Error('PRIM HTTP ' + reponse.status)
  return reponse.json()
}
