/**
 * useSimulation.ts — Composable central Vue 3
 * VERSION 3 — Sistema integrado T-H-R (Tráfico, Hospital, Riesgo)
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
  NumericalComparison,
  IntegratedSnapshot,
  IntegratedZoneStats,
  IntegratedReport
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

import {
  estimateTrafficParams,
  estimateHospitalParams,
  estimateCouplingParams,
  solveIntegratedRK4,
  compositeIndex,
  getLevel,
  getLevelColor,
  dominantThreat,
  generateIntegratedRecommendations
} from '@/models/integratedModel'

import { generateAutoReport } from '@/models/reportGenerator'

// ─── Zonas predefinidas de Apizaco / Tlaxcala ───────────────────────────────
const DEFAULT_ZONES: Zone[] = [
  {
    id: 0,
    name: 'Centro de Apizaco',
    lat: 19.4126, lng: -98.1389,
    R0: 0.72, T0: 0.65, H0: 0.45,
    areaKm2: 0.8,
    incidents: [{ t: 2, I: 0.6 }, { t: 10, I: 0.4 }]
  },
  {
    id: 1,
    name: 'Col. San Miguel',
    lat: 19.4180, lng: -98.1350,
    R0: 0.30, T0: 0.25, H0: 0.20,
    areaKm2: 1.2,
    incidents: [{ t: 5, I: 0.3 }]
  },
  {
    id: 2,
    name: 'Mercado Municipal',
    lat: 19.4095, lng: -98.1420,
    R0: 0.85, T0: 0.80, H0: 0.55,
    areaKm2: 0.4,
    incidents: [{ t: 0, I: 0.9 }, { t: 8, I: 0.5 }]
  },
  {
    id: 3,
    name: 'Blvd. Independencia',
    lat: 19.4050, lng: -98.1300,
    R0: 0.45, T0: 0.70, H0: 0.30,
    areaKm2: 2.1,
    incidents: [{ t: 15, I: 0.35 }]
  },
  {
    id: 4,
    name: 'Zona Industrial',
    lat: 19.4200, lng: -98.1450,
    R0: 0.25, T0: 0.55, H0: 0.15,
    areaKm2: 5.0,
    incidents: []
  },
  {
    id: 5,
    name: 'Col. Santa Cruz',
    lat: 19.4010, lng: -98.1250,
    R0: 0.60, T0: 0.35, H0: 0.40,
    areaKm2: 1.5,
    incidents: [{ t: 3, I: 0.5 }]
  }
]

export function useSimulation() {
  // ─── Estado reactivo ──────────────────────────────────────────────────────
  const zones = ref<Zone[]>(DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] })))
  const selectedZoneId = ref<number>(2)
  const method = ref<'analytic' | 'euler' | 'rk4' | 'compare'>('analytic')
  const historicalData = ref<Map<number, { t: number; R: number }[]>>(new Map())

  const params = ref<SimulationParams>({
    beta: 0.05,
    alpha: 0.4,
    tMax: 24,
    stepH: 0.1,
    autoParams: true
  })

  // ─── Parámetros automáticos por zona ──────────────────────────────────────

  const autoBetas = computed<number[]>(() =>
    zones.value.map(zone => {
      if (!params.value.autoParams) return params.value.beta
      const history = historicalData.value.get(zone.id) ?? []
      if (history.length >= 3) return estimateParameters(history).beta
      return autoBetaForZone(zone).beta
    })
  )

  const effectiveBeta = computed<number>(() => {
    const idx = zones.value.findIndex(z => z.id === selectedZoneId.value)
    return idx >= 0 ? autoBetas.value[idx] : params.value.beta
  })

  const weightMatrix = computed<number[][]>(() =>
    buildWeightMatrix(zones.value, 0.5)
  )

  // ─── Zona seleccionada ────────────────────────────────────────────────────

  const selectedZone = computed<Zone>(
    () => zones.value.find(z => z.id === selectedZoneId.value) ?? zones.value[0]
  )

  // ─── Simulación zona individual (riesgo) ──────────────────────────────────

  const simulationData = computed<SimulationResult[]>(() => {
    const beta = effectiveBeta.value
    const zone = selectedZone.value
    if (method.value === 'rk4') return solveRK4(zone, params.value.tMax, beta, params.value.stepH)
    return solveEuler(zone, params.value.tMax, beta, params.value.stepH)
  })

  const fullComparison = computed<NumericalComparison[]>(() =>
    compareMethodsFull(selectedZone.value, effectiveBeta.value, params.value.tMax, params.value.stepH)
  )

  const methodErrors = computed(() => errorStats(fullComparison.value))

  const zoneStats = computed<ZoneStats>(() => {
    const beta = effectiveBeta.value
    const zone = selectedZone.value
    const { r2 } = autoBetaForZone(zone)
    const R = solveAnalytic(zone, params.value.tMax, beta)

    const eulerData = solveEuler(zone, params.value.tMax, beta, params.value.stepH)
    const eulerLast = eulerData[eulerData.length - 1]?.euler ?? R
    const eulerError = R > 0.001 ? Math.abs(R - eulerLast) / R * 100 : 0

    const rk4Data = solveRK4(zone, params.value.tMax, beta, params.value.stepH)
    const rk4Last = rk4Data[rk4Data.length - 1]?.euler ?? R
    const rk4Error = R > 0.001 ? Math.abs(R - rk4Last) / R * 100 : 0

    return {
      currentRisk: R,
      riskLevel: getRiskLevel(R),
      riskLabel: getRiskLabel(R),
      eulerError,
      rk4Error,
      R0_value: zone.R0,
      autoBeta: beta,
      modelFitR2: r2,
      halfLifeHours: Math.LN2 / beta
    }
  })

  const comparisonTable = computed(() =>
    buildComparisonTable(selectedZone.value, effectiveBeta.value, params.value.tMax)
  )

  // ─── Riesgo de todas las zonas ────────────────────────────────────────────

  const allZonesRisk = computed(() =>
    zones.value.map((z, idx) => ({
      ...z,
      currentRisk: solveAnalytic(z, params.value.tMax, autoBetas.value[idx]),
      color: getRiskColor(solveAnalytic(z, params.value.tMax, autoBetas.value[idx]))
    }))
  )

  const systemSimulation = computed<SystemSnapshot[]>(() =>
    solveSystemRK4(zones.value, autoBetas.value, params.value.alpha, weightMatrix.value, params.value.tMax, 0.5)
  )

  const systemCurrentState = computed(() => {
    const snaps = systemSimulation.value
    return snaps.length > 0 ? snaps[snaps.length - 1] : null
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // NUEVO — SISTEMA INTEGRADO T-H-R
  // ═══════════════════════════════════════════════════════════════════════════

  /** Parámetros automáticos por zona para el sistema integrado */
  const integratedParams = computed(() =>
    zones.value.map(zone => ({
      traffic: estimateTrafficParams(zone),
      hospital: estimateHospitalParams(zone),
      coupling: estimateCouplingParams(zone)
    }))
  )

  /**
   * Simulación integrada T-H-R para la zona seleccionada.
   * Resuelve el sistema acoplado con RK4 y también calcula la solución
   * analítica de Laplace para T(t) con fines comparativos.
   */
  const integratedSimulation = computed<IntegratedSnapshot[]>(() => {
    const idx = zones.value.findIndex(z => z.id === selectedZoneId.value)
    if (idx < 0) return []
    const p = integratedParams.value[idx]
    return solveIntegratedRK4(
      selectedZone.value,
      p.traffic,
      p.hospital,
      p.coupling,
      autoBetas.value[idx],
      params.value.tMax,
      params.value.stepH
    )
  })

  /** Estado actual del sistema integrado para la zona seleccionada */
  const integratedCurrent = computed<IntegratedSnapshot | null>(() => {
    const snaps = integratedSimulation.value
    return snaps.length > 0 ? snaps[snaps.length - 1] : null
  })

  /** Error Laplace vs RK4 para T(t) — comparación analítica vs numérica */
  const trafficAnalyticError = computed<{ mean: number; max: number }>(() => {
    const snaps = integratedSimulation.value.filter(s => s.T_error !== undefined)
    if (snaps.length === 0) return { mean: 0, max: 0 }
    const errors = snaps.map(s => s.T_error ?? 0)
    return {
      mean: errors.reduce((a, b) => a + b, 0) / errors.length,
      max: Math.max(...errors)
    }
  })

  /** Estadísticas integradas para TODAS las zonas */
  const allZonesIntegrated = computed<IntegratedZoneStats[]>(() =>
    zones.value.map((zone, idx) => {
      const p = integratedParams.value[idx]
      const beta = autoBetas.value[idx]
      const snaps = solveIntegratedRK4(zone, p.traffic, p.hospital, p.coupling, beta, params.value.tMax, 0.5)
      const last = snaps.length > 0 ? snaps[snaps.length - 1] : { T: 0, H: 0, R: 0 }

      const T = last.T
      const H = last.H
      const R = last.R

      // Hora de pico de tráfico: t donde T es máximo
      let peakT = 0, maxT = 0
      for (const s of snaps) {
        if (s.T > maxT) { maxT = s.T; peakT = s.t % 24 }
      }

      return {
        zoneId: zone.id,
        zoneName: zone.name,
        trafficNow: T,
        hospitalNow: H,
        riskNow: R,
        trafficLevel: getLevel(T),
        hospitalLevel: getLevel(H),
        riskLevel: getLevel(R),
        dominantThreat: dominantThreat(T, H, R),
        compositeIndex: compositeIndex(T, H, R),
        peakTrafficHour: Math.round(peakT)
      }
    })
  )

  /** Reporte integrado automático */
  const integratedReport = computed<IntegratedReport>(() => {
    const zones_stats = allZonesIntegrated.value
    const sysIdx = Math.round(
      zones_stats.reduce((s, z) => s + z.compositeIndex, 0) / zones_stats.length
    )

    const worst = [...zones_stats].sort((a, b) => b.compositeIndex - a.compositeIndex)[0] ?? null

    const recs: string[] = []
    for (const z of zones_stats) {
      recs.push(...generateIntegratedRecommendations(z.trafficNow, z.hospitalNow, z.riskNow, z.zoneName))
    }
    const uniqueRecs = [...new Set(recs)].slice(0, 8)
    if (uniqueRecs.length === 0) uniqueRecs.push('✅ Sistema urbano integrado en equilibrio')

    return {
      timestamp: new Date(),
      zones: zones_stats,
      systemCompositeIndex: sysIdx,
      worstZone: worst,
      trafficAlert: zones_stats.some(z => z.trafficLevel === 'high'),
      hospitalAlert: zones_stats.some(z => z.hospitalLevel === 'high'),
      crimeAlert: zones_stats.some(z => z.riskLevel === 'high'),
      recommendations: uniqueRecs
    }
  })

  // ─── Predicciones y reporte de riesgo ────────────────────────────────────

  const predictions = computed<ZonePrediction[]>(() =>
    generatePredictions(zones.value, historicalData.value)
  )

  const selectedPrediction = computed<ZonePrediction | undefined>(() =>
    predictions.value.find(p => p.zoneId === selectedZoneId.value)
  )

  const autoReport = computed<AutoReport>(() =>
    generateAutoReport(predictions.value)
  )

  const zonesByRisk = computed(() =>
    [...predictions.value].sort((a, b) => b.currentRisk - a.currentRisk)
  )

  // ─── Acciones ─────────────────────────────────────────────────────────────

  function selectZone(id: number) { selectedZoneId.value = id }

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

  function recordObservation(zoneId: number, t: number, R: number) {
    if (!historicalData.value.has(zoneId)) historicalData.value.set(zoneId, [])
    historicalData.value.get(zoneId)!.push({ t, R: Math.min(Math.max(R, 0), 1) })
  }

  function resetSimulation() {
    zones.value = DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] }))
    historicalData.value = new Map()
    params.value = { beta: 0.05, alpha: 0.4, tMax: 24, stepH: 0.1, autoParams: true }
    selectedZoneId.value = 2
    method.value = 'analytic'
  }

  function applyPropagation() {
    zones.value = propagateRisk(zones.value, params.value.alpha, 1)
  }

  function toggleAutoParams() {
    params.value.autoParams = !params.value.autoParams
  }

  return {
    // ── Estado ────────────────────────────────────────
    zones: readonly(zones),
    selectedZoneId,
    method,
    params,
    historicalData: readonly(historicalData),

    // ── Riesgo (sistema original) ─────────────────────
    selectedZone,
    simulationData,
    zoneStats,
    comparisonTable,
    allZonesRisk,
    effectiveBeta,
    autoBetas: readonly(autoBetas),
    fullComparison,
    methodErrors,
    systemSimulation,
    systemCurrentState,
    weightMatrix: readonly(weightMatrix),
    predictions,
    selectedPrediction,
    autoReport,
    zonesByRisk,

    // ── Sistema integrado T-H-R (NUEVO) ───────────────
    integratedParams: readonly(integratedParams),
    integratedSimulation,
    integratedCurrent,
    trafficAnalyticError,
    allZonesIntegrated,
    integratedReport,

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