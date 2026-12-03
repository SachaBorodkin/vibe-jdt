import { computed, ref } from 'vue'
import { supabase } from '../supabaseClient'

// Un seul document ouvert à la fois : l'état est partagé par toute l'application.
const rapports = ref([])
const currentId = ref(readSavedId())
const loading = ref(false)
const error = ref('')
const saving = ref(false)
const savedAt = ref('')

const STORAGE_KEY = 'rapport:current'

function readSavedId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

function rememberId(id) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* stockage indisponible */
  }
}

function friendly(err) {
  if (!err) return ''
  const msg = err.message || String(err)
  if (err.code === '42P01' || /relation .* does not exist/i.test(msg)) {
    return "Les tables « rapports » n'existent pas encore : exécute supabase/schema.sql dans le SQL Editor de Supabase, puis recharge la page."
  }
  if (err.code === '42501' || err.status === 401 || err.status === 403) {
    return `Accès refusé par Supabase : reconnecte-toi (politiques RLS à vérifier). ${msg}`
  }
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Supabase est injoignable : vérifie ta connexion.'
  return msg
}

const current = computed(() => rapports.value.find((r) => r.id === currentId.value) || null)

function select(id) {
  currentId.value = id
  rememberId(id)
  savedAt.value = ''
}

async function loadAll() {
  loading.value = true
  error.value = ''
  const { data, error: err } = await supabase.from('rapports').select('*').order('updated_at', { ascending: false })
  if (err) {
    error.value = friendly(err)
    loading.value = false
    return
  }
  rapports.value = data || []
  if (!rapports.value.some((r) => r.id === currentId.value)) select(rapports.value[0]?.id ?? '')
  loading.value = false
}

async function create(title) {
  error.value = ''
  const { data, error: err } = await supabase
    .from('rapports')
    .insert({ title: String(title || 'Nouveau rapport').trim() || 'Nouveau rapport' })
    .select()
    .single()
  if (err) {
    error.value = friendly(err)
    return null
  }
  rapports.value.unshift(data)
  select(data.id)
  return data
}

/** Met à jour localement puis persiste ; retourne false en cas d'échec. */
async function patch(id, fields) {
  const row = rapports.value.find((r) => r.id === id)
  const stamp = new Date().toISOString()
  if (row) Object.assign(row, fields, { updated_at: stamp })
  const { error: err } = await supabase.from('rapports').update({ ...fields, updated_at: stamp }).eq('id', id)
  if (err) {
    error.value = friendly(err)
    return false
  }
  return true
}

async function saveContent(id, content) {
  saving.value = true
  const ok = await patch(id, { content })
  saving.value = false
  if (ok) savedAt.value = new Date().toISOString()
  return ok
}

async function remove(id) {
  const index = rapports.value.findIndex((r) => r.id === id)
  const { error: err } = await supabase.from('rapports').delete().eq('id', id)
  if (err) {
    error.value = friendly(err)
    return false
  }
  rapports.value = rapports.value.filter((r) => r.id !== id)
  if (currentId.value === id) {
    const next = rapports.value[Math.max(0, index - 1)] || rapports.value[0]
    select(next?.id ?? '')
  }
  return true
}

async function listVersions(rapportId) {
  const { data, error: err } = await supabase
    .from('rapport_versions')
    .select('id,content,note,created_at')
    .eq('rapport_id', rapportId)
    .order('created_at', { ascending: false })
  if (err) {
    error.value = friendly(err)
    return []
  }
  return data || []
}

async function addVersion(rapportId, content, note) {
  const { error: err } = await supabase.from('rapport_versions').insert({
    rapport_id: rapportId,
    content: String(content || ''),
    note: note || null,
  })
  if (err) {
    error.value = friendly(err)
    return false
  }
  return true
}

async function deleteVersion(id) {
  const { error: err } = await supabase.from('rapport_versions').delete().eq('id', id)
  if (err) {
    error.value = friendly(err)
    return false
  }
  return true
}

function reset() {
  rapports.value = []
  select('')
  savedAt.value = ''
  error.value = ''
}

export function useRapports() {
  return {
    rapports,
    currentId,
    current,
    loading,
    error,
    saving,
    savedAt,
    loadAll,
    create,
    patch,
    saveContent,
    remove,
    select,
    listVersions,
    addVersion,
    deleteVersion,
    reset,
  }
}
