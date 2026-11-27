// Loads content JSON (live content/ first, bundled sample/ as fallback) and normalises it.
export const C = { bank: null, hot: null, source: 'none', errors: [] };
const LEVELS = ['VP', 'Director', 'MD'];

async function getJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.json();
}
export function fillRubric(rb) {
  const out = {};
  if (!rb || typeof rb !== 'object') return out;
  for (const k of ['1', '2', '3', '4', '5']) if (typeof rb[k] === 'string' && rb[k].trim()) out[k] = rb[k];
  if (!out['2'] && out['1'] && out['3']) out['2'] = `Between 1 and 3: ${out['1']} → ${out['3']}`;
  if (!out['4'] && out['3'] && out['5']) out['4'] = `Between 3 and 5: ${out['3']} → ${out['5']}`;
  return out;
}
export const groupScenarios = (bank, g) => bank.scenarios.filter((s) => s.sector === g || s.sector === 'both');
export const groupQuestions = (bank, g) => bank.questions.filter((q) => q.groups.includes(g));
export function normalise(bank, hot) {
  if (!bank || !Array.isArray(bank.questions) || !bank.questions.length) throw new Error('questions.json has no questions');
  // Hot topics that carry full question fields are practised like any question (same groups, sessions, feedback).
  const seen = new Set(bank.questions.map((q) => q && q.id));
  const hotQs = (hot && Array.isArray(hot.topics) ? hot.topics : []).filter((x) => x && x.id && x.question && !seen.has(x.id)).map((x) => ({ ...x, hot: true, category: x.category || 'Hot topics' }));
  const scen = Array.isArray(bank.scenarios) ? bank.scenarios.filter((s) => s && s.id) : [];
  const sById = Object.fromEntries(scen.map((s) => [s.id, { ...s, question_ids: Array.isArray(s.question_ids) ? s.question_ids.slice() : [] }]));
  const qs = [];
  for (const raw of [...bank.questions, ...hotQs]) {
    if (!raw || !raw.id || !raw.question) continue;
    const q = { ...raw };
    q.level = Array.isArray(q.level) ? q.level : (q.level ? [q.level] : LEVELS.slice());
    q.sector = q.sector || 'both';
    q.keyPoints = (Array.isArray(q.keyPoints) ? q.keyPoints : []).filter((k) => k && k.point).map((k, i) => ({ id: k.id || 'kp' + (i + 1), point: k.point, keywords: Array.isArray(k.keywords) ? k.keywords : [], weight: Number(k.weight) > 0 ? Number(k.weight) : 1 }));
    q.followUps = (Array.isArray(q.followUps) ? q.followUps : []).filter((f) => f && f.question).map((f, i) => ({ id: f.id || 'fu' + (i + 1), question: f.question, trigger: f.trigger && typeof f.trigger === 'object' ? f.trigger : { always: true } }));
    q.rubric = fillRubric(q.rubric);
    q.sources = (Array.isArray(q.sources) ? q.sources : []).filter((s) => s && s.url);
    q.minutes = Number(q.minutes) > 0 ? Number(q.minutes) : 3;
    q.tags = Array.isArray(q.tags) ? q.tags : [];
    q.redFlags = Array.isArray(q.redFlags) ? q.redFlags : [];
    const links = new Set(Array.isArray(q.scenario_ids) ? q.scenario_ids : []);
    if (typeof q.scenarioId === 'string' && q.scenarioId) links.add(q.scenarioId);
    q.scenarioLinks = [...links].filter((id) => sById[id]);
    for (const id of q.scenarioLinks) if (!sById[id].question_ids.includes(q.id)) sById[id].question_ids.push(q.id);
    q.unverified = q.status !== 'verified';
    q.modelAnswer = typeof q.modelAnswer === 'string' ? q.modelAnswer : '';
    const kpSet = new Set(q.keyPoints.map((k) => k.id));
    q.modelAnswerKeyPoints = (Array.isArray(q.modelAnswerKeyPoints) ? q.modelAnswerKeyPoints : []).map((x) => (typeof x === 'string' ? { keyPointId: x } : x && typeof x === 'object' ? { keyPointId: x.keyPointId, excerpt: typeof x.excerpt === 'string' && q.modelAnswer.includes(x.excerpt) ? x.excerpt : '' } : null)).filter((x) => x && kpSet.has(x.keyPointId));
    const fg = q.feedbackGuide && typeof q.feedbackGuide === 'object' ? q.feedbackGuide : {};
    q.feedbackGuide = {
      strengthSignals: Array.isArray(fg.strengthSignals) ? fg.strengthSignals.filter((x) => typeof x === 'string') : [],
      commonGaps: Array.isArray(fg.commonGaps) ? fg.commonGaps.filter((g) => g && kpSet.has(g.keyPointId) && (g.improveTip || g.gap)) : [],
      rewriteExamples: Array.isArray(fg.rewriteExamples) ? fg.rewriteExamples.filter((r) => r && r.weak && r.improved) : [],
      graderInstructions: typeof fg.graderInstructions === 'string' ? fg.graderInstructions : '',
    };
    qs.push(q);
  }
  // Home-screen groups: a question is in the bank and/or insurance group from its own sector plus the sector of
  // any linked scenario that is sector-specific ('both' scenarios add nothing). 'both' questions sit in both groups.
  const G = (x) => (x === 'bank' ? ['bank'] : x === 'insurance' ? ['insurance'] : x === 'both' ? ['bank', 'insurance'] : []);
  const issues = [];
  for (const q of qs) {
    const specific = q.scenarioLinks.map((id) => sById[id].sector).filter((x) => x === 'bank' || x === 'insurance');
    q.groups = [...new Set([...G(q.sector), ...specific.flatMap(G)])];
    if (!q.groups.length) { q.groups = ['bank', 'insurance']; issues.push(`${q.id}: no sector`); }
    else if (q.sector !== 'both' && specific.some((x) => x !== q.sector)) issues.push(`${q.id}: sector ${q.sector} but linked to a ${specific.find((x) => x !== q.sector)} scenario`);
  }
  const qById = Object.fromEntries(qs.map((q) => [q.id, q]));
  for (const s of Object.values(sById)) s.question_ids = s.question_ids.filter((id) => qById[id]);
  return { sectorIssues: issues, meta: { bank_id: bank.bank_id, title: bank.title, content_version: bank.content_version, updated: bank.updated, sample: !!bank.sample }, scenarios: Object.values(sById), questions: qs, qById };
}
export async function loadContent() {
  C.errors = [];
  for (const [dir, label] of [['./content/', 'live'], ['./sample/', 'sample']]) {
    try {
      const raw = await getJson(dir + 'questions.json');
      C.hot = null; C.hotSample = false;
      try { const hot = await getJson(dir + 'hot-topics.json'); C.hot = Array.isArray(hot.topics) ? hot : null; } catch { /* optional file */ }
      const bank = normalise(raw, C.hot);
      C.bank = bank; C.source = bank.meta.sample ? 'sample' : label;
      return C;
    } catch (e) { C.errors.push(String(e.message || e)); }
  }
  throw new Error('No question bank could be loaded: ' + C.errors.join(' | '));
}
