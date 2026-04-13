<script setup lang="ts">
import type { SimulationParams } from '@/types'

const props = defineProps<{
  params: SimulationParams
  showBeta?: boolean   // true = mostrar slider de β (modo manual); false = β auto
}>()

const emit = defineEmits<{
  (e: 'update:params', p: SimulationParams): void
}>()

function update(key: keyof SimulationParams, raw: string) {
  const val = parseFloat(raw)
  if (!isNaN(val)) {
    emit('update:params', { ...props.params, [key]: val })
  }
}
</script>

<template>
  <div class="space-y-4">

    <!-- β manual — solo si showBeta = true -->
    <div v-if="showBeta">
      <div class="flex justify-between items-center mb-1">
        <label class="text-xs font-semibold text-slate-500">β (disipación manual)</label>
        <span class="text-xs font-mono font-semibold text-blue-700">{{ params.beta.toFixed(2) }}</span>
      </div>
      <input type="range" min="1" max="20" step="1"
        :value="Math.round(params.beta * 100)"
        @input="update('beta', String(Number(($event.target as HTMLInputElement).value) / 100))"
        class="w-full accent-blue-600 h-1.5 cursor-pointer" />
      <div class="flex justify-between text-[10px] text-slate-400 mt-0.5">
        <span>0.01 (lento)</span><span>0.20 (rápido)</span>
      </div>
    </div>

    <!-- Nota cuando β es automático -->
    <div v-else class="p-2 bg-emerald-50 border border-emerald-200 rounded-lg">
      <p class="text-[10px] text-emerald-700 font-semibold mb-0.5">β estimado automáticamente</p>
      <p class="text-[10px] text-emerald-600">
        El sistema calcula β por zona usando regresión lineal sobre ln(R) vs t.
        Activa modo manual para sobreescribirlo.
      </p>
    </div>

    <!-- α — propagación espacial -->
    <div>
      <div class="flex justify-between items-center mb-1">
        <label class="text-xs font-semibold text-slate-500">α (propagación)</label>
        <span class="text-xs font-mono font-semibold text-blue-700">{{ params.alpha.toFixed(1) }}</span>
      </div>
      <input type="range" min="1" max="10" step="1"
        :value="Math.round(params.alpha * 10)"
        @input="update('alpha', String(Number(($event.target as HTMLInputElement).value) / 10))"
        class="w-full accent-blue-600 h-1.5 cursor-pointer" />
      <div class="flex justify-between text-[10px] text-slate-400 mt-0.5">
        <span>0.1 (local)</span><span>1.0 (alto)</span>
      </div>
    </div>

    <!-- Tiempo máximo -->
    <div>
      <div class="flex justify-between items-center mb-1">
        <label class="text-xs font-semibold text-slate-500">Horizonte temporal</label>
        <span class="text-xs font-mono font-semibold text-blue-700">{{ params.tMax }}h</span>
      </div>
      <input type="range" min="6" max="72" step="6"
        :value="params.tMax"
        @input="update('tMax', ($event.target as HTMLInputElement).value)"
        class="w-full accent-blue-600 h-1.5 cursor-pointer" />
      <div class="flex justify-between text-[10px] text-slate-400 mt-0.5">
        <span>6h</span><span>72h</span>
      </div>
    </div>

    <!-- Paso numérico -->
    <div>
      <div class="flex justify-between items-center mb-1">
        <label class="text-xs font-semibold text-slate-500">Paso numérico (h)</label>
        <span class="text-xs font-mono font-semibold text-blue-700">{{ params.stepH }}</span>
      </div>
      <select
        :value="params.stepH"
        @change="update('stepH', ($event.target as HTMLSelectElement).value)"
        class="w-full text-xs px-2 py-1.5 rounded-lg border border-slate-200 text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500">
        <option value="0.5">0.5 (grueso)</option>
        <option value="0.1">0.1 (estándar)</option>
        <option value="0.05">0.05 (fino)</option>
        <option value="0.01">0.01 (muy fino)</option>
      </select>
    </div>

  </div>
</template>