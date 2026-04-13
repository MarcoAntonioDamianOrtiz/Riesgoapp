<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import type { SimulationResult } from '@/types'

const props = defineProps<{
  data: SimulationResult[]
  method: 'analytic' | 'euler' | 'compare'
  tMax: number
}>()

const canvasEl = ref<HTMLCanvasElement>()
let chartInstance: any = null

function buildChart() {
  if (!canvasEl.value) return
  const win = window as any
  if (!win.Chart) return

  if (chartInstance) { chartInstance.destroy(); chartInstance = null }

  const d = props.data
  const labels = d.map(r => r.t.toFixed(1))

  const datasets: any[] = []

  if (props.method === 'analytic' || props.method === 'compare') {
    datasets.push({
      label: 'Solución analítica (Laplace)',
      data: d.map(r => parseFloat((r.analytic * 100).toFixed(2))),
      borderColor: '#3B82F6',
      borderWidth: 2.5,
      pointRadius: 0,
      tension: 0.4,
      yAxisID: 'yRisk'
    })
  }

  if (props.method === 'euler' || props.method === 'compare') {
    datasets.push({
      label: 'Método de Euler (numérico)',
      data: d.map(r => parseFloat((r.euler * 100).toFixed(2))),
      borderColor: '#F59E0B',
      borderWidth: 1.8,
      pointRadius: 0,
      tension: 0,
      borderDash: [5, 3],
      yAxisID: 'yRisk'
    })
  }

  if (props.method === 'compare') {
    datasets.push({
      label: 'Error relativo (%)',
      data: d.map(r => parseFloat((r.error * 100).toFixed(4))),
      borderColor: '#EF4444',
      borderWidth: 1.2,
      pointRadius: 0,
      tension: 0.2,
      borderDash: [2, 2],
      yAxisID: 'yError'
    })
  }

  const scales: any = {
    x: {
      title: { display: true, text: 'Tiempo (horas)', font: { size: 11 }, color: '#64748b' },
      ticks: { font: { size: 10 }, color: '#94a3b8', maxTicksLimit: 10 },
      grid: { color: '#f1f5f9' }
    },
    yRisk: {
      min: 0, max: 100,
      title: { display: true, text: 'Riesgo R(t) (%)', font: { size: 11 }, color: '#64748b' },
      ticks: {
        font: { size: 10 }, color: '#94a3b8',
        callback: (v: number) => v + '%'
      },
      grid: { color: '#f1f5f9' }
    }
  }

  if (props.method === 'compare') {
    scales.yError = {
      position: 'right',
      min: 0,
      title: { display: true, text: 'Error (%)', font: { size: 10 }, color: '#ef4444' },
      ticks: { font: { size: 9 }, color: '#ef4444', callback: (v: number) => v.toFixed(2) + '%' },
      grid: { drawOnChartArea: false }
    }
  }

  chartInstance = new win.Chart(canvasEl.value, {
    type: 'line',
    data: { labels, datasets },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: props.method === 'compare',
          labels: { font: { size: 10 }, boxWidth: 14, color: '#475569' }
        },
        tooltip: {
          backgroundColor: 'rgba(15,23,42,0.9)',
          titleFont: { size: 11 },
          bodyFont: { size: 11 },
          callbacks: {
            label: (ctx: any) => ` ${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)}${ctx.dataset.yAxisID === 'yError' ? '%' : '%'}`
          }
        }
      },
      scales
    }
  })
}

onMounted(() => {
  const win = window as any
  if (win.Chart) { buildChart(); return }
  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'
  script.onload = () => buildChart()
  document.head.appendChild(script)
})

onBeforeUnmount(() => { if (chartInstance) chartInstance.destroy() })

watch(() => [props.data, props.method], () => buildChart(), { deep: true })
</script>

<template>
  <div class="relative h-48 md:h-56 w-full">
    <canvas ref="canvasEl"></canvas>
  </div>
</template>
