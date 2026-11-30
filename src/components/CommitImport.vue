<script setup>
import { computed, onMounted, ref } from 'vue'
import { useJournal } from '../composables/useJournal'
import { listCommits, parseRepo } from '../lib/github'
import { readStoredToken } from '../lib/jdtCommit'
import { fmtDate, parseISO, toISO } from '../lib/format'
import Modal from './Modal.vue'

const props = defineProps({ week: { type: Object, required: true } })
const emit = defineEmits(['close', 'done'])

const j = useJournal()

const repo = computed(() => j.project.value?.github_repo || '')
const branch = computed(() => j.project.value?.github_branch || 'main')
const token = computed(() => j.githubToken.value || readStoredToken())

const commits = ref([])
const picked = ref([])
const busy = ref(false)
const err = ref('')

const linked = computed(() => new Set(j.entries.value.map((e) => e.commit_url).filter(Boolean)))

const range = computed(() => {
  const start = parseISO(props.week.start_date)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
  return { since: start.toISOString(), until: end.toISOString() }
})

async function load() {
  err.value = ''
  if (!parseRepo(repo.value)) {
    err.value = 'Renseigne d\'abord le dépôt GitHub du projet (panneau « Dépôt GitHub »).'
    return
  }
  if (!String(token.value || '').trim()) {
    err.value = 'Renseigne un jeton GitHub avec le droit « Contents : Read and write » sur ce dépôt.'
    return
  }
  busy.value = true
  try {
    const list = await listCommits({
      token: token.value,
      repo: repo.value,
      branch: branch.value,
      since: range.value.since,
      until: range.value.until,
    })
    commits.value = list
    picked.value = list.filter((c) => !linked.value.has(c.url)).map((c) => c.sha)
  } catch (e) {
    err.value = e?.message || String(e)
  } finally {
    busy.value = false
  }
}

function toggle(sha) {
  picked.value = picked.value.includes(sha) ? picked.value.filter((s) => s !== sha) : [...picked.value, sha]
}

function toggleAll() {
  const free = commits.value.filter((c) => !linked.value.has(c.url)).map((c) => c.sha)
  picked.value = picked.value.length === free.length ? [] : free
}

async function attach() {
  err.value = ''
  busy.value = true
  let n = 0
  try {
    for (const c of commits.value) {
      if (!picked.value.includes(c.sha)) continue
      const date = toISO(new Date(c.date || Date.now()))
      const row = await j.addEntry(props.week.id, date, 'Implémentation', {
        task: c.message,
        commit_url: c.url,
        status: 'done',
      })
      if (!row) break
      n++
    }
    if (n) emit('done', n)
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <Modal title="Importer les commits de la semaine" wide @close="emit('close')">
    <p class="muted small">
      Commits de <code>{{ repo }}</code> (branche <code>{{ branch }}</code>) entre le
      {{ fmtDate(week.start_date) }} et le
      {{ fmtDate(toISO(new Date(parseISO(week.start_date).getTime() + 6 * 86400000))) }}. Chaque commit coché
      devient une tâche avec son lien en artefact.
    </p>

    <p v-if="busy && !commits.length" class="muted small">Lecture des commits…</p>
    <p v-if="err" class="error small">{{ err }}</p>

    <template v-if="commits.length">
      <div class="import-head">
        <span class="muted small">{{ commits.length }} commit(s) sur la période</span>
        <button class="link" @click="toggleAll">{{ picked.length ? 'Tout décocher' : 'Tout cocher' }}</button>
      </div>
      <label v-for="c in commits" :key="c.sha" class="check-row" :class="{ linked: linked.has(c.url) }">
        <input type="checkbox" :checked="picked.includes(c.sha)" :disabled="linked.has(c.url)" @change="toggle(c.sha)" />
        <span class="commit-main">
          <span class="commit-msg">{{ c.message || '(sans message)' }}</span>
          <span class="commit-meta">
            <code>{{ c.short }}</code> · {{ fmtDate(toISO(new Date(c.date))) }}
            <template v-if="c.author"> · {{ c.author }}</template>
            <template v-if="linked.has(c.url)"> · déjà dans le journal</template>
          </span>
        </span>
      </label>
    </template>

    <p v-else-if="!busy && !err" class="muted small">Aucun commit sur cette semaine.</p>

    <div class="modal-actions">
      <button class="ghost" @click="emit('close')">Fermer</button>
      <button class="primary" :disabled="busy || !picked.length" @click="attach">
        {{ busy ? 'Import…' : `Ajouter ${picked.length} tâche(s)` }}
      </button>
    </div>
  </Modal>
</template>
