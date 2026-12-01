// The subset of the D1 binding API that store.mjs uses, backed by node:sqlite for local runs and tests.
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readdirSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'

const migrations=new URL('../migrations/',import.meta.url)
export function sqliteD1(file){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const db=new DatabaseSync(file)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;')
  for(const name of readdirSync(migrations).filter(name=>name.endsWith('.sql')).sort())db.exec(readFileSync(new URL(name,migrations),'utf8'))
  const statement=(sql,params=[])=>({
    bind:(...values)=>statement(sql,values),
    first:async()=>db.prepare(sql).get(...params)??null,
    all:async()=>({results:db.prepare(sql).all(...params)}),
    run:async()=>({meta:{changes:Number(db.prepare(sql).run(...params).changes)}}),
  })
  return {
    prepare:sql=>statement(sql),
    async batch(statements){
      db.exec('BEGIN')
      try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results}
      catch(error){db.exec('ROLLBACK');throw error}
    },
    close:()=>db.close(),
  }
}
