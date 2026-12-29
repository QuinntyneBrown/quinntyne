import { start } from './host.js'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
const directory = join(homedir(),'.life-os')
mkdirSync(directory,{recursive:true,mode:0o700})
const { port } = await start(4280,join(directory,'workspace.sqlite'),{readOnly:process.argv.includes('--read-only')})
console.log('Life OS running at http://127.0.0.1:' + port + '/today')
