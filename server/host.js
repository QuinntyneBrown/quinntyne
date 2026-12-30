import { createServer } from 'node:http'
import { once } from 'node:events'
import { open } from './data.js'
import { route } from './routes.js'
import { tick } from './jobs.js'
import { maintain,diagnostic } from './settings.js'
import { databaseFile } from './backup.js'

export async function start(port = 4280, file = ':memory:', {readOnly=false}={}) {
  const db = open(file)
  const storage=databaseFile(db)
  const servers = []
  const close = () => Promise.all(servers.map(server =>
    new Promise(resolve => server.close(resolve)))).finally(()=>db.close())
  try {
    for (const address of ['127.0.0.1', '::1']) {
      const server = createServer(async (req, res) => {
        const started=performance.now()
        res.once('finish',()=>{
          try {diagnostic(storage,req.url.startsWith('/api/')?'api':'web',res.statusCode<400?'ok':'error',performance.now()-started)}catch{}
        })
        res.setHeader('Referrer-Policy','no-referrer')
        const authority = req.headers.host
        const allowed = ['127.0.0.1', '[::1]', 'localhost'].map(name => name + ':' + port)
        const origin = req.headers.origin
        const read = ['GET','HEAD'].includes(req.method)
        res.setHeader('Cache-Control','no-store')
        res.setHeader('X-Content-Type-Options','nosniff')
        res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'")
        if ((!read && readOnly) || !allowed.includes(authority) ||
            ((!read || origin !== undefined) && origin !== 'http://' + authority) ||
            req.headers['sec-fetch-site'] === 'cross-site') {
          return res.writeHead(403).end()
        }
        try {
          if(req.url==='/api/access') return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({readOnly}))
          await route(req,res,db)
        } catch {
          if (!res.headersSent) res.writeHead(500)
          res.end()
        }
      })
      servers.push(server)
      server.listen(port,address)
      await once(server,'listening')
      port = server.address().port
    }
    const timer=readOnly?null:setInterval(()=>{
      try {tick(db)} catch {console.error('Local work queue unavailable')}
    },1000)
    const maintenance=readOnly?null:setInterval(()=>{
      try{maintain(db)}catch{console.error('Check local backup settings')}
    },60000)
    return { port, close:()=>{clearInterval(maintenance);clearInterval(timer);return close()} }
  } catch (error) {
    await close()
    throw error
  }
}

