const app="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; frame-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
const sandbox="default-src 'none'; script-src 'self' blob: 'unsafe-eval'; connect-src 'self'; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
export const baseHeaders={
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'SAMEORIGIN',
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
}
// The opaque-origin sandbox fetches the Python runtime and worker cross-origin.
const shared=path=>path.startsWith('/pyodide/')||path==='/controller-worker.js'
export function securityHeaders(path){
  return {...baseHeaders,'Content-Security-Policy':path==='/sandbox.html'||path==='/sandbox'?sandbox:app,...(shared(path)?{'Access-Control-Allow-Origin':'*'}:{})}
}
// Cloudflare static assets `_headers`: later rules may detach (`! Name`) headers set by earlier ones.
export function headersFile(){
  const block=(path,lines)=>[path,...lines.map(line=>'  '+line)].join('\n')
  const pairs=headers=>Object.entries(headers).map(([k,v])=>`${k}: ${v}`)
  return [
    block('/*',pairs(securityHeaders('/'))),
    // Cloudflare may serve sandbox.html at /sandbox.
    ...['/sandbox.html','/sandbox'].map(path=>block(path,['! Content-Security-Policy',`Content-Security-Policy: ${sandbox}`])),
    block('/pyodide/*',pairs({'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=31536000, immutable'})),
    block('/controller-worker.js',pairs({'Access-Control-Allow-Origin':'*'})),
  ].join('\n\n')+'\n'
}
