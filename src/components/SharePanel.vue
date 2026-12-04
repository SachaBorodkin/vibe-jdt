<script setup>
import { computed, onMounted, ref } from 'vue'
import Modal from './Modal.vue'
import { createShare, findShare, revokeShare, shareUrl } from '../lib/share'
import { fmtDate } from '../lib/format'
import { useToast } from '../composables/useToast'

const props = defineProps({ project: { type: Object, required: true } })
const emit = defineEmits(['close'])

const share = ref(null)
const busy = ref(false)
const error = ref('')
const { notify } = useToast()

const link = computed(() => (share.value ? shareUrl(share.value.token) : ''))

onMounted(refresh)

async function refresh() {
  busy.value = true
  error.value = ''
  try {
    share.value = await findShare(props.project.id)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}

async function create() {
  busy.value = true
  error.value = ''
  try {
    share.value = await createShare(props.project.id)
    notify('Lien public créé.')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    notify('Lien copié.')
  } catch {
    error.value = 'Copie impossible : sélectionne le lien et copie-le à la main.'
  }
}

async function revoke() {
  if (!share.value) return
  if (!confirm('Révoquer ce lien ? Les personnes qui l’utilisent perdront l’accès au journal.')) return
  busy.value = true
  error.value = ''
  try {
    await revokeShare(share.value.token)
    share.value = null
    notify('Lien révoqué.')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Modal title="Partager le journal" @close="emit('close')">
    <p class="muted small">
      Le lien s'ouvre sans compte : ton professeur voit les semaines, les tâches, les commentaires,
      les événements et les totaux du projet « {{ project.name }} », en lecture seule.
    </p>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="busy && !share" class="muted">Chargement…</p>

    <template v-if="share">
      <label>
        Lien public
        <div class="inline">
          <input :value="link" readonly @focus="$event.target.select()" />
          <button class="primary" @click="copy">Copier</button>
        </div>
      </label>
      <p class="muted small">
        Créé le {{ fmtDate(share.created_at.slice(0, 10)) }}.
        <a :href="link" target="_blank" rel="noopener" class="ext">Ouvrir le lien ↗</a>
      </p>
      <div class="modal-actions">
        <button class="ghost danger" :disabled="busy" @click="revoke">Révoquer le lien</button>
        <button @click="emit('close')">Fermer</button>
      </div>
    </template>

    <template v-else-if="!busy">
      <p class="muted small">
        Aucun lien actif. Tant que le lien existe, toute personne qui le possède peut consulter le
        journal ; révoque-le quand tu n'en as plus besoin.
      </p>
      <div class="modal-actions">
        <button class="primary" @click="create">Créer un lien public</button>
        <button @click="emit('close')">Fermer</button>
      </div>
    </template>
  </Modal>
</template>
