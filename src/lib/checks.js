import { fmtDay, parseISO, toISO } from './format'

/** Un type « Absent » n'a ni durée ni artefact attendus. */
function isAbsent(kind) {
  return String(kind || '').trim().toLowerCase().startsWith('abs')
}

/**
 * Contrôle de conformité du journal, semaine par semaine.
 * - `block` : ce qui doit être corrigé avant d'exporter ou de commiter
 * - `warn` : ce qui mérite un coup d'œil (WIP, artefact, jour vide)
 *
 * @param {{todayISO?: string, holidays?: string[]|Set<string>, start?: string, end?: string}} [options]
 *   `holidays` : dates ISO fériées ; `start`/`end` : période travaillée du projet.
 * @returns {{level: 'block'|'warn', weekId: string, entryId?: string, date?: string, label: string, hint: string}[]}
 */
export function auditWeeks(weeks, entries, options = {}) {
  const todayISO = options.todayISO || toISO(new Date())
  const holidays = options.holidays instanceof Set ? options.holidays : new Set(options.holidays || [])
  const start = options.start || ''
  const end = options.end || ''
  const issues = []

  for (const w of [...weeks].sort((a, b) => a.start_date.localeCompare(b.start_date))) {
    const list = entries
      .filter((e) => e.week_id === w.id)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.created_at || '').localeCompare(b.created_at || ''))

    const byDate = new Set(list.map((e) => e.date))

    for (const e of list) {
      const task = String(e.task || '').trim()
      const label = task || 'Tâche sans libellé'
      const date = e.date || w.start_date
      const push = (level, text, hint) =>
        issues.push({ level, weekId: w.id, entryId: e.id, date, label: text, hint })

      // Une ligne sans libellé est déjà bloquante : inutile d'empiler durée et artefact dessus.
      if (!task) {
        push('block', 'Tâche sans libellé', fmtDay(date))
        continue
      }
      if (!(e.minutes || 0) && !isAbsent(e.kind)) push('block', `Durée manquante : ${label}`, fmtDay(date))
      if ((e.minutes || 0) >= 45 && !String(e.comment || '').trim()) {
        push('block', `Commentaire manquant (≥ 45 min) : ${label}`, fmtDay(date))
      }
      if (e.status === 'wip') push('warn', `Encore en [WIP] : ${label}`, fmtDay(date))
      if (!e.commit_url && !isAbsent(e.kind)) push('warn', `Aucun artefact : ${label}`, fmtDay(date))
    }

    // Jours ouvrés déjà passés sans aucune tâche (la semaine en cours est contrôlée jusqu'à aujourd'hui).
    const monday = parseISO(w.start_date)
    for (let i = 0; i < 5; i++) {
      const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
      const iso = toISO(day)
      if (iso > todayISO) break
      // Hors période du projet, ou jour férié : la journée n'est pas exigée.
      if (start && iso < start) continue
      if (end && iso > end) continue
      if (holidays.has(iso)) continue
      if (!byDate.has(iso)) {
        issues.push({
          level: 'warn',
          weekId: w.id,
          date: iso,
          label: `Jour ouvré sans tâche (${fmtDay(iso)})`,
          hint: 'Aucune tâche',
        })
      }
    }
  }

  return issues
}

export function countIssues(issues) {
  let blocking = 0
  let warnings = 0
  for (const i of issues) {
    if (i.level === 'block') blocking++
    else warnings++
  }
  return { blocking, warnings }
}
