import { createClient } from '@supabase/supabase-js'

const envUrl = String(import.meta.env.VITE_SUPABASE_URL || import.meta.env.RAPPORT_SUPABASE_URL || '').trim()
const envKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.RAPPORT_SUPABASE_ANON_KEY || '').trim()

/** Le project ref est inscrit dans le JWT de la clé anon : il fait foi. */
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
let url = envUrl.replace(/\/+$/, '')

// Une URL recopiée à la main peut ne pas correspondre à la clé (404 / 401 côté Supabase).
// Dans ce cas on utilise l'adresse du projet de la clé, en le signalant dans l'interface.
export let configWarning = ''
if (ref && url) {
  const host = url.replace(/^https?:\/\//, '').split('/')[0]
  if (host !== `${ref}.supabase.co`) {
    url = `https://${ref}.supabase.co`
    configWarning = `L'URL Supabase saisie (${host}) ne correspond pas à la clé fournie : l'application utilise ${ref}.supabase.co.`
  }
}

export const configured = Boolean(url && envKey && /^https?:\/\//.test(url) && !url.includes('xxxxxxxx'))
export const supabase = configured ? createClient(url, envKey) : null
