// Le rapport est un fichier Markdown : le contenu est le document lui-même,
// les informations de la page de garde sont stockées en en-tête (front-matter).

import { parseDateInput, slugify } from './format'

const FIELDS = [
  'title',
  'author',
  'classe',
  'lieu',
  'duree',
  'chef_projet',
  'mandant',
  'start_date',
  'end_date',
  'image',
]

const LABELS = {
  title: 'titre',
  author: 'auteur',
  classe: 'classe',
  lieu: 'lieu',
  duree: 'duree',
  chef_projet: 'chef_projet',
  mandant: 'mandant',
  start_date: 'debut',
  end_date: 'fin',
  image: 'image',
}

const ALIASES = {
  titre: 'title',
  auteur: 'author',
  classe: 'classe',
  lieu: 'lieu',
  duree: 'duree',
  durée: 'duree',
  chef: 'chef_projet',
  chef_projet: 'chef_projet',
  mandant: 'mandant',
  debut: 'start_date',
  début: 'start_date',
  fin: 'end_date',
  image: 'image',
}

export function fileName(rapport) {
  return `${slugify(rapport?.title)}.md`
}

/** Contenu du fichier .md : en-tête de la page de garde puis le document. */
export function serializeRapport(rapport) {
  const lines = []
  for (const key of FIELDS) {
    const value = String(rapport?.[key] ?? '').replace(/\s*\n\s*/g, ' ').trim()
    if (value) lines.push(`${LABELS[key]}: ${value}`)
  }
  const content = String(rapport?.content || '').trim()
  if (!lines.length) return content ? `${content}\n` : ''
  return ['---', ...lines, '---', '', content, ''].join('\n')
}

/** Lit un fichier .md : en-tête (facultatif) + document. */
export function parseDocument(text) {
  const src = String(text || '').replace(/\r\n?/g, '\n')
  const match = src.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!match) return { meta: {}, content: src.replace(/^\n+/, '') }

  const meta = {}
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([\w\u00C0-\u017F-]+)\s*:\s*(.*)$/)
    if (!kv) continue
    const key = LABELS[kv[1]] || ALIASES[kv[1].toLowerCase()] || ''
    if (!key || !FIELDS.includes(key)) continue
    const value = kv[2].trim().replace(/^["']|["']$/g, '')
    if (!value) continue
    if (key === 'start_date' || key === 'end_date') {
      const iso = parseDateInput(value)
      if (iso) meta[key] = iso
    } else {
      meta[key] = value
    }
  }
  return { meta, content: src.slice(match[0].length).replace(/^\n+/, '') }
}
