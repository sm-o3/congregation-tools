<template>
  <div>
    <!-- Issue Selection & Auto Assign Controls -->
    <v-card class="mb-4 rounded-xl border-thin" elevation="1">
      <v-card-text class="pa-4">
        <v-row align="center">
          <v-col cols="12" sm="7" md="6">
            <v-select
              v-model="selectedIssueKey"
              :items="issueOptions"
              item-title="label"
              item-value="key"
              label="Select Workbook Issue (Month)"
              variant="outlined"
              density="comfortable"
              hide-details
              prepend-inner-icon="mdi-book-open-variant"
              :loading="loadingIssues"
            />
          </v-col>
          <v-col cols="12" sm="5" md="6" class="d-flex ga-2 justify-end flex-wrap">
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
                :timings="item.timings"
                :congregation-name="congregationName"
                :use-auxiliary-classroom="useAuxiliaryClassroom"
                :assignments="item.assignments"
                :editable="true"
                :publishers="activePublishers"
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

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="3500">
      {{ snackbar.text }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { collection, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/config/firebase'
import { useAuthStore } from '@/stores/auth'
import { getMwbIndex, getMwbSchedule } from '@/utils/mwb'
import { logActivity } from '@/utils/logging'
import S140WeekCard from './S140WeekCard.vue'

const props = defineProps({
  congregationName: { type: String, default: '' },
  useAuxiliaryClassroom: { type: Boolean, default: false },
  parseWeekStartKey: { type: Function, required: true },
  computeWeekTimings: { type: Function, required: true }
})

const emit = defineEmits(['schedule-generated'])

const authStore = useAuthStore()

const DRAFT_STORAGE_KEY = 'oclm_draft_schedule_v1'

const loadingIssues = ref(false)
const generating = ref(false)
const saving = ref(false)
const issueOptions = ref([])
const selectedIssueKey = ref(null)
const activePublishers = ref([])
const draftWeeks = ref([])
const draftIssueMeta = ref(null)
const expandedPanels = ref([0])
const snackbar = ref({ show: false, text: '', color: 'success' })

const tamilIssueMonthNames = {
  1: 'ஜனவரி–பிப்ரவரி',
  3: 'மார்ச்–ஏப்ரல்',
  5: 'மே–ஜூன்',
  7: 'ஜூலை–ஆகஸ்ட்',
  9: 'செப்டம்பர்–அக்டோபர்',
  11: 'நவம்பர்–டிசம்பர்'
}

const draftIssueTitle = computed(() => {
  if (!draftIssueMeta.value) return ''
  const mLabel = tamilIssueMonthNames[draftIssueMeta.value.issueMonth] || ''
  return `${mLabel} ${draftIssueMeta.value.year}`.trim()
})

const loadIssuesAndPublishers = async () => {
  loadingIssues.value = true
  try {
    const [indexData, pubSnap] = await Promise.all([
      getMwbIndex(),
      getDocs(collection(db, 'publishers'))
    ])

    const tlIssues = (indexData.issues || [])
      .filter(i => Array.isArray(i.languages) && i.languages.includes('TL'))
      .sort((a, b) => (a.year - b.year) || (a.issue_month - b.issue_month))
      .map(i => ({
        key: `${i.year}-${String(i.issue_month).padStart(2, '0')}`,
        year: i.year,
        issueMonth: i.issue_month,
        label: `${tamilIssueMonthNames[i.issue_month] || i.issue_month} ${i.year}`
      }))

    issueOptions.value = tlIssues
    if (!selectedIssueKey.value && tlIssues.length > 0) {
      const now = new Date()
      const curY = now.getFullYear()
      const curIssueM = Math.floor(now.getMonth() / 2) * 2 + 1
      const currentKey = `${curY}-${String(curIssueM).padStart(2, '0')}`
      const found = tlIssues.find(i => i.key === currentKey)
      selectedIssueKey.value = found ? found.key : tlIssues[tlIssues.length - 1].key
    }

    activePublishers.value = pubSnap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.role !== 'Inactive Publisher' && p.role !== 'Removed' && p.role !== 'Children')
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
  const selectedOpt = issueOptions.value.find(i => i.key === selectedIssueKey.value)
  if (!selectedOpt) return

  generating.value = true
  try {
    const issue = await getMwbSchedule(selectedOpt.year, selectedOpt.issueMonth, 'TL')
    const pubs = activePublishers.value

    const elders = pubs.filter(p => p.role === 'Elder')
    const eldersAndMs = pubs.filter(p => p.role === 'Elder' || p.role === 'Ministerial Servant')
    const baptizedBrothers = pubs.filter(p => p.gender === 'Male' && p.role !== 'Un-Baptized Publisher')
    const allBrothers = pubs.filter(p => p.gender === 'Male')
    const allSisters = pubs.filter(p => p.gender === 'Female')
    const serviceOverseerName = getServiceOverseerName()

    const cursors = {
      elder: 0,
      elderMs: 0,
      baptizedBro: 0,
      brother: 0,
      sister: 0
    }

    const pickFrom = (pool, cursorKey, usedSet) => {
      if (!pool || pool.length === 0) return ''
      for (let attempt = 0; attempt < pool.length; attempt++) {
        const idx = (cursors[cursorKey] + attempt) % pool.length
        const candidate = pool[idx].name
        if (!usedSet.has(candidate)) {
          cursors[cursorKey] = (idx + 1) % pool.length
          usedSet.add(candidate)
          return candidate
        }
      }
      const fallback = pool[cursors[cursorKey] % pool.length].name
      cursors[cursorKey] = (cursors[cursorKey] + 1) % pool.length
      return fallback
    }

    const generated = issue.weeks.map((wb, wIdx) => {
      const used = new Set()

      const chairman = pickFrom(elders, 'elder', used)
      const auxCounselor = props.useAuxiliaryClassroom ? pickFrom(elders, 'elder', used) : ''
      const openingPrayer = pickFrom(baptizedBrothers, 'baptizedBro', used)

      const tParts = wb.sections?.treasures?.parts || []
      const pickTreasuresMain = (part) => {
        if (!part) return ''
        if (isServiceOverseerPart(part) && serviceOverseerName) {
          used.add(serviceOverseerName)
          return serviceOverseerName
        }
        if (isElderOnlyPart(part)) {
          return pickFrom(elders, 'elder', used)
        }
        return pickFrom(eldersAndMs, 'elderMs', used)
      }

      const treasuresTalk = pickTreasuresMain(tParts[0])
      const treasuresGems = pickTreasuresMain(tParts[1])
      const bibleReadingMain = pickFrom(allBrothers, 'brother', used)
      const bibleReadingAux = props.useAuxiliaryClassroom ? pickFrom(allBrothers, 'brother', used) : ''

      const mParts = wb.sections?.ministry?.parts || []
      const ministry = mParts.map((part, pIdx) => {
        if (isTalkPart(part)) {
          return {
            mainStudent: pickFrom(allBrothers, 'brother', used),
            mainAssistant: '',
            auxStudent: props.useAuxiliaryClassroom ? pickFrom(allBrothers, 'brother', used) : '',
            auxAssistant: ''
          }
        }
        // Alternate gender across student ministry parts; pair student & assistant with same gender
        const useFemale = (wIdx + pIdx) % 2 === 0 && allSisters.length >= 2
        const pool = useFemale ? allSisters : allBrothers
        const cKey = useFemale ? 'sister' : 'brother'
        return {
          mainStudent: pickFrom(pool, cKey, used),
          mainAssistant: pickFrom(pool, cKey, used),
          auxStudent: props.useAuxiliaryClassroom ? pickFrom(pool, cKey, used) : '',
          auxAssistant: props.useAuxiliaryClassroom ? pickFrom(pool, cKey, used) : ''
        }
      })

      const lParts = wb.sections?.living?.parts || []
      const living = lParts.map((part, idx) => {
        if (isBibleStudyPart(part, idx, lParts.length)) {
          return {
            assignee: '',
            conductor: pickFrom(elders, 'elder', used),
            reader: pickFrom(baptizedBrothers, 'baptizedBro', used)
          }
        }
        let assignee = ''
        if (isServiceOverseerPart(part) && serviceOverseerName) {
          used.add(serviceOverseerName)
          assignee = serviceOverseerName
        } else if (isElderOnlyPart(part)) {
          assignee = pickFrom(elders, 'elder', used)
        } else {
          assignee = pickFrom(eldersAndMs, 'elderMs', used)
        }
        return {
          assignee,
          conductor: '',
          reader: ''
        }
      })

      const closingPrayer = pickFrom(baptizedBrothers, 'baptizedBro', used)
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
    snackbar.value = { show: true, text: `Generated draft schedule for ${generated.length} weeks.`, color: 'success' }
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
    snackbar.value = { show: true, text: 'OCLM schedule saved to Firestore!', color: 'success' }
    emit('schedule-generated', firstWeekId)
  } catch (err) {
    console.error('Error saving OCLM schedule:', err)
    snackbar.value = { show: true, text: 'Failed to save OCLM schedule.', color: 'error' }
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadIssuesAndPublishers()
  loadDraftFromLocal()
})
</script>
