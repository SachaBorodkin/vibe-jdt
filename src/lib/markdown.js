// Rendu Markdown sans dépendance : titres, listes, tableaux, citations, blocs de code,
// liens, images, gras/italique/barré et cases à cocher. Tout le texte est échappé.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c])
}

function safeUrl(raw) {
  const url = String(raw || '')
    .trim()
    .replace(/^<|>$/g, '')
  if (!url) return ''
  if (/^(javascript|data|vbscript|file):/i.test(url)) return ''
  return url
}

function inline(src) {
  const bag = []
  const hold = (html) => `\u0000${bag.push(html) - 1}\u0000`
  let s = String(src ?? '')

  // Code en ligne, puis images et liens : ces éléments sont mis de côté pour
  // que l'échappement et la mise en forme ne les abîment pas.
  s = s.replace(/`([^`\n]+)`/g, (_, code) => hold(`<code>${esc(code)}</code>`))

  s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (_, alt, href, title) => {
    const url = safeUrl(href)
    if (!url) return hold(esc(alt))
    const t = title ? ` title="${esc(title)}"` : ''
    return hold(`<img src="${esc(url)}" alt="${esc(alt)}"${t} loading="lazy" />`)
  })

  s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (_, label, href, title) => {
    const url = safeUrl(href)
    if (!url) return hold(inline(label))
    const t = title ? ` title="${esc(title)}"` : ''
    const ext = /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ''
    return hold(`<a href="${esc(url)}"${t}${ext}>${inline(label)}</a>`)
  })

  s = esc(s)

  // Mise en forme (le texte est déjà échappé : les balises produites sont sûres).
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>')
  s = s.replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>')
  s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>')

  let out = s
  for (let pass = 0; pass < 5 && out.includes('\u0000'); pass++) {
    out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => bag[Number(i)] ?? '')
  }
  return out
}

const FENCE = /^\s*(```|~~~)\s*([\w-]*)\s*$/
const HEADING = /^\s*(#{1,6})\s+(.+?)\s*#*\s*$/
const HR = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/
const UL = /^(\s*)([-*+])\s+(.*)$/
const OL = /^(\s*)(\d+)[.)]\s+(.*)$/
const QUOTE = /^\s*>\s?(.*)$/
const DELIM = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

const isBlank = (line) => !String(line || '').trim()

/** Texte brut d'un titre ou d'un libellé (sans la syntaxe Markdown). */
export function plainText(src) {
  return String(src || '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function headingId(text, used) {
  let base =
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  let id = base
  let n = 2
  while (used.has(id)) id = `${base}-${n++}`
  used.add(id)
  return id
}

function splitRow(line) {
  const s = String(line).trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells = []
  let cur = ''
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|'
      i++
      continue
    }
    if (s[i] === '|') {
      cells.push(cur)
      cur = ''
      continue
    }
    cur += s[i]
  }
  cells.push(cur)
  return cells
}

function isTableStart(lines, i) {
  const head = lines[i] || ''
  const delim = lines[i + 1] || ''
  return head.includes('|') && delim.includes('-') && DELIM.test(delim)
}

function startsBlock(lines, i) {
  const line = lines[i] || ''
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    HR.test(line) ||
    QUOTE.test(line) ||
    UL.test(line) ||
    OL.test(line) ||
    isTableStart(lines, i)
  )
}

function renderTable(lines, start) {
  const head = splitRow(lines[start])
  const aligns = splitRow(lines[start + 1]).map((c) => {
    const t = c.trim()
    const left = t.startsWith(':')
    const right = t.endsWith(':')
    return left && right ? 'center' : right ? 'right' : left ? 'left' : ''
  })
  const cell = (tag, text, k) => {
    const style = aligns[k] ? ` style="text-align:${aligns[k]}"` : ''
    return `<${tag}${style}>${inline(String(text).trim())}</${tag}>`
  }

  let i = start + 2
  const rows = []
  while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
    rows.push(splitRow(lines[i]))
    i++
  }

  const thead = `<thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead>`
  const tbody = rows.length
    ? `<tbody>${rows.map((r) => `<tr>${head.map((_, k) => cell('td', r[k] ?? '', k)).join('')}</tr>`).join('')}</tbody>`
    : ''
  return { html: `<div class="table-wrap"><table>${thead}${tbody}</table></div>`, next: i }
}

function renderList(items) {
  let html = ''
  const stack = []

  for (const it of items) {
    const tag = it.ordered ? 'ol' : 'ul'
    while (stack.length && it.indent < stack[stack.length - 1].indent) {
      html += `</li></${stack.pop().tag}>`
    }
    const top = stack[stack.length - 1]
    if (!top) {
      stack.push({ indent: it.indent, tag })
      html += `<${tag}><li>`
    } else if (it.indent > top.indent) {
      // Imbrication : le <li> précédent reste ouvert.
      stack.push({ indent: it.indent, tag })
      html += `<${tag}><li>`
    } else if (top.tag !== tag) {
      html += `</li></${top.tag}>`
      stack.pop()
      stack.push({ indent: it.indent, tag })
      html += `<${tag}><li>`
    } else {
      html += '</li><li>'
    }

    const task = it.text.match(/^\[([ xX])\]\s+(.*)$/)
    if (task) {
      html += `<input type="checkbox" disabled${task[1].toLowerCase() === 'x' ? ' checked' : ''} /> ${inline(task[2])}`
    } else {
      html += inline(it.text)
    }
  }
  while (stack.length) html += `</li></${stack.pop().tag}>`
  return html
}

function blocks(lines, ctx) {
  const out = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (isBlank(line)) {
      i++
      continue
    }

    const fence = line.match(FENCE)
    if (fence) {
      const lang = fence[2]
      const buf = []
      i++
      while (i < lines.length && !FENCE.test(lines[i])) buf.push(lines[i++])
      i++
      out.push(`<pre><code${lang ? ` class="lang-${esc(lang)}"` : ''}>${esc(buf.join('\n'))}</code></pre>`)
      continue
    }

    const heading = line.match(HEADING)
    if (heading) {
      const level = heading[1].length
      const text = heading[2]
      const id = ctx.heading(plainText(text), level)
      out.push(`<h${level} id="${id}">${inline(text)}</h${level}>`)
      i++
      continue
    }

    if (HR.test(line)) {
      out.push('<hr />')
      i++
      continue
    }

    if (QUOTE.test(line)) {
      const buf = []
      while (i < lines.length && QUOTE.test(lines[i])) buf.push(lines[i++].match(QUOTE)[1])
      out.push(`<blockquote>${blocks(buf, ctx)}</blockquote>`)
      continue
    }

    if (isTableStart(lines, i)) {
      const table = renderTable(lines, i)
      out.push(table.html)
      i = table.next
      continue
    }

    if (UL.test(line) || OL.test(line)) {
      const items = []
      while (i < lines.length) {
        const cur = lines[i]
        if (isBlank(cur)) {
          if (UL.test(lines[i + 1] || '') || OL.test(lines[i + 1] || '')) {
            i++
            continue
          }
          break
        }
        const ul = cur.match(UL)
        const ol = ul ? null : cur.match(OL)
        if (!ul && !ol) break
        const m = ul || ol
        items.push({
          indent: m[1].replace(/\t/g, '    ').length,
          ordered: Boolean(ol),
          text: m[3],
        })
        i++
      }
      out.push(renderList(items))
      continue
    }

    const buf = [line.trim()]
    i++
    while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines, i)) buf.push(lines[i++].trim())
    out.push(`<p>${buf.map(inline).join('<br />')}</p>`)
  }

  return out.join('\n')
}

/**
 * Rend le document Markdown.
 * @returns {{html: string, toc: {level: number, text: string, id: string}[]}}
 */
export function renderMarkdown(src) {
  const used = new Set()
  const toc = []
  const ctx = {
    heading(text, level) {
      const id = headingId(text, used)
      toc.push({ level, text, id })
      return id
    },
  }
  const clean = String(src || '')
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
  return { html: blocks(clean.split('\n'), ctx), toc }
}
