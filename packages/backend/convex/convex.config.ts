import rateLimiter from '@convex-dev/rate-limiter/convex.config.js'
import resend from '@convex-dev/resend/convex.config.js'
import workpool from '@convex-dev/workpool/convex.config.js'
import firecrawl from '@firecrawl/firecrawl-convex/convex.config'
import { defineApp } from 'convex/server'
import { v } from 'convex/values'

const app = defineApp({ env: { FIRECRAWL_API_KEY: v.string() } })
app.use(rateLimiter)
app.use(resend)
app.use(workpool, { name: 'checks' })
app.use(firecrawl, { env: { FIRECRAWL_API_KEY: app.env.FIRECRAWL_API_KEY } })

export default app
