export function route(req,res) {
  if (req.url === '/today' && req.method === 'GET')
    return res.writeHead(200,{'Content-Type':'text/html'}).end('<title>Life OS</title><main>Today</main>')
  res.writeHead(404).end()
}
