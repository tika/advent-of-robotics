import * as Alchemy from 'alchemy'
import * as Cloudflare from '@alchemy.run/cloudflare'
import * as Config from 'effect/Config'
import * as Effect from 'effect/Effect'

const DOMAIN='advent.capon.io'

export default Alchemy.Stack(
  'AdventOfRobotics',
  {
    providers: Cloudflare.providers(),
    // Its own store, so upgrading this project's Alchemy never touches the account's shared one.
    state: Cloudflare.state({ workerName: 'advent-of-robotics-state' }),
  },
  Effect.gen(function* () {
    // Accounts, sessions and synced progress.
    const db = yield* Cloudflare.D1.Database('Accounts', { migrations: './migrations' })
    const site = yield* Cloudflare.Worker('Site', {
      main: './worker/index.mjs',
      // `npm run build` writes dist/, including the Python runtime and `_headers`.
      assets: { directory: './dist', runWorkerFirst: ['/api/*', '/auth/*', '/mcp'] },
      domain: DOMAIN,
      env: {
        DB: db,
        PUBLIC_URL: `https://${DOMAIN}`,
        GITHUB_CLIENT_ID: Config.String('GITHUB_CLIENT_ID'),
        GITHUB_CLIENT_SECRET: Config.Redacted('GITHUB_CLIENT_SECRET'),
      },
    })
    return { url: site.url }
  }),
)
