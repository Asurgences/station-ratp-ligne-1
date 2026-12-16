import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import repondre from './api/info.js'

const fichiers = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/ecrans.js', ['ecrans.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']]
])

const port = Number(process.env.PORT || 3000)
createServer(async (requete, reponse) => {
  const chemin = requete.url.split('?')[0]
  if (chemin === '/api/info') return repondre(requete, reponse)
  try {
    const [nom, type] = fichiers.get(chemin)
    const contenu = await readFile(new URL('./public/' + nom, import.meta.url))
    reponse.writeHead(200, { 'Content-Type': type + '; charset=utf-8' })
    reponse.end(contenu)
  } catch {
    reponse.writeHead(404).end('Introuvable')
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
