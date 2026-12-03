import { fileName, serializeRapport } from './document'
import { commitFile, parseRepo } from './github'

export const TOKEN_KEY = 'rapport:githubToken'

export function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function writeStoredToken(value) {
  try {
    localStorage.setItem(TOKEN_KEY, value)
  } catch {
    /* stockage indisponible : le jeton reste en mémoire */
  }
}

/** Chemin du rapport dans le dépôt : doc/<titre>.md */
export function rapportPath(rapport) {
  return `doc/${fileName(rapport)}`
}

/**
 * Commit le rapport (en-tête + Markdown) dans doc/<titre>.md.
 * Lève une erreur explicite (affichable telle quelle) en cas de problème.
 */
export async function commitRapport({ rapport, repo, branch, token }) {
  if (!parseRepo(repo)) {
    throw new Error('Dépôt invalide : format « propriétaire/dépôt » attendu (ex. SachaBorodkin/vibe-rapport).')
  }
  if (!String(token || '').trim()) {
    throw new Error('Renseigne un jeton GitHub avec le droit « Contents : Read and write » sur ce dépôt.')
  }
  return commitFile({
    token: String(token).trim(),
    repo,
    branch: String(branch || 'main').trim() || 'main',
    path: rapportPath(rapport),
    content: serializeRapport(rapport),
    message: `docs(doc): mise à jour du rapport « ${rapport.title || 'sans titre'} »`,
  })
}
