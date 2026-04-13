/**
 * RiskService.ts — Capa de traducción entre el motor matemático y la UI.
 *
 * ÚNICA responsabilidad: convertir números crudos del motor
 * en tipos de negocio (nivel, tendencia, proyección).
 *
 * Ningún componente Vue importa directamente desde @/models — todo pasa aquí.
 */

import { solveAnalytic } from '@/models/riskModel'
import type { Zone } from '@/types'

export type RiskLevel = 'normal' | 'moderate' | 'high' | 'critical'
export type TrendDirection = 'rising' | 'stable' | 'falling'

export interface ZoneStatus {
  zoneId: number
  zoneName: string
  level: RiskLevel
  levelLabel: string
  levelColor: string
  trend: TrendDirection
  trendLabel: string
  lastUpdated: Date
  // Indicadores urbanos — sin nombres de variables matemáticas
  mobility: number          // invertido de T(t): más tráfico = menos movilidad
  healthCapacity: number    // invertido de H(t): más saturación = menos capacidad
  publicSafety: number      // invertido de R(t): más riesgo = menos seguridad
}

export interface Forecast {
  horizon: '6h' | '24h' | '48h' | '72h'
  level: RiskLevel
  levelLabel: string
  change: 'improving' | 'same' | 'worsening'
  changeLabel: string
}

export function getZoneStatus(zone: Zone, tNow: number, beta: number): ZoneStatus {
  const R = solveAnalytic(zone, tNow, beta)
  const R3h = solveAnalytic(zone, tNow + 3, beta)

  const level = toRiskLevel(R)
  const trend: TrendDirection =
    R3h > R + 0.05 ? 'rising' : R3h < R - 0.05 ? 'falling' : 'stable'

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    level,
    levelLabel: levelLabels[level],
    levelColor: levelColors[level],
    trend,
    trendLabel: trendLabels[trend],
    lastUpdated: new Date(),
    mobility: Math.max(0, 1 - (zone.T0 ?? 0.3)),
    healthCapacity: Math.max(0, 1 - (zone.H0 ?? 0.2)),
    publicSafety: Math.max(0, 1 - R)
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
    const change: 'improving' | 'same' | 'worsening' =
      delta > 0.05 ? 'worsening' : delta < -0.05 ? 'improving' : 'same'
    return {
      horizon: label,
      level,
      levelLabel: levelLabels[level],
      change,
      changeLabel: changeLabels[change]
    }
  })
}

// ─── Privados ─────────────────────────────────────────────────────────────
function toRiskLevel(R: number): RiskLevel {
  if (R < 0.25) return 'normal'
  if (R < 0.50) return 'moderate'
  if (R < 0.75) return 'high'
  return 'critical'
}

const levelLabels: Record<RiskLevel, string> = {
  normal: 'Normal',
  moderate: 'Moderado',
  high: 'Alto',
  critical: 'Crítico'
}

const levelColors: Record<RiskLevel, string> = {
  normal: '#1D9E75',
  moderate: '#EF9F27',
  high: '#E24B4A',
  critical: '#7C1B1B'
}

const trendLabels: Record<TrendDirection, string> = {
  rising: 'Subiendo',
  stable: 'Estable',
  falling: 'Bajando'
}

const changeLabels: Record<'improving' | 'same' | 'worsening', string> = {
  improving: 'Mejorará',
  same: 'Sin cambios',
  worsening: 'Empeorará'
}