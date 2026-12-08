<template>
  <div>
    <!-- Filter Header -->
    <v-card class="mb-4 rounded-xl border-thin" elevation="1">
      <v-card-text class="pa-4 d-flex align-center justify-space-between flex-wrap ga-3">
        <div class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-chart-box-outline</v-icon>
          <span class="text-h6 font-weight-bold">OCLM Assignment Analytics</span>
        </div>
        <div class="d-flex align-center ga-3 flex-wrap">
          <v-select
            v-model="selectedScope"
            :items="scopeOptions"
            item-title="title"
            item-value="value"
            label="Period"
            variant="outlined"
            density="compact"
            hide-details
            style="min-width: 190px;"
          />
          <v-btn
            color="primary"
            variant="tonal"
            prepend-icon="mdi-refresh"
            :loading="loading"
            @click="loadAnalytics"
          >
            Refresh
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <!-- Summary Stat Cards -->
    <v-row class="mb-4">
      <v-col cols="6" sm="3">
        <v-card variant="tonal" color="primary" class="rounded-xl pa-3 h-100">
          <div class="text-caption font-weight-bold text-primary">Scheduled Weeks</div>
          <div class="text-h4 font-weight-bold text-primary mt-1">{{ filteredWeeks.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card variant="tonal" color="indigo" class="rounded-xl pa-3 h-100">
          <div class="text-caption font-weight-bold text-indigo">Active Publishers</div>
          <div class="text-h4 font-weight-bold text-indigo mt-1">{{ activePublishers.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card variant="tonal" color="error" class="rounded-xl pa-3 h-100">
          <div class="text-caption font-weight-bold text-error">Missed (0 Assignments)</div>
          <div class="text-h4 font-weight-bold text-error mt-1">{{ missedPublishers.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" sm="3">
        <v-card variant="tonal" color="warning" class="rounded-xl pa-3 h-100">
          <div class="text-caption font-weight-bold text-warning">Repeatedly Used</div>
          <div class="text-h4 font-weight-bold text-warning mt-1">{{ repeatedlyUsedPublishers.length }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Missed & Repeatedly Used Panels -->
    <v-row class="mb-4">
      <!-- Who Missed -->
      <v-col cols="12" md="6">
        <v-card class="rounded-xl border-thin h-100" elevation="1">
          <v-card-title class="d-flex align-center bg-red-lighten-5 text-error py-3 px-4 text-subtitle-1 font-weight-bold">
            <v-icon class="mr-2" color="error">mdi-account-alert-outline</v-icon>
            Who Missed (No Assignments)
            <v-spacer />
            <v-chip size="small" color="error" variant="flat">{{ missedPublishers.length }}</v-chip>
          </v-card-title>
          <v-card-text class="pa-3" style="max-height: 280px; overflow-y: auto;">
            <div v-if="missedPublishers.length === 0" class="text-center pa-6 text-success font-weight-medium">
              <v-icon color="success" class="mr-1">mdi-check-circle</v-icon>
              All active publishers have been assigned!
            </div>
            <div v-else class="d-flex flex-wrap ga-2">
              <v-chip
                v-for="pub in missedPublishers"
                :key="pub.id"
                color="error"
                variant="tonal"
                size="small"
              >
                {{ pub.name }} ({{ pub.role || 'Publisher' }} · {{ pub.gender || '-' }})
              </v-chip>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Who Repeatedly Used -->
      <v-col cols="12" md="6">
        <v-card class="rounded-xl border-thin h-100" elevation="1">
          <v-card-title class="d-flex align-center bg-amber-lighten-5 text-amber-darken-4 py-3 px-4 text-subtitle-1 font-weight-bold">
            <v-icon class="mr-2" color="warning">mdi-repeat</v-icon>
            Repeatedly Used (High Frequency)
            <v-spacer />
            <v-chip size="small" color="warning" variant="flat">Avg: {{ averageAssignments.toFixed(1) }}</v-chip>
          </v-card-title>
          <v-card-text class="pa-0" style="max-height: 280px; overflow-y: auto;">
            <div v-if="repeatedlyUsedPublishers.length === 0" class="text-center pa-6 text-medium-emphasis">
              No high-frequency repeat assignments detected yet.
            </div>
            <v-list v-else density="compact">
              <v-list-item
                v-for="stat in repeatedlyUsedPublishers"
                :key="stat.id"
                border
              >
                <v-list-item-title class="font-weight-bold">{{ stat.name }}</v-list-item-title>
                <v-list-item-subtitle class="text-caption">
                  {{ stat.role }} · Last: {{ stat.lastWeekTitle || '-' }}
                </v-list-item-subtitle>
                <template v-slot:append>
                  <v-chip color="warning" variant="tonal" size="small" class="font-weight-bold">
                    {{ stat.total }} times
                  </v-chip>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Full Assignment Frequency Table -->
    <v-card class="rounded-xl border-thin overflow-hidden" elevation="1">
      <v-card-title class="d-flex align-center justify-space-between flex-wrap ga-2 py-3 px-4 bg-surface-variant">
        <div class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-table-account</v-icon>
          <span class="text-subtitle-1 font-weight-bold">Publisher Assignment Frequency</span>
        </div>
        <v-text-field
          v-model="search"
          prepend-inner-icon="mdi-magnify"
          label="Search publisher..."
          single-line
          hide-details
          density="compact"
          variant="outlined"
          bg-color="surface"
          style="max-width: 260px;"
        />
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="publisherStats"
        :search="search"
        :loading="loading"
        density="comfortable"
        :sort-by="[{ key: 'total', order: 'desc' }]"
      >
        <template v-slot:item.total="{ item }">
          <v-chip
            size="small"
            :color="item.total === 0 ? 'error' : (item.total > averageAssignments + 1 ? 'warning' : 'primary')"
            variant="tonal"
            class="font-weight-bold"
          >
            {{ item.total }}
          </v-chip>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '@/config/firebase'

const loading = ref(false)
const search = ref('')
const activePublishers = ref([])
const savedWeeks = ref([])
const selectedScope = ref('all')

const serviceYears = Array.from({ length: 12 }, (_, i) => 2024 + i)
const scopeOptions = computed(() => [
  { title: 'All Scheduled Weeks', value: 'all' },
  ...serviceYears.map(y => ({ title: `Service Year ${y - 1}-${y}`, value: y }))
])

const headers = [
  { title: 'Publisher', key: 'name' },
  { title: 'Role', key: 'role' },
  { title: 'Total', key: 'total', align: 'center' },
  { title: 'Chairman / Prayer', key: 'chairmanPrayer', align: 'center' },
  { title: 'Treasures (1 & 2)', key: 'treasures', align: 'center' },
  { title: 'Bible Reading', key: 'bibleReading', align: 'center' },
  { title: 'Ministry Student', key: 'ministryStudent', align: 'center' },
  { title: 'Ministry Assistant', key: 'ministryAssistant', align: 'center' },
  { title: 'Living / CBS', key: 'livingCbs', align: 'center' },
  { title: 'Last Assigned', key: 'lastWeekTitle' }
]

const filteredWeeks = computed(() => {
  if (selectedScope.value === 'all') return savedWeeks.value
  const sy = Number(selectedScope.value)
  const startKey = `${sy - 1}-09-01`
  const endKey = `${sy}-08-31`
  return savedWeeks.value.filter(w => w.weekId >= startKey && w.weekId <= endKey)
})

const publisherStats = computed(() => {
  const map = new Map()
  activePublishers.value.forEach(p => {
    map.set(p.name.trim().toLowerCase(), {
      id: p.id,
      name: p.name,
      role: p.role || 'Publisher',
      gender: p.gender || '',
      total: 0,
      chairmanPrayer: 0,
      treasures: 0,
      bibleReading: 0,
      ministryStudent: 0,
      ministryAssistant: 0,
      livingCbs: 0,
      lastWeekId: '',
      lastWeekTitle: '-'
    })
  })

  const bump = (name, category, week) => {
    if (!name || typeof name !== 'string') return
    const key = name.trim().toLowerCase()
    const entry = map.get(key)
    if (!entry) return
    entry.total++
    entry[category]++
    if (!entry.lastWeekId || week.weekId > entry.lastWeekId) {
      entry.lastWeekId = week.weekId
      entry.lastWeekTitle = week.weekTitle || week.weekId
    }
  }

  const sortedWeeks = [...filteredWeeks.value].sort((a, b) => (a.weekId || '').localeCompare(b.weekId || ''))
  sortedWeeks.forEach(week => {
    const a = week.assignments || {}
    bump(a.chairman, 'chairmanPrayer', week)
    bump(a.auxCounselor, 'chairmanPrayer', week)
    bump(a.openingPrayer, 'chairmanPrayer', week)
    bump(a.closingPrayer, 'chairmanPrayer', week)
    bump(a.treasuresTalk, 'treasures', week)
    bump(a.treasuresGems, 'treasures', week)
    bump(a.bibleReadingMain, 'bibleReading', week)
    bump(a.bibleReadingAux, 'bibleReading', week)
    ;(a.ministry || []).forEach(m => {
      bump(m.mainStudent, 'ministryStudent', week)
      bump(m.auxStudent, 'ministryStudent', week)
      bump(m.mainAssistant, 'ministryAssistant', week)
      bump(m.auxAssistant, 'ministryAssistant', week)
    })
    ;(a.living || []).forEach(l => {
      bump(l.assignee, 'livingCbs', week)
      bump(l.conductor, 'livingCbs', week)
      bump(l.reader, 'livingCbs', week)
    })
  })

  return Array.from(map.values())
})

const averageAssignments = computed(() => {
  if (publisherStats.value.length === 0) return 0
  const sum = publisherStats.value.reduce((acc, s) => acc + s.total, 0)
  return sum / publisherStats.value.length
})

const missedPublishers = computed(() => {
  return publisherStats.value
    .filter(s => s.total === 0)
    .sort((a, b) => a.name.localeCompare(b.name))
})

const repeatedlyUsedPublishers = computed(() => {
  if (filteredWeeks.value.length === 0) return []
  const threshold = Math.max(2, Math.ceil(averageAssignments.value + 1))
  return publisherStats.value
    .filter(s => s.total >= threshold)
    .sort((a, b) => b.total - a.total)
})

const loadAnalytics = async () => {
  loading.value = true
  try {
    const [pubSnap, schedSnap] = await Promise.all([
      getDocs(collection(db, 'publishers')),
      getDocs(query(collection(db, 'schedules'), where('type', '==', 'oclm')))
    ])
    activePublishers.value = pubSnap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.role !== 'Inactive Publisher' && p.role !== 'Removed' && p.role !== 'Children')
    savedWeeks.value = schedSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (err) {
    console.error('Error loading OCLM analytics:', err)
  } finally {
    loading.value = false
  }
}

onMounted(loadAnalytics)

defineExpose({ loadAnalytics })
</script>
