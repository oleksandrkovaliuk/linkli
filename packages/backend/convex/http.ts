import { httpRouter } from 'convex/server'
import { off, offPage } from './emails'

const http = httpRouter()

http.route({ path: '/email/off', method: 'GET', handler: offPage })
http.route({ path: '/email/off', method: 'POST', handler: off })

export default http
