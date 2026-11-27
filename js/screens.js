// Home, setup, bank, question detail, hot topics, stories, prep, progress, settings.
import { h, icon, btn, ring, bar, chip, reveal, toast, sheet, closeSheets } from './ui.js?v=v2-202611270047';
import { t, lang, initLang } from './i18n.js?v=v2-202611270047';
import { C, groupScenarios, groupQuestions } from './content.js?v=v2-202611270047';
import { ST, save, streak, dueIds, wipePractice, replaceAll, dayKey, recordedAnswers, deleteAllRecordings } from './store.js?v=v2-202611270047';
import * as GR from './grading.js?v=v2-202611270047';
import { caps, enVoices, onVoices, speak, unlockTTS } from './voice.js?v=v2-202611270047';
import { CHECKLIST, ASK_THEM, PAY, STORY_TAGS } from './guide.js?v=v2-202611270047';
import { startSession } from './interview.js?v=v2-202611270047';
import { words, highlightSegments } from './engine.js?v=v2-202611270047';

export const DEPT_ICON = { IA: 'search', Compliance: 'scale', Risk: 'chart', AML: 'flag', Conduct: 'handshake', Finance: 'coin', Leadership: 'people', other: 'dot' };
export const SECTOR_ICON = { bank: 'bank', insurance: 'shield', both: 'both' };
export const DEPTS = ['IA', 'Compliance', 'Risk', 'AML', 'Conduct', 'Finance', 'Leadership'];
// Focus areas come from the content (question.category), so new categories appear without code changes.
export function focusAreas(g) { const m = new Map(); for (const q of (g ? groupQuestions(C.bank, g) : C.bank.questions)) if (q.category) m.set(q.category, (m.get(q.category) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k); }
export function catIcon(c) { const x = String(c || '').toLowerCase(); return /lead|stakeholder|people/.test(x) ? 'people' : /motiv|career/.test(x) ? 'star' : /tech|resilien|cyber|it\b/.test(x) ? 'bolt' : /insur/.test(x) ? 'shield' : /second line|compliance|aml/.test(x) ? 'scale' : /risk|capital/.test(x) ? 'chart' : /product|premium|wealth/.test(x) ? 'coin' : /finance|report/.test(x) ? 'book' : /governance|committee/.test(x) ? 'trophy' : /method|plan|audit/.test(x) ? 'search' : 'dot'; }
const deptsPresent = () => [...new Set(C.bank.questions.map((q) => q.dept))];
const LEVELS = ['VP', 'Director', 'MD'];
const L = (zh, en) => (lang() === 'zh' ? zh : en);
export const go = (hash) => { location.hash = hash; };

export function header(title, opts = {}) {
  return h('header', { class: 'scr-head' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('back'), onclick: opts.onBack || (() => go('#/home')) }, icon(opts.backIcon || 'back', 22)),
    h('h1', null, title), opts.right || h('span', { class: 'sp' }));
}
export function statusBadge(item) {
  const v = item.status === 'verified';
  return h('span', { class: 'badge ' + (v ? 'b-ok' : 'b-unv'), title: v ? '' : (item.unverified_reason || '') }, v ? t('verified') : t('unverified'));
}
export function sourcesList(srcs) {
  if (!srcs || !srcs.length) return h('p', { class: 'muted' }, L('未有來源', 'No sources'));
  return h('ul', { class: 'src' }, srcs.map((x) => h('li', null, h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title || x.url), h('span', { class: 'muted' }, ' · ' + L('查閱 ', 'accessed ') + (x.accessed || '?')))));
}
function sampleBanner() {
  if (C.source !== 'sample') return null;
  return h('div', { class: 'sample-b' }, icon('info', 16), h('span', null, t('sampleNote')));
}

// ---------- Home ----------
export function renderHome(v) {
  const sess = ST.sessions;
  const avg = sess.length ? Math.round(sess.reduce((a, s) => a + (s.score || 0), 0) / sess.length) : 0;
  const due = dueIds().filter((id) => C.bank.qById[id]).length;
  const hotN = C.hot ? C.hot.topics.length : 0;
  const tile = (hash, ic, label, sub, cls) => h('a', { href: hash, class: 'tile ' + cls }, h('span', { class: 'tile-ic' }, icon(ic, 24)), h('b', null, label), sub ? h('small', null, sub) : null);
  v.append(
    h('div', { class: 'home-top' },
      h('div', { class: 'brand' }, h('span', { class: 'logo' }, icon('chat', 20)), h('div', null, h('b', null, t('appName')), h('small', null, t('tagline')))),
      h('div', { class: 'top-act' },
        h('button', { type: 'button', class: 'lang-btn', 'aria-label': t('lang'), onclick: () => { ST.settings.lang = lang() === 'zh' ? 'en' : 'zh'; save(); initLang(ST.settings.lang); window.__icRender(); } }, lang() === 'zh' ? 'EN' : '中'),
        h('a', { href: '#/settings', class: 'icon-btn', 'aria-label': t('settings') }, icon('gear', 22)))),
    h('div', { class: 'stats' },
      h('div', { class: 'stat' }, ring(Math.min(100, sess.length * 10), 52, String(sess.length), 'var(--c2)'), h('small', null, t('sessions'))),
      h('div', { class: 'stat' }, ring(avg, 52, sess.length ? String(avg) : '–', 'var(--acc)'), h('small', null, t('avg'))),
      h('div', { class: 'stat' }, ring(Math.min(100, streak() * 14), 52, String(streak()), 'var(--c3)'), h('small', null, t('streak'))),
      h('a', { href: '#/progress', class: 'stat' }, ring(due ? 100 : 0, 52, String(due), 'var(--c4)'), h('small', null, t('due')))),
    h('div', { class: 'groups' }, ['bank', 'insurance'].map((g) => {
      const nq = groupQuestions(C.bank, g).length, ns = groupScenarios(C.bank, g).length;
      return h('a', { href: '#/setup/' + g, class: 'grp g-' + g, onclick: () => unlockTTS() },
        h('span', { class: 'grp-ic' }, icon(g === 'bank' ? 'bank' : 'shield', 30)),
        h('span', { class: 'grp-t' }, h('b', null, g === 'bank' ? L('銀行面試', 'Bank interviews') : L('保險面試', 'Insurance interviews')),
          h('small', null, g === 'bank' ? L('大型銀行・內審 VP／Director', 'Big banks · IA VP / Director') : L('保險公司・內審 VP／Director', 'Insurers · IA VP / Director')),
          h('span', { class: 'grp-n' }, h('i', null, `${nq} ${L('題', 'Qs')}`), h('i', null, `${ns} ${L('情景', 'scenarios')}`))),
        h('span', { class: 'hero-go' }, icon('play', 20)));
    })),
    h('div', { class: 'grid' },
      tile('#/drill', 'bolt', t('drill'), L('一題・2–4 分鐘', '1 question · 2–4 min'), 't1'),
      tile('#/bank', 'book', t('bank'), `${C.bank.questions.length} ${L('題', 'questions')}`, 't2'),
      tile('#/hot', 'flame', t('hot'), hotN ? `${hotN} ${L('項', 'topics')}` : '', 't3'),
      tile('#/stories', 'star', t('stories'), `${ST.stories.length} STAR`, 't4'),
      tile('#/prep', 'checklist', t('prep'), L('清單・反問・薪酬', 'Checklist · ask · pay'), 't5'),
      tile('#/progress', 'trend', t('progress'), due ? `${due} ${t('dueNow')}` : L('分數趨勢', 'Score trend'), 't6')),
    h('p', { class: 'foot' }, icon('shield', 14), ' ', t('privacy'), C.source === 'sample' ? h('span', { class: 'badge b-unv' }, t('sample')) : null));
}

// ---------- Setup ----------
const SETUP = { sector: 'bank', dept: 'any', level: 'Director', scenarioId: '', focus: 'any', minutes: 15 };
export function renderSetup(v, group) {
  const s = SETUP; s.minutes = ST.settings.minutes || 15;
  const G = group === 'bank' || group === 'insurance' ? group : null;
  if (G) { s.sector = G; s.group = G; } else { s.group = null; }
  const paint = () => {
    const scen = (G ? groupScenarios(C.bank, G) : C.bank.scenarios.filter((x) => (s.sector === 'both' || x.sector === s.sector || x.sector === 'both'))).filter((x) => s.dept === 'any' || x.dept === s.dept);
    if (s.scenarioId && !scen.find((x) => x.id === s.scenarioId)) s.scenarioId = '';
    const body = h('div', { class: 'setup' },
      sampleBanner(),
      G ? h('div', { class: 'grp-head g-' + G }, icon(G === 'bank' ? 'bank' : 'shield', 22), h('b', null, G === 'bank' ? L('銀行面試', 'Bank interviews') : L('保險面試', 'Insurance interviews')), h('small', null, `${groupQuestions(C.bank, G).length} ${L('題', 'questions')}`)) : null,
      G ? null : h('h3', { class: 'lbl' }, t('sector')),
      G ? null : h('div', { class: 'seg3' }, ['bank', 'insurance', 'both'].map((k) => h('button', { type: 'button', class: 'pick' + (s.sector === k ? ' on' : ''), 'aria-pressed': String(s.sector === k), onclick: () => { s.sector = k; paint(); } }, icon(SECTOR_ICON[k], 26), h('span', null, t(k === 'bank' ? 'bankS' : k))))),
      deptsPresent().length > 1 ? h('h3', { class: 'lbl' }, t('dept')) : null,
      deptsPresent().length > 1 ? h('div', { class: 'chips' }, chip(t('any'), s.dept === 'any', () => { s.dept = 'any'; paint(); }), deptsPresent().map((d) => chip(d, s.dept === d, () => { s.dept = d; paint(); }, DEPT_ICON[d]))) : null,
      h('h3', { class: 'lbl' }, t('level')),
      h('div', { class: 'seg' }, LEVELS.map((l) => h('button', { type: 'button', class: s.level === l ? 'on' : '', 'aria-pressed': String(s.level === l), onclick: () => { s.level = l; paint(); } }, l))),
      scen.length ? h('h3', { class: 'lbl' }, t('scenario')) : null,
      scen.length ? h('div', { class: 'scen' }, scen.map((x) => h('button', { type: 'button', class: 'scen-c' + (s.scenarioId === x.id ? ' on' : ''), 'aria-pressed': String(s.scenarioId === x.id), onclick: () => { s.scenarioId = s.scenarioId === x.id ? '' : x.id; paint(); } },
        h('span', { class: 'tile-ic sm' }, icon(SECTOR_ICON[x.sector] || 'search', 18)), h('span', { class: 'scen-t' }, h('b', null, x.title), h('small', null, x.interviewer_persona || '')), s.scenarioId === x.id ? icon('check', 18) : null))) : null,
      h('h3', { class: 'lbl' }, t('focus')),
      h('div', { class: 'chips' }, chip(t('any'), s.focus === 'any', () => { s.focus = 'any'; paint(); }), focusAreas(G).map((c) => chip(c, s.focus === c, () => { s.focus = c; paint(); }, catIcon(c)))),
      h('h3', { class: 'lbl' }, t('length')),
      h('div', { class: 'seg' }, [5, 15, 30].map((m) => h('button', { type: 'button', class: s.minutes === m ? 'on' : '', onclick: () => { s.minutes = m; ST.settings.minutes = m; save(); paint(); } }, `${m} ${t('min')}`)),
        h('button', { type: 'button', class: ![5, 15, 30].includes(s.minutes) ? 'on' : '', onclick: () => { const n = Number(prompt(t('custom') + ' (' + t('min') + ')', '45')); if (n >= 3 && n <= 180) { s.minutes = Math.round(n); ST.settings.minutes = s.minutes; save(); paint(); } } }, ![5, 15, 30].includes(s.minutes) ? `${s.minutes} ${t('min')}` : t('custom'))),
      h('h3', { class: 'lbl' }, t('voice')),
      h('div', { class: 'opts' },
        toggleRow('speaker', t('autoRead'), ST.settings.autoRead, (on) => { ST.settings.autoRead = on; save(); }),
        h('div', { class: 'seg' }, [['speak', 'mic', t('bySpeak')], ['type', 'keyboard', t('byType')]].map(([k, ic, lab]) => h('button', { type: 'button', class: ST.settings.answerBy === k ? 'on' : '', onclick: () => { ST.settings.answerBy = k; save(); paint(); } }, icon(ic, 16), ' ', lab))),
        toggleRow('rec', t('record') + ' · ' + t('recordNote'), ST.settings.record, (on) => { ST.settings.record = on; save(); }, !caps().rec)),
      h('div', { class: 'cta' }, btn([icon('play', 20), ' ', t('go')], () => { unlockTTS(); startSession({ ...s, sector: G ? undefined : s.sector }); }, 'primary big')));
    v.replaceChildren(header(G ? (G === 'bank' ? L('銀行面試', 'Bank interviews') : L('保險面試', 'Insurance interviews')) : t('mock')), body);
  };
  paint();
}
export function toggleRow(ic, label, on, onChange, disabled) {
  const inp = h('input', { type: 'checkbox', checked: !!on, disabled: !!disabled, onchange: (e) => onChange(e.target.checked) });
  return h('label', { class: 'tog' + (disabled ? ' dis' : '') }, icon(ic, 18), h('span', null, label + (disabled ? ` (${t('notSupported')})` : '')), inp, h('i', { class: 'sw' }));
}
export function renderDrill() {
  const due = dueIds().filter((id) => C.bank.qById[id]);
  const pool = due.length ? due : C.bank.questions.map((q) => q.id);
  const id = pool[Math.floor(Math.random() * pool.length)];
  startSession({ questionIds: [id], minutes: 5 });
}

// ---------- Bank ----------
const BF = { sector: 'any', dept: 'any', level: 'any', focus: 'any', q: '' };
export function renderBank(v) {
  const paint = () => {
    const ql = BF.q.trim().toLowerCase();
    const list = C.bank.questions.filter((q) => (BF.sector === 'any' || q.groups.includes(BF.sector)) && (BF.dept === 'any' || q.dept === BF.dept) && (BF.focus === 'any' || q.category === BF.focus) && (BF.level === 'any' || q.level.includes(BF.level))
      && (!ql || (q.question + ' ' + q.tags.join(' ') + ' ' + (q.category || '') + ' ' + (q.subcategory || '')).toLowerCase().includes(ql)));
    const search = h('input', { type: 'search', class: 'search', placeholder: L('搜尋題目／標籤', 'Search questions / tags'), value: BF.q, oninput: (e) => { BF.q = e.target.value; clearTimeout(search._t); search._t = setTimeout(() => { paint(); const n = v.querySelector('.search'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); } });
    v.replaceChildren(header(t('bank')), sampleBanner() || '', search,
      h('div', { class: 'chips scroll' }, ['any', 'bank', 'insurance'].map((k) => chip(k === 'any' ? t('all') : t(k === 'bank' ? 'bankS' : k), BF.sector === k, () => { BF.sector = k; paint(); }, k === 'any' ? null : SECTOR_ICON[k]))),
      deptsPresent().length > 1 ? h('div', { class: 'chips scroll' }, chip(t('all'), BF.dept === 'any', () => { BF.dept = 'any'; paint(); }), deptsPresent().map((d) => chip(d, BF.dept === d, () => { BF.dept = d; paint(); }, DEPT_ICON[d]))) : null,
      h('div', { class: 'chips scroll' }, chip(t('all'), BF.focus === 'any', () => { BF.focus = 'any'; paint(); }), focusAreas().map((c) => chip(c, BF.focus === c, () => { BF.focus = c; paint(); }, catIcon(c)))),
      h('div', { class: 'chips scroll' }, chip(t('all'), BF.level === 'any', () => { BF.level = 'any'; paint(); }), LEVELS.map((l) => chip(l, BF.level === l, () => { BF.level = l; paint(); }))),
      h('p', { class: 'muted cnt' }, `${list.length} ${L('題', 'questions')}`),
      list.length ? h('div', { class: 'qlist' }, list.map(qCard)) : h('p', { class: 'empty' }, t('noQuestions')));
  };
  paint();
}
export function qCard(q) {
  const st = ST.qstats[q.id];
  return h('a', { href: '#/q/' + encodeURIComponent(q.id), class: 'qcard' },
    h('span', { class: 'tile-ic sm' }, icon(catIcon(q.category), 18)),
    h('span', { class: 'qc-t' }, h('b', null, q.question), h('small', null, [q.dept, q.level.join('/'), `${q.minutes} ${t('min')}`, q.category].filter(Boolean).join(' · '))),
    h('span', { class: 'qc-r' }, st ? ring(st.best, 34, String(st.best)) : null, q.status !== 'verified' ? h('span', { class: 'dotu', title: t('unverified') }) : null));
}
export function renderQuestion(v, id) {
  const q = C.bank.qById[id];
  if (!q) { v.replaceChildren(header(t('bank'), { onBack: () => go('#/bank') }), h('p', { class: 'empty' }, 'Not found')); return; }
  v.replaceChildren(header(q.category || t('q'), { onBack: () => history.length > 1 ? history.back() : go('#/bank') }),
    h('div', { class: 'qd' },
      h('div', { class: 'meta-row' }, h('span', { class: 'pill' }, icon(SECTOR_ICON[q.sector], 14), ' ', q.sector), h('span', { class: 'pill' }, icon(DEPT_ICON[q.dept] || 'dot', 14), ' ', q.dept), h('span', { class: 'pill' }, q.level.join(' / ')), h('span', { class: 'pill' }, icon('timer', 14), ` ${q.minutes} ${t('min')}`), statusBadge(q)),
      q.scenario ? h('p', { class: 'scn' }, q.scenario) : null,
      h('div', { class: 'bubble big' }, h('p', { lang: 'en' }, q.question), h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('listen'), onclick: () => { unlockTTS(); speak(q.question, ST.settings); } }, icon('speaker', 20))),
      btn([icon('mic', 18), ' ', t('practise')], () => { unlockTTS(); startSession({ questionIds: [q.id], minutes: Math.max(5, q.minutes + 2) }); }, 'primary'),
      reveal(t('keyPoints') + ` (${q.keyPoints.length})`, h('ul', { class: 'kps' }, q.keyPoints.map((k) => h('li', { lang: 'en' }, k.point, k.weight > 1 ? h('span', { class: 'wt' }, '×' + k.weight) : null))), false, 'checklist'),
      q.followUps.length ? reveal(t('tree') + ` (${q.followUps.length})`, fuTree(q), false, 'tree') : null,
      q.starHint ? reveal(t('starHint'), h('p', { lang: 'en' }, q.starHint), false, 'star') : null,
      q.redFlags.length ? reveal(t('redFlags'), h('ul', { class: 'rf' }, q.redFlags.map((r) => h('li', { lang: 'en' }, r))), false, 'flag') : null,
      Object.keys(q.rubric).length ? reveal(t('rubric'), rubricView(q.rubric), false, 'trophy') : null,
      q.modelAnswer ? reveal(t('model'), modelAnswerView(q), false, 'book') : null,
      reveal(t('sources') + ` (${q.sources.length})`, h('div', null, q.status !== 'verified' && q.unverified_reason ? h('p', { class: 'unv-r' }, 'UNVERIFIED: ' + q.unverified_reason) : null, sourcesList(q.sources)), false, 'link')));
}
// Model answer with each key point's passage highlighted; tap a legend chip to focus one key point.
export function modelAnswerView(q, hits) {
  if (!q.modelAnswer) return null;
  const segs = highlightSegments(q.modelAnswer, q.modelAnswerKeyPoints);
  const kpIdx = Object.fromEntries(q.keyPoints.map((k, i) => [k.id, i]));
  const body = h('p', { lang: 'en', class: 'model' }, segs.map((x) => x.kp ? h('mark', { class: 'hl k' + (kpIdx[x.kp] % 6), 'data-kp': x.kp }, x.text, h('sup', null, String(kpIdx[x.kp] + 1))) : x.text));
  const covered = q.modelAnswerKeyPoints.map((m) => m.keyPointId);
  const legend = covered.length ? h('div', { class: 'legend' }, q.keyPoints.filter((k) => covered.includes(k.id)).map((k) => h('button', { type: 'button', class: 'lg k' + (kpIdx[k.id] % 6) + (hits && !hits[k.id] ? ' miss' : ''), title: k.point,
    onclick: (e) => { const on = !e.currentTarget.classList.contains('on'); legend.querySelectorAll('.lg').forEach((b) => b.classList.remove('on')); body.querySelectorAll('mark').forEach((m) => m.classList.toggle('dim', on && m.dataset.kp !== k.id)); if (on) { e.currentTarget.classList.add('on'); const m = body.querySelector(`mark[data-kp="${k.id}"]`); if (m) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } },
    String(kpIdx[k.id] + 1), ' ', k.point.split(/[:(;]/)[0], hits && !hits[k.id] ? ' ✕' : ''))) : null;
  return h('div', { class: 'mav-w' }, legend, body, h('button', { type: 'button', class: 'btn sm', onclick: () => { unlockTTS(); speak(q.modelAnswer, ST.settings); } }, icon('speaker', 14), ' ', t('listen')));
}
export function rubricView(rb) {
  return h('ol', { class: 'rubric' }, ['1', '2', '3', '4', '5'].filter((k) => rb[k]).map((k) => h('li', { lang: 'en' }, h('b', null, k), h('span', null, rb[k]))));
}
export function fuTree(q) {
  const label = (tr) => tr.missingKeyPoint ? L('漏咗 ', 'if missed: ') + (q.keyPoints.find((k) => k.id === tr.missingKeyPoint) || { point: tr.missingKeyPoint }).point.split(/[:(]/)[0].slice(0, 48)
    : Array.isArray(tr.anyKeyword) ? L('提到 ', 'if says: ') + tr.anyKeyword.slice(0, 3).join(', ') : L('一定會問', 'always');
  const kind = (tr) => tr.missingKeyPoint ? 'gap' : Array.isArray(tr.anyKeyword) ? 'kw' : 'all';
  return h('div', { class: 'tree' },
    h('div', { class: 'node root' }, icon('chat', 16), h('span', { lang: 'en' }, q.question.length > 90 ? q.question.slice(0, 88) + '…' : q.question)),
    h('div', { class: 'kids' }, q.followUps.map((f) => h('div', { class: 'kid' }, h('span', { class: 'edge e-' + kind(f.trigger) }, label(f.trigger)), h('div', { class: 'node' }, h('span', { lang: 'en' }, f.question))))));
}

// ---------- Hot topics ----------
let hotGroup = 'any';
export function renderHot(v) {
  const inG = (x) => hotGroup === 'any' || (C.bank.qById[x.id] ? C.bank.qById[x.id].groups.includes(hotGroup) : (x.sector === 'both' || x.sector === hotGroup));
  const all = C.hot ? C.hot.topics.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))) : [];
  const topics = all.filter(inG);
  const chips = C.hot ? h('div', { class: 'chips scroll' }, ['any', 'bank', 'insurance'].map((g) => chip(g === 'any' ? `${t('all')} ${all.length}` : `${g === 'bank' ? t('gBank') : t('gIns')} ${all.filter((x) => (C.bank.qById[x.id] ? C.bank.qById[x.id].groups.includes(g) : x.sector === 'both' || x.sector === g)).length}`, hotGroup === g, () => { hotGroup = g; renderHot(v); }, g === 'any' ? 'flame' : SECTOR_ICON[g]))) : null;
  const practiseAll = topics.some((x) => C.bank.qById[x.id]) ? btn([icon('play', 18), ' ', L('隨機練熱門題', 'Practise hot topics')], () => { unlockTTS(); const ids = topics.filter((x) => C.bank.qById[x.id]).map((x) => x.id).sort(() => Math.random() - 0.5).slice(0, 3); startSession({ questionIds: ids, minutes: 15 }); }, 'primary') : null;
  v.replaceChildren(...[header(t('hot')),
    C.source === 'sample' ? sampleBanner() : null,
    C.hot ? h('p', { class: 'muted cnt' }, L('更新：', 'Updated: ') + (C.hot.updated || '?')) : null, chips, practiseAll,
    topics.length ? h('div', { class: 'hot' }, topics.map((x) => h('details', { class: 'hotc' },
      h('summary', null, h('span', { class: 'date' }, String(x.date).slice(0, 7)), h('span', { class: 'tile-ic sm' }, icon(SECTOR_ICON[x.sector] || 'dot', 18)), h('b', { lang: 'en' }, x.title), statusBadge(x)),
      h('div', { class: 'rv-b' }, h('p', { lang: 'en' }, x.summary),
        C.bank.qById[x.id] ? h('div', { class: 'btn-row' }, btn([icon('mic', 16), ' ', t('practise')], () => { unlockTTS(); startSession({ questionIds: [x.id], minutes: Math.max(5, (C.bank.qById[x.id].minutes || 3) + 2) }); }, 'primary sm'), h('a', { class: 'btn sm', href: '#/q/' + encodeURIComponent(x.id) }, icon('book', 14), ' ', t('keyPoints'))) : null, x.status !== 'verified' && x.unverified_reason ? h('p', { class: 'unv-r' }, 'UNVERIFIED: ' + x.unverified_reason) : null, h('div', { class: 'chips' }, (x.tags || []).map((g) => h('span', { class: 'pill' }, '#' + g))), sourcesList(x.sources)))))
      : h('p', { class: 'empty' }, L('未有熱門題', 'No hot topics yet'))].filter(Boolean));
}

// ---------- Stories (STAR builder) ----------
export function renderStories(v) {
  const list = ST.stories.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  v.replaceChildren(header(t('stories'), { right: h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('newStory'), onclick: () => editStory(null) }, icon('plus', 22)) }),
    h('div', { class: 'star-hero' }, ['S', 'T', 'A', 'R'].map((k, i) => h('div', { class: 'star-b s' + i }, h('b', null, k), h('small', null, [L('情境', 'Situation'), L('任務', 'Task'), L('行動', 'Action'), L('結果', 'Result')][i])))),
    list.length ? h('div', { class: 'qlist' }, list.map((s) => {
      const w = words([s.s, s.t, s.a, s.r].join(' '));
      const filled = ['s', 't', 'a', 'r'].filter((k) => (s[k] || '').trim()).length;
      return h('button', { type: 'button', class: 'qcard', onclick: () => editStory(s) }, ring(filled * 25, 38, `${filled}/4`, 'var(--c3)'),
        h('span', { class: 'qc-t' }, h('b', null, s.title || '—'), h('small', null, `${w} ${t('words')} · ${t('spoken')} ${Math.max(1, Math.round(w / 140 * 60))}s · ${(s.tags || []).join(', ')}`)));
    })) : h('div', { class: 'empty' }, h('p', null, L('未有故事。撳 ＋ 寫第一個 STAR 故事。', 'No stories yet. Tap + to write your first STAR story.')), btn([icon('plus', 18), ' ', t('newStory')], () => editStory(null), 'primary')));
}
function editStory(s) {
  const d = s ? { ...s } : { id: 'st' + Date.now().toString(36), title: '', s: '', t: '', a: '', r: '', tags: [] };
  const f = (k, label, ph) => h('label', { class: 'fld' }, h('span', null, label), h('textarea', { rows: 3, lang: 'en', placeholder: ph, value: d[k] || '', oninput: (e) => { d[k] = e.target.value; upd(); } }));
  const meter = h('p', { class: 'muted' });
  const upd = () => { const w = words([d.s, d.t, d.a, d.r].join(' ')); meter.textContent = `${w} ${t('words')} · ${t('spoken')} ${Math.round(w / 140 * 60)}s ${L('（以每分鐘 140 字估算）', '(at ~140 wpm, estimate)')}`; };
  const tags = h('div', { class: 'chips' });
  const paintTags = () => tags.replaceChildren(...STORY_TAGS.map((g) => chip(g, d.tags.includes(g), () => { d.tags = d.tags.includes(g) ? d.tags.filter((x) => x !== g) : [...d.tags, g]; paintTags(); })));
  paintTags(); upd();
  sheet(s ? (s.title || t('stories')) : t('newStory'), h('div', { class: 'story-ed' },
    h('label', { class: 'fld' }, h('span', null, t('storyTitle')), h('input', { type: 'text', value: d.title, oninput: (e) => { d.title = e.target.value; } })),
    f('s', t('situation'), 'Context, scale, why it mattered'), f('t', t('task'), 'What you owned'), f('a', t('action'), 'What YOU did: 3 steps'), f('r', t('result'), 'Outcome with numbers + lesson'),
    h('span', { class: 'lbl' }, t('tags')), tags, meter),
  [s ? btn([icon('trash', 16), ' ', t('del')], () => { if (confirm(t('del') + '?')) { ST.stories = ST.stories.filter((x) => x.id !== d.id); save(); closeSheets(); window.__icRender(); } }, 'ghost') : null,
    btn([icon('speaker', 16), ' ', t('listen')], () => { unlockTTS(); speak([d.s, d.t, d.a, d.r].join('. '), ST.settings); }, ''),
    btn(t('save'), () => { d.at = Date.now(); ST.stories = [...ST.stories.filter((x) => x.id !== d.id), d]; save(); closeSheets(); toast(t('saveDone')); window.__icRender(); }, 'primary')].filter(Boolean));
}

// ---------- Prep ----------
let prepTab = 'check';
export function renderPrep(v) {
  const tabs = h('div', { class: 'seg' }, [['check', t('checklist')], ['ask', t('askThem')], ['pay', t('salary')]].map(([k, lab]) => h('button', { type: 'button', class: prepTab === k ? 'on' : '', onclick: () => { prepTab = k; renderPrep(v); } }, lab)));
  let body;
  if (prepTab === 'check') {
    const all = CHECKLIST.flatMap((g) => g.items); const done = all.filter(([id]) => ST.checks[id]).length;
    body = h('div', null, h('div', { class: 'prog-row' }, ring(Math.round(100 * done / all.length), 56, `${done}/${all.length}`), h('p', { class: 'muted' }, L('撳一下剔，存喺本機', 'Tap to tick; saved on this device'))),
      CHECKLIST.map((g) => h('section', { class: 'card' }, h('h3', null, g.g[lang()] || g.g.en), g.items.map(([id, zh, en]) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!ST.checks[id], onchange: (e) => { ST.checks[id] = e.target.checked; save(); renderPrep(v); } }), h('i', { class: 'box' }, icon('check', 14)), h('span', null, L(zh, en)))))));
  } else if (prepTab === 'ask') {
    body = h('div', null, ASK_THEM.map((g) => h('section', { class: 'card' }, h('h3', null, L(g.zh, g.en)), h('ul', { class: 'ask' }, g.qs.map((q) => h('li', { lang: 'en' }, h('span', null, q), h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': t('listen'), onclick: () => { unlockTTS(); speak(q, ST.settings); } }, icon('speaker', 16))))))));
  } else {
    body = h('div', null, h('p', { class: 'unv-r' }, t('general')), h('section', { class: 'card' }, h('ol', { class: 'pay' }, PAY.map(([zh, en]) => h('li', null, L(zh, en))))));
  }
  v.replaceChildren(header(t('prep')), tabs, body);
}

// ---------- Progress ----------
export function renderProgress(v) {
  const sess = ST.sessions;
  if (!sess.length) { v.replaceChildren(header(t('progress')), h('div', { class: 'empty' }, icon('trend', 40), h('p', null, t('noData')), btn(t('start'), () => go('#/setup'), 'primary'))); return; }
  const last = sess.slice(-12);
  const maxH = 80;
  const spark = h('div', { class: 'spark' }, last.map((s) => h('i', { style: `height:${Math.max(4, (s.score || 0) / 100 * maxH)}px`, title: String(s.score) })));
  const byCat = {};
  for (const s of sess) for (const it of s.items || []) { const q = C.bank.qById[it.qid]; const k = q ? (q.category || q.dept) : '?'; (byCat[k] = byCat[k] || []).push(it.final || 0); }
  const miss = Object.entries(ST.kpMiss).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => { const [qid, kp] = k.split('|'); const q = C.bank.qById[qid]; const p = q && q.keyPoints.find((x) => x.id === kp); return p ? { q, p, n } : null; }).filter(Boolean);
  const due = dueIds().map((id) => C.bank.qById[id]).filter(Boolean);
  v.replaceChildren(header(t('progress')),
    h('section', { class: 'card' }, h('h3', null, L('最近分數', 'Recent scores')), spark),
    h('section', { class: 'card' }, h('h3', null, t('byTopic')), Object.entries(byCat).map(([k, arr]) => { const a = Math.round(arr.reduce((x, y) => x + y, 0) / arr.length); return h('div', { class: 'brow' }, h('span', { class: 'bl' }, icon(catIcon(k), 16), ' ', k), bar(a, a >= 70 ? 'var(--ok)' : a >= 50 ? 'var(--acc)' : 'var(--bad)'), h('b', null, String(a))); })),
    h('section', { class: 'card' }, h('h3', null, t('weakest')), miss.length ? h('ul', { class: 'miss' }, miss.map((m) => h('li', null, h('a', { href: '#/q/' + encodeURIComponent(m.q.id) }, h('span', { lang: 'en' }, m.p.point), h('span', { class: 'pill' }, '×' + m.n))))) : h('p', { class: 'muted' }, '—')),
    h('section', { class: 'card' }, h('h3', null, icon('repeat', 18), ' ', t('srs')), due.length ? h('div', null, h('div', { class: 'qlist' }, due.map(qCard)), btn([icon('play', 18), ' ', t('go')], () => startSession({ questionIds: due.map((q) => q.id).slice(0, 4), minutes: 15 }), 'primary')) : h('p', { class: 'muted' }, L('今日冇到期題目', 'Nothing due today'))),
    h('section', { class: 'card' }, h('h3', null, L('練習紀錄', 'History')), h('div', { class: 'qlist' }, sess.slice().reverse().slice(0, 15).map((s) => h('a', { href: '#/feedback/' + s.id, class: 'qcard' }, ring(s.score || 0, 36), h('span', { class: 'qc-t' }, h('b', null, new Date(s.at).toLocaleString()), h('small', null, `${(s.items || []).length} ${t('perQ')} · ${s.minutes} ${t('min')}`)))))));
}

// ---------- Settings: recordings + tester access ----------
function recCard(v) {
  const n = recordedAnswers().length;
  return h('section', { class: 'card', id: 'rec-card' }, h('h3', null, icon('rec', 18), ' ', L('錄音', 'Recordings')),
    h('p', { class: 'muted' }, icon('lock', 14), ' ', L('錄音只存喺呢部機（瀏覽器儲存），唔會傳出去；第一次用語音答題時，瀏覽器會問你攞咪權限。', 'Recordings stay on this device (browser storage) and are never sent. The browser asks for the mic the first time you answer by voice.')),
    h('ul', { class: 'diag' }, h('li', null, L('錄音數目', 'Saved recordings'), h('b', { class: 'rec-n' }, String(n)))),
    h('p', { class: 'muted' }, L('想刪一段：喺反饋頁「你講咗乜」入面撳 🗑。', 'To delete one: tap 🗑 next to it under "What you said" on a feedback page.')),
    btn([icon('trash', 16), ' ', L('刪除全部錄音', 'Delete all recordings')], async () => {
      if (!confirm(L(`刪除全部 ${n} 段錄音？文字同分數會保留。`, `Delete all ${n} recordings? Transcripts and scores stay.`))) return;
      try { await deleteAllRecordings(); toast(L('已刪除全部錄音', 'All recordings deleted')); renderSettings(v); } catch { toast(L('刪除唔到', 'Could not delete')); }
    }, 'ghost danger del-all-rec'));
}
function testerCard(v) {
  if (!GR.configured()) return null; // no address or invite hash in config.json: feature hidden
  if (GR.enabled(ST.settings)) {
    return h('section', { class: 'card tester' }, h('h3', null, icon('mail', 18), ' ', L('測試員', 'Tester')),
      h('p', null, h('span', { class: 'badge b-ok' }, L('已開', 'On')), ' ', L('反饋頁每題有「電郵俾人評分」。', 'Each question on the feedback page has "Email for marking".')),
      h('p', { class: 'muted' }, L('答案會經你自己嘅電郵 app 寄去：', 'Answers go from your own mail app to: '), h('b', null, GR.CFG.emailGradingAddress)),
      btn(L('移除測試員身份', 'Remove tester access'), () => { ST.settings.testerHash = ''; save(); renderSettings(v); }, 'ghost'));
  }
  const inp = h('input', { type: 'text', class: 'search invite-in', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: L('邀請碼', 'Invite code'), 'aria-label': L('測試員邀請碼', 'Tester invite code') });
  const go1 = async () => {
    try {
      const hsh = await GR.sha256Hex(GR.normCode(inp.value));
      if (hsh === GR.CFG.inviteCodeHash) { ST.settings.testerHash = hsh; save(); toast(L('已開測試員功能', 'Tester access on')); renderSettings(v); }
      else toast(L('邀請碼唔啱', 'That code is not valid'));
    } catch { toast(L('呢個瀏覽器做唔到（要 https）', 'Not available in this browser (needs https)')); }
  };
  return h('section', { class: 'card tester' }, reveal(L('有測試員邀請碼？', 'Have a tester invite code?'),
    h('div', null, h('p', { class: 'muted' }, L('受邀測試員可以將答案電郵俾駿評分。', 'Invited testers can email an answer to 駿 for marking.')), h('div', { class: 'btn-row' }, inp, btn([icon('lock', 16), ' ', L('解鎖', 'Unlock')], go1, 'primary invite-go'))), false, 'mail'));
}

// ---------- Settings ----------
export function renderSettings(v) {
  const cp = caps();
  const voiceSel = h('select', { onchange: (e) => { ST.settings.voice = e.target.value; save(); } });
  const fillVoices = () => { const vs = enVoices(); voiceSel.replaceChildren(h('option', { value: '' }, L('自動（英文）', 'Auto (English)')), ...vs.map((x) => h('option', { value: x.name, selected: x.name === ST.settings.voice || null }, `${x.name} · ${x.lang}${x.localService ? '' : ' · net'}`))); };
  fillVoices(); onVoices(fillVoices);
  const yes = (b) => h('span', { class: 'badge ' + (b ? 'b-ok' : 'b-no') }, b ? t('supported') : t('notSupported'));
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d || d.app !== 'interview-coach' || !d.data) throw new Error('bad'); replaceAll(d.data); toast(t('saveDone')); window.__icRender(); } catch { toast(L('唔係呢個 app 嘅備份', 'Not a backup from this app')); } } });
  v.replaceChildren(header(t('settings')),
    h('section', { class: 'card' }, h('h3', null, icon('globe', 18), ' ', t('lang')), h('div', { class: 'seg' }, [['zh', '繁體中文'], ['en', 'English']].map(([k, lab]) => h('button', { type: 'button', class: lang() === k ? 'on' : '', onclick: () => { ST.settings.lang = k; save(); initLang(k); window.__icRender(); } }, lab))), h('p', { class: 'muted' }, L('面試題目、追問同重點一律英文。', 'Interview questions, follow-ups and key points are always in English.'))),
    h('section', { class: 'card' }, h('h3', null, icon('speaker', 18), ' ', t('voice')),
      toggleRow('speaker', t('autoRead'), ST.settings.autoRead, (on) => { ST.settings.autoRead = on; save(); }, !cp.tts),
      h('label', { class: 'fld' }, h('span', null, t('voiceSel')), voiceSel),
      h('label', { class: 'fld' }, h('span', null, `${t('rate')}`), h('input', { type: 'range', min: '0.7', max: '1.3', step: '0.05', value: String(ST.settings.rate), onchange: (e) => { ST.settings.rate = Number(e.target.value); save(); } })),
      btn([icon('play', 16), ' ', t('test')], () => { unlockTTS(); speak('Tell me about a time you challenged a senior stakeholder.', ST.settings); }, ''),
      h('div', { class: 'seg' }, [['speak', t('bySpeak')], ['type', t('byType')]].map(([k, lab]) => h('button', { type: 'button', class: ST.settings.answerBy === k ? 'on' : '', onclick: () => { ST.settings.answerBy = k; save(); renderSettings(v); } }, lab))),
      toggleRow('rec', t('record'), ST.settings.record, (on) => { ST.settings.record = on; save(); renderSettings(v); }, !cp.rec)),
    recCard(v),
    testerCard(v),
    h('section', { class: 'card' }, h('h3', null, icon('info', 18), ' ', t('diag')),
      h('ul', { class: 'diag' }, h('li', null, 'Text-to-speech', yes(cp.tts)), h('li', null, 'Speech recognition', yes(cp.sr)), h('li', null, 'MediaRecorder', yes(cp.rec)), h('li', null, t('standalone'), yes(cp.standalone)), h('li', null, 'iOS / iPadOS', yes(cp.ios))),
      h('p', { class: 'unv-r' }, t('untested') + L('：iPhone 主畫面模式嘅語音辨識可能用唔到，會自動轉用打字／鍵盤咪。', ': speech recognition may be unavailable in iPhone home-screen mode; the app falls back to typing / keyboard mic.'))),
    h('section', { class: 'card' }, h('h3', null, icon('book', 18), ' ', t('content')),
      h('ul', { class: 'diag' }, h('li', null, L('來源', 'Source'), h('b', null, C.source === 'live' ? 'content/' : 'sample/')), h('li', null, L('版本', 'Version'), h('b', null, C.bank.meta.content_version || '?')), h('li', null, L('更新', 'Updated'), h('b', null, String(C.bank.meta.updated || '?').slice(0, 10))), h('li', null, L('題目／情景', 'Questions / scenarios'), h('b', null, `${C.bank.questions.length} / ${C.bank.scenarios.length}`)), h('li', null, 'UNVERIFIED', h('b', null, String(C.bank.questions.filter((q) => q.status !== 'verified').length))))),
    h('section', { class: 'card' }, h('h3', null, icon('shield', 18), ' ', t('data')), h('p', { class: 'muted' }, t('privacy')),
      h('div', { class: 'btn-row' },
        btn([icon('copy', 16), ' ', t('export')], () => { const blob = new Blob([JSON.stringify({ app: 'interview-coach', v: 1, at: new Date().toISOString(), data: ST }, null, 1)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `interview-coach-backup-${dayKey()}.json` }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }, ''),
        btn(t('import'), () => fileIn.click(), ''), fileIn),
      btn([icon('trash', 16), ' ', t('wipe')], () => { if (confirm(t('wipeConfirm'))) { wipePractice(); toast(t('saveDone')); window.__icRender(); } }, 'ghost danger')),
    h('p', { class: 'foot' }, 'Interview Coach · trial v2 · ' + (window.__icBuild || 'dev')));
}
