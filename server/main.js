import { start } from './host.js'
const { port } = await start()
console.log('Life OS running at http://127.0.0.1:' + port + '/today')
