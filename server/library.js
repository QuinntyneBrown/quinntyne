import { protect,reveal } from './private.js'

export function library(db,method,path,data,send,res){
  const match=path.match(/^\/api\/(documents)(?:\/(\d+))?$/)
  if(!match) return res.writeHead(404).end()
  const [,kind,id]=match
  const decode=r=>({...JSON.parse(reveal(db,kind,r.body)),id:r.id,revision:r.revision})
  const encode=row=>protect(db,kind,JSON.stringify(row))
  if(method==='GET'&&!id)
    return send(db.prepare('SELECT * FROM library WHERE kind=? ORDER BY id DESC').all(kind).map(decode))
  if(method==='POST'&&!id && typeof data?.title==='string' && data.title.trim() && data.title.length<=300)
    return send(db.prepare('INSERT INTO library(kind,body) VALUES (?,?) RETURNING id')
      .get(kind,encode({title:data.title.trim(),text:''})))
  if(method==='PATCH'&&id){
    const record=db.prepare('SELECT * FROM library WHERE kind=? AND id=?').get(kind,id)
    if(!record || record.revision!==data?.revision) return res.writeHead(409).end()
    const row=decode(record)
    if(typeof data.text!=='string'||!data.text.trim()||data.text.length>100000) return res.writeHead(400).end()
    row.text=data.text
    return send(db.prepare('UPDATE library SET body=?,revision=revision+1 WHERE id=? RETURNING revision').get(encode(row),id))
  }
  res.writeHead(400).end()
}
