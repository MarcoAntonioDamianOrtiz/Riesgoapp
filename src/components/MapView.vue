<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import type { Zone } from '@/types'
import { solveAnalytic, getRiskColor, getRiskColorRgba, getRiskLabel } from '@/models/riskModel'

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

const props = defineProps<{
  zones: (Zone & { currentRisk: number; color: string })[]
  selectedZoneId: number
  beta: number
  tMax: number
  showRiskZones: boolean
}>()

const emit = defineEmits<{
  (e: 'zone-select', id: number): void
  (e: 'incident-added', id: number): void
}>()

const mapContainer = ref<HTMLDivElement>()
let map: any = null
const markers = new Map<number, any>()
let popup: any = null
const mapReady = ref(false)
const loadingMap = ref(true)
const riskLayersAdded = ref(false)

// ─── Inicializar Mapbox ────────────────────────────────────────────────────
function initMap() {
  const win = window as any
  if (!win.mapboxgl || !mapContainer.value) return

  win.mapboxgl.accessToken = MAPBOX_TOKEN

  map = new win.mapboxgl.Map({
    container: mapContainer.value,
    style: 'mapbox://styles/mapbox/dark-v11',
    center: [-98.139, 19.411],
    zoom: 13,
    attributionControl: false
  })

  map.addControl(new win.mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
  map.addControl(new win.mapboxgl.AttributionControl({ compact: true }))

  map.on('load', () => {
    mapReady.value = true
    loadingMap.value = false
    updateMarkers()
    if (props.showRiskZones) loadRiskZones()
  })
}

// ─── Marcadores de zonas ───────────────────────────────────────────────────
function updateMarkers() {
  if (!map || !mapReady.value) return

  // Limpiar marcadores existentes
  markers.forEach(m => m.remove())
  markers.clear()

  props.zones.forEach(zone => {
    const R = zone.currentRisk
    const isSelected = zone.id === props.selectedZoneId
    const color = getRiskColor(R)

    const el = document.createElement('div')
    el.className = 'zone-marker'
    el.style.cssText = `
      width: ${isSelected ? '52px' : '42px'};
      height: ${isSelected ? '52px' : '42px'};
      background: ${getRiskColorRgba(R, 0.85)};
      border: ${isSelected ? '3px solid white' : '2px solid rgba(255,255,255,0.6)'};
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      color: white; font-weight: 700; font-size: 12px;
      box-shadow: 0 2px 12px ${getRiskColorRgba(R, 0.5)};
      transition: all 0.2s;
    `
    el.innerHTML = `<span>${(R * 100).toFixed(0)}%</span>`

    el.addEventListener('click', () => emit('zone-select', zone.id))

    const win = window as any
    const m = new win.mapboxgl.Marker({ element: el })
      .setLngLat([zone.lng, zone.lat])
      .addTo(map)

    // Popup al hover
    el.addEventListener('mouseenter', () => {
      if (popup) { popup.remove(); popup = null }
      popup = new win.mapboxgl.Popup({
        offset: [0, -28], closeButton: false, closeOnClick: false, maxWidth: '240px'
      })
        .setLngLat([zone.lng, zone.lat])
        .setHTML(`
          <div style="padding:12px; font-family: system-ui, sans-serif;">
            <div style="font-weight:600; font-size:13px; color:#0f172a; margin-bottom:6px">${zone.name}</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:11px;">
              <div style="background:#f8fafc; border-radius:6px; padding:6px; text-align:center;">
                <div style="color:#64748b; margin-bottom:2px">Riesgo</div>
                <div style="font-weight:700; font-size:16px; color:${color}">${(R * 100).toFixed(1)}%</div>
              </div>
              <div style="background:#f8fafc; border-radius:6px; padding:6px; text-align:center;">
                <div style="color:#64748b; margin-bottom:2px">Nivel</div>
                <div style="font-weight:600; color:${color}">${getRiskLabel(R)}</div>
              </div>
            </div>
            <div style="font-size:10px; color:#94a3b8; margin-top:6px; text-align:center">
              ${zone.incidents.length} incidente(s) registrado(s)
            </div>
          </div>
        `)
        .addTo(map)
    })

    el.addEventListener('mouseleave', () => {
      setTimeout(() => { if (popup) { popup.remove(); popup = null } }, 200)
    })

    markers.set(zone.id, m)
  })
}

// ─── Capa GeoJSON de zonas peligrosas INEGI ────────────────────────────────
async function loadRiskZones() {
  if (!map || !mapReady.value) return
  if (riskLayersAdded.value) return

  try {
    const response = await fetch('/geojson/tlaxcala_zonas.geojson')
    if (!response.ok) return
    const data = await response.json()

    if (!map.getSource('inegi-zonas')) {
      map.addSource('inegi-zonas', { type: 'geojson', data })
    }

    if (!map.getLayer('inegi-fill')) {
      map.addLayer({
        id: 'inegi-fill', type: 'fill', source: 'inegi-zonas',
        paint: {
          'fill-color': [
            'case',
            ['==', ['get', 'riesgo'], 'ALTO'], '#E24B4A',
            ['==', ['get', 'riesgo'], 'MEDIO'], '#EF9F27',
            ['==', ['get', 'riesgo'], 'BAJO'], '#1D9E75',
            ['interpolate', ['linear'], ['coalesce', ['get', 'total_delitos'], 0],
              0, '#1D9E75', 20, '#EF9F27', 60, '#E24B4A'
            ]
          ],
          'fill-opacity': 0.38
        }
      })
    }

    if (!map.getLayer('inegi-line')) {
      map.addLayer({
        id: 'inegi-line', type: 'line', source: 'inegi-zonas',
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'riesgo'], 'ALTO'], '#dc2626',
            ['==', ['get', 'riesgo'], 'MEDIO'], '#d97706',
            '#059669'
          ],
          'line-width': 1.5, 'line-opacity': 0.8
        }
      })
    }

    // Click en zona INEGI
    map.on('click', 'inegi-fill', (e: any) => {
      const p = e.features[0].properties
      let nivelColor = '#8b5cf6'
      let nivel = p.riesgo || 'Sin datos'
      if (nivel === 'ALTO') nivelColor = '#E24B4A'
      else if (nivel === 'MEDIO') nivelColor = '#EF9F27'
      else if (nivel === 'BAJO') nivelColor = '#1D9E75'

      const win = window as any
      if (popup) { popup.remove(); popup = null }
      popup = new win.mapboxgl.Popup({ offset: [0, -5], closeButton: true, maxWidth: '280px' })
        .setLngLat(e.lngLat)
        .setHTML(`
          <div style="padding:12px; font-family:system-ui,sans-serif">
            <div style="font-weight:600;font-size:13px;color:#0f172a;margin-bottom:8px">
              🏘️ ${p.NOMLOC || p.nombre || 'Localidad'}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;margin-bottom:8px">
              <div style="background:#f8fafc;border-radius:6px;padding:6px;text-align:center">
                <div style="color:#64748b;margin-bottom:2px">Riesgo</div>
                <div style="font-weight:700;color:${nivelColor}">${nivel}</div>
              </div>
              <div style="background:#f8fafc;border-radius:6px;padding:6px;text-align:center">
                <div style="color:#64748b;margin-bottom:2px">Delitos</div>
                <div style="font-weight:700;color:#475569">${p.total_delitos ?? 'N/D'}</div>
              </div>
            </div>
            <div style="font-size:10px;color:#94a3b8;line-height:1.6">
              ${p.TIPO === 'U' ? '🏢 Urbano' : p.TIPO === 'R' ? '🌾 Rural' : ''}
              ${p.CONDICION === 'H' ? ' · Habitada' : ''}
            </div>
          </div>
        `)
        .addTo(map)
    })

    map.on('mouseenter', 'inegi-fill', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'inegi-fill', () => { map.getCanvas().style.cursor = '' })

    riskLayersAdded.value = true
  } catch (err) {
    console.warn('GeoJSON no disponible:', err)
  }
}

function removeRiskZones() {
  if (!map || !mapReady.value) return
  try {
    if (map.getLayer('inegi-fill')) map.removeLayer('inegi-fill')
    if (map.getLayer('inegi-line')) map.removeLayer('inegi-line')
    if (map.getSource('inegi-zonas')) map.removeSource('inegi-zonas')
    riskLayersAdded.value = false
  } catch (e) { }
}

// ─── Lifecycle ───────────────────────────────────────────────────────────────
onMounted(() => {
  const win = window as any
  if (win.mapboxgl) { initMap(); return }

  const script = document.createElement('script')
  script.src = 'https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js'
  script.onload = () => initMap()
  document.head.appendChild(script)
})

onBeforeUnmount(() => {
  markers.forEach(m => m.remove())
  if (popup) popup.remove()
  if (map) map.remove()
})

watch(() => props.zones, () => updateMarkers(), { deep: true })
watch(() => props.selectedZoneId, () => updateMarkers())
watch(() => props.showRiskZones, (val) => {
  if (val) loadRiskZones()
  else removeRiskZones()
})
</script>

<template>
  <div class="relative w-full h-full rounded-xl overflow-hidden">
    <!-- Spinner de carga -->
    <div v-if="loadingMap" class="absolute inset-0 bg-slate-900 flex items-center justify-center z-10 rounded-xl">
      <div class="text-center text-white">
        <div class="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p class="text-sm opacity-70">Cargando mapa…</p>
      </div>
    </div>

    <!-- Mapa -->
    <div ref="mapContainer" class="w-full h-full"></div>

    <!-- Leyenda flotante (cuando hay zonas INEGI activas) -->
    <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0">
      <div v-if="showRiskZones"
        class="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200 p-3 text-xs z-10">
        <p class="font-semibold text-slate-700 mb-2 flex items-center gap-1">
          <span>🏷️</span> Zonas INEGI
        </p>
        <div class="space-y-1.5">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-sm bg-red-500 flex-shrink-0"></div>
            <span class="text-slate-600">Riesgo alto</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-sm bg-amber-400 flex-shrink-0"></div>
            <span class="text-slate-600">Riesgo medio</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-sm bg-emerald-500 flex-shrink-0"></div>
            <span class="text-slate-600">Riesgo bajo</span>
          </div>
        </div>
        <p class="text-slate-400 mt-2 text-[10px]">Clic en zona para info</p>
      </div>
    </Transition>
  </div>
</template>
