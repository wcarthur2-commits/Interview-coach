// Local-only storage. localStorage: settings, sessions, progress, stories. IndexedDB: audio blobs.
// Nothing here is ever sent anywhere. The service worker never touches this.
const KEY = 'ic.v1';
const DEF = () => ({
  settings: { lang: null, autoRead: true, answerBy: 'speak', record: true, recDefault: 2, testerHash: '', voice: '', rate: 1, minutes: 15 },
  sessions: [],          // [{id, at, scenarioId, minutes, items:[{qid, answers:[{kind, text, ms, words, pauses, mode, fuId}], hits:[], self:{}, selfScore, metrics}] , score}]
  qstats: {},            // qid -> {n, best, last, due, box}
  kpMiss: {},            // "qid|kpid" -> misses
  stories: [],           // [{id, title, s, t, a, r, tags, at}]
  checks: {},            // checklist id -> true
  days: [],              // practice day keys for streak
});
export let ST = DEF();
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const v = JSON.parse(raw); ST = { ...DEF(), ...v, settings: { ...DEF().settings, ...(v.settings || {}) } };
      // v2: recording became on by default (駿, 2026-11-27). Older saves never chose 'off' themselves.
      if (ST.settings.recDefault !== 2) { ST.settings.record = true; ST.settings.recDefault = 2; } }
  } catch { /* keep defaults; never delete the stored value */ }
  return ST;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(ST)); return true; } catch { return false; }
}
export function replaceAll(v) { ST = { ...DEF(), ...v, settings: { ...DEF().settings, ...(v.settings || {}) } }; save(); }
export function wipePractice() { const keep = ST.settings; ST = DEF(); ST.settings = keep; save(); audioClear().catch(() => {}); }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function markDay() { const k = dayKey(); if (!ST.days.includes(k)) { ST.days.push(k); ST.days = ST.days.slice(-400); } }
export function streak() {
  const set = new Set(ST.days); let n = 0; const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// Spaced repetition (Leitner boxes: 1,3,7,14,30 days). Score 0-100.
const BOX_DAYS = [1, 3, 7, 14, 30];
export function review(qid, score) {
  const q = ST.qstats[qid] || { n: 0, best: 0, last: 0, box: 0 };
  q.n += 1; q.last = score; q.best = Math.max(q.best, score);
  q.box = score >= 70 ? Math.min(q.box + 1, BOX_DAYS.length - 1) : 0;
  const d = new Date(); d.setDate(d.getDate() + BOX_DAYS[q.box]); q.due = dayKey(d);
  ST.qstats[qid] = q;
}
export function dueIds() { const today = dayKey(); return Object.entries(ST.qstats).filter(([, v]) => v.due && v.due <= today).map(([k]) => k); }

// ---- IndexedDB audio ----
let dbp;
function db() {
  if (!('indexedDB' in self)) return Promise.reject(new Error('no IndexedDB'));
  dbp = dbp || new Promise((res, rej) => {
    const r = indexedDB.open('ic-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) { return db().then((d) => new Promise((res, rej) => { const t = d.transaction('clips', mode); const st = t.objectStore('clips'); const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); })); }
export const audioPut = (key, blob) => tx('readwrite', (s) => s.put(blob, key));
export const audioGet = (key) => tx('readonly', (s) => s.get(key));
export const audioClear = () => tx('readwrite', (s) => s.clear());
export const audioDel = (key) => tx('readwrite', (s) => s.delete(key));
/** All answers that point at a stored recording. */
export const recordedAnswers = () => ST.sessions.flatMap((s) => s.items.flatMap((it) => it.answers.filter((a) => a.audio)));
/** Delete every recording and the links to them; transcripts and scores stay. */
export async function deleteAllRecordings() { await audioClear(); for (const a of recordedAnswers()) { delete a.audio; delete a.audioType; } save(); }
export async function deleteRecording(a) { if (a.audio) await audioDel(a.audio); delete a.audio; delete a.audioType; save(); }
