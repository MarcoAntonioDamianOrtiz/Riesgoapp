<script setup lang="ts">
import { ref, computed } from 'vue'
import MapView from '@/components/MapView.vue'
import RiskTimeline from '@/components/RiskTimeline.vue'
import ZoneCard from '@/components/ZoneCard.vue'
import ParameterPanel from '@/components/ParameterPanel.vue'
import IntegratedPanel from '@/components/Integratedpanel.vue'
import { useSimulation } from '@/composables/useUrbanAnalysis'
import { getRiskColor } from '@/models/riskModel'
import { getLevelColor } from '@/models/Integratedmodel'
import { formatReportAsText } from '@/models/reportGenerator'

const {
  zones, selectedZoneId, method, params,
  selectedZone, simulationData, zoneStats, comparisonTable, allZonesRisk,
  fullComparison, methodErrors,
  predictions, selectedPrediction, autoReport, zonesByRisk,
  effectiveBeta, autoBetas,
  integratedSimulation, integratedCurrent, trafficAnalyticError,
  allZonesIntegrated, integratedReport,
  selectZone, addIncident, resetSimulation, applyPropagation, toggleAutoParams
} = useSimulation()

const showRiskZones = ref(false)
const incidentMagnitude = ref(0.6)
const showMobilePanel = ref<'zones' | 'chart' | 'params' | 'report'>('zones')
const rightPanel = ref<'chart' | 'predictions' | 'integrated' | 'report'>('chart')

const flashAlert = ref(false)
function handleAddIncident() {
  addIncident(incidentMagnitude.value)
  flashAlert.value = true
  setTimeout(() => { flashAlert.value = false }, 1500)
}

function fmt(n: number, dec = 1) { return n.toFixed(dec) }

const trendIcon = (t: string) => t === 'rising' ? '↑' : t === 'falling' ? '↓' : '→'
const trendClass = (t: string) =>
  t === 'rising' ? 'text-red-500' : t === 'falling' ? 'text-emerald-500' : 'text-slate-400'

function downloadReport() {
  const text = formatReportAsText(autoReport.value)
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `reporte-riesgo-${new Date().toISOString().slice(0, 10)}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

const selectedIntegrated = computed(() =>
  allZonesIntegrated.value.find(z => z.zoneId === selectedZoneId.value) ?? null
)

const systemTrendLabel = computed(() => {
  const t = autoReport.value.systemTrend
  return t === 'deteriorating' ? '📉 Deteriorando' :
    t === 'improving' ? '📈 Mejorando' : '➡️ Estable'
})
const systemTrendClass = computed(() => {
  const t = autoReport.value.systemTrend
  return t === 'deteriorating' ? 'text-red-600' :
    t === 'improving' ? 'text-emerald-600' : 'text-slate-500'
})
</script>

<template>
  <div class="flex flex-col h-[calc(100vh-3.5rem-36px)]">

    <!-- ─── TOOLBAR ───────────────────────────────────────────────────────── -->
    <div class="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
      <!-- Horizonte temporal — en lugar de "método de simulación" -->
      <div class="flex items-center gap-2">
        <span class="label-sm hidden sm:block">Proyección:</span>
        <div class="flex rounded-lg overflow-hidden border border-slate-200 text-xs">
          <button v-for="h in [
            { label: 'Ahora', tMax: 1 },
            { label: '24h', tMax: 24 },
            { label: '48h', tMax: 48 },
            { label: '72h', tMax: 72 }
          ]" :key="h.tMax"
            @click="params.tMax = h.tMax"
            class="px-3 py-1.5 font-medium transition-colors"
            :class="params.tMax === h.tMax ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'">
            {{ h.label }}
          </button>
        </div>
      </div>

      <!-- Indicadores del sistema -->
      <div class="hidden sm:flex items-center gap-3 text-xs">
        <div class="flex items-center gap-1.5">
          <span class="font-semibold text-slate-500">Seguridad global:</span>
          <span class="font-bold text-lg" :style="{ color: getLevelColor(autoReport.riskScore / 100) }">
            {{ autoReport.riskScore }}/100
          </span>
        </div>
        <div class="h-4 w-px bg-slate-200"></div>
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] font-semibold text-slate-400">Movilidad:</span>
          <span class="font-mono font-bold text-xs" :style="{ color: getLevelColor(integratedCurrent?.T ?? 0) }">
            {{ (100 - (integratedCurrent?.T ?? 0) * 100).toFixed(0) }}%
          </span>
          <span class="text-[10px] font-semibold text-slate-400 ml-1">Cap. hosp.:</span>
          <span class="font-mono font-bold text-xs" :style="{ color: getLevelColor(integratedCurrent?.H ?? 0) }">
            {{ (100 - (integratedCurrent?.H ?? 0) * 100).toFixed(0) }}%
          </span>
        </div>
        <div class="h-4 w-px bg-slate-200"></div>
        <span :class="systemTrendClass" class="font-medium">{{ systemTrendLabel }}</span>
      </div>

      <!-- Acciones -->
      <div class="flex items-center gap-2">
        <button @click="showRiskZones = !showRiskZones"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
          :class="showRiskZones ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'">
          <span>🗺️</span>
          <span class="hidden sm:inline">Zonas INEGI</span>
        </button>

        <button @click="applyPropagation"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          <span>🔄</span>
          <span class="hidden sm:inline">Actualizar</span>
        </button>

        <button @click="downloadReport"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          <span>📥</span>
          <span class="hidden sm:inline">Reporte</span>
        </button>

        <button @click="resetSimulation"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          title="Reiniciar">
          <span>↺</span>
        </button>
      </div>
    </div>

    <!-- ─── CONTENIDO PRINCIPAL ────────────────────────────────────────────── -->
    <div class="flex flex-1 overflow-hidden">

      <!-- ── PANEL IZQUIERDO ───────────────────────────────────────────────── -->
      <aside class="hidden lg:flex flex-col w-72 xl:w-80 border-r border-slate-200 bg-white overflow-y-auto">

        <!-- Lista de zonas -->
        <div class="p-4 border-b border-slate-100">
          <p class="label-sm mb-3">Zonas monitoreadas</p>
          <ZoneCard :zones="allZonesRisk" :selected-zone-id="selectedZoneId" @select="selectZone" />
        </div>

        <!-- Stats zona activa -->
        <div class="p-4 border-b border-slate-100">
          <div class="flex items-center justify-between mb-3">
            <p class="label-sm">Zona activa</p>
            <span class="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-500 truncate max-w-[120px]">
              {{ selectedZone.name }}
            </span>
          </div>

          <!-- Indicadores urbanos (sin nombres matemáticos) -->
          <div class="grid grid-cols-3 gap-2 mb-3">
            <div class="rounded-lg p-2 text-center"
              :style="{ backgroundColor: getLevelColor(integratedCurrent?.T ?? 0) + '15' }">
              <p class="text-[9px] mb-0.5 text-slate-400">Movilidad</p>
              <p class="text-base font-bold font-mono"
                :style="{ color: getLevelColor(integratedCurrent?.T ?? 0) }">
                {{ (100 - (integratedCurrent?.T ?? 0) * 100).toFixed(0) }}%
              </p>
            </div>
            <div class="rounded-lg p-2 text-center"
              :style="{ backgroundColor: getLevelColor(integratedCurrent?.H ?? 0) + '15' }">
              <p class="text-[9px] mb-0.5 text-slate-400">Cap. hosp.</p>
              <p class="text-base font-bold font-mono"
                :style="{ color: getLevelColor(integratedCurrent?.H ?? 0) }">
                {{ (100 - (integratedCurrent?.H ?? 0) * 100).toFixed(0) }}%
              </p>
            </div>
            <div class="bg-slate-50 rounded-lg p-2 text-center">
              <p class="text-[9px] mb-0.5 text-slate-400">Seguridad</p>
              <p class="text-base font-bold"
                :style="{ color: getRiskColor(zoneStats.currentRisk) }">
                {{ (100 - zoneStats.currentRisk * 100).toFixed(0) }}%
              </p>
            </div>
          </div>

          <!-- Horizonte y actualización automática -->
          <div class="bg-emerald-50 rounded-lg p-3 text-center border border-emerald-100">
            <p class="text-[10px] text-emerald-600 mb-1">Análisis automático activo</p>
            <p class="text-xs text-emerald-700 font-medium">
              Parámetros estimados por zona · sin ajuste manual
            </p>
          </div>
        </div>

        <!-- Parámetros (ocultos detrás de toggle) -->
        <div class="p-4 border-b border-slate-100">
          <div class="flex items-center justify-between mb-3">
            <p class="label-sm">Configuración avanzada</p>
            <button @click="toggleAutoParams" class="text-[10px] text-blue-600 hover:underline">
              {{ params.autoParams ? 'modo manual' : 'modo auto' }}
            </button>
          </div>
          <ParameterPanel :params="params" :show-beta="!params.autoParams"
            @update:params="Object.assign(params, $event)" />
        </div>

        <!-- Registrar incidente -->
        <div class="p-4">
          <p class="label-sm mb-3">Registrar incidente</p>
          <div class="mb-3">
            <div class="flex justify-between text-xs mb-1">
              <span class="text-slate-500">Severidad</span>
              <span class="font-semibold"
                :class="incidentMagnitude > 0.7 ? 'text-red-600' : incidentMagnitude > 0.4 ? 'text-amber-600' : 'text-emerald-600'">
                {{ incidentMagnitude >= 0.8 ? 'Alta' : incidentMagnitude >= 0.5 ? 'Media' : 'Baja' }}
              </span>
            </div>
            <input type="range" min="1" max="10" step="1"
              :value="Math.round(incidentMagnitude * 10)"
              @input="incidentMagnitude = Number(($event.target as HTMLInputElement).value) / 10"
              class="w-full accent-red-500 h-1.5 cursor-pointer" />
          </div>
          <button @click="handleAddIncident"
            class="w-full btn-danger flex items-center justify-center gap-2"
            :class="{ 'scale-95': flashAlert }">
            Registrar
          </button>
          <p class="text-[10px] text-slate-400 mt-2 text-center">
            {{ selectedZone.incidents.length }} incidente(s) en zona activa
          </p>
        </div>
      </aside>

      <!-- ── CENTRO: MAPA ────────────────────────────────────────────────── -->
      <div class="flex-1 flex flex-col overflow-hidden">
        <div class="flex-1 p-2 lg:p-3">
          <MapView
            :zones="allZonesRisk"
            :selected-zone-id="selectedZoneId"
            :beta="effectiveBeta"
            :t-max="params.tMax"
            :show-risk-zones="showRiskZones"
            class="w-full h-full"
            @zone-select="selectZone"
          />
        </div>
      </div>

      <!-- ── PANEL DERECHO ─────────────────────────────────────────────────── -->
      <aside class="hidden lg:flex flex-col w-80 xl:w-96 border-l border-slate-200 bg-white overflow-y-auto">

        <!-- Tabs -->
        <div class="flex border-b border-slate-100 sticky top-0 bg-white z-10">
          <button v-for="tab in [
            { key: 'chart', label: 'Tendencia' },
            { key: 'integrated', label: 'Indicadores' },
            { key: 'predictions', label: 'Proyección' },
            { key: 'report', label: 'Reporte' }
          ]" :key="tab.key"
            @click="rightPanel = tab.key as any"
            class="flex-1 py-2.5 text-xs font-medium transition-colors border-b-2"
            :class="rightPanel === tab.key
              ? 'text-blue-600 border-blue-600'
              : 'text-slate-500 border-transparent hover:bg-slate-50'">
            {{ tab.label }}
          </button>
        </div>

        <!-- ── TAB: TENDENCIA ────────────────────────────────────────────── -->
        <div v-if="rightPanel === 'chart'" class="flex flex-col gap-4 p-4">
          <div>
            <div class="flex items-center justify-between mb-2">
              <p class="label-sm">Evolución de seguridad</p>
              <span class="text-[10px] text-slate-400">{{ selectedZone.name }}</span>
            </div>
            <RiskTimeline :data="simulationData" :method="method === 'rk4' ? 'euler' : method" :t-max="params.tMax" />
          </div>

          <!-- Tabla de proyección horaria -->
          <div>
            <p class="label-sm mb-2">Proyección por horizonte</p>
            <div class="overflow-x-auto">
              <table class="w-full text-xs">
                <thead>
                  <tr class="border-b border-slate-100">
                    <th class="py-1.5 text-left text-slate-400 font-medium">Hora</th>
                    <th class="py-1.5 text-right text-slate-500 font-medium">Nivel</th>
                    <th class="py-1.5 text-right text-slate-500 font-medium">Seguridad</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in comparisonTable" :key="row.t" class="border-b border-slate-50 last:border-0">
                    <td class="py-1.5 font-mono text-slate-500">{{ row.t }}</td>
                    <td class="py-1.5 text-right">
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-medium"
                        :class="row.analytic > 66 ? 'bg-red-100 text-red-700' :
                                row.analytic > 33 ? 'bg-amber-100 text-amber-700' :
                                'bg-emerald-100 text-emerald-700'">
                        {{ row.analytic > 66 ? 'Alto' : row.analytic > 33 ? 'Moderado' : 'Normal' }}
                      </span>
                    </td>
                    <td class="py-1.5 text-right font-mono"
                      :style="{ color: getRiskColor(row.analytic / 100) }">
                      {{ (100 - row.analytic).toFixed(0) }}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ── TAB: INDICADORES ──────────────────────────────────────────── -->
        <div v-if="rightPanel === 'integrated'" class="p-4">
          <IntegratedPanel
            :simulation="integratedSimulation"
            :current="integratedCurrent"
            :zone-stats="selectedIntegrated"
            :traffic-error="trafficAnalyticError"
            :zone-name="selectedZone.name"
          />

          <!-- Todas las zonas -->
          <div class="mt-6">
            <p class="label-sm mb-3">Resumen por zona</p>
            <div class="space-y-1.5">
              <div v-for="z in allZonesIntegrated" :key="z.zoneId"
                @click="selectZone(z.zoneId)"
                class="flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors hover:bg-slate-50"
                :class="z.zoneId === selectedZoneId ? 'bg-blue-50 border border-blue-200' : ''">
                <span class="text-xs text-slate-600 flex-1 truncate">{{ z.zoneName }}</span>
                <span class="text-[10px] font-mono" :style="{ color: getLevelColor(z.trafficNow) }">
                  Tráfico {{ (z.trafficNow * 100).toFixed(0) }}%
                </span>
                <span class="text-xs font-mono font-bold"
                  :style="{ color: getLevelColor(z.compositeIndex / 100) }">
                  {{ z.compositeIndex }}
                </span>
              </div>
            </div>
          </div>

          <!-- Alertas -->
          <div class="mt-4 space-y-1.5">
            <p class="label-sm mb-2">Alertas activas</p>
            <div v-if="integratedReport.trafficAlert"
              class="p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <p class="text-[10px] text-blue-700 font-semibold">Congestión crítica en una o más zonas</p>
            </div>
            <div v-if="integratedReport.hospitalAlert"
              class="p-2 bg-amber-50 border border-amber-200 rounded-lg">
              <p class="text-[10px] text-amber-700 font-semibold">Capacidad hospitalaria reducida</p>
            </div>
            <div v-if="integratedReport.crimeAlert"
              class="p-2 bg-red-50 border border-red-200 rounded-lg">
              <p class="text-[10px] text-red-700 font-semibold">Nivel de seguridad crítico en alguna zona</p>
            </div>
            <div v-if="!integratedReport.trafficAlert && !integratedReport.hospitalAlert && !integratedReport.crimeAlert"
              class="p-2 bg-emerald-50 border border-emerald-200 rounded-lg">
              <p class="text-[10px] text-emerald-700 font-semibold">Sin alertas activas en el sistema</p>
            </div>
          </div>

          <!-- Recomendaciones -->
          <div class="mt-4 space-y-1.5">
            <p class="label-sm mb-2">Recomendaciones</p>
            <div v-for="(rec, i) in integratedReport.recommendations" :key="i"
              class="text-xs p-2.5 rounded-lg"
              :class="rec.startsWith('🔴') ? 'bg-red-50 text-red-800' :
                rec.startsWith('🏥') ? 'bg-amber-50 text-amber-800' :
                rec.startsWith('🚗') ? 'bg-blue-50 text-blue-800' :
                rec.startsWith('⚠️') ? 'bg-orange-50 text-orange-800' :
                rec.startsWith('✅') ? 'bg-emerald-50 text-emerald-800' :
                'bg-slate-50 text-slate-700'">
              {{ rec }}
            </div>
          </div>
        </div>

        <!-- ── TAB: PROYECCIÓN ───────────────────────────────────────────── -->
        <div v-if="rightPanel === 'predictions'" class="p-4 space-y-4">
          <p class="label-sm">Proyección por zona</p>

          <div v-if="selectedPrediction" class="card p-3 border-blue-200 bg-blue-50/50">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold text-blue-800">{{ selectedPrediction.zoneName }}</span>
              <span class="text-xs" :class="trendClass(selectedPrediction.trend)">
                {{ trendIcon(selectedPrediction.trend) }}
                {{ selectedPrediction.trend === 'rising' ? 'En ascenso' :
                   selectedPrediction.trend === 'falling' ? 'Bajando' : 'Estable' }}
              </span>
            </div>

            <!-- Barras de proyección sin etiquetas técnicas -->
            <div class="grid grid-cols-5 gap-1 mb-3">
              <div v-for="(val, label) in {
                'Ahora': selectedPrediction.currentRisk,
                '6h': selectedPrediction.risk6h,
                '12h': selectedPrediction.risk12h,
                '24h': selectedPrediction.risk24h,
                '48h': selectedPrediction.risk48h
              }" :key="label" class="text-center">
                <div class="h-12 bg-slate-100 rounded relative overflow-hidden mb-1">
                  <div class="absolute bottom-0 left-0 right-0 rounded transition-all"
                    :style="{ height: (val * 100) + '%', backgroundColor: getRiskColor(val) }">
                  </div>
                </div>
                <p class="text-[9px] text-slate-400">{{ label }}</p>
                <p class="text-[10px] font-mono font-bold"
                  :style="{ color: getRiskColor(val) }">
                  {{ val > 0.66 ? 'Alto' : val > 0.33 ? 'Mod.' : 'OK' }}
                </p>
              </div>
            </div>

            <div v-if="selectedPrediction.hoursToHigh !== null"
              class="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
              <p class="text-[10px] text-red-700 font-semibold">
                Nivel crítico estimado en ≈{{ selectedPrediction.hoursToHigh }}h
              </p>
            </div>
          </div>

          <!-- Ranking -->
          <div>
            <p class="text-[10px] font-semibold text-slate-500 mb-2 uppercase tracking-wide">Ranking por seguridad</p>
            <div class="space-y-1.5">
              <div v-for="(pred, idx) in zonesByRisk" :key="pred.zoneId"
                @click="selectZone(pred.zoneId)"
                class="flex items-center gap-2 p-2 rounded-lg cursor-pointer hover:bg-slate-50"
                :class="pred.zoneId === selectedZoneId ? 'bg-blue-50 border border-blue-200' : ''">
                <span class="text-[10px] font-bold text-slate-300 w-4 text-center">{{ idx + 1 }}</span>
                <div class="w-2 h-2 rounded-full flex-shrink-0"
                  :style="{ backgroundColor: getRiskColor(pred.currentRisk) }"></div>
                <span class="text-xs text-slate-700 flex-1 truncate">{{ pred.zoneName }}</span>
                <span class="text-xs" :class="trendClass(pred.trend)">{{ trendIcon(pred.trend) }}</span>
                <span class="text-xs font-medium"
                  :class="pred.currentRisk > 0.66 ? 'text-red-600' :
                          pred.currentRisk > 0.33 ? 'text-amber-600' : 'text-emerald-600'">
                  {{ pred.currentRisk > 0.66 ? 'Alto' : pred.currentRisk > 0.33 ? 'Moderado' : 'Normal' }}
                </span>
                <span class="text-[9px] font-mono text-slate-400">
                  →{{ pred.risk24h > 0.66 ? 'Alto' : pred.risk24h > 0.33 ? 'Mod.' : 'OK' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- ── TAB: REPORTE ───────────────────────────────────────────────── -->
        <div v-if="rightPanel === 'report'" class="p-4 space-y-4">
          <div class="flex items-center justify-between">
            <p class="label-sm">Reporte ejecutivo</p>
            <button @click="downloadReport"
              class="text-[10px] text-blue-600 hover:underline flex items-center gap-1">
              📥 Descargar
            </button>
          </div>

          <!-- Índice global -->
          <div class="card p-4 text-center">
            <p class="text-[10px] text-slate-400 mb-1">Índice de seguridad urbana</p>
            <p class="text-4xl font-black"
              :style="{ color: getLevelColor((100 - autoReport.riskScore) / 100) }">
              {{ 100 - autoReport.riskScore }}<span class="text-lg font-normal text-slate-400">/100</span>
            </p>
            <p class="text-xs mt-1" :class="systemTrendClass">{{ systemTrendLabel }}</p>
            <p class="text-[10px] text-slate-400 mt-2">{{ autoReport.summary }}</p>
          </div>

          <!-- Distribución -->
          <div class="grid grid-cols-3 gap-2">
            <div class="text-center p-2 bg-red-50 rounded-lg">
              <p class="text-xl font-bold text-red-600">{{ autoReport.criticalZones.length }}</p>
              <p class="text-[10px] text-red-400">Críticas</p>
            </div>
            <div class="text-center p-2 bg-amber-50 rounded-lg">
              <p class="text-xl font-bold text-amber-600">{{ autoReport.risingZones.length }}</p>
              <p class="text-[10px] text-amber-400">En ascenso</p>
            </div>
            <div class="text-center p-2 bg-emerald-50 rounded-lg">
              <p class="text-xl font-bold text-emerald-600">{{ autoReport.safeZones.length }}</p>
              <p class="text-[10px] text-emerald-400">Seguras</p>
            </div>
          </div>

          <!-- Recomendaciones -->
          <div>
            <p class="text-[10px] font-semibold text-slate-500 mb-2 uppercase tracking-wide">Recomendaciones</p>
            <div class="space-y-2">
              <div v-for="(rec, i) in autoReport.recommendations" :key="i"
                class="text-xs p-2.5 rounded-lg"
                :class="rec.startsWith('🔴') ? 'bg-red-50 text-red-800' :
                  rec.startsWith('⚠️') ? 'bg-orange-50 text-orange-800' :
                  rec.startsWith('🟡') ? 'bg-amber-50 text-amber-800' :
                  rec.startsWith('✅') ? 'bg-emerald-50 text-emerald-800' :
                  'bg-slate-50 text-slate-700'">
                {{ rec }}
              </div>
            </div>
          </div>

          <div class="text-center p-3 bg-blue-50 rounded-lg">
            <p class="text-[10px] text-blue-400 mb-0.5">Próxima revisión recomendada</p>
            <p class="text-sm font-bold text-blue-700">en {{ autoReport.nextReviewIn }}h</p>
          </div>
          <p class="text-[10px] text-slate-300 text-center">
            Generado: {{ autoReport.timestamp.toLocaleTimeString('es-MX') }}
          </p>
        </div>
      </aside>
    </div>

    <!-- ─── MOBILE ──────────────────────────────────────────────────────────── -->
    <div class="lg:hidden border-t border-slate-200 bg-white">
      <div class="flex border-b border-slate-100">
        <button v-for="tab in [
          { key: 'zones', label: 'Zonas' },
          { key: 'chart', label: 'Tendencia' },
          { key: 'params', label: 'Config.' },
          { key: 'report', label: 'Reporte' }
        ]" :key="tab.key"
          @click="showMobilePanel = tab.key as any"
          class="flex-1 py-2 text-xs font-medium transition-colors"
          :class="showMobilePanel === tab.key ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500'">
          {{ tab.label }}
        </button>
      </div>

      <div class="p-3 max-h-56 overflow-y-auto">
        <div v-if="showMobilePanel === 'zones'">
          <ZoneCard :zones="allZonesRisk" :selected-zone-id="selectedZoneId" @select="selectZone" />
          <div class="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 mb-2">
            <div class="rounded-lg p-2 text-center bg-slate-50">
              <p class="text-[9px] text-slate-400">Movilidad</p>
              <p class="text-base font-bold" :style="{ color: getLevelColor(integratedCurrent?.T ?? 0) }">
                {{ (100 - (integratedCurrent?.T ?? 0) * 100).toFixed(0) }}%
              </p>
            </div>
            <div class="rounded-lg p-2 text-center bg-slate-50">
              <p class="text-[9px] text-slate-400">Cap. hosp.</p>
              <p class="text-base font-bold" :style="{ color: getLevelColor(integratedCurrent?.H ?? 0) }">
                {{ (100 - (integratedCurrent?.H ?? 0) * 100).toFixed(0) }}%
              </p>
            </div>
            <div class="bg-slate-50 rounded-lg p-2 text-center">
              <p class="text-[9px] text-slate-400">Seguridad</p>
              <p class="text-base font-bold" :style="{ color: getRiskColor(zoneStats.currentRisk) }">
                {{ (100 - zoneStats.currentRisk * 100).toFixed(0) }}%
              </p>
            </div>
          </div>
          <button @click="handleAddIncident" class="w-full btn-danger text-xs py-2">
            Registrar incidente
          </button>
        </div>

        <div v-if="showMobilePanel === 'chart'">
          <p class="text-xs font-semibold text-slate-600 mb-2">{{ selectedZone.name }}</p>
          <RiskTimeline :data="simulationData" :method="method === 'rk4' ? 'euler' : method" :t-max="params.tMax" />
        </div>

        <div v-if="showMobilePanel === 'params'">
          <ParameterPanel :params="params" :show-beta="!params.autoParams"
            @update:params="Object.assign(params, $event)" />
          <button @click="toggleAutoParams" class="w-full btn-secondary mt-2 text-xs">
            {{ params.autoParams ? 'Parámetros automáticos — cambiar a manual' : 'Modo manual — cambiar a auto' }}
          </button>
          <button @click="resetSimulation" class="w-full btn-secondary mt-2 text-xs">↺ Reiniciar</button>
        </div>

        <div v-if="showMobilePanel === 'report'">
          <div class="text-center mb-3">
            <p class="text-3xl font-black"
              :style="{ color: getRiskColor(autoReport.riskScore / 100) }">
              {{ 100 - autoReport.riskScore }}<span class="text-sm font-normal text-slate-400">/100</span>
            </p>
            <p class="text-xs text-slate-500">{{ autoReport.summary }}</p>
          </div>
          <div class="space-y-1.5">
            <div v-for="(rec, i) in autoReport.recommendations" :key="i"
              class="text-xs p-2 rounded bg-slate-50 text-slate-700">{{ rec }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>