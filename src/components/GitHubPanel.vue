<script setup>
import { computed, ref } from 'vue'
import Modal from './Modal.vue'
import { useRapports } from '../composables/useRapports'
import { commitRapport, rapportPath, readStoredToken, writeStoredToken } from '../lib/rapportCommit'
import { parseRepo } from '../lib/github'

const emit = defineEmits(['close'])
const j = useRapports()

const rapport = j.current.value
const repo = ref(rapport?.github_repo || 'SachaBorodkin/vibe-rapport')
const branch = ref(rapport?.github_branch || 'main')
const token = ref(readStoredToken())
const busy = ref(false)
const err = ref('')
const msg = ref('')
const url = ref('')

const path = computed(() => rapportPath(rapport || {}))
const repoOk = computed(() => Boolean(parseRepo(repo.value)))

async function submit() {
  if (!rapport || busy.value) return
  err.value = ''
  msg.value = ''
  url.value = ''
  busy.value = true
  try {
    const res = await commitRapport({ rapport, repo: repo.value, branch: branch.value, token: token.value })
    writeStoredToken(token.value.trim())
    await j.patch(rapport.id, {
      github_repo: repo.value.trim(),
      github_branch: branch.value.trim() || 'main',
    })
    msg.value = `Rapport commité dans ${res.path}.`
    url.value = res.commitUrl
  } catch (e) {
    err.value = e?.message || String(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Modal title="Dépôt GitHub" @close="emit('close')">
    <p class="muted small">
      Le fichier <code>{{ path }}</code> est créé ou mis à jour à chaque commit : c'est le Markdown du rapport
      (page de garde en en-tête, contenu à la suite).
    </p>
    <form class="github" @submit.prevent="submit">
      <label>
        Dépôt (propriétaire/dépôt)
        <input v-model="repo" placeholder="SachaBorodkin/vibe-rapport" required />
      </label>
      <label>
        Branche
        <input v-model="branch" placeholder="main" />
      </label>
      <label>
        Jeton GitHub (Contents : Read and write)
        <input v-model="token" type="password" autocomplete="off" placeholder="ghp_… ou github_pat_…" />
      </label>
      <p v-if="!repoOk" class="error small">Format attendu : propriétaire/dépôt.</p>
      <p v-if="err" class="error small">{{ err }}</p>
      <p v-if="msg" class="ok small">
        {{ msg }}
        <a v-if="url" :href="url" target="_blank" rel="noopener" class="ext">voir le commit ↗</a>
      </p>
      <div class="modal-actions">
        <button type="button" class="ghost" @click="emit('close')">Fermer</button>
        <button class="primary" :disabled="busy || !repoOk || !token.trim()">
          {{ busy ? 'Commit en cours…' : 'Committer le rapport' }}
        </button>
      </div>
    </form>
    <details class="help">
      <summary>Le commit échoue sur un dépôt privé ?</summary>
      <ol>
        <li>
          Jeton fine-grained : <strong>Repository access → Only select repositories</strong> puis choisis ce dépôt
          (l'accès « Public repositories » ne suffit pas).
        </li>
        <li>Permissions du jeton : <strong>Contents : Read and write</strong>.</li>
        <li>Jeton classique : coche le scope <strong>repo</strong>.</li>
        <li>Le jeton reste dans ce navigateur (stockage local), il n'est pas enregistré dans Supabase.</li>
      </ol>
    </details>
  </Modal>
</template>
