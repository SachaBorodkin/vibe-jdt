<script setup>
import { useToast } from '../composables/useToast'
import Icon from './Icon.vue'

const { toast, dismissToast } = useToast()
</script>

<template>
  <div v-if="toast" class="toast no-print" role="status" aria-live="polite">
    <span>{{ toast.message }}</span>
    <button class="icon" aria-label="Fermer la notification" @click="dismissToast"><Icon name="x" size="14" /></button>
  </div>
</template>
