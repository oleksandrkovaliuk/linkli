import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'

const crons = cronJobs()

crons.interval('check due sources', { minutes: 5 }, internal.crawler.tick, {})
crons.interval('send morning recaps', { minutes: 15 }, internal.emails.sendDue)
crons.interval('forget old emails', { hours: 24 }, internal.emails.cleanUp)

export default crons
