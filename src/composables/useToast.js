import { ref } from 'vue'

// Une seule notification à la fois, avec une action facultative (ex. « Annuler »).
const toast = ref(null)
let timer = null

export function notify(message, { actionLabel = '', onAction = null, duration = 6000 } = {}) {
  clearTimeout(timer)
  toast.value = { message, actionLabel, onAction }
  if (duration > 0) timer = setTimeout(() => (toast.value = null), duration)
}

export function dismissToast() {
  clearTimeout(timer)
  toast.value = null
}

export async function runToastAction() {
  const action = toast.value?.onAction
  dismissToast()
  if (action) await action()
}

export function useToast() {
  return { toast, notify, dismissToast, runToastAction }
}
