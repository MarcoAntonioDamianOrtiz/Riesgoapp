/**
 * useSimulation.ts — Composable central Vue 3
 * VERSION 2 — Sistema automático: sin sliders de β, predicciones integradas,
 *             sistema acoplado RK4, reportes automáticos.
 */

import { ref, computed, readonly } from 'vue'
import type {
  Zone,
  SimulationParams,
  SimulationResult,
  ZoneStats,
  ZonePrediction,
  SystemSnapshot,
  AutoReport,
  NumericalComparison
} from '@/types'
import {
  solveAnalytic,
  solveEuler,
  solveRK4,
  compareMethodsFull,
  errorStats,
  buildComparisonTable,
  buildWeightMatrix,
  solveSystemRK4,
  propagateRisk,
  generatePredictions,
  estimateParameters,
  autoBetaForZone,
  getRiskLevel,
  getRiskLabel,
  getRiskColor
} from '@/models/riskModel'
import { generateAutoReport } from '@/models/reportGenerator'

// ─── Zonas predefinidas de Apizaco / Tlaxcala ───────────────────────────────
const DEFAULT_ZONES: Zone[] = [
  {
    id: 0,
    name: 'Centro de Apizaco',
    lat: 19.4126, lng: -98.1389,
    R0: 0.72,
    areaKm2: 0.8,
    incidents: [{ t: 2, I: 0.6 }, { t: 10, I: 0.4 }]
  },
  {
    id: 1,
    name: 'Col. San Miguel',
    lat: 19.4180, lng: -98.1350,
    R0: 0.30,
    areaKm2: 1.2,
    incidents: [{ t: 5, I: 0.3 }]
  },
  {
    id: 2,
    name: 'Mercado Municipal',
    lat: 19.4095, lng: -98.1420,
    R0: 0.85,
    areaKm2: 0.4,
    incidents: [{ t: 0, I: 0.9 }, { t: 8, I: 0.5 }]
  },
  {
    id: 3,
    name: 'Blvd. Independencia',
    lat: 19.4050, lng: -98.1300,
    R0: 0.45,
    areaKm2: 2.1,
    incidents: [{ t: 15, I: 0.35 }]
  },
  {
    id: 4,
    name: 'Zona Industrial',
    lat: 19.4200, lng: -98.1450,
    R0: 0.25,
    areaKm2: 5.0,
    incidents: []
  },
  {
    id: 5,
    name: 'Col. Santa Cruz',
    lat: 19.4010, lng: -98.1250,
    R0: 0.60,
    areaKm2: 1.5,
    incidents: [{ t: 3, I: 0.5 }]
  }
]

export function useSimulation() {
  // ─── Estado reactivo ──────────────────────────────────────────────────────
  const zones         = ref<Zone[]>(DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] })))
  const selectedZoneId = ref<number>(2)
  const method        = ref<'analytic' | 'euler' | 'rk4' | 'compare'>('analytic')

  // Historial de observaciones reales (id zona → [{t, R}])
  const historicalData = ref<Map<number, { t: number; R: number }[]>>(new Map())

  const params = ref<SimulationParams>({
    beta: 0.05,         // usado solo si autoParams = false
    alpha: 0.4,
    tMax: 24,
    stepH: 0.1,
    autoParams: true    // POR DEFECTO: estimación automática
  })

  // ─── Computed: parámetros automáticos ─────────────────────────────────────

  /** β estimado automáticamente para cada zona */
  const autoBetas = computed<number[]>(() =>
    zones.value.map(zone => {
      if (!params.value.autoParams) return params.value.beta
      const history = historicalData.value.get(zone.id) ?? []
      if (history.length >= 3) {
        const { beta } = estimateParameters(history)
        return beta
      }
      return autoBetaForZone(zone).beta
    })
  )

  /** β efectivo para la zona seleccionada */
  const effectiveBeta = computed<number>(() => {
    const idx = zones.value.findIndex(z => z.id === selectedZoneId.value)
    return idx >= 0 ? autoBetas.value[idx] : params.value.beta
  })

  /** Matriz de pesos geográficos entre zonas (calculada una sola vez) */
  const weightMatrix = computed<number[][]>(() =>
    buildWeightMatrix(zones.value, 0.5)
  )

  // ─── Computed: zona seleccionada ──────────────────────────────────────────

  const selectedZone = computed<Zone>(
    () => zones.value.find(z => z.id === selectedZoneId.value) ?? zones.value[0]
  )

  // ─── Computed: simulación zona individual ─────────────────────────────────

  /** Datos de simulación para la zona seleccionada */
  const simulationData = computed<SimulationResult[]>(() => {
    const beta = effectiveBeta.value
    const zone = selectedZone.value

    if (method.value === 'rk4') {
      return solveRK4(zone, params.value.tMax, beta, params.value.stepH)
    }
    // Euler y analítica comparten estructura
    return solveEuler(zone, params.value.tMax, beta, params.value.stepH)
  })

  /** Comparación completa Analítica vs Euler vs RK4 */
  const fullComparison = computed<NumericalComparison[]>(() =>
    compareMethodsFull(
      selectedZone.value,
      effectiveBeta.value,
      params.value.tMax,
      params.value.stepH
    )
  )

  /** Estadísticas de error de los métodos numéricos */
  const methodErrors = computed(() => errorStats(fullComparison.value))

  // ─── Computed: estadísticas de zona seleccionada ──────────────────────────

  const zoneStats = computed<ZoneStats>(() => {
    const beta     = effectiveBeta.value
    const zone     = selectedZone.value
    const { r2 }   = autoBetaForZone(zone)

    const R = solveAnalytic(zone, params.value.tMax, beta)

    // Error Euler en t = tMax
    const eulerData = solveEuler(zone, params.value.tMax, beta, params.value.stepH)
    const eulerLast = eulerData[eulerData.length - 1]?.euler ?? R
    const eulerError = R > 0.001 ? Math.abs(R - eulerLast) / R * 100 : 0

    // Error RK4 en t = tMax
    const rk4Data  = solveRK4(zone, params.value.tMax, beta, params.value.stepH)
    const rk4Last  = rk4Data[rk4Data.length - 1]?.euler ?? R
    const rk4Error = R > 0.001 ? Math.abs(R - rk4Last) / R * 100 : 0

    return {
      currentRisk:    R,
      riskLevel:      getRiskLevel(R),
      riskLabel:      getRiskLabel(R),
      eulerError,
      rk4Error,
      R0_value:       zone.R0,
      autoBeta:       beta,
      modelFitR2:     r2,
      halfLifeHours:  Math.LN2 / beta
    }
  })

  /** Tabla comparativa en puntos de tiempo clave */
  const comparisonTable = computed(() =>
    buildComparisonTable(selectedZone.value, effectiveBeta.value, params.value.tMax)
  )

  // ─── Computed: sistema acoplado (todas las zonas) ─────────────────────────

  /** Riesgo actual de todas las zonas con color */
  const allZonesRisk = computed(() =>
    zones.value.map((z, idx) => ({
      ...z,
      currentRisk: solveAnalytic(z, params.value.tMax, autoBetas.value[idx]),
      color:       getRiskColor(solveAnalytic(z, params.value.tMax, autoBetas.value[idx]))
    }))
  )

  /** Simulación del sistema acoplado completo con RK4 */
  const systemSimulation = computed<SystemSnapshot[]>(() =>
    solveSystemRK4(
      zones.value,
      autoBetas.value,
      params.value.alpha,
      weightMatrix.value,
      params.value.tMax,
      0.5
    )
  )

  /** Último snapshot del sistema acoplado */
  const systemCurrentState = computed(() => {
    const snaps = systemSimulation.value
    return snaps.length > 0 ? snaps[snaps.length - 1] : null
  })

  // ─── Computed: predicciones automáticas ───────────────────────────────────

  /** Predicciones automáticas para todas las zonas (sin intervención del usuario) */
  const predictions = computed<ZonePrediction[]>(() =>
    generatePredictions(zones.value, historicalData.value)
  )

  /** Predicción para la zona seleccionada */
  const selectedPrediction = computed<ZonePrediction | undefined>(() =>
    predictions.value.find(p => p.zoneId === selectedZoneId.value)
  )

  /** Reporte automático completo */
  const autoReport = computed<AutoReport>(() =>
    generateAutoReport(predictions.value)
  )

  /** Zonas ordenadas por riesgo descendente (para dashboard) */
  const zonesByRisk = computed(() =>
    [...predictions.value].sort((a, b) => b.currentRisk - a.currentRisk)
  )

  // ─── Acciones ─────────────────────────────────────────────────────────────

  function selectZone(id: number) {
    selectedZoneId.value = id
  }

  function addIncident(magnitude: number = 0.6) {
    const zone = zones.value.find(z => z.id === selectedZoneId.value)
    if (!zone) return
    const randomTime = Math.floor(Math.random() * params.value.tMax * 0.8)
    zone.incidents.push({ t: randomTime, I: magnitude })
  }

  function addIncidentAtTime(zoneId: number, t: number, magnitude: number) {
    const zone = zones.value.find(z => z.id === zoneId)
    if (!zone) return
    zone.incidents.push({ t, I: Math.min(Math.max(magnitude, 0), 1) })
  }

  /**
   * Registra una observación real de riesgo para mejorar la estimación de β.
   * Con 3+ observaciones, el modelo se calibra automáticamente.
   */
  function recordObservation(zoneId: number, t: number, R: number) {
    if (!historicalData.value.has(zoneId)) {
      historicalData.value.set(zoneId, [])
    }
    historicalData.value.get(zoneId)!.push({ t, R: Math.min(Math.max(R, 0), 1) })
  }

  function resetSimulation() {
    zones.value      = DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] }))
    historicalData.value = new Map()
    params.value     = { beta: 0.05, alpha: 0.4, tMax: 24, stepH: 0.1, autoParams: true }
    selectedZoneId.value = 2
    method.value     = 'analytic'
  }

  function applyPropagation() {
    zones.value = propagateRisk(zones.value, params.value.alpha, 1)
  }

  /** Alterna entre estimación automática y manual de β */
  function toggleAutoParams() {
    params.value.autoParams = !params.value.autoParams
  }

  return {
    // ── Estado ────────────────────────────────────────
    zones:            readonly(zones),
    selectedZoneId,
    method,
    params,
    historicalData:   readonly(historicalData),

    // ── Computed base ─────────────────────────────────
    selectedZone,
    simulationData,
    zoneStats,
    comparisonTable,
    allZonesRisk,
    effectiveBeta,
    autoBetas:        readonly(autoBetas),

    // ── Computed avanzado ─────────────────────────────
    fullComparison,
    methodErrors,
    systemSimulation,
    systemCurrentState,
    weightMatrix:     readonly(weightMatrix),

    // ── Predicciones y reportes ───────────────────────
    predictions,
    selectedPrediction,
    autoReport,
    zonesByRisk,

    // ── Acciones ──────────────────────────────────────
    selectZone,
    addIncident,
    addIncidentAtTime,
    recordObservation,
    resetSimulation,
    applyPropagation,
    toggleAutoParams
  }
}