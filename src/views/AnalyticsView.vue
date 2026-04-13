<script setup lang="ts">
// Vista de marco teórico — Sistema integrado T-H-R
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">

    <!-- Header -->
    <div class="text-center">
      <h1 class="text-2xl sm:text-3xl font-bold text-slate-800">Marco Teórico</h1>
      <p class="mt-2 text-slate-500 text-sm sm:text-base">
        Sistema Integrado de Dinámica Urbana T-H-R · Universidad Tecnológica de Tlaxcala · 2026
      </p>
    </div>

    <!-- Resumen del sistema -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">0</span>
        Sistema integrado de tres variables urbanas
      </h2>
      <p class="text-sm text-slate-600 leading-relaxed mb-4">
        Las ciudades son sistemas dinámicos donde el tráfico, la salud pública y la seguridad se
        influyen mutuamente. Este proyecto modela simultáneamente tres variables de estado acopladas:
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div class="bg-blue-50 rounded-lg p-4 text-center border border-blue-100">
          <p class="text-2xl mb-1">🚗</p>
          <p class="text-sm font-bold text-blue-800">T(t)</p>
          <p class="text-xs text-blue-600 mt-1">Congestión vehicular</p>
          <p class="text-[10px] text-blue-400 mt-1 font-mono">Ecuación lineal</p>
        </div>
        <div class="bg-amber-50 rounded-lg p-4 text-center border border-amber-100">
          <p class="text-2xl mb-1">🏥</p>
          <p class="text-sm font-bold text-amber-800">H(t)</p>
          <p class="text-xs text-amber-600 mt-1">Saturación hospitalaria</p>
          <p class="text-[10px] text-amber-400 mt-1 font-mono">Ecuación de Bernoulli</p>
        </div>
        <div class="bg-red-50 rounded-lg p-4 text-center border border-red-100">
          <p class="text-2xl mb-1">🔒</p>
          <p class="text-sm font-bold text-red-800">R(t)</p>
          <p class="text-xs text-red-600 mt-1">Riesgo delictivo</p>
          <p class="text-[10px] text-red-400 mt-1 font-mono">Lineal con acoplamiento</p>
        </div>
      </div>
      <div class="p-3 bg-slate-800 text-green-300 font-mono text-xs rounded-lg leading-relaxed">
        <p class="text-slate-400 mb-2">// Variables de estado del sistema</p>
        <p>T(t) ∈ [0,1] — congestión vehicular (0=fluido, 1=colapso)</p>
        <p>H(t) ∈ [0,1] — saturación hospitalaria (0=vacío, 1=colapso)</p>
        <p>R(t) ∈ [0,1] — riesgo delictivo (0=seguro, 1=muy peligroso)</p>
      </div>
    </section>

    <!-- Sistema de EDOs acopladas -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">1</span>
        Sistema de ecuaciones diferenciales acopladas
      </h2>

      <div class="eq-block mb-4 text-sm">
        dT/dt = −γ_T · T(t) + V(t) − κ₃ · R(t) [lineal]
        dH/dt = −a · H(t) + b · H²(t) + A(t) + κ₁ · T(t) [Bernoulli]
        dR/dt = −β · R(t) + I(t) + κ₂ · H(t) [lineal + acoplamiento]
      </div>

      <div class="overflow-x-auto mb-4">
        <table class="w-full text-sm border-collapse">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500 border-b">Parámetro</th>
              <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500 border-b">Significado</th>
              <th class="px-3 py-2 text-left text-xs font-semibold text-slate-500 border-b">Estimación automática</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr>
              <td class="px-3 py-2 font-mono text-blue-700">γ_T</td>
              <td class="px-3 py-2 text-slate-600">Tasa de disipación del tráfico</td>
              <td class="px-3 py-2 text-slate-500">f(área de la zona)</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-blue-700">V(t)</td>
              <td class="px-3 py-2 text-slate-600">Flujo vehicular externo (Gaussianas en horas pico)</td>
              <td class="px-3 py-2 text-slate-500">Modelo de picos [7h, 13h, 18h]</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-amber-700">a</td>
              <td class="px-3 py-2 text-slate-600">Tasa de altas hospitalarias</td>
              <td class="px-3 py-2 text-slate-500">f(tasa de incidentes)</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-amber-700">b</td>
              <td class="px-3 py-2 text-slate-600">Coeficiente de saturación no lineal</td>
              <td class="px-3 py-2 text-slate-500">b = a / H_crítico = a / 0.82</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-amber-700">A(t)</td>
              <td class="px-3 py-2 text-slate-600">Tasa de ingresos hospitalarios</td>
              <td class="px-3 py-2 text-slate-500">Pico nocturno + matutino</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-red-700">β</td>
              <td class="px-3 py-2 text-slate-600">Tasa de disipación del riesgo delictivo</td>
              <td class="px-3 py-2 text-slate-500">Regresión lineal sobre ln(R) vs t</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-red-700">I(t)</td>
              <td class="px-3 py-2 text-slate-600">Incidentes delictivos reportados</td>
              <td class="px-3 py-2 text-slate-500">Datos INEGI / reportes ciudadanos</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-purple-700">κ₁</td>
              <td class="px-3 py-2 text-slate-600">Acoplamiento tráfico → hospital</td>
              <td class="px-3 py-2 text-slate-500">~15% accidentes viales son urgencias</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-purple-700">κ₂</td>
              <td class="px-3 py-2 text-slate-600">Acoplamiento hospital → crimen</td>
              <td class="px-3 py-2 text-slate-500">Estrés social por saturación</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-mono text-purple-700">κ₃</td>
              <td class="px-3 py-2 text-slate-600">Retroalimentación crimen → tráfico</td>
              <td class="px-3 py-2 text-slate-500">Desvíos por operativos policiales</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="p-3 bg-purple-50 border border-purple-200 rounded-lg">
        <p class="text-xs text-purple-800 font-semibold mb-1">Lógica del acoplamiento</p>
        <p class="text-xs text-purple-700">
          El tráfico alto genera más accidentes (κ₁ &gt; 0) → satura el hospital.
          El hospital saturado genera estrés social (κ₂ &gt; 0) → aumenta el crimen.
          El crimen alto provoca operativos y desvíos (−κ₃ · R) → reduce el tráfico.
          Esta retroalimentación negativa es el mecanismo autorregulador del sistema.
        </p>
      </div>
    </section>

    <!-- Laplace para T(t) -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">2</span>
        Solución analítica de Laplace — Ecuación de tráfico
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        Para el subsistema desacoplado de tráfico (κ₃ = 0), la ecuación es lineal de primer orden y
        tiene solución exacta por transformada de Laplace:
      </p>

      <div class="space-y-3 mb-4">
        <div>
          <p class="text-xs text-slate-400 mb-1">Ecuación original</p>
          <div class="eq-block">dT/dt = −γ_T · T(t) + V(t)</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 1 — Aplicar L{·}</p>
          <div class="eq-block">s·T(s) − T₀ = −γ_T·T(s) + V(s)</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 2 — Despejar T(s)</p>
          <div class="eq-block">T(s) = T₀ / (s + γ_T) + V(s) / (s + γ_T)</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Paso 3 — Antitransformada (convolución)</p>
          <div class="eq-block">T(t) = T₀·e^(−γ_T·t) + ∫₀ᵗ V(τ)·e^(−γ_T·(t−τ)) dτ

            [Respuesta libre] + [Convolución con forzamiento]</div>
        </div>
        <div>
          <p class="text-xs text-slate-400 mb-1">Implementación — cuadratura de trapecio</p>
          <div class="eq-block">T(t) ≈ T₀·e^(−γ_T·t) + h·Σ_{τ=0}^{t-h} V(τ)·e^(−γ_T·(t−τ))</div>
        </div>
      </div>

      <div class="p-3 bg-blue-50 rounded-lg border border-blue-100">
        <p class="text-xs font-semibold text-blue-700 mb-1">
          Uso en el sistema: comparación analítica vs numérica para T(t)
        </p>
        <p class="text-xs text-blue-600">
          La solución de Laplace se calcula independientemente y se compara con el resultado del
          RK4 del sistema acoplado completo. La diferencia cuantifica el efecto del acoplamiento
          κ₃·R(t) sobre el tráfico — la "corrección no lineal" que aporta el crimen a la dinámica vehicular.
        </p>
      </div>
    </section>

    <!-- Ecuación de Bernoulli -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">3</span>
        Modelo de Bernoulli — Saturación hospitalaria H(t)
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        El hospital no se comporta como un sistema lineal: cuando se acerca a la saturación, la
        capacidad de dar altas cae, lo que genera un colapso no lineal. La ecuación de Bernoulli
        captura este comportamiento:
      </p>

      <div class="eq-block mb-4">
        dH/dt = −a·H(t) + b·H²(t) + A(t) + κ₁·T(t)

        Bernoulli con n=2: no lineal, tiene punto de equilibrio inestable H* = a/b
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <p class="text-xs font-semibold text-slate-600 mb-2">Análisis de equilibrio</p>
          <div class="eq-block text-xs">
            dH/dt = 0 con A(t) = A₀ →
            H*₁ = 0 [estable]
            H*₂ = a/b ≈ 0.82 [inestable]

            Si H &lt; H*₂: el sistema converge a H=0
            Si H &gt; H*₂: el sistema DIVERGE (colapso)
          </div>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-600 mb-2">Linealización para Laplace</p>
          <div class="eq-block text-xs">
            Si H &lt;&lt; H*₂ (H &lt; 0.4):
            b·H² &lt;&lt; a·H → ignorar término cuadrático

            dH/dt ≈ −a·H + A(t) [lineal]

            → Misma estructura que T(t):
            H(t) ≈ H₀·e^(−a·t) + ∫A(τ)·e^(−a·(t−τ))dτ
          </div>
        </div>
      </div>

      <div class="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <p class="text-xs text-amber-800 font-semibold mb-1">Calibración automática de a y b</p>
        <p class="text-xs text-amber-700">
          <strong>a</strong> = tasa de altas ≈ 0.08 + f(incidentes) [h⁻¹, estimado desde densidad de incidentes] <br>
          <strong>b</strong> = a / H_crítico, donde H_crítico = 0.82 (umbral de colapso estándar en hospitales de
          urgencias)
        </p>
      </div>
    </section>

    <!-- RK4 del sistema acoplado -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">4</span>
        Runge-Kutta 4 — Sistema acoplado T-H-R
      </h2>

      <p class="text-sm text-slate-600 mb-4">
        El sistema acoplado completo no tiene solución analítica cerrada (la ecuación de H incluye H²
        y los acoplamientos κ₁, κ₂, κ₃ crean no linealidades cruzadas). Se resuelve con RK4 vectorial:
      </p>

      <div class="eq-block mb-4">
        // Estado vectorial en el paso n
        yₙ = [Tₙ, Hₙ, Rₙ]ᵀ

        // Función de derivadas del sistema
        f(t, y) = [dT/dt, dH/dt, dR/dt]ᵀ

        // Etapas del RK4 (vectores de dimensión 3)
        k₁ = f(tₙ, yₙ)
        k₂ = f(tₙ+h/2, yₙ + h/2·k₁)
        k₃ = f(tₙ+h/2, yₙ + h/2·k₂)
        k₄ = f(tₙ+h, yₙ + h·k₃)

        // Actualización
        yₙ₊₁ = yₙ + (h/6)·(k₁ + 2k₂ + 2k₃ + k₄)

        Error global: O(h⁴) — cuatro veces más preciso que Euler por paso
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-3 py-2 text-left text-slate-500 font-semibold border-b">Aspecto</th>
              <th class="px-3 py-2 text-left text-amber-600 font-semibold border-b">Euler (O(h))</th>
              <th class="px-3 py-2 text-left text-violet-600 font-semibold border-b">RK4 (O(h⁴))</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Error típico (h=0.1h)</td>
              <td class="px-3 py-2 text-red-600">~0.5%</td>
              <td class="px-3 py-2 text-emerald-700">&lt;0.001%</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Estabilidad (sistema acoplado)</td>
              <td class="px-3 py-2 text-red-600">Requiere h &lt; 1/γ_T</td>
              <td class="px-3 py-2 text-emerald-700">Estable con h más grande</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Coste por paso</td>
              <td class="px-3 py-2 text-emerald-700">1 evaluación de f</td>
              <td class="px-3 py-2 text-red-600">4 evaluaciones de f</td>
            </tr>
            <tr>
              <td class="px-3 py-2 font-medium text-slate-600">Manejo de Bernoulli (H²)</td>
              <td class="px-3 py-2 text-red-600">Puede divergir antes de H*</td>
              <td class="px-3 py-2 text-emerald-700">Detecta el colapso correctamente</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Estimación automática de parámetros -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">5</span>
        Estimación automática de parámetros — Sin sliders
      </h2>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="space-y-2">
          <p class="text-xs font-semibold text-blue-700 border-b border-blue-100 pb-1">🚗 Tráfico</p>
          <p class="text-xs text-slate-600"><strong>γ_T</strong> desde el área de la zona:<br>
            Zonas pequeñas = disipación lenta.<br>
            Zonas grandes = disipación rápida.</p>
          <div class="eq-block text-[11px]">
            γ_T = 0.08 + f(área) · 0.05
          </div>
          <p class="text-xs text-slate-600"><strong>V(t)</strong>: gaussianas en 7h, 13h, 18h calibradas por Google Maps
            / INEGI DENUE.</p>
        </div>

        <div class="space-y-2">
          <p class="text-xs font-semibold text-amber-700 border-b border-amber-100 pb-1">🏥 Hospital</p>
          <p class="text-xs text-slate-600"><strong>a</strong> desde densidad de incidentes:<br>
            Más incidentes → más flujo → tasa de altas mayor.</p>
          <div class="eq-block text-[11px]">
            a = 0.08 + λ · 0.02
            b = a / 0.82
          </div>
          <p class="text-xs text-slate-600"><strong>A(t)</strong>: pico nocturno (urgencias, 22-2h) + pico matutino
            (consultas, 8-10h) — IMSS/ISSSTE.</p>
        </div>

        <div class="space-y-2">
          <p class="text-xs font-semibold text-red-700 border-b border-red-100 pb-1">🔒 Crimen</p>
          <p class="text-xs text-slate-600"><strong>β</strong> por regresión lineal:<br>
            ln(R) = ln(R₀) − β·t → pendiente = −β.</p>
          <div class="eq-block text-[11px]">
            β = −Sxy/Sxx
            R² = 1 − SSres/SStot
          </div>
          <p class="text-xs text-slate-600"><strong>I(t)</strong>: reportes ciudadanos, datos INEGI ENVIPE, incidentes
            policiales.</p>
        </div>
      </div>

      <div class="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
        <p class="text-xs text-emerald-800 font-semibold mb-1">
          Principio: el sistema se calibra automáticamente desde datos observables
        </p>
        <p class="text-xs text-emerald-700">
          Ningún parámetro requiere ajuste manual. Con suficientes observaciones históricas (≥3 puntos por zona),
          el modelo estima β con R² &gt; 0.85. Para κ₁, κ₂, κ₃ se usan priors basados en literatura epidemiológica
          y criminológica urbana.
        </p>
      </div>
    </section>

    <!-- Predicción y acoplamiento -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">6</span>
        Predicción y acoplamiento — Impacto cruzado entre variables
      </h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <p class="text-xs font-semibold text-slate-700 mb-2">Predicción a 24h y 48h</p>
          <div class="eq-block text-xs">
            // Riesgo a t=24h (solución analítica)
            R(24) = R₀·e^(−β·24) + Σ Iᵢ·e^(−β(24−tᵢ))

            // Tráfico a t=24h (Laplace + convolución)
            T(24) ≈ T₀·e^(−γ_T·24) + Σ V(τ)·e^(−γ_T(24−τ))·h

            // Hospital a t=24h (RK4 — no tiene solución analítica cerrada)
            H(24) ≈ RK4(H₀, a, b, A, κ₁, T, 24)
          </div>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-700 mb-2">Índice compuesto de riesgo urbano</p>
          <div class="eq-block text-xs">
            // Ponderación por impacto social
            CRI(t) = 0.45·R(t) + 0.35·H(t) + 0.20·T(t)

            // Basado en:
            // R: mayor impacto en percepción de seguridad
            // H: impacto directo en salud pública
            // T: impacto en movilidad y calidad de vida

            // Umbral de emergencia: CRI > 0.66
            // Umbral de alerta: CRI > 0.33
          </div>
        </div>
      </div>

      <div class="p-3 bg-slate-50 rounded-lg">
        <p class="text-xs font-semibold text-slate-600 mb-2">Causalidad del sistema — flujo de impacto</p>
        <div class="flex items-center gap-2 text-xs overflow-x-auto pb-1">
          <span class="bg-blue-100 text-blue-700 px-2 py-1 rounded font-mono whitespace-nowrap">Accidente vial</span>
          <span class="text-slate-400">→</span>
          <span class="bg-blue-50 text-blue-600 px-2 py-1 rounded whitespace-nowrap">T(t) ↑</span>
          <span class="text-slate-400">→ κ₁ →</span>
          <span class="bg-amber-50 text-amber-700 px-2 py-1 rounded whitespace-nowrap">H(t) ↑</span>
          <span class="text-slate-400">→ κ₂ →</span>
          <span class="bg-red-50 text-red-700 px-2 py-1 rounded whitespace-nowrap">R(t) ↑</span>
          <span class="text-slate-400">→ −κ₃ →</span>
          <span class="bg-blue-50 text-blue-600 px-2 py-1 rounded whitespace-nowrap">T(t) ↓</span>
        </div>
      </div>
    </section>

    <!-- Integración con el sistema existente -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">7</span>
        Integración con el sistema existente
      </h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <p class="text-xs font-semibold text-slate-700 mb-2">Archivos nuevos (solo agregar)</p>
          <div class="space-y-1.5">
            <div v-for="f in [
              { name: 'src/models/integratedModel.ts', desc: 'Motor matemático T-H-R + Laplace + RK4' },
              { name: 'src/components/IntegratedPanel.vue', desc: 'Panel visual del sistema integrado' },
            ]" :key="f.name" class="flex items-start gap-2 p-2 bg-emerald-50 rounded text-[10px]">
              <span class="text-emerald-500 mt-0.5 flex-shrink-0">+</span>
              <div>
                <p class="font-mono text-emerald-800">{{ f.name }}</p>
                <p class="text-emerald-600">{{ f.desc }}</p>
              </div>
            </div>
          </div>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-700 mb-2">Archivos modificados</p>
          <div class="space-y-1.5">
            <div v-for="f in [
              { name: 'src/types/index.ts', desc: 'Interfaces: TrafficParams, HospitalParams, CouplingParams, IntegratedSnapshot' },
              { name: 'src/composables/useSimulation.ts', desc: 'Computed: integratedSimulation, allZonesIntegrated, integratedReport' },
              { name: 'src/views/SimulatorView.vue', desc: 'Nuevo tab T-H-R en panel derecho' },
              { name: 'Zone (types)', desc: 'Añadido T0 y H0 a cada zona' },
            ]" :key="f.name" class="flex items-start gap-2 p-2 bg-blue-50 rounded text-[10px]">
              <span class="text-blue-500 mt-0.5 flex-shrink-0">~</span>
              <div>
                <p class="font-mono text-blue-800">{{ f.name }}</p>
                <p class="text-blue-600">{{ f.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 p-3 bg-slate-50 rounded-lg">
        <p class="text-xs font-semibold text-slate-600 mb-1">Sin cambios en:</p>
        <p class="text-xs text-slate-500">
          <span class="font-mono">riskModel.ts</span> (intacto) ·
          <span class="font-mono">MapView.vue</span> (intacto) ·
          <span class="font-mono">RiskChart.vue</span> (intacto) ·
          <span class="font-mono">ZoneList.vue</span> (intacto) ·
          <span class="font-mono">reportGenerator.ts</span> (intacto)
        </p>
      </div>
    </section>

    <!-- Stack tecnológico -->
    <section class="card p-6">
      <h2 class="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <span
          class="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">8</span>
        Stack tecnológico
      </h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div v-for="t in [
          { name: 'Vue.js 3', desc: 'Frontend reactivo + Composition API', color: 'bg-emerald-50 border-emerald-200' },
          { name: 'TypeScript', desc: 'Tipado estático — interfaces para T, H, R', color: 'bg-blue-50 border-blue-200' },
          { name: 'Mapbox GL JS', desc: 'Mapa interactivo con capas INEGI', color: 'bg-purple-50 border-purple-200' },
          { name: 'Chart.js', desc: 'Gráficas comparativas de R(t)', color: 'bg-amber-50 border-amber-200' },
          { name: 'Tailwind CSS', desc: 'Estilos utilitarios responsivos', color: 'bg-pink-50 border-pink-200' },
          { name: 'RK4 propio', desc: 'Motor numérico implementado desde cero', color: 'bg-slate-50 border-slate-200' }
        ]" :key="t.name" class="border rounded-lg p-3" :class="t.color">
          <p class="text-xs font-semibold text-slate-800">{{ t.name }}</p>
          <p class="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{{ t.desc }}</p>
        </div>
      </div>
    </section>

  </div>
</template>