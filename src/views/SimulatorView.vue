<script setup lang="ts">
import { ref, computed } from 'vue'
import MapView from '@/components/MapView.vue'
import RiskChart from '@/components/RiskChart.vue'
import ZoneList from '@/components/ZoneList.vue'
import ParameterPanel from '@/components/ParameterPanel.vue'
import { useSimulation } from '@/composables/useSimulation'
import { getRiskColor } from '@/models/riskModel'

const {
  zones, selectedZoneId, method, params,
  selectedZone, simulationData, zoneStats, comparisonTable, allZonesRisk,
  selectZone, addIncident, resetSimulation, applyPropagation
} = useSimulation()

const showRiskZones = ref(false)
const incidentMagnitude = ref(0.6)
const showMobilePanel = ref<'zones' | 'chart' | 'params'>('zones')

// Alerta flash cuando se agrega incidente
const flashAlert = ref(false)
function handleAddIncident() {
  addIncident(incidentMagnitude.value)
  flashAlert.value = true
  setTimeout(() => { flashAlert.value = false }, 1500)
}

// Formatear número
function fmt(n: number, dec = 1) { return n.toFixed(dec) }
</script>

<template>
  <div class="flex flex-col h-[calc(100vh-3.5rem-36px)]">

    <!-- ─── TOOLBAR ───────────────────────────────────────────────────────── -->
    <div class="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
      <div class="flex items-center gap-2">
        <span class="label-sm hidden sm:block">Método:</span>
        <div class="flex rounded-lg overflow-hidden border border-slate-200 text-xs">
          <button
            v-for="m in [
              { key: 'analytic', label: 'Analítica' },
              { key: 'euler',    label: 'Euler' },
              { key: 'compare',  label: 'Comparar' }
            ]"
            :key="m.key"
            @click="method = m.key as any"
            class="px-3 py-1.5 font-medium transition-colors"
            :class="method === m.key
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-50'"
          >{{ m.label }}</button>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <!-- Toggle zonas INEGI -->
        <button @click="showRiskZones = !showRiskZones"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
          :class="showRiskZones
            ? 'bg-purple-50 border-purple-300 text-purple-700'
            : 'border-slate-200 text-slate-600 hover:bg-slate-50'">
          <span>🗺️</span>
          <span class="hidden sm:inline">Zonas INEGI</span>
        </button>

        <!-- Propagar riesgo -->
        <button @click="applyPropagation"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          <span>🔄</span>
          <span class="hidden sm:inline">Propagar</span>
        </button>

        <!-- Reset -->
        <button @click="resetSimulation"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          <span>↺</span>
          <span class="hidden sm:inline">Reiniciar</span>
        </button>
      </div>
    </div>

    <!-- ─── CONTENIDO PRINCIPAL ────────────────────────────────────────────── -->
    <div class="flex flex-1 overflow-hidden">

      <!-- ── PANEL IZQUIERDO (desktop) ─────────────────────────────────────── -->
      <aside class="hidden lg:flex flex-col w-72 xl:w-80 border-r border-slate-200 bg-white overflow-y-auto">

        <!-- Zonas -->
        <div class="p-4 border-b border-slate-100">
          <p class="label-sm mb-3">Zonas monitoreadas</p>
          <ZoneList :zones="allZonesRisk" :selected-zone-id="selectedZoneId" @select="selectZone" />
        </div>

        <!-- Stats de zona seleccionada -->
        <div class="p-4 border-b border-slate-100">
          <p class="label-sm mb-3">Zona activa — {{ selectedZone.name }}</p>
          <div class="grid grid-cols-2 gap-2">
            <div class="bg-slate-50 rounded-lg p-3 text-center">
              <p class="text-[10px] text-slate-400 mb-1">Riesgo en t={{ params.tMax }}h</p>
              <p class="text-xl font-bold" :style="{ color: getRiskColor(zoneStats.currentRisk) }">
                {{ fmt(zoneStats.currentRisk * 100) }}%
              </p>
            </div>
            <div class="bg-slate-50 rounded-lg p-3 text-center">
              <p class="text-[10px] text-slate-400 mb-1">Nivel</p>
              <span :class="`badge-${zoneStats.riskLevel}`">{{ zoneStats.riskLabel }}</span>
            </div>
            <div class="bg-slate-50 rounded-lg p-3 text-center">
              <p class="text-[10px] text-slate-400 mb-1">Error Euler</p>
              <p class="text-base font-semibold text-emerald-600">{{ fmt(zoneStats.eulerError, 3) }}%</p>
            </div>
            <div class="bg-slate-50 rounded-lg p-3 text-center">
              <p class="text-[10px] text-slate-400 mb-1">R₀ inicial</p>
              <p class="text-base font-semibold text-slate-700">{{ fmt(zoneStats.R0_value * 100) }}%</p>
            </div>
          </div>
        </div>

        <!-- Parámetros -->
        <div class="p-4 border-b border-slate-100">
          <p class="label-sm mb-3">Parámetros del sistema</p>
          <ParameterPanel :params="params" @update:params="Object.assign(params, $event)" />
        </div>

        <!-- Inyectar incidente -->
        <div class="p-4">
          <p class="label-sm mb-3">Simular incidente</p>
          <div class="mb-3">
            <div class="flex justify-between text-xs mb-1">
              <span class="text-slate-500">Magnitud I</span>
              <span class="font-mono font-semibold text-red-600">{{ incidentMagnitude.toFixed(1) }}</span>
            </div>
            <input type="range" min="1" max="10" step="1"
              :value="Math.round(incidentMagnitude * 10)"
              @input="incidentMagnitude = Number(($event.target as HTMLInputElement).value) / 10"
              class="w-full accent-red-500 h-1.5 cursor-pointer" />
          </div>
          <button @click="handleAddIncident"
            class="w-full btn-danger flex items-center justify-center gap-2"
            :class="{ 'scale-95': flashAlert }">
            <span>⚡</span> Inyectar incidente
          </button>
          <p class="text-[10px] text-slate-400 mt-2 text-center">
            {{ selectedZone.incidents.length }} incidente(s) en zona activa
          </p>
        </div>
      </aside>

      <!-- ── CENTRO: MAPA ────────────────────────────────────────────────── -->
      <div class="flex-1 flex flex-col overflow-hidden">
        <!-- Mapa -->
        <div class="flex-1 p-2 lg:p-3">
          <MapView
            :zones="allZonesRisk"
            :selected-zone-id="selectedZoneId"
            :beta="params.beta"
            :t-max="params.tMax"
            :show-risk-zones="showRiskZones"
            class="w-full h-full"
            @zone-select="selectZone"
          />
        </div>
      </div>

      <!-- ── PANEL DERECHO (desktop) ───────────────────────────────────────── -->
      <aside class="hidden lg:flex flex-col w-72 xl:w-80 border-l border-slate-200 bg-white overflow-y-auto">

        <!-- Gráfica R(t) -->
        <div class="p-4 border-b border-slate-100">
          <div class="flex items-center justify-between mb-3">
            <p class="label-sm">Curva R(t) — {{ selectedZone.name }}</p>
            <span class="text-[10px] text-slate-400">t=0..{{ params.tMax }}h</span>
          </div>
          <RiskChart :data="simulationData" :method="method" :t-max="params.tMax" />
        </div>

        <!-- Tabla comparativa -->
        <div class="p-4">
          <p class="label-sm mb-3">Comparación analítica vs Euler</p>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="border-b border-slate-100">
                  <th class="py-1.5 text-left text-slate-400 font-medium">t</th>
                  <th class="py-1.5 text-right text-blue-600 font-medium">Analítica</th>
                  <th class="py-1.5 text-right text-amber-600 font-medium">Euler</th>
                  <th class="py-1.5 text-right text-red-500 font-medium">Error</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in comparisonTable"
                  :key="row.t"
                  class="border-b border-slate-50 last:border-0">
                  <td class="py-1.5 font-mono text-slate-500">{{ row.t }}</td>
                  <td class="py-1.5 text-right font-mono text-blue-700">{{ row.analytic.toFixed(2) }}%</td>
                  <td class="py-1.5 text-right font-mono text-amber-700">{{ row.euler.toFixed(2) }}%</td>
                  <td class="py-1.5 text-right font-mono"
                    :class="row.error < 1 ? 'text-emerald-600' : 'text-red-500'">
                    {{ row.error.toFixed(4) }}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Ventajas / desventajas -->
          <div class="mt-4 space-y-2">
            <div class="bg-blue-50 rounded-lg p-3">
              <p class="text-[10px] font-semibold text-blue-700 mb-1">Solución analítica (Laplace)</p>
              <p class="text-[10px] text-blue-600 leading-relaxed">
                ✅ Exacta · ✅ Instantánea · ❌ Solo para I(t) ideal (impulsos)
              </p>
            </div>
            <div class="bg-amber-50 rounded-lg p-3">
              <p class="text-[10px] font-semibold text-amber-700 mb-1">Método de Euler</p>
              <p class="text-[10px] text-amber-600 leading-relaxed">
                ✅ Acepta I(t) real · ✅ Flexible · ❌ Error O(h) acumulado
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- ─── MOBILE: TABS INFERIORES ──────────────────────────────────────── -->
    <div class="lg:hidden border-t border-slate-200 bg-white">
      <!-- Tabs -->
      <div class="flex border-b border-slate-100">
        <button v-for="tab in [
          { key: 'zones', label: 'Zonas' },
          { key: 'chart', label: 'Gráfica' },
          { key: 'params', label: 'Parámetros' }
        ]" :key="tab.key"
          @click="showMobilePanel = tab.key as any"
          class="flex-1 py-2 text-xs font-medium transition-colors"
          :class="showMobilePanel === tab.key
            ? 'text-blue-600 border-b-2 border-blue-600'
            : 'text-slate-500'">
          {{ tab.label }}
        </button>
      </div>

      <!-- Panel móvil activo -->
      <div class="p-3 max-h-56 overflow-y-auto">
        <!-- Zonas -->
        <div v-if="showMobilePanel === 'zones'">
          <ZoneList :zones="allZonesRisk" :selected-zone-id="selectedZoneId" @select="selectZone" />
          <div class="mt-3 pt-3 border-t border-slate-100">
            <div class="grid grid-cols-2 gap-2 mb-2">
              <div class="bg-slate-50 rounded-lg p-2 text-center">
                <p class="text-[10px] text-slate-400">Riesgo actual</p>
                <p class="text-lg font-bold" :style="{ color: getRiskColor(zoneStats.currentRisk) }">
                  {{ fmt(zoneStats.currentRisk * 100) }}%
                </p>
              </div>
              <div class="bg-slate-50 rounded-lg p-2 text-center">
                <p class="text-[10px] text-slate-400">Error Euler</p>
                <p class="text-base font-semibold text-emerald-600">{{ fmt(zoneStats.eulerError, 3) }}%</p>
              </div>
            </div>
            <button @click="handleAddIncident" class="w-full btn-danger text-xs py-2">
              ⚡ Inyectar incidente (I={{ incidentMagnitude }})
            </button>
          </div>
        </div>

        <!-- Gráfica -->
        <div v-if="showMobilePanel === 'chart'">
          <p class="text-xs font-semibold text-slate-600 mb-2">{{ selectedZone.name }}</p>
          <RiskChart :data="simulationData" :method="method" :t-max="params.tMax" />
        </div>

        <!-- Parámetros -->
        <div v-if="showMobilePanel === 'params'">
          <ParameterPanel :params="params" @update:params="Object.assign(params, $event)" />
          <button @click="resetSimulation" class="w-full btn-secondary mt-3 text-xs">↺ Reiniciar</button>
        </div>
      </div>
    </div>

  </div>
</template>
