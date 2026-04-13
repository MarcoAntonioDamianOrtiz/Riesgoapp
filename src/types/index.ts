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
}

export interface SimulationResult {
  t: number
  analytic: number
  euler: number
  error: number        // error relativo entre ambos métodos
}

export interface SimulationParams {
  beta: number         // coeficiente de disipación (β)
  alpha: number        // coeficiente de propagación espacial (α)
  tMax: number         // tiempo máximo de simulación (horas)
  stepH: number        // paso de Euler h
}

export interface ZoneStats {
  currentRisk: number
  riskLevel: 'low' | 'medium' | 'high'
  riskLabel: string
  eulerError: number
  R0_value: number
}

export interface ComparisonPoint {
  t: string
  analytic: number
  euler: number
  error: number
}
