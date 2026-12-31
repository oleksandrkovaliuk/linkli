/** Links on one page of a shared folder. */
export const SHARED_PAGE_SIZE = 100

/** Someone's folder, as anyone with its link sees it. */
export type SharedFolder = {
  name: string
  description?: string
  /** Who shares it, or null when they'd rather not say. */
  owner: { name: string; image?: string } | null
  /** How many follow it. Never who. */
  followers: number
  links: SharedLink[]
  /** Links in all, and which page of them these are. */
  total: number
  page: number
  pages: number
}

export type SharedLink = {
  _id: string
  url: string
  host: string
  title: string
  note?: string
  saved_at: number
  preview: { description?: string; image?: string; video?: string } | null
}
