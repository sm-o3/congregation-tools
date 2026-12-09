<template>
  <div class="s140-sheet">
    <!-- S-140 Header -->
    <div class="s140-top-header">
      <div class="s140-cong-name">{{ congregationName || 'சபை' }}</div>
      <div class="s140-doc-title">வார நாள் கூட்டத்திற்கான அட்டவணை</div>
    </div>

    <div class="s140-table-wrap">
      <table class="s140-table">
        <tbody>
          <!-- Week & Chairman -->
          <tr class="s140-meta-row">
            <td class="s140-time"></td>
            <td class="s140-week-reading">
              {{ workbook.week_title }}
              <span v-if="workbook.bible_reading"> | {{ workbook.bible_reading }}</span>
            </td>
            <td class="s140-role-label">சேர்மன்:</td>
            <td class="s140-slot" :colspan="useAuxiliaryClassroom ? 2 : 1">
              <template v-if="editable && assignments">
                <v-autocomplete
                  v-model="assignments.chairman"
                  :items="elderAndMsItems"
                  item-title="name"
                  item-value="name"
                  placeholder="சேர்மன்"
                  density="compact"
                  variant="underlined"
                  hide-details
                  clearable
                  class="s140-select"
                />
              </template>
              <span v-else class="s140-assigned-name">{{ assignments?.chairman || '' }}</span>
            </td>
          </tr>

          <!-- Auxiliary Class Counselor (only if useAuxiliaryClassroom) -->
          <tr v-if="useAuxiliaryClassroom" class="s140-meta-row">
            <td class="s140-time"></td>
            <td></td>
            <td class="s140-role-label">துணை வகுப்பின் ஆலோசகர்:</td>
            <td class="s140-slot" colspan="2">
              <template v-if="editable && assignments">
                <v-autocomplete
                  v-model="assignments.auxCounselor"
                  :items="elderAndMsItems"
                  item-title="name"
                  item-value="name"
                  placeholder="ஆலோசகர்"
                  density="compact"
                  variant="underlined"
                  hide-details
                  clearable
                  class="s140-select"
                />
              </template>
              <span v-else class="s140-assigned-name">{{ assignments?.auxCounselor || '' }}</span>
            </td>
          </tr>

          <!-- Opening Song & Prayer -->
          <tr>
            <td class="s140-time">{{ timings?.openingSong || '0:00' }}</td>
            <td class="s140-part-title">பாட்டு {{ workbook.songs?.opening ?? '-' }}</td>
            <td class="s140-role-label">ஜெபம்:</td>
            <td class="s140-slot" :colspan="useAuxiliaryClassroom ? 2 : 1">
              <template v-if="editable && assignments">
                <v-autocomplete
                  v-model="assignments.openingPrayer"
                  :items="baptizedBrotherItems"
                  item-title="name"
                  item-value="name"
                  placeholder="ஜெபம்"
                  density="compact"
                  variant="underlined"
                  hide-details
                  clearable
                  class="s140-select"
                />
              </template>
              <span v-else class="s140-assigned-name">{{ assignments?.openingPrayer || '' }}</span>
            </td>
          </tr>

          <!-- Opening Comments -->
          <tr>
            <td class="s140-time">{{ timings?.openingComments || '0:05' }}</td>
            <td class="s140-part-title" :colspan="useAuxiliaryClassroom ? 4 : 3">
              ஆரம்பக் குறிப்புகள் ({{ workbook.opening_comments_minutes ?? 1 }} நிமி.)
            </td>
          </tr>

          <!-- Section 1: Treasures -->
          <tr class="s140-section-row">
            <td colspan="3" class="s140-section-banner s140-treasures">
              {{ workbook.sections?.treasures?.title || 'பைபிளில் இருக்கும் புதையல்கள்' }}
            </td>
            <td v-if="useAuxiliaryClassroom" class="s140-hall-header">துணை வகுப்பு</td>
            <td class="s140-hall-header">மெயின் ஹால்</td>
          </tr>
          <tr v-for="(part, idx) in (workbook.sections?.treasures?.parts || [])" :key="`t-${idx}`">
            <td class="s140-time">{{ timings?.treasures?.[idx] || '0:00' }}</td>
            <td class="s140-part-title">
              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
            </td>
            <td class="s140-role-label">
              {{ isTreasuresBibleReading(part, idx) ? 'மாணவர்:' : '' }}
            </td>

            <!-- Part 1 (10 min talk) -->
            <template v-if="idx === 0">
              <td v-if="useAuxiliaryClassroom" class="s140-slot"></td>
              <td class="s140-slot">
                <template v-if="editable && assignments">
                  <v-autocomplete
                    v-model="assignments.treasuresTalk"
                    :items="elderAndMsItems"
                    item-title="name"
                    item-value="name"
                    placeholder="பெயர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </template>
                <span v-else class="s140-assigned-name">{{ assignments?.treasuresTalk || '' }}</span>
              </td>
            </template>

            <!-- Part 2 (Spiritual Gems) -->
            <template v-else-if="idx === 1">
              <td v-if="useAuxiliaryClassroom" class="s140-slot"></td>
              <td class="s140-slot">
                <template v-if="editable && assignments">
                  <v-autocomplete
                    v-model="assignments.treasuresGems"
                    :items="elderAndMsItems"
                    item-title="name"
                    item-value="name"
                    placeholder="பெயர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </template>
                <span v-else class="s140-assigned-name">{{ assignments?.treasuresGems || '' }}</span>
              </td>
            </template>

            <!-- Part 3 (Bible Reading) -->
            <template v-else>
              <td v-if="useAuxiliaryClassroom" class="s140-slot">
                <template v-if="editable && assignments">
                  <v-autocomplete
                    v-model="assignments.bibleReadingAux"
                    :items="brotherItems"
                    item-title="name"
                    item-value="name"
                    placeholder="துணை வகுப்பு"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </template>
                <span v-else class="s140-assigned-name">{{ assignments?.bibleReadingAux || '' }}</span>
              </td>
              <td class="s140-slot">
                <template v-if="editable && assignments">
                  <v-autocomplete
                    v-model="assignments.bibleReadingMain"
                    :items="brotherItems"
                    item-title="name"
                    item-value="name"
                    placeholder="மெயின் ஹால்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </template>
                <span v-else class="s140-assigned-name">{{ assignments?.bibleReadingMain || '' }}</span>
              </td>
            </template>
          </tr>

          <!-- Section 2: Ministry -->
          <tr class="s140-section-row">
            <td colspan="3" class="s140-section-banner s140-ministry">
              {{ workbook.sections?.ministry?.title || 'ஊழியத்தை நன்றாகச் செய்யுங்கள்' }}
            </td>
            <td v-if="useAuxiliaryClassroom" class="s140-hall-header">துணை வகுப்பு</td>
            <td class="s140-hall-header">மெயின் ஹால்</td>
          </tr>
          <tr v-for="(part, idx) in (workbook.sections?.ministry?.parts || [])" :key="`m-${idx}`">
            <td class="s140-time">{{ timings?.ministry?.[idx] || '0:00' }}</td>
            <td class="s140-part-title">
              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
            </td>
            <td class="s140-role-label">
              {{ partNeedsAssistant(part) ? 'மாணவர் / உதவியாளர்:' : 'மாணவர்:' }}
            </td>

            <!-- Auxiliary Class Ministry Slot -->
            <td v-if="useAuxiliaryClassroom" class="s140-slot">
              <template v-if="editable && assignments?.ministry?.[idx]">
                <div class="d-flex flex-column ga-1">
                  <v-autocomplete
                    v-model="assignments.ministry[idx].auxStudent"
                    :items="getMinistryStudentItems(part)"
                    item-title="name"
                    item-value="name"
                    placeholder="மாணவர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                  <v-autocomplete
                    v-if="partNeedsAssistant(part)"
                    v-model="assignments.ministry[idx].auxAssistant"
                    :items="publisherItems"
                    item-title="name"
                    item-value="name"
                    placeholder="உதவியாளர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </div>
              </template>
              <span v-else class="s140-assigned-name">
                {{ formatMinistryCell(assignments?.ministry?.[idx]?.auxStudent, assignments?.ministry?.[idx]?.auxAssistant, partNeedsAssistant(part)) }}
              </span>
            </td>

            <!-- Main Hall Ministry Slot -->
            <td class="s140-slot">
              <template v-if="editable && assignments?.ministry?.[idx]">
                <div class="d-flex flex-column ga-1">
                  <v-autocomplete
                    v-model="assignments.ministry[idx].mainStudent"
                    :items="getMinistryStudentItems(part)"
                    item-title="name"
                    item-value="name"
                    placeholder="மாணவர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                  <v-autocomplete
                    v-if="partNeedsAssistant(part)"
                    v-model="assignments.ministry[idx].mainAssistant"
                    :items="publisherItems"
                    item-title="name"
                    item-value="name"
                    placeholder="உதவியாளர்"
                    density="compact"
                    variant="underlined"
                    hide-details
                    clearable
                    class="s140-select"
                  />
                </div>
              </template>
              <span v-else class="s140-assigned-name">
                {{ formatMinistryCell(assignments?.ministry?.[idx]?.mainStudent, assignments?.ministry?.[idx]?.mainAssistant, partNeedsAssistant(part)) }}
              </span>
            </td>
          </tr>

          <!-- Section 3: Living as Christians -->
          <tr class="s140-section-row">
            <td :colspan="useAuxiliaryClassroom ? 5 : 4" class="s140-section-banner s140-living">
              {{ workbook.sections?.living?.title || 'கிறிஸ்தவர்களாக வாழுங்கள்' }}
            </td>
          </tr>
          <tr>
            <td class="s140-time">{{ timings?.middleSong || '0:00' }}</td>
            <td class="s140-part-title" :colspan="useAuxiliaryClassroom ? 4 : 3">
              பாட்டு {{ workbook.songs?.middle ?? '-' }}
            </td>
          </tr>
          <tr v-for="(part, idx) in (workbook.sections?.living?.parts || [])" :key="`l-${idx}`">
            <td class="s140-time">{{ timings?.living?.[idx] || '0:00' }}</td>
            <td class="s140-part-title">
              <span v-if="part.part_number !== null">{{ part.part_number }}. </span>{{ part.title }}
              <span v-if="part.duration_minutes" class="s140-duration">({{ part.duration_minutes }} நிமி.)</span>
            </td>
            <td class="s140-role-label">
              {{ isBibleStudyPart(part, idx, (workbook.sections?.living?.parts || []).length) ? 'நடத்துபவர்/வாசிப்பவர்:' : '' }}
            </td>
            <td class="s140-slot" :colspan="useAuxiliaryClassroom ? 2 : 1">
              <template v-if="editable && assignments?.living?.[idx]">
                <template v-if="isBibleStudyPart(part, idx, (workbook.sections?.living?.parts || []).length)">
                  <div class="d-flex ga-2 flex-wrap">
                    <v-autocomplete
                      v-model="assignments.living[idx].conductor"
                      :items="elderAndMsItems"
                      item-title="name"
                      item-value="name"
                      placeholder="நடத்துபவர்"
                      density="compact"
                      variant="underlined"
                      hide-details
                      clearable
                      class="s140-select flex-grow-1"
                    />
                    <v-autocomplete
                      v-model="assignments.living[idx].reader"
                      :items="baptizedBrotherItems"
                      item-title="name"
                      item-value="name"
                      placeholder="வாசிப்பவர்"
                      density="compact"
                      variant="underlined"
                      hide-details
                      clearable
                      class="s140-select flex-grow-1"
                    />
                  </div>
                </template>
                <v-autocomplete
                  v-else
                  v-model="assignments.living[idx].assignee"
                  :items="getLivingPartItems(part)"
                  item-title="name"
                  item-value="name"
                  placeholder="பெயர்"
                  density="compact"
                  variant="underlined"
                  hide-details
                  clearable
                  class="s140-select"
                />
              </template>
              <span v-else class="s140-assigned-name">
                <template v-if="isBibleStudyPart(part, idx, (workbook.sections?.living?.parts || []).length)">
                  {{ formatBibleStudyCell(assignments?.living?.[idx]?.conductor, assignments?.living?.[idx]?.reader) }}
                </template>
                <template v-else>
                  {{ assignments?.living?.[idx]?.assignee || '' }}
                </template>
              </span>
            </td>
          </tr>
          <tr>
            <td class="s140-time">{{ timings?.concludingComments || '0:00' }}</td>
            <td class="s140-part-title" :colspan="useAuxiliaryClassroom ? 4 : 3">
              முடிவான குறிப்புகள் ({{ workbook.concluding_comments_minutes ?? 3 }} நிமி.)
            </td>
          </tr>
          <tr>
            <td class="s140-time">{{ timings?.closingSong || '0:00' }}</td>
            <td class="s140-part-title">பாட்டு {{ workbook.songs?.closing ?? '-' }}</td>
            <td class="s140-role-label">ஜெபம்:</td>
            <td class="s140-slot" :colspan="useAuxiliaryClassroom ? 2 : 1">
              <template v-if="editable && assignments">
                <v-autocomplete
                  v-model="assignments.closingPrayer"
                  :items="baptizedBrotherItems"
                  item-title="name"
                  item-value="name"
                  placeholder="ஜெபம்"
                  density="compact"
                  variant="underlined"
                  hide-details
                  clearable
                  class="s140-select"
                />
              </template>
              <span v-else class="s140-assigned-name">{{ assignments?.closingPrayer || '' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  workbook: { type: Object, required: true },
  timings: { type: Object, default: null },
  congregationName: { type: String, default: '' },
  useAuxiliaryClassroom: { type: Boolean, default: false },
  assignments: { type: Object, default: null },
  editable: { type: Boolean, default: false },
  publishers: { type: Array, default: () => [] }
})

const publisherItems = computed(() => {
  return [...props.publishers]
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
})

const brotherItems = computed(() => {
  return publisherItems.value.filter(p => p.gender === 'Male')
})

const baptizedBrotherItems = computed(() => {
  return brotherItems.value.filter(p => p.role !== 'Un-Baptized Publisher')
})

const elderItems = computed(() => {
  const list = publisherItems.value.filter(p => p.role === 'Elder')
  return list.length > 0 ? list : baptizedBrotherItems.value
})

const elderAndMsItems = computed(() => {
  const list = publisherItems.value.filter(p => p.role === 'Elder' || p.role === 'Ministerial Servant')
  return list.length > 0 ? list : baptizedBrotherItems.value
})

const getMinistryStudentItems = (part) => {
  if (!partNeedsAssistant(part)) return brotherItems.value
  return publisherItems.value
}

const getLivingPartItems = (part) => {
  if (!part) return elderAndMsItems.value
  const text = `${part.title || ''} ${part.notes || ''}`.toLowerCase()
  if (
    text.includes('சபைத் தேவைகள்') ||
    text.includes('local needs') ||
    text.includes('ஒரு மூப்பர்') ||
    text.includes('மூப்பர்') ||
    text.includes('elder')
  ) {
    return elderItems.value
  }
  return elderAndMsItems.value
}

const isTreasuresBibleReading = (part, idx) => {
  if (part.part_number === 3) return true
  if (part.title && part.title.includes('பைபிள் வாசிப்பு')) return true
  return idx === 2
}

const partNeedsAssistant = (part) => {
  if (!part) return false
  const title = (part.title || '').toLowerCase()
  const notes = (part.notes || '').toLowerCase()
  if (title.includes('பேச்சு') || title.includes('talk') || notes.includes('பேச்சு.')) {
    return false
  }
  return part.needs_assistant !== false
}

const isBibleStudyPart = (part, idx, totalParts) => {
  if (part.duration_minutes === 30) return true
  if (part.title && part.title.includes('பைபிள் படிப்பு')) return true
  return idx === totalParts - 1
}

const formatMinistryCell = (student, assistant, needsAssist) => {
  if (!student && !assistant) return ''
  if (!needsAssist) return student || ''
  if (student && assistant) return `${student} / ${assistant}`
  return student || assistant || ''
}

const formatBibleStudyCell = (conductor, reader) => {
  if (!conductor && !reader) return ''
  if (conductor && reader) return `${conductor} / ${reader}`
  return conductor || reader || ''
}
</script>

<style scoped>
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
  min-width: 140px;
}

.s140-assigned-name {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.s140-select {
  min-width: 130px;
  font-size: 0.85rem;
}

.s140-select :deep(.v-field__input) {
  padding-top: 2px !important;
  padding-bottom: 2px !important;
  min-height: 28px !important;
  font-size: 0.85rem;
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
