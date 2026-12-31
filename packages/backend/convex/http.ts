import { httpRouter } from 'convex/server'
import { off, offPage } from './emails'
import { open } from './shares'

const http = httpRouter()

http.route({ path: '/email/off', method: 'GET', handler: offPage })
http.route({ path: '/email/off', method: 'POST', handler: off })
http.route({ pathPrefix: '/s/', method: 'GET', handler: open })

export default http
