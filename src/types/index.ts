// ─── Interfaces del sistema base ──────────────────────────────────────────────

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
  areaKm2?: number
  // ── Nuevas propiedades para tráfico y hospital ──
  T0?: number          // congestión vehicular inicial (0–1)
  H0?: number          // saturación hospitalaria inicial (0–1)
}

export interface SimulationResult {
  t: number
  analytic: number
  euler: number
  error: number
}

export interface SimulationParams {
  beta: number
  alpha: number
  tMax: number
  stepH: number
  autoParams: boolean
}

export interface ZoneStats {
  currentRisk: number
  riskLevel: 'low' | 'medium' | 'high'
  riskLabel: string
  eulerError: number
  rk4Error: number
  R0_value: number
  autoBeta: number
  modelFitR2: number
  halfLifeHours: number
}

export interface ComparisonPoint {
  t: string
  analytic: number
  euler: number
  error: number
  rk4: number
  errorRK4: number
}

// ─── Comparación numérica ──────────────────────────────────────────────────

export interface NumericalComparison {
  t: number
  analytic: number
  euler: number
  rk4: number
  errorEuler: number
  errorRK4: number
}

export interface ErrorStats {
  euler: { maxError: number; meanError: number; rmse: number }
  rk4: { maxError: number; meanError: number; rmse: number }
}

// ─── Predicciones ──────────────────────────────────────────────────────────

export interface ZonePrediction {
  zoneId: number
  zoneName: string
  currentRisk: number
  risk6h: number
  risk12h: number
  risk24h: number
  risk48h: number
  trend: 'rising' | 'stable' | 'falling'
  hoursToHigh: number | null
  criticalByTomorrow: boolean
  autoEstimatedBeta: number
  modelFitR2: number
  dRdt: number
  halfLifeHours: number
  // ── Predicciones extendidas ──
  trafficNow?: number
  hospitalNow?: number
  trafficTrend?: 'rising' | 'stable' | 'falling'
  hospitalTrend?: 'rising' | 'stable' | 'falling'
}

export interface SystemSnapshot {
  t: number
  risks: number[]
}

export interface CoupledZone extends Zone {
  autoBeta: number
  prediction: ZonePrediction
}

export interface AutoReport {
  timestamp: Date
  summary: string
  riskScore: number
  criticalZones: ZonePrediction[]
  risingZones: ZonePrediction[]
  safeZones: ZonePrediction[]
  recommendations: string[]
  systemTrend: 'improving' | 'stable' | 'deteriorating'
  nextReviewIn: number
}

// ═══════════════════════════════════════════════════════════════════════════
// NUEVAS INTERFACES — SISTEMA INTEGRADO T-H-R
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Parámetros del modelo de tráfico (ecuación lineal).
 * dT/dt = -gammaT * T(t) + vehicleInput(t)
 */
export interface TrafficParams {
  gammaT: number       // tasa de disipación de tráfico [h⁻¹]  — estimada automáticamente
  T0: number           // congestión inicial (0–1)
  peakHours: number[]  // horas pico del día [7, 13, 18] por defecto
  peakMagnitude: number // magnitud de los picos (0–1)
}

/**
 * Parámetros del modelo hospitalario (ecuación de Bernoulli).
 * dH/dt = -a*H(t) + b*H²(t) + admissionRate(t)
 * (Bernoulli: no lineal, modela el efecto de saturación)
 */
export interface HospitalParams {
  a: number            // tasa de altas hospitalarias [h⁻¹]   — estimada automáticamente
  b: number            // coeficiente de saturación (no lineal) — estimada automáticamente
  H0: number           // saturación inicial (0–1)
  admissionRate: number // tasa de ingresos base [pacientes/h normalizada]
}

/**
 * Parámetros de acoplamiento entre las tres variables.
 * El acoplamiento refleja causalidades reales:
 *   • Tráfico alto → más accidentes → más ingresos hospitalarios
 *   • Saturación hospitalaria → más estrés social → más incidentes delictivos
 *   • Riesgo delictivo alto → las personas evitan zonas → menos tráfico (o más patrullaje)
 */
export interface CouplingParams {
  trafficToHospital: number   // κ₁: cuánto afecta T(t) a dH/dt
  hospitalToRisk: number      // κ₂: cuánto afecta H(t) a dR/dt
  riskToTraffic: number       // κ₃: cuánto afecta R(t) a dT/dt (retroalimentación negativa)
}

/**
 * Resultado de la simulación integrada en un instante t.
 */
export interface IntegratedSnapshot {
  t: number
  T: number            // congestión vehicular (0–1)
  H: number            // saturación hospitalaria (0–1)
  R: number            // riesgo delictivo (0–1)
  T_analytic?: number  // solución analítica de Laplace para T(t) (disponible en subsistema lineal)
  T_error?: number     // error relativo Laplace vs RK4 para T(t)
}

/**
 * Estadísticas agregadas del sistema integrado para una zona.
 */
export interface IntegratedZoneStats {
  zoneId: number
  zoneName: string
  trafficNow: number
  hospitalNow: number
  riskNow: number
  trafficLevel: 'low' | 'medium' | 'high'
  hospitalLevel: 'low' | 'medium' | 'high'
  riskLevel: 'low' | 'medium' | 'high'
  dominantThreat: 'traffic' | 'hospital' | 'crime' | 'none'
  compositeIndex: number   // índice ponderado 0–100
  peakTrafficHour: number  // hora del día con mayor tráfico estimado
}

/**
 * Reporte integrado completo.
 */
export interface IntegratedReport {
  timestamp: Date
  zones: IntegratedZoneStats[]
  systemCompositeIndex: number
  worstZone: IntegratedZoneStats | null
  trafficAlert: boolean
  hospitalAlert: boolean
  crimeAlert: boolean
  recommendations: string[]
}