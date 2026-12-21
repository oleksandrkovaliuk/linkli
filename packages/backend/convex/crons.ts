import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'

const crons = cronJobs()

crons.interval('check due sources', { minutes: 5 }, internal.crawler.tick)

export default crons
