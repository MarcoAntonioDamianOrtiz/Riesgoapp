/**
 * reportGenerator.ts — Generación automática de reportes de riesgo urbano
 *
 * Sin intervención del usuario: toma las predicciones del modelo
 * y genera un reporte estructurado con recomendaciones.
 */

import type { ZonePrediction, AutoReport } from '@/types'

// ═══════════════════════════════════════════════════════════════════════════
// GENERADOR PRINCIPAL
// ═══════════════════════════════════════════════════════════════════════════

export function generateAutoReport(predictions: ZonePrediction[]): AutoReport {
    if (predictions.length === 0) {
        return {
            timestamp: new Date(),
            summary: 'Sin datos de zonas disponibles.',
            riskScore: 0,
            criticalZones: [],
            risingZones: [],
            safeZones: [],
            recommendations: ['Configurar zonas de monitoreo para comenzar.'],
            systemTrend: 'stable',
            nextReviewIn: 24
        }
    }

    // Clasificar zonas
    const criticalZones = predictions.filter(p => p.currentRisk > 0.66)
    const risingZones = predictions.filter(p =>
        p.trend === 'rising' && p.currentRisk <= 0.66
    )
    const safeZones = predictions.filter(p => p.currentRisk < 0.33)
    const mediumZones = predictions.filter(p =>
        p.currentRisk >= 0.33 && p.currentRisk <= 0.66 && p.trend !== 'rising'
    )

    // Índice de riesgo global ponderado (zonas críticas pesan más)
    const riskScore = Math.round(
        predictions.reduce((sum, p) => {
            const weight = p.currentRisk > 0.66 ? 1.5 : p.trend === 'rising' ? 1.2 : 1.0
            return sum + p.currentRisk * weight
        }, 0) /
        predictions.reduce((sum, p) => {
            const weight = p.currentRisk > 0.66 ? 1.5 : p.trend === 'rising' ? 1.2 : 1.0
            return sum + weight
        }, 0) * 100
    )

    // Tendencia del sistema
    const risingCount = predictions.filter(p => p.trend === 'rising').length
    const fallingCount = predictions.filter(p => p.trend === 'falling').length
    const systemTrend: AutoReport['systemTrend'] =
        risingCount > fallingCount + 1 ? 'deteriorating' :
            fallingCount > risingCount + 1 ? 'improving' : 'stable'

    // Generar recomendaciones automáticas
    const recommendations = generateRecommendations(
        criticalZones, risingZones, safeZones, mediumZones, predictions
    )

    // ¿Cuándo revisar de nuevo? — más urgente si hay zonas críticas o en ascenso
    const nextReviewIn =
        criticalZones.length > 0 ? 2 :
            risingZones.length > 1 ? 6 :
                risingZones.length > 0 ? 12 : 24

    // Resumen ejecutivo
    const statusLabel =
        riskScore < 33 ? 'en calma' :
            riskScore < 55 ? 'en alerta moderada' :
                riskScore < 75 ? 'en alerta elevada' : 'en ALERTA CRÍTICA'

    const summary =
        `Sistema ${statusLabel} (índice ${riskScore}/100). ` +
        `${criticalZones.length} zona(s) crítica(s), ` +
        `${risingZones.length} en ascenso, ` +
        `${safeZones.length} segura(s). ` +
        (systemTrend === 'deteriorating'
            ? 'Tendencia general negativa — requiere atención.'
            : systemTrend === 'improving'
                ? 'Tendencia general positiva.'
                : 'Sin cambios significativos en el sistema.')

    return {
        timestamp: new Date(),
        summary,
        riskScore,
        criticalZones,
        risingZones,
        safeZones,
        recommendations,
        systemTrend,
        nextReviewIn
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// GENERADOR DE RECOMENDACIONES
// ═══════════════════════════════════════════════════════════════════════════

function generateRecommendations(
    critical: ZonePrediction[],
    rising: ZonePrediction[],
    safe: ZonePrediction[],
    medium: ZonePrediction[],
    all: ZonePrediction[]
): string[] {
    const recs: string[] = []

    // 1. Zonas críticas activas
    if (critical.length > 0) {
        const names = critical.map(z => z.zoneName).join(', ')
        recs.push(`🔴 Patrullaje inmediato requerido en: ${names}`)
    }

    // 2. Zonas que cruzarán umbral crítico pronto
    const imminentCritical = all.filter(
        p => p.hoursToHigh !== null && p.hoursToHigh! <= 6 && p.currentRisk <= 0.66
    )
    imminentCritical.forEach(p => {
        recs.push(`⚠️ ${p.zoneName} alcanzará riesgo ALTO en ≈${p.hoursToHigh}h — intervención preventiva`)
    })

    // 3. Zonas en ascenso
    if (rising.length > 0) {
        const names = rising.map(z => z.zoneName).join(', ')
        recs.push(`🟡 Monitoreo preventivo en: ${names}`)
    }

    // 4. Predicciones a 24h
    const criticalTomorrow = all.filter(p => p.criticalByTomorrow && p.currentRisk <= 0.66)
    if (criticalTomorrow.length > 0) {
        const names = criticalTomorrow.map(z => z.zoneName).join(', ')
        recs.push(`📅 Planificar operativos para mañana en: ${names}`)
    }

    // 5. Zonas con modelo de baja confianza
    const poorFit = all.filter(p => p.modelFitR2 > 0 && p.modelFitR2 < 0.6)
    if (poorFit.length > 0) {
        const names = poorFit.map(z => z.zoneName).join(', ')
        recs.push(`📊 Datos insuficientes en ${names} — recopilar más historial para mejor precisión`)
    }

    // 6. Sistema estable
    if (recs.length === 0) {
        recs.push('✅ Sistema en condiciones normales — continuar monitoreo de rutina')
        if (safe.length === all.length) {
            recs.push('🟢 Todas las zonas en nivel bajo — mantener vigilancia estándar')
        }
    }

    // 7. Nota de vida media si hay zonas con β muy pequeño (riesgo persistente)
    const persistentRisk = all.filter(p => p.halfLifeHours > 48 && p.currentRisk > 0.4)
    if (persistentRisk.length > 0) {
        const names = persistentRisk.map(z => `${z.zoneName} (t½≈${Math.round(z.halfLifeHours)}h)`).join(', ')
        recs.push(`⏱️ Riesgo de larga duración en: ${names} — requiere atención sostenida`)
    }

    return recs
}

// ═══════════════════════════════════════════════════════════════════════════
// FORMATEO DE REPORTE PARA EXPORTAR
// ═══════════════════════════════════════════════════════════════════════════

export function formatReportAsText(report: AutoReport): string {
    const lines: string[] = []
    const dateStr = report.timestamp.toLocaleString('es-MX', {
        dateStyle: 'full',
        timeStyle: 'short'
    })

    lines.push('═══════════════════════════════════════')
    lines.push('  REPORTE DE RIESGO URBANO — UTT')
    lines.push(`  ${dateStr}`)
    lines.push('═══════════════════════════════════════')
    lines.push('')
    lines.push(`ÍNDICE GLOBAL: ${report.riskScore}/100`)
    lines.push(`RESUMEN: ${report.summary}`)
    lines.push('')

    if (report.criticalZones.length > 0) {
        lines.push('── ZONAS CRÍTICAS ─────────────────────')
        report.criticalZones.forEach(z => {
            lines.push(`  • ${z.zoneName}`)
            lines.push(`    Riesgo: ${(z.currentRisk * 100).toFixed(1)}%`)
            lines.push(`    Predicción 24h: ${(z.risk24h * 100).toFixed(1)}%`)
            lines.push(`    β auto: ${z.autoEstimatedBeta.toFixed(4)} h⁻¹`)
        })
        lines.push('')
    }

    if (report.risingZones.length > 0) {
        lines.push('── ZONAS EN ASCENSO ───────────────────')
        report.risingZones.forEach(z => {
            lines.push(`  • ${z.zoneName}: ${(z.currentRisk * 100).toFixed(1)}% → ${(z.risk24h * 100).toFixed(1)}% (24h)`)
            if (z.hoursToHigh !== null) {
                lines.push(`    Nivel crítico estimado en: ${z.hoursToHigh}h`)
            }
        })
        lines.push('')
    }

    lines.push('── RECOMENDACIONES ────────────────────')
    report.recommendations.forEach(r => lines.push(`  ${r}`))
    lines.push('')
    lines.push(`Próxima revisión recomendada: en ${report.nextReviewIn}h`)
    lines.push('═══════════════════════════════════════')

    return lines.join('\n')
}