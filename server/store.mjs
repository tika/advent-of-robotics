import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {emptyProgress,mergeProgress} from '../shared/progress.mjs'
export const digest=value=>createHash('sha256').update(value).digest('hex')

export function createStore(file){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,login TEXT NOT NULL,progress TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth(state TEXT PRIMARY KEY,verifier TEXT NOT NULL,return_to TEXT NOT NULL,expires INTEGER NOT NULL);`)
  return {
    close:()=>db.close(),
    prune(now){db.prepare('DELETE FROM sessions WHERE expires<=?').run(now);db.prepare('DELETE FROM oauth WHERE expires<=?').run(now)},
    beginOAuth(state,verifier,returnTo,now){db.prepare('INSERT INTO oauth VALUES(?,?,?,?)').run(digest(state),verifier,returnTo,now+600000)},
    consumeOAuth(state,now){return db.prepare('DELETE FROM oauth WHERE state=? AND expires>? RETURNING verifier,return_to').get(digest(state),now)},
    signIn(profile,token,now){
      db.prepare('INSERT INTO users VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login').run(profile.id,profile.login,JSON.stringify(emptyProgress()))
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),profile.id,now+30*86400000)
    },
    session(token,now){
      const row=db.prepare('SELECT users.* FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?').get(digest(token),now)
      return row?{user:{id:row.id,login:row.login},progress:JSON.parse(row.progress)}:null
    },
    signOut(token){db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token))},
    save(userId,incoming,released){
      // One synchronous transaction: concurrent devices cannot replace earned parts or best scores.
      db.exec('BEGIN IMMEDIATE')
      try{
        const current=JSON.parse(db.prepare('SELECT progress FROM users WHERE id=?').get(userId).progress)
        const progress=mergeProgress(current,incoming,released)
        db.prepare('UPDATE users SET progress=? WHERE id=?').run(JSON.stringify(progress),userId)
        db.exec('COMMIT');return progress
      }catch(error){db.exec('ROLLBACK');throw error}
    }
  }
}
