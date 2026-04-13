<script setup lang="ts">
// Vista de marco teórico — muestra toda la matemática del proyecto
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">

    <!-- Header -->
    <div class="text-center">
      <h1 class="text-2xl sm:text-3xl font-bold text-slate-800">Marco Teórico</h1>
      <p class="mt-2 text-slate-500 text-sm sm:text-base">
        Modelado y Simulación de Sistemas Dinámicos · Universidad Tecnológica de Tlaxcala
      </p>
    </div>

    <!-- 1. El problema real -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">1</span>
        Descripción del problema real
      </h2>
      <p class="text-sm text-slate-600 leading-relaxed">
        En zonas urbanas como Apizaco, Tlaxcala, los incidentes de seguridad (robos, accidentes, violencia)
        no se distribuyen de manera uniforme ni estática: se propagan y disipan con el tiempo.
        Un incidente ocurrido en una zona "calienta" el riesgo percibido y luego ese riesgo decae si no
        hay nuevos reportes. Este sistema puede modelarse como una ecuación diferencial ordinaria (EDO)
        de primer orden con términos forzantes.
      </p>
      <div class="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-blue-50 rounded-lg p-3 text-center">
          <p class="text-xs text-blue-500 mb-1">Impacto social</p>
          <p class="text-sm font-semibold text-blue-800">Seguridad pública</p>
        </div>
        <div class="bg-emerald-50 rounded-lg p-3 text-center">
          <p class="text-xs text-emerald-500 mb-1">Tecnología</p>
          <p class="text-sm font-semibold text-emerald-800">Datos INEGI + GPS</p>
        </div>
        <div class="bg-purple-50 rounded-lg p-3 text-center">
          <p class="text-xs text-purple-500 mb-1">Modelo</p>
          <p class="text-sm font-semibold text-purple-800">ED Lineal + Laplace</p>
        </div>
      </div>
    </section>

    <!-- 2. Modelo matemático -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">2</span>
        Modelo matemático — Ecuación diferencial
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        El índice de riesgo <strong>R(t)</strong> de una zona satisface la siguiente EDO lineal de primer orden:
      </p>

      <div class="eq-block mb-4">
        dR/dt = −β·R(t) + I(t)
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-sm border-collapse">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-4 py-2 text-left text-xs font-semibold text-slate-500 border-b">Variable</th>
              <th class="px-4 py-2 text-left text-xs font-semibold text-slate-500 border-b">Significado</th>
              <th class="px-4 py-2 text-left text-xs font-semibold text-slate-500 border-b">Unidades</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr><td class="px-4 py-2 font-mono text-blue-700">R(t)</td><td class="px-4 py-2 text-slate-600">Índice de riesgo (0 = seguro, 1 = peligroso)</td><td class="px-4 py-2 text-slate-500">adimensional</td></tr>
            <tr><td class="px-4 py-2 font-mono text-blue-700">β</td><td class="px-4 py-2 text-slate-600">Tasa de disipación del riesgo (memoria del sistema)</td><td class="px-4 py-2 text-slate-500">h⁻¹</td></tr>
            <tr><td class="px-4 py-2 font-mono text-blue-700">I(t)</td><td class="px-4 py-2 text-slate-600">Función de incidentes reportados (entrada)</td><td class="px-4 py-2 text-slate-500">reportes/h</td></tr>
            <tr><td class="px-4 py-2 font-mono text-blue-700">R₀</td><td class="px-4 py-2 text-slate-600">Riesgo inicial en t = 0 (condición inicial)</td><td class="px-4 py-2 text-slate-500">adimensional</td></tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
        <p class="text-xs text-amber-800">
          <strong>Tipo de ecuación:</strong> Lineal de 1er orden, no homogénea con término forzante I(t).
          Es <em>separable</em> cuando I(t) = 0 (caso libre). Se puede plantear como <em>Bernoulli</em>
          si β depende de R (degradación no lineal).
        </p>
      </div>
    </section>

    <!-- 3. Solución analítica con Laplace -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">3</span>
        Solución analítica — Transformadas de Laplace
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        Aplicamos la Transformada de Laplace a ambos lados de la EDO, usando la propiedad de la derivada:
        <span class="font-mono text-blue-700 text-xs">L{dR/dt} = s·R(s) − R₀</span>
      </p>

      <div class="space-y-3">
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 1 — Aplicar Laplace</p>
          <div class="eq-block">s·R(s) − R₀ = −β·R(s) + I(s)</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 2 — Despejar R(s)</p>
          <div class="eq-block">R(s)·(s + β) = R₀ + I(s)
R(s) = R₀/(s + β)  +  I(s)/(s + β)</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 3 — Antitransformada (Laplace inversa)</p>
          <div class="eq-block">R₀/(s+β)   →  R₀·e^(−βt)            [respuesta libre]

Para I(t)=δ(t−t₀): I(s)=e^(−t₀·s)
  → e^(−β(t−t₀))·u(t−t₀)              [respuesta al impulso]</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 4 — Solución completa (superposición)</p>
          <div class="eq-block">R(t) = R₀·e^(−βt)  +  Σᵢ Iᵢ·e^(−β(t−tᵢ))·u(t−tᵢ)

donde u(t−tᵢ) = 1 si t ≥ tᵢ,  0 si t &lt; tᵢ</div>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="bg-blue-50 rounded-lg p-3">
          <p class="text-xs font-semibold text-blue-700 mb-1">Para I(t) = escalón u(t)</p>
          <div class="font-mono text-xs text-blue-600">R(t) = I₀/β · (1 − e^(−βt))</div>
        </div>
        <div class="bg-blue-50 rounded-lg p-3">
          <p class="text-xs font-semibold text-blue-700 mb-1">Estado estacionario (t → ∞)</p>
          <div class="font-mono text-xs text-blue-600">R_ss = I₀/β   →  R₀ₑ = I_rate/β</div>
        </div>
      </div>
    </section>

    <!-- 4. Método numérico: Euler -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">4</span>
        Método numérico — Euler explícito
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        Para I(t) con datos reales discontinuos (reportes ciudadanos por hora), la solución analítica
        no es directamente aplicable. El método de Euler aproxima la derivada:
      </p>

      <div class="eq-block mb-4">
R(t + h) ≈ R(t) + h · f(t, R(t))

donde  f(t, R) = −β·R(t) + I(t)

Iteración:  Rₙ₊₁ = Rₙ + h·(−β·Rₙ + Iₙ)
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <p class="text-xs font-semibold text-slate-600 mb-2">Ventajas de Euler</p>
          <ul class="space-y-1 text-xs text-slate-600">
            <li class="flex items-start gap-1.5"><span class="text-emerald-500 mt-0.5">✓</span> Acepta I(t) completamente arbitraria</li>
            <li class="flex items-start gap-1.5"><span class="text-emerald-500 mt-0.5">✓</span> Fácil de implementar en código</li>
            <li class="flex items-start gap-1.5"><span class="text-emerald-500 mt-0.5">✓</span> Permite integrar datos reales en tiempo real</li>
          </ul>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-600 mb-2">Desventajas de Euler</p>
          <ul class="space-y-1 text-xs text-slate-600">
            <li class="flex items-start gap-1.5"><span class="text-red-400 mt-0.5">✗</span> Error de truncamiento O(h) por paso</li>
            <li class="flex items-start gap-1.5"><span class="text-red-400 mt-0.5">✗</span> Inestable si h > 2/β</li>
            <li class="flex items-start gap-1.5"><span class="text-red-400 mt-0.5">✗</span> El error se acumula con el tiempo</li>
          </ul>
        </div>
      </div>

      <div class="mt-4 p-3 bg-slate-50 rounded-lg">
        <p class="text-xs font-semibold text-slate-600 mb-2">Condición de estabilidad de Euler:</p>
        <div class="font-mono text-xs text-slate-700">h &lt; 2/β   →   con β=0.05:  h &lt; 40h  (siempre estable)</div>
      </div>
    </section>

    <!-- 5. Comparación -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">5</span>
        Comparación: analítica vs numérica
      </h2>

      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-3 py-2 text-left text-slate-500 font-semibold border-b">Aspecto</th>
              <th class="px-3 py-2 text-left text-blue-600 font-semibold border-b">Analítica (Laplace)</th>
              <th class="px-3 py-2 text-left text-amber-600 font-semibold border-b">Numérica (Euler)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Precisión</td>
              <td class="px-3 py-2 text-emerald-700">Exacta (error máquina)</td>
              <td class="px-3 py-2 text-red-600">Error O(h) acumulado</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Tipo de I(t)</td>
              <td class="px-3 py-2 text-red-600">Solo impulsos ideales</td>
              <td class="px-3 py-2 text-emerald-700">Cualquier función</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Velocidad</td>
              <td class="px-3 py-2 text-emerald-700">O(n) — instantánea</td>
              <td class="px-3 py-2 text-slate-600">O(T/h) — iterativa</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Datos reales</td>
              <td class="px-3 py-2 text-red-600">No directamente</td>
              <td class="px-3 py-2 text-emerald-700">Sí, directamente</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Uso en proyecto</td>
              <td class="px-3 py-2 text-slate-600">Referencia teórica</td>
              <td class="px-3 py-2 text-slate-600">Simulación práctica</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
        <p class="text-xs text-emerald-800">
          <strong>Conclusión:</strong> El error relativo de Euler con h = 0.1h es típicamente menor al 0.5%,
          lo que lo hace suficientemente preciso para este sistema. A menor h, mayor precisión pero mayor
          costo computacional.
        </p>
      </div>
    </section>

    <!-- 6. Integración geolocalización -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">6</span>
        Integración con sistema de geolocalización previo
      </h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-600">
        <div class="space-y-2">
          <p class="font-semibold text-slate-700">Reutilización directa:</p>
          <ul class="space-y-1.5">
            <li class="flex items-start gap-2"><span class="text-blue-500 mt-0.5">→</span> Los usuarios geolocalizados definen la población N por zona</li>
            <li class="flex items-start gap-2"><span class="text-blue-500 mt-0.5">→</span> Los reportes de incidentes = valores de I(t) en tiempo real</li>
            <li class="flex items-start gap-2"><span class="text-blue-500 mt-0.5">→</span> Las zonas peligrosas detectadas = valores altos de R(t)</li>
            <li class="flex items-start gap-2"><span class="text-blue-500 mt-0.5">→</span> El heatmap del sistema previo ahora se actualiza con la ED</li>
          </ul>
        </div>
        <div class="space-y-2">
          <p class="font-semibold text-slate-700">Componentes nuevos añadidos:</p>
          <ul class="space-y-1.5">
            <li class="flex items-start gap-2"><span class="text-emerald-500 mt-0.5">+</span> <code class="text-xs bg-slate-100 px-1 rounded">riskModel.ts</code> — motor matemático</li>
            <li class="flex items-start gap-2"><span class="text-emerald-500 mt-0.5">+</span> <code class="text-xs bg-slate-100 px-1 rounded">useSimulation.ts</code> — lógica reactiva Vue 3</li>
            <li class="flex items-start gap-2"><span class="text-emerald-500 mt-0.5">+</span> <code class="text-xs bg-slate-100 px-1 rounded">RiskChart.vue</code> — gráfica comparativa</li>
            <li class="flex items-start gap-2"><span class="text-emerald-500 mt-0.5">+</span> Capa GeoJSON INEGI sobre Mapbox existente</li>
          </ul>
        </div>
      </div>
    </section>

    <!-- 7. Stack tecnológico -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">7</span>
        Stack tecnológico
      </h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div v-for="t in [
          { name: 'Vue.js 3', desc: 'Frontend reactivo + Composition API', color: 'bg-emerald-50 border-emerald-200' },
          { name: 'TypeScript', desc: 'Tipado estático, interfaces seguras', color: 'bg-blue-50 border-blue-200' },
          { name: 'Mapbox GL JS', desc: 'Mapa interactivo + heatmap + GeoJSON', color: 'bg-purple-50 border-purple-200' },
          { name: 'Chart.js', desc: 'Gráficas interactivas de R(t)', color: 'bg-amber-50 border-amber-200' },
          { name: 'Tailwind CSS', desc: 'Estilos utilitarios responsivos', color: 'bg-pink-50 border-pink-200' },
          { name: 'math.js', desc: 'Cálculos matemáticos avanzados', color: 'bg-slate-50 border-slate-200' }
        ]" :key="t.name"
          class="border rounded-lg p-3" :class="t.color">
          <p class="text-xs font-semibold text-slate-800">{{ t.name }}</p>
          <p class="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{{ t.desc }}</p>
        </div>
      </div>
    </section>

  </div>
</template>
