import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const app=express()
app.disable('x-powered-by')
app.use((req,res,next)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','SAMEORIGIN')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()')
  res.setHeader('Content-Security-Policy',req.path==='/sandbox.html'?"default-src 'none'; script-src 'self' blob: 'unsafe-eval'; connect-src 'self'; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; frame-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'")
  if(req.path.startsWith('/pyodide/')||req.path==='/controller-worker.js')res.setHeader('Access-Control-Allow-Origin','*')
  next()
})
app.use('/pyodide',express.static(path.join(root,'node_modules/pyodide'),{index:false,dotfiles:'deny',immutable:true,maxAge:'1y'}))
app.use(express.static(path.join(root,'dist'),{index:'index.html',dotfiles:'deny'}))
app.use((_req,res)=>res.status(404).type('text').send('Not found'))
app.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log(`Advent of Robotics listening on ${process.env.PORT||3000}`))
