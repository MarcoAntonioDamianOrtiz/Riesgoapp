/**
 * riskModel.ts — Modelo matemático de propagación de riesgo urbano
 * VERSION 2 — Sistema acoplado con estimación automática de parámetros
 *
 * ── Modelo base ──────────────────────────────────────────────────────────────
 * Ecuación diferencial por zona j:
 *   dRⱼ/dt = −βⱼ·Rⱼ(t) + Iⱼ(t) + α·Σₖ wⱼₖ·Rₖ(t)
 *
 * Solución analítica (Laplace) — zona independiente:
 *   R(t) = R₀·e^(−βt) + Σᵢ Iᵢ·e^(−β(t−tᵢ))·u(t−tᵢ)
 *
 * Métodos numéricos:
 *   Euler:  Rₙ₊₁ = Rₙ + h·f(tₙ, Rₙ)                          O(h)
 *   RK4:    Rₙ₊₁ = Rₙ + (h/6)·(k1 + 2k2 + 2k3 + k4)         O(h⁴)
 */

import type {
  Zone,
  SimulationResult,
  ComparisonPoint,
  NumericalComparison,
  ErrorStats,
  ZonePrediction,
  SystemSnapshot,
  CoupledZone
} from '@/types'

// ═══════════════════════════════════════════════════════════════════════════
// 1. ESTIMACIÓN AUTOMÁTICA DE PARÁMETROS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Estima β y R₀ desde observaciones históricas usando regresión lineal.
 * Transforma: ln(R) = ln(R₀) − β·t  →  sistema lineal resoluble.
 *
 * @param observations  Array de {t, R} mediciones históricas
 * @returns             {beta, R0, r2} — parámetros + calidad del ajuste
 */
export function estimateParameters(
  observations: { t: number; R: number }[]
): { beta: number; R0: number; r2: number } {
  const valid = observations.filter(o => o.R > 0.001)
  if (valid.length < 2) return { beta: betaFromHalfLife(24), R0: 0.5, r2: 0 }

  const n = valid.length
  const xs = valid.map(o => o.t)
  const ys = valid.map(o => Math.log(o.R))

  const xMean = xs.reduce((a, b) => a + b, 0) / n
  const yMean = ys.reduce((a, b) => a + b, 0) / n

  const Sxx = xs.reduce((acc, x) => acc + (x - xMean) ** 2, 0)
  const Sxy = xs.reduce((acc, x, i) => acc + (x - xMean) * (ys[i] - yMean), 0)

  if (Math.abs(Sxx) < 1e-10) return { beta: betaFromHalfLife(24), R0: valid[0].R, r2: 0 }

  const slope     = Sxy / Sxx
  const intercept = yMean - slope * xMean

  const beta = Math.max(-slope, 0.001)
  const R0   = Math.min(Math.max(Math.exp(intercept), 0), 1)

  // Coeficiente de determinación R²
  const SStot = ys.reduce((acc, y) => acc + (y - yMean) ** 2, 0)
  const SSres = ys.reduce((acc, y, i) => acc + (y - (intercept + slope * xs[i])) ** 2, 0)
  const r2    = SStot > 0 ? Math.max(0, 1 - SSres / SStot) : 0

  return { beta, R0, r2 }
}

/**
 * Calcula β desde la vida media del riesgo.
 * Principio: R(t½) = R₀/2 → β = ln(2) / t½
 *
 * Valores de referencia:
 *   t½ = 6h  → β ≈ 0.116  (zonas comerciales muy activas)
 *   t½ = 12h → β ≈ 0.058  (zonas residenciales)
 *   t½ = 24h → β ≈ 0.029  (zonas industriales tranquilas)
 */
export function betaFromHalfLife(halfLifeHours: number): number {
  return Math.LN2 / Math.max(halfLifeHours, 0.1)
}

/**
 * Calcula R₀ desde densidad de incidentes recientes.
 * Normaliza respecto a un valor de referencia máximo.
 */
export function R0FromIncidentDensity(
  incidentsLast30d: number,
  areaKm2: number,
  maxDensityRef: number = 50
): number {
  const density = incidentsLast30d / Math.max(areaKm2, 0.01)
  return Math.min(density / maxDensityRef, 1)
}

/**
 * Estima β automáticamente desde los incidentes de una zona.
 * Si hay suficientes datos, usa regresión. Si no, usa prior bayesiano
 * basado en la intensidad media de incidentes.
 */
export function autoBetaForZone(zone: Zone): { beta: number; r2: number } {
  if (zone.incidents.length >= 3) {
    // Usar incidentes como observaciones "inversas": el riesgo cae entre incidentes
    const sortedInc = [...zone.incidents].sort((a, b) => a.t - b.t)
    const observations: { t: number; R: number }[] = []

    // Punto inicial
    observations.push({ t: 0, R: zone.R0 })

    // Entre cada par de incidentes consecutivos, el riesgo debería caer
    for (let i = 0; i < sortedInc.length - 1; i++) {
      const dt = sortedInc[i + 1].t - sortedInc[i].t
      if (dt > 1) {
        // Estimar R entre incidentes como promedio ponderado
        const Rafter = zone.R0 * Math.exp(-0.05 * sortedInc[i].t) + sortedInc[i].I
        observations.push({ t: sortedInc[i].t + dt / 2, R: Math.min(Rafter * 0.8, 1) })
      }
    }

    if (observations.length >= 2) {
      return estimateParameters(observations)
    }
  }

  // Prior: vida media basada en cantidad de incidentes
  // Pocas incidentes → zona estable → β pequeño (memoria larga)
  // Muchas incidentes → zona dinámica → β grande (responde rápido)
  const incidentRate = zone.incidents.length / 24  // incidentes por hora típico
  const halfLife     = incidentRate > 0.5 ? 6 : incidentRate > 0.2 ? 12 : 24
  return { beta: betaFromHalfLife(halfLife), r2: 0 }
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. SOLUCIÓN ANALÍTICA — TRANSFORMADA DE LAPLACE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Resuelve R(t) exactamente para una zona independiente.
 *
 * Derivación:
 *   L{dR/dt} = s·R(s) − R₀ = −β·R(s) + I(s)
 *   R(s) = R₀/(s+β) + I(s)/(s+β)
 *   R(t) = R₀·e^(−βt) + Σᵢ Iᵢ·e^(−β(t−tᵢ))·u(t−tᵢ)
 */
export function solveAnalytic(zone: Zone, t: number, beta: number): number {
  // Respuesta libre: decaimiento exponencial de condición inicial
  let R = zone.R0 * Math.exp(-beta * t)

  // Respuesta forzada: superposición de respuestas al impulso (antitransformada)
  for (const inc of zone.incidents) {
    if (t >= inc.t) {
      R += inc.I * Math.exp(-beta * (t - inc.t))
    }
  }

  return Math.min(Math.max(R, 0), 1)
}

/**
 * Solución analítica acoplada para DOS zonas (derivada completa de Laplace).
 *
 * Sistema:
 *   dR₁/dt = −β₁R₁ + I₁(t)
 *   dR₂/dt = −β₂R₂ + α·w₁₂·R₁ + I₂(t)
 *
 * Laplace zona 2:
 *   R₂(s) = R₂₀/(s+β₂) + I₂(s)/(s+β₂) + α·w₁₂·R₁(s)/(s+β₂)
 *
 * Término cruzado (fracciones parciales, β₁≠β₂):
 *   1/[(s+β₁)(s+β₂)] → [e^(−β₁t) − e^(−β₂t)] / (β₂−β₁)
 */
export function solveAnalyticCoupled(
  zone1: Zone,
  zone2: Zone,
  beta1: number,
  beta2: number,
  alpha: number,
  w12: number,
  t: number
): { R1: number; R2: number } {
  const R1 = solveAnalytic(zone1, t, beta1)

  // Término base zona 2
  let R2 = zone2.R0 * Math.exp(-beta2 * t)

  // Incidentes propios de zona 2
  for (const inc of zone2.incidents) {
    if (t >= inc.t) {
      R2 += inc.I * Math.exp(-beta2 * (t - inc.t))
    }
  }

  const dBeta = beta2 - beta1

  // Influencia de condición inicial zona 1 sobre zona 2
  if (Math.abs(dBeta) > 0.001) {
    R2 += (alpha * w12 * zone1.R0 *
      (Math.exp(-beta1 * t) - Math.exp(-beta2 * t))) / dBeta
  } else {
    // Caso límite β₁ → β₂: L'Hôpital → t·e^(−βt)
    R2 += alpha * w12 * zone1.R0 * t * Math.exp(-beta1 * t)
  }

  // Influencia de incidentes de zona 1 sobre zona 2
  for (const inc of zone1.incidents) {
    if (t >= inc.t) {
      const dt = t - inc.t
      if (Math.abs(dBeta) > 0.001) {
        R2 += (alpha * w12 * inc.I *
          (Math.exp(-beta1 * dt) - Math.exp(-beta2 * dt))) / dBeta
      } else {
        R2 += alpha * w12 * inc.I * dt * Math.exp(-beta1 * dt)
      }
    }
  }

  return {
    R1: Math.min(Math.max(R1, 0), 1),
    R2: Math.min(Math.max(R2, 0), 1)
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. MÉTODOS NUMÉRICOS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Euler explícito — zona individual.
 * Error O(h) por paso. Estable si h < 2/β.
 */
export function solveEuler(
  zone: Zone,
  tEnd: number,
  beta: number,
  h: number = 0.1
): SimulationResult[] {
  const results: SimulationResult[] = []
  let R_euler = zone.R0
  let t = 0

  while (t <= tEnd + h / 2) {
    // Forzamiento discretizado en ventana [t, t+h)
    let I = 0
    for (const inc of zone.incidents) {
      if (t >= inc.t && t < inc.t + h) {
        I = inc.I / h
      }
    }

    const R_analytic = solveAnalytic(zone, t, beta)
    const error = R_analytic > 0.001
      ? Math.abs(R_analytic - R_euler) / R_analytic
      : 0

    if (Math.abs(t - Math.round(t)) < h / 2) {
      results.push({
        t: Math.round(t * 10) / 10,
        analytic: Math.min(Math.max(R_analytic, 0), 1),
        euler: Math.min(Math.max(R_euler, 0), 1),
        error
      })
    }

    R_euler = R_euler + h * (-beta * R_euler + I)
    t = Math.round((t + h) * 1000) / 1000
  }

  return results
}

/**
 * Runge-Kutta 4 — zona individual.
 * Error O(h⁴) por paso. 4× evaluaciones de f, mucho más preciso.
 *
 * k1 = f(tₙ,       Rₙ)
 * k2 = f(tₙ+h/2,   Rₙ+h/2·k1)
 * k3 = f(tₙ+h/2,   Rₙ+h/2·k2)
 * k4 = f(tₙ+h,     Rₙ+h·k3)
 * Rₙ₊₁ = Rₙ + (h/6)·(k1+2k2+2k3+k4)
 */
export function solveRK4(
  zone: Zone,
  tEnd: number,
  beta: number,
  h: number = 0.1
): SimulationResult[] {
  const results: SimulationResult[] = []
  let R_rk4 = zone.R0
  let t = 0

  function f(t: number, R: number): number {
    let I = 0
    for (const inc of zone.incidents) {
      if (t >= inc.t && t < inc.t + h) I = inc.I / h
    }
    return -beta * R + I
  }

  while (t <= tEnd + h / 2) {
    const R_analytic = solveAnalytic(zone, t, beta)
    const error = R_analytic > 0.001
      ? Math.abs(R_analytic - R_rk4) / R_analytic
      : 0

    if (Math.abs(t - Math.round(t)) < h / 2) {
      results.push({
        t: Math.round(t * 10) / 10,
        analytic: Math.min(Math.max(R_analytic, 0), 1),
        euler: Math.min(Math.max(R_rk4, 0), 1), // reutilizamos campo "euler" para RK4
        error
      })
    }

    const k1 = f(t,       R_rk4)
    const k2 = f(t + h/2, R_rk4 + h/2 * k1)
    const k3 = f(t + h/2, R_rk4 + h/2 * k2)
    const k4 = f(t + h,   R_rk4 + h   * k3)

    R_rk4 = Math.min(Math.max(R_rk4 + (h / 6) * (k1 + 2*k2 + 2*k3 + k4), 0), 1)
    t = Math.round((t + h) * 1000) / 1000
  }

  return results
}

/**
 * Comparación completa: Analítica vs Euler vs RK4 con métricas de error.
 */
export function compareMethodsFull(
  zone: Zone,
  beta: number,
  tEnd: number,
  h: number = 0.1
): NumericalComparison[] {
  const results: NumericalComparison[] = []
  let rEuler = zone.R0
  let rRK4   = zone.R0
  let t = 0

  function f(t: number, R: number): number {
    let I = 0
    for (const inc of zone.incidents) {
      if (t >= inc.t && t < inc.t + h) I = inc.I / h
    }
    return -beta * R + I
  }

  while (t <= tEnd + h / 2) {
    const analytic = solveAnalytic(zone, t, beta)

    const errEuler = analytic > 0.001
      ? Math.abs(analytic - rEuler) / analytic * 100 : 0
    const errRK4 = analytic > 0.001
      ? Math.abs(analytic - rRK4) / analytic * 100 : 0

    if (Math.abs(t - Math.round(t)) < h / 2) {
      results.push({
        t: Math.round(t * 10) / 10,
        analytic,
        euler: Math.min(Math.max(rEuler, 0), 1),
        rk4:   Math.min(Math.max(rRK4, 0), 1),
        errorEuler: errEuler,
        errorRK4:   errRK4
      })
    }

    // Avanzar Euler
    rEuler = Math.min(Math.max(rEuler + h * f(t, rEuler), 0), 1)

    // Avanzar RK4
    const k1 = f(t,       rRK4)
    const k2 = f(t + h/2, rRK4 + h/2 * k1)
    const k3 = f(t + h/2, rRK4 + h/2 * k2)
    const k4 = f(t + h,   rRK4 + h   * k3)
    rRK4 = Math.min(Math.max(rRK4 + (h/6)*(k1+2*k2+2*k3+k4), 0), 1)

    t = Math.round((t + h) * 1000) / 1000
  }

  return results
}

/**
 * Estadísticas de error global para comparación de métodos.
 */
export function errorStats(comparison: NumericalComparison[]): ErrorStats {
  const eulerErrors = comparison.map(r => r.errorEuler)
  const rk4Errors   = comparison.map(r => r.errorRK4)

  function stats(errs: number[]) {
    const max  = Math.max(...errs)
    const mean = errs.reduce((a, b) => a + b, 0) / errs.length
    const rmse = Math.sqrt(errs.reduce((a, b) => a + b**2, 0) / errs.length)
    return { maxError: max, meanError: mean, rmse }
  }

  return { euler: stats(eulerErrors), rk4: stats(rk4Errors) }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. SISTEMA ACOPLADO — RK4 MULTIVARIABLE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Construye la matriz de pesos geográficos wⱼₖ.
 * Kernel gaussiano sobre distancia real en km.
 * wⱼₖ → 1 si zonas muy cercanas, → 0 si están lejos
 *
 * σ ≈ 2km (ajustable mediante el parámetro k)
 */
export function buildWeightMatrix(zones: Zone[], k: number = 0.5): number[][] {
  return zones.map(zi =>
    zones.map(zj => {
      if (zi.id === zj.id) return 0
      const dlat = zi.lat - zj.lat
      const dlng = zi.lng - zj.lng
      const distKm = Math.sqrt(dlat**2 + dlng**2) * 111
      return Math.exp(-distKm * k)
    })
  )
}

/**
 * Sistema acoplado resuelto con RK4 multivariable.
 *
 * Sistema completo:
 *   dRⱼ/dt = −βⱼ·Rⱼ + Iⱼ(t) + α·Σₖ wⱼₖ·Rₖ    ∀j ∈ zonas
 *
 * RK4 vectorial: k₁,k₂,k₃,k₄ son vectores de dimensión n_zonas
 */
export function solveSystemRK4(
  zones: Zone[],
  betas: number[],
  alpha: number,
  weights: number[][],
  tEnd: number,
  h: number = 0.5
): SystemSnapshot[] {
  const n = zones.length
  const results: SystemSnapshot[] = []
  let R = zones.map(z => z.R0)
  let t = 0

  // f(t, R) vectorial — derivadas del sistema acoplado
  function derivatives(t: number, R: number[]): number[] {
    return R.map((Rj, j) => {
      // Forzamiento en zona j
      let Ij = 0
      for (const inc of zones[j].incidents) {
        if (t >= inc.t && t < inc.t + h) Ij += inc.I / h
      }

      // Propagación espacial desde todas las otras zonas
      const propagation = R.reduce((sum, Rk, k) =>
        k === j ? sum : sum + weights[j][k] * Rk, 0)

      return -betas[j] * Rj + Ij + alpha * propagation
    })
  }

  while (t <= tEnd + h / 2) {
    results.push({
      t: Math.round(t * 10) / 10,
      risks: R.map(r => Math.min(Math.max(r, 0), 1))
    })

    // RK4 vectorial
    const k1 = derivatives(t, R)
    const k2 = derivatives(t + h/2, R.map((r, i) => r + h/2 * k1[i]))
    const k3 = derivatives(t + h/2, R.map((r, i) => r + h/2 * k2[i]))
    const k4 = derivatives(t + h,   R.map((r, i) => r + h   * k3[i]))

    R = R.map((r, i) =>
      Math.min(Math.max(r + (h/6)*(k1[i]+2*k2[i]+2*k3[i]+k4[i]), 0), 1)
    )
    t = Math.round((t + h) * 1000) / 1000
  }

  return results
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. PREDICCIÓN AUTOMÁTICA
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Genera predicciones automáticas para todas las zonas.
 * No requiere intervención del usuario — parámetros se estiman solos.
 */
export function generatePredictions(
  zones: Zone[],
  historicalData: Map<number, { t: number; R: number }[]>
): ZonePrediction[] {
  return zones.map(zone => {
    // Estimar β automáticamente
    const history = historicalData.get(zone.id) ?? []
    const estimated = history.length >= 3
      ? estimateParameters(history)
      : autoBetaForZone(zone)

    const { beta, r2 } = estimated
    const R0 = estimated.R0 ?? zone.R0

    const zoneForSolve: Zone = { ...zone, R0 }

    const current = solveAnalytic(zoneForSolve, 0,  beta)
    const risk6h  = solveAnalytic(zoneForSolve, 6,  beta)
    const risk12h = solveAnalytic(zoneForSolve, 12, beta)
    const risk24h = solveAnalytic(zoneForSolve, 24, beta)
    const risk48h = solveAnalytic(zoneForSolve, 48, beta)

    // Tendencia: comparar R ahora vs R en 3 horas
    const rIn3h = solveAnalytic(zoneForSolve, 3, beta)
    const trend: 'rising' | 'stable' | 'falling' =
      rIn3h > current + 0.05 ? 'rising' :
      rIn3h < current - 0.05 ? 'falling' : 'stable'

    // ¿Cuántas horas hasta nivel crítico? — búsqueda binaria
    let hoursToHigh: number | null = null
    if (current < 0.66) {
      const r72 = solveAnalytic(zoneForSolve, 72, beta)
      if (r72 > 0.66 || R0 > 0.66) {
        let lo = 0, hi = 72
        for (let iter = 0; iter < 30; iter++) {
          const mid = (lo + hi) / 2
          if (solveAnalytic(zoneForSolve, mid, beta) > 0.66) hi = mid
          else lo = mid
        }
        hoursToHigh = Math.round(lo * 10) / 10
      }
    }

    // Velocidad de cambio: dR/dt en t=0
    const dRdt0 = -beta * current +
      zone.incidents
        .filter(inc => inc.t === 0)
        .reduce((s, inc) => s + inc.I, 0)

    return {
      zoneId: zone.id,
      zoneName: zone.name,
      currentRisk: current,
      risk6h,
      risk12h,
      risk24h,
      risk48h,
      trend,
      hoursToHigh,
      criticalByTomorrow: risk24h > 0.66,
      autoEstimatedBeta: beta,
      modelFitR2: r2,
      dRdt: dRdt0,
      halfLifeHours: Math.LN2 / beta
    }
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. TABLA COMPARATIVA
// ═══════════════════════════════════════════════════════════════════════════

export function buildComparisonTable(
  zone: Zone,
  beta: number,
  tMax: number
): ComparisonPoint[] {
  const checkpoints = [1, 3, 6, 12, 24, 48].filter(t => t <= tMax)
  return checkpoints.map(t => {
    const analytic  = solveAnalytic(zone, t, beta)
    const eulerData = solveEuler(zone, t, beta, 0.1)
    const rk4Data   = solveRK4(zone, t, beta, 0.1)
    const eulerVal  = eulerData[eulerData.length - 1]?.euler  ?? analytic
    const rk4Val    = rk4Data[rk4Data.length - 1]?.euler      ?? analytic

    const errEuler = analytic > 0.001 ? Math.abs(analytic - eulerVal) / analytic * 100 : 0
    const errRK4   = analytic > 0.001 ? Math.abs(analytic - rk4Val)   / analytic * 100 : 0

    return {
      t: `${t}h`,
      analytic:  parseFloat((analytic  * 100).toFixed(3)),
      euler:     parseFloat((eulerVal  * 100).toFixed(3)),
      error:     parseFloat(errEuler.toFixed(4)),
      rk4:       parseFloat((rk4Val   * 100).toFixed(3)),
      errorRK4:  parseFloat(errRK4.toFixed(6))
    }
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. PROPAGACIÓN ESPACIAL (mantener retrocompatibilidad)
// ═══════════════════════════════════════════════════════════════════════════

export function propagateRisk(zones: Zone[], alpha: number, deltaT: number): Zone[] {
  return zones.map(zone => {
    let externalRisk = 0
    for (const other of zones) {
      if (other.id === zone.id) continue
      const dlat = zone.lat - other.lat
      const dlng = zone.lng - other.lng
      const dist = Math.sqrt(dlat**2 + dlng**2) * 111
      const weight = Math.exp(-dist * 0.5)
      externalRisk += alpha * other.R0 * weight
    }
    const newR0 = Math.min(zone.R0 + externalRisk * deltaT, 1)
    return { ...zone, R0: newR0 }
  })
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. UTILIDADES DE COLOR Y NIVEL
// ═══════════════════════════════════════════════════════════════════════════

export function getRiskLevel(R: number): 'low' | 'medium' | 'high' {
  if (R < 0.33) return 'low'
  if (R < 0.66) return 'medium'
  return 'high'
}

export function getRiskLabel(R: number): string {
  if (R < 0.33) return 'Bajo'
  if (R < 0.66) return 'Medio'
  return 'Alto'
}

export function getRiskColor(R: number): string {
  if (R < 0.33) return '#1D9E75'
  if (R < 0.66) return '#EF9F27'
  return '#E24B4A'
}

export function getRiskColorRgba(R: number, opacity: number = 0.55): string {
  if (R < 0.33) return `rgba(29,158,117,${opacity})`
  if (R < 0.66) return `rgba(239,159,39,${opacity})`
  return `rgba(226,75,74,${opacity})`
}