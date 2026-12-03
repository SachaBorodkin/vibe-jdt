<script setup>
import { computed } from 'vue'
import { analysis } from '../lib/plan'
import { fmtInt } from '../lib/format'
import Icon from './Icon.vue'

const props = defineProps({ source: { type: String, default: '' } })
const emit = defineEmits(['goto'])

const plan = computed(() => analysis(props.source))

const LABELS = { missing: 'Absent', empty: 'À rédiger', short: 'Trop court', ok: 'Rédigé' }

const rows = computed(() => {
  const out = []
  for (const chapter of plan.value.tree) {
    out.push({ ...chapter, depth: 0 })
    for (const sub of chapter.children || []) {
      out.push({ ...sub, depth: 1 })
      for (const leaf of sub.children || []) out.push({ ...leaf, depth: 2 })
    }
  }
  return out
})
</script>

<template>
  <section class="plan">
    <div class="plan-summary">
      <div class="plan-head">
        <div>
          <h2 class="week-heading">Plan du rapport</h2>
          <p class="muted small">
            Plan type ETML · {{ plan.done }} / {{ plan.total }} sections rédigées
            <template v-if="plan.issues"> · {{ plan.issues }} à compléter</template>
          </p>
        </div>
        <div class="plan-kpis">
          <span><strong>{{ fmtInt(plan.words) }}</strong> mots</span>
          <span><strong>{{ fmtInt(plan.chars) }}</strong> caractères</span>
          <span><strong>{{ plan.minutes }}</strong> min de lecture</span>
        </div>
      </div>
      <div
        class="progress"
        role="progressbar"
        :aria-valuenow="plan.progress"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="`${plan.progress} % du plan rédigé`"
      >
        <i :style="{ width: plan.progress + '%' }" />
      </div>
    </div>

    <p v-if="!plan.words" class="muted">
      Le document est vide : insère le plan type ETML depuis la barre latérale, puis rédige chaque section.
    </p>

    <div class="plan-list">
      <button
        v-for="row in rows"
        :key="row.n"
        class="plan-item"
        :class="[row.status, `depth-${row.depth}`]"
        :title="row.hint || ''"
        @click="emit('goto', row)"
      >
        <span class="dot" />
        <span class="num">{{ row.n }}</span>
        <span class="name">{{ row.title }}</span>
        <span class="words">
          <template v-if="row.status === 'ok'">{{ fmtInt(row.words) }} mots</template>
          <template v-else>{{ LABELS[row.status] }}</template>
        </span>
        <Icon v-if="row.status !== 'ok'" name="alert" size="14" class="flag" />
      </button>
    </div>
  </section>
</template>
