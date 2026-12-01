import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { createReadStream } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'

// Match production's self-hosted runtime in both local Vite modes.
function pythonRuntime(): Plugin {
  const middleware = (req: IncomingMessage, res: ServerResponse, next:()=>void) => {
    if(req.url?.split('?')[0]==='/controller-worker.js')res.setHeader('Access-Control-Allow-Origin','*')
    const file=req.url?.split('?')[0]?.replace(/^\/pyodide\//,'')
    const types:Record<string,string>={'pyodide.js':'text/javascript','pyodide.asm.js':'text/javascript','pyodide.asm.wasm':'application/wasm','python_stdlib.zip':'application/zip','pyodide-lock.json':'application/json'}
    if(!req.url?.startsWith('/pyodide/')||!file||!types[file])return next()
    res.setHeader('Access-Control-Allow-Origin','*')
    res.setHeader('Content-Type',types[file])
    const stream=createReadStream(fileURLToPath(new URL(`./node_modules/pyodide/${file}`,import.meta.url)))
    stream.on('error',next)
    stream.pipe(res)
  }
  return {name:'self-hosted-python',configureServer(server){server.middlewares.use(middleware)},configurePreviewServer(server){server.middlewares.use(middleware)}}
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pythonRuntime()],
})
