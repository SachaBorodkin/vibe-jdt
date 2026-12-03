<script setup>
import DateField from './DateField.vue'

const props = defineProps({ rapport: { type: Object, required: true } })
const emit = defineEmits(['patch'])

const FIELDS = [
  { key: 'title', label: 'Titre du projet', placeholder: 'Titre court et pertinent', wide: true },
  { key: 'author', label: 'Auteur', placeholder: 'Prénom Nom' },
  { key: 'classe', label: 'Classe', placeholder: 'Informaticien·ne CFC, …' },
  { key: 'lieu', label: 'Lieu', placeholder: 'Lausanne' },
  { key: 'duree', label: 'Durée', placeholder: '8 semaines' },
  { key: 'chef_projet', label: 'Chef de projet', placeholder: 'Prénom Nom (ETML)' },
  { key: 'mandant', label: 'Mandant', placeholder: 'Nom et adresse du mandant' },
  { key: 'image', label: 'Image originale (URL)', placeholder: 'https://…', wide: true },
]
</script>

<template>
  <div class="meta-grid">
    <label v-for="f in FIELDS" :key="f.key" :class="{ wide: f.wide }">
      {{ f.label }}
      <input
        :value="rapport[f.key] || ''"
        :placeholder="f.placeholder || ''"
        @input="emit('patch', { [f.key]: $event.target.value })"
      />
    </label>
    <label>
      Début
      <DateField
        :model-value="rapport.start_date || ''"
        @update:model-value="emit('patch', { start_date: $event || null })"
      />
    </label>
    <label>
      Fin
      <DateField :model-value="rapport.end_date || ''" @update:model-value="emit('patch', { end_date: $event || null })" />
    </label>
  </div>
</template>
