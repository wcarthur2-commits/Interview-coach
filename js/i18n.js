// UI strings. Interview content (questions, follow-ups, key points) stays English and is never translated.
const STR = {
  zh: {
    gBank: '銀行面試', gIns: '保險面試', appName: '內審面試練習', tagline: '內部審計 VP+ 面試・銀行／保險', start: '開始模擬面試', startSub: '揀機構、重點範疇、職級', focus: '重點範疇',
    mock: '模擬面試', drill: '快練一題', bank: '題庫', hot: '熱門題', stories: '故事庫', prep: '面試準備', progress: '弱項追蹤', settings: '設定', home: '主畫面', back: '返回',
    sessions: '練習次數', avg: '平均分', streak: '連續日數', due: '今日要溫', sample: '示範內容', sampleNote: '示範題目，未經專家審核',
    sector: '機構類型', dept: '部門', level: '職級', scenario: '情景', length: '時長', min: '分鐘', custom: '自訂',
    bankS: '銀行', insurance: '保險', both: '兩者', any: '全部', go: '開始', voice: '語音', autoRead: '自動讀出問題', answerBy: '作答方式',
    bySpeak: '講（語音轉文字）', byType: '打字／鍵盤咪', record: '錄音俾自己重聽', recordNote: '錄音只存喺本機',
    q: '問題', followUp: '追問', listen: '再聽', speakNow: '撳住咪講', tapMic: '撳咪開始講', stopMic: '停', yourAnswer: '你嘅答案（英文）',
    dictHint: '貼士：撳 iPhone 鍵盤上嘅 🎤 可以用講代替打字', done: '答完', skip: '跳過', hint: '提示', end: '完結', next: '下一題',
    starHint: 'STAR 提示', interviewer: '面試官（內審主管）', thinking: '面試官諗緊…', noQuestions: '冇題目符合篩選，試下放寬條件。',
    feedback: '反饋', overall: '總分', fluency: '流暢度', structure: '結構', wording: '用詞', wpm: '每分鐘字數', fillers: '口頭禪', pauses: '長停頓',
    coverage: '重點覆蓋', star: 'STAR', vague: '含糊字', hedges: '猶豫語', senior: '高層用詞', numbers: '數字', iwe: 'I／we',
    keyPoints: '重點清單', tapToCheck: '撳一下自己剔', redFlags: '紅旗', model: '示範答案', rubric: '評分準則', selfScore: '自評',
    sources: '來源', status: '狀態', unverified: 'UNVERIFIED', verified: '已核實', playback: '重聽錄音', transcript: '你講過嘅',
    copyPack: '複製 AI 批改提示', copied: '已複製', botGrade: '自備 AI 批改（可選）', botOff: 'App 已經喺本機即時評分。想再深入：複製提示（包括題目、評分準則同你嘅答案），貼去你自己用開嘅 AI 對話。App 唔會傳送任何嘢。唔好包含客戶或公司機密。',
    retry: '再練呢題', saveDone: '已儲存喺本機', tree: '追問樹', filters: '篩選', all: '全部', practise: '練呢題',
    newStory: '新故事', storyTitle: '標題', situation: 'S 情境', task: 'T 任務', action: 'A 行動', result: 'R 結果', tags: '標籤', save: '儲存', del: '刪除',
    words: '字', spoken: '講約', checklist: '準備清單', askThem: '反問面試官', salary: '薪酬傾談', general: '一般建議，唔係市場數據',
    weakest: '最弱重點', byTopic: '按題目', noData: '未有紀錄，練一局先。', srs: '間隔重溫', dueNow: '到期',
    lang: '語言', voiceSel: '英文聲線', rate: '語速', test: '試聽', data: '資料', export: '匯出備份', import: '匯入備份', wipe: '刪除我嘅練習紀錄',
    wipeConfirm: '確定刪除所有練習紀錄同故事？（題庫唔受影響）', content: '題庫版本', diag: '裝置支援', supported: '支援', notSupported: '不支援',
    standalone: '主畫面模式', untested: '未喺真 iPhone 測試', micDenied: '用唔到咪，已轉用打字／鍵盤咪。', srFail: '語音辨識停咗，已轉用打字。你講過嘅字仲喺度。',
    offline: '離線模式', privacy: '你嘅答案、錄音同分數只存喺呢部機，唔會傳出去。', minutesShort: '分', ofTotal: '／', perQ: '題',
    aboutScore: '分數係 app 按關鍵字同簡單規則估算，只作參考；最後以你自己對照重點為準。',
  },
  en: {
    gBank: 'Bank interviews', gIns: 'Insurance interviews', appName: 'IA Interview Coach', tagline: 'Internal Audit VP+ interviews · banks & insurers', start: 'Start mock interview', startSub: 'Pick firm, focus area, level', focus: 'Focus area',
    mock: 'Mock interview', drill: 'Quick drill', bank: 'Question bank', hot: 'Hot topics', stories: 'Story bank', prep: 'Prep', progress: 'Weak spots', settings: 'Settings', home: 'Home', back: 'Back',
    sessions: 'Sessions', avg: 'Avg score', streak: 'Day streak', due: 'Due today', sample: 'Sample', sampleNote: 'Sample questions, not yet reviewed',
    sector: 'Sector', dept: 'Department', level: 'Level', scenario: 'Scenario', length: 'Length', min: 'min', custom: 'Custom',
    bankS: 'Bank', insurance: 'Insurance', both: 'Both', any: 'All', go: 'Start', voice: 'Voice', autoRead: 'Read questions aloud', answerBy: 'Answer by',
    bySpeak: 'Speaking (speech-to-text)', byType: 'Typing / keyboard mic', record: 'Record audio for playback', recordNote: 'Audio stays on this device',
    q: 'Question', followUp: 'Follow-up', listen: 'Replay', speakNow: 'Speak', tapMic: 'Tap mic to speak', stopMic: 'Stop', yourAnswer: 'Your answer',
    dictHint: 'Tip: tap 🎤 on the iPhone keyboard to dictate instead of typing', done: 'Done', skip: 'Skip', hint: 'Hint', end: 'End', next: 'Next',
    starHint: 'STAR hint', interviewer: 'Interviewer', thinking: 'Interviewer is thinking…', noQuestions: 'No questions match. Try wider filters.',
    feedback: 'Feedback', overall: 'Overall', fluency: 'Fluency', structure: 'Structure', wording: 'Word choice', wpm: 'Words/min', fillers: 'Fillers', pauses: 'Long pauses',
    coverage: 'Key points', star: 'STAR', vague: 'Vague words', hedges: 'Hedges', senior: 'Senior terms', numbers: 'Numbers', iwe: 'I / we',
    keyPoints: 'Key points', tapToCheck: 'Tap to tick yourself', redFlags: 'Red flags', model: 'Model answer', rubric: 'Rubric', selfScore: 'Self-score',
    sources: 'Sources', status: 'Status', unverified: 'UNVERIFIED', verified: 'Verified', playback: 'Play recording', transcript: 'What you said',
    copyPack: 'Copy AI grading prompt', copied: 'Copied', botGrade: 'Bring your own AI (optional)', botOff: 'The app already scored you on this device. For deeper feedback, copy a prompt (questions, rubric and your answers) and paste it into any AI chat you use. The app sends nothing. Leave out client or employer confidential details.',
    retry: 'Practise again', saveDone: 'Saved on this device', tree: 'Follow-up tree', filters: 'Filters', all: 'All', practise: 'Practise this',
    newStory: 'New story', storyTitle: 'Title', situation: 'S Situation', task: 'T Task', action: 'A Action', result: 'R Result', tags: 'Tags', save: 'Save', del: 'Delete',
    words: 'words', spoken: 'spoken ≈', checklist: 'Checklist', askThem: 'Ask the interviewer', salary: 'Pay talk', general: 'General tips, not market data',
    weakest: 'Most-missed points', byTopic: 'By topic', noData: 'No sessions yet. Do one first.', srs: 'Spaced review', dueNow: 'Due',
    lang: 'Language', voiceSel: 'English voice', rate: 'Speed', test: 'Test', data: 'Data', export: 'Export backup', import: 'Import backup', wipe: 'Delete my practice data',
    wipeConfirm: 'Delete all practice records and stories? (The question bank is not affected.)', content: 'Content version', diag: 'Device support', supported: 'Yes', notSupported: 'No',
    standalone: 'Home-screen mode', untested: 'Not tested on a real iPhone', micDenied: 'Mic not available. Switched to typing / keyboard mic.', srFail: 'Speech recognition stopped. Switched to typing; your words are kept.',
    offline: 'Offline', privacy: 'Your answers, recordings and scores stay on this device and are never sent.', minutesShort: 'min', ofTotal: '/', perQ: 'Q',
    aboutScore: 'Scores are estimates from keywords and simple rules. Your own check against the key points is what counts.',
  },
};
let LANG = 'en';
export function initLang(pref) {
  if (pref === 'zh' || pref === 'en') LANG = pref;
  else LANG = (navigator.languages || [navigator.language || 'en']).some((l) => /^zh/i.test(l)) ? 'zh' : 'en';
  document.documentElement.lang = LANG === 'zh' ? 'zh-Hant' : 'en';
  return LANG;
}
export const lang = () => LANG;
export function t(key) { return (STR[LANG] && STR[LANG][key]) || STR.en[key] || key; }
