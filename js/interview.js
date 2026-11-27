// Mock interview (rule-based follow-ups) and feedback.
import { h, icon, btn, ring, bar, reveal, toast, sheet, closeSheets, fmtTime } from './ui.js?v=v2-202611270103';
import { t, lang } from './i18n.js?v=v2-202611270103';
import { C } from './content.js?v=v2-202611270103';
import { ST, save, review, markDay, audioPut, audioGet, dueIds, deleteRecording } from './store.js?v=v2-202611270103';
import * as GR from './grading.js?v=v2-202611270103';
import { caps, speak, stopSpeaking, createRecognizer, startRecorder, unlockTTS } from './voice.js?v=v2-202611270103';
import * as E from './engine.js?v=v2-202611270103';
import { header, statusBadge, sourcesList, rubricView, modelAnswerView, SECTOR_ICON, go } from './screens.js?v=v2-202611270103';

const L = (zh, en) => (lang() === 'zh' ? zh : en);
let S = null; // live session
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function startSession(opts) {
  let plan;
  if (opts.questionIds) {
    const qs = opts.questionIds.map((id) => C.bank.qById[id]).filter(Boolean);
    plan = { questions: qs, maxFU: E.fuPerQuestion(opts.minutes || 5), minutes: opts.minutes || 5, scenario: null };
  } else {
    plan = E.buildSession(C.bank, opts, { due: dueIds(), seen: ST.qstats });
  }
  if (!plan.questions.length) { toast(t('noQuestions')); return; }
  S = { id: uid(), at: Date.now(), minutes: plan.minutes, maxFU: plan.maxFU, scenario: plan.scenario, items: plan.questions.map((q) => ({ qid: q.id, q, answers: [], asked: [] })), idx: 0, log: [], prompt: null, t0: Date.now() };
  if (location.hash === '#/interview') window.__icRender(); else if (location.hash === '#/drill') location.replace('#/interview'); else go('#/interview');
}

export function renderInterview(v) {
  if (!S) { go('#/home'); return; }
  const cp = caps();
  // Voice and typing are equals: the user picks per question; the transcript box is always editable.
  let mode = ST.settings.answerBy === 'type' ? 'type' : 'speak';
  const persona = S.scenario ? S.scenario.interviewer_persona : L('內審主管（Head of Internal Audit）', 'Head of Internal Audit');
  const log = h('div', { class: 'log', 'aria-live': 'polite' });
  const prog = h('span', { class: 'qprog' });
  const clock = h('span', { class: 'clock' }, '0:00');
  const ta = h('textarea', { class: 'ans', rows: 4, lang: 'en', autocapitalize: 'sentences', spellcheck: 'true', placeholder: t('yourAnswer'), 'aria-label': t('yourAnswer') });
  const interim = h('div', { class: 'interim', 'aria-hidden': 'true' });
  const micBtn = h('button', { type: 'button', class: 'mic', 'aria-label': t('tapMic'), 'aria-pressed': 'false' }, icon('mic', 30));
  const micLbl = h('small', { class: 'mic-l' }, t('tapMic'));
  const recBtn = h('button', { type: 'button', class: 'recb', 'aria-pressed': 'false' }, icon('rec', 16), ' REC');
  const tRing = h('div', { class: 'tring' });
  // per-answer capture state
  let A = null;
  const resetA = () => { A = { firstInput: 0, chunks: [], inputTimes: [], rec: null, recP: null, srUsed: false }; };
  resetA();
  let lastLen = 0;
  ta.addEventListener('input', (e) => {
    const now = performance.now();
    if (!A.firstInput) A.firstInput = now;
    A.inputTimes.push(now);
    const d = ta.value.length - lastLen; lastLen = ta.value.length;
    if (d > 0) A.chunks.push(e.data ? e.data.length : d);
  });
  let recog = null; let srBroken = false;
  if (cp.sr) {
    recog = createRecognizer({
      lang: ST.settings.voice && /en-GB/.test(ST.settings.voice) ? 'en-GB' : 'en-US',
      onText: (fin, inter) => { ta.value = fin; lastLen = fin.length; interim.textContent = inter; A.srUsed = true; A.srEvents = (A.srEvents || 0) + 1; },
      onError: (code) => { setMic(false); srBroken = true; paintMode(); toast(code === 'not-allowed' || code === 'service-not-allowed' ? t('micDenied') : t('srFail')); },
      onState: (on) => setMic(on),
    });
  }
  function setMic(on) { micBtn.classList.toggle('on', on); micBtn.setAttribute('aria-pressed', String(on)); micLbl.textContent = on ? t('stopMic') : t('tapMic'); }
  // Recording (on by default): starts with a spoken answer, in the same tap; the browser asks for the mic the first time.
  const recOn = () => !!(ST.settings.record && cp.rec);
  const recDot = h('span', { class: 'recdot', hidden: true, 'aria-label': 'Recording' }, '● REC');
  async function startRec() {
    if (!recOn() || A.rec || A.recP) return;
    const myA = A;
    try {
      myA.recP = startRecorder(); const r = await myA.recP;
      if (A !== myA || !recOn()) { r.stop(); return; } // answer finished or recording turned off meanwhile
      myA.rec = r; recDot.hidden = false; recBtn.classList.add('on'); recBtn.setAttribute('aria-pressed', 'true');
      if (!ST.settings.recNoted) { ST.settings.recNoted = true; save(); toast(L('錄緊音：錄音只存喺呢部機', 'Recording: it stays on this device')); }
    } catch { myA.recP = null; recDot.hidden = true; toast(L('冇咪權限：照樣可以答，只係唔錄音。', 'No mic access: you can still answer, just without a recording.')); }
  }
  function stopRec() { if (A.rec) { A.rec.stop(); A.rec = null; } recDot.hidden = true; recBtn.classList.remove('on'); recBtn.setAttribute('aria-pressed', 'false'); }
  micBtn.onclick = () => { if (!recog) return; stopSpeaking(); if (recog.active) recog.stop(); else { recog.start(ta.value); startRec(); } };
  recBtn.onclick = () => startRec();
  const recNote = h('p', { class: 'rec-note' }, icon('lock', 14), ' ', h('span', null, L('錄音開咗：錄音只存喺呢部機，唔會傳出去。', 'Recording is on: recordings stay on this device and are never sent.')), ' ',
    h('button', { type: 'button', class: 'linkb', onclick: () => { ST.settings.record = false; save(); stopRec(); paintMode(); toast(L('已關閉錄音（可喺設定再開）', 'Recording off (turn it back on in Settings)')); } }, L('關閉錄音', 'Turn off')));
  const hint = h('p', { class: 'dict-hint' });
  const micW = h('div', { class: 'mic-w' }, micBtn, micLbl);
  const modeSeg = h('div', { class: 'seg modeseg', role: 'group', 'aria-label': t('answerBy') });
  const autoBtn = h('button', { type: 'button', class: 'icon-btn auto-rd', 'aria-pressed': String(!!ST.settings.autoRead), title: t('autoRead'), 'aria-label': t('autoRead'), onclick: () => { ST.settings.autoRead = !ST.settings.autoRead; save(); autoBtn.setAttribute('aria-pressed', String(ST.settings.autoRead)); autoBtn.classList.toggle('on', ST.settings.autoRead); if (!ST.settings.autoRead) stopSpeaking(); toast(t('autoRead') + (ST.settings.autoRead ? ' ✓' : ' ✕')); } }, icon('speaker', 20));
  autoBtn.classList.toggle('on', !!ST.settings.autoRead);
  function paintMode() {
    const canSR = cp.sr && !srBroken;
    modeSeg.replaceChildren(...[['speak', 'mic', L('講', 'Voice')], ['type', 'keyboard', L('打字', 'Type')]].map(([k, ic, lab]) => h('button', { type: 'button', class: mode === k ? 'on' : '', 'aria-pressed': String(mode === k), onclick: () => { if (recog && recog.active) recog.stop(); mode = k; ST.settings.answerBy = k; save(); paintMode(); if (k === 'type') ta.focus(); } }, icon(ic, 16), ' ', lab)));
    micW.hidden = !(mode === 'speak' && canSR);
    hint.hidden = mode === 'type' && canSR;
    recNote.hidden = !(mode === 'speak' && recOn());
    recBtn.hidden = !(mode === 'speak' && recOn() && !canSR);
    hint.replaceChildren(icon('keyboard', 14), ' ', mode === 'speak' && !canSR ? L('呢個瀏覽器唔支援語音轉文字：撳鍵盤上嘅 🎤 用講，或者直接打字。', 'This browser cannot convert speech here: tap 🎤 on the keyboard to dictate, or type.') : mode === 'speak' ? L('撳咪講，講完可以改文字。', 'Tap the mic and speak; you can edit the text after.') : t('dictHint'));
  }
  paintMode();
  const doneBtn = btn([icon('check', 18), ' ', t('done')], () => onDone(false), 'primary');
  const skipBtn = btn(t('skip'), () => onDone(true), 'ghost');
  const hintBtn = btn([icon('star', 16), ' ', t('hint')], () => showHint(), 'ghost');
  const composer = h('div', { class: 'composer' },
    modeSeg,
    h('div', { class: 'ans-wrap' }, ta, interim),
    hint, recNote,
    h('div', { class: 'comp-row' }, tRing, micW, h('div', { class: 'comp-btns' }, doneBtn, h('div', { class: 'row2' }, hintBtn, skipBtn, recBtn))));
  v.replaceChildren(
    h('header', { class: 'scr-head iv-head' },
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('end'), onclick: () => { if (confirm(L('完結今局？已答嘅會計分。', 'End now? Answered questions will be scored.'))) { stopRec(); finish(); } } }, icon('x', 22)),
      prog, recDot, autoBtn, clock),
    h('div', { class: 'iv-card' }, h('span', { class: 'av' }, icon(S.scenario ? SECTOR_ICON[S.scenario.sector] || 'people' : 'people', 22)), h('div', null, h('b', null, t('interviewer')), h('small', null, persona)), C.source === 'sample' ? h('span', { class: 'badge b-unv' }, t('sample')) : null),
    log, composer);

  const tick = setInterval(() => {
    if (!document.body.contains(clock)) { clearInterval(tick); return; }
    clock.textContent = fmtTime((Date.now() - S.t0) / 1000);
    const item = S.items[S.idx]; if (!item) return;
    const el = S.answerT0 ? (Date.now() - S.answerT0) / 1000 : 0;
    const target = (S.prompt && S.prompt.kind === 'fu' ? 1.5 : item.q.minutes) * 60;
    const pct = Math.min(100, (100 * el) / target);
    tRing.replaceChildren(ring(pct, 50, fmtTime(el), pct >= 100 ? 'var(--bad)' : pct > 80 ? 'var(--acc)' : 'var(--ok)'));
  }, 500);

  function bubble(who, text, extra) {
    const b = h('div', { class: 'msg ' + who },
      who === 'iv' ? h('span', { class: 'mav' }, icon('people', 16)) : null,
      h('div', { class: 'bub' }, extra ? h('small', { class: 'kind' }, extra) : null, h('p', { lang: 'en' }, text || '—'),
        who === 'iv' ? h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': t('listen'), onclick: () => { unlockTTS(); speak(text, ST.settings); } }, icon('speaker', 16)) : null));
    log.append(b); b.scrollIntoView({ block: 'end', behavior: 'smooth' });
    return b;
  }
  function ask(text, kind, fuId, sc) {
    S.prompt = { text, kind, fuId };
    const item = S.items[S.idx];
    prog.textContent = `${t('q')} ${S.idx + 1}${t('ofTotal')}${S.items.length}` + (kind === 'fu' ? ` · ${t('followUp')}` : '');
    if (sc) bubble('iv sc', sc, L('情景', 'Scenario'));
    bubble('iv', text, kind === 'fu' ? t('followUp') : `${item.q.category || t('q')} · ${item.q.minutes} ${t('min')}`);
    ta.value = ''; lastLen = 0; interim.textContent = ''; resetA(); recDot.hidden = true; recBtn.classList.remove('on'); recBtn.setAttribute('aria-pressed', 'false');
    S.answerT0 = Date.now();
    if (ST.settings.autoRead) speak((sc ? sc + ' ' : '') + text, { ...ST.settings, onend: () => { S.answerT0 = Date.now(); } });
    setTimeout(() => { if (mode === 'type' && !matchMedia('(pointer:coarse)').matches) ta.focus(); }, 50);
  }
  async function onDone(skip) {
    stopSpeaking();
    const item = S.items[S.idx];
    let srStats = null;
    if (recog && recog.active) { recog.stop(); }
    if (recog && A.srUsed) srStats = recog.stats();
    const text = ta.value.trim();
    if (!skip && !text) { toast(L('未有答案。可以講、打字，或者撳「跳過」。', 'No answer yet. Speak, type, or tap Skip.')); return; }
    const now = performance.now();
    let ms, gaps, amode;
    if (srStats && srStats.ms && A.srEvents > 0) { ms = srStats.ms; gaps = srStats.gaps; amode = 'speech'; }
    else {
      amode = E.inputMode(A.chunks);
      ms = A.firstInput ? now - A.firstInput : 0;
      gaps = A.inputTimes.slice(1).map((x, i) => x - A.inputTimes[i]);
    }
    const ans = { text: skip ? '' : text, ms: Math.round(ms), gaps: gaps.map(Math.round), mode: amode, srEvents: amode === 'speech' ? A.srEvents : 0, kind: S.prompt.kind, fuId: S.prompt.fuId || null, prompt: S.prompt.text, skipped: !!skip };
    // the follow-up decision and speech must stay synchronous inside this tap (iOS speech rule)
    let next = null;
    if (!skip && item.asked.length < S.maxFU) {
      const all = [...item.answers.map((a) => a.text), ans.text].join('\n');
      next = E.nextFollowUp(item.q, all, ans.text, item.asked);
    }
    item.answers.push(ans);
    const recorder = A.rec; const ai = item.answers.length - 1;
    if (!skip) bubble('me', ans.text, ans.mode === 'speech' ? '🎤' : ans.mode === 'dictation' ? '🎤⌨︎' : '⌨︎');
    if (next) { item.asked.push(next.id); ask(next.question, 'fu', next.id); }
    else if (S.idx + 1 < S.items.length) { S.idx++; const q = S.items[S.idx].q; ask(q.question, 'main', null, q.scenario); }
    else { setTimeout(finish, 300); }
    if (recorder) {
      const r = await recorder.stop();
      if (r && r.blob && r.blob.size) { const key = `${S.id}|${S.items.indexOf(item)}|${ai}`; try { await audioPut(key, r.blob); ans.audio = key; ans.audioType = r.blob.type; if (!ans.ms) ans.ms = Math.round(r.ms); } catch { /* storage full: keep text */ } }
    }
  }
  function showHint() {
    const q = S.items[S.idx].q;
    sheet(t('hint'), h('div', null,
      q.starHint ? h('p', { lang: 'en' }, q.starHint) : h('ol', { class: 'pay', lang: 'en' }, h('li', null, 'Headline answer in one sentence'), h('li', null, 'Three points, signposted (first, second, finally)'), h('li', null, 'One real example with a number'), h('li', null, 'So-what: risk, customer, board')),
      reveal(L(`有 ${q.keyPoints.length} 個重點（撳先睇）`, `${q.keyPoints.length} key points (tap to peek)`), h('ul', { class: 'kps' }, q.keyPoints.map((k) => h('li', { lang: 'en' }, k.point))), false, 'checklist')));
  }
  // first prompt
  const cur = S.items[S.idx];
  if (S.prompt) ask(S.prompt.text, S.prompt.kind, S.prompt.fuId); else ask(cur.q.question, 'main', null, cur.q.scenario);
}

function finish() {
  if (!S) return;
  stopSpeaking();
  const items = S.items.filter((it) => it.answers.some((a) => !a.skipped));
  const out = items.map((it) => {
    const r = E.scoreItem({ q: it.q, answers: it.answers.filter((a) => !a.skipped) });
    review(it.qid, r.final);
    for (const kp of it.q.keyPoints) if (!r.hits[kp.id]) { const k = `${it.qid}|${kp.id}`; ST.kpMiss[k] = (ST.kpMiss[k] || 0) + 1; }
    return { qid: it.qid, question: it.q.question, answers: it.answers, self: {}, selfScore: null, final: r.final };
  });
  const rec = { id: S.id, at: S.at, minutes: S.minutes, scenarioId: S.scenario ? S.scenario.id : null, items: out, score: out.length ? Math.round(out.reduce((a, x) => a + x.final, 0) / out.length) : 0 };
  if (out.length) { ST.sessions.push(rec); ST.sessions = ST.sessions.slice(-200); markDay(); save(); }
  S = null;
  if (out.length) go('#/feedback/' + rec.id); else go('#/home');
}

// ---------- Feedback ----------
export function renderFeedback(v, id) {
  const sess = ST.sessions.find((s) => s.id === id);
  if (!sess) { v.replaceChildren(header(t('feedback')), h('p', { class: 'empty' }, t('noData'))); return; }
  const scored = sess.items.map((it) => { const q = C.bank.qById[it.qid]; return q ? { it, q, r: E.scoreItem({ q, answers: it.answers.filter((a) => !a.skipped), self: it.self, selfScore: it.selfScore }) } : { it, q: null, r: null }; });
  const ok = scored.filter((x) => x.r);
  const avgOf = (f) => { const vals = ok.map(f).filter((x) => x != null); return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null; };
  const fl = avgOf((x) => x.r.fluency.score), stc = avgOf((x) => x.r.structure.score), wd = avgOf((x) => x.r.wording.score);
  sess.score = ok.length ? Math.round(ok.reduce((a, x) => a + x.r.final, 0) / ok.length) : sess.score;
  const wpm = avgOf((x) => x.r.fluency.wpm);
  const fillers = ok.reduce((a, x) => a + x.r.fluency.fillerN, 0), pauses = ok.reduce((a, x) => a + x.r.fluency.pauses, 0);
  const gauge = (ic, label, val, line, color) => h('div', { class: 'gauge' }, ring(val == null ? 0 : val, 64, val == null ? 'n/a' : String(val), color), h('b', null, icon(ic, 14), ' ', label), h('small', null, line));
  v.replaceChildren(header(t('feedback'), { backIcon: 'home', onBack: () => go('#/home') }),
    h('div', { class: 'fb-top' }, ring(sess.score, 108, String(sess.score), 'var(--acc)'), h('div', null, h('b', { class: 'big' }, t('overall')), h('small', null, `${sess.items.length} ${t('perQ')} · ${new Date(sess.at).toLocaleString()}`), h('small', { class: 'wts' }, fl == null ? L('冇語音數據：總分 = 結構 67% + 用詞 33%（唔計流暢度）', 'No spoken data: overall = structure 67% + word choice 33% (fluency left out)') : L('總分 = 結構 50% + 用詞 25% + 流暢度 25%', 'Overall = structure 50% + word choice 25% + fluency 25%')), reveal(L('分數點計？', 'How is this scored?'), h('p', null, t('aboutScore'), ' ', L('流暢度只計講嘅答案；打字答案顯示 n/a。語音轉文字通常會刪走 um/uh，所以口頭禪數字可能偏低。', 'Fluency only counts spoken answers; typed answers show n/a. Speech-to-text often drops um/uh, so filler counts may be low.')), false, 'info'))),
    h('div', { class: 'btn-row' }, readBtn(() => [`Overall score ${sess.score}.`, fl != null ? `Fluency ${fl}.` : 'Fluency not measured for typed answers.', `Structure ${stc}.`, `Word choice ${wd}.`].join(' '), L('讀出總結', 'Read summary')),
      readBtn(() => [`Overall score ${sess.score}.`, ...scored.map(itemSpeech)].join(' '), L('讀出全部反饋', 'Read all feedback')), h('button', { type: 'button', class: 'btn sm', onclick: () => stopSpeaking() }, icon('stop', 14), ' ', L('停', 'Stop'))),
    h('div', { class: 'gauges' },
      gauge('mic', t('fluency'), fl, wpm ? `${wpm} wpm · ${fillers} ${t('fillers')} · ${pauses} ${t('pauses')}` : L('冇語音數據', 'no spoken data'), 'var(--c2)'),
      gauge('tree', t('structure'), stc, `${t('coverage')} ${avgOf((x) => x.r.structure.coverage) ?? 0}%`, 'var(--acc)'),
      gauge('book', t('wording'), wd, `${ok.reduce((a, x) => a + x.r.wording.vague.reduce((s, [, n]) => s + n, 0), 0)} ${t('vague')} · ${ok.reduce((a, x) => a + x.r.wording.hedges.reduce((s, [, n]) => s + n, 0), 0)} ${t('hedges')}`, 'var(--c3)')),
    h('div', { class: 'fb-items' }, scored.map((x, i) => itemCard(sess, x, i, v, id))),
    h('section', { class: 'card bot' }, h('h3', null, icon('bot', 18), ' ', t('botGrade')), h('p', { class: 'muted' }, t('botOff')),
      btn([icon('copy', 16), ' ', t('copyPack')], () => copyPack(sess, scored), ''),
      reveal(L('預覽提示', 'Preview prompt'), h('pre', { class: 'prompt' }, buildPrompt(sess, scored)), false, 'info')),
    h('div', { class: 'btn-row' }, btn([icon('repeat', 16), ' ', t('retry')], () => startSession({ questionIds: sess.items.map((i) => i.qid), minutes: sess.minutes }), ''), btn([icon('home', 16), ' ', t('home')], () => go('#/home'), 'primary')));
}
function itemCard(sess, { it, q, r }, i, v, id) {
  if (!q) return h('section', { class: 'card' }, h('p', { lang: 'en' }, it.question), h('p', { class: 'muted' }, L('題目已唔喺題庫', 'Question no longer in the bank')));
  const rerender = () => { save(); renderFeedback(v, id); };
  const d = h('details', { class: 'fbq', open: i === 0 || null });
  const fl = r.fluency, wd = r.wording, st = r.structure;
  const all = it.answers.filter((a) => !a.skipped).map((a) => a.text).join('\n');
  d.append(
    h('summary', null, ring(r.final, 44, String(r.final)), h('span', { class: 'qc-t' }, h('b', { lang: 'en' }, q.question), h('small', null, `${t('coverage')} ${st.coverage}% · ${fl.wpm ? fl.wpm + ' wpm' : 'typed'}${it.selfScore ? ' · ' + t('selfScore') + ' ' + it.selfScore + '/5' : ''}`)), icon('plus', 16, 'rv-x')),
    h('div', { class: 'rv-b' },
      h('div', { class: 'btn-row' }, readBtn(() => itemSpeech({ it, q, r }, i), L('讀出呢題反饋', 'Read this feedback')), emailBtn(sess, { it, q, r })),
      wentWell(q, r, all),
      h('h4', null, icon('checklist', 16), ' ', t('keyPoints'), h('small', { class: 'muted' }, ' · ' + t('tapToCheck'))),
      h('ul', { class: 'kpc' }, q.keyPoints.map((k) => { const on = !!r.hits[k.id]; const autoOn = !!r.auto[k.id]; const tips = on ? [] : q.feedbackGuide.commonGaps.filter((g) => g.keyPointId === k.id);
        return h('li', null, h('button', { type: 'button', class: 'kpb' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { it.self = { ...(it.self || {}), [k.id]: !on }; rerender(); } }, icon(on ? 'check' : 'x', 16), h('span', { lang: 'en' }, k.point), autoOn ? h('small', { class: 'auto' }, 'auto') : null),
          tips.map((g) => h('p', { class: 'gap-tip', lang: 'en' }, icon('bolt', 14), ' ', h('b', null, g.gap ? g.gap + ' — ' : ''), g.improveTip || ''))); })),
      rewrites(q, all),
      h('div', { class: 'mini3' },
        h('div', null, h('b', null, t('fluency')), ...(fl.score == null ? [h('small', { class: 'nospk' }, L('冇語音數據（打字／貼上）', 'No spoken data (typed / pasted)'))] : [h('small', null, `${fl.wpm ?? '–'} wpm`), h('small', null, `${t('fillers')}: ${fl.fillers.map(([k, n]) => `${k}×${n}`).join(', ') || 0}`), h('small', null, `${t('pauses')} (≥3s): ${fl.pauses}`)])),
        h('div', null, h('b', null, t('structure')), h('small', null, `${t('coverage')} ${st.coverage}%`), st.useStar ? h('div', { class: 'starrow' }, ['S', 'T', 'A', 'R'].map((k) => h('span', { class: st.star[k] ? 'on' : '' }, k))) : h('small', null, `${L('分點詞', 'Signposts')}: ${st.signposts}`)),
        h('div', null, h('b', null, t('wording')), h('small', null, `${t('senior')}: ${wd.senior.length}`), h('small', null, `${t('numbers')}: ${wd.numbers}`), h('small', null, `${t('iwe')}: ${wd.I}/${wd.we}`))),
      wd.tips.length || wd.hedges.length ? reveal(L('用詞建議', 'Wording tips'), h('ul', { class: 'tips', lang: 'en' }, wd.tips.map((x) => h('li', null, x)), wd.hedges.length ? h('li', null, `Hedges: ${wd.hedges.map(([w, n]) => `"${w}"×${n}`).join(', ')} → state your view, then the condition.`) : null, wd.I < wd.we && st.useStar ? h('li', null, 'More "we" than "I": say what YOU did.') : null), true, 'book') : null,
      reveal(t('transcript'), h('div', { class: 'tx' }, it.answers.map((a) => h('div', { class: 'txa' }, h('small', { class: 'kind' }, a.kind === 'fu' ? t('followUp') : t('q')), h('p', { lang: 'en', class: 'tq' }, a.prompt), h('p', { lang: 'en' }, a.skipped ? '(skipped)' : a.text), a.audio ? audioEl(a) : null))), false, 'chat'),
      h('div', { class: 'self' }, h('b', null, t('selfScore')), h('div', { class: 'seg five' }, [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', class: it.selfScore === n ? 'on' : '', title: q.rubric[String(n)] || '', onclick: () => { it.selfScore = it.selfScore === n ? null : n; rerender(); } }, String(n)))), h('small', { class: 'muted' }, L(`App 建議：${r.suggested}`, `App suggests: ${r.suggested}`))),
      Object.keys(q.rubric).length ? reveal(t('rubric'), rubricView(q.rubric), false, 'trophy') : null,
      q.redFlags.length ? reveal(t('redFlags'), h('ul', { class: 'rf' }, q.redFlags.map((x) => h('li', { lang: 'en' }, x))), false, 'flag') : null,
      q.modelAnswer ? reveal(t('model') + (q.modelAnswerKeyPoints.length ? L('（按重點標色）', ' (highlighted by key point)') : ''), modelAnswerView(q, r.hits), false, 'book') : null,
      reveal(t('sources'), h('div', null, statusBadge(q), q.status !== 'verified' && q.unverified_reason ? h('p', { class: 'unv-r' }, 'UNVERIFIED: ' + q.unverified_reason) : null, sourcesList(q.sources)), false, 'link')));
  it.final = r.final;
  return d;
}
function wentWell(q, r, all) {
  const hitKps = q.keyPoints.filter((k) => r.hits[k.id]);
  const sig = q.feedbackGuide.strengthSignals.map((x) => [x, E.signalHit(x, all)]);
  const shown = sig.filter(([, on]) => on);
  if (!hitKps.length && !sig.length) return null;
  return h('div', { class: 'well' }, h('h4', null, icon('star', 16), ' ', L('做得好', 'What went well')),
    shown.length ? h('ul', { class: 'okl', lang: 'en' }, shown.map(([x]) => h('li', null, icon('check', 14), ' ', x))) : null,
    !shown.length && hitKps.length ? h('ul', { class: 'okl', lang: 'en' }, hitKps.slice(0, 3).map((k) => h('li', null, icon('check', 14), ' ', k.point))) : null,
    sig.length > shown.length ? reveal(L(`面試官想聽到嘅訊號（${shown.length}/${sig.length}）`, `Signals interviewers look for (${shown.length}/${sig.length})`), h('ul', { class: 'sigl', lang: 'en' }, sig.map(([x, on]) => h('li', { class: on ? 'on' : '' }, icon(on ? 'check' : 'dot', 14), ' ', x))), false, 'info') : null,
    sig.length ? h('small', { class: 'muted' }, L('「訊號」係按字眼粗略比對，只供參考。', 'Signal matching is a rough word match, for guidance only.')) : null);
}
function rewrites(q, all) {
  const ex = q.feedbackGuide.rewriteExamples;
  const flagged = E.flagSentences(all);
  if (!ex.length && !flagged.length) return null;
  const pair = (r) => h('div', { class: 'rw', lang: 'en' }, h('p', { class: 'weak' }, icon('x', 14), ' ', r.weak), h('p', { class: 'imp' }, icon('check', 14), ' ', r.improved), r.why ? h('small', null, r.why) : null);
  return reveal(L('改寫示範', 'Rewrite practice') + (flagged.length ? ` (${flagged.length})` : ''), h('div', null,
    flagged.length ? flagged.map((f, i) => h('div', { class: 'rw-me' }, h('p', { class: 'mine', lang: 'en' }, h('small', null, L('你講：', 'You said: ')), '“' + f.s + '”', h('span', { class: 'why' }, ' · ' + f.reasons.slice(0, 3).join(', '))), ex.length ? pair(ex[i % ex.length]) : null))
      : h('p', { class: 'muted' }, L('冇明顯含糊句子。睇下示範：', 'No vague sentences flagged. Worked examples:')),
    !flagged.length ? ex.map(pair) : null), !!flagged.length, 'book');
}
function audioEl(a) {
  const el = h('audio', { controls: true, preload: 'none', class: 'aud' });
  audioGet(a.audio).then((blob) => { if (blob) el.src = URL.createObjectURL(blob); }).catch(() => {});
  const w = h('div', { class: 'audw' }, icon('play', 14), ' ', t('playback'), el,
    h('button', { type: 'button', class: 'icon-btn sm del-rec', 'aria-label': L('刪除呢段錄音', 'Delete this recording'), title: L('刪除呢段錄音', 'Delete this recording'), onclick: async () => {
      if (!confirm(L('刪除呢段錄音？文字同分數會保留。', 'Delete this recording? The transcript and scores stay.'))) return;
      try { el.pause(); if (el.src) URL.revokeObjectURL(el.src); await deleteRecording(a); w.replaceWith(h('small', { class: 'muted' }, L('錄音已刪除', 'Recording deleted'))); toast(L('錄音已刪除', 'Recording deleted')); } catch { toast(L('刪除唔到', 'Could not delete')); }
    } }, icon('trash', 16)));
  return w;
}
// ---------- Option C: email one answer for marking (invited testers only) ----------
function gradeItem(sess, { it, q, r }) {
  const ans = it.answers.filter((a) => !a.skipped);
  const ms = ans.reduce((s, a) => s + (a.ms || 0), 0);
  const modes = ans.map((a) => a.mode);
  return {
    questionId: it.qid, question: it.question, answers: it.answers,
    durationSec: ms ? Math.round(ms / 1000) : null,
    mode: modes.includes('speech') ? (modes.every((m) => m === 'speech') ? 'speech' : 'mixed') : (modes[0] || 'typed'),
    scores: r ? { overall: r.final, fluency: r.fluency.score, structure: r.structure.score, wording: r.wording.score, keyPoints: `${q.keyPoints.filter((k) => r.hits[k.id]).length}/${q.keyPoints.length}`, wpm: r.fluency.wpm, fillers: r.fluency.fillerN, selfScore: it.selfScore } : {},
  };
}
function emailBtn(sess, x) {
  if (!GR.enabled(ST.settings)) return null;
  return btn([icon('mail', 16), ' ', L('電郵俾人評分', 'Email for marking')], () => {
    const meta = { appVersion: window.__icBuild || 'dev', contentVersion: C.bank.meta.content_version || '', sessionId: sess.id, answeredAt: new Date(sess.at).toISOString() };
    const m = GR.buildMailto(GR.CFG.emailGradingAddress, meta, gradeItem(sess, x), GR.CFG.mailtoMaxChars);
    const open = h('a', { class: 'btn primary', href: m.url, onclick: () => setTimeout(closeSheets, 300) }, icon('mail', 16), ' ', L('開電郵 app', 'Open my mail app'));
    sheet(L('電郵俾人評分', 'Email for marking'), h('div', { class: 'mail-sheet' },
      h('p', { class: 'priv' }, icon('shield', 16), ' ', L('你嘅答案會由你自己嘅電郵 app 寄去駿嘅評分信箱：', "Your answer will be sent from your own mail app to 駿's grading inbox: "), h('b', null, GR.CFG.emailGradingAddress)),
      h('p', { class: 'priv-store' }, '私隱提示：你嘅答案會存喺評分 bot 嘅信箱。', h('br'), "Privacy note: your answer is stored in the grading bot's mailbox."),
      h('ul', { class: 'mail-what' }, h('li', null, L('會包括：題目、你嘅答案文字、時間、本機分數、app 版本。', 'It includes: the question, your answer text, duration, local scores, app version.')), h('li', null, L('唔會包括錄音或者其他題目。', 'It does not include recordings or other questions.')), h('li', null, L('呢個 app 本身乜都唔寄；要你喺電郵 app 撳「傳送」先會寄出。', 'This app sends nothing itself; nothing goes until you press Send in your mail app.'))),
      m.trimmed ? h('p', { class: 'unv-r' }, L(`答案太長，電郵連結只放到頭 ${m.kept}/${m.total} 個字元（信入面有註明）。可以撳「複製全文」再貼入電郵。`, `The answer is long: the email link keeps the first ${m.kept} of ${m.total} characters (noted in the email). Use "Copy full text" and paste it in if needed.`)) : null,
      h('div', { class: 'btn-row' }, open, btn([icon('copy', 16), ' ', L('複製全文', 'Copy full text')], () => { const full = GR.buildBody(meta, gradeItem(sess, x), GR.answerText(gradeItem(sess, x))); const done = () => toast(t('copied')); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(done, () => fallbackCopy(full, done)); else fallbackCopy(full, done); }, ''), btn(L('取消', 'Cancel'), () => closeSheets(), 'ghost')),
      h('small', { class: 'muted' }, L('主旨：', 'Subject: ') + m.subject)));
  }, 'mailb');
}
// "Bring your own AI": a self-contained grading prompt the user pastes into any AI chat. The app sends nothing.
export function buildPrompt(sess, scored) {
  const L1 = ['You are a senior Internal Audit interviewer (Head of Internal Audit level) at a bank or insurer in Hong Kong.',
    'Grade the candidate\'s interview answers below. Use the key points, rubric, grader instructions and common gaps given for each question.',
    'Do not invent regulations or facts; if unsure, say so. Be direct and specific. Reply in English.', '',
    'For EACH question, reply in exactly this structure:',
    '1. Score: X/5 (use the rubric) and one line why.',
    '2. Strengths: what the candidate did well (quote briefly).',
    '3. Gaps: key points missed or weak (name the key point id, e.g. kp2), using the common gaps where they apply.',
    '4. Improvements: 2-4 concrete things to add or change next time.',
    '5. Rewrites with reasons: quote up to 3 of the candidate\'s sentences, give a stronger rewrite of each, and say why it is stronger.',
    '6. Model answer: a 2-3 minute model answer (about 250-350 words), first person, senior level.', '',
    `Session: ${new Date(sess.at).toISOString().slice(0, 10)} · app keyword estimate ${sess.score}/100 (rough, rule-based)`, ''];
  scored.forEach(({ it, q, r }, i) => {
    L1.push(`=== Question ${i + 1}${q ? ' [' + q.id + ']' : ''} ===`);
    if (q && q.scenario) L1.push(`Setup: ${q.scenario}`);
    L1.push(`Question: ${it.question}`);
    if (q) {
      L1.push('Key points:', ...q.keyPoints.map((k) => `  ${k.id}: ${k.point}`));
      const rb = ['1', '2', '3', '4', '5'].filter((k) => q.rubric[k]); if (rb.length) L1.push('Rubric:', ...rb.map((k) => `  ${k}: ${q.rubric[k]}`));
      if (q.feedbackGuide.graderInstructions) L1.push('Grader instructions: ' + q.feedbackGuide.graderInstructions);
      if (q.feedbackGuide.commonGaps.length) L1.push('Common gaps:', ...q.feedbackGuide.commonGaps.map((g) => `  ${g.keyPointId}: ${g.gap}${g.improveTip ? ' -> Tip: ' + g.improveTip : ''}`));
      if (q.redFlags.length) L1.push('Red flags: ' + q.redFlags.join(' | '));
    }
    L1.push('Candidate transcript:');
    for (const a of it.answers) { if (a.kind === 'fu') L1.push(`  Follow-up: ${a.prompt}`); L1.push(`  Answer: ${a.skipped ? '(skipped)' : a.text}`); }
    if (r) L1.push(`App metrics (rough): key points auto-detected ${q.keyPoints.filter((k) => r.hits[k.id]).length}/${q.keyPoints.length}; ${r.fluency.wpm ? r.fluency.wpm + ' wpm' : 'typed'}; fillers ${r.fluency.fillerN}; self-score ${it.selfScore ?? '-'}`);
    L1.push('');
  });
  return L1.join('\n');
}
function copyPack(sess, scored) {
  const text = buildPrompt(sess, scored);
  const done = () => toast(t('copied'));
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done)); else fallbackCopy(text, done);
}
// Spoken feedback (English, matches the English voice).
function itemSpeech({ it, q, r }, i) {
  if (!q || !r) return '';
  const miss = q.keyPoints.filter((k) => !r.hits[k.id]);
  const tips = miss.flatMap((k) => q.feedbackGuide.commonGaps.filter((g) => g.keyPointId === k.id).map((g) => g.improveTip)).filter(Boolean).slice(0, 2);
  const parts = [`Question ${i + 1}. Score ${r.final}.`, `You covered ${q.keyPoints.length - miss.length} of ${q.keyPoints.length} key points.`];
  if (miss.length) parts.push('Missed: ' + miss.slice(0, 3).map((k) => k.point.split(/[:(;]/)[0]).join('; ') + '.');
  if (tips.length) parts.push('Tip: ' + tips.join(' '));
  if (r.fluency.wpm) parts.push(`Pace ${r.fluency.wpm} words per minute, ${r.fluency.fillerN} fillers, ${r.fluency.pauses} long pauses.`);
  const v = r.wording.vague.reduce((a, [, n]) => a + n, 0), hd = r.wording.hedges.reduce((a, [, n]) => a + n, 0);
  if (v || hd) parts.push(`Word choice: ${v} vague words and ${hd} hedges.`);
  return parts.join(' ');
}
function readBtn(getText, label) {
  return h('button', { type: 'button', class: 'btn sm rd', onclick: (e) => { e.preventDefault(); e.stopPropagation(); unlockTTS(); speak(getText(), ST.settings); } }, icon('speaker', 14), ' ', label || t('listen'));
}
function fallbackCopy(text, done) {
  const ta = h('textarea', { style: 'position:fixed;top:-1000px' }); ta.value = text; document.body.append(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch { sheet('Answer pack', h('textarea', { rows: 12, readonly: true, value: text })); } ta.remove();
}
export const hasLiveSession = () => !!S;
