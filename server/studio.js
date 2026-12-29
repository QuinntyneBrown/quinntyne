import { protect,reveal } from './private.js'

export function fields(data,names){
  if(!names.every(k=>typeof data?.[k]==='string' && data[k].trim() && data[k].length<=4000)) return null
  return Object.fromEntries(names.map(k=>[k,data[k].trim()]))
}
const email=value=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
function cents(value){
  if(typeof value!=='string'||!/^\d{1,9}(\.\d{1,2})?$/.test(value)) return NaN
  const [whole,fraction='']=value.split('.')
  return Number(whole)*100+Number(fraction.padEnd(2,'0'))
}
const commands={
  contact(row,data){
    const value=fields(data,['client','contact','email','notes'])
    if(!value||!email(value.email)) return false
    Object.assign(row,value)
    return true
  },
  draft(row,data){
    const draft=fields(data,['to','subject','message'])
    if(!draft||!email(draft.to)) return false
    row.messages.push({...draft,queued:data.queue===true})
    return true
  },
  queue(row,data){
    if(!Number.isInteger(data.index)||!row.messages[data.index]||row.messages[data.index].queued) return false
    row.messages[data.index].queued=true
    return true
  },
  sheet(row,data){
    const values=fields(data,['assignment','date','time','location','brief'])
    if(!values || row.stage==='Proofing' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)) return false
    const date=new Date(values.date+'T12:00:00Z')
    if(!Number.isFinite(date.valueOf()) || date.toISOString().slice(0,10)!==values.date) return false
    Object.assign(row,values)
    return true
  },
  book(row,data){
    if(!row.acceptance || row.stage!=='Estimate' || !commands.sheet(row,data)) return false
    row.stage='Booked'
    return true
  },
  prep(row,data){
    if(row.stage==='Proofing'||!fields(data,['task'])) return false
    row.tasks.push({title:data.task,done:false})
    return true
  },
  check(row,data){
    if(row.stage==='Proofing'||!Number.isInteger(data.index)||!row.tasks[data.index]||typeof data.done!=='boolean') return false
    row.tasks[data.index].done=data.done
    return true
  },
  complete(row){
    if(row.stage!=='Booked') return false
    row.stage='Proofing'
    return true
  },
  estimate(row,data){
    const fee=cents(data.fee), editing=cents(data.editing)
    const total=fee+editing
    if(row.acceptance || !(total>0) || !fields(data,['terms'])) return false
    row.versions.push({fee,editing,total,terms:data.terms.trim()})
    row.stage='Estimate'
    return true
  },
  accept(row,data){
    if(row.acceptance || !row.versions.length || !fields(data,['reference'])) return false
    row.acceptance=data.reference.trim()
    return true
  },
  payment(row,data){
    const amount=cents(data.amount)
    if(!row.acceptance || !(amount>0) || !fields(data,['receipt'])) return false
    const receipt=data.receipt.trim()
    const paid=row.payments.reduce((sum,p)=>sum+p.amount,0)
    if(paid+amount>row.versions.at(-1).total || row.payments.some(p=>p.receipt===receipt)) return false
    row.payments.push({amount,receipt,recorded:new Date().toISOString()})
    return true
  }
}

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
