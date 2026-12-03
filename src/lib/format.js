const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

/** "Rapport de projet" -> "rapport-de-projet" (nom de fichier sûr) */
export function slugify(str) {
  return (
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'rapport'
  )
}

export function toISO(d) {
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${da}`
}

/** "2026-11-09" -> "09/11/2026" */
export function fmtDateSlash(iso) {
  const [y, m, d] = String(iso || '').split('-')
  return y && m && d ? `${d}/${m}/${y}` : ''
}

/**
 * Saisie de date -> ISO ("2026-11-09"), ou null si la date n'existe pas.
 * Accepte 09/11/2026, 9.11.2026, 09-11-2026 et 2026-11-09.
 */
export function parseDateInput(input) {
  const s = String(input || '').trim()
  let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
  if (m) return toISOSafe(m[3], m[2], m[1])
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  return m ? toISOSafe(m[1], m[2], m[3]) : null
}

function toISOSafe(y, m, d) {
  const year = Number(y)
  const month = Number(m)
  const day = Number(d)
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseISO(iso) {
  const [y, m, d] = String(iso).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "2026-11-09" -> "09.11.2026" */
export function fmtDate(iso) {
  if (!iso) return ''
  const [y, m, d] = String(iso).split('-')
  return `${d}.${m}.${y}`
}

/** "2026-11-09" -> "Lundi 09.11.2026" */
export function fmtDay(iso) {
  if (!iso) return ''
  return `${DAYS[parseISO(iso).getDay()]} ${fmtDate(iso)}`
}

/** Horodatage lisible pour l'état d'enregistrement. */
export function fmtTime(iso) {
  const d = iso ? new Date(iso) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function fmtDateTime(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function fmtInt(n) {
  return Number(n || 0).toLocaleString('fr-FR')
}
