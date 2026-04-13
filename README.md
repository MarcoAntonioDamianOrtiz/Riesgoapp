# Simulador de Riesgo Urbano — UTT

Proyecto final de **Modelado y Simulación de Sistemas Dinámicos**  
Universidad Tecnológica de Tlaxcala · 2026

---

## Instalación y ejecución

```bash
# 1. Instalar dependencias
npm install

# 2. Modo desarrollo
npm run dev

# 3. Build para producción
npm run build
```

## Estructura del proyecto

```
src/
├── types/          → Interfaces TypeScript (Zone, SimulationResult, etc.)
├── models/
│   └── riskModel.ts    → Solución analítica (Laplace) + Euler + utilidades
├── composables/
│   └── useSimulation.ts → Estado reactivo Vue 3 (Composition API)
├── components/
│   ├── MapView.vue         → Mapa Mapbox con marcadores y GeoJSON INEGI
│   ├── RiskChart.vue       → Gráfica R(t) con Chart.js
│   ├── ZoneList.vue        → Lista de zonas con badges de riesgo
│   └── ParameterPanel.vue  → Sliders de parámetros β, α, T, h
└── views/
    ├── SimulatorView.vue   → Vista principal del simulador
    └── TheoryView.vue      → Marco teórico completo
```

## Agregar datos GeoJSON INEGI

Copia tu archivo de zonas en:
```
public/geojson/tlaxcala_zonas.geojson
```

Ve el archivo `public/geojson/README.md` para el formato esperado.

## Modelo matemático

**Ecuación diferencial:**
```
dR/dt = −β·R(t) + I(t)
```

**Solución analítica (Laplace):**
```
R(t) = R₀·e^(−βt) + Σᵢ Iᵢ·e^(−β(t−tᵢ))·u(t−tᵢ)
```

**Método numérico (Euler):**
```
R_{n+1} = R_n + h·(−β·R_n + I_n)
```

## Token Mapbox

El token está configurado en `src/components/MapView.vue`.
Para cambiarlo, edita la constante `MAPBOX_TOKEN`.
