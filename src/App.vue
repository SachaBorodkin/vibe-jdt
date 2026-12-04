<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { configured, supabase } from './supabaseClient'
import { useJournal } from './composables/useJournal'
import AuthForm from './components/AuthForm.vue'
import WeekView from './components/WeekView.vue'
import GitHubPanel from './components/GitHubPanel.vue'
import Icon from './components/Icon.vue'
import DateField from './components/DateField.vue'
import HolidaysPanel from './components/HolidaysPanel.vue'
import { buildMarkdown, fmtDate, fmtMin, mondayOf, slugify, sumEntries, toISO, weekNumbers, weekTitle } from './lib/format'
import { parseRepo } from './lib/github'
import { commitJdt, readStoredToken } from './lib/jdtCommit'
import { downloadPdf } from './lib/pdf'
import CheckPanel from './components/CheckPanel.vue'
import SearchPanel from './components/SearchPanel.vue'
import StatsView from './components/StatsView.vue'
import CommitImport from './components/CommitImport.vue'
import ToastHost from './components/ToastHost.vue'
import { auditWeeks, countIssues } from './lib/checks'
import { flashDay, flashEntry } from './lib/highlight'
import { useToast } from './composables/useToast'
import SharePanel from './components/SharePanel.vue'
import PublicJournal from './components/PublicJournal.vue'
import { shareTokenFromLocation } from './lib/share'

const j = useJournal()
const session = ref(null)
const ready = ref(false)
const selectedId = ref(null)
const newDate = ref(toISO(mondayOf()))
const newLabel = ref('')
const newProject = ref('')
const addingProject = ref(false)
const commitBusy = ref(false)
const commitMsg = ref('')
const commitErr = ref('')
const commitUrl = ref('')
const view = ref('week')
const modal = ref('')
const { notify } = useToast()
const year = new Date().getFullYear()

/* Lien public (#/p/<jeton>) : la page est en lecture seule, sans compte. */
const shareToken = ref(shareTokenFromLocation())

onMounted(async () => {
  if (!configured) {
    ready.value = true
    return
  }
  const { data } = await supabase.auth.getSession()
  session.value = data.session
  ready.value = true
  supabase.auth.onAuthStateChange((_evt, s) => {
    session.value = s
  })
})

watch(
  () => session.value?.user?.id,
  async (id) => {
    if (id) {
      await j.loadAll()
    } else {
      j.reset()
    }
  },
)

// Changement de projet : on ouvre sa semaine la plus récente
watch(
  () => j.projectId.value,
  () => {
    selectedId.value = j.weeks.value[0]?.id ?? null
    commitMsg.value = ''
    commitErr.value = ''
    commitUrl.value = ''
  },
)

const projectName = computed(() => j.project.value?.name || 'Journal de travail')
const slug = computed(() => slugify(projectName.value))

/* Commit JDT depuis la barre latérale : visible seulement si un dépôt et un jeton sont disponibles. */
const githubReady = computed(
  () => Boolean(parseRepo(j.project.value?.github_repo) && (j.githubToken.value || readStoredToken()).trim()),
)

/* Contrôle de conformité : bloque l'export commité tant que des points essentiels manquent. */
const auditOptions = computed(() => ({
  holidays: j.holidays.value.map((h) => h.date),
  start: j.project.value?.start_date || '',
  end: j.project.value?.end_date || '',
}))
const projectIssues = computed(() => auditWeeks(j.weeks.value, j.entries.value, auditOptions.value))
const blocking = computed(() => countIssues(projectIssues.value).blocking)

/** Ouvre une semaine et met la ligne visée en évidence (recherche, vérification). */
async function goto(target) {
  if (target?.weekId) selectedId.value = target.weekId
  view.value = 'week'
  modal.value = ''
  await nextTick()
  const run = () => (target?.entryId ? flashEntry(target.entryId) : flashDay(target?.date))
  if (!run()) setTimeout(() => run(), 80)
}

function onImported(n) {
  modal.value = ''
  notify(`${n} tâche(s) importée(s) depuis GitHub.`)
}

/** Période travaillée du projet : les jours hors de ces bornes ne sont pas exigés. */
function setPeriod(key, iso) {
  const p = j.project.value
  if (p) j.updateProject(p.id, { [key]: iso || null })
}

function clearPeriod() {
  const p = j.project.value
  if (p) j.updateProject(p.id, { start_date: null, end_date: null })
}

async function commitJournal() {
  const p = j.project.value
  if (!p || commitBusy.value) return
  commitMsg.value = ''
  commitErr.value = ''
  commitUrl.value = ''
  commitBusy.value = true
  try {
    const res = await commitJdt({
      repo: p.github_repo,
      branch: p.github_branch,
      token: j.githubToken.value || readStoredToken(),
      projectName: projectName.value,
      weeks: j.weeks.value,
      entries: j.entries.value,
      events: j.events.value,
    })
    commitUrl.value = res.commitUrl
    commitMsg.value = `Journal commité dans ${res.path}.`
  } catch (e) {
    commitErr.value = e?.message || String(e)
  } finally {
    commitBusy.value = false
  }
}

function projectStats(id) {
  const ids = new Set(j.allWeeks.value.filter((w) => w.project_id === id).map((w) => w.id))
  return sumEntries(j.allEntries.value.filter((e) => ids.has(e.week_id))).total
}

async function createProject() {
  const name = newProject.value.trim()
  if (!name) return
  if (await j.addProject(name)) {
    newProject.value = ''
    addingProject.value = false
  }
}

function renameProject() {
  const name = prompt('Nom du projet', j.project.value.name)
  if (name && name.trim()) j.updateProject(j.project.value.id, { name: name.trim() })
}

function removeProject() {
  const p = j.project.value
  if (confirm(`Supprimer le projet « ${p.name} » avec TOUTES ses semaines, tâches et événements ? Cette action est irréversible.`)) {
    j.deleteProject(p.id)
  }
}

const selectedWeek = computed(() => j.weeks.value.find((w) => w.id === selectedId.value))
const projectTotal = computed(() => sumEntries(j.entries.value))
const numbers = computed(() => weekNumbers(j.weeks.value))

function weekTotal(id) {
  return sumEntries(j.entries.value.filter((e) => e.week_id === id)).total
}

async function createWeek() {
  if (!newDate.value) return
  const start = toISO(mondayOf(new Date(newDate.value + 'T00:00:00')))
  if (j.weeks.value.some((w) => w.start_date === start)) {
    j.error.value = `La semaine du ${fmtDate(start)} existe déjà.`
    selectedId.value = j.weeks.value.find((w) => w.start_date === start).id
    return
  }
  const w = await j.addWeek(start, newLabel.value.trim())
  if (w) {
    selectedId.value = w.id
    newLabel.value = ''
  }
}

function exportMarkdown() {
  const md = buildMarkdown(j.weeks.value, j.entries.value, j.events.value, projectName.value)
  const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `jdt-${slug.value}-${toISO(new Date())}.md`
  a.click()
  URL.revokeObjectURL(url)
}

function exportPdf(all) {
  const list = all ? j.weeks.value : [selectedWeek.value]
  const name = all
    ? `jdt-${slug.value}-${toISO(new Date())}.pdf`
    : `jdt-${slug.value}-semaine-${selectedWeek.value.start_date}.pdf`
  downloadPdf(list, j.entries.value, j.events.value, name, j.weeks.value, projectName.value)
}
const signOut = () => supabase.auth.signOut()
</script>

<template>
  <PublicJournal v-if="shareToken" :token="shareToken" />

  <div v-else-if="!ready" class="center-msg">Chargement…</div>

  <div v-else-if="!configured" class="auth-wrap">
    <div class="card auth">
      <h1>Configuration requise</h1>
      <p>Crée un fichier <code>.env</code> à la racine (voir <code>.env.example</code>) avec :</p>
      <pre>JDT_SUPABASE_URL=…
JDT_SUPABASE_ANON_KEY=…</pre>
      <p>Puis exécute <code>supabase/schema.sql</code> (ou <code>migration_projects.sql</code> si tu as déjà des données) dans le SQL Editor de Supabase et relance <code>npm run dev</code>.</p>
    </div>
  </div>

  <AuthForm v-else-if="!session" />

  <div v-else class="layout">
    <aside class="sidebar no-print">
      <h1>Journal de travail</h1>

      <div class="projects">
        <label class="proj-label">Projet</label>
        <div v-if="j.projects.value.length" class="proj-row">
          <select :value="j.projectId.value" @change="j.selectProject($event.target.value)">
            <option v-for="p in j.projects.value" :key="p.id" :value="p.id">
              {{ p.name }} · {{ fmtMin(projectStats(p.id)) }}
            </option>
          </select>
          <button class="icon" title="Renommer le projet" aria-label="Renommer le projet" @click="renameProject"><Icon name="pencil" /></button>
          <button class="icon danger" title="Supprimer le projet" aria-label="Supprimer le projet" @click="removeProject"><Icon name="trash" /></button>
        </div>
        <form v-if="addingProject || !j.projects.value.length" class="proj-row" @submit.prevent="createProject">
          <input v-model="newProject" placeholder="Nom du projet" required autofocus />
          <button class="primary">OK</button>
          <button v-if="j.projects.value.length" type="button" class="icon" title="Annuler" aria-label="Annuler" @click="addingProject = false"><Icon name="x" /></button>
        </form>
        <button v-else class="ghost" @click="addingProject = true">+ Nouveau projet</button>
      </div>

      <details v-if="j.project.value" class="period">
        <summary>Période du projet</summary>
        <label>
          Début
          <DateField :model-value="j.project.value.start_date || ''" @update:model-value="setPeriod('start_date', $event)" />
        </label>
        <label>
          Fin
          <DateField :model-value="j.project.value.end_date || ''" @update:model-value="setPeriod('end_date', $event)" />
        </label>
        <p class="muted small">Les jours hors de cette période ne sont pas comptés comme manquants.</p>
        <button v-if="j.project.value.start_date || j.project.value.end_date" class="ghost" @click="clearPeriod">
          Effacer la période
        </button>
      </details>

      <form v-if="j.project.value" class="new-week" @submit.prevent="createWeek">
        <label>Nouvelle semaine<input v-model="newDate" type="date" required /></label>
        <input v-model="newLabel" placeholder="Titre (optionnel)" />
        <button class="primary">+ Créer le dossier</button>
      </form>

      <nav v-if="j.project.value">
        <button
          v-for="w in j.weeks.value"
          :key="w.id"
          class="folder"
          :class="{ active: w.id === selectedId }"
          @click="selectedId = w.id"
        >
          <span class="folder-name"><Icon name="folder" size="15" /> {{ weekTitle(w, numbers.get(w.id)) }}</span>
          <span class="folder-total">{{ fmtMin(weekTotal(w.id)) }}</span>
        </button>
        <p v-if="!j.weeks.value.length" class="muted small">Aucune semaine pour l'instant.</p>
      </nav>

      <div v-if="j.project.value" class="side-foot">
        <div class="stat accent"><span>Total « {{ projectName }} »</span><strong>{{ fmtMin(projectTotal.total) }}</strong></div>
        <button @click="exportMarkdown">Exporter (Markdown)</button>
        <button :disabled="!selectedWeek" @click="exportPdf(false)">Télécharger PDF (semaine)</button>
        <button :disabled="!j.weeks.value.length" @click="exportPdf(true)">Télécharger PDF (tout le projet)</button>

        <div class="tools">
          <button class="ghost" @click="modal = 'search'">Rechercher</button>
          <button class="ghost" @click="modal = 'check'">
            Vérifier
            <span v-if="blocking" class="badge">{{ blocking }}</span>
          </button>
          <button class="ghost" @click="modal = 'holidays'">Jours fériés</button>
          <button class="ghost" @click="modal = 'share'">Partager (lien public)</button>
          <button v-if="githubReady" class="ghost" :disabled="!selectedWeek" @click="modal = 'import'">
            Importer les commits
          </button>
        </div>

        <template v-if="githubReady">
          <button class="primary" :disabled="commitBusy || blocking" @click="commitJournal">
            {{ commitBusy ? 'Commit en cours…' : 'Commit JDT dans le repo sous doc/' }}
          </button>
          <p v-if="blocking && !commitErr" class="warn-text small">
            {{ blocking }} point(s) bloquant(s) : vérifie le journal avant de commiter.
          </p>
          <p v-if="commitErr" class="error small">{{ commitErr }}</p>
          <p v-if="commitMsg" class="ok small">
            {{ commitMsg }}
            <a v-if="commitUrl" :href="commitUrl" target="_blank" rel="noopener" class="ext">voir le commit ↗</a>
          </p>
        </template>
        <GitHubPanel />
        <button class="ghost" @click="signOut">Déconnexion</button>
      </div>
    </aside>

    <main class="main">
      <p v-if="j.error.value" class="error banner">{{ j.error.value }}</p>
      <p v-if="j.loading.value" class="muted">Chargement…</p>
      <h1 v-if="j.project.value" class="project-title">{{ projectName }}</h1>
      <div v-if="j.project.value && !j.loading.value" class="main-tabs no-print">
        <button :class="{ active: view === 'week' }" @click="view = 'week'">Semaine</button>
        <button :class="{ active: view === 'stats' }" @click="view = 'stats'">Statistiques</button>
      </div>
      <StatsView v-if="view === 'stats' && j.project.value" />
      <WeekView v-else-if="selectedWeek" :key="selectedWeek.id" :week="selectedWeek" />
      <div v-else-if="!j.loading.value && !j.project.value" class="center-msg muted">Crée ton premier projet pour commencer.</div>
      <div v-else-if="!j.loading.value" class="center-msg muted">Crée ou sélectionne une semaine.</div>

      <footer class="site-foot no-print">
        <span>© {{ year }} Journal de travail</span>
        <span>
          Un bug ? Signale-le à
          <a href="mailto:oleksandr.borodkin@eduvaud.ch">oleksandr.borodkin@eduvaud.ch</a>
        </span>
      </footer>
    </main>

    <CheckPanel v-if="modal === 'check'" :week-id="selectedWeek?.id || ''" @close="modal = ''" @goto="goto" />
    <HolidaysPanel v-if="modal === 'holidays'" @close="modal = ''" />
    <SearchPanel v-if="modal === 'search'" @close="modal = ''" @goto="goto" />
    <CommitImport v-if="modal === 'import' && selectedWeek" :week="selectedWeek" @close="modal = ''" @done="onImported" />
    <SharePanel v-if="modal === 'share' && j.project.value" :project="j.project.value" @close="modal = ''" />
    <ToastHost />
  </div>
</template>
