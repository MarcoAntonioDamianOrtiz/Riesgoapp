// src/services/RiskService.ts
// Este archivo es el único que importa del motor matemático.
// Devuelve SOLO tipos de negocio — ningún consumidor ve números crudos.

import { solveAnalytic, getRiskLevel } from '@/engine/riskModel'
import { solveIntegratedRK4 } from '@/engine/integratedModel'
import type { Zone, SimulationParams } from '@/types'

export type RiskLevel = 'normal' | 'moderate' | 'high' | 'critical'
export type TrendDirection = 'rising' | 'stable' | 'falling'

export interface ZoneStatus {
    zoneId: number
    zoneName: string
    level: RiskLevel          // nunca "0.78", siempre "high"
    levelLabel: string        // "Alto"
    levelColor: string        // "#E24B4A"
    trend: TrendDirection
    trendLabel: string        // "Subiendo"
    lastUpdated: Date
    // Indicadores compuestos — sin nombres de variables matemáticas
    mobility: number          // T(t) renombrado a "movilidad"
    healthCapacity: number    // H(t) renombrado a "capacidad hospitalaria"  
    publicSafety: number      // R(t) renombrado a "seguridad pública" (invertido: 1-R)
}

export interface Forecast {
    horizon: '6h' | '24h' | '48h' | '72h'
    level: RiskLevel
    levelLabel: string
    change: 'improving' | 'same' | 'worsening'
    changeLabel: string       // "Mejorará", "Sin cambios", "Empeorará"
}

// El método principal — consume la EDO internamente, expone solo status
export function getZoneStatus(zone: Zone, tNow: number, beta: number): ZoneStatus {
    const R = solveAnalytic(zone, tNow, beta)
    const R3h = solveAnalytic(zone, tNow + 3, beta)

    const level = toRiskLevel(R)
    const trend: TrendDirection = R3h > R + 0.05 ? 'rising'
        : R3h < R - 0.05 ? 'falling' : 'stable'

    return {
        zoneId: zone.id,
        zoneName: zone.name,
        level,
        levelLabel: levelLabels[level],
        levelColor: levelColors[level],
        trend,
        trendLabel: trendLabels[trend],
        lastUpdated: new Date(),
        mobility: 1 - (zone.T0 ?? 0.3),          // invertido: menos tráfico = más movilidad
        healthCapacity: 1 - (zone.H0 ?? 0.2),    // invertido: menos saturación = más capacidad
        publicSafety: 1 - R                       // invertido: menos riesgo = más seguridad
    }
}

export function getForecasts(zone: Zone, beta: number): Forecast[] {
    const horizons: Array<['6h' | '24h' | '48h' | '72h', number]> = [
        ['6h', 6], ['24h', 24], ['48h', 48], ['72h', 72]
    ]
    const currentR = solveAnalytic(zone, 0, beta)

    return horizons.map(([label, t]) => {
        const futureR = solveAnalytic(zone, t, beta)
        const level = toRiskLevel(futureR)
        const delta = futureR - currentR
        const change = delta > 0.05 ? 'worsening'
            : delta < -0.05 ? 'improving' : 'same'
        return {
            horizon: label, level, levelLabel: levelLabels[level],
            change, changeLabel: changeLabels[change]
        }
    })
}

// Privados — nunca expuestos a la UI
function toRiskLevel(R: number): RiskLevel {
    if (R < 0.25) return 'normal'
    if (R < 0.50) return 'moderate'
    if (R < 0.75) return 'high'
    return 'critical'
}

const levelLabels = { normal: 'Normal', moderate: 'Moderado', high: 'Alto', critical: 'Crítico' }
const levelColors = { normal: '#1D9E75', moderate: '#EF9F27', high: '#E24B4A', critical: '#7C1B1B' }
const trendLabels = { rising: 'Subiendo', stable: 'Estable', falling: 'Bajando' }
const changeLabels = { improving: 'Mejorará', same: 'Sin cambios', worsening: 'Empeorará' }