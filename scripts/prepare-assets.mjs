// Completes `dist/` for static hosting: the pinned Python runtime and Cloudflare header rules.
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {headersFile} from '../shared/headers.mjs'
export const RUNTIME=['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']
const from=new URL('../node_modules/pyodide/',import.meta.url),to=new URL('../dist/pyodide/',import.meta.url)
mkdirSync(to,{recursive:true})
for(const file of RUNTIME)copyFileSync(new URL(file,from),new URL(file,to))
writeFileSync(new URL('../dist/_headers',import.meta.url),headersFile())
