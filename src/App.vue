<script setup lang="ts">
import { RouterView, RouterLink, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const isTheory = computed(() => route.path === '/teoria')
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <!-- Navbar -->
    <header class="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div class="max-w-screen-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <!-- Logo -->
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-400 rounded-lg flex items-center justify-center">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <div class="leading-none">
            <span class="font-semibold text-slate-800 text-sm block">Riesgo Urbano</span>
            <span class="text-xs text-slate-400">UTT · Modelado de Sistemas</span>
          </div>
        </div>

        <!-- Nav -->
        <nav class="flex items-center gap-1">
          <RouterLink to="/"
            class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            :class="!isTheory ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'">
            Simulador
          </RouterLink>
          <RouterLink to="/teoria"
            class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            :class="isTheory ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'">
            Marco Teórico
          </RouterLink>
        </nav>
      </div>
    </header>

    <!-- Content -->
    <main class="flex-1">
      <RouterView />
    </main>

    <!-- Footer -->
    <footer class="bg-white border-t border-slate-200 py-3 px-6 text-center">
      <p class="text-xs text-slate-400">
        Universidad Tecnológica de Tlaxcala · Modelado y Simulación de Sistemas Dinámicos · 2026
      </p>
    </footer>
  </div>
</template>
