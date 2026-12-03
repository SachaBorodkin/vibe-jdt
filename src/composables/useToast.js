import { ref } from 'vue'

const toast = ref(null)
let timer = null

export function notify(message, { duration = 4000 } = {}) {
  clearTimeout(timer)
  toast.value = { message }
  if (duration > 0) timer = setTimeout(() => (toast.value = null), duration)
}

export function dismissToast() {
  clearTimeout(timer)
  toast.value = null
}

export function useToast() {
  return { toast, notify, dismissToast }
}
