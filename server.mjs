// Local production server. Cloudflare serves the same `dist/` and worker/index.mjs in production.
import {createServer} from 'node:http'
import {createReadStream,existsSync,statSync} from 'node:fs'
import path from 'node:path'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {createStore} from './server/store.mjs'
import {sqliteD1} from './server/sqlite-d1.mjs'
import {accountRoutes} from './server/accounts.mjs'
import {securityHeaders} from './shared/headers.mjs'
const root=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(root,'dist')
const port=Number(process.env.PORT||3000)
const handle=accountRoutes({
  store:createStore(sqliteD1(process.env.DATABASE_PATH||path.join(root,'.data/accounts.sqlite'))),
  publicUrl:process.env.PUBLIC_URL||`http://localhost:${port}`,
  clientId:process.env.GITHUB_CLIENT_ID,clientSecret:process.env.GITHUB_CLIENT_SECRET,
})
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm','.zip':'application/zip','.woff2':'font/woff2','.woff':'font/woff'}
createServer(async(req,res)=>{try{
  const url=new URL(req.url,`http://${req.headers.host||'localhost'}`)
  const body=req.method==='GET'||req.method==='HEAD'?undefined:Readable.toWeb(req)
  const response=await handle(new Request(url,{method:req.method,headers:req.headers,body,duplex:'half'}))
  if(response){
    res.writeHead(response.status,[...response.headers].flatMap(([k,v])=>k==='set-cookie'?[]:[[k,v]]).concat(response.headers.getSetCookie().map(v=>['Set-Cookie',v])))
    return res.end(Buffer.from(await response.arrayBuffer()))
  }
  let pathname
  try{pathname=decodeURIComponent(url.pathname)}catch{res.writeHead(400,{'Content-Type':'text/plain'});return res.end('Bad request')}
  let file=path.join(dist,path.normalize(pathname).replace(/^(\.\.[/\\])+/,''))
  if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html')
  if(!file.startsWith(dist+path.sep)||path.basename(file).startsWith('.')||path.basename(file)==='_headers'||!existsSync(file)){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found')}
  res.writeHead(200,{...securityHeaders(url.pathname),'Content-Type':types[path.extname(file)]||'application/octet-stream',...(url.pathname.startsWith('/pyodide/')?{'Cache-Control':'public, max-age=31536000, immutable'}:{})})
  await pipeline(createReadStream(file),res).catch(()=>{/* Client disconnected; pipeline closed the file. */})
}catch{if(!res.headersSent)res.writeHead(500,{'Content-Type':'text/plain'});res.end()}}).listen(port,'0.0.0.0',()=>console.log(`Advent of Robotics listening on ${port}`))
