import {createStore} from '../server/store.mjs'
import {accountRoutes} from '../server/accounts.mjs'

// Static files are served by the asset layer; only /api/* and /auth/* reach this Worker.
export default {
  async fetch(request,env){
    const handle=accountRoutes({store:createStore(env.DB),publicUrl:env.PUBLIC_URL||new URL(request.url).origin,clientId:env.GITHUB_CLIENT_ID,clientSecret:env.GITHUB_CLIENT_SECRET})
    return await handle(request)??env.ASSETS.fetch(request)
  }
}
