import {emptyProgress,mergeProgress} from '../shared/progress.mjs'
export async function digest(value){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return [...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,'0')).join('')
}

// `db` is a Cloudflare D1 binding (or the node:sqlite adapter in sqlite-d1.mjs).
export function createStore(db){
  return {
    async prune(now){await db.batch([db.prepare('DELETE FROM sessions WHERE expires<=?').bind(now),db.prepare('DELETE FROM oauth WHERE expires<=?').bind(now)])},
    async beginOAuth(state,verifier,returnTo,now){await db.prepare('INSERT INTO oauth VALUES(?,?,?,?)').bind(await digest(state),verifier,returnTo,now+600000).run()},
    async consumeOAuth(state,now){return await db.prepare('DELETE FROM oauth WHERE state=? AND expires>? RETURNING verifier,return_to').bind(await digest(state),now).first()??undefined},
    async signIn(profile,token,now){
      await db.batch([
        db.prepare('INSERT INTO users VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login').bind(profile.id,profile.login,JSON.stringify(emptyProgress())),
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await digest(token),profile.id,now+30*86400000),
      ])
    },
    async session(token,now){
      const row=await db.prepare('SELECT users.* FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?').bind(await digest(token),now).first()
      return row?{user:{id:row.id,login:row.login},progress:JSON.parse(row.progress)}:null
    },
    async signOut(token){await db.prepare('DELETE FROM sessions WHERE token=?').bind(await digest(token)).run()},
    async issueToken(userId,token,now){
      await db.batch([
        db.prepare('DELETE FROM agent_tokens WHERE user_id=?').bind(userId),
        db.prepare('INSERT INTO agent_tokens VALUES(?,?,?)').bind(await digest(token),userId,now),
      ])
    },
    async userByToken(token){
      if(!token)return null
      const row=await db.prepare('SELECT users.* FROM agent_tokens JOIN users ON users.id=agent_tokens.user_id WHERE token=?').bind(await digest(token)).first()
      return row?{user:{id:row.id,login:row.login},progress:JSON.parse(row.progress)}:null
    },
    async save(userId,incoming,released){
      // Compare-and-swap: concurrent devices cannot replace earned parts or best scores.
      for(let attempt=0;attempt<5;attempt++){
        const current=(await db.prepare('SELECT progress FROM users WHERE id=?').bind(userId).first()).progress
        const progress=mergeProgress(JSON.parse(current),incoming,released)
        const result=await db.prepare('UPDATE users SET progress=? WHERE id=? AND progress=?').bind(JSON.stringify(progress),userId,current).run()
        if(result.meta.changes===1)return progress
      }
      throw Error('Progress changed too often')
    }
  }
}
