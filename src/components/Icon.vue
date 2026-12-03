<script setup>
defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 16 },
})
</script>

<template>
  <svg
    class="ico"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'book'">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19" />
    </template>
    <template v-else-if="name === 'file'">
      <path d="M6 3h7l5 5v13H6z" />
      <path d="M13 3v5h5" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'x'">
      <path d="M6 6l12 12M18 6L6 18" />
    </template>
    <template v-else-if="name === 'pencil'">
      <path d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17z" />
      <path d="M14.5 6.5l3 3" />
    </template>
    <template v-else-if="name === 'trash'">
      <path d="M4 7h16M10 3.5h4M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </template>
    <template v-else-if="name === 'upload'">
      <path d="M12 20V9M7.5 13.5 12 9l4.5 4.5M5 5h14" />
    </template>
    <template v-else-if="name === 'printer'">
      <path d="M7 8V3h10v5" />
      <path d="M5 8h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z" />
    </template>
    <template v-else-if="name === 'github'">
      <circle cx="6" cy="4.5" r="2" />
      <circle cx="18" cy="7.5" r="2" />
      <circle cx="6" cy="19.5" r="2" />
      <path d="M6 6.5v11M8 7.5h6a4 4 0 0 1 4 4v0" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="M5 13l4 4L19 7" />
    </template>
    <template v-else-if="name === 'alert'">
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17h.01" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
      <path d="M5 15.5V5a2 2 0 0 1 2-2h8" />
    </template>
    <template v-else-if="name === 'history'">
      <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4" />
      <path d="M12 8v4l3 2" />
    </template>
    <template v-else-if="name === 'eye'">
      <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.6" />
    </template>
    <template v-else-if="name === 'calendar'">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10.5h17" />
    </template>
    <template v-else-if="name === 'clock'">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </template>
    <template v-else-if="name === 'save'">
      <path d="M5 4h11l4 4v12H5z" />
      <path d="M8 4v5h7V4M8 20v-6h8v6" />
    </template>
  </svg>
</template>
