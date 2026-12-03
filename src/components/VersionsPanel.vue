<script setup>
import { onMounted, ref } from 'vue'
import Modal from './Modal.vue'
import Icon from './Icon.vue'
import { useRapports } from '../composables/useRapports'
import { useToast } from '../composables/useToast'
import { countWords } from '../lib/plan'
import { fmtDateTime, fmtInt } from '../lib/format'

const emit = defineEmits(['close', 'restored'])
const j = useRapports()
const { notify } = useToast()

const versions = ref([])
const loading = ref(true)
const busy = ref(false)
const note = ref('')

onMounted(load)

async function load() {
  const rapport = j.current.value
  if (!rapport) return
  loading.value = true
  versions.value = await j.listVersions(rapport.id)
  loading.value = false
}

async function snapshot() {
  const rapport = j.current.value
  if (!rapport || busy.value) return
  busy.value = true
  const ok = await j.addVersion(rapport.id, rapport.content || '', note.value.trim())
  busy.value = false
  if (ok) {
    note.value = ''
    notify('Version enregistrée.')
    await load()
  }
}

async function restore(version) {
  const rapport = j.current.value
  if (!rapport) return
  if (
    !confirm(
      `Restaurer la version du ${fmtDateTime(version.created_at)} ? Le contenu actuel sera remplacé. ` +
        'Enregistre d’abord une version si tu veux pouvoir revenir en arrière.',
    )
  ) {
    return
  }
  busy.value = true
  const ok = await j.patch(rapport.id, { content: version.content })
  busy.value = false
  if (!ok) return
  emit('restored', version.content)
  notify('Version restaurée.')
  emit('close')
}

async function remove(version) {
  if (!confirm(`Supprimer définitivement la version du ${fmtDateTime(version.created_at)} ?`)) return
  if (await j.deleteVersion(version.id)) {
    notify('Version supprimée.')
    await load()
  }
}
</script>

<template>
  <Modal title="Versions du rapport" wide @close="emit('close')">
    <form class="version-form" @submit.prevent="snapshot">
      <input v-model="note" placeholder="Note (facultatif) : « avant refonte du chapitre 3 »" />
      <button class="primary" :disabled="busy">Enregistrer la version actuelle</button>
    </form>

    <p class="muted small">
      Les versions sont des instantanés du fichier Markdown. L'enregistrement automatique met à jour le document en
      cours, pas l'historique.
    </p>

    <p v-if="loading" class="muted">Chargement…</p>
    <p v-else-if="!versions.length" class="muted">Aucune version enregistrée pour l'instant.</p>

    <ul v-else class="version-list">
      <li v-for="v in versions" :key="v.id" class="version-row">
        <div class="version-main">
          <strong>{{ fmtDateTime(v.created_at) }}</strong>
          <span class="muted small">{{ fmtInt(countWords(v.content)) }} mots · {{ fmtInt(v.content.length) }} caractères</span>
          <span v-if="v.note" class="version-note">{{ v.note }}</span>
        </div>
        <div class="version-actions">
          <button class="ghost" @click="restore(v)">Restaurer</button>
          <button class="icon danger" title="Supprimer la version" aria-label="Supprimer la version" @click="remove(v)">
            <Icon name="trash" size="15" />
          </button>
        </div>
      </li>
    </ul>
  </Modal>
</template>
