<script setup>
import { computed, onMounted, ref } from 'vue'
import { loadPublicJournal } from '../lib/share'
import {
  EVENT_KINDS, fmtDate, fmtDay, fmtMin, fmtTotal, kindClass, parseISO, sumEntries, toISO,
  weekNumbers, weekTitle,
} from '../lib/format'

const props = defineProps({ token: { type: String, required: true } })

const loading = ref(true)
const error = ref('')
const data = ref(null)

onMounted(async () => {
  try {
    data.value = await loadPublicJournal(props.token)
  } catch (e) {
    error.value = e?.message || String(e)
  } finally {
    loading.value = false
  }
})

const project = computed(() => data.value?.project || null)
const weeks = computed(() =>
  [...(data.value?.weeks || [])].sort((a, b) => a.start_date.localeCompare(b.start_date)),
)
const numbers = computed(() => weekNumbers(weeks.value))
const projectSum = computed(() => sumEntries(data.value?.entries || []))

const entriesOf = (weekId) =>
  (data.value?.entries || [])
    .filter((e) => e.week_id === weekId)
    .sort((a, b) => a.date.localeCompare(b.date))

const eventsOf = (weekId) =>
  (data.value?.events || [])
    .filter((v) => v.week_id === weekId)
    .sort((a, b) => a.date.localeCompare(b.date))

const holidaysOf = (week) => {
  const end = toISO(new Date(parseISO(week.start_date).getTime() + 6 * 86400000))
  return (data.value?.holidays || []).filter((h) => h.date >= week.start_date && h.date <= end)
}

/** Lignes du tableau : une tâche, puis le total de son jour après la dernière du jour. */
function rowsOf(weekId) {
  const list = entriesOf(weekId)
  const out = []
  list.forEach((e, i) => {
    out.push({ type: 'entry', key: e.id, e })
    const next = list[i + 1]
    if (!next || next.date !== e.date) {
      out.push({ type: 'day', key: 'day-' + e.date, date: e.date, ...sumEntries(list.filter((x) => x.date === e.date)) })
    }
  })
  return out
}

const weekSum = (weekId) => sumEntries(entriesOf(weekId))

function outcomeLabel(outcome) {
  return outcome === 'success' ? 'Succès' : outcome === 'failure' ? 'Échec' : '—'
}
</script>

<template>
  <div class="public-wrap">
    <p v-if="loading" class="center-msg">Chargement du journal…</p>

    <div v-else-if="error" class="card auth">
      <h1>Lien indisponible</h1>
      <p>{{ error }}</p>
    </div>

    <div v-else-if="!project" class="card auth">
      <h1>Lien invalide</h1>
      <p>Ce lien de partage n'existe pas ou a été révoqué. Demande un nouveau lien au propriétaire du journal.</p>
    </div>

    <template v-else>
      <header class="public-head">
        <p class="muted small">Journal de travail · consultation en lecture seule</p>
        <h1>{{ project.name }}</h1>
        <p v-if="project.start_date || project.end_date" class="muted small">
          Période
          <template v-if="project.start_date">du {{ fmtDate(project.start_date) }}</template>
          <template v-if="project.end_date">au {{ fmtDate(project.end_date) }}</template>
        </p>
        <p class="muted small">
          {{ weeks.length }} semaine(s) · total {{ fmtTotal(projectSum.total) }}
          <template v-if="projectSum.overtime"> · dont {{ fmtMin(projectSum.overtime) }} HS</template>
        </p>
      </header>

      <p v-if="!weeks.length" class="muted">Ce journal ne contient encore aucune semaine.</p>

      <section v-for="week in weeks" :key="week.id" class="week">
        <header class="week-head">
          <div>
            <h2>{{ weekTitle(week, numbers.get(week.id)) }}</h2>
            <p class="muted small">Semaine du {{ fmtDate(week.start_date) }}</p>
            <p v-if="holidaysOf(week).length" class="holiday-line small">
              {{ holidaysOf(week).map((h) => (h.label ? `${fmtDay(h.date)} (${h.label})` : fmtDay(h.date))).join(' · ') }}
            </p>
          </div>
        </header>

        <div class="table-scroll">
          <table class="grid entries">
            <thead>
              <tr>
                <th class="c-date">Date</th>
                <th class="c-task">Tâche</th>
                <th class="c-kind">Type</th>
                <th class="c-state">État</th>
                <th class="c-comment">Commentaire</th>
                <th class="c-dur">Durée</th>
                <th class="c-art">Artefact</th>
                <th class="c-out">Résultat</th>
                <th class="c-ot">HS</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!rowsOf(week.id).length">
                <td colspan="9" class="empty">Aucune tâche.</td>
              </tr>
              <template v-for="r in rowsOf(week.id)" :key="r.key">
                <tr v-if="r.type === 'entry'">
                  <td class="c-date">{{ fmtDate(r.e.date) }}</td>
                  <td>
                    <span class="task-text">{{ r.e.task }}</span>
                    <span v-if="r.e.status === 'wip'" class="tag-wip">[WIP]</span>
                  </td>
                  <td class="c-kind" :class="kindClass(r.e.kind)">{{ r.e.kind }}</td>
                  <td class="center">{{ r.e.status === 'done' ? '[DONE]' : '[WIP]' }}</td>
                  <td class="c-comment">{{ r.e.comment || '' }}</td>
                  <td>{{ fmtMin(r.e.minutes) }}</td>
                  <td>
                    <a v-if="r.e.commit_url" :href="r.e.commit_url" target="_blank" rel="noopener" class="ext">
                      commit ↗
                    </a>
                  </td>
                  <td class="center" :class="r.e.outcome || ''">{{ outcomeLabel(r.e.outcome) }}</td>
                  <td class="center">{{ r.e.overtime ? 'oui' : '' }}</td>
                </tr>
                <tr v-else class="total-row day">
                  <td colspan="5" class="right">Total {{ fmtDay(r.date) }}</td>
                  <td>{{ fmtTotal(r.total) }}</td>
                  <td colspan="3" class="left">{{ r.overtime ? `dont ${fmtMin(r.overtime)} HS` : '' }}</td>
                </tr>
              </template>
            </tbody>
            <tfoot v-if="rowsOf(week.id).length">
              <tr class="total-row week-total">
                <td colspan="5" class="right">Total semaine</td>
                <td>{{ fmtTotal(weekSum(week.id).total) }}</td>
                <td colspan="3" class="left">
                  {{ weekSum(week.id).overtime ? `dont ${fmtMin(weekSum(week.id).overtime)} HS` : '' }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <template v-if="eventsOf(week.id).length">
          <h3 class="sub">Événements</h3>
          <div class="table-scroll">
            <table class="grid events">
              <thead>
                <tr>
                  <th class="c-date">Date</th>
                  <th class="c-type">Type</th>
                  <th class="c-desc">Description</th>
                  <th class="c-dur">Temps perdu</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in eventsOf(week.id)" :key="v.id">
                  <td class="c-date">{{ fmtDate(v.date) }}</td>
                  <td class="center c-type">{{ EVENT_KINDS[v.kind] || v.kind }}</td>
                  <td class="c-desc">{{ v.description }}</td>
                  <td>{{ v.minutes_lost ? fmtMin(v.minutes_lost) : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>

      <footer class="site-foot">
        <span>Journal de travail · lien de partage en lecture seule</span>
      </footer>
    </template>
  </div>
</template>
