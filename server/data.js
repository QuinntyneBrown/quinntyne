import { DatabaseSync } from 'node:sqlite'

export function open(file) {
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)')
  return db
}

async function read(req) {
  if(req.headers['content-type'] !== 'application/json') return null
  let bytes = 0
  const chunks = []
  for await(const chunk of req){
    bytes += chunk.length
    if(bytes>16384) return null
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) } catch { return null }
}
export async function api(req,res,db,path){
  const send = value => res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(value))
  if(path==='/api/tasks' && req.method==='GET')
    return send(db.prepare('SELECT * FROM tasks ORDER BY id DESC').all())
  const data = await read(req)
  if(path==='/api/tasks' && req.method==='POST'){
    const title = typeof data?.title==='string' && data.title.trim()
    if(!title || title.length>300) return res.writeHead(400).end()
    return send(db.prepare('INSERT INTO tasks(title) VALUES (?) RETURNING *').get(title))
  }
  if(/^\/api\/tasks\/\d+$/.test(path) && req.method==='PATCH'){
    if(typeof data?.done!=='boolean') return res.writeHead(400).end()
    const row = db.prepare('UPDATE tasks SET done=? WHERE id=? RETURNING *').get(+data.done,path.split('/').at(-1))
    if(row) return send(row)
  }
  res.writeHead(404).end()
}
