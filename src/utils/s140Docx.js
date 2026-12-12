import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { getOclmLabels } from './oclmI18n'

const escapeXml = (str) => {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const makeRun = (text, { bold = false, size = 18, color = '111111' } = {}) => {
  if (!text && text !== 0) return ''
  return `<w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`
}

const makePara = (runsXml, { align = 'left', spaceBefore = 20, spaceAfter = 20 } = {}) => {
  return `<w:p><w:pPr><w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}" w:line="240" w:lineRule="auto"/>${align !== 'left' ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${runsXml}</w:p>`
}

const makeCell = (
  contentXml,
  {
    width = 1800,
    gridSpan = 1,
    fill = null,
    borderBottom = 'E2E8F0',
    borderBottomSz = 4,
    vAlign = 'center'
  } = {}
) => {
  const spanXml = gridSpan > 1 ? `<w:gridSpan w:val="${gridSpan}"/>` : ''
  const shdXml = fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''
  const bordersXml = `<w:tcBorders>
    <w:top w:val="nil"/>
    <w:left w:val="nil"/>
    <w:right w:val="nil"/>
    ${borderBottom ? `<w:bottom w:val="single" w:sz="${borderBottomSz}" w:space="0" w:color="${borderBottom}"/>` : '<w:bottom w:val="nil"/>'}
  </w:tcBorders>`
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${spanXml}${bordersXml}${shdXml}<w:vAlign w:val="${vAlign}"/><w:tcMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar></w:tcPr>${contentXml}</w:tc>`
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

const formatMinistrySlot = (student, assistant, needsAssist) => {
  if (!student && !assistant) return ''
  if (!needsAssist) return student || ''
  if (student && assistant) return `${student} / ${assistant}`
  return student || assistant || ''
}

const formatBibleStudySlot = (conductor, reader) => {
  if (!conductor && !reader) return ''
  if (conductor && reader) return `${conductor} / ${reader}`
  return conductor || reader || ''
}

function buildWeekRowsXml({
  workbook,
  timings,
  assignments,
  useAuxiliaryClassroom,
  language = 'TL'
}) {
  const labels = getOclmLabels(language)
  const totalCols = useAuxiliaryClassroom ? 5 : 4
  // Column widths summing to ~9630 dxa (A4 printable width)
  const wTime = 620
  const wTitle = useAuxiliaryClassroom ? 3750 : 4750
  const wRole = 1660
  const wAux = useAuxiliaryClassroom ? 1800 : 0
  const wMain = useAuxiliaryClassroom ? 1800 : 2600

  const rows = []
  const a = assignments || {}

  // Week & Bible reading + Chairman
  rows.push(`<w:tr>
    ${makeCell(makePara(''), { width: wTime, borderBottom: null })}
    ${makeCell(makePara(makeRun(`${workbook.week_title || ''}${workbook.bible_reading ? ' | ' + workbook.bible_reading : ''}`, { bold: true, size: 19, color: '1E293B' })), { width: wTitle, borderBottom: null })}
    ${makeCell(makePara(makeRun(labels.chairman, { size: 16, color: '575A5D' }), { align: 'right' }), { width: wRole, borderBottom: null })}
    ${makeCell(makePara(makeRun(a.chairman || '', { bold: true, size: 18 })), { width: wAux + wMain, gridSpan: useAuxiliaryClassroom ? 2 : 1, borderBottom: null })}
  </w:tr>`)

  // Auxiliary Counselor row
  if (useAuxiliaryClassroom) {
    rows.push(`<w:tr>
      ${makeCell(makePara(''), { width: wTime, borderBottom: null })}
      ${makeCell(makePara(''), { width: wTitle, borderBottom: null })}
      ${makeCell(makePara(makeRun(labels.auxCounselor, { size: 16, color: '575A5D' }), { align: 'right' }), { width: wRole, borderBottom: null })}
      ${makeCell(makePara(makeRun(a.auxCounselor || '', { bold: true, size: 18 })), { width: wAux + wMain, gridSpan: 2, borderBottom: null })}
    </w:tr>`)
  }

  // Opening Song + Prayer
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(timings?.openingSong || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
    ${makeCell(makePara(makeRun(`${labels.song} ${workbook.songs?.opening ?? '-'}`, { bold: true, size: 18 })), { width: wTitle })}
    ${makeCell(makePara(makeRun(labels.prayer, { size: 16, color: '575A5D' }), { align: 'right' }), { width: wRole })}
    ${makeCell(makePara(makeRun(a.openingPrayer || '', { bold: true, size: 18 })), { width: wAux + wMain, gridSpan: useAuxiliaryClassroom ? 2 : 1 })}
  </w:tr>`)

  // Opening Comments
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(timings?.openingComments || '0:05', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
    ${makeCell(makePara(makeRun(`${labels.openingComments} (${workbook.opening_comments_minutes ?? 1} ${labels.min})`, { size: 18 })), { width: wTitle + wRole + wAux + wMain, gridSpan: totalCols - 1 })}
  </w:tr>`)

  // Section 1: Treasures (#575A5D) - banner limited to Time + Title columns
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(workbook.sections?.treasures?.title || labels.treasuresDefault, { bold: true, size: 18, color: 'FFFFFF' })), { width: wTime + wTitle, gridSpan: 2, fill: '575A5D', borderBottom: '575A5D', borderBottomSz: 6 })}
    ${makeCell(makePara(''), { width: wRole, borderBottom: '575A5D', borderBottomSz: 6 })}
    ${useAuxiliaryClassroom ? makeCell(makePara(makeRun(labels.auxHall, { bold: true, size: 16, color: '575A5D' }), { align: 'center' }), { width: wAux, borderBottom: '575A5D', borderBottomSz: 6 }) : ''}
    ${makeCell(makePara(useAuxiliaryClassroom ? makeRun(labels.mainHall, { bold: true, size: 16, color: '575A5D' }) : '', { align: 'center' }), { width: wMain, borderBottom: '575A5D', borderBottomSz: 6 })}
  </w:tr>`)

  ;(workbook.sections?.treasures?.parts || []).forEach((part, idx) => {
    const labelText = `${part.part_number !== null ? `${part.part_number}. ` : ''}${part.title}${part.duration_minutes ? ` (${part.duration_minutes} ${labels.min})` : ''}`
    const isReading = isTreasuresBibleReading(part, idx)
    let mainVal = ''
    let auxVal = ''
    if (idx === 0) mainVal = a.treasuresTalk || ''
    else if (idx === 1) mainVal = a.treasuresGems || ''
    else {
      mainVal = a.bibleReadingMain || ''
      auxVal = a.bibleReadingAux || ''
    }

    rows.push(`<w:tr>
      ${makeCell(makePara(makeRun(timings?.treasures?.[idx] || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
      ${makeCell(makePara(makeRun(labelText, { size: 18 })), { width: wTitle })}
      ${makeCell(makePara(makeRun(isReading ? labels.student : '', { size: 16, color: '575A5D' }), { align: 'right' }), { width: wRole })}
      ${useAuxiliaryClassroom ? makeCell(makePara(makeRun(auxVal, { bold: true, size: 17 })), { width: wAux }) : ''}
      ${makeCell(makePara(makeRun(mainVal, { bold: true, size: 17 })), { width: wMain })}
    </w:tr>`)
  })

  // Section 2: Ministry (#BE8900) - banner limited to Time + Title columns
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(workbook.sections?.ministry?.title || labels.ministryDefault, { bold: true, size: 18, color: 'FFFFFF' })), { width: wTime + wTitle, gridSpan: 2, fill: 'BE8900', borderBottom: 'BE8900', borderBottomSz: 6 })}
    ${makeCell(makePara(''), { width: wRole, borderBottom: 'BE8900', borderBottomSz: 6 })}
    ${useAuxiliaryClassroom ? makeCell(makePara(makeRun(labels.auxHall, { bold: true, size: 16, color: '575A5D' }), { align: 'center' }), { width: wAux, borderBottom: 'BE8900', borderBottomSz: 6 }) : ''}
    ${makeCell(makePara(useAuxiliaryClassroom ? makeRun(labels.mainHall, { bold: true, size: 16, color: '575A5D' }) : '', { align: 'center' }), { width: wMain, borderBottom: 'BE8900', borderBottomSz: 6 })}
  </w:tr>`)

  ;(workbook.sections?.ministry?.parts || []).forEach((part, idx) => {
    const labelText = `${part.part_number !== null ? `${part.part_number}. ` : ''}${part.title}${part.duration_minutes ? ` (${part.duration_minutes} ${labels.min})` : ''}`
    const needsAssist = partNeedsAssistant(part)
    const mSlot = a.ministry?.[idx] || {}
    const mainVal = formatMinistrySlot(mSlot.mainStudent, mSlot.mainAssistant, needsAssist)
    const auxVal = formatMinistrySlot(mSlot.auxStudent, mSlot.auxAssistant, needsAssist)

    rows.push(`<w:tr>
      ${makeCell(makePara(makeRun(timings?.ministry?.[idx] || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
      ${makeCell(makePara(makeRun(labelText, { size: 18 })), { width: wTitle })}
      ${makeCell(makePara(makeRun(needsAssist ? labels.studentAssistant : labels.student, { size: 15, color: '575A5D' }), { align: 'right' }), { width: wRole })}
      ${useAuxiliaryClassroom ? makeCell(makePara(makeRun(auxVal, { bold: true, size: 17 })), { width: wAux }) : ''}
      ${makeCell(makePara(makeRun(mainVal, { bold: true, size: 17 })), { width: wMain })}
    </w:tr>`)
  })

  // Section 3: Living (#7E0024) - banner limited to Time + Title columns
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(workbook.sections?.living?.title || labels.livingDefault, { bold: true, size: 18, color: 'FFFFFF' })), { width: wTime + wTitle, gridSpan: 2, fill: '7E0024', borderBottom: '7E0024', borderBottomSz: 6 })}
    ${makeCell(makePara(''), { width: wRole + wAux + wMain, gridSpan: totalCols - 2, borderBottom: '7E0024', borderBottomSz: 6 })}
  </w:tr>`)

  // Middle Song
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(timings?.middleSong || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
    ${makeCell(makePara(makeRun(`${labels.song} ${workbook.songs?.middle ?? '-'}`, { bold: true, size: 18 })), { width: wTitle + wRole + wAux + wMain, gridSpan: totalCols - 1 })}
  </w:tr>`)

  const lParts = workbook.sections?.living?.parts || []
  lParts.forEach((part, idx) => {
    const labelText = `${part.part_number !== null ? `${part.part_number}. ` : ''}${part.title}${part.duration_minutes ? ` (${part.duration_minutes} ${labels.min})` : ''}`
    const isCbs = isBibleStudyPart(part, idx, lParts.length)
    const lSlot = a.living?.[idx] || {}
    const assigneeVal = isCbs ? formatBibleStudySlot(lSlot.conductor, lSlot.reader) : (lSlot.assignee || '')

    rows.push(`<w:tr>
      ${makeCell(makePara(makeRun(timings?.living?.[idx] || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
      ${makeCell(makePara(makeRun(labelText, { size: 18 })), { width: wTitle })}
      ${makeCell(makePara(makeRun(isCbs ? labels.conductorReader : '', { size: 15, color: '575A5D' }), { align: 'right' }), { width: wRole })}
      ${makeCell(makePara(makeRun(assigneeVal, { bold: true, size: 17 })), { width: wAux + wMain, gridSpan: useAuxiliaryClassroom ? 2 : 1 })}
    </w:tr>`)
  })

  // Concluding Comments
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(timings?.concludingComments || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime })}
    ${makeCell(makePara(makeRun(`${labels.concludingComments} (${workbook.concluding_comments_minutes ?? 3} ${labels.min})`, { size: 18 })), { width: wTitle + wRole + wAux + wMain, gridSpan: totalCols - 1 })}
  </w:tr>`)

  // Closing Song + Prayer
  rows.push(`<w:tr>
    ${makeCell(makePara(makeRun(timings?.closingSong || '0:00', { bold: true, size: 16, color: '575A5D' })), { width: wTime, borderBottom: '575A5D', borderBottomSz: 12 })}
    ${makeCell(makePara(makeRun(`${labels.song} ${workbook.songs?.closing ?? '-'}`, { bold: true, size: 18 })), { width: wTitle, borderBottom: '575A5D', borderBottomSz: 12 })}
    ${makeCell(makePara(makeRun(labels.prayer, { size: 16, color: '575A5D' }), { align: 'right' }), { width: wRole, borderBottom: '575A5D', borderBottomSz: 12 })}
    ${makeCell(makePara(makeRun(a.closingPrayer || '', { bold: true, size: 18 })), { width: wAux + wMain, gridSpan: useAuxiliaryClassroom ? 2 : 1, borderBottom: '575A5D', borderBottomSz: 12 })}
  </w:tr>`)

  const gridCols = useAuxiliaryClassroom
    ? `<w:gridCol w:w="${wTime}"/><w:gridCol w:w="${wTitle}"/><w:gridCol w:w="${wRole}"/><w:gridCol w:w="${wAux}"/><w:gridCol w:w="${wMain}"/>`
    : `<w:gridCol w:w="${wTime}"/><w:gridCol w:w="${wTitle}"/><w:gridCol w:w="${wRole}"/><w:gridCol w:w="${wMain}"/>`

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="9630" w:type="dxa"/>
      <w:tblBorders>
        <w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid>${gridCols}</w:tblGrid>
    ${rows.join('')}
  </w:tbl>`
}

/**
 * Export an entire OCLM Workbook Issue (all weeks) in S-140 (.docx) format.
 * Filename defaults to the workbook issue title (e.g. "நவம்பர்–டிசம்பர் 2026.docx").
 */
export async function downloadS140Docx({
  issueTitle,
  congregationName,
  weeks,
  useAuxiliaryClassroom = false,
  language = 'TL'
}) {
  const labels = getOclmLabels(language)
  const response = await fetch('/S-140_TL.docx')
  if (!response.ok) {
    throw new Error(`Failed to fetch /S-140_TL.docx: ${response.statusText}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)
  const docXmlString = await zip.file('word/document.xml').async('string')

  const sectPrStart = docXmlString.indexOf('<w:sectPr')
  const sectPrEnd = docXmlString.indexOf('</w:sectPr>')
  const sectPrXml = sectPrStart !== -1 && sectPrEnd !== -1
    ? docXmlString.slice(sectPrStart, sectPrEnd + 11)
    : '<w:sectPr><w:pgSz w:w="11907" w:h="16840"/><w:pgMar w:top="1008" w:right="1138" w:bottom="720" w:left="1138"/></w:sectPr>'

  const docHeaderTable = `<w:tbl>
    <w:tblPr><w:tblW w:w="9630" w:type="dxa"/></w:tblPr>
    <w:tblGrid><w:gridCol w:w="4815"/><w:gridCol w:w="4815"/></w:tblGrid>
    <w:tr>
      ${makeCell(makePara(makeRun(congregationName || 'Congregation', { bold: true, size: 24, color: '111111' })), { width: 4815, borderBottom: '575A5D', borderBottomSz: 12 })}
      ${makeCell(makePara(makeRun(labels.headerTitle, { bold: true, size: 22, color: '575A5D' }), { align: 'right' }), { width: 4815, borderBottom: '575A5D', borderBottomSz: 12 })}
    </w:tr>
  </w:tbl>`

  const bodyParts = [docHeaderTable]
  weeks.forEach((w, idx) => {
    bodyParts.push(makePara('', { spaceBefore: 100, spaceAfter: 40 }))
    bodyParts.push(buildWeekRowsXml({
      workbook: w.workbook,
      timings: w.timings,
      assignments: w.assignments,
      useAuxiliaryClassroom,
      language
    }))
    // Page break after every 2 weeks (matches standard S-140 2-weeks-per-page layout)
    if (idx % 2 === 1 && idx < weeks.length - 1) {
      bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
      bodyParts.push(docHeaderTable)
    }
  })

  const newDocXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyParts.join('\n')}
    ${sectPrXml}
  </w:body>
</w:document>`

  zip.file('word/document.xml', newDocXml)
  const outBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  })

  const safeTitle = (issueTitle || 'S-140_OCLM_Schedule').replace(/[\\/:*?"<>|]/g, '_').trim()
  saveAs(outBlob, `${safeTitle}.docx`)
}
