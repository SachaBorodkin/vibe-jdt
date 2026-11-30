<script setup>
import { computed, ref } from 'vue'
import { useJournal } from '../composables/useJournal'
import { fmtDay, mondayOf, parseISO, toISO } from '../lib/format'
import DateField from './DateField.vue'
import Icon from './Icon.vue'
import Modal from './Modal.vue'

const emit = defineEmits(['close'])
const j = useJournal()

const date = ref(toISO(mondayOf()))
const label = ref('')
const busy = ref(false)

const list = computed(() => j.holidays.value)

async function addDay() {
  if (!date.value || busy.value || !j.project.value) return
  busy.value = true
  await j.addHoliday(j.project.value.id, date.value, label.value.trim() || null)
  busy.value = false
}

/** Ajoute le lundi au vendredi de la semaine contenant la date choisie (jamais le week-end). */
async function addWeek() {
  if (!date.value || busy.value || !j.project.value) return
  busy.value = true
  const monday = mondayOf(parseISO(date.value))
  for (let i = 0; i < 5; i++) {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    await j.addHoliday(j.project.value.id, toISO(day), label.value.trim() || null)
  }
  busy.value = false
}
</script>

<template>
  <Modal title="Jours fériés" @close="emit('close')">
    <p class="muted small">
      Les jours fériés ne sont pas comptés comme des journées travaillées manquantes. Le week-end n'est jamais
      compté, une semaine fériée ajoute donc uniquement du lundi au vendredi.
    </p>

    <div class="holiday-form">
      <label>Date<DateField v-model="date" /></label>
      <label>Libellé (optionnel)<input v-model="label" placeholder="Noël, 1er août…" /></label>
    </div>

    <div class="modal-actions">
      <button class="ghost" :disabled="busy || !j.project.value" @click="addWeek">Ajouter la semaine (lun–ven)</button>
      <button class="primary" :disabled="busy || !j.project.value" @click="addDay">Ajouter ce jour</button>
    </div>

    <p v-if="!list.length" class="muted small">Aucun jour férié enregistré pour ce projet.</p>
    <div v-else class="audit-group">
      <h3>{{ list.length }} jour(s) férié(s) · {{ j.project.value?.name }}</h3>
      <div v-for="h in list" :key="h.id" class="holiday-row">
        <span>{{ fmtDay(h.date) }}</span>
        <span v-if="h.label" class="muted">{{ h.label }}</span>
        <button class="icon danger" :aria-label="`Supprimer ${fmtDay(h.date)}`" @click="j.deleteHoliday(h.id)">
          <Icon name="x" size="14" />
        </button>
      </div>
    </div>
  </Modal>
</template>
