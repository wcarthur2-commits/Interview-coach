// Option C: "Email for marking" for invited testers only.
// The app never sends anything: it opens a mailto: link in the user's own mail app.
// Config lives in ./config.json (emailGradingAddress, inviteCodeHash). If either is empty the feature is hidden.
export const CFG = { emailGradingAddress: '', inviteCodeHash: '', mailtoMaxChars: 4000, loaded: false };
export const FORMAT = 'IC-GRADE/1';

export async function loadConfig() {
  try {
    const r = await fetch('./config.json', { cache: 'no-cache' });
    if (r.ok) {
      const c = await r.json();
      CFG.emailGradingAddress = typeof c.emailGradingAddress === 'string' ? c.emailGradingAddress.trim() : '';
      CFG.inviteCodeHash = typeof c.inviteCodeHash === 'string' ? normHash(c.inviteCodeHash) : '';
      const m = Number(c.mailtoMaxChars); if (m >= 1000 && m <= 100000) CFG.mailtoMaxChars = m;
    }
  } catch { /* no config: feature stays off */ }
  CFG.loaded = true;
  return CFG;
}
export const normHash = (x) => String(x || '').trim().toLowerCase().replace(/^sha256:/, '');
const validAddr = (a) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(a);
/** Config is complete (address + invite hash). Only then is the tester section shown in Settings. */
export const configured = (c = CFG) => !!(c.emailGradingAddress && validAddr(c.emailGradingAddress) && /^[0-9a-f]{64}$/.test(c.inviteCodeHash));
/** Feature on: config complete AND this device unlocked with the matching invite code. */
export const enabled = (settings, c = CFG) => configured(c) && normHash(settings && settings.testerHash) === c.inviteCodeHash;

export async function sha256Hex(text) {
  if (!(globalThis.crypto && crypto.subtle)) throw new Error('no-subtle');
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** Invite codes are compared case-insensitively, with spaces removed. */
export const normCode = (code) => String(code || '').replace(/\s+/g, '').toUpperCase();

const n = (x) => (x == null ? 'n/a' : String(x));
/**
 * Plain-text body a grader can parse. Everything between the BEGIN and END lines is machine-readable:
 * "key: value" header lines, then QUESTION and ANSWER blocks.
 */
export function buildBody(meta, item, answerText) {
  const sc = item.scores || {};
  return [
    `${FORMAT} BEGIN`,
    'app: interview-coach',
    `appVersion: ${meta.appVersion || 'dev'}`,
    `contentVersion: ${meta.contentVersion || 'n/a'}`,
    `questionId: ${item.questionId}`,
    `sessionId: ${meta.sessionId || 'n/a'}`,
    `answeredAt: ${meta.answeredAt || ''}`,
    `durationSec: ${n(item.durationSec)}`,
    `answerMode: ${item.mode || 'n/a'}`,
    `localScores: overall=${n(sc.overall)}; fluency=${n(sc.fluency)}; structure=${n(sc.structure)}; wording=${n(sc.wording)}; keyPoints=${n(sc.keyPoints)}; wpm=${n(sc.wpm)}; fillers=${n(sc.fillers)}; selfScore=${n(sc.selfScore)}`,
    `trimmed: ${meta.trimmed ? meta.trimmed : 'no'}`,
    '--- QUESTION ---',
    item.question,
    '--- ANSWER ---',
    answerText,
    '--- END ---',
    `${FORMAT} END`,
  ].join('\n');
}
export function answerText(item) {
  return item.answers.map((a) => (a.kind === 'fu' ? `[Follow-up] ${a.prompt}\n[Answer] ${a.skipped ? '(skipped)' : a.text}` : `[Answer] ${a.skipped ? '(skipped)' : a.text}`)).join('\n');
}
const mk = (to, subject, body) => `mailto:${encodeURIComponent(to).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
/** Build the mailto: URL. If it is longer than maxChars, trim the answer text and say so in the body. */
export function buildMailto(to, meta, item, maxChars = 4000) {
  const subject = `[IC-GRADE] ${item.questionId}`;
  const full = answerText(item);
  const body0 = buildBody(meta, item, full);
  const url = mk(to, subject, body0);
  if (url.length <= maxChars) return { url, subject, body: body0, trimmed: false, kept: full.length, total: full.length };
  let lo = 0, hi = full.length, best = null; // longest answer prefix that fits, with a trim note
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const note = `[TRIMMED by app: first ${mid} of ${full.length} characters kept to fit the email link limit. The full answer stays on the device.]`;
    const body = buildBody({ ...meta, trimmed: `yes (${mid}/${full.length} chars)` }, item, full.slice(0, mid) + ' …\n' + note);
    const u = mk(to, subject, body);
    if (u.length <= maxChars) { best = { url: u, subject, body, trimmed: true, kept: mid, total: full.length }; lo = mid + 1; } else hi = mid - 1;
  }
  if (best) return best;
  const body = buildBody({ ...meta, trimmed: 'yes (0)' }, item, '[TRIMMED: answer too long for an email link]');
  return { url: mk(to, subject, body), subject, body, trimmed: true, kept: 0, total: full.length };
}
