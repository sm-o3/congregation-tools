import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/config/firebase'

export const DEFAULT_THEME = {
  light: {
    primary: '#4F46E5',
    secondary: '#0EA5E9',
    accent: '#F59E0B',
    background: '#E8EEF7',
    surface: '#FFFFFF',
    text: '#0F172A',
    subtext: '#475569',
    glass: true
  },
  dark: {
    primary: '#60A5FA',
    secondary: '#A78BFA',
    accent: '#FBBF24',
    background: '#090D16',
    surface: '#131B2E',
    text: '#F1F5F9',
    subtext: '#94A3B8',
    glass: true
  }
}

function hexToRgbTriplet(hex, fallback = '255, 255, 255') {
  if (!hex || typeof hex !== 'string') return fallback
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return [r, g, b].some(Number.isNaN) ? fallback : `${r}, ${g}, ${b}`
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return [r, g, b].some(Number.isNaN) ? fallback : `${r}, ${g}, ${b}`
  }
  return fallback
}

const STORAGE_KEY = 'cong_custom_theme_config'

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      return {
        light: { ...DEFAULT_THEME.light, ...(parsed.light || {}) },
        dark: { ...DEFAULT_THEME.dark, ...(parsed.dark || {}) }
      }
    }
  } catch (e) {
    console.error('Error reading saved theme:', e)
  }
  return {
    light: { ...DEFAULT_THEME.light },
    dark: { ...DEFAULT_THEME.dark }
  }
}

export function saveThemeLocally(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch (e) {
    console.error('Error saving theme locally:', e)
  }
}

export function applyTheme(vuetifyTheme, config) {
  if (!vuetifyTheme || !config) return

  ['light', 'dark'].forEach((mode) => {
    const colors = config[mode]
    if (!colors) return
    const themeObj = vuetifyTheme.themes?.value?.[mode]
    if (!themeObj) return

    if (colors.primary) themeObj.colors.primary = colors.primary
    if (colors.secondary) themeObj.colors.secondary = colors.secondary
    if (colors.accent) themeObj.colors.accent = colors.accent
    if (colors.background) themeObj.colors.background = colors.background
    if (colors.surface) themeObj.colors.surface = colors.surface
    if (colors.text) {
      themeObj.colors['on-surface'] = colors.text
      themeObj.colors['on-background'] = colors.text
    }
    if (colors.subtext) {
      themeObj.colors['subtext'] = colors.subtext
    }
  })

  // Apply CSS custom properties for subtexts and text colors
  if (config.light?.subtext) {
    document.documentElement.style.setProperty('--app-subtext-light', config.light.subtext)
  }
  if (config.dark?.subtext) {
    document.documentElement.style.setProperty('--app-subtext-dark', config.dark.subtext)
  }
  if (config.light?.text) {
    document.documentElement.style.setProperty('--app-text-light', config.light.text)
  }
  if (config.dark?.text) {
    document.documentElement.style.setProperty('--app-text-dark', config.dark.text)
  }
  if (config.light?.background) {
    document.documentElement.style.setProperty('--app-bg-light', config.light.background)
    document.documentElement.style.setProperty('--app-bg-rgb-light', hexToRgbTriplet(config.light.background, '240, 242, 245'))
  }
  if (config.dark?.background) {
    document.documentElement.style.setProperty('--app-bg-dark', config.dark.background)
    document.documentElement.style.setProperty('--app-bg-rgb-dark', hexToRgbTriplet(config.dark.background, '15, 13, 26'))
  }
  if (config.light?.surface) {
    document.documentElement.style.setProperty('--app-surface-rgb-light', hexToRgbTriplet(config.light.surface, '255, 255, 255'))
  }
  if (config.dark?.surface) {
    document.documentElement.style.setProperty('--app-surface-rgb-dark', hexToRgbTriplet(config.dark.surface, '30, 27, 46'))
  }
  if (config.light?.primary) {
    document.documentElement.style.setProperty('--app-primary-rgb-light', hexToRgbTriplet(config.light.primary, '99, 102, 241'))
  }
  if (config.dark?.primary) {
    document.documentElement.style.setProperty('--app-primary-rgb-dark', hexToRgbTriplet(config.dark.primary, '129, 140, 248'))
  }
  if (config.light?.accent) {
    document.documentElement.style.setProperty('--app-accent-light', config.light.accent)
  }
  if (config.dark?.accent) {
    document.documentElement.style.setProperty('--app-accent-dark', config.dark.accent)
  }

  document.documentElement.classList.toggle('theme-glass-light', Boolean(config.light?.glass))
  document.documentElement.classList.toggle('theme-glass-dark', Boolean(config.dark?.glass))
}

export async function fetchRemoteTheme(vuetifyTheme) {
  try {
    const snap = await getDoc(doc(db, 'settings', 'theme'))
    if (snap.exists()) {
      const data = snap.data()
      const merged = {
        light: { ...DEFAULT_THEME.light, ...(data.light || {}) },
        dark: { ...DEFAULT_THEME.dark, ...(data.dark || {}) }
      }
      saveThemeLocally(merged)
      if (vuetifyTheme) {
        applyTheme(vuetifyTheme, merged)
      }
      return merged
    }
  } catch (err) {
    console.error('Error fetching remote theme:', err)
  }
  return null
}

export async function saveRemoteTheme(config) {
  saveThemeLocally(config)
  await setDoc(doc(db, 'settings', 'theme'), config, { merge: true })
}
