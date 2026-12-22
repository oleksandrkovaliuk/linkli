/** Where the top of the capitals is, and how wide the ink runs, for every line of an element's text. */
export function inkLines(el: HTMLElement) {
  const range = document.createRange()
  range.selectNodeContents(el)
  const pen = document.createElement('canvas').getContext('2d')!
  pen.font = getComputedStyle(el).font
  const ink = pen.measureText('H')
  const rows: DOMRect[] = []
  for (const r of range.getClientRects())
    if (r.width > 4 && !rows.some((q) => Math.abs(q.top - r.top) < 4)) rows.push(r)
  return rows.map((r) => ({
    left: r.left,
    right: r.right,
    top: r.top + ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent,
  }))
}
