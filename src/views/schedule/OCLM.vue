<template>
  <div>
    <v-row class="mb-4">
      <v-col cols="12">
        <h1 class="text-h4 font-weight-bold">Our Christian Life and Ministry (OCLM)</h1>
      </v-col>
    </v-row>

    <!-- Navigation Tabs -->
    <v-tabs v-model="activeTab" color="primary" class="mb-6" show-arrows>
      <v-tab v-if="!isEditorPublisher" value="overview">Overview</v-tab>
      <v-tab value="schedule">Schedule</v-tab>
      <v-tab v-if="authStore.isAdmin" value="generator">Generator</v-tab>
      <v-tab v-if="!hideWorkbooks" value="workbooks">Workbooks</v-tab>
    </v-tabs>

    <v-window v-model="activeTab">
      <!-- Tab 1: Overview Placeholder -->
      <v-window-item v-if="!isEditorPublisher" value="overview">
        <v-card variant="outlined" class="rounded-xl pa-8 text-center bg-surface">
          <v-icon size="80" color="primary" class="mb-4">mdi-book-open-variant</v-icon>
          <h2 class="text-h5 font-weight-bold mb-2">OCLM Overview</h2>
          <p class="text-body-1 text-medium-emphasis max-width-600 mx-auto">
            View monthly and annual summaries for Treasures From God's Word, Field Ministry parts, and Living as Christians.
          </p>
          <v-chip color="primary" variant="tonal" class="mt-4 font-weight-bold">
            Overview Module Ready
          </v-chip>
        </v-card>
      </v-window-item>

      <!-- Tab 2: Schedule Placeholder -->
      <v-window-item value="schedule">
        <v-card variant="outlined" class="rounded-xl pa-8 text-center bg-surface">
          <v-icon size="80" color="info" class="mb-4">mdi-calendar-clock</v-icon>
          <h2 class="text-h5 font-weight-bold mb-2">OCLM Meeting Schedule</h2>
          <p class="text-body-1 text-medium-emphasis max-width-600 mx-auto">
            View, assign, and print student assignments, talks, and meeting parts.
          </p>
          <v-chip color="info" variant="tonal" class="mt-4 font-weight-bold">
            Schedule Module Ready
          </v-chip>
        </v-card>
      </v-window-item>

      <!-- Tab 3: Generator Placeholder -->
      <v-window-item v-if="authStore.isAdmin" value="generator">
        <v-card variant="outlined" class="rounded-xl pa-8 text-center bg-surface">
          <v-icon size="80" color="warning" class="mb-4">mdi-cog-sync</v-icon>
          <h2 class="text-h5 font-weight-bold mb-2">OCLM Schedule Generator</h2>
          <p class="text-body-1 text-medium-emphasis max-width-600 mx-auto">
            Automatically generate balanced meeting schedules based on publisher qualifications and assignment history.
          </p>
          <v-chip color="warning" variant="tonal" class="mt-4 font-weight-bold">
            Generator Module Ready
          </v-chip>
        </v-card>
      </v-window-item>

      <!-- Tab 4: Workbooks (Active View) -->
      <v-window-item v-if="!hideWorkbooks" value="workbooks">
        <!-- Workbooks Header Controls -->
        <v-card class="mb-6 rounded-xl border-thin" elevation="1">
          <v-card-text class="pa-4">
            <v-row align="center" justify="space-between" class="ga-2">
              <!-- Top Left: Search Option -->
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model="searchQuery"
                  prepend-inner-icon="mdi-magnify"
                  label="Search weeks or workbook content..."
                  single-line
                  hide-details
                  density="comfortable"
                  variant="outlined"
                  clearable
                />
              </v-col>

              <!-- Top Right: Service Year Selector, Manual Sync & Import -->
              <v-col cols="12" sm="6" md="7" class="d-flex align-center justify-end flex-wrap ga-3">
                <v-select
                  v-model="selectedServiceYear"
                  :items="serviceYears"
                  label="Service Year"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                  style="max-width: 160px;"
                />

                <v-btn
                  color="primary"
                  variant="tonal"
                  prepend-icon="mdi-sync"
                  :loading="syncing"
                  @click="manualSyncWorkbooks"
                >
                  Sync Updates
                </v-btn>

                <input
                  type="file"
                  ref="fileInput"
                  accept=".json"
                  style="display: none"
                  @change="handleFileUpload"
                />

                <v-btn
                  color="success"
                  variant="flat"
                  prepend-icon="mdi-import"
                  :loading="importing"
                  @click="triggerFileInput"
                >
                  Import
                </v-btn>
              </v-col>
            </v-row>

            <v-alert
              v-if="syncMessage"
              :type="syncMessageType"
              variant="tonal"
              density="compact"
              class="mt-3 rounded-lg"
              closable
              @click:close="syncMessage = ''"
            >
              {{ syncMessage }}
            </v-alert>
          </v-card-text>
        </v-card>

        <!-- Expandable List of Service Year Weeks (S-140 Format) -->
        <v-card class="rounded-xl border-thin overflow-hidden" elevation="1">
          <v-card-title class="d-flex align-center bg-surface-variant py-3 px-4 text-subtitle-1 font-weight-bold flex-wrap ga-2">
            <v-icon icon="mdi-notebook-outline" class="mr-2" color="primary" />
            OCLM Workbooks (தமிழ்) - Service Year {{ selectedServiceYear - 1 }}-{{ selectedServiceYear }}
            <v-spacer />
            <v-progress-circular v-if="loadingWorkbooks" indeterminate size="20" width="2" color="primary" class="mr-2" />
            <v-chip size="small" color="primary" variant="tonal" class="font-weight-bold">
              {{ filteredWeeks.length }} Weeks
            </v-chip>
          </v-card-title>

          <v-card-text class="pa-0">
            <v-expansion-panels variant="accordion" multiple>
              <v-expansion-panel
                v-for="week in filteredWeeks"
                :key="week.id"
              >
                <v-expansion-panel-title class="py-3 px-4">
                  <div class="d-flex align-center flex-wrap ga-2 w-100">
                    <v-icon icon="mdi-calendar-week" color="primary" size="20" class="mr-1" />
                    <span class="font-weight-bold text-body-1">
                      {{ week.workbook ? week.workbook.week_title : week.label }}
                    </span>
                    <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold">
                      {{ week.monthName }} {{ week.year }}
                    </v-chip>
                    <v-chip
                      v-if="week.workbook?.bible_reading"
                      size="x-small"
                      color="teal"
                      variant="tonal"
                      class="font-weight-bold"
                    >
                      {{ week.workbook.bible_reading }}
                    </v-chip>
                    <v-chip
                      v-else
                      size="x-small"
                      color="grey"
                      variant="outlined"
                    >
                      Not Available
                    </v-chip>
                  </div>
                </v-expansion-panel-title>

                <v-expansion-panel-text class="pa-3 pa-sm-4">
                  <div v-if="week.workbook" class="s140-sheet">
                    <!-- S-140 Header -->
                    <div class="s140-top-header">
                      <div class="s140-cong-name">{{ authStore.congregationName || 'சபை' }}</div>
                      <div class="s140-doc-title">வார நாள் கூட்டத்திற்கான அட்டவணை</div>
                    </div>

                    <div class="s140-table-wrap">
                      <table class="s140-table">
                        <tbody>
                          <!-- Week & Chairman / Counselor -->
                          <tr class="s140-meta-row">
                            <td class="s140-time"></td>
                            <td class="s140-week-reading">
                              {{ week.workbook.week_title }}
                              <span v-if="week.workbook.bible_reading"> | {{ week.workbook.bible_reading }}</span>
                            </td>
                            <td class="s140-role-label">சேர்மன்:</td>
                            <td class="s140-slot" colspan="2"></td>
                          </tr>
                          <tr class="s140-meta-row">
                            <td class="s140-time"></td>
                            <td></td>
                            <td class="s140-role-label">துணை வகுப்பின் ஆலோசகர்:</td>
                            <td class="s140-slot" colspan="2"></td>
                          </tr>

                          <!-- Opening Song & Prayer -->
                          <tr>
                            <td class="s140-time">{{ week.timings.openingSong }}</td>
                            <td class="s140-part-title">பாட்டு {{ week.workbook.songs.opening ?? '-' }}</td>
                            <td class="s140-role-label">ஜெபம்:</td>
                            <td class="s140-slot" colspan="2"></td>
                          </tr>
                          <tr>
                            <td class="s140-time">{{ week.timings.openingComments }}</td>
                            <td class="s140-part-title" colspan="4">
                              ஆரம்பக் குறிப்புகள் ({{ week.workbook.opening_comments_minutes ?? 1 }} நிமி.)
                            </td>
                          </tr>

                          <!-- Section 1: Treasures -->
                          <tr class="s140-section-row">
                            <td colspan="3" class="s140-section-banner s140-treasures">
                              {{ week.workbook.sections.treasures.title || 'பைபிளில் இருக்கும் புதையல்கள்' }}
                            </td>
                            <td class="s140-hall-header">துணை வகுப்பு</td>
                            <td class="s140-hall-header">மெயின் ஹால்</td>
                          </tr>
                          <tr v-for="(part, idx) in week.workbook.sections.treasures.parts" :key="`t-${idx}`">
                            <td class="s140-time">{{ week.timings.treasures[idx] }}</td>
                            <td class="s140-part-title">
                              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
                              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
                            </td>
                            <td class="s140-role-label">
                              {{ idx === week.workbook.sections.treasures.parts.length - 1 ? 'மாணவர்:' : '' }}
                            </td>
                            <td class="s140-slot"></td>
                            <td class="s140-slot"></td>
                          </tr>

                          <!-- Section 2: Ministry -->
                          <tr class="s140-section-row">
                            <td colspan="3" class="s140-section-banner s140-ministry">
                              {{ week.workbook.sections.ministry.title || 'ஊழியத்தை நன்றாகச் செய்யுங்கள்' }}
                            </td>
                            <td class="s140-hall-header">துணை வகுப்பு</td>
                            <td class="s140-hall-header">மெயின் ஹால்</td>
                          </tr>
                          <tr v-for="(part, idx) in week.workbook.sections.ministry.parts" :key="`m-${idx}`">
                            <td class="s140-time">{{ week.timings.ministry[idx] }}</td>
                            <td class="s140-part-title">
                              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
                              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
                            </td>
                            <td class="s140-role-label">
                              {{ part.needs_assistant ? 'மாணவர் / உதவியாளர்:' : 'மாணவர்:' }}
                            </td>
                            <td class="s140-slot"></td>
                            <td class="s140-slot"></td>
                          </tr>

                          <!-- Section 3: Living as Christians -->
                          <tr class="s140-section-row">
                            <td colspan="5" class="s140-section-banner s140-living">
                              {{ week.workbook.sections.living.title || 'கிறிஸ்தவர்களாக வாழுங்கள்' }}
                            </td>
                          </tr>
                          <tr>
                            <td class="s140-time">{{ week.timings.middleSong }}</td>
                            <td class="s140-part-title" colspan="4">பாட்டு {{ week.workbook.songs.middle ?? '-' }}</td>
                          </tr>
                          <tr v-for="(part, idx) in week.workbook.sections.living.parts" :key="`l-${idx}`">
                            <td class="s140-time">{{ week.timings.living[idx] }}</td>
                            <td class="s140-part-title">
                              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
                              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
                            </td>
                            <td class="s140-role-label">
                              {{ isBibleStudyPart(part, idx, week.workbook.sections.living.parts.length) ? 'நடத்துபவர்/வாசிப்பவர்:' : '' }}
                            </td>
                            <td class="s140-slot" colspan="2"></td>
                          </tr>
                          <tr>
                            <td class="s140-time">{{ week.timings.concludingComments }}</td>
                            <td class="s140-part-title" colspan="4">
                              முடிவான குறிப்புகள் ({{ week.workbook.concluding_comments_minutes ?? 3 }} நிமி.)
                            </td>
                          </tr>
                          <tr>
                            <td class="s140-time">{{ week.timings.closingSong }}</td>
                            <td class="s140-part-title">பாட்டு {{ week.workbook.songs.closing ?? '-' }}</td>
                            <td class="s140-role-label">ஜெபம்:</td>
                            <td class="s140-slot" colspan="2"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <v-card v-else variant="outlined" class="rounded-lg pa-6 text-center bg-surface">
                    <v-icon size="36" color="grey" class="mb-2">mdi-book-off-outline</v-icon>
                    <div class="text-body-1 font-weight-medium">
                      Workbook not yet published for {{ week.monthName }} {{ week.year }}
                    </div>
                    <div class="text-caption text-medium-emphasis mt-1">
                      Click "Sync Updates" once the Tamil MWB workbook for this period is available.
                    </div>
                  </v-card>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>

            <!-- Empty Filter State -->
            <div v-if="filteredWeeks.length === 0" class="text-center pa-8">
              <v-icon size="48" color="medium-emphasis" class="mb-2">mdi-text-search</v-icon>
              <div class="text-medium-emphasis font-weight-bold">No weeks found matching search criteria</div>
            </div>
          </v-card-text>
        </v-card>
      </v-window-item>
    </v-window>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getMwbIndex, getMwbSchedule, getBimonthlyIssueMonth } from '@/utils/mwb'

const authStore = useAuthStore()
const isEditorPublisher = computed(() => authStore.isEditor && authStore.isPublisher)
const isEditorMS = computed(() => authStore.isEditor && authStore.isMS)
const hideWorkbooks = computed(() => authStore.isEditor && (authStore.isPublisher || authStore.isMS))

const getInitialTab = () => {
  if (isEditorPublisher.value) return 'schedule'
  if (isEditorMS.value) return 'overview'
  return 'workbooks'
}

const activeTab = ref(getInitialTab())

watch([isEditorPublisher, isEditorMS], () => {
  if (isEditorPublisher.value && (activeTab.value === 'overview' || activeTab.value === 'workbooks')) {
    activeTab.value = 'schedule'
  } else if (isEditorMS.value && activeTab.value === 'workbooks') {
    activeTab.value = 'overview'
  }
})

const searchQuery = ref('')
const importing = ref(false)
const syncing = ref(false)
const loadingWorkbooks = ref(false)
const syncMessage = ref('')
const syncMessageType = ref('info')
const fileInput = ref(null)
const workbookWeeksMap = ref({})
let cachedIndex = null

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth()
const defaultSY = currentMonth >= 8 ? currentYear + 1 : currentYear

const selectedServiceYear = ref(defaultSY)
const serviceYears = Array.from({ length: 10 }, (_, i) => 2024 + i)

const monthsNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const monthShortNames = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

const tamilMonthsMap = {
  'ஜனவரி': 0,
  'பிப்ரவரி': 1,
  'மார்ச்': 2,
  'ஏப்ரல்': 3,
  'மே': 4,
  'ஜூன்': 5,
  'ஜூலை': 6,
  'ஆகஸ்ட்': 7,
  'செப்டம்பர்': 8,
  'அக்டோபர்': 9,
  'நவம்பர்': 10,
  'டிசம்பர்': 11
}

const toLocalYmd = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const parseTamilWeekStartKey = (weekTitle, issueYear, issueMonth) => {
  if (!weekTitle) return null
  for (const [tMonth, mIdx] of Object.entries(tamilMonthsMap)) {
    if (weekTitle.startsWith(tMonth)) {
      const rest = weekTitle.slice(tMonth.length).trim()
      const dayMatch = rest.match(/^(\d+)/)
      if (!dayMatch) return null
      const day = Number(dayMatch[1])
      let year = issueYear
      if (issueMonth === 11 && mIdx === 0) year = issueYear + 1
      else if (issueMonth === 1 && mIdx === 11) year = issueYear - 1
      return toLocalYmd(new Date(year, mIdx, day))
    }
  }
  return null
}

const formatOffsetTime = (totalMinutes) => {
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

const computeWeekTimings = (wb) => {
  if (!wb) return null
  let mins = 0
  const openingSong = formatOffsetTime(mins)
  mins += 5
  const openingComments = formatOffsetTime(mins)
  mins += wb.opening_comments_minutes ?? 1

  const treasures = (wb.sections?.treasures?.parts || []).map((p) => {
    const t = formatOffsetTime(mins)
    mins += p.duration_minutes || 0
    return t
  })

  const ministry = (wb.sections?.ministry?.parts || []).map((p) => {
    const t = formatOffsetTime(mins)
    mins += (p.duration_minutes || 0) + 1 // +1 min counsel/transition
    return t
  })

  const middleSong = formatOffsetTime(mins)
  mins += 5

  const living = (wb.sections?.living?.parts || []).map((p) => {
    const t = formatOffsetTime(mins)
    mins += p.duration_minutes || 0
    return t
  })

  const concludingComments = formatOffsetTime(mins)
  mins += wb.concluding_comments_minutes ?? 3
  const closingSong = formatOffsetTime(mins)

  return {
    openingSong,
    openingComments,
    treasures,
    ministry,
    middleSong,
    living,
    concludingComments,
    closingSong
  }
}

const isBibleStudyPart = (part, idx, totalParts) => {
  if (part.duration_minutes === 30) return true
  if (part.title && part.title.includes('பைபிள் படிப்பு')) return true
  return idx === totalParts - 1
}

const ingestIssueIntoMap = (issue) => {
  if (!issue || !Array.isArray(issue.weeks)) return
  const nextMap = { ...workbookWeeksMap.value }
  issue.weeks.forEach((wb) => {
    const key = parseTamilWeekStartKey(wb.week_title, issue.year, issue.issue_month)
    if (key) {
      nextMap[key] = wb
    }
  })
  workbookWeeksMap.value = nextMap
}

// Get unique (year, issueMonth) pairs needed for a Service Year (Sep startYear -> Aug endYear)
const getServiceYearIssues = (endYear) => {
  const startYear = Number(endYear) - 1
  return [
    { year: startYear, issueMonth: 9 },
    { year: startYear, issueMonth: 11 },
    { year: Number(endYear), issueMonth: 1 },
    { year: Number(endYear), issueMonth: 3 },
    { year: Number(endYear), issueMonth: 5 },
    { year: Number(endYear), issueMonth: 7 }
  ]
}

const loadServiceYearWorkbooks = async ({ forceRefresh = false } = {}) => {
  loadingWorkbooks.value = true
  try {
    const pairs = getServiceYearIssues(selectedServiceYear.value)
    const CACHE_PREFIX = 'mwb_schedule_v2'

    // Check which issues are missing from localStorage (unless forceRefresh)
    const missingOrForced = pairs.filter(({ year, issueMonth }) => {
      if (forceRefresh) return true
      const cacheKey = `${CACHE_PREFIX}:${year}:${String(issueMonth).padStart(2, '0')}:TL`
      const raw = localStorage.getItem(cacheKey)
      if (raw) {
        try {
          ingestIssueIntoMap(JSON.parse(raw))
          return false
        } catch {
          return true
        }
      }
      return true
    })

    if (missingOrForced.length === 0) return

    // Fetch index once (or on forceRefresh) so we only request available TL issues
    if (!cachedIndex || forceRefresh) {
      try {
        cachedIndex = await getMwbIndex()
      } catch {
        cachedIndex = null
      }
    }

    let fetchedCount = 0
    for (const { year, issueMonth } of missingOrForced) {
      if (cachedIndex) {
        const entry = cachedIndex.issues.find(
          (i) => i.year === year && i.issue_month === issueMonth && i.languages.includes('TL')
        )
        if (!entry) continue
      }
      try {
        const issue = await getMwbSchedule(year, issueMonth, 'TL', { forceRefresh })
        ingestIssueIntoMap(issue)
        fetchedCount++
      } catch {
        // Ignore unavailable issues for future months
      }
    }

    if (forceRefresh) {
      syncMessageType.value = 'success'
      syncMessage.value = fetchedCount > 0
        ? `Synced ${fetchedCount} Tamil workbook issue(s) for Service Year ${selectedServiceYear.value - 1}-${selectedServiceYear.value}.`
        : 'All available Tamil workbooks are up to date.'
    }
  } finally {
    loadingWorkbooks.value = false
  }
}

const manualSyncWorkbooks = async () => {
  syncing.value = true
  syncMessage.value = ''
  try {
    await loadServiceYearWorkbooks({ forceRefresh: true })
  } catch (err) {
    console.error('Manual sync error:', err)
    syncMessageType.value = 'error'
    syncMessage.value = 'Failed to sync workbooks.'
  } finally {
    syncing.value = false
  }
}

// Calculate all Monday to Sunday week ranges for the selected Service Year (Sep 1 startYr -> Aug 31 endYr)
const serviceYearWeeks = computed(() => {
  const endYear = Number(selectedServiceYear.value)
  const startYear = endYear - 1

  const startDate = new Date(startYear, 8, 1) // Sep 1 startYear
  const endDate = new Date(endYear, 7, 31)   // Aug 31 endYear

  // Advance to first Monday on or after Sep 1
  let current = new Date(startDate)
  const dayOfWeek = current.getDay() // 0=Sun, 1=Mon...
  if (dayOfWeek !== 1) {
    const offset = (8 - dayOfWeek) % 7
    current.setDate(current.getDate() + offset)
  }

  const weeks = []

  while (current <= endDate) {
    const monday = new Date(current)
    const sunday = new Date(current)
    sunday.setDate(sunday.getDate() + 6)

    const mMonthShort = monthShortNames[monday.getMonth()]
    const sMonthShort = monthShortNames[sunday.getMonth()]

    let label = ''
    if (monday.getMonth() === sunday.getMonth()) {
      label = `${mMonthShort} ${monday.getDate()} - ${sunday.getDate()}`
    } else {
      label = `${mMonthShort} ${monday.getDate()} - ${sMonthShort} ${sunday.getDate()}`
    }

    const id = toLocalYmd(monday)
    const workbook = workbookWeeksMap.value[id] || null

    weeks.push({
      id,
      label,
      monthName: monthsNames[monday.getMonth()],
      year: monday.getFullYear(),
      startDateStr: monday.toLocaleDateString(),
      endDateStr: sunday.toLocaleDateString(),
      workbook,
      timings: computeWeekTimings(workbook)
    })

    // Advance 7 days to next Monday
    current.setDate(current.getDate() + 7)
  }

  return weeks
})

const filteredWeeks = computed(() => {
  let list = serviceYearWeeks.value
  if (searchQuery.value && searchQuery.value.trim() !== '') {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(w => {
      if (
        w.label.toLowerCase().includes(q) ||
        w.monthName.toLowerCase().includes(q) ||
        w.year.toString().includes(q)
      ) {
        return true
      }
      if (w.workbook) {
        if (
          (w.workbook.week_title || '').toLowerCase().includes(q) ||
          (w.workbook.bible_reading || '').toLowerCase().includes(q)
        ) {
          return true
        }
        const allParts = [
          ...(w.workbook.sections?.treasures?.parts || []),
          ...(w.workbook.sections?.ministry?.parts || []),
          ...(w.workbook.sections?.living?.parts || [])
        ]
        if (allParts.some(p => (p.title || '').toLowerCase().includes(q))) {
          return true
        }
      }
      return false
    })
  }
  return list
})

const triggerFileInput = () => {
  if (fileInput.value) fileInput.value.click()
}

const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  importing.value = true
  try {
    const text = await file.text()
    const parsed = JSON.parse(text)
    if (parsed && Array.isArray(parsed.weeks) && parsed.year && parsed.issue_month) {
      const mm = String(getBimonthlyIssueMonth(Number(parsed.issue_month))).padStart(2, '0')
      const cacheKey = `mwb_schedule_v2:${parsed.year}:${mm}:TL`
      localStorage.setItem(cacheKey, JSON.stringify(parsed))
      ingestIssueIntoMap(parsed)
      syncMessageType.value = 'success'
      syncMessage.value = `Imported ${parsed.weeks.length} weeks from ${file.name}.`
    } else {
      syncMessageType.value = 'error'
      syncMessage.value = 'Invalid MWB workbook JSON format.'
    }
  } catch (err) {
    console.error('Import failed:', err)
    syncMessageType.value = 'error'
    syncMessage.value = `Failed to import ${file.name}.`
  } finally {
    importing.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

watch(selectedServiceYear, () => {
  if (!hideWorkbooks.value) {
    loadServiceYearWorkbooks()
  }
})

onMounted(() => {
  if (!hideWorkbooks.value) {
    loadServiceYearWorkbooks()
  }
})
</script>

<style scoped>
.max-width-600 {
  max-width: 600px;
}

.s140-sheet {
  border: 1px solid rgba(var(--v-border-color), 0.25);
  border-radius: 10px;
  overflow: hidden;
  background: rgb(var(--v-theme-surface));
}

.s140-top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 2px solid #575A5D;
  font-weight: 700;
}

.s140-cong-name {
  font-size: 1rem;
  color: rgb(var(--v-theme-on-surface));
}

.s140-doc-title {
  font-size: 0.95rem;
  color: #575A5D;
}

.s140-table-wrap {
  overflow-x: auto;
}

.s140-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.s140-table td {
  padding: 6px 10px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.14);
  vertical-align: middle;
}

.s140-time {
  width: 56px;
  color: #575A5D;
  font-weight: 600;
  white-space: nowrap;
}

.s140-week-reading {
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

.s140-part-title {
  font-weight: 500;
  color: rgb(var(--v-theme-on-surface));
}

.s140-duration {
  color: rgba(var(--v-theme-on-surface), 0.65);
  font-weight: 400;
  font-size: 0.82rem;
}

.s140-role-label {
  color: #575A5D;
  font-size: 0.8rem;
  text-align: right;
  white-space: nowrap;
}

.s140-slot {
  min-width: 120px;
  color: rgba(var(--v-theme-on-surface), 0.5);
}

.s140-section-banner {
  color: #ffffff;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  padding: 7px 12px !important;
}

.s140-treasures {
  background-color: #575A5D;
}

.s140-ministry {
  background-color: #BE8900;
}

.s140-living {
  background-color: #7E0024;
}

.s140-hall-header {
  color: #575A5D;
  font-weight: 700;
  font-size: 0.8rem;
  text-align: center;
  border-bottom: 1px solid #575A5D !important;
}
</style>
