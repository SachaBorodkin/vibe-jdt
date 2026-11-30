<script setup>
import { computed, ref } from 'vue'
import { useJournal } from '../composables/useJournal'
import { auditWeeks, countIssues } from '../lib/checks'
import { toISO, weekNumbers, weekTitle } from '../lib/format'
import Modal from './Modal.vue'

const props = defineProps({ weekId: { type: String, default: '' } })
const emit = defineEmits(['close', 'goto'])

const j = useJournal()
const scope = ref('week')
const today = toISO(new Date())

const currentWeek = computed(() => j.weeks.value.find((w) => w.id === props.weekId) || null)
const scopedWeeks = computed(() => (scope.value === 'week' ? (currentWeek.value ? [currentWeek.value] : []) : j.weeks.value))

const auditOptions = computed(() => ({
  todayISO: today,
  holidays: j.holidays.value.map((h) => h.date),
  start: j.project.value?.start_date || '',
  end: j.project.value?.end_date || '',
}))
const issues = computed(() => auditWeeks(scopedWeeks.value, j.entries.value, auditOptions.value))
const counts = computed(() => countIssues(issues.value))

const groups = computed(() => {
  const nums = weekNumbers(j.weeks.value)
  return [...scopedWeeks.value]
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .map((w) => ({
      week: w,
      title: weekTitle(w, nums.get(w.id)),
      items: issues.value.filter((i) => i.weekId === w.id),
    }))
    .filter((g) => g.items.length)
})

function open(issue) {
  emit('goto', { weekId: issue.weekId, entryId: issue.entryId || '', date: issue.entryId ? '' : issue.date })
}
</script>

<template>
  <Modal title="Vérifier le journal" @close="emit('close')">
    <div class="sub-tabs">
      <button :class="{ active: scope === 'week' }" @click="scope = 'week'">Cette semaine</button>
      <button :class="{ active: scope === 'project' }" @click="scope = 'project'">Tout le projet</button>
    </div>

    <p v-if="!scopedWeeks.length" class="muted small">Aucune semaine à vérifier pour l'instant.</p>
    <template v-else>
      <p class="small">
        <strong>{{ counts.blocking }}</strong> point(s) bloquant(s) ·
        <span class="muted">{{ counts.warnings }} avertissement(s)</span>
      </p>
      <p v-if="counts.blocking" class="warn small">
        Ces points doivent être corrigés avant d'exporter ou de commiter : tâche sans libellé, durée manquante ou
        commentaire absent sur une tâche de 45 min ou plus.
      </p>
      <p v-else-if="!counts.warnings" class="ok small">Rien à signaler : le journal est complet.</p>

      <div v-for="g in groups" :key="g.week.id" class="audit-group">
        <h3>{{ g.title }} · {{ g.items.length }}</h3>
        <button
          v-for="(i, n) in g.items"
          :key="g.week.id + '-' + n"
          class="audit-item"
          :class="i.level"
          @click="open(i)"
        >
          <span class="dot"></span>
          <span>{{ i.label }}</span>
          <span class="hint">{{ i.hint }}</span>
        </button>
      </div>
    </template>
  </Modal>
</template>
