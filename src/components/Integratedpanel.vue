<script setup lang="ts">
import { computed } from 'vue'
import type { IntegratedSnapshot, IntegratedZoneStats } from '@/types'
import { getLevelColor } from '@/models/integratedModel'

const props = defineProps<{
    simulation: IntegratedSnapshot[]
    current: IntegratedSnapshot | null
    zoneStats: IntegratedZoneStats | null
    trafficError: { mean: number; max: number }
    zoneName: string
}>()

function fmt(n: number, d = 1) { return (n * 100).toFixed(d) + '%' }

const trendData = computed(() => {
    const snaps = props.simulation
    if (snaps.length < 2) return { T: '→', H: '→', R: '→' }
    const last = snaps[snaps.length - 1]
    const mid = snaps[Math.floor(snaps.length * 0.75)]
    return {
        T: last.T > mid.T + 0.05 ? '↑' : last.T < mid.T - 0.05 ? '↓' : '→',
        H: last.H > mid.H + 0.05 ? '↑' : last.H < mid.H - 0.05 ? '↓' : '→',
        R: last.R > mid.R + 0.05 ? '↑' : last.R < mid.R - 0.05 ? '↓' : '→'
    }
})

const trendClass = (arrow: string) =>
    arrow === '↑' ? 'text-red-500' : arrow === '↓' ? 'text-emerald-500' : 'text-slate-400'

const barsMax = 20  // puntos a mostrar en mini-sparkline
const sparklineSnaps = computed(() => {
    const s = props.simulation
    if (s.length <= barsMax) return s
    const step = Math.floor(s.length / barsMax)
    return s.filter((_, i) => i % step === 0).slice(0, barsMax)
})
</script>

<template>
    <div class="space-y-4">

        <!-- Título zona -->
        <div class="flex items-center justify-between">
            <p class="label-sm">Sistema integrado T-H-R</p>
            <span class="text-[10px] text-slate-400 font-mono truncate max-w-[140px]">{{ zoneName }}</span>
        </div>

        <!-- Tres métricas principales -->
        <div class="grid grid-cols-3 gap-2">
            <!-- Tráfico -->
            <div class="rounded-lg p-3 text-center border" :style="{
                borderColor: getLevelColor(current?.T ?? 0) + '40',
                backgroundColor: getLevelColor(current?.T ?? 0) + '10'
            }">
                <p class="text-[10px] mb-1" :style="{ color: getLevelColor(current?.T ?? 0) }">🚗 Tráfico</p>
                <p class="text-lg font-bold font-mono" :style="{ color: getLevelColor(current?.T ?? 0) }">
                    {{ fmt(current?.T ?? 0) }}
                </p>
                <span :class="trendClass(trendData.T)" class="text-xs font-bold">{{ trendData.T }}</span>
            </div>

            <!-- Hospital -->
            <div class="rounded-lg p-3 text-center border" :style="{
                borderColor: getLevelColor(current?.H ?? 0) + '40',
                backgroundColor: getLevelColor(current?.H ?? 0) + '10'
            }">
                <p class="text-[10px] mb-1" :style="{ color: getLevelColor(current?.H ?? 0) }">🏥 Hospital</p>
                <p class="text-lg font-bold font-mono" :style="{ color: getLevelColor(current?.H ?? 0) }">
                    {{ fmt(current?.H ?? 0) }}
                </p>
                <span :class="trendClass(trendData.H)" class="text-xs font-bold">{{ trendData.H }}</span>
            </div>

            <!-- Riesgo -->
            <div class="rounded-lg p-3 text-center border" :style="{
                borderColor: getLevelColor(current?.R ?? 0) + '40',
                backgroundColor: getLevelColor(current?.R ?? 0) + '10'
            }">
                <p class="text-[10px] mb-1" :style="{ color: getLevelColor(current?.R ?? 0) }">🔒 Riesgo</p>
                <p class="text-lg font-bold font-mono" :style="{ color: getLevelColor(current?.R ?? 0) }">
                    {{ fmt(current?.R ?? 0) }}
                </p>
                <span :class="trendClass(trendData.R)" class="text-xs font-bold">{{ trendData.R }}</span>
            </div>
        </div>

        <!-- Sparkline mini de las tres variables -->
        <div class="bg-slate-50 rounded-lg p-3">
            <p class="text-[10px] text-slate-400 mb-2">Evolución temporal (RK4)</p>
            <div class="flex items-end gap-px h-12">
                <div v-for="(snap, i) in sparklineSnaps" :key="i"
                    class="flex-1 flex flex-col gap-px items-center justify-end h-full">
                    <!-- R (riesgo) - rojo -->
                    <div class="w-full rounded-sm"
                        :style="{ height: (snap.R * 40) + 'px', backgroundColor: getLevelColor(snap.R), opacity: '0.85' }">
                    </div>
                </div>
            </div>
            <div class="flex items-end gap-px h-8 mt-1">
                <div v-for="(snap, i) in sparklineSnaps" :key="'h' + i"
                    class="flex-1 flex flex-col gap-px items-center justify-end h-full">
                    <!-- H (hospital) - naranja -->
                    <div class="w-full rounded-sm"
                        :style="{ height: (snap.H * 28) + 'px', backgroundColor: getLevelColor(snap.H), opacity: '0.6' }">
                    </div>
                </div>
            </div>
            <div class="flex items-end gap-px h-6 mt-1">
                <div v-for="(snap, i) in sparklineSnaps" :key="'t' + i"
                    class="flex-1 flex flex-col gap-px items-center justify-end h-full">
                    <!-- T (tráfico) - azul -->
                    <div class="w-full rounded-sm bg-blue-400"
                        :style="{ height: (snap.T * 20) + 'px', opacity: '0.6' }">
                    </div>
                </div>
            </div>
            <div class="flex justify-between mt-1.5 text-[9px] text-slate-400">
                <span>t=0h</span>
                <div class="flex items-center gap-3">
                    <span class="flex items-center gap-1"><span
                            class="w-2 h-2 rounded-sm bg-red-400 inline-block"></span>Riesgo</span>
                    <span class="flex items-center gap-1"><span
                            class="w-2 h-2 rounded-sm bg-amber-400 inline-block"></span>Hospital</span>
                    <span class="flex items-center gap-1"><span
                            class="w-2 h-2 rounded-sm bg-blue-400 inline-block"></span>Tráfico</span>
                </div>
                <span>t={{ simulation.length > 0 ? simulation[simulation.length - 1].t.toFixed(0) : '?' }}h</span>
            </div>
        </div>

        <!-- Laplace vs RK4 para T(t) -->
        <div class="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <p class="text-[10px] font-semibold text-blue-700 mb-2">Laplace vs RK4 — T(t)</p>
            <div class="grid grid-cols-2 gap-2">
                <div class="bg-white rounded p-2 text-center">
                    <p class="text-[9px] text-slate-400">T analítica (Laplace)</p>
                    <p class="text-sm font-mono font-bold text-blue-700">
                        {{ fmt(current?.T_analytic ?? 0) }}
                    </p>
                </div>
                <div class="bg-white rounded p-2 text-center">
                    <p class="text-[9px] text-slate-400">T numérica (RK4)</p>
                    <p class="text-sm font-mono font-bold text-blue-700">
                        {{ fmt(current?.T ?? 0) }}
                    </p>
                </div>
                <div class="bg-white rounded p-2 text-center">
                    <p class="text-[9px] text-slate-400">Error medio</p>
                    <p class="text-xs font-mono font-bold"
                        :class="trafficError.mean < 1 ? 'text-emerald-600' : 'text-amber-600'">
                        {{ trafficError.mean.toFixed(3) }}%
                    </p>
                </div>
                <div class="bg-white rounded p-2 text-center">
                    <p class="text-[9px] text-slate-400">Error máx.</p>
                    <p class="text-xs font-mono font-bold"
                        :class="trafficError.max < 2 ? 'text-emerald-600' : 'text-red-600'">
                        {{ trafficError.max.toFixed(3) }}%
                    </p>
                </div>
            </div>
            <p class="text-[9px] text-blue-400 mt-2">
                Laplace: T(t)=T₀e⁻ᵞᵗ + ∫V(τ)e⁻ᵞ⁽ᵗ⁻ᵗ⁾dτ | RK4 incluye acoplamiento κ₃·R
            </p>
        </div>

        <!-- Índice compuesto -->
        <div v-if="zoneStats" class="card p-3">
            <div class="flex items-center justify-between mb-2">
                <p class="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Índice compuesto</p>
                <span class="text-[10px] font-mono" :style="{ color: getLevelColor(zoneStats.compositeIndex / 100) }">
                    {{ zoneStats.compositeIndex }}/100
                </span>
            </div>
            <!-- Barra compuesta -->
            <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-500" :style="{
                    width: zoneStats.compositeIndex + '%',
                    backgroundColor: getLevelColor(zoneStats.compositeIndex / 100)
                }">
                </div>
            </div>
            <div class="flex justify-between text-[9px] text-slate-400 mt-1">
                <span>0.45·R + 0.35·H + 0.20·T</span>
                <span class="font-mono" :style="{ color: getLevelColor(zoneStats.compositeIndex / 100) }">
                    {{ zoneStats.dominantThreat === 'crime' ? '🔒 Delictivo' :
                        zoneStats.dominantThreat === 'hospital' ? '🏥 Hospitalario' :
                            zoneStats.dominantThreat === 'traffic' ? '🚗 Tráfico' : '✅ Normal' }}
                </span>
            </div>
        </div>

    </div>
</template>