function flash(selector) {
  const el = document.querySelector(selector)
  if (!el) return false
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
  setTimeout(() => el.classList.remove('flash'), 1900)
  return true
}

/** Ligne de tâche (attribut data-entry de WeekView). */
export function flashEntry(id) {
  return id ? flash(`[data-entry="${id}"]`) : false
}

/** Ligne de total d'un jour (attribut data-day de WeekView). */
export function flashDay(iso) {
  return iso ? flash(`[data-day="${iso}"]`) : false
}
