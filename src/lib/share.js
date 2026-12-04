import { configured, supabase } from '../supabaseClient'

const TABLE = 'journal_shares'
const TOKEN_RE = /^#\/p\/([a-f0-9]{16,64})$/i

/** Message d'aide quand la migration n'a pas encore été lancée. */
function wrap(error) {
  const msg = error?.message || String(error)
  if (
    error?.code === '42P01' ||
    error?.code === 'PGRST202' ||
    /journal_shares|public_journal/i.test(msg)
  ) {
    return new Error(
      `${msg} — la base n'est pas à jour : exécute supabase/migration_share.sql dans le SQL Editor de Supabase, puis recharge la page.`,
    )
  }
  return new Error(msg)
}

/** Jeton aléatoire (32 caractères hexadécimaux) : impossible à deviner. */
export function newShareToken() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Jeton présent dans l'URL (#/p/<jeton>), ou chaîne vide. */
export function shareTokenFromLocation() {
  const m = String(location.hash || '').match(TOKEN_RE)
  return m ? m[1].toLowerCase() : ''
}

/** Adresse complète à envoyer au professeur. */
export function shareUrl(token) {
  return `${location.origin}${location.pathname}#/p/${token}`
}

/** Lien actif du projet, ou null. */
export async function findShare(projectId) {
  const { data, error } = await supabase
    .from(TABLE)
    .select('token, created_at, revoked_at')
    .eq('project_id', projectId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw wrap(error)
  return data || null
}

/** Crée un nouveau lien (les anciens liens révoqués restent en base pour l'historique). */
export async function createShare(projectId) {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ token: newShareToken(), project_id: projectId })
    .select('token, created_at, revoked_at')
    .single()
  if (error) throw wrap(error)
  return data
}

/** Révoque un lien : la fonction publique ne le reconnaît plus. */
export async function revokeShare(token) {
  const { error } = await supabase
    .from(TABLE)
    .update({ revoked_at: new Date().toISOString() })
    .eq('token', token)
  if (error) throw wrap(error)
}

/** Journal public (lecture seule) : { project, weeks, entries, events, holidays }. */
export async function loadPublicJournal(token) {
  if (!configured) {
    throw new Error(
      'Configuration Supabase manquante : renseigne JDT_SUPABASE_URL et JDT_SUPABASE_ANON_KEY, puis redeploie.',
    )
  }
  const { data, error } = await supabase.rpc('public_journal', { p_token: token })
  if (error) throw wrap(error)
  return data || { project: null, weeks: [], entries: [], events: [], holidays: [] }
}
