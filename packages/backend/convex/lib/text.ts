export const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

export const cut = (text: string, most: number) =>
  text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text

export const countOf = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
