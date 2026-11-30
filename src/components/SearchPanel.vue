<script setup>
import { computed, ref } from 'vue'
import { useJournal } from '../composables/useJournal'
import { fmtDate, fmtMin, toISO, weekNumbers, weekTitle } from '../lib/format'
import Modal from './Modal.vue'

const emit = defineEmits(['close', 'goto'])
const j = useJournal()

const q = ref('')
const kind = ref('')
const outcome = ref('')
const onlyOvertime = ref(false)
const period = ref('all')

const today = new Date()

const kinds = computed(() => [...new Set(j.entries.value.map((e) => String(e.kind || '').trim()).filter(Boolean))].sort())

const cutoff = computed(() => {
  if (period.value === 'all') return null
  if (period.value === 'year') return toISO(new Date(today.getFullYear(), 0, 1))
  const days = Number(period.value)
  return toISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
})

const results = computed(() => {
  const needle = q.value.trim().toLowerCase()
  const since = cutoff.value
  return j.entries.value
    .filter((e) => {
      if (kind.value && String(e.kind || '') !== kind.value) return false
      if (outcome.value === 'none' ? Boolean(e.outcome) : outcome.value && e.outcome !== outcome.value) return false
      if (onlyOvertime.value && !e.overtime) return false
      if (since && e.date < since) return false
      if (!needle) return true
      return (
        String(e.task || '').toLowerCase().includes(needle) ||
        String(e.comment || '').toLowerCase().includes(needle)
      )
    })
    .sort((a, b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 200)
})

const groups = computed(() => {
  const nums = weekNumbers(j.weeks.value)
  const byWeek = new Map()
  for (const e of results.value) {
    if (!byWeek.has(e.week_id)) byWeek.set(e.week_id, [])
    byWeek.get(e.week_id).push(e)
  }
  return [...byWeek.entries()]
    .map(([weekId, items]) => {
      const w = j.weeks.value.find((x) => x.id === weekId)
      return { id: weekId, title: w ? weekTitle(w, nums.get(w.id)) : 'Semaine supprimée', items }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
})

function openEntry(e) {
  emit('goto', { weekId: e.week_id, entryId: e.id })
}

function reset() {
  q.value = ''
  kind.value = ''
  outcome.value = ''
  onlyOvertime.value = false
  period.value = 'all'
}
</script>

<template>
  <Modal title="Rechercher dans le journal" wide @close="emit('close')">
    <input v-model="q" placeholder="Rechercher dans les tâches et les commentaires…" autofocus />

    <div class="filters">
      <label>
        Type
        <select v-model="kind">
          <option value="">Tous</option>
          <option v-for="k in kinds" :key="k" :value="k">{{ k }}</option>
        </select>
      </label>
      <label>
        Résultat
        <select v-model="outcome">
          <option value="">Tous</option>
          <option value="success">Succès</option>
          <option value="failure">Échec</option>
          <option value="none">Sans résultat</option>
        </select>
      </label>
      <label>
        Période
        <select v-model="period">
          <option value="all">Tout</option>
          <option value="7">7 derniers jours</option>
          <option value="30">30 derniers jours</option>
          <option value="90">90 derniers jours</option>
          <option value="year">Année en cours</option>
        </select>
      </label>
      <label class="check-inline">
        <input v-model="onlyOvertime" type="checkbox" />
        Heures supplémentaires
      </label>
    </div>

    <p class="small muted">
      {{ results.length }} tâche(s) trouvée(s)<template v-if="results.length === 200"> (200 affichées au maximum)</template>
      <button class="link" @click="reset">Réinitialiser</button>
    </p>

    <p v-if="!results.length" class="muted small">Aucun résultat avec ces critères.</p>

    <div v-for="g in groups" :key="g.id" class="audit-group">
      <h3>{{ g.title }} · {{ g.items.length }}</h3>
      <button v-for="e in g.items" :key="e.id" class="hit" @click="openEntry(e)">
        <span class="hit-task">{{ e.task || '(tâche sans libellé)' }}</span>
        <span class="hit-meta">{{ fmtDate(e.date) }} · {{ fmtMin(e.minutes) }}</span>
      </button>
    </div>
  </Modal>
</template>
