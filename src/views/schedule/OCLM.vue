<template>
  <div>
    <v-row class="mb-4">
      <v-col cols="12">
        <h1 class="text-h4 font-weight-bold">Our Christian Life and Ministry (OCLM)</h1>
      </v-col>
    </v-row>

    <!-- Navigation Tabs -->
    <v-tabs v-model="activeTab" color="primary" class="mb-6 oclm-tabs" grow>
      <v-tab v-if="!hideOverview" value="overview">Overview</v-tab>
      <v-tab value="schedule">Schedule</v-tab>
      <v-tab v-if="authStore.isAdmin" value="generator">Generator</v-tab>
      <v-tab v-if="!hideWorkbooks" value="workbooks">Workbooks</v-tab>
    </v-tabs>

    <v-window v-model="activeTab" :touch="false">
      <!-- Tab 1: Overview Analytics -->
      <v-window-item v-if="!hideOverview" value="overview">
        <OCLMOverview ref="overviewRef" />
      </v-window-item>

      <!-- Tab 2: Schedule (Single Week S-140 View) -->
      <v-window-item value="schedule">
        <v-card class="mb-4 rounded-xl border-thin" elevation="1">
          <v-card-text class="pa-3 pa-sm-4 d-flex align-center justify-space-between flex-wrap ga-3">
            <!-- Left: << Date Range >> -->
            <div class="d-flex align-center ga-1">
              <v-btn
                icon="mdi-chevron-double-left"
                variant="tonal"
                size="small"
                color="primary"
                title="Previous Week"
                @click="shiftScheduleWeek(-7)"
              />
              <v-btn
                variant="text"
                color="primary"
                class="font-weight-bold text-body-1 px-3 text-none"
                :title="isScheduleCurrentWeek ? 'Current Week' : 'Click to jump to Current Week'"
                @click="goToCurrentScheduleWeek"
              >
                {{ scheduleWeekDateLabel }}
              </v-btn>
              <v-btn
                icon="mdi-chevron-double-right"
                variant="tonal"
                size="small"
                color="primary"
                title="Next Week"
                @click="shiftScheduleWeek(7)"
              />
            </div>

            <!-- Right: Status & Export -->
            <div class="d-flex align-center ga-2 flex-wrap">
              <v-chip
                v-if="currentScheduleAssignments"
                color="success"
                variant="tonal"
                size="small"
                prepend-icon="mdi-check-circle"
              >
                Scheduled
              </v-chip>
              <v-chip
                v-else
                color="grey"
                variant="outlined"
                size="small"
              >
                Not Scheduled Yet
              </v-chip>
              <v-btn
                color="success"
                variant="tonal"
                prepend-icon="mdi-export"
                :loading="exportingDocx"
                :disabled="!currentScheduleWorkbook"
                @click="exportIssueS140"
              >
                Export
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <div v-if="loadingSchedule" class="text-center pa-8">
          <v-progress-circular indeterminate color="primary" />
        </div>

        <S140WeekCard
          v-else-if="currentScheduleWorkbook"
          :workbook="currentScheduleWorkbook"
          :timings="computeWeekTimings(currentScheduleWorkbook)"
          :congregation-name="authStore.congregationName"
          :use-auxiliary-classroom="useAuxiliaryClassroom"
          :assignments="currentScheduleAssignments"
          :editable="false"
          :language="oclmLanguage"
        />

        <v-card v-else variant="outlined" class="rounded-xl pa-8 text-center bg-surface">
          <v-icon size="56" color="grey" class="mb-3">mdi-calendar-blank-outline</v-icon>
          <div class="text-h6 font-weight-bold">
            No workbook or schedule found for {{ scheduleWeekInfo.label }}, {{ scheduleWeekInfo.year }}
          </div>
          <div class="text-body-2 text-medium-emphasis mt-1">
            Sync workbooks in the Workbooks tab or generate a schedule in the Generator tab.
          </div>
        </v-card>
      </v-window-item>

      <!-- Tab 3: Generator -->
      <v-window-item v-if="authStore.isAdmin" value="generator">
        <OCLMGenerator
          :congregation-name="authStore.congregationName"
          :use-auxiliary-classroom="useAuxiliaryClassroom"
          :language="oclmLanguage"
          :parse-week-start-key="parseTamilWeekStartKey"
          :compute-week-timings="computeWeekTimings"
          @schedule-generated="handleScheduleGenerated"
        />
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
                  :items="serviceYearOptions"
                  item-title="label"
                  item-value="year"
                  label="Service Year"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                  style="max-width: 180px;"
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
                  <S140WeekCard
                    v-if="week.workbook"
                    :workbook="week.workbook"
                    :timings="week.timings"
                    :congregation-name="authStore.congregationName"
                    :use-auxiliary-classroom="useAuxiliaryClassroom"
                    :editable="false"
                    :language="oclmLanguage"
                  />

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
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '@/config/firebase'
import { useAuthStore } from '@/stores/auth'
import { getMwbIndex, getMwbSchedule, getBimonthlyIssueMonth } from '@/utils/mwb'
import { parseOclmWeekStartKey } from '@/utils/oclmI18n'
import { downloadS140Docx } from '@/utils/s140Docx'
import S140WeekCard from '@/components/schedule/S140WeekCard.vue'
import OCLMGenerator from '@/components/schedule/OCLMGenerator.vue'
import OCLMOverview from '@/components/schedule/OCLMOverview.vue'

const authStore = useAuthStore()
const oclmLanguage = computed(() => authStore.oclmLanguage || 'TL')

const isEditorPublisher = computed(() => authStore.isEditor && authStore.isPublisher)
const isEditorMS = computed(() => authStore.isEditor && authStore.isMS)
const isRestrictedViewer = computed(() => authStore.isViewer && !authStore.isCircuitOverseer)
const hideOverview = computed(() => isRestrictedViewer.value || isEditorPublisher.value)
const hideWorkbooks = computed(() => isRestrictedViewer.value || (authStore.isEditor && (authStore.isPublisher || authStore.isMS)))

const getInitialTab = () => {
  if (isRestrictedViewer.value || isEditorPublisher.value) return 'schedule'
  if (isEditorMS.value) return 'overview'
  return 'schedule'
}

const activeTab = ref(getInitialTab())

watch([isRestrictedViewer, isEditorPublisher, isEditorMS], () => {
  if (isRestrictedViewer.value) {
    activeTab.value = 'schedule'
  } else if (isEditorPublisher.value && (activeTab.value === 'overview' || activeTab.value === 'workbooks')) {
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
const savedSchedulesMap = ref({})
const loadingSchedule = ref(false)
const exportingDocx = ref(false)
const auxClassroomFallback = ref(false)
const midweekTimeFallback = ref('18:30')
const overviewRef = ref(null)
let cachedIndex = null

const useAuxiliaryClassroom = computed(() => {
  if (authStore.congSettings && typeof authStore.congSettings.useAuxiliaryClassroom === 'boolean') {
    return authStore.congSettings.useAuxiliaryClassroom
  }
  return auxClassroomFallback.value
})

const midweekMeetingTime = computed(() => {
  return authStore.congSettings?.midweekMeetingTime || midweekTimeFallback.value || '18:30'
})

const getMondayOfWeek = (date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

const currentMonday = getMondayOfWeek(new Date())
const scheduleMonday = ref(new Date(currentMonday))

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth()
const defaultSY = currentMonth >= 8 ? currentYear + 1 : currentYear

const selectedServiceYear = ref(defaultSY)
const serviceYearOptions = Array.from({ length: 12 }, (_, i) => {
  const y = 2024 + i
  return { label: `${y - 1}–${y}`, year: y }
})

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
  return parseOclmWeekStartKey(weekTitle, issueYear, issueMonth)
}

const parseStartMinutes = (timeStr) => {
  if (!timeStr || !String(timeStr).includes(':')) return 18 * 60 + 30
  const [hStr, mStr] = String(timeStr).split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (isNaN(h) || isNaN(m)) return 18 * 60 + 30
  return h * 60 + m
}

const formatMeetingTime = (totalMinutes) => {
  const h24 = Math.floor(totalMinutes / 60) % 24
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const m = totalMinutes % 60
  return `${h12}:${String(m).padStart(2, '0')}`
}

const computeWeekTimings = (wb) => {
  if (!wb) return null
  let mins = parseStartMinutes(midweekMeetingTime.value)
  const openingSong = formatMeetingTime(mins)
  mins += 5
  const openingComments = formatMeetingTime(mins)
  mins += wb.opening_comments_minutes ?? 1

  const treasures = (wb.sections?.treasures?.parts || []).map((p) => {
    const t = formatMeetingTime(mins)
    mins += p.duration_minutes || 0
    return t
  })

  const ministry = (wb.sections?.ministry?.parts || []).map((p) => {
    const t = formatMeetingTime(mins)
    mins += (p.duration_minutes || 0) + 1 // +1 min counsel/transition
    return t
  })

  const middleSong = formatMeetingTime(mins)
  mins += 5

  const living = (wb.sections?.living?.parts || []).map((p) => {
    const t = formatMeetingTime(mins)
    mins += p.duration_minutes || 0
    return t
  })

  const concludingComments = formatMeetingTime(mins)
  mins += wb.concluding_comments_minutes ?? 3
  const closingSong = formatMeetingTime(mins)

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
    const lang = oclmLanguage.value
    const pairs = getServiceYearIssues(selectedServiceYear.value)
    const CACHE_PREFIX = 'mwb_schedule_v3'

    // Check which issues are missing from localStorage (unless forceRefresh)
    const missingOrForced = pairs.filter(({ year, issueMonth }) => {
      if (forceRefresh) return true
      const cacheKey = `${CACHE_PREFIX}:${year}:${String(issueMonth).padStart(2, '0')}:${lang}`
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

    // Fetch index once (or on forceRefresh) so we only request available issues for selected language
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
          (i) => i.year === year && i.issue_month === issueMonth && i.languages.includes(lang)
        )
        if (!entry) continue
      }
      try {
        const issue = await getMwbSchedule(year, issueMonth, lang, { forceRefresh })
        ingestIssueIntoMap(issue)
        fetchedCount++
      } catch {
        // Ignore unavailable issues for future months
      }
    }

    if (forceRefresh) {
      syncMessageType.value = 'success'
      syncMessage.value = fetchedCount > 0
        ? `Synced ${fetchedCount} (${lang}) workbook issue(s) for Service Year ${selectedServiceYear.value - 1}-${selectedServiceYear.value}.`
        : `All available (${lang}) workbooks are up to date.`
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
      const cacheKey = `mwb_schedule_v3:${parsed.year}:${mm}:TL`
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

const scheduleWeekInfo = computed(() => {
  const mon = scheduleMonday.value
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6)
  const mShort = monthShortNames[mon.getMonth()]
  const sShort = monthShortNames[sun.getMonth()]
  const label = mon.getMonth() === sun.getMonth()
    ? `${mShort} ${mon.getDate()} - ${sun.getDate()}`
    : `${mShort} ${mon.getDate()} - ${sShort} ${sun.getDate()}`
  return {
    weekId: toLocalYmd(mon),
    label,
    year: mon.getFullYear(),
    month: mon.getMonth() + 1
  }
})

const scheduleWeekDateLabel = computed(() => {
  return `${scheduleWeekInfo.value.label}, ${scheduleWeekInfo.value.year}`
})

const isScheduleCurrentWeek = computed(() => {
  return scheduleWeekInfo.value.weekId === toLocalYmd(currentMonday)
})

const shiftScheduleWeek = (days) => {
  const next = new Date(scheduleMonday.value)
  next.setDate(next.getDate() + days)
  scheduleMonday.value = next
}

const goToCurrentScheduleWeek = () => {
  scheduleMonday.value = new Date(currentMonday)
}

const currentScheduleRecord = computed(() => {
  return savedSchedulesMap.value[scheduleWeekInfo.value.weekId] || null
})

const currentScheduleWorkbook = computed(() => {
  const savedWb = currentScheduleRecord.value?.workbook || null
  const freshWb = workbookWeeksMap.value[scheduleWeekInfo.value.weekId] || null
  if (freshWb && savedWb && (savedWb.songs?.opening === null || savedWb.songs?.opening === undefined)) {
    return freshWb
  }
  return savedWb || freshWb
})

const currentScheduleAssignments = computed(() => {
  return currentScheduleRecord.value?.assignments || null
})

const ensureScheduleMonthWorkbook = async () => {
  const { weekId, year, month } = scheduleWeekInfo.value
  if (workbookWeeksMap.value[weekId]) return
  try {
    const issue = await getMwbSchedule(year, month, oclmLanguage.value, { forceRefresh: false })
    ingestIssueIntoMap(issue)
  } catch {
    // Ignore if unavailable for that month
  }
}

const loadSavedOclmSchedules = async () => {
  loadingSchedule.value = true
  try {
    const q = query(collection(db, 'schedules'), where('type', '==', 'oclm'))
    const snap = await getDocs(q)
    const map = {}
    snap.docs.forEach(d => {
      const data = d.data()
      if (data.weekId) {
        map[data.weekId] = { id: d.id, ...data }
      }
    })
    savedSchedulesMap.value = map
  } catch (err) {
    console.error('Error loading OCLM schedules:', err)
  } finally {
    loadingSchedule.value = false
  }
}

const loadMeetingSettingsFallback = async () => {
  try {
    if (typeof authStore.congSettings?.useAuxiliaryClassroom === 'boolean') {
      auxClassroomFallback.value = authStore.congSettings.useAuxiliaryClassroom
    }
    if (authStore.congSettings?.midweekMeetingTime) {
      midweekTimeFallback.value = authStore.congSettings.midweekMeetingTime
    }
    const snap = await getDoc(doc(db, 'settings', 'meetings'))
    if (snap.exists()) {
      const data = snap.data()
      if (typeof data.useAuxiliaryClassroom === 'boolean') {
        auxClassroomFallback.value = data.useAuxiliaryClassroom
      }
      if (data.midweekMeetingTime) {
        midweekTimeFallback.value = data.midweekMeetingTime
      }
    }
  } catch {
    // Ignore
  }
}

const handleScheduleGenerated = async (firstWeekId) => {
  await loadSavedOclmSchedules()
  overviewRef.value?.loadAnalytics?.()
  if (firstWeekId && /^\d{4}-\d{2}-\d{2}$/.test(firstWeekId)) {
    const [y, m, d] = firstWeekId.split('-').map(Number)
    scheduleMonday.value = new Date(y, m - 1, d)
  }
  activeTab.value = 'schedule'
}

const exportIssueS140 = async () => {
  exportingDocx.value = true
  try {
    const { year, month } = scheduleWeekInfo.value
    const issue = await getMwbSchedule(year, month, oclmLanguage.value, { forceRefresh: false })
    const weeks = issue.weeks.map((wb, wIdx) => {
      const weekId = parseTamilWeekStartKey(wb.week_title, issue.year, issue.issue_month) || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}-w${wIdx + 1}`
      return {
        weekId,
        workbook: wb,
        timings: computeWeekTimings(wb),
        assignments: savedSchedulesMap.value[weekId]?.assignments || null
      }
    })
    await downloadS140Docx({
      issueTitle: issue.title || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}`,
      congregationName: authStore.congregationName,
      weeks,
      useAuxiliaryClassroom: useAuxiliaryClassroom.value,
      language: oclmLanguage.value
    })
  } catch (err) {
    console.error('Error exporting S-140 docx:', err)
    alert('Failed to export S-140 document.')
  } finally {
    exportingDocx.value = false
  }
}

watch(oclmLanguage, () => {
  workbookWeeksMap.value = {}
  loadServiceYearWorkbooks()
  ensureScheduleMonthWorkbook()
})

watch(scheduleWeekInfo, () => {
  ensureScheduleMonthWorkbook()
})

watch(selectedServiceYear, () => {
  if (!hideWorkbooks.value) {
    loadServiceYearWorkbooks()
  }
})

onMounted(async () => {
  await Promise.all([
    loadMeetingSettingsFallback(),
    loadSavedOclmSchedules(),
    ensureScheduleMonthWorkbook()
  ])
  if (!hideWorkbooks.value) {
    loadServiceYearWorkbooks()
  }
})
</script>

<style scoped>
.max-width-600 {
  max-width: 600px;
}

@media (max-width: 600px) {
  .oclm-tabs :deep(.v-slide-group__content) {
    flex-wrap: wrap;
    justify-content: center;
  }

  .oclm-tabs :deep(.v-tab) {
    min-width: auto;
    padding: 0 10px;
    font-size: 0.78rem;
    flex: 1 1 auto;
  }
}
</style>
