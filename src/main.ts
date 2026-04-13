import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import SimulatorView from './views/SimulatorView.vue'
import AnalyticsView from './views/AnalyticsView.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: SimulatorView },
    { path: '/teoria', component: AnalyticsView }
  ]
})

createApp(App).use(router).mount('#app')