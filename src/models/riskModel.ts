/**
 * riskModel.ts — Modelo matemático de propagación de riesgo urbano
 *
 * Ecuación diferencial:   dR/dt = −β·R(t) + I(t)
 *
 * Solución analítica (vía Transformada de Laplace):
 *   L{dR/dt} = s·R(s) − R₀
 *   s·R(s) − R₀ = −β·R(s) + I(s)
 *   R(s)·(s + β) = R₀ + I(s)
 *   R(s) = R₀/(s+β) + I(s)/(s+β)
 *
 * Transformada inversa (principio de superposición):
 *   • R₀/(s+β)     →  R₀·e^(−βt)               [respuesta libre]
 *   • δ(t−t₀)/(s+β) → e^(−β(t−t₀))·u(t−t₀)    [respuesta al impulso]
 *
 * Solución completa:
 *   R(t) = R₀·e^(−βt) + Σᵢ Iᵢ·e^(−β(t−tᵢ))·u(t−tᵢ)
 *
 * Método numérico — Euler explícito:
 *   R(t+h) = R(t) + h·f(t, R(t))
 *   f(t, R) = −β·R + I(t)
 */

import type { Zone, SimulationResult, ComparisonPoint } from '@/types'

// ─── 1. SOLUCIÓN ANALÍTICA ──────────────────────────────────────────────────

/**
 * Resuelve R(t) de forma exacta usando la antitransformada de Laplace.
 * Válida para cualquier combinación de impulsos de incidentes.
 *
 * @param zone  Zona con condición inicial R₀ e incidentes
 * @param t     Tiempo de evaluación (horas)
 * @param beta  Coeficiente de disipación β
 * @returns     Índice de riesgo en t ∈ [0, 1]
 */
export function solveAnalytic(zone: Zone, t: number, beta: number): number {
  // Respuesta libre: R₀ decae exponencialmente
  let R = zone.R0 * Math.exp(-beta * t)

  // Respuesta forzada: cada incidente aporta un término (superposición)
  for (const inc of zone.incidents) {
    if (t >= inc.t) {
      R += inc.I * Math.exp(-beta * (t - inc.t))
    }
  }

  return Math.min(Math.max(R, 0), 1)
}

// ─── 2. MÉTODO NUMÉRICO: EULER EXPLÍCITO ───────────────────────────────────

/**
 * Aproxima R(t) mediante el método de Euler explícito.
 *
 * Ventaja:  Funciona con I(t) arbitraria (datos reales discontinuos).
 * Desventaja: Error acumulado O(h); puede ser inestable si h > 2/β.
 *
 * @param zone  Zona con condición inicial e incidentes
 * @param tEnd  Tiempo final de simulación
 * @param beta  Coeficiente de disipación β
 * @param h     Paso de integración (default = 0.1 h)
 * @returns     Array de {t, analytic, euler, error} para cada paso entero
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
    // Función de forzamiento I(t): impulso discretizado en ventana [t, t+h)
    let I = 0
    for (const inc of zone.incidents) {
      if (t >= inc.t && t < inc.t + h) {
        I = inc.I / h  // el impulso δ se aproxima como un rectángulo de altura I/h
      }
    }

    // Solución analítica en el mismo punto para comparar
    const R_analytic = solveAnalytic(zone, t, beta)

    // Error relativo: |analítica - Euler| / analítica
    const error = R_analytic > 0.001
      ? Math.abs(R_analytic - R_euler) / R_analytic
      : 0

    // Guardar solo en tiempos enteros para la gráfica
    if (Math.abs(t - Math.round(t)) < h / 2) {
      results.push({
        t: Math.round(t * 10) / 10,
        analytic: Math.min(Math.max(R_analytic, 0), 1),
        euler: Math.min(Math.max(R_euler, 0), 1),
        error
      })
    }

    // Paso de Euler: R_{n+1} = R_n + h·f(t_n, R_n)
    R_euler = R_euler + h * (-beta * R_euler + I)
    t = Math.round((t + h) * 1000) / 1000
  }

  return results
}

// ─── 3. TABLA DE COMPARACIÓN ────────────────────────────────────────────────

/**
 * Genera una tabla comparativa en tiempos específicos.
 */
export function buildComparisonTable(
  zone: Zone,
  beta: number,
  tMax: number
): ComparisonPoint[] {
  const checkpoints = [1, 3, 6, 12, 24, 48].filter(t => t <= tMax)
  return checkpoints.map(t => {
    const analytic = solveAnalytic(zone, t, beta)
    const eulerData = solveEuler(zone, t, beta, 0.1)
    const eulerVal = eulerData[eulerData.length - 1]?.euler ?? analytic
    const error = analytic > 0.001
      ? Math.abs(analytic - eulerVal) / analytic * 100
      : 0
    return {
      t: `${t}h`,
      analytic: parseFloat((analytic * 100).toFixed(3)),
      euler: parseFloat((eulerVal * 100).toFixed(3)),
      error: parseFloat(error.toFixed(4))
    }
  })
}

// ─── 4. PROPAGACIÓN ESPACIAL ────────────────────────────────────────────────

/**
 * Modela cómo el riesgo de una zona se propaga a zonas cercanas.
 * Usa un kernel gaussiano sobre la distancia geográfica.
 *
 * Inspirado en la ED de difusión:  ∂R/∂t = D·∇²R − β·R + I
 * Simplificado a ODE por zona: ΔR₀ = Σⱼ α·Rⱼ·exp(−dist·k)·Δt
 */
export function propagateRisk(zones: Zone[], alpha: number, deltaT: number): Zone[] {
  return zones.map(zone => {
    let externalRisk = 0
    for (const other of zones) {
      if (other.id === zone.id) continue
      const dlat = zone.lat - other.lat
      const dlng = zone.lng - other.lng
      const dist = Math.sqrt(dlat * dlat + dlng * dlng) * 111  // km aprox
      const weight = Math.exp(-dist * 0.5)                      // kernel gaussiano
      externalRisk += alpha * other.R0 * weight
    }
    const newR0 = Math.min(zone.R0 + externalRisk * deltaT, 1)
    return { ...zone, R0: newR0 }
  })
}

// ─── 5. UTILIDADES ──────────────────────────────────────────────────────────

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
