// ─── Interfaces principales del sistema ───────────────────────────────────────

export interface Incident {
  t: number      // hora en que ocurrió el incidente
  I: number      // magnitud (0 a 1)
}

export interface Zone {
  id: number
  name: string
  lat: number
  lng: number
  R0: number           // riesgo inicial (condición inicial)
  incidents: Incident[]
  color?: string
  areaKm2?: number     // área de la zona en km² (opcional, para densidad)
}

export interface SimulationResult {
  t: number
  analytic: number
  euler: number
  error: number        // error relativo entre solución analítica y numérica
}

export interface SimulationParams {
  beta: number         // coeficiente de disipación (β) — ahora calculado automáticamente
  alpha: number        // coeficiente de propagación espacial (α)
  tMax: number         // tiempo máximo de simulación (horas)
  stepH: number        // paso numérico h
  autoParams: boolean  // true = estimar β automáticamente; false = manual
}

export interface ZoneStats {
  currentRisk: number
  riskLevel: 'low' | 'medium' | 'high'
  riskLabel: string
  eulerError: number
  rk4Error: number
  R0_value: number
  autoBeta: number     // β estimado automáticamente
  modelFitR2: number   // calidad del ajuste R²
  halfLifeHours: number
}

export interface ComparisonPoint {
  t: string
  analytic: number
  euler: number
  error: number
  rk4: number          // RK4 añadido
  errorRK4: number
}

// ─── Nuevas interfaces para el sistema avanzado ────────────────────────────

export interface NumericalComparison {
  t: number
  analytic: number
  euler: number
  rk4: number
  errorEuler: number   // error relativo % respecto a analítica
  errorRK4: number
}

export interface ErrorStats {
  euler: { maxError: number; meanError: number; rmse: number }
  rk4:   { maxError: number; meanError: number; rmse: number }
}

export interface ZonePrediction {
  zoneId: number
  zoneName: string
  currentRisk: number
  risk6h: number
  risk12h: number
  risk24h: number
  risk48h: number
  trend: 'rising' | 'stable' | 'falling'
  hoursToHigh: number | null    // horas hasta R > 0.66, null si no ocurre en 72h
  criticalByTomorrow: boolean
  autoEstimatedBeta: number
  modelFitR2: number
  dRdt: number                  // velocidad de cambio instantánea dR/dt
  halfLifeHours: number         // vida media del riesgo en esta zona
}

export interface SystemSnapshot {
  t: number
  risks: number[]    // R[j] para cada zona j en el instante t
}

export interface CoupledZone extends Zone {
  autoBeta: number
  prediction: ZonePrediction
}

export interface AutoReport {
  timestamp: Date
  summary: string
  riskScore: number            // índice global 0–100
  criticalZones: ZonePrediction[]
  risingZones: ZonePrediction[]
  safeZones: ZonePrediction[]
  recommendations: string[]
  systemTrend: 'improving' | 'stable' | 'deteriorating'
  nextReviewIn: number         // horas hasta próxima revisión recomendada
}