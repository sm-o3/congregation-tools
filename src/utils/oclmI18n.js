export const OCLM_LANGUAGES = [
  { code: 'E', title: 'English' },
  { code: 'TL', title: 'Tamil (தமிழ்)' },
  { code: 'ML', title: 'Malayalam (മലയാളം)' },
  { code: 'KA', title: 'Kannada (ಕನ್ನಡ)' },
  { code: 'TU', title: 'Telugu (తెలుగు)' },
  { code: 'HI', title: 'Hindi (हिन्दी)' }
]

const MONTH_NAME_MAPS = {
  E: {
    January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
    July: 6, August: 7, September: 8, October: 9, November: 10, December: 11
  },
  TL: {
    'ஜனவரி': 0, 'பிப்ரவரி': 1, 'மார்ச்': 2, 'ஏப்ரல்': 3,
    'மே': 4, 'ஜூன்': 5, 'ஜூலை': 6, 'ஆகஸ்ட்': 7,
    'செப்டம்பர்': 8, 'அக்டோபர்': 9, 'நவம்பர்': 10, 'டிசம்பர்': 11
  },
  ML: {
    'ജനുവരി': 0, 'ഫെബ്രുവരി': 1, 'മാർച്ച്': 2, 'ഏപ്രിൽ': 3,
    'മെയ്': 4, 'ജൂൺ': 5, 'ജൂലൈ': 6, 'ഓഗസ്റ്റ്': 7,
    'സെപ്റ്റംബർ': 8, 'ഒക്ടോബർ': 9, 'നവംബർ': 10, 'ഡിസംബർ': 11
  },
  KA: {
    'ಜನವರಿ': 0, 'ಫೆಬ್ರವರಿ': 1, 'ಮಾರ್ಚ್': 2, 'ಏಪ್ರಿಲ್': 3,
    'ಮೇ': 4, 'ಜೂನ್': 5, 'ಜುಲೈ': 6, 'ಆಗಸ್ಟ್': 7,
    'ಸೆಪ್ಟೆಂಬರ್': 8, 'ಅಕ್ಟೋಬರ್': 9, 'ನವೆಂಬರ್': 10, 'ಡಿಸೆಂಬರ್': 11
  },
  TU: {
    'జనవరి': 0, 'ఫిబ్రవరి': 1, 'మార్చి': 2, 'ఏప్రిల్': 3,
    'మే': 4, 'జూన్': 5, 'జులై': 6, 'ఆగస్టు': 7,
    'సెప్టెంబర్': 8, 'అక్టోబర్': 9, 'నవంబర్': 10, 'డిసెంబర్': 11
  },
  HI: {
    'जनवरी': 0, 'फरवरी': 1, 'मार्च': 2, 'अप्रैल': 3,
    'मई': 4, 'जून': 5, 'जुलाई': 6, 'अगस्त': 7,
    'सितंबर': 8, 'अक्तूबर': 9, 'नवंबर': 10, 'दिसंबर': 11
  }
}

export function parseOclmWeekStartKey(weekTitle, issueYear, issueMonth) {
  if (!weekTitle || typeof weekTitle !== 'string') return null
  const trimmed = weekTitle.trim()

  for (const map of Object.values(MONTH_NAME_MAPS)) {
    for (const [mName, mIdx] of Object.entries(map)) {
      if (trimmed.toLowerCase().startsWith(mName.toLowerCase())) {
        const rest = trimmed.slice(mName.length).trim()
        const dayMatch = rest.match(/^(\d+)/)
        if (!dayMatch) continue
        const day = Number(dayMatch[1])
        let year = issueYear
        if (issueMonth === 11 && mIdx === 0) year = issueYear + 1
        else if (issueMonth === 1 && mIdx === 11) year = issueYear - 1
        const d = new Date(year, mIdx, day)
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const dd = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${dd}`
      }
    }
  }
  return null
}

const S140_LABELS = {
  E: {
    headerTitle: 'OUR CHRISTIAN LIFE AND MINISTRY MEETING',
    chairman: 'Chairman:',
    auxCounselor: 'Auxiliary Class Counselor:',
    prayer: 'Prayer:',
    song: 'Song',
    min: 'min.',
    openingComments: 'Opening Comments',
    treasuresDefault: 'TREASURES FROM GOD’S WORD',
    ministryDefault: 'APPLY YOURSELF TO THE FIELD MINISTRY',
    livingDefault: 'LIVING AS CHRISTIANS',
    auxHall: 'Auxiliary Class',
    mainHall: 'Main Hall',
    student: 'Student:',
    studentAssistant: 'Student / Assistant:',
    conductorReader: 'Conductor / Reader:',
    concludingComments: 'Concluding Comments',
    namePlaceholder: 'Name',
    chairmanPlaceholder: 'Chairman',
    counselorPlaceholder: 'Counselor',
    prayerPlaceholder: 'Prayer',
    studentPlaceholder: 'Student',
    assistantPlaceholder: 'Assistant',
    conductorPlaceholder: 'Conductor',
    readerPlaceholder: 'Reader',
    issueMonths: {
      1: 'January–February',
      3: 'March–April',
      5: 'May–June',
      7: 'July–August',
      9: 'September–October',
      11: 'November–December'
    }
  },
  TL: {
    headerTitle: 'நம் கிறிஸ்தவ வாழ்க்கையும் ஊழியமும் கூட்டம்',
    chairman: 'சேர்மன்:',
    auxCounselor: 'துணை வகுப்பின் ஆலோசகர்:',
    prayer: 'ஜெபம்:',
    song: 'பாட்டு',
    min: 'நிமி.',
    openingComments: 'ஆரம்பக் குறிப்புகள்',
    treasuresDefault: 'பைபிளில் இருக்கும் புதையல்கள்',
    ministryDefault: 'ஊழியத்தை நன்றாகச் செய்யுங்கள்',
    livingDefault: 'கிறிஸ்தவர்களாக வாழுங்கள்',
    auxHall: 'துணை வகுப்பு',
    mainHall: 'மெயின் ஹால்',
    student: 'மாணவர்:',
    studentAssistant: 'மாணவர் / உதவியாளர்:',
    conductorReader: 'நடத்துபவர்/வாசிப்பவர்:',
    concludingComments: 'முடிவான குறிப்புகள்',
    namePlaceholder: 'பெயர்',
    chairmanPlaceholder: 'சேர்மன்',
    counselorPlaceholder: 'ஆலோசகர்',
    prayerPlaceholder: 'ஜெபம்',
    studentPlaceholder: 'மாணவர்',
    assistantPlaceholder: 'உதவியாளர்',
    conductorPlaceholder: 'நடத்துபவர்',
    readerPlaceholder: 'வாசிப்பவர்',
    issueMonths: {
      1: 'ஜனவரி–பிப்ரவரி',
      3: 'மார்ச்–ஏப்ரல்',
      5: 'மே–ஜூன்',
      7: 'ஜூலை–ஆகஸ்ட்',
      9: 'செப்டம்பர்–அக்டோபர்',
      11: 'நவம்பர்–டிசம்பர்'
    }
  },
  ML: {
    headerTitle: 'നമ്മുടെ ക്രിസ്തീയ ജീവിതവും ശുശ്രൂഷയും യോഗം',
    chairman: 'അധ്യക്ഷൻ:',
    auxCounselor: 'സഹായക ക്ലാസ് ഉപദേഷ്ടാവ്:',
    prayer: 'പ്രാർഥന:',
    song: 'ഗീതം',
    min: 'മിനി.',
    openingComments: 'പ്രാരംഭ അഭിപ്രായങ്ങൾ',
    treasuresDefault: 'ദൈവവചനത്തിലെ നിധികൾ',
    ministryDefault: 'വയൽശുശ്രൂഷയിൽ മികവ് കാട്ടുക',
    livingDefault: 'ക്രിസ്തീയ ജീവിതം',
    auxHall: 'സഹായക ക്ലാസ്',
    mainHall: 'മെയിൻ ഹാൾ',
    student: 'വിദ്യാർഥി:',
    studentAssistant: 'വിദ്യാർഥി / സഹായി:',
    conductorReader: 'നടത്തുന്നത് / വായിക്കുന്നത്:',
    concludingComments: 'സമാപന അഭിപ്രായങ്ങൾ',
    namePlaceholder: 'പേര്',
    chairmanPlaceholder: 'അധ്യക്ഷൻ',
    counselorPlaceholder: 'ഉപദേഷ്ടാവ്',
    prayerPlaceholder: 'പ്രാർഥന',
    studentPlaceholder: 'വിദ്യാർഥി',
    assistantPlaceholder: 'സഹായി',
    conductorPlaceholder: 'നടത്തുന്നത്',
    readerPlaceholder: 'വായിക്കുന്നത്',
    issueMonths: {
      1: 'ജനുവരി–ഫെബ്രുവരി',
      3: 'മാർച്ച്–ഏപ്രിൽ',
      5: 'മെയ്–ജൂൺ',
      7: 'ജൂലൈ–ഓഗസ്റ്റ്',
      9: 'സെപ്റ്റംബർ–ഒക്ടോബർ',
      11: 'നവംബർ–ഡിസംബർ'
    }
  },
  KA: {
    headerTitle: 'ನಮ್ಮ ಕ್ರೈಸ್ತ ಜೀವನ ಮತ್ತು ಸೇವೆ ಕೂಟ',
    chairman: 'ಅಧ್ಯಕ್ಷರು:',
    auxCounselor: 'ಸಹಾಯಕ ತರಗತಿ ಸಲಹೆಗಾರ:',
    prayer: 'ಪ್ರಾರ್ಥನೆ:',
    song: 'ಗೀತೆ',
    min: 'ನಿಮಿಷ',
    openingComments: 'ಆರಂಭದ ಮಾತುಗಳು',
    treasuresDefault: 'ದೇವರ ವಾಕ್ಯದಲ್ಲಿರುವ ನಿಧಿಗಳು',
    ministryDefault: 'ಸೇವೆಯಲ್ಲಿ ಪರಿಣತರಾಗಿ',
    livingDefault: 'ಕ್ರೈಸ್ತರಾಗಿ ಜೀವಿಸಿ',
    auxHall: 'ಸಹಾಯಕ ತರಗತಿ',
    mainHall: 'ಮುಖ್ಯ ಸಭಾಂಗಣ',
    student: 'ವಿದ್ಯಾರ್ಥಿ:',
    studentAssistant: 'ವಿದ್ಯಾರ್ಥಿ / ಸಹಾಯಕ:',
    conductorReader: 'ನಡೆಸುವವರು / ಓದುವವರು:',
    concludingComments: 'ಮುಕ್ತಾಯದ ಮಾತುಗಳು',
    namePlaceholder: 'ಹೆಸರು',
    chairmanPlaceholder: 'ಅಧ್ಯಕ್ಷರು',
    counselorPlaceholder: 'ಸಲಹೆಗಾರ',
    prayerPlaceholder: 'ಪ್ರಾರ್ಥನೆ',
    studentPlaceholder: 'ವಿದ್ಯಾರ್ಥಿ',
    assistantPlaceholder: 'ಸಹಾಯಕ',
    conductorPlaceholder: 'ನಡೆಸುವವರು',
    readerPlaceholder: 'ಓದುವವರು',
    issueMonths: {
      1: 'ಜನವರಿ–ಫೆಬ್ರವರಿ',
      3: 'ಮಾರ್ಚ್–ಏಪ್ರಿಲ್',
      5: 'ಮೇ–ಜೂನ್',
      7: 'ಜುಲೈ–ಆಗಸ್ಟ್',
      9: 'ಸೆಪ್ಟೆಂಬರ್–ಅಕ್ಟೋಬರ್',
      11: 'ನವೆಂಬರ್–ಡಿಸೆಂಬರ್'
    }
  },
  TU: {
    headerTitle: 'మన క్రైస్తవ జీవితం మరియు పరిచర్య కూటం',
    chairman: 'చైర్మన్:',
    auxCounselor: 'అనుబంధ తరగతి సలహాదారు:',
    prayer: 'ప్రార్థన:',
    song: 'పాట',
    min: 'నిమి.',
    openingComments: 'ప్రారంభ వ్యాఖ్యలు',
    treasuresDefault: 'దేవుని వాక్యంలోని సంపదలు',
    ministryDefault: 'పరిచర్యలో నైపుణ్యం పెంచుకోండి',
    livingDefault: 'క్రైస్తవులుగా జీవించండి',
    auxHall: 'అనుబంధ తరగతి',
    mainHall: 'మెయిన్ హాల్',
    student: 'విద్యార్థి:',
    studentAssistant: 'విద్యార్థి / సహాయకుడు:',
    conductorReader: 'నడిపించేవారు / చదివేవారు:',
    concludingComments: 'ముగింపు వ్యాఖ్యలు',
    namePlaceholder: 'పేరు',
    chairmanPlaceholder: 'చైర్మన్',
    counselorPlaceholder: 'సలహాదారు',
    prayerPlaceholder: 'ప్రార్థన',
    studentPlaceholder: 'విద్యార్థి',
    assistantPlaceholder: 'సಹాయకుడు',
    conductorPlaceholder: 'నడిపించేవారు',
    readerPlaceholder: 'చదివేవారు',
    issueMonths: {
      1: 'జనవరి–ఫిబ్రవరి',
      3: 'మార్చి–ఏప్రిల్',
      5: 'మే–జూన్',
      7: 'జులై–ఆగస్టు',
      9: 'సెప్టెంబర్–అక్టోబర్',
      11: 'నవంబర్–డిసెంబర్'
    }
  },
  HI: {
    headerTitle: 'हमारी मसीही ज़िंदगी और सेवा सभा',
    chairman: 'चेयरमैन:',
    auxCounselor: 'सहायक क्लास सलाहकार:',
    prayer: 'प्रार्थना:',
    song: 'गीत',
    min: 'मि.',
    openingComments: 'शुरुआती बातें',
    treasuresDefault: 'परमेश्वर के वचन में से अनमोल रत्न',
    ministryDefault: 'प्रचार में अपने हुनर को निखारिए',
    livingDefault: 'मसीहियों की तरह ज़िंदगी जीना',
    auxHall: 'सहायक क्लास',
    mainHall: 'मेन हॉल',
    student: 'विद्यार्थी:',
    studentAssistant: 'विद्यार्थी / मददगार:',
    conductorReader: 'संचालक / पढ़नेवाला:',
    concludingComments: 'आखिरी बातें',
    namePlaceholder: 'नाम',
    chairmanPlaceholder: 'चेयरमैन',
    counselorPlaceholder: 'सलाहकार',
    prayerPlaceholder: 'प्रार्थना',
    studentPlaceholder: 'विद्यार्थी',
    assistantPlaceholder: 'मददगार',
    conductorPlaceholder: 'संचालक',
    readerPlaceholder: 'पढ़नेवाला',
    issueMonths: {
      1: 'जनवरी–फरवरी',
      3: 'मार्च–अप्रैल',
      5: 'मई–जून',
      7: 'जुलाई–अगस्त',
      9: 'सितंबर–अक्तूबर',
      11: 'नवंबर–दिसंबर'
    }
  }
}

export function getOclmLabels(lang = 'TL') {
  return S140_LABELS[lang] || S140_LABELS.TL
}

export function getIssueMonthLabel(issueMonth, lang = 'TL') {
  const labels = getOclmLabels(lang)
  return labels.issueMonths[issueMonth] || `Month ${issueMonth}`
}
