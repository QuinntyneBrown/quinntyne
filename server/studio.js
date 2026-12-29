import { protect,reveal } from './private.js'

export function fields(data,names){
  if(!names.every(k=>typeof data?.[k]==='string' && data[k].trim() && data[k].length<=4000)) return null
  return Object.fromEntries(names.map(k=>[k,data[k].trim()]))
}
const email=value=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
const commands={}

export function studio(db,method,path,data,send,res){
  const invalid=()=>res.writeHead(400).end()
  const encode=row=>protect(db,'studio',JSON.stringify(row))
  const decode=row=>({...JSON.parse(reveal(db,'studio',row.body)),id:row.id,revision:row.revision})
  if(path==='/api/studio'){
    if(method==='GET') return send(db.prepare('SELECT * FROM assignments ORDER BY id DESC').all().map(decode))
    const client=fields(data,['client','contact','email','assignment','brief'])
    if(method!=='POST'||!client||!email(client.email)) return invalid()
    const body=encode({...client,stage:'Enquiry',versions:[],payments:[],messages:[],tasks:[]})
    return send(db.prepare('INSERT INTO assignments(body) VALUES (?) RETURNING id').get(body))
  }
  const match=path.match(/^\/api\/studio\/(\d+)\/([a-z-]+)$/)
  if(method!=='POST'||!match||!Object.hasOwn(commands,match[2])) return invalid()
  const record=db.prepare('SELECT * FROM assignments WHERE id=?').get(match[1])
  if(!record) return res.writeHead(404).end()
  if(data?.revision!==record.revision) return res.writeHead(409).end()
  const row=decode(record)
  if(!commands[match[2]](row,data)) return invalid()
  const result=db.prepare('UPDATE assignments SET body=?, revision=revision+1 WHERE id=? AND revision=? RETURNING revision')
    .get(encode(row),row.id,record.revision)
  return result?send(result):res.writeHead(409).end()
}
