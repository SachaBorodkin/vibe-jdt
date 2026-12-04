import { createClient } from '@supabase/supabase-js'

const envUrl = String(import.meta.env.VITE_SUPABASE_URL || import.meta.env.RAPPORT_SUPABASE_URL || '').trim()
const envKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.RAPPORT_SUPABASE_ANON_KEY || '').trim()

/** Le project ref est inscrit dans le JWT de la clé anon (sert au contrôle de cohérence). */
function projectRefFromKey(key) {
  try {
    const payload = key.split('.')[1]
    if (!payload) return ''
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)))
    return typeof json.ref === 'string' ? json.ref : ''
  } catch {
    return ''
  }
}

const ref = projectRefFromKey(envKey)
const url = envUrl.replace(/\/+$/, '')

// L'URL configurée fait foi : c'est elle qui identifie le projet Supabase.
// Le ref de la clé sert seulement à signaler une paire URL / clé incohérente,
// sans jamais réécrire l'adresse choisie par l'utilisateur.
export let configWarning = ''
if (ref && url) {
  const host = url.replace(/^https?:\/\//, '').split('/')[0]
  if (host !== `${ref}.supabase.co`) {
    configWarning = `L'URL Supabase (${host}) et la clé fournie (projet ${ref}) semblent appartenir à deux projets différents : recopiez l'URL et la clé anon de la même page Settings → API dans Supabase.`
  }
}

export const configured = Boolean(url && envKey && /^https?:\/\//.test(url) && !url.includes('xxxxxxxx'))
export const supabase = configured ? createClient(url, envKey) : null
