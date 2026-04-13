// src/composables/useUrbanAnalysis.ts
// Reemplaza useSimulation.ts
// NO exporta: beta, R0, solveAnalytic, rk4, euler, laplace, EDO, nada

import { computed } from 'vue'
import { getZoneStatus, getForecasts, type ZoneStatus, type Forecast } from '@/services/RiskService'
import { generateAutoReport } from '@/engine/reportGenerator'
// ... otros imports internos

export function useUrbanAnalysis() {
  // Toda la complejidad matemática ocurre AQUÍ, internamente
  // Lo que se expone al exterior solo usa lenguaje de negocio

  const zoneStatuses = computed<ZoneStatus[]>(() =>
    zones.value.map((zone, i) => getZoneStatus(zone, params.tMax, autoBetas[i]))
  )

  const selectedZoneForecasts = computed<Forecast[]>(() =>
    getForecasts(selectedZone.value, effectiveBeta.value)
  )

  const activeAlerts = computed(() =>
    zoneStatuses.value
      .filter(z => z.level === 'high' || z.level === 'critical')
      .map(z => ({
        zoneId: z.zoneId,
        zoneName: z.zoneName,
        message: `${z.zoneName} requiere atención inmediata`,
        severity: z.level,
        trend: z.trendLabel
      }))
  )

  const systemHealthScore = computed(() => {
    // Internamente usa el índice compuesto matemático
    // Externamente expone 0-100 como "índice de seguridad urbana"
    const raw = allZonesIntegrated.value.reduce((s, z) => s + z.compositeIndex, 0)
    return Math.round(100 - raw / allZonesIntegrated.value.length)
  })

  return {
    // Solo lenguaje de negocio en los exports
    zoneStatuses,
    selectedZoneForecasts,
    activeAlerts,
    systemHealthScore,
    // Acciones también en lenguaje natural
    selectZone,
    reportIncident,      // reemplaza addIncident
    refreshAnalysis,     // reemplaza resetSimulation
    setTimeHorizon,      // reemplaza params.tMax directamente
  }
}