// Page boundaries depend on the available paper area, not a fixed word count.
// Keep offsets in words so changing font size or screen size preserves reading position.
export function paginate(text, width, height, lineHeight, measure) {
  const rows = Math.max(1, Math.floor(height / lineHeight))
  const maxWidth = Math.max(1, width - 6)
  const pages = []
  let lines = [], start = 0, offset = 0, line = '', lineWords = 0
  const pushPage = () => {
    if (lines.length) pages.push({start, end: offset, lines})
    lines = []; start = offset
  }
  const pushLine = () => {
    if (lines.length === rows) pushPage()
    const measured = measure(line)
    lines.push({text:line,scale:measured>maxWidth?maxWidth/measured:1}); offset += lineWords; line = ''; lineWords = 0
  }
  for (const paragraph of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const words = paragraph.match(/\S+/g) || []
    if (!words.length) continue
    if (lines.length >= rows - 1) pushPage()
    else if (lines.length) lines.push({text:'',scale:1})
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word
      if (line && measure(candidate) > maxWidth) pushLine()
      line = line ? line + ' ' + word : word
      lineWords++
    }
    if (line) pushLine()
  }
  pushPage()
  return pages
}

export function pageForOffset(pages, offset) {
  let lo = 0, hi = pages.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (pages[mid].end <= offset) lo = mid + 1
    else hi = mid
  }
  return Math.max(0, Math.min(lo, pages.length - 1))
}

// Convert the old fixed-word page bookmark without throwing away a reader's place.
export function legacyOffset(text, page) {
  const paragraphs = text.replace(/\r/g,'').split(/\n\s*\n/).flatMap(p => {
    const s = p.trim().replace(/\s+/g,' ')
    return s ? s.match(/\S+(?:\s+\S+){0,149}/g) || [] : []
  })
  let current = 0, offset = 0, index = 0
  for (const p of paragraphs) {
    const n = p.split(/\s+/).length
    if (current && current + n > 165) {
      if (index === page) return offset
      offset += current; current = 0; index++
    }
    current += n
  }
  return offset
}
