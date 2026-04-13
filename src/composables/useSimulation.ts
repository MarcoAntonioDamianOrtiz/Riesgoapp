/**
 * useSimulation.ts — Composable central de Vue 3
 * Gestiona el estado reactivo y la lógica de la simulación.
 */

import { ref, computed, readonly } from 'vue'
import type { Zone, SimulationParams, SimulationResult, ZoneStats } from '@/types'
import {
  solveAnalytic,
  solveEuler,
  buildComparisonTable,
  propagateRisk,
  getRiskLevel,
  getRiskLabel,
  getRiskColor
} from '@/models/riskModel'

// ─── Zonas predefinidas de Apizaco / Tlaxcala ───────────────────────────────
const DEFAULT_ZONES: Zone[] = [
  {
    id: 0,
    name: 'Centro de Apizaco',
    lat: 19.4126,
    lng: -98.1389,
    R0: 0.72,
    incidents: [{ t: 2, I: 0.6 }, { t: 10, I: 0.4 }]
  },
  {
    id: 1,
    name: 'Col. San Miguel',
    lat: 19.4180,
    lng: -98.1350,
    R0: 0.30,
    incidents: [{ t: 5, I: 0.3 }]
  },
  {
    id: 2,
    name: 'Mercado Municipal',
    lat: 19.4095,
    lng: -98.1420,
    R0: 0.85,
    incidents: [{ t: 0, I: 0.9 }, { t: 8, I: 0.5 }]
  },
  {
    id: 3,
    name: 'Blvd. Independencia',
    lat: 19.4050,
    lng: -98.1300,
    R0: 0.45,
    incidents: [{ t: 15, I: 0.35 }]
  },
  {
    id: 4,
    name: 'Zona Industrial',
    lat: 19.4200,
    lng: -98.1450,
    R0: 0.25,
    incidents: []
  },
  {
    id: 5,
    name: 'Col. Santa Cruz',
    lat: 19.4010,
    lng: -98.1250,
    R0: 0.60,
    incidents: [{ t: 3, I: 0.5 }]
  }
]

export function useSimulation() {
  // ─── Estado reactivo ──────────────────────────────────────────────────────
  const zones = ref<Zone[]>(DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] })))
  const selectedZoneId = ref<number>(2)
  const method = ref<'analytic' | 'euler' | 'compare'>('analytic')

  const params = ref<SimulationParams>({
    beta: 0.05,
    alpha: 0.4,
    tMax: 24,
    stepH: 0.1
  })

  // ─── Computed ─────────────────────────────────────────────────────────────
  const selectedZone = computed(
    () => zones.value.find(z => z.id === selectedZoneId.value) ?? zones.value[0]
  )

  const simulationData = computed<SimulationResult[]>(() => {
    return solveEuler(
      selectedZone.value,
      params.value.tMax,
      params.value.beta,
      params.value.stepH
    )
  })

  const zoneStats = computed<ZoneStats>(() => {
    const R = solveAnalytic(selectedZone.value, params.value.tMax, params.value.beta)
    const eulerData = simulationData.value
    const eulerLast = eulerData[eulerData.length - 1]?.euler ?? R
    const eulerError = R > 0.001 ? Math.abs(R - eulerLast) / R * 100 : 0

    return {
      currentRisk: R,
      riskLevel: getRiskLevel(R),
      riskLabel: getRiskLabel(R),
      eulerError,
      R0_value: selectedZone.value.R0
    }
  })

  const comparisonTable = computed(() =>
    buildComparisonTable(selectedZone.value, params.value.beta, params.value.tMax)
  )

  const allZonesRisk = computed(() =>
    zones.value.map(z => ({
      ...z,
      currentRisk: solveAnalytic(z, params.value.tMax, params.value.beta),
      color: getRiskColor(solveAnalytic(z, params.value.tMax, params.value.beta))
    }))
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

  function resetSimulation() {
    zones.value = DEFAULT_ZONES.map(z => ({ ...z, incidents: [...z.incidents] }))
    params.value = { beta: 0.05, alpha: 0.4, tMax: 24, stepH: 0.1 }
    selectedZoneId.value = 2
    method.value = 'analytic'
  }

  function applyPropagation() {
    zones.value = propagateRisk(zones.value, params.value.alpha, 1)
  }

  return {
    // Estado
    zones: readonly(zones),
    selectedZoneId,
    method,
    params,
    // Computed
    selectedZone,
    simulationData,
    zoneStats,
    comparisonTable,
    allZonesRisk,
    // Acciones
    selectZone,
    addIncident,
    resetSimulation,
    applyPropagation
  }
}
