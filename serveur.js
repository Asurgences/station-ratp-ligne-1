import { createServer } from 'node:http'
import repondre from './api/info.js'

const port = Number(process.env.PORT || 3000)
createServer((requete, reponse) => {
  if (requete.url.split('?')[0] === '/api/info') return repondre(requete, reponse)
  reponse.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' })
  reponse.end(JSON.stringify({ erreur: 'Route inconnue' }))
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/api/info?type=stations'))
