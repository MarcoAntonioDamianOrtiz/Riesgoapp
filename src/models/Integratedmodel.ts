/**
 * integratedModel.ts — Modelo matemático integrado T-H-R
 *
 * Sistema de ecuaciones diferenciales acopladas:
 *
 *   dT/dt = -γ_T · T(t) + V(t) - κ₃ · R(t)           [lineal — Laplace]
 *   dH/dt = -a · H(t) + b · H²(t) + A(t) + κ₁ · T(t) [Bernoulli]
 *   dR/dt = -β · R(t) + I(t) + κ₂ · H(t)              [lineal con acoplamiento]
 *
 * Donde:
 *   T(t) = congestión vehicular          [0–1]
 *   H(t) = saturación hospitalaria       [0–1]
 *   R(t) = riesgo delictivo              [0–1]
 *   V(t) = flujo vehicular externo       [entrada]
 *   A(t) = tasa de admisiones            [entrada]
 *   I(t) = incidentes delictivos         [entrada]
 */

import type {
    Zone,
    TrafficParams,
    HospitalParams,
    CouplingParams,
    IntegratedSnapshot
} from '@/types'

// ═══════════════════════════════════════════════════════════════════════════
// 1. ESTIMACIÓN AUTOMÁTICA DE PARÁMETROS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Estima γ_T (tasa de disipación de tráfico) desde la hora del día.
 * Principio: el tráfico en hora pico tarda ~2h en disiparse → γ_T ≈ ln(2)/2
 * En horas valle tarda más → γ_T ≈ ln(2)/6
 */
export function estimateTrafficParams(zone: Zone): TrafficParams {
    const areaFactor = Math.min((zone.areaKm2 ?? 1) / 5, 1)
    const gammaT = 0.08 + areaFactor * 0.05    // zonas grandes disipan más rápido
    const T0 = zone.T0 ?? 0.3

    return {
        gammaT,
        T0,
        peakHours: [7, 13, 18],
        peakMagnitude: 0.4 + (1 - areaFactor) * 0.3   // zonas pequeñas con más picos
    }
}

/**
 * Estima a y b del modelo de Bernoulli hospitalario.
 *
 * La ecuación dH/dt = -a·H + b·H² es Bernoulli con n=2.
 * Tiene un punto de equilibrio inestable en H* = a/b.
 * Si H > H* el sistema diverge (colapso), si H < H* converge a 0.
 *
 * Calibración automática:
 *   a ≈ tasa de altas (se asume ~30% de pacientes dados de alta por hora)
 *   b ≈ a / H_critic (H_critic ≈ 0.85: por encima el sistema colapsa)
 */
export function estimateHospitalParams(zone: Zone): HospitalParams {
    const incidentRate = zone.incidents.length / 24
    const a = 0.08 + incidentRate * 0.02     // más incidentes → más flujo → a mayor
    const H_critical = 0.82                  // umbral de saturación crítica
    const b = a / H_critical                 // calibrado para que H* = H_critical
    const H0 = zone.H0 ?? (0.2 + incidentRate * 0.15)

    return {
        a,
        b,
        H0: Math.min(H0, 0.99),
        admissionRate: 0.01 + incidentRate * 0.02
    }
}

/**
 * Estima parámetros de acoplamiento entre T, H y R.
 * Basado en evidencia empírica de sistemas urbanos:
 *   • κ₁ (tráfico→hospital): accidentes viales son ~15% de ingresos de urgencias
 *   • κ₂ (hospital→crimen): saturación aumenta estrés y crimen oportunista
 *   • κ₃ (crimen→tráfico): bloqueos y desvíos policiales reducen flujo
 */
export function estimateCouplingParams(zone: Zone): CouplingParams {
    const density = (zone.incidents.length / (zone.areaKm2 ?? 1))
    const urbanFactor = Math.min(density / 2, 1)

    return {
        trafficToHospital: 0.04 + urbanFactor * 0.03,
        hospitalToRisk: 0.06 + urbanFactor * 0.04,
        riskToTraffic: 0.03 + urbanFactor * 0.02
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. FORZAMIENTO: FUNCIONES DE ENTRADA V(t), A(t), I(t)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Flujo vehicular externo V(t) — modelo gaussiano de horas pico.
 * Suma de tres gaussianas centradas en horas pico (7h, 13h, 18h).
 * La hora del día se obtiene como t mod 24.
 */
export function vehicleInput(t: number, p: TrafficParams): number {
    const hour = t % 24
    let V = 0
    for (const peak of p.peakHours) {
        const diff = Math.min(Math.abs(hour - peak), 24 - Math.abs(hour - peak))
        V += p.peakMagnitude * Math.exp(-(diff ** 2) / (2 * 1.2 ** 2))
    }
    return Math.min(V, 1)
}

/**
 * Tasa de admisiones hospitalarias A(t).
 * Pico nocturno (22h–2h) por urgencias + pico matutino (8h–10h).
 */
export function admissionInput(t: number, p: HospitalParams): number {
    const hour = t % 24
    const nightPeak = Math.exp(-((hour - 23) ** 2) / (2 * 1.5 ** 2)) +
        Math.exp(-((hour - 1) ** 2) / (2 * 1.5 ** 2))
    const morningPeak = Math.exp(-((hour - 9) ** 2) / (2 * 2 ** 2))
    return p.admissionRate * (0.5 + 0.4 * nightPeak + 0.3 * morningPeak)
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. SOLUCIÓN ANALÍTICA DE LAPLACE PARA T(t)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Solución analítica para la ecuación de tráfico DESACOPLADA (κ₃=0):
 *
 *   dT/dt = -γ_T · T(t) + V(t)
 *
 * DERIVACIÓN COMPLETA POR LAPLACE:
 *
 *   Paso 1: Laplace de la EDO
 *     s·T(s) - T₀ = -γ_T · T(s) + V(s)
 *
 *   Paso 2: Despejar T(s)
 *     T(s) · (s + γ_T) = T₀ + V(s)
 *     T(s) = T₀/(s + γ_T) + V(s)/(s + γ_T)
 *
 *   Paso 3: Antitransformada
 *     T₀/(s+γ_T) → T₀ · e^(-γ_T · t)   [respuesta libre]
 *
 *   Para V(t) = Σ_k V_k · δ(t - t_k)  [impulsos en horas pico]:
 *     V_k/(s+γ_T) · e^(-t_k·s) → V_k · e^(-γ_T(t-t_k)) · u(t-t_k)
 *
 *   Solución completa (superposición):
 *     T(t) = T₀·e^(-γ_T·t) + Σ_k V_k · e^(-γ_T(t-t_k)) · u(t-t_k)
 *
 * NOTA: Esta solución es exacta para forzamientos impulsivos.
 * Para V(t) continuo gaussiano, usamos la convolución discreta:
 *     T(t) = T₀·e^(-γ_T·t) + ∫₀ᵗ V(τ) · e^(-γ_T(t-τ)) dτ
 * La integral se aproxima con cuadratura de trapecio.
 */
export function solveTrafficAnalytic(
    t: number,
    p: TrafficParams,
    h: number = 0.1
): number {
    const gammaT = p.gammaT

    // Respuesta libre
    let T = p.T0 * Math.exp(-gammaT * t)

    // Respuesta forzada — convolución discreta (aproximación analítica exacta)
    let tau = 0
    while (tau <= t - h) {
        const V_tau = vehicleInput(tau, p)
        T += V_tau * Math.exp(-gammaT * (t - tau)) * h
        tau = Math.round((tau + h) * 1000) / 1000
    }

    return Math.min(Math.max(T, 0), 1)
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. LINEALIZACIÓN DE BERNOULLI — SOLUCIÓN ANALÍTICA APROXIMADA H(t)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * La ecuación de Bernoulli dH/dt = -a·H + b·H² NO tiene solución cerrada
 * conveniente cuando hay término forzante. Sin embargo, podemos linealizar
 * alrededor de H₀ pequeño (H << H*):
 *
 *   Si H << a/b:  b·H² << a·H  →  dH/dt ≈ -a·H + A(t)  [lineal]
 *
 * Esta aproximación es válida mientras H < 0.5·H* ≈ 0.4.
 * Para H ≥ 0.5·H*, usamos RK4 numérico.
 *
 * Solución linealizada (Laplace, análoga a R(t)):
 *   H(t) ≈ H₀·e^(-a·t) + ∫₀ᵗ A(τ)·e^(-a(t-τ)) dτ
 */
export function solveHospitalLinearized(
    t: number,
    p: HospitalParams,
    h: number = 0.1
): number {
    let H = p.H0 * Math.exp(-p.a * t)
    let tau = 0
    while (tau <= t - h) {
        const A_tau = admissionInput(tau, p)
        H += A_tau * Math.exp(-p.a * (t - tau)) * h
        tau = Math.round((tau + h) * 1000) / 1000
    }
    return Math.min(Math.max(H, 0), 1)
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. SISTEMA ACOPLADO — RK4 MULTIVARIABLE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Derivadas del sistema T-H-R acoplado.
 *
 *   f₁(t, T, H, R) = dT/dt = -γ_T·T + V(t) - κ₃·R
 *   f₂(t, T, H, R) = dH/dt = -a·H + b·H² + A(t) + κ₁·T
 *   f₃(t, T, H, R) = dR/dt = -β·R + I(t) + κ₂·H
 */
function derivatives(
    t: number,
    T: number, H: number, R: number,
    tParams: TrafficParams,
    hParams: HospitalParams,
    rBeta: number,
    rIncidentInput: number,
    coupling: CouplingParams
): [number, number, number] {
    const V = vehicleInput(t, tParams)
    const A = admissionInput(t, hParams)

    const dT = -tParams.gammaT * T + V - coupling.riskToTraffic * R
    const dH = -hParams.a * H + hParams.b * H * H + A + coupling.trafficToHospital * T
    const dR = -rBeta * R + rIncidentInput + coupling.hospitalToRisk * H

    return [dT, dH, dR]
}

/**
 * Resuelve el sistema acoplado T-H-R usando RK4 de cuarto orden.
 *
 * Algoritmo RK4 vectorial (dimensión 3):
 *   k₁ = f(tₙ, yₙ)
 *   k₂ = f(tₙ + h/2, yₙ + h/2·k₁)
 *   k₃ = f(tₙ + h/2, yₙ + h/2·k₂)
 *   k₄ = f(tₙ + h,   yₙ + h·k₃)
 *   yₙ₊₁ = yₙ + (h/6)·(k₁ + 2k₂ + 2k₃ + k₄)
 *
 * Error: O(h⁴) por paso, O(h⁴) global.
 */
export function solveIntegratedRK4(
    zone: Zone,
    tParams: TrafficParams,
    hParams: HospitalParams,
    coupling: CouplingParams,
    beta: number,          // β del riesgo delictivo
    tEnd: number,
    h: number = 0.1
): IntegratedSnapshot[] {
    const results: IntegratedSnapshot[] = []

    let T = tParams.T0
    let H = hParams.H0
    let R = zone.R0

    let t = 0

    while (t <= tEnd + h / 2) {
        // Calcular entrada delictiva en este instante
        let I_now = 0
        for (const inc of zone.incidents) {
            if (t >= inc.t && t < inc.t + h) I_now = inc.I / h
        }

        // Solución analítica de T (Laplace) para comparar
        const T_analytic = solveTrafficAnalytic(t, tParams, 0.5)
        const T_error = T_analytic > 0.001
            ? Math.abs(T_analytic - T) / T_analytic * 100 : 0

        if (Math.abs(t - Math.round(t * 2) / 2) < h / 2) {
            results.push({
                t: Math.round(t * 10) / 10,
                T: Math.min(Math.max(T, 0), 1),
                H: Math.min(Math.max(H, 0), 1),
                R: Math.min(Math.max(R, 0), 1),
                T_analytic: Math.min(Math.max(T_analytic, 0), 1),
                T_error
            })
        }

        // RK4 — etapa 1
        const [k1T, k1H, k1R] = derivatives(t, T, H, R, tParams, hParams, beta, I_now, coupling)

        // RK4 — etapa 2
        let I2 = 0
        for (const inc of zone.incidents) {
            if ((t + h / 2) >= inc.t && (t + h / 2) < inc.t + h) I2 = inc.I / h
        }
        const [k2T, k2H, k2R] = derivatives(
            t + h / 2, T + h / 2 * k1T, H + h / 2 * k1H, R + h / 2 * k1R,
            tParams, hParams, beta, I2, coupling
        )

        // RK4 — etapa 3
        const [k3T, k3H, k3R] = derivatives(
            t + h / 2, T + h / 2 * k2T, H + h / 2 * k2H, R + h / 2 * k2R,
            tParams, hParams, beta, I2, coupling
        )

        // RK4 — etapa 4
        let I4 = 0
        for (const inc of zone.incidents) {
            if ((t + h) >= inc.t && (t + h) < inc.t + h) I4 = inc.I / h
        }
        const [k4T, k4H, k4R] = derivatives(
            t + h, T + h * k3T, H + h * k3H, R + h * k3R,
            tParams, hParams, beta, I4, coupling
        )

        // Actualizar estado
        T = Math.min(Math.max(T + (h / 6) * (k1T + 2 * k2T + 2 * k3T + k4T), 0), 1)
        H = Math.min(Math.max(H + (h / 6) * (k1H + 2 * k2H + 2 * k3H + k4H), 0), 1)
        R = Math.min(Math.max(R + (h / 6) * (k1R + 2 * k2R + 2 * k3R + k4R), 0), 1)

        t = Math.round((t + h) * 1000) / 1000
    }

    return results
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. ÍNDICE COMPUESTO Y NIVEL DE AMENAZA
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calcula un índice compuesto de riesgo urbano ponderado.
 * Pesos basados en impacto social estimado:
 *   Crimen:    45% (mayor impacto en percepción de seguridad)
 *   Hospital:  35% (impacto directo en salud pública)
 *   Tráfico:   20% (impacto en movilidad)
 */
export function compositeIndex(T: number, H: number, R: number): number {
    return Math.round((0.45 * R + 0.35 * H + 0.20 * T) * 100)
}

export function getLevel(v: number): 'low' | 'medium' | 'high' {
    if (v < 0.33) return 'low'
    if (v < 0.66) return 'medium'
    return 'high'
}

export function getLevelLabel(v: number): string {
    if (v < 0.33) return 'Bajo'
    if (v < 0.66) return 'Medio'
    return 'Alto'
}

export function getLevelColor(v: number): string {
    if (v < 0.33) return '#1D9E75'
    if (v < 0.66) return '#EF9F27'
    return '#E24B4A'
}

/**
 * Determina cuál variable urbana es la amenaza dominante.
 */
export function dominantThreat(T: number, H: number, R: number): 'traffic' | 'hospital' | 'crime' | 'none' {
    const max = Math.max(T, H, R)
    if (max < 0.25) return 'none'
    if (R === max) return 'crime'
    if (H === max) return 'hospital'
    return 'traffic'
}

/**
 * Genera texto de recomendación basado en el estado actual del sistema.
 */
export function generateIntegratedRecommendations(
    T: number, H: number, R: number,
    zoneName: string
): string[] {
    const recs: string[] = []

    // Alertas críticas
    if (R > 0.66) recs.push(`🔴 ${zoneName}: Patrullaje inmediato requerido (R=${(R * 100).toFixed(0)}%)`)
    if (H > 0.82) recs.push(`🏥 ${zoneName}: COLAPSO HOSPITALARIO inminente (H=${(H * 100).toFixed(0)}%) — activar protocolo de desvío`)
    if (H > 0.66) recs.push(`🏥 ${zoneName}: Hospital en saturación alta — reducir ingresos no urgentes`)
    if (T > 0.75) recs.push(`🚗 ${zoneName}: Tráfico crítico — activar rutas alternas`)

    // Alertas de acoplamiento
    if (T > 0.5 && H > 0.5) recs.push(`⚠️ ${zoneName}: Tráfico + hospital altos — riesgo de colapso en cadena`)
    if (H > 0.5 && R > 0.5) recs.push(`⚠️ ${zoneName}: Hospital saturado amplifica riesgo delictivo — priorizar`)

    // Estado positivo
    if (R < 0.2 && H < 0.3 && T < 0.3) recs.push(`✅ ${zoneName}: Sistema urbano en equilibrio`)

    return recs
}