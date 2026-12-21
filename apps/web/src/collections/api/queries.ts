import { convexQuery } from '@convex-dev/react-query'
import { api } from '@linkly/backend/api'

export const collectionsQuery = () => convexQuery(api.collections.list, {})
