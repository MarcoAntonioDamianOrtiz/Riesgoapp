<script setup lang="ts">
import type { Zone } from '@/types'

const props = defineProps<{
  zones: (Zone & { currentRisk: number; color: string })[]
  selectedZoneId: number
}>()

const emit = defineEmits<{
  (e: 'select', id: number): void
}>()

function badgeClass(risk: number) {
  if (risk < 0.33) return 'badge-low'
  if (risk < 0.66) return 'badge-medium'
  return 'badge-high'
}

function badgeLabel(risk: number) {
  if (risk < 0.33) return 'Bajo'
  if (risk < 0.66) return 'Medio'
  return 'Alto'
}
</script>

<template>
  <div class="space-y-1.5">
    <button
      v-for="zone in zones"
      :key="zone.id"
      @click="emit('select', zone.id)"
      class="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-all text-sm"
      :class="zone.id === selectedZoneId
        ? 'bg-blue-50 border border-blue-200 shadow-sm'
        : 'hover:bg-slate-50 border border-transparent'"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <!-- Indicador de color -->
        <div
          class="w-3 h-3 rounded-full flex-shrink-0"
          :style="{ backgroundColor: zone.color }"
        ></div>
        <span class="truncate font-medium text-slate-700">{{ zone.name }}</span>
      </div>

      <div class="flex items-center gap-2 flex-shrink-0 ml-2">
        <span class="text-xs font-mono text-slate-500">
          {{ (zone.currentRisk * 100).toFixed(0) }}%
        </span>
        <span :class="badgeClass(zone.currentRisk)">
          {{ badgeLabel(zone.currentRisk) }}
        </span>
      </div>
    </button>
  </div>
</template>
