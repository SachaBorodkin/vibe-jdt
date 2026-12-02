<script setup>
import { computed } from 'vue'
import { useJournal } from '../composables/useJournal'
import { fmt, fmtMin, fmtTotal, kindClass, sumEntries, weekNumbers, weekTitle } from '../lib/format'

const j = useJournal()

const weeksAsc = computed(() => [...j.weeks.value].sort((a, b) => a.start_date.localeCompare(b.start_date)))
const nums = computed(() => weekNumbers(j.weeks.value))

const perWeek = computed(() =>
  weeksAsc.value.map((w) => {
    const s = sumEntries(j.entries.value.filter((e) => e.week_id === w.id))
    const n = nums.value.get(w.id)
    return { id: w.id, label: `S${n ?? '?'}`, title: weekTitle(w, n), total: s.total, overtime: s.overtime }
  }),
)
const maxWeek = computed(() => Math.max(1, ...perWeek.value.map((w) => w.total)))

const total = computed(() => sumEntries(j.entries.value))
const taskCount = computed(() => j.entries.value.length)
const wipCount = computed(() => j.entries.value.filter((e) => e.status === 'wip').length)
const success = computed(() => j.entries.value.filter((e) => e.outcome === 'success').length)
const failure = computed(() => j.entries.value.filter((e) => e.outcome === 'failure').length)
const successRate = computed(() =>
  success.value + failure.value ? Math.round((success.value / (success.value + failure.value)) * 100) : null,
)
const average = computed(() => (perWeek.value.length ? Math.round(total.value.total / perWeek.value.length) : 0))
const lost = computed(() => j.events.value.reduce((n, e) => n + (e.minutes_lost || 0), 0))

const types = computed(() => {
  const map = new Map()
  for (const e of j.entries.value) {
    const kind = String(e.kind || '').trim() || 'Sans type'
    const cur = map.get(kind) || { kind, minutes: 0, count: 0 }
    cur.minutes += e.minutes || 0
    cur.count++
    map.set(kind, cur)
  }
  return [...map.values()].sort((a, b) => b.minutes - a.minutes)
})
const maxType = computed(() => Math.max(1, ...types.value.map((t) => t.minutes)))

function pct(value, max) {
  return `${Math.round((value / max) * 100)}%`
}

// Hauteur des barres en pixels : lisibles même quand le conteneur n'a pas de hauteur fixe.
const CHART_PX = 120
function barHeight(value) {
  return `${Math.max(2, Math.round((value / maxWeek.value) * CHART_PX))}px`
}
</script>

<template>
  <section class="stats">
    <h2 class="week-heading">Statistiques · {{ j.project.value?.name }}</h2>

    <p v-if="!perWeek.length" class="muted">Aucune semaine à analyser pour l'instant.</p>

    <template v-else>
      <div class="stat-cards">
        <div class="stat-card"><span>Total du projet</span><strong>{{ fmtTotal(total.total) }}</strong></div>
        <div class="stat-card"><span>Moyenne par semaine</span><strong>{{ fmtMin(average) }}</strong></div>
        <div class="stat-card"><span>Tâches</span><strong>{{ taskCount }}</strong><span class="muted">{{ wipCount }} en cours</span></div>
        <div class="stat-card">
          <span>Taux de succès</span>
          <strong>{{ successRate === null ? '—' : successRate + ' %' }}</strong>
          <span class="muted">{{ success }} succès · {{ failure }} échec(s)</span>
        </div>
        <div class="stat-card"><span>Heures supplémentaires</span><strong>{{ fmtMin(total.overtime) }}</strong></div>
        <div class="stat-card"><span>Temps perdu (événements)</span><strong>{{ fmtMin(lost) }}</strong></div>
      </div>

      <div class="panel">
        <h3>Heures par semaine</h3>
        <div class="bars">
          <div v-for="w in perWeek" :key="w.id" class="bar-col" :title="w.title + ' — ' + fmt(w.total)">
            <span class="bar-val">{{ fmt(w.total) }}</span>
            <div class="bar" :style="{ height: barHeight(w.total) }"></div>
            <small>{{ w.label }}</small>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3>Répartition par type</h3>
        <p v-if="!types.length" class="muted small">Aucune tâche.</p>
        <div v-for="t in types" :key="t.kind" class="row-stat">
          <span :class="kindClass(t.kind)" class="type-tag">{{ t.kind }}</span>
          <span class="track"><i :style="{ width: pct(t.minutes, maxType) }"></i></span>
          <span class="val">{{ fmtMin(t.minutes) }} · {{ t.count }}</span>
        </div>
      </div>

      <div class="panel">
        <h3>Résultats</h3>
        <div class="outcomes">
          <div class="outcome success"><strong>{{ success }}</strong><span>Succès</span></div>
          <div class="outcome failure"><strong>{{ failure }}</strong><span>Échecs</span></div>
          <div class="outcome none"><strong>{{ taskCount - success - failure }}</strong><span>Sans résultat</span></div>
        </div>
      </div>
    </template>
  </section>
</template>
