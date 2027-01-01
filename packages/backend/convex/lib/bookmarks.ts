import { escapeHtml, oneLine } from './text'

type Bookmark = { url: string; title: string; addedAt: number; note?: string }
export type BookmarkFolder = { name: string; links: Bookmark[] }

const seconds = (ms: number) => Math.floor(ms / 1000)

function bookmark({ url, title, addedAt, note }: Bookmark): string {
  const line = `        <DT><A HREF="${escapeHtml(url)}" ADD_DATE="${seconds(addedAt)}">${escapeHtml(oneLine(title))}</A>`
  return note ? `${line}\n        <DD>${escapeHtml(oneLine(note))}` : line
}

/** The file browsers export bookmarks to, which they and most bookmark apps can import. */
export function bookmarksFile(folders: BookmarkFolder[]): string {
  const lists = folders
    .filter(({ links }) => links.length > 0)
    .map(
      ({ name, links }) =>
        `    <DT><H3>${escapeHtml(oneLine(name))}</H3>\n    <DL><p>\n${links.map(bookmark).join('\n')}\n    </DL><p>`,
    )
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Linkli</TITLE>
<H1>Linkli</H1>
<DL><p>
${lists.join('\n')}
</DL><p>
`
}
