import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'

export const sourcesQuery = () => convexQuery(api.sources.list, {})
