<template>
  <div>
    <!-- Service Year, Issue Selection & Auto Assign Controls -->
    <v-card class="mb-4 rounded-xl border-thin" elevation="1">
      <v-card-text class="pa-4">
        <v-row align="center">
          <v-col cols="12" sm="4" md="3">
            <v-select
              v-model="selectedServiceYear"
              :items="serviceYearOptions"
              item-title="label"
              item-value="year"
              label="Service Year"
              variant="outlined"
              density="comfortable"
              hide-details
              prepend-inner-icon="mdi-calendar-range"
            />
          </v-col>
          <v-col cols="12" sm="5" md="5">
            <div class="d-flex align-center ga-2">
              <v-select
                v-model="selectedIssueKey"
                :items="filteredIssueOptions"
                item-title="label"
                item-value="key"
                :item-props="item => ({ disabled: !item.available })"
                label="Select Workbook Issue (Month)"
                variant="outlined"
                density="comfortable"
                hide-details
                prepend-inner-icon="mdi-book-open-variant"
                :loading="loadingIssues"
                no-data-text="No Tamil workbook issues synced for this service year"
                class="flex-grow-1"
              />
              <v-tooltip location="top" text="Skip Weeks (Assembly, Convention, Memorial)">
                <template v-slot:activator="{ props: tipProps }">
                  <v-badge
                    :model-value="skippedWeekIds.length > 0"
                    :content="skippedWeekIds.length"
                    color="error"
                    offset-x="4"
                    offset-y="4"
                  >
                    <v-btn
                      v-bind="tipProps"
                      :color="skippedWeekIds.length > 0 ? 'warning' : 'primary'"
                      variant="tonal"
                      icon="mdi-calendar-remove-outline"
                      size="large"
                      rounded="lg"
                      :disabled="!selectedIssueKey"
                      :loading="loadingCalendarWeeks"
                      @click="openSkipWeeksDialog"
                    />
                  </v-badge>
                </template>
              </v-tooltip>
            </div>
          </v-col>
          <v-col cols="12" sm="3" md="4" class="d-flex ga-2 justify-end flex-wrap">
            <v-btn
              color="primary"
              variant="flat"
              size="large"
              prepend-icon="mdi-auto-fix"
              :loading="generating"
              :disabled="!selectedIssueKey || activePublishers.length === 0"
              @click="autoAssignIssue"
            >
              Auto Assign
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Draft Schedule (S-140 Expandable Weeks) -->
    <v-card v-if="draftWeeks.length > 0" class="rounded-xl border-thin overflow-hidden" elevation="1">
      <v-card-title class="d-flex justify-space-between align-center flex-wrap ga-2 py-3 px-4 bg-surface-variant">
        <div class="d-flex align-center ga-2">
          <v-icon color="primary">mdi-file-document-edit-outline</v-icon>
          <span class="text-h6 font-weight-bold">
            Draft Schedule ({{ draftWeeks.length }} Weeks)
          </span>
          <v-chip v-if="draftIssueTitle" size="small" color="primary" variant="tonal" class="font-weight-bold">
            {{ draftIssueTitle }}
          </v-chip>
        </div>
        <div class="d-flex ga-2">
          <v-btn color="error" variant="tonal" prepend-icon="mdi-trash-can" @click="clearDraft">
            Clear Draft
          </v-btn>
          <v-btn color="success" variant="flat" prepend-icon="mdi-content-save" :loading="saving" @click="saveSchedule">
            Save to Schedule
          </v-btn>
        </div>
      </v-card-title>

      <v-card-text class="pa-0">
        <v-expansion-panels v-model="expandedPanels" variant="accordion" multiple>
          <v-expansion-panel
            v-for="(item, idx) in draftWeeks"
            :key="item.weekId"
            :value="idx"
          >
            <v-expansion-panel-title class="py-3 px-4">
              <div class="d-flex align-center flex-wrap ga-2 w-100">
                <v-icon icon="mdi-calendar-week" color="primary" size="20" class="mr-1" />
                <span class="font-weight-bold text-body-1">{{ item.workbook.week_title }}</span>
                <v-chip size="x-small" color="teal" variant="tonal" class="font-weight-bold">
                  {{ item.workbook.bible_reading }}
                </v-chip>
                <v-chip v-if="item.assignments?.chairman" size="x-small" color="indigo" variant="tonal">
                  சேர்மன்: {{ item.assignments.chairman }}
                </v-chip>
              </div>
            </v-expansion-panel-title>

            <v-expansion-panel-text class="pa-3 pa-sm-4">
              <S140WeekCard
                :workbook="item.workbook"
                :timings="computeWeekTimings(item.workbook)"
                :congregation-name="congregationName"
                :use-auxiliary-classroom="useAuxiliaryClassroom"
                :assignments="item.assignments"
                :editable="true"
                :publishers="activePublishers"
                :language="language"
              />
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>
    </v-card>

    <v-card v-else variant="outlined" class="rounded-xl pa-8 text-center bg-surface">
      <v-icon size="56" color="primary" class="mb-3">mdi-calendar-edit</v-icon>
      <div class="text-h6 font-weight-bold mb-1">OCLM Schedule Generator</div>
      <div class="text-body-2 text-medium-emphasis">
        Select a Tamil workbook issue above and click <strong>Auto Assign</strong> to generate an editable S-140 draft schedule.
      </div>
    </v-card>

    <!-- Skip Weeks Calendar Dialog -->
    <v-dialog v-model="skipWeeksDialog" max-width="780px" scrollable>
      <v-card class="rounded-xl overflow-hidden">
        <v-card-title class="bg-primary text-white pa-4 d-flex align-center justify-space-between">
          <div class="d-flex align-center ga-2">
            <v-icon>mdi-calendar-remove-outline</v-icon>
            <span class="font-weight-bold">Skip Weeks (Assembly / Convention / Memorial)</span>
          </div>
          <v-btn icon="mdi-close" variant="text" color="white" size="small" @click="skipWeeksDialog = false" />
        </v-card-title>
        <v-card-text class="pa-4">
          <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-4">
            <div class="text-body-2 text-medium-emphasis">
              Tap any highlighted week in the calendar to skip or include it in <strong>Auto Assign</strong>.
            </div>
            <v-chip v-if="skippedWeekIds.length > 0" color="warning" variant="tonal" size="small" class="font-weight-bold">
              {{ skippedWeekIds.length }} week(s) skipped
            </v-chip>
          </div>

          <v-row>
            <v-col v-for="calMonth in calendarMonths" :key="calMonth.key" cols="12" md="6">
              <v-card variant="outlined" class="rounded-lg pa-3">
                <div class="text-subtitle-1 font-weight-bold text-center mb-2 text-primary">
                  {{ calMonth.title }}
                </div>
                <div class="cal-weekdays">
                  <div v-for="d in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']" :key="d" class="cal-weekday-cell">
                    {{ d }}
                  </div>
                </div>
                <div
                  v-for="(row, rIdx) in calMonth.rows"
                  :key="rIdx"
                  class="cal-week-row"
                  :class="{
                    'cal-week-active': row.weekId && !skippedWeekIds.includes(row.weekId),
                    'cal-week-skipped': row.weekId && skippedWeekIds.includes(row.weekId),
                    'cal-week-clickable': !!row.weekId
                  }"
                  @click="row.weekId && toggleSkipWeek(row.weekId)"
                >
                  <div
                    v-for="(cell, cIdx) in row.days"
                    :key="cIdx"
                    class="cal-day-cell"
                    :class="{ 'cal-day-outside': !cell.inMonth }"
                  >
                    <span>{{ cell.day }}</span>
                  </div>
                  <v-icon
                    v-if="row.weekId"
                    size="16"
                    class="cal-week-status-icon"
                    :color="skippedWeekIds.includes(row.weekId) ? 'error' : 'primary'"
                  >
                    {{ skippedWeekIds.includes(row.weekId) ? 'mdi-close-circle' : 'mdi-check-circle' }}
                  </v-icon>
                </div>
              </v-card>
            </v-col>
          </v-row>

          <div v-if="issueWeeksForCalendar.length > 0" class="mt-4">
            <div class="text-caption font-weight-bold text-medium-emphasis mb-2">ISSUE WEEKS</div>
            <div class="d-flex flex-wrap ga-2">
              <v-chip
                v-for="wk in issueWeeksForCalendar"
                :key="wk.weekId"
                :color="skippedWeekIds.includes(wk.weekId) ? 'error' : 'primary'"
                :variant="skippedWeekIds.includes(wk.weekId) ? 'outlined' : 'tonal'"
                :prepend-icon="skippedWeekIds.includes(wk.weekId) ? 'mdi-calendar-remove' : 'mdi-calendar-check'"
                class="cursor-pointer"
                @click="toggleSkipWeek(wk.weekId)"
              >
                <span :class="{ 'text-decoration-line-through': skippedWeekIds.includes(wk.weekId) }">
                  {{ wk.label }}
                </span>
              </v-chip>
            </div>
          </div>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-btn v-if="skippedWeekIds.length > 0" variant="text" color="error" @click="skippedWeekIds = []">
            Clear Skipped
          </v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" @click="skipWeeksDialog = false">Done</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="3500">
      {{ snackbar.text }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { collection, query, where, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/config/firebase'
import { useAuthStore } from '@/stores/auth'
import { getMwbIndex, getMwbSchedule } from '@/utils/mwb'
import { getIssueMonthLabel } from '@/utils/oclmI18n'
import { logActivity } from '@/utils/logging'
import S140WeekCard from './S140WeekCard.vue'

const props = defineProps({
  congregationName: { type: String, default: '' },
  useAuxiliaryClassroom: { type: Boolean, default: false },
  language: { type: String, default: 'TL' },
  parseWeekStartKey: { type: Function, required: true },
  computeWeekTimings: { type: Function, required: true }
})

const emit = defineEmits(['schedule-generated'])

const authStore = useAuthStore()

const DRAFT_STORAGE_KEY = 'oclm_draft_schedule_v1'

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth()
const defaultSY = currentMonth >= 8 ? currentYear + 1 : currentYear

const selectedServiceYear = ref(defaultSY)
const serviceYearOptions = Array.from({ length: 12 }, (_, i) => {
  const y = 2024 + i
  return { label: `${y - 1}–${y}`, year: y }
})

const loadingIssues = ref(false)
const generating = ref(false)
const saving = ref(false)
const allIssues = ref([])
const selectedIssueKey = ref(null)
const activePublishers = ref([])
const savedWeeksHistory = ref([])
const draftWeeks = ref([])
const draftIssueMeta = ref(null)
const expandedPanels = ref([0])
const snackbar = ref({ show: false, text: '', color: 'success' })

// Skip Weeks Calendar state
const skipWeeksDialog = ref(false)
const loadingCalendarWeeks = ref(false)
const issueWeeksForCalendar = ref([])
const skippedWeekIds = ref([])

const tamilIssueMonthNames = {
  1: 'ஜனவரி–பிப்ரவரி',
  3: 'மார்ச்–ஏப்ரல்',
  5: 'மே–ஜூன்',
  7: 'ஜூலை–ஆகஸ்ட்',
  9: 'செப்டம்பர்–அக்டோபர்',
  11: 'நவம்பர்–டிசம்பர்'
}

const filteredIssueOptions = computed(() => {
  const sy = Number(selectedServiceYear.value)
  const slots = [
    { year: sy - 1, issueMonth: 9 },
    { year: sy - 1, issueMonth: 11 },
    { year: sy, issueMonth: 1 },
    { year: sy, issueMonth: 3 },
    { year: sy, issueMonth: 5 },
    { year: sy, issueMonth: 7 }
  ]
  return slots.map(slot => {
    const key = `${slot.year}-${String(slot.issueMonth).padStart(2, '0')}`
    const available = allIssues.value.some(i => i.key === key)
    const baseLabel = getIssueMonthLabel(slot.issueMonth, props.language)
    return {
      key,
      year: slot.year,
      issueMonth: slot.issueMonth,
      available,
      label: available ? baseLabel : `${baseLabel} (Not available)`
    }
  })
})

watch(filteredIssueOptions, (opts) => {
  const availOpts = opts.filter(o => o.available)
  if (availOpts.length === 0) {
    selectedIssueKey.value = null
    return
  }
  if (!availOpts.some(o => o.key === selectedIssueKey.value)) {
    const now = new Date()
    const curY = now.getFullYear()
    const curIssueM = Math.floor(now.getMonth() / 2) * 2 + 1
    const currentKey = `${curY}-${String(curIssueM).padStart(2, '0')}`
    const found = availOpts.find(i => i.key === currentKey)
    selectedIssueKey.value = found ? found.key : availOpts[availOpts.length - 1].key
  }
}, { immediate: true })

watch(selectedIssueKey, () => {
  skippedWeekIds.value = []
  issueWeeksForCalendar.value = []
})

const toYmd = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const toggleSkipWeek = (weekId) => {
  if (!weekId) return
  if (skippedWeekIds.value.includes(weekId)) {
    skippedWeekIds.value = skippedWeekIds.value.filter(id => id !== weekId)
  } else {
    skippedWeekIds.value = [...skippedWeekIds.value, weekId]
  }
}

const openSkipWeeksDialog = async () => {
  const selectedOpt = filteredIssueOptions.value.find(i => i.key === selectedIssueKey.value && i.available)
  if (!selectedOpt) return
  loadingCalendarWeeks.value = true
  try {
    const issue = await getMwbSchedule(selectedOpt.year, selectedOpt.issueMonth, props.language || 'TL')
    issueWeeksForCalendar.value = (issue.weeks || []).map((wb, wIdx) => {
      const weekId = props.parseWeekStartKey(wb.week_title, issue.year, issue.issue_month) || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}-w${wIdx + 1}`
      return {
        weekId,
        label: wb.week_title || weekId
      }
    })
    skipWeeksDialog.value = true
  } catch (err) {
    console.error('Error loading issue weeks for calendar:', err)
    snackbar.value = { show: true, text: 'Failed to load weeks for calendar.', color: 'error' }
  } finally {
    loadingCalendarWeeks.value = false
  }
}

const calendarMonths = computed(() => {
  const selectedOpt = filteredIssueOptions.value.find(i => i.key === selectedIssueKey.value)
  if (!selectedOpt) return []

  const weekIdSet = new Set(issueWeeksForCalendar.value.map(w => w.weekId))
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  return [selectedOpt.issueMonth, selectedOpt.issueMonth + 1].map(mNum => {
    const year = selectedOpt.year
    const mIdx = mNum - 1
    const firstDay = new Date(year, mIdx, 1)
    const lastDay = new Date(year, mIdx + 1, 0)

    // Monday-based grid start
    const startDow = firstDay.getDay() // 0=Sun..6=Sat
    const diffToMon = startDow === 0 ? -6 : 1 - startDow
    const cursor = new Date(year, mIdx, 1 + diffToMon)

    const rows = []
    while (cursor <= lastDay || rows.length < 4) {
      const mondayId = toYmd(cursor)
      const days = []
      for (let i = 0; i < 7; i++) {
        days.push({
          day: cursor.getDate(),
          inMonth: cursor.getMonth() === mIdx
        })
        cursor.setDate(cursor.getDate() + 1)
      }
      rows.push({
        weekId: weekIdSet.has(mondayId) ? mondayId : null,
        days
      })
      if (cursor > lastDay && cursor.getDay() === 1) break
    }

    return {
      key: `${year}-${mNum}`,
      title: `${monthNames[mIdx]} ${year}`,
      rows
    }
  })
})

const draftIssueTitle = computed(() => {
  if (!draftIssueMeta.value) return ''
  const mLabel = getIssueMonthLabel(draftIssueMeta.value.issueMonth, props.language)
  return `${mLabel} ${draftIssueMeta.value.year}`.trim()
})

const loadIssuesAndPublishers = async () => {
  loadingIssues.value = true
  try {
    const [indexData, pubSnap, schedSnap] = await Promise.all([
      getMwbIndex(),
      getDocs(collection(db, 'publishers')),
      getDocs(query(collection(db, 'schedules'), where('type', '==', 'oclm')))
    ])

    allIssues.value = (indexData.issues || [])
      .filter(i => Array.isArray(i.languages) && i.languages.includes(props.language || 'TL'))
      .sort((a, b) => (a.year - b.year) || (a.issue_month - b.issue_month))
      .map(i => ({
        key: `${i.year}-${String(i.issue_month).padStart(2, '0')}`,
        year: i.year,
        issueMonth: i.issue_month
      }))

    activePublishers.value = pubSnap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.role !== 'Inactive Publisher' && p.role !== 'Removed' && p.role !== 'Children')

    savedWeeksHistory.value = schedSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (err) {
    console.error('Error loading OCLM generator data:', err)
  } finally {
    loadingIssues.value = false
  }
}

const saveDraftToLocal = () => {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      issueMeta: draftIssueMeta.value,
      weeks: draftWeeks.value
    }))
  } catch {
    // Ignore storage quota errors
  }
}

const loadDraftFromLocal = () => {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.weeks) && parsed.weeks.length > 0) {
      draftIssueMeta.value = parsed.issueMeta || null
      draftWeeks.value = parsed.weeks
    }
  } catch {
    // Ignore parse errors
  }
}

watch(draftWeeks, () => {
  saveDraftToLocal()
}, { deep: true })

const clearDraft = () => {
  draftWeeks.value = []
  draftIssueMeta.value = null
  localStorage.removeItem(DRAFT_STORAGE_KEY)
}

const getServiceOverseerName = () => {
  const soName = authStore.congSettings?.serviceOverseer
  if (soName) {
    const matched = activePublishers.value.find(
      p => p.name && p.name.trim().toLowerCase() === soName.trim().toLowerCase()
    )
    return matched ? matched.name : soName
  }
  return ''
}

const isTalkPart = (part) => {
  const title = (part.title || '').toLowerCase()
  const notes = (part.notes || '').toLowerCase()
  return title.includes('பேச்சு') || title.includes('talk') || notes.includes('பேச்சு.')
}

const isElderOnlyPart = (part) => {
  const title = part.title || ''
  const notes = part.notes || ''
  return (
    title.includes('சபைத் தேவைகள்') ||
    title.includes('மூப்பர்') ||
    notes.includes('ஒரு மூப்பர் இதை நடத்துவார்') ||
    notes.includes('ஒரு மூப்பர்') ||
    notes.includes('மூப்பர்')
  )
}

const isServiceOverseerPart = (part) => {
  const title = part.title || ''
  const notes = part.notes || ''
  return title.includes('ஊழியக் கண்காணி') || notes.includes('ஊழியக் கண்காணி')
}

const isBibleStudyPart = (part, idx, totalParts) => {
  if (part.duration_minutes === 30) return true
  if (part.title && part.title.includes('பைபிள் படிப்பு')) return true
  return idx === totalParts - 1
}

const autoAssignIssue = async () => {
  const selectedOpt = filteredIssueOptions.value.find(i => i.key === selectedIssueKey.value)
  if (!selectedOpt) return

  generating.value = true
  try {
    const issue = await getMwbSchedule(selectedOpt.year, selectedOpt.issueMonth, props.language || 'TL')
    const pubs = activePublishers.value

    const elders = pubs.filter(p => p.role === 'Elder')
    const eldersAndMs = pubs.filter(p => p.role === 'Elder' || p.role === 'Ministerial Servant')
    const baptizedBrothers = pubs.filter(p => p.gender === 'Male' && p.role !== 'Un-Baptized Publisher')
    const allBrothers = pubs.filter(p => p.gender === 'Male')
    const allSisters = pubs.filter(p => p.gender === 'Female')
    const serviceOverseerName = getServiceOverseerName()

    // Build historical assignment tracker across all saved weeks (excluding the weeks being regenerated)
    const regeneratingWeekIds = new Set(
      issue.weeks.map((wb, wIdx) =>
        props.parseWeekStartKey(wb.week_title, issue.year, issue.issue_month) || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}-w${wIdx + 1}`
      )
    )

    const statsMap = new Map()
    const getPubStat = (name) => {
      const key = (name || '').trim().toLowerCase()
      if (!key) return null
      if (!statsMap.has(key)) {
        statsMap.set(key, {
          total: 0,
          lastOrder: -1,
          roles: {}
        })
      }
      return statsMap.get(key)
    }

    pubs.forEach(p => getPubStat(p.name))

    let orderSeq = 0
    const recordAssignment = (name, roleKey, seq) => {
      const st = getPubStat(name)
      if (!st) return
      st.total += 1
      st.lastOrder = seq
      st.roles[roleKey] = (st.roles[roleKey] || 0) + 1
    }

    const sortedHistory = [...savedWeeksHistory.value]
      .filter(w => !regeneratingWeekIds.has(w.weekId))
      .sort((a, b) => (a.weekId || '').localeCompare(b.weekId || ''))

    sortedHistory.forEach(w => {
      const seq = orderSeq++
      const a = w.assignments || {}
      recordAssignment(a.chairman, 'chairman', seq)
      recordAssignment(a.auxCounselor, 'auxCounselor', seq)
      recordAssignment(a.openingPrayer, 'prayer', seq)
      recordAssignment(a.closingPrayer, 'prayer', seq)
      recordAssignment(a.treasuresTalk, 'treasures1', seq)
      recordAssignment(a.treasuresGems, 'treasures2', seq)
      recordAssignment(a.bibleReadingMain, 'bibleReading', seq)
      recordAssignment(a.bibleReadingAux, 'bibleReading', seq)
      ;(a.ministry || []).forEach(m => {
        recordAssignment(m.mainStudent, 'ministryStudent', seq)
        recordAssignment(m.auxStudent, 'ministryStudent', seq)
        recordAssignment(m.mainAssistant, 'ministryAssistant', seq)
        recordAssignment(m.auxAssistant, 'ministryAssistant', seq)
      })
      ;(a.living || []).forEach((l, idx, arr) => {
        if (l.conductor || l.reader) {
          recordAssignment(l.conductor, 'cbsConductor', seq)
          recordAssignment(l.reader, 'cbsReader', seq)
        } else if (l.assignee) {
          recordAssignment(l.assignee, idx === arr.length - 1 ? 'cbsConductor' : 'living', seq)
        }
      })
    })

    // Fair selector: prioritizes (1) not used this week, (2) lowest count in this specific role,
    // (3) lowest total assignments overall, (4) longest time since last assignment
    const pickFairly = (pool, roleKey, usedThisWeek, seq) => {
      if (!pool || pool.length === 0) return ''
      const sorted = [...pool].sort((a, b) => {
        const usedA = usedThisWeek.has(a.name) ? 1 : 0
        const usedB = usedThisWeek.has(b.name) ? 1 : 0
        if (usedA !== usedB) return usedA - usedB

        const stA = getPubStat(a.name)
        const stB = getPubStat(b.name)

        const roleA = stA.roles[roleKey] || 0
        const roleB = stB.roles[roleKey] || 0
        if (roleA !== roleB) return roleA - roleB

        if (stA.total !== stB.total) return stA.total - stB.total

        if (stA.lastOrder !== stB.lastOrder) return stA.lastOrder - stB.lastOrder

        return a.name.localeCompare(b.name)
      })

      const chosen = sorted[0].name
      usedThisWeek.add(chosen)
      recordAssignment(chosen, roleKey, seq)
      return chosen
    }

    const avgRoleLoad = (pool, roleKey) => {
      if (!pool || pool.length === 0) return Infinity
      const sum = pool.reduce((acc, p) => {
        const st = getPubStat(p.name)
        return acc + (st.roles[roleKey] || 0) + st.total * 0.25
      }, 0)
      return sum / pool.length
    }

    const weeksToAssign = (issue.weeks || []).filter((wb, wIdx) => {
      const wkId = props.parseWeekStartKey(wb.week_title, issue.year, issue.issue_month) || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}-w${wIdx + 1}`
      return !skippedWeekIds.value.includes(wkId)
    })

    if (weeksToAssign.length === 0) {
      snackbar.value = { show: true, text: 'All weeks in this issue are skipped. Unskip at least one week.', color: 'warning' }
      return
    }

    const generated = weeksToAssign.map((wb, wIdx) => {
      const seq = orderSeq++
      const used = new Set()

      const chairman = pickFairly(eldersAndMs, 'chairman', used, seq)
      const auxCounselor = props.useAuxiliaryClassroom ? pickFairly(eldersAndMs, 'auxCounselor', used, seq) : ''
      const openingPrayer = pickFairly(baptizedBrothers, 'prayer', used, seq)

      const tParts = wb.sections?.treasures?.parts || []
      const pickTreasuresMain = (part, roleKey) => {
        if (!part) return ''
        if (isServiceOverseerPart(part) && serviceOverseerName) {
          used.add(serviceOverseerName)
          recordAssignment(serviceOverseerName, roleKey, seq)
          return serviceOverseerName
        }
        if (isElderOnlyPart(part)) {
          return pickFairly(elders, roleKey, used, seq)
        }
        return pickFairly(eldersAndMs, roleKey, used, seq)
      }

      const treasuresTalk = pickTreasuresMain(tParts[0], 'treasures1')
      const treasuresGems = pickTreasuresMain(tParts[1], 'treasures2')
      const bibleReadingMain = pickFairly(allBrothers, 'bibleReading', used, seq)
      const bibleReadingAux = props.useAuxiliaryClassroom ? pickFairly(allBrothers, 'bibleReading', used, seq) : ''

      const mParts = wb.sections?.ministry?.parts || []
      const ministry = mParts.map((part) => {
        if (isTalkPart(part)) {
          return {
            mainStudent: pickFairly(allBrothers, 'ministryStudent', used, seq),
            mainAssistant: '',
            auxStudent: props.useAuxiliaryClassroom ? pickFairly(allBrothers, 'ministryStudent', used, seq) : '',
            auxAssistant: ''
          }
        }
        // Choose Sisters or Brothers pool based on lower average load so both rotate fairly
        const sisLoad = allSisters.length >= 2 ? avgRoleLoad(allSisters, 'ministryStudent') : Infinity
        const broLoad = allBrothers.length >= 2 ? avgRoleLoad(allBrothers, 'ministryStudent') : Infinity
        const useFemale = sisLoad <= broLoad
        const pool = useFemale ? allSisters : allBrothers

        const mainStudent = pickFairly(pool, 'ministryStudent', used, seq)
        const mainAssistant = pickFairly(pool, 'ministryAssistant', used, seq)
        const auxStudent = props.useAuxiliaryClassroom ? pickFairly(pool, 'ministryStudent', used, seq) : ''
        const auxAssistant = props.useAuxiliaryClassroom ? pickFairly(pool, 'ministryAssistant', used, seq) : ''

        return {
          mainStudent,
          mainAssistant,
          auxStudent,
          auxAssistant
        }
      })

      const lParts = wb.sections?.living?.parts || []
      const living = lParts.map((part, idx) => {
        if (isBibleStudyPart(part, idx, lParts.length)) {
          return {
            assignee: '',
            conductor: pickFairly(eldersAndMs, 'cbsConductor', used, seq),
            reader: pickFairly(baptizedBrothers, 'cbsReader', used, seq)
          }
        }
        let assignee = ''
        if (isServiceOverseerPart(part) && serviceOverseerName) {
          used.add(serviceOverseerName)
          recordAssignment(serviceOverseerName, 'living', seq)
          assignee = serviceOverseerName
        } else if (isElderOnlyPart(part)) {
          assignee = pickFairly(elders, 'living', used, seq)
        } else {
          assignee = pickFairly(eldersAndMs, 'living', used, seq)
        }
        return {
          assignee,
          conductor: '',
          reader: ''
        }
      })

      const closingPrayer = pickFairly(baptizedBrothers, 'prayer', used, seq)
      const weekId = props.parseWeekStartKey(wb.week_title, issue.year, issue.issue_month) || `${issue.year}-${String(issue.issue_month).padStart(2, '0')}-w${wIdx + 1}`

      return {
        weekId,
        workbook: wb,
        timings: props.computeWeekTimings(wb),
        assignments: {
          chairman,
          auxCounselor,
          openingPrayer,
          treasuresTalk,
          treasuresGems,
          bibleReadingMain,
          bibleReadingAux,
          ministry,
          living,
          closingPrayer
        }
      }
    })

    draftIssueMeta.value = { year: issue.year, issueMonth: issue.issue_month }
    draftWeeks.value = generated
    expandedPanels.value = [0]
    snackbar.value = { show: true, text: `Generated fair-rotation draft for ${generated.length} weeks.`, color: 'success' }
  } catch (err) {
    console.error('Error generating OCLM schedule:', err)
    snackbar.value = { show: true, text: 'Failed to load workbook issue for generation.', color: 'error' }
  } finally {
    generating.value = false
  }
}

const saveSchedule = async () => {
  if (draftWeeks.value.length === 0) return
  saving.value = true
  try {
    const issueYear = draftIssueMeta.value?.year || new Date().getFullYear()
    const issueMonth = draftIssueMeta.value?.issueMonth || 1

    for (const item of draftWeeks.value) {
      await setDoc(doc(db, 'schedules', `oclm_${item.weekId}`), {
        type: 'oclm',
        weekId: item.weekId,
        weekTitle: item.workbook.week_title,
        issueYear,
        issueMonth,
        workbook: item.workbook,
        assignments: item.assignments,
        updatedAt: serverTimestamp(),
        updatedBy: authStore.user?.uid || null
      }, { merge: true })
    }

    await logActivity(
      authStore,
      'OCLM Schedule Saved',
      `Saved OCLM schedule for ${draftIssueTitle.value || `${issueYear}-${issueMonth}`} (${draftWeeks.value.length} weeks)`,
      issueMonth - 1,
      issueYear,
      null,
      { weekCount: draftWeeks.value.length }
    )

    const firstWeekId = draftWeeks.value[0]?.weekId
    clearDraft()
    await loadIssuesAndPublishers()
    snackbar.value = { show: true, text: 'OCLM schedule saved to Firestore!', color: 'success' }
    emit('schedule-generated', firstWeekId)
  } catch (err) {
    console.error('Error saving OCLM schedule:', err)
    snackbar.value = { show: true, text: 'Failed to save OCLM schedule.', color: 'error' }
  } finally {
    saving.value = false
  }
}

watch(() => props.language, () => {
  loadIssuesAndPublishers()
})

onMounted(() => {
  loadIssuesAndPublishers()
  loadDraftFromLocal()
})
</script>

<style scoped>
.cal-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr) 22px;
  gap: 2px;
  margin-bottom: 4px;
}

.cal-weekday-cell {
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  opacity: 0.65;
  padding: 2px 0;
}

.cal-week-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr) 22px;
  align-items: center;
  gap: 2px;
  padding: 3px 4px;
  border-radius: 8px;
  margin-bottom: 3px;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.cal-week-clickable {
  cursor: pointer;
}

.cal-week-active {
  background-color: rgba(var(--v-theme-primary), 0.14);
  border: 1px solid rgba(var(--v-theme-primary), 0.35);
}

.cal-week-active:hover {
  background-color: rgba(var(--v-theme-primary), 0.22);
}

.cal-week-skipped {
  background-color: rgba(var(--v-theme-error), 0.1);
  border: 1px dashed rgba(var(--v-theme-error), 0.45);
  opacity: 0.72;
}

.cal-week-skipped .cal-day-cell span {
  text-decoration: line-through;
}

.cal-day-cell {
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  padding: 4px 0;
}

.cal-day-outside {
  opacity: 0.35;
}

.cal-week-status-icon {
  justify-self: center;
}
</style>
