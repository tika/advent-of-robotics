import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, normalize, sep } from 'node:path'
const files=[]
function walk(dir){for(const name of readdirSync(dir)){const file=join(dir,name);if(statSync(file).isDirectory())walk(file);else if(/\.(css|tsx?|jsx?)$/.test(file))files.push(file.split(sep).join('/'))}}
walk('src')
const errors=[]
for(const file of files){
 const source=readFileSync(file,'utf8')
 if(file!=='src/design-system/tokens.css'&&/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/i.test(source))errors.push(file+': raw color; add a semantic role to tokens.css')
 if(file.endsWith('.tsx')&&!file.includes('/primitives/')&&/<(?:button|select|textarea|input)\b/.test(source))errors.push(file+': use a design-system control')
 if(file.includes('/design-system/')){
  for(const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)){
   const dependency=match[1].startsWith('.')?normalize(join(dirname(file),match[1])).split(sep).join('/'):match[1]
   if(match[1].startsWith('.')&&!dependency.startsWith('src/design-system/'))errors.push(file+': upward import '+match[1])
   if(file.includes('/primitives/')&&dependency.includes('/molecules/'))errors.push(file+': primitive imports molecule')
  }
 }
 if(file.endsWith('.css')&&!file.includes('/design-system/')){
  for(const match of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
   if(!match[1].includes('::selection')&&/\.ds-(?:button|select)\b/.test(match[1])&&/(?:^|;)\s*(?:height|min-height|border-radius|background|color|font|border)\s*:/.test(match[2]))errors.push(file+': control appearance belongs in a primitive variant')
  }
 }
}
const styles=readFileSync('src/design-system/styles.css','utf8')
const shared=styles.match(/\.ds-button,\.ds-select\{([^}]+)\}/)?.[1]||''
for(const declaration of ['height:var(--control-height)','min-height:var(--control-height)','border-radius:var(--control-radius)'])if(!shared.includes(declaration))errors.push('Controls must share '+declaration)
for(const match of styles.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(match[1].includes('.ds-button')||match[1].includes('.ds-select'))for(const decl of match[2].split(';'))if(/^\s*(?:height|min-height|border-radius):/.test(decl)&&!/(?:--control-height|--control-radius)/.test(decl))errors.push('Control dimensions must use shared tokens')
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}else console.log('Design-system checks passed: semantic colors, import direction, primitive controls, shared dimensions.')
