<template>
  <v-app>
    <template v-if="authStore.isAuthenticated && authStore.hasAccess">
      <AppBar @toggle-drawer="drawer = !drawer" />
      <NavigationDrawer v-model="drawer" />
      
      <v-main>
        <v-container :fluid="$vuetify.display.mdAndUp" :class="containerClass">
          <router-view />
        </v-container>
      </v-main>
    </template>
    
    <template v-else>
      <router-view />
    </template>
  </v-app>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay, useTheme } from 'vuetify'
import { useAuthStore } from '@/stores/auth'
import { getSavedTheme, applyTheme, fetchRemoteTheme } from '@/utils/theme'
import AppBar from '@/components/layout/AppBar.vue'
import NavigationDrawer from '@/components/layout/NavigationDrawer.vue'

const authStore = useAuthStore()
const route = useRoute()
const display = useDisplay()
const theme = useTheme()

onMounted(async () => {
  const localTheme = getSavedTheme()
  applyTheme(theme, localTheme)
  await fetchRemoteTheme(theme)
})

// Drawer state - open by default on desktop, closed on mobile
const drawer = ref(display.mdAndUp.value)

// Container class for responsive padding
const containerClass = computed(() => {
  if (display.xs.value) return 'pa-2' // Mobile: minimal padding
  if (display.sm.value) return 'pa-4' // Tablet: small padding
  return 'pa-6' // Desktop: normal padding
})

// Auto-close drawer on mobile when route changes
watch(() => route.path, () => {
  if (display.xs.value) {
    drawer.value = false
  }
})
</script>

<style>
/* Responsive font sizing */
html {
  font-size: 16px; /* Desktop default */
}

@media (max-width: 960px) {
  html {
    font-size: 14px; /* Tablet */
  }
}

@media (max-width: 600px) {
  html {
    font-size: 12px; /* Mobile */
  }
}

/* Ensure proper scaling */
.v-application {
  font-size: 1rem;
}

/* Custom sub-texts and dynamic theme variable support */
.v-theme--light .text-medium-emphasis,
.v-theme--light .text-grey-darken-1 {
  color: var(--app-subtext-light, #64748B) !important;
}

.v-theme--dark .text-medium-emphasis,
.v-theme--dark .text-grey-darken-1 {
  color: var(--app-subtext-dark, #94A3B8) !important;
}

/* Translucent Blur / Glassmorphism Theme Mode */
html.theme-glass-light .v-application.v-theme--light {
  background:
    radial-gradient(circle at 12% 18%, rgba(var(--app-primary-rgb-light, 99, 102, 241), 0.16), transparent 42%),
    radial-gradient(circle at 88% 80%, rgba(14, 165, 233, 0.14), transparent 45%),
    var(--app-bg-light, #E8EEF7) !important;
}

html.theme-glass-dark .v-application.v-theme--dark {
  background:
    radial-gradient(circle at 15% 15%, rgba(var(--app-primary-rgb-dark, 129, 140, 248), 0.18), transparent 45%),
    radial-gradient(circle at 85% 85%, rgba(167, 139, 250, 0.14), transparent 45%),
    var(--app-bg-dark, #090D16) !important;
}

html.theme-glass-light .v-theme--light .v-card:not(.v-card--variant-tonal):not([class*="bg-"]),
html.theme-glass-light .v-theme--light .v-app-bar,
html.theme-glass-light .v-theme--light .v-navigation-drawer,
html.theme-glass-light .v-theme--light .v-expansion-panel {
  background-color: rgba(var(--app-surface-rgb-light, 255, 255, 255), 0.72) !important;
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.58) !important;
  box-shadow: 0 8px 32px rgba(15, 23, 42, 0.08) !important;
}

html.theme-glass-light .v-overlay.v-theme--light .v-overlay__content > .v-card,
html.theme-glass-light .v-overlay.v-theme--light .v-overlay__content > .v-list,
html.theme-glass-light .v-overlay__content > .v-card.v-theme--light,
html.theme-glass-light .v-overlay__content > .v-list.v-theme--light {
  background-color: rgba(var(--app-surface-rgb-light, 255, 255, 255), 0.92) !important;
  color: var(--app-text-light, #0F172A) !important;
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(15, 23, 42, 0.12) !important;
  box-shadow: 0 14px 40px rgba(15, 23, 42, 0.16) !important;
}

html.theme-glass-dark .v-theme--dark .v-card:not(.v-card--variant-tonal):not([class*="bg-"]),
html.theme-glass-dark .v-theme--dark .v-app-bar,
html.theme-glass-dark .v-theme--dark .v-navigation-drawer,
html.theme-glass-dark .v-theme--dark .v-expansion-panel {
  background-color: rgba(var(--app-surface-rgb-dark, 19, 27, 46), 0.68) !important;
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35) !important;
}

html.theme-glass-dark .v-overlay.v-theme--dark .v-overlay__content > .v-card,
html.theme-glass-dark .v-overlay.v-theme--dark .v-overlay__content > .v-list,
html.theme-glass-dark .v-overlay__content > .v-card.v-theme--dark,
html.theme-glass-dark .v-overlay__content > .v-list.v-theme--dark {
  background-color: rgba(var(--app-surface-rgb-dark, 19, 27, 46), 0.92) !important;
  color: var(--app-text-dark, #F1F5F9) !important;
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.5) !important;
}
</style>
