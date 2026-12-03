<script setup>
import { computed } from 'vue'
import { fmtDate } from '../lib/format'

const props = defineProps({
  html: { type: String, default: '' },
  toc: { type: Array, default: () => [] },
  rapport: { type: Object, default: () => ({}) },
  withToc: { type: Boolean, default: true },
})

const period = computed(() => {
  const start = props.rapport.start_date
  const end = props.rapport.end_date
  if (start && end) return `${fmtDate(start)} – ${fmtDate(end)}`
  if (start) return `dès le ${fmtDate(start)}`
  if (end) return `jusqu'au ${fmtDate(end)}`
  return ''
})

const hasCover = computed(() =>
  Boolean(props.rapport.title || props.rapport.author || props.rapport.image || props.rapport.chef_projet),
)
</script>

<template>
  <div class="doc-page">
    <header v-if="hasCover" class="cover">
      <p class="cover-kicker">Rapport de projet</p>
      <h1 class="cover-title">{{ rapport.title || 'Titre du rapport' }}</h1>
      <p v-if="rapport.author || rapport.classe" class="cover-sub">
        {{ rapport.author || 'Auteur' }}<template v-if="rapport.classe"> — {{ rapport.classe }}</template>
      </p>
      <img v-if="rapport.image" class="cover-img" :src="rapport.image" :alt="`Illustration : ${rapport.title || 'projet'}`" />
      <dl v-if="rapport.lieu || rapport.duree || rapport.chef_projet || rapport.mandant || period" class="cover-meta">
        <div v-if="rapport.lieu"><dt>Lieu</dt><dd>{{ rapport.lieu }}</dd></div>
        <div v-if="rapport.duree"><dt>Durée</dt><dd>{{ rapport.duree }}</dd></div>
        <div v-if="period"><dt>Période</dt><dd>{{ period }}</dd></div>
        <div v-if="rapport.chef_projet"><dt>Chef de projet</dt><dd>{{ rapport.chef_projet }}</dd></div>
        <div v-if="rapport.mandant"><dt>Mandant</dt><dd>{{ rapport.mandant }}</dd></div>
      </dl>
    </header>

    <div class="read-grid">
      <aside v-if="withToc && toc.length" class="toc no-print">
        <p class="toc-title">Sommaire</p>
        <a v-for="item in toc" :key="item.id" :href="`#${item.id}`" :class="`toc-h${item.level}`">{{ item.text }}</a>
      </aside>
      <article v-if="html" class="md" v-html="html"></article>
      <p v-else class="empty-state">
        Le document est vide. Écris dans l'onglet <strong>Éditeur</strong>, ou insère le plan type ETML depuis la barre
        latérale.
      </p>
    </div>
  </div>
</template>
