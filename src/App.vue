<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { configWarning, configured, supabase } from './supabaseClient'
import { useRapports } from './composables/useRapports'
import { useToast } from './composables/useToast'
import AuthForm from './components/AuthForm.vue'
import GitHubPanel from './components/GitHubPanel.vue'
import Icon from './components/Icon.vue'
import MarkdownView from './components/MarkdownView.vue'
import MetaForm from './components/MetaForm.vue'
import Modal from './components/Modal.vue'
import PlanPanel from './components/PlanPanel.vue'
import ToastHost from './components/ToastHost.vue'
import VersionsPanel from './components/VersionsPanel.vue'
import { fileName, parseDocument, serializeRapport } from './lib/document'
import { fmtInt, fmtTime, slugify } from './lib/format'
import { renderMarkdown } from './lib/markdown'
import { analysis, buildTemplate, countWords } from './lib/plan'

const j = useRapports()
const { rapports, currentId, current, loading, error, saving, savedAt } = j
const { notify } = useToast()

const session = ref(null)
const ready = ref(false)
const view = ref('edit')
const modal = ref('')
const split = ref(true)
const editor = ref(null)
const fileInput = ref(null)
const newTitle = ref('')
const dirty = ref(false)
const deferred = ref('')

let saveTimer = null
let deferTimer = null
let metaTimer = null
let metaPending = {}
let pendingSave = false

const year = new Date().getFullYear()

const rendered = computed(() => renderMarkdown(deferred.value))
const plan = computed(() => analysis(deferred.value))
const hasContent = computed(() => Boolean(current.value?.content?.trim()))
const wordsLabel = computed(() => `${fmtInt(countWords(current.value?.content || ''))} mots`)
const saveLabel = computed(() => {
  if (!current.value) return ''
  if (dirty.value) return 'Non enregistré'
  if (saving.value) return 'Enregistrement…'
  if (savedAt.value) return `Enregistré à ${fmtTime(savedAt.value)}`
  return 'À jour'
})

function onBeforeUnload(e) {
  if (!dirty.value) return
  e.preventDefault()
  e.returnValue = ''
}

onMounted(async () => {
  window.addEventListener('beforeunload', onBeforeUnload)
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

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  clearTimeout(saveTimer)
  clearTimeout(deferTimer)
})

watch(
  () => session.value?.user?.id,
  async (id) => {
    if (id) await j.loadAll()
    else j.reset()
  },
)

watch(
  () => current.value?.id,
  () => {
    clearTimeout(saveTimer)
    clearTimeout(deferTimer)
    dirty.value = false
    deferred.value = current.value?.content || ''
  },
)

/* ---------- Enregistrement ---------- */

function onEdit(value) {
  const rapport = current.value
  if (!rapport) return
  rapport.content = value
  dirty.value = true
  clearTimeout(saveTimer)
  saveTimer = setTimeout(flush, 1200)
  clearTimeout(deferTimer)
  deferTimer = setTimeout(() => (deferred.value = value), 250)
}

async function flush() {
  const rapport = current.value
  if (!rapport || !dirty.value) return
  if (saving.value) {
    pendingSave = true
    return
  }
  clearTimeout(saveTimer)
  const id = rapport.id
  const content = rapport.content || ''
  dirty.value = false
  const ok = await j.saveContent(id, content)
  if (pendingSave) {
    pendingSave = false
    if (dirty.value) flush()
  }
  if (!ok) notify("L'enregistrement a échoué : vérifie ta connexion, puis réessaie.")
}

async function selectRapport(id) {
  if (id === currentId.value) return
  await settle()
  await flush()
  await settle()
  j.select(id)
}

/** Attend la fin d'un enregistrement en cours (avant de changer de rapport). */
async function settle() {
  for (let i = 0; i < 25 && saving.value; i++) await new Promise((resolve) => setTimeout(resolve, 100))
}

/* ---------- Métadonnées de la page de garde ---------- */

function onPatch(fields) {
  const rapport = current.value
  if (!rapport) return
  Object.assign(rapport, fields)
  metaPending = { ...metaPending, ...fields }
  clearTimeout(metaTimer)
  metaTimer = setTimeout(() => {
    const payload = metaPending
    metaPending = {}
    j.patch(rapport.id, payload)
  }, 500)
}

/* ---------- Rapports ---------- */

function openNew() {
  newTitle.value = ''
  modal.value = 'new'
}

async function createRapport(withPlan) {
  const rapport = await j.create(newTitle.value.trim() || 'Nouveau rapport')
  if (!rapport) return
  if (withPlan) {
    const content = buildTemplate()
    rapport.content = content
    await j.saveContent(rapport.id, content)
    deferred.value = content
  }
  dirty.value = false
  modal.value = ''
  newTitle.value = ''
  view.value = 'edit'
  nextTick(() => editor.value?.focus())
}

async function removeRapport() {
  const rapport = current.value
  if (!rapport) return
  if (!confirm(`Supprimer « ${rapport.title || 'Sans titre'} » et toutes ses versions ? Cette action est irréversible.`)) return
  if (await j.remove(rapport.id)) notify('Rapport supprimé.')
}

function insertTemplate() {
  const rapport = current.value
  if (!rapport) return
  if (rapport.content.trim() && !confirm('Le document contient déjà du texte. Le remplacer par le plan type ETML ?')) return
  clearTimeout(saveTimer)
  clearTimeout(deferTimer)
  rapport.content = buildTemplate()
  deferred.value = rapport.content
  dirty.value = true
  flush()
  notify('Plan type ETML inséré.')
}

/* ---------- Édition Markdown ---------- */

function applyEdit(next, caretStart, caretEnd = caretStart) {
  const el = editor.value
  onEdit(next)
  if (!el) return
  nextTick(() => {
    el.focus()
    el.setSelectionRange(caretStart, caretEnd)
  })
}

function wrap(before, after = before, placeholder = 'texte') {
  const el = editor.value
  const rapport = current.value
  if (!el || !rapport) return
  const start = el.selectionStart
  const end = el.selectionEnd
  const selected = rapport.content.slice(start, end) || placeholder
  applyEdit(rapport.content.slice(0, start) + before + selected + after + rapport.content.slice(end), start + before.length, start + before.length + selected.length)
}

function prefixLines(prefix, numbered = false) {
  const el = editor.value
  const rapport = current.value
  if (!el || !rapport) return
  const caret = el.selectionStart
  const start = rapport.content.lastIndexOf('\n', Math.max(0, caret - 1)) + 1
  let end = rapport.content.indexOf('\n', el.selectionEnd)
  if (end === -1) end = rapport.content.length
  const lines = rapport.content.slice(start, end).split('\n')
  const numberedLine = (line) => /^\s*\d+\.\s/.test(line)
  const allPrefixed = lines.every((line) => (numbered ? numberedLine(line) : line.startsWith(prefix)))
  const out = lines
    .map((line, i) => {
      if (allPrefixed) return numbered ? line.replace(/^\s*\d+\.\s/, '') : line.slice(prefix.length)
      return (numbered ? `${i + 1}. ` : prefix) + line
    })
    .join('\n')
  applyEdit(rapport.content.slice(0, start) + out + rapport.content.slice(end), start, start + out.length)
}

function insertHeading(level) {
  const el = editor.value
  const rapport = current.value
  if (!el || !rapport) return
  const start = rapport.content.lastIndexOf('\n', Math.max(0, el.selectionStart - 1)) + 1
  let end = rapport.content.indexOf('\n', el.selectionEnd)
  if (end === -1) end = rapport.content.length
  const text = rapport.content.slice(start, end).replace(/^\s*#{1,6}\s+/, '')
  const hashes = `${'#'.repeat(level)} `
  applyEdit(
    rapport.content.slice(0, start) + hashes + text + rapport.content.slice(end),
    start + hashes.length,
    start + hashes.length + text.length,
  )
}

function insertBlock(text) {
  const el = editor.value
  const rapport = current.value
  if (!el || !rapport) return
  const before = rapport.content.slice(0, el.selectionStart)
  const after = rapport.content.slice(el.selectionEnd)
  const lead = !before ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const trail = after && !after.startsWith('\n') ? '\n' : ''
  applyEdit(before + lead + text + trail + after, before.length + lead.length + text.length)
}

function onKeydown(e) {
  if (e.key === 'Tab') {
    e.preventDefault()
    const el = editor.value
    const rapport = current.value
    if (!el || !rapport) return
    const start = el.selectionStart
    applyEdit(rapport.content.slice(0, start) + '  ' + rapport.content.slice(el.selectionEnd), start + 2)
    return
  }
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return
  const key = e.key.toLowerCase()
  if (key === 'b') {
    e.preventDefault()
    wrap('**', '**', 'gras')
  } else if (key === 'i') {
    e.preventDefault()
    wrap('*', '*', 'italique')
  } else if (key === 'k') {
    e.preventDefault()
    wrap('[', '](https://exemple.ch)', 'libellé du lien')
  } else if (key === 'e') {
    e.preventDefault()
    wrap('`', '`', 'code')
  } else if (key === 's') {
    e.preventDefault()
    flush()
  }
}

/* ---------- Navigation dans le plan ---------- */

function gotoSection(section) {
  const rapport = current.value
  if (!rapport) return
  const lines = rapport.content.split('\n')
  // Le plan vient du document : on retrouve le titre exact, numéro compris.
  const wanted = `${section.n ? section.n + ' ' : ''}${section.title}`.trim()
  const clean = (s) => s.replace(/[*_`~]/g, '').trim()
  const index = lines.findIndex((line) => {
    const m = line.match(/^\s*#{1,6}\s+(.+?)\s*#*\s*$/)
    return Boolean(m) && clean(m[1]) === wanted
  })
  view.value = 'edit'
  nextTick(() => {
    const el = editor.value
    if (!el) return
    if (index < 0) {
      el.focus()
      return
    }
    let offset = 0
    for (let i = 0; i < index; i++) offset += lines[i].length + 1
    el.focus()
    el.setSelectionRange(offset, offset + lines[index].length)
    el.scrollTop = Math.max(0, offset * (el.scrollHeight / Math.max(1, rapport.content.length)) - 60)
  })
}

/* ---------- Fichiers ---------- */

function exportMd() {
  const rapport = current.value
  if (!rapport) return
  const url = URL.createObjectURL(new Blob([serializeRapport(rapport)], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName(rapport)
  link.click()
  URL.revokeObjectURL(url)
  notify(`Fichier ${slugify(rapport.title)}.md exporté.`)
}

async function copyMd() {
  const rapport = current.value
  if (!rapport) return
  try {
    await navigator.clipboard.writeText(serializeRapport(rapport))
    notify('Markdown copié dans le presse-papiers.')
  } catch {
    notify('Copie impossible : le navigateur bloque le presse-papiers.')
  }
}

function pickFile() {
  fileInput.value?.click()
}

async function onFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  const rapport = current.value
  if (!file || !rapport) return
  const text = await file.text()
  if (!confirm(`Remplacer le contenu de « ${rapport.title || 'Sans titre'} » par « ${file.name} » ?`)) return
  const { meta, content } = parseDocument(text)
  clearTimeout(saveTimer)
  clearTimeout(deferTimer)
  Object.assign(rapport, meta)
  rapport.content = content
  deferred.value = content
  dirty.value = false
  if (await j.patch(rapport.id, { ...meta, content })) notify(`« ${file.name} » importé.`)
}

async function printDoc() {
  if (!current.value) return
  await flush()
  view.value = 'read'
  await nextTick()
  setTimeout(() => window.print(), 80)
}

const signOut = () => supabase.auth.signOut()
</script>

<template>
  <div v-if="!ready" class="center-msg">Chargement…</div>

  <div v-else-if="!configured" class="auth-wrap">
    <div class="card auth">
      <h1>Configuration requise</h1>
      <p>Crée un fichier <code>.env</code> à la racine (voir <code>.env.example</code>) avec :</p>
      <pre>VITE_SUPABASE_URL=…
VITE_SUPABASE_ANON_KEY=…</pre>
      <p>
        Puis exécute <code>supabase/schema.sql</code> dans le SQL Editor de Supabase et relance
        <code>npm run dev</code>. Sur Vercel, ces deux variables se définissent dans les réglages du projet.
      </p>
    </div>
  </div>

  <AuthForm v-else-if="!session" />

  <div v-else class="layout">
    <aside class="sidebar no-print">
      <p class="brand"><Icon name="book" size="18" /> Rapport de projet</p>

      <button class="primary" @click="openNew"><Icon name="plus" size="15" /> Nouveau rapport</button>

      <nav class="docs" aria-label="Rapports">
        <button
          v-for="r in rapports"
          :key="r.id"
          class="doc-item"
          :class="{ active: r.id === currentId }"
          @click="selectRapport(r.id)"
        >
          <span class="doc-name"><Icon name="file" size="15" /> {{ r.title || 'Sans titre' }}</span>
          <span class="doc-meta">{{ fmtInt(countWords(r.content)) }} mots</span>
        </button>
        <p v-if="!rapports.length && !loading" class="muted small">Aucun rapport pour l'instant.</p>
      </nav>

      <div v-if="current" class="doc-actions">
        <div class="stat">
          <span>Plan du rapport</span>
          <strong>{{ plan.progress }} %</strong>
        </div>
        <button @click="exportMd"><Icon name="download" size="15" /> Exporter le .md</button>
        <button @click="pickFile"><Icon name="upload" size="15" /> Importer un .md</button>
        <button @click="copyMd"><Icon name="copy" size="15" /> Copier le Markdown</button>
        <button @click="printDoc"><Icon name="printer" size="15" /> Imprimer / PDF</button>
        <div class="tools">
          <button class="ghost" @click="modal = 'versions'"><Icon name="history" size="14" /> Versions</button>
          <button class="ghost" @click="modal = 'github'"><Icon name="github" size="14" /> Dépôt</button>
        </div>
        <button v-if="!hasContent" class="ghost" @click="insertTemplate">Insérer le plan type ETML</button>
        <button class="ghost danger" @click="removeRapport"><Icon name="trash" size="14" /> Supprimer ce rapport</button>
        <button class="ghost" @click="signOut">Déconnexion</button>
      </div>

      <input
        ref="fileInput"
        class="hidden-input"
        type="file"
        accept=".md,.markdown,text/markdown,text/plain"
        @change="onFile"
      />
    </aside>

    <main class="main">
      <p v-if="configWarning" class="warn banner">{{ configWarning }}</p>
      <p v-if="error" class="error banner">{{ error }}</p>

      <template v-if="current">
        <header class="doc-head">
          <div class="doc-head-main">
            <p class="eyebrow">Rapport de projet</p>
            <h2 class="doc-title">{{ current.title || 'Sans titre' }}</h2>
            <p class="doc-sub">
              {{ wordsLabel }} · {{ plan.done }}/{{ plan.total }} sections rédigées
            </p>
          </div>
          <div class="head-actions no-print">
            <span class="save-state" :class="{ dirty }">{{ saveLabel }}</span>
            <button @click="printDoc"><Icon name="printer" size="15" /> PDF</button>
            <button class="primary" @click="modal = 'github'"><Icon name="github" size="15" /> Committer</button>
          </div>
        </header>

        <details class="meta-panel no-print">
          <summary><Icon name="pencil" size="14" /> Page de titre (auteur, classe, lieu, durée…)</summary>
          <MetaForm :rapport="current" @patch="onPatch" />
        </details>

        <div class="main-tabs no-print">
          <button :class="{ active: view === 'edit' }" @click="view = 'edit'">Éditeur</button>
          <button :class="{ active: view === 'read' }" @click="view = 'read'">Aperçu</button>
          <button :class="{ active: view === 'plan' }" @click="view = 'plan'">
            Plan
            <span v-if="plan.issues" class="badge">{{ plan.issues }}</span>
          </button>
        </div>

        <section v-if="view === 'edit'" class="editor-wrap" :class="{ split }">
          <div class="pane editor-pane">
            <div class="toolbar no-print" role="toolbar" aria-label="Mise en forme Markdown">
              <button type="button" title="Titre de chapitre (H1)" @click="insertHeading(1)">H1</button>
              <button type="button" title="Sous-titre (H2)" @click="insertHeading(2)">H2</button>
              <span class="sep" />
              <button type="button" title="Gras (Ctrl+B)" @click="wrap('**', '**', 'gras')"><strong>B</strong></button>
              <button type="button" title="Italique (Ctrl+I)" @click="wrap('*', '*', 'italique')"><em>Ital</em></button>
              <button type="button" title="Barré" @click="wrap('~~', '~~', 'barré')"><s>S</s></button>
              <button type="button" title="Code (Ctrl+E)" @click="wrap('`', '`', 'code')">code</button>
              <span class="sep" />
              <button type="button" title="Liste à puces" @click="prefixLines('- ')">• Liste</button>
              <button type="button" title="Liste numérotée" @click="prefixLines('', true)">1. Liste</button>
              <button type="button" title="Citation" @click="prefixLines('> ')">Citation</button>
              <span class="sep" />
              <button type="button" title="Lien (Ctrl+K)" @click="wrap('[', '](https://exemple.ch)', 'libellé du lien')">Lien</button>
              <button type="button" title="Image" @click="insertBlock('![Description de l’image](https://exemple.ch/image.png)')">Image</button>
              <button
                type="button"
                title="Tableau"
                @click="insertBlock('| Élément | Description |\n|---|---|\n|  |  |')"
              >
                Tableau
              </button>
              <button type="button" title="Séparateur" @click="insertBlock('---')">—</button>
            </div>

            <textarea
              ref="editor"
              class="md-edit"
              spellcheck="true"
              :value="current.content"
              placeholder="# Mon rapport&#10;&#10;Commence par le titre du premier chapitre…"
              aria-label="Document Markdown du rapport"
              @input="onEdit($event.target.value)"
              @keydown="onKeydown"
            ></textarea>

            <div class="statusbar">
              <span>{{ wordsLabel }}</span>
              <span>{{ fmtInt((current.content || '').length) }} caractères</span>
              <span class="hint-keys">Ctrl+S enregistre · Tab indente</span>
              <button class="ghost small-btn" @click="split = !split">
                {{ split ? "Masquer l'aperçu" : "Afficher l'aperçu" }}
              </button>
            </div>
          </div>

          <div v-if="split" class="pane preview-pane">
            <MarkdownView :html="rendered.html" :toc="rendered.toc" :rapport="current" :with-toc="false" />
          </div>
        </section>

        <section v-else-if="view === 'read'" class="read-view">
          <MarkdownView :html="rendered.html" :toc="rendered.toc" :rapport="current" />
        </section>

        <PlanPanel v-else :source="deferred" @goto="gotoSection" />
      </template>

      <div v-else-if="!loading" class="center-msg muted">
        <div class="empty-block">
          <Icon name="file" size="34" />
          <p>Crée ton premier rapport pour commencer.</p>
          <button class="primary" @click="openNew"><Icon name="plus" size="15" /> Nouveau rapport</button>
        </div>
      </div>

      <footer class="site-foot no-print">
        <span>© {{ year }} Rapport de projet</span>
        <span>
          Un bug ? Signale-le à
          <a href="mailto:oleksandr.borodkin@eduvaud.ch">oleksandr.borodkin@eduvaud.ch</a>
        </span>
      </footer>
    </main>

    <Modal v-if="modal === 'new'" title="Nouveau rapport" @close="modal = ''">
      <label class="field">
        Titre du rapport
        <input v-model="newTitle" placeholder="Mon rapport de projet" @keydown.enter.prevent="createRapport(true)" />
      </label>
      <p class="muted small">
        Le rapport est un fichier Markdown : la page de garde est en en-tête, le contenu suit. Tu pourras tout modifier.
      </p>
      <div class="modal-actions">
        <button class="ghost" @click="createRapport(false)">Créer vierge</button>
        <button class="primary" @click="createRapport(true)">Créer avec le plan type ETML</button>
      </div>
    </Modal>

    <VersionsPanel v-if="modal === 'versions'" @close="modal = ''" @restored="deferred = $event" />
    <GitHubPanel v-if="modal === 'github'" @close="modal = ''" />
    <ToastHost />
  </div>
</template>
