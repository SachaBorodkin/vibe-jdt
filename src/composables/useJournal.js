import { computed, ref } from 'vue'
import { supabase } from '../supabaseClient'
import { notify } from './useToast'

// Données brutes (tous projets confondus)
const projects = ref([])
const allWeeks = ref([])
const allEntries = ref([])
const allEvents = ref([])
const allHolidays = ref([])
const projectId = ref(null)
const githubToken = ref('')
const loading = ref(false)
const error = ref('')

// Vues filtrées sur le projet courant : tout le reste de l'app ne voit que celles-ci
const weeks = computed(() =>
  allWeeks.value
    .filter((w) => w.project_id === projectId.value)
    .sort((a, b) => b.start_date.localeCompare(a.start_date)),
)
const weekIds = computed(() => new Set(weeks.value.map((w) => w.id)))
const entries = computed(() => allEntries.value.filter((e) => weekIds.value.has(e.week_id)))
const events = computed(() => allEvents.value.filter((e) => weekIds.value.has(e.week_id)))
const holidays = computed(() =>
  allHolidays.value.filter((h) => h.project_id === projectId.value).sort((a, b) => a.date.localeCompare(b.date)),
)
const project = computed(() => projects.value.find((p) => p.id === projectId.value) || null)

/** Valeurs d'un patch avant modification : sert à revenir en arrière si l'écriture échoue. */
function snapshot(row, patch) {
  const before = {}
  if (!row) return before
  for (const key of Object.keys(patch)) before[key] = row[key]
  return before
}

function fail(err) {
  if (err) {
    const msg = err.message || String(err)
    if (/entries[^]*?kind|kind[^]*?entries/i.test(msg)) {
      error.value = `${msg} — la base n'est pas à jour : exécute supabase/migration_entry_kind.sql dans le SQL Editor de Supabase, puis recharge la page.`
    } else if (/github_tokens|github_(repo|branch)/i.test(msg)) {
      error.value = `${msg} — la base n'est pas à jour : exécute supabase/migration_github.sql dans le SQL Editor de Supabase, puis recharge la page.`
    } else if (/holidays|projects[^]*?(start_date|end_date)/i.test(msg)) {
      error.value = `${msg} — la base n'est pas à jour : exécute supabase/migration_holidays.sql dans le SQL Editor de Supabase, puis recharge la page.`
    } else if (/projects|project_id/i.test(msg)) {
      error.value = `${msg} — la base n'est pas à jour : exécute supabase/migration_projects.sql dans le SQL Editor de Supabase, puis recharge la page.`
    } else {
      error.value = msg
    }
    return true
  }
  error.value = ''
  return false
}

const LAST_KEY = 'jdt:lastProject'

async function loadAll() {
  loading.value = true
  const [p, w, e, v] = await Promise.all([
    supabase.from('projects').select('*').order('created_at'),
    supabase.from('weeks').select('*').order('start_date', { ascending: false }),
    supabase.from('entries').select('*').order('date').order('created_at'),
    supabase.from('events').select('*').order('date').order('created_at'),
  ])
  loading.value = false
  if (fail(p.error || w.error || e.error || v.error)) return
  projects.value = p.data
  allWeeks.value = w.data

  // Semaines orphelines (sans projet) : on les rattache à un projet « Mon projet »
  const orphans = w.data.filter((x) => !x.project_id)
  if (orphans.length) {
    let target = p.data[0]
    if (!target) {
      const ins = await supabase.from('projects').insert({ name: 'Mon projet' }).select().single()
      if (fail(ins.error)) return
      target = ins.data
      projects.value = [target]
    }
    const up = await supabase.from('weeks').update({ project_id: target.id }).in('id', orphans.map((x) => x.id))
    if (fail(up.error)) return
    orphans.forEach((x) => { x.project_id = target.id })
  }
  allEntries.value = e.data
  allEvents.value = v.data

  let last = null
  try { last = localStorage.getItem(LAST_KEY) } catch { /* ignore */ }
  projectId.value = projects.value.find((x) => x.id === last)?.id ?? projects.value[0]?.id ?? null

  // Jeton GitHub : une seule ligne par compte. Silencieux si la table n'existe pas encore
  // (migration non lancée) : le jeton reste alors dans le navigateur.
  const t = await supabase.from('github_tokens').select('token').maybeSingle()
  githubToken.value = t.error ? '' : t.data?.token || ''

  // Jours fériés : silencieux si la migration n'a pas encore été lancée.
  const hol = await supabase.from('holidays').select('*').order('date')
  allHolidays.value = hol.error ? [] : hol.data
}

function reset() {
  projects.value = []
  allWeeks.value = []
  allEntries.value = []
  allEvents.value = []
  allHolidays.value = []
  projectId.value = null
  githubToken.value = ''
}

function selectProject(id) {
  projectId.value = id
  try { localStorage.setItem(LAST_KEY, id) } catch { /* ignore */ }
}

/* ---------- Projets ---------- */
async function addProject(name) {
  const { data, error: err } = await supabase
    .from('projects')
    .insert({ name })
    .select()
    .single()
  if (fail(err)) return null
  projects.value = [...projects.value, data]
  selectProject(data.id)
  return data
}

async function updateProject(id, patch) {
  const p = projects.value.find((x) => x.id === id)
  const before = snapshot(p, patch)
  if (p) Object.assign(p, patch)
  if (fail((await supabase.from('projects').update(patch).eq('id', id)).error)) {
    if (p) Object.assign(p, before)
    return false
  }
  return true
}

async function deleteProject(id) {
  if (fail((await supabase.from('projects').delete().eq('id', id)).error)) return
  const gone = new Set(allWeeks.value.filter((w) => w.project_id === id).map((w) => w.id))
  projects.value = projects.value.filter((p) => p.id !== id)
  allWeeks.value = allWeeks.value.filter((w) => w.project_id !== id)
  allEntries.value = allEntries.value.filter((e) => !gone.has(e.week_id))
  allEvents.value = allEvents.value.filter((e) => !gone.has(e.week_id))
  allHolidays.value = allHolidays.value.filter((h) => h.project_id !== id)
  if (projectId.value === id) selectProject(projects.value[0]?.id ?? null)
}

/* ---------- Jeton GitHub (un par compte) ---------- */
async function saveGithubToken(token) {
  const { data } = await supabase.auth.getUser()
  const user_id = data?.user?.id
  if (!user_id) {
    error.value = 'Session expirée : reconnecte-toi pour enregistrer le jeton.'
    return false
  }
  const { error: err } = await supabase
    .from('github_tokens')
    .upsert({ user_id, token, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (fail(err)) return false
  githubToken.value = token
  return true
}

/* ---------- Semaines ---------- */
async function addWeek(start_date, label) {
  const { data, error: err } = await supabase
    .from('weeks')
    .insert({ start_date, label: label || null, project_id: projectId.value })
    .select()
    .single()
  if (fail(err)) return null
  allWeeks.value.push(data)
  return data
}

async function updateWeek(id, patch) {
  const w = allWeeks.value.find((x) => x.id === id)
  const before = snapshot(w, patch)
  if (w) Object.assign(w, patch)
  if (fail((await supabase.from('weeks').update(patch).eq('id', id)).error)) {
    if (w) Object.assign(w, before)
    return false
  }
  return true
}

async function deleteWeek(id) {
  if (fail((await supabase.from('weeks').delete().eq('id', id)).error)) return
  allWeeks.value = allWeeks.value.filter((w) => w.id !== id)
  allEntries.value = allEntries.value.filter((e) => e.week_id !== id)
  allEvents.value = allEvents.value.filter((e) => e.week_id !== id)
}

/* ---------- Tâches ---------- */
async function addEntry(week_id, date, kind = 'Implémentation', extra = {}) {
  const { data, error: err } = await supabase
    .from('entries')
    .insert({ week_id, date, task: '', kind, status: 'wip', minutes: 0, ...extra })
    .select()
    .single()
  if (fail(err)) return null
  allEntries.value.push(data)
  return data
}

async function updateEntry(id, patch) {
  const e = allEntries.value.find((x) => x.id === id)
  const before = snapshot(e, patch)
  if (e) Object.assign(e, patch)
  if (fail((await supabase.from('entries').update(patch).eq('id', id)).error)) {
    if (e) Object.assign(e, before)
    return false
  }
  return true
}

/** Supprime puis propose d'annuler : la ligne est réinsérée telle quelle (même id). */
async function deleteEntry(id) {
  const row = allEntries.value.find((x) => x.id === id)
  if (!row) return
  if (fail((await supabase.from('entries').delete().eq('id', id)).error)) return
  allEntries.value = allEntries.value.filter((e) => e.id !== id)
  notify('Tâche supprimée.', { actionLabel: 'Annuler', onAction: () => restoreEntry(row) })
}

async function restoreEntry(row) {
  if (fail((await supabase.from('entries').insert(row)).error)) return
  allEntries.value.push(row)
}

/* ---------- Jours fériés (un par jour, par projet) ---------- */
async function addHoliday(project_id, date, label = null) {
  const { data, error: err } = await supabase
    .from('holidays')
    .upsert({ project_id, date, label }, { onConflict: 'project_id,date' })
    .select()
    .single()
  if (fail(err)) return null
  const i = allHolidays.value.findIndex((h) => h.id === data.id)
  if (i >= 0) allHolidays.value[i] = data
  else allHolidays.value.push(data)
  return data
}

async function deleteHoliday(id) {
  const row = allHolidays.value.find((h) => h.id === id)
  if (!row) return
  if (fail((await supabase.from('holidays').delete().eq('id', id)).error)) return
  allHolidays.value = allHolidays.value.filter((h) => h.id !== id)
  notify('Jour férié supprimé.', { actionLabel: 'Annuler', onAction: () => restoreHoliday(row) })
}

async function restoreHoliday(row) {
  if (fail((await supabase.from('holidays').insert(row)).error)) return
  allHolidays.value.push(row)
}

/* ---------- Événements ---------- */
async function addEvent(week_id, date) {
  const { data, error: err } = await supabase
    .from('events')
    .insert({ week_id, date, kind: 'imprevu', description: '', minutes_lost: 0 })
    .select()
    .single()
  if (fail(err)) return null
  allEvents.value.push(data)
  return data
}

async function updateEvent(id, patch) {
  const e = allEvents.value.find((x) => x.id === id)
  const before = snapshot(e, patch)
  if (e) Object.assign(e, patch)
  if (fail((await supabase.from('events').update(patch).eq('id', id)).error)) {
    if (e) Object.assign(e, before)
    return false
  }
  return true
}

async function deleteEvent(id) {
  const row = allEvents.value.find((x) => x.id === id)
  if (!row) return
  if (fail((await supabase.from('events').delete().eq('id', id)).error)) return
  allEvents.value = allEvents.value.filter((e) => e.id !== id)
  notify('Événement supprimé.', { actionLabel: 'Annuler', onAction: () => restoreEvent(row) })
}

async function restoreEvent(row) {
  if (fail((await supabase.from('events').insert(row)).error)) return
  allEvents.value.push(row)
}

export function useJournal() {
  return {
    projects, project, projectId, weeks, entries, events, holidays, loading, error,
    allWeeks, allEntries, allEvents, allHolidays, githubToken,
    loadAll, reset, selectProject, saveGithubToken,
    addProject, updateProject, deleteProject,
    addWeek, updateWeek, deleteWeek,
    addEntry, updateEntry, deleteEntry,
    addEvent, updateEvent, deleteEvent,
    addHoliday, deleteHoliday,
  }
}
