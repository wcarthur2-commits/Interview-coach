// Pure logic: session building, key-point detection, rule-based follow-ups, fluency/structure/wording metrics.
// No DOM, no storage: unit-tested in tools/test-engine.mjs.

export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function hasKeyword(text, kw) {
  const t = ' ' + String(text || '').toLowerCase().replace(/[’]/g, "'") + ' ';
  const k = String(kw || '').toLowerCase().trim();
  if (!k) return false;
  if (k.length <= 3 && /^[a-z0-9]+$/.test(k)) return new RegExp(`[^a-z0-9]${esc(k)}[^a-z0-9]`).test(t);
  return t.includes(k);
}
export function kpHits(q, text) {
  const out = {};
  for (const kp of q.keyPoints) out[kp.id] = kp.keywords.some((k) => hasKeyword(text, k));
  return out;
}
export function coverage(q, hits) {
  const tot = q.keyPoints.reduce((a, k) => a + k.weight, 0) || 1;
  return Math.round((100 * q.keyPoints.reduce((a, k) => a + (hits[k.id] ? k.weight : 0), 0)) / tot);
}
// Follow-up order: probe gaps first (missingKeyPoint), then react to what was said (anyKeyword), then always.
export function nextFollowUp(q, allText, lastText, askedIds) {
  const hits = kpHits(q, allText);
  const open = q.followUps.filter((f) => !askedIds.includes(f.id));
  const rank = (f) => {
    const tr = f.trigger || {};
    if (tr.missingKeyPoint) return hits[tr.missingKeyPoint] === false ? 0 : -1;
    if (Array.isArray(tr.anyKeyword)) return tr.anyKeyword.some((k) => hasKeyword(lastText, k)) ? 1 : -1;
    if (tr.always) return 2;
    return -1;
  };
  const c = open.map((f) => [rank(f), f]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]);
  return c.length ? c[0][1] : null;
}
export const fuPerQuestion = (minutes) => (minutes <= 5 ? 1 : minutes <= 15 ? 1 : 2);

export function matches(q, f) {
  const sec = !f.sector || f.sector === 'any' || f.sector === 'both' || q.sector === 'both' || q.sector === f.sector;
  const dep = !f.dept || f.dept === 'any' || q.dept === f.dept;
  const lev = !f.level || f.level === 'any' || q.level.includes(f.level);
  const foc = !f.focus || f.focus === 'any' || q.category === f.focus;
  return sec && dep && lev && foc;
}
export function buildSession(bank, f, opts = {}) {
  const minutes = Math.max(3, Number(f.minutes) || 15);
  const maxFU = fuPerQuestion(minutes);
  const due = new Set(opts.due || []);
  const seen = opts.seen || {};
  const rnd = opts.rand || Math.random;
  const scen = f.scenarioId ? bank.scenarios.find((s) => s.id === f.scenarioId) : null;
  const grp = (q) => !f.group || !q.groups || q.groups.includes(f.group);
  const foc = (q) => grp(q) && (!f.focus || f.focus === 'any' || q.category === f.focus);
  const lvl = (q) => !f.level || f.level === 'any' || q.level.includes(f.level);
  const score = (q) => (due.has(q.id) ? 0 : seen[q.id] ? 2 : 1) + rnd() * 0.9;
  const sorted = (arr) => arr.map((q) => [score(q), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  let first = scen ? scen.question_ids.map((id) => bank.qById[id]).filter((q) => q && foc(q)) : [];
  if (scen && first.some(lvl)) first = first.filter(lvl);
  first = sorted(first);
  const rest = sorted(bank.questions.filter((q) => !first.includes(q) && grp(q) && matches(q, scen ? { sector: scen.sector, level: f.level || scen.level, focus: f.focus } : f)));
  const ordered = [...first, ...rest];
  const pick = []; let used = 0;
  for (const q of ordered) {
    const cost = q.minutes + (q.followUps.length ? maxFU : 0);
    if (pick.length && used + cost > minutes) continue;
    pick.push(q); used += cost;
    if (used >= minutes) break;
  }
  return { questions: pick, maxFU, minutes, planned: used, scenario: scen };
}

// ---------- text metrics ----------
export const words = (t) => (String(t || '').match(/[A-Za-z0-9][A-Za-z0-9'’%$.-]*/g) || []).length;
const FILLERS = [['um', /\b(um+|umm+)\b/gi], ['uh', /\b(uh+|er+m?|erm)\b/gi], ['like', /(,\s*like\s*,|\blike,|\s,\s*like\b|\blike\s+um\b)/gi],
  ['you know', /\byou know\b(?!\s+(what|how|that|why|when|where|who|which|if|whether))/gi], ['sort of / kind of', /\b(sort|kind) of\b/gi],
  ['basically', /\bbasically\b/gi], ['actually', /\bactually\b/gi], ['I mean', /\bI mean\b/gi], ['literally', /\bliterally\b/gi]];
const VAGUE = ['stuff', 'things', 'something', 'a lot', 'lots of', 'very', 'really', 'some kind', 'various', 'many', 'good', 'bad', 'big', 'nice', 'etc', 'and so on', 'deal with', 'handle', 'look at', 'get'];
const HEDGES = ['i think', 'i guess', 'maybe', 'perhaps', 'probably', 'i feel', 'hopefully', "i'm not sure", 'i am not sure', 'try to', 'kind of', 'sort of', 'i believe', 'might'];
const SENIOR = ['risk appetite', 'tolerance', 'root cause', 'stakeholder', 'escalat', 'board', 'audit committee', 'materiality', 'three lines', 'governance', 'accountab', 'remediation', 'kri', 'kpi', 'risk-based', 'residual risk', 'inherent risk', 'control environment', 'trade-off', 'prioriti', 'mi ', 'regulator', 'customer outcome', 'independen', 'assurance', 'sign-off', 'strategy', 'thematic', 'data analytics', 'tone from the top'];
const ALT = { stuff: 'name the item (e.g. "facility letters")', things: 'name them ("three control gaps")', 'a lot': 'give a number ("about 40%")', very: 'drop it or quantify', really: 'drop it', good: '"effective", "well-designed"', bad: '"ineffective", "high residual risk"', handle: '"own", "remediate", "escalate"', 'deal with': '"resolve", "remediate"', 'look at': '"test", "review", "assess"', many: 'give a number', various: 'name two or three' };
function countList(text, list) {
  const t = ' ' + String(text || '').toLowerCase().replace(/[’]/g, "'") + ' ';
  const out = [];
  for (const w of list) { const n = (t.match(new RegExp((/^[a-z]/.test(w) ? '[^a-z]' : '') + esc(w) + (/[a-z]$/.test(w) && w.length > 4 ? '' : '(?=[^a-z])'), 'g')) || []).length; if (n) out.push([w, n]); }
  return out;
}
export function fillerCounts(text) { const out = []; for (const [k, re] of FILLERS) { const n = (String(text || '').match(re) || []).length; if (n) out.push([k, n]); } return out; }

// ans: {text, ms, mode:'speech'|'dictation'|'typed'|'record', gaps:[ms...]}
export const isSpoken = (ans) => !!ans && ans.mode === 'speech' && (ans.srEvents > 0 || (ans.ms > 0 && Array.isArray(ans.gaps)));
export function fluency(ans) {
  const w = words(ans.text);
  // Fluency only exists for answers that came from speech recognition (recognizer events + timing).
  // Typed, pasted or keyboard-dictated text has no reliable timing: no WPM, pauses, fillers or score.
  const spoken = isSpoken(ans);
  const min = Math.max(ans.ms || 0, 1) / 60000;
  const wpm = w && spoken && ans.ms > 4000 ? Math.round(w / min) : null;
  const fil = spoken ? fillerCounts(ans.text) : [];
  const fillerN = fil.reduce((a, [, n]) => a + n, 0);
  const per100 = w ? (100 * fillerN) / w : 0;
  const pauses = spoken ? (ans.gaps || []).filter((g) => g >= 3000).length : 0;
  let score = null;
  if (spoken && w >= 5) {
    score = 100;
    if (wpm != null) score -= Math.min(30, wpm < 110 ? (110 - wpm) / 2 : wpm > 170 ? (wpm - 170) / 2 : 0);
    score -= Math.min(30, Math.max(0, per100 - 2) * 5);
    score -= Math.min(30, Math.max(0, pauses - 1) * 8);
    score = Math.round(clamp(score));
  }
  return { words: w, wpm, fillers: fil, fillerN, per100: Math.round(per100 * 10) / 10, pauses, score, spoken };
}
const STAR = {
  S: [/\b(when i was|at the time|in 20\d\d|last year|situation|context|background|our (bank|team|business))\b/i],
  T: [/\b(my (task|role|job|goal|objective)|i was (responsible|asked|accountable)|needed to|had to|the goal)\b/i],
  A: [/\bI\s+(?:[a-z]+-)?[a-z]{2,}ed\b/i, /\bI\s+(led|built|ran|set up|made|took|met|chose|drove|wrote|spoke|brought|held|won|sought|went)\b/i],
  R: [/\b(as a result|result(ed)?|outcome|reduced|increased|improved|saved|closed|delivered|cut)\b|\d+\s?%/i],
};
const SIGNPOST = /\b(first(ly)?|second(ly)?|third(ly)?|finally|to (sum up|summari[sz]e)|in summary|three (things|areas|points)|two (things|areas)|on one hand|then|next)\b/gi;
export function structure(q, allText, hits) {
  const cov = coverage(q, hits);
  const star = Object.fromEntries(Object.entries(STAR).map(([k, res]) => [k, res.some((re) => re.test(allText))]));
  const starPct = Math.round((100 * Object.values(star).filter(Boolean).length) / 4);
  const sign = (String(allText).match(SIGNPOST) || []).length;
  const useStar = ['behavioural', 'leadership'].includes(q.type) || !!q.starHint;
  const form = useStar ? starPct : clamp(sign * 25);
  return { coverage: cov, star, starPct, useStar, signposts: sign, score: Math.round(cov * 0.75 + form * 0.25) };
}
export function wording(text) {
  const vague = countList(text, VAGUE), hedges = countList(text, HEDGES), senior = countList(text, SENIOR);
  const numbers = (String(text).match(/\b\d[\d,.]*\s?(%|percent|million|bn|billion|m\b|k\b|days|months|years|x)?/gi) || []).length;
  const I = (String(text).match(/\bI\b/g) || []).length, we = (String(text).match(/\bwe\b/gi) || []).length;
  const n = (l) => l.reduce((a, [, c]) => a + c, 0);
  const score = Math.round(clamp(70 + Math.min(20, n(senior) * 4) + Math.min(10, numbers * 3) - Math.min(30, n(vague) * 3) - Math.min(30, n(hedges) * 4)));
  const tips = vague.filter(([w]) => ALT[w]).map(([w]) => `"${w}" → ${ALT[w]}`);
  return { vague, hedges, senior, numbers, I, we, score, tips };
}
// One question item: {q, answers:[{text, ms, mode, gaps}], self:{kpId:bool}, selfScore}
export function scoreItem(item) {
  const all = item.answers.map((a) => a.text).join('\n');
  const auto = kpHits(item.q, all);
  const hits = { ...auto, ...(item.self || {}) };
  const st = structure(item.q, all, hits);
  const wd = wording(all);
  const fl = item.answers.map(fluency);
  const spokenFl = fl.filter((f) => f.score != null);
  const flScore = spokenFl.length ? Math.round(spokenFl.reduce((a, f) => a + f.score, 0) / spokenFl.length) : null;
  const parts = [[st.score, 0.5], [wd.score, 0.25]]; if (flScore != null) parts.push([flScore, 0.25]);
  const wsum = parts.reduce((a, [, w]) => a + w, 0);
  const auto100 = Math.round(parts.reduce((a, [v, w]) => a + v * w, 0) / wsum);
  const final = item.selfScore ? item.selfScore * 20 : auto100;
  const agg = fl.reduce((a, f) => ({ words: a.words + f.words, fillerN: a.fillerN + f.fillerN, pauses: a.pauses + f.pauses }), { words: 0, fillerN: 0, pauses: 0 });
  const wpms = fl.filter((f) => f.wpm != null).map((f) => f.wpm);
  const weights = flScore != null ? 'structure 50% · word choice 25% · fluency 25%' : 'structure 67% · word choice 33% (no spoken data, fluency left out)';
  return { weights, auto, hits, structure: st, wording: wd, fluency: { score: flScore, ...agg, wpm: wpms.length ? Math.round(wpms.reduce((a, b) => a + b, 0) / wpms.length) : null, fillers: mergeCounts(fl.map((f) => f.fillers)) }, auto100, final, suggested: Math.max(1, Math.min(5, Math.round(st.coverage / 20) || 1)) };
}
function mergeCounts(lists) { const m = {}; for (const l of lists) for (const [k, n] of l) m[k] = (m[k] || 0) + n; return Object.entries(m).sort((a, b) => b[1] - a[1]); }
// Detect keyboard dictation: most text arrived in multi-character chunks. Heuristic, untested on iOS.
export function inputMode(chunks) {
  const total = chunks.reduce((a, c) => a + c, 0);
  if (!total) return 'typed';
  const big = chunks.filter((c) => c >= 4).reduce((a, c) => a + c, 0);
  return big / total > 0.5 ? 'dictation' : 'typed';
}

// ---------- feedback helpers (Feedback additions) ----------
export const sentences = (text) => String(text || '').split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 2);
// Sentences worth rewriting: vague words or hedges, and no number.
export function flagSentences(text) {
  const out = [];
  for (const s of sentences(text)) {
    const v = countList(s, VAGUE).map(([w]) => w), hd = countList(s, HEDGES).map(([w]) => w);
    if (v.length + hd.length) out.push({ s, reasons: [...v, ...hd] });
  }
  return out.slice(0, 4);
}
const STOP = new Set(['about', 'their', 'there', 'which', 'would', 'should', 'could', 'where', 'these', 'those', 'other', 'being', 'mentions', 'mention', 'explains', 'clear', 'clearly', 'gives', 'shows', 'with', 'from', 'that', 'this', 'into', 'what', 'when', 'your', 'have', 'they', 'uses', 'using']);
const stems = (t) => [...new Set((String(t).toLowerCase().match(/[a-z][a-z-]{3,}/g) || []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 6)))];
// Heuristic: a strength signal is "likely shown" when at least 2 of its content words (or half, if short) appear in the answer.
export function signalHit(signal, text) {
  const sig = stems(signal); if (!sig.length) return false;
  const ans = new Set(stems(text));
  const n = sig.filter((w) => ans.has(w)).length;
  return n >= Math.min(2, Math.ceil(sig.length / 2));
}
// Split modelAnswer into segments [{text, kp|null}] using excerpts (first occurrence, non-overlapping).
export function highlightSegments(model, mkp) {
  const spans = [];
  for (const it of mkp || []) {
    if (!it.excerpt) continue;
    const i = model.indexOf(it.excerpt);
    if (i < 0 || spans.some(([a, b]) => i < b && i + it.excerpt.length > a)) continue;
    spans.push([i, i + it.excerpt.length, it.keyPointId]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const out = []; let pos = 0;
  for (const [a, b, kp] of spans) { if (a > pos) out.push({ text: model.slice(pos, a), kp: null }); out.push({ text: model.slice(a, b), kp }); pos = b; }
  if (pos < model.length) out.push({ text: model.slice(pos), kp: null });
  return out;
}
