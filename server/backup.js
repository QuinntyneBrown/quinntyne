import {createHash,randomBytes,createCipheriv,createDecipheriv,randomUUID} from 'node:crypto'
import {join,dirname} from 'node:path'
import {mkdirSync,readdirSync,readFileSync,writeFileSync,rmSync,renameSync} from 'node:fs'
import {dpapi,forgetKey} from './private.js'
import {log} from './audit.js'

const checksum=bytes=>createHash('sha256').update(bytes).digest('hex')
export const databaseFile=db=>db.prepare('PRAGMA database_list').get().file
function directory(db){
 const file=databaseFile(db)
 if(!file)throw Error('No persistent database')
 const path=join(dirname(file),'backups')
 mkdirSync(path,{recursive:true})
 return path
}
const pattern=/^\d{13}-[a-f0-9-]+\.life$/
export function backups(db){
 return databaseFile(db)?readdirSync(directory(db)).filter(f=>pattern.test(f)).sort().reverse():[]
}
export function snapshot(db){
 const id=Date.now()+'-'+randomUUID()+'.life'
 const file=join(directory(db),id)
 const temp=file+'.sqlite'
 try{
   db.prepare('VACUUM INTO ?').run(temp)
   const bytes=readFileSync(temp)
   const key=randomBytes(32),iv=randomBytes(12)
   const cipher=createCipheriv('aes-256-gcm',key,iv)
   const encrypted=Buffer.concat([cipher.update(bytes),cipher.final()])
   const manifest={key:dpapi(key,'Protect').toString('base64'),iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),sha256:checksum(bytes)}
   writeFileSync(file+'.part',JSON.stringify(manifest)+'\n',{flag:'wx'})
   writeFileSync(file+'.part',encrypted,{flag:'a'})
   renameSync(file+'.part',file)
   log(db,'Encrypted backup created')
   return id
 }finally{
   rmSync(temp,{force:true})
   rmSync(file+'.part',{force:true})
 }
}
export function restore(db,id){
 if(typeof id!=='string'||!pattern.test(id))throw Error('Invalid backup')
 const file=join(directory(db),id)
 const bytes=readFileSync(file)
 let data
 try{
   const split=bytes.indexOf(10)
   const m=JSON.parse(bytes.subarray(0,split).toString())
   const key=dpapi(Buffer.from(m.key,'base64'),'Unprotect')
   const cipher=createDecipheriv('aes-256-gcm',key,Buffer.from(m.iv,'hex'))
   cipher.setAuthTag(Buffer.from(m.tag,'hex'))
   data=Buffer.concat([cipher.update(bytes.subarray(split+1)),cipher.final()])
   if(checksum(data)!==m.sha256)throw Error()
 }catch{throw Error('Backup checksum failed')}
 const temp=join(directory(db),randomUUID()+'.restore')
 writeFileSync(temp,data,{flag:'wx'})
 try{
   db.prepare('ATTACH DATABASE ? AS restored').run(temp)
   try{
     if(db.prepare('PRAGMA restored.integrity_check').get().integrity_check!=='ok')throw Error('Backup checksum failed')
     const names=db.prepare("SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()
     db.exec('BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON')
     try{
       for(const {name} of names){
         if(!/^[a-z_]+$/.test(name)||name==='activity')continue
         db.exec('DELETE FROM main.'+name)
         if(db.prepare("SELECT 1 FROM restored.sqlite_master WHERE type='table' AND name=?").get(name))
           db.exec('INSERT INTO main.'+name+' SELECT * FROM restored.'+name)
       }
       db.exec("UPDATE roots SET approved=0")
       log(db,'Restored backup · Folders require revalidation')
       db.exec('COMMIT')
       forgetKey(db)
     }catch(e){db.exec('ROLLBACK');throw e}
   }finally{db.exec('DETACH DATABASE restored')}
 }finally{rmSync(temp,{force:true})}
}
