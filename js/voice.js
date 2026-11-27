// Voice: text-to-speech for questions, speech-to-text for answers, optional local recording.
// Everything degrades: no TTS -> text only; no speech recognition -> textarea (iOS keyboard mic works there); no recorder -> no playback.
const SR = self.SpeechRecognition || self.webkitSpeechRecognition || null;

export function caps() {
  return {
    tts: 'speechSynthesis' in self && typeof self.SpeechSynthesisUtterance === 'function',
    sr: !!SR,
    rec: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && self.MediaRecorder),
    standalone: !!((self.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone),
    ios: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  };
}

// ---------- TTS ----------
let unlocked = false;
export function enVoices() {
  if (!caps().tts) return [];
  return speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang)).sort((a, b) => (b.localService - a.localService) || a.lang.localeCompare(b.lang));
}
export function onVoices(cb) { if (caps().tts) { speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', cb); setTimeout(cb, 400); } }
// Must be called synchronously inside a tap handler: iOS only allows speech that starts from a user gesture.
export function unlockTTS() {
  if (!caps().tts || unlocked) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); unlocked = true; } catch { /* ignore */ }
}
export function speak(text, { voice = '', rate = 1, onend } = {}) {
  if (!caps().tts || !text) { if (onend) onend(); return false; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = enVoices().find((x) => x.name === voice) || enVoices().find((x) => /en-(US|GB)/i.test(x.lang));
    if (v) u.voice = v;
    u.lang = v ? v.lang : 'en-US';
    u.rate = Math.max(0.6, Math.min(1.4, Number(rate) || 1));
    let done = false; const fin = () => { if (!done) { done = true; if (onend) onend(); } };
    u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u);
    if (speechSynthesis.paused) speechSynthesis.resume();
    return true;
  } catch { if (onend) onend(); return false; }
}
export function stopSpeaking() { try { if (caps().tts) speechSynthesis.cancel(); } catch { /* ignore */ } }

// ---------- Speech recognition ----------
// Safari ends recognition after silence; we restart while the user still has the mic on.
export function createRecognizer({ lang = 'en-US', onText, onError, onState }) {
  if (!SR) return null;
  let rec = null, active = false, base = '', restarts = 0, lastEvt = 0, startedAt = 0;
  const gaps = [];
  function make() {
    const r = new SR();
    r.lang = lang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    let sessionFinal = '';
    r.onresult = (e) => {
      const now = performance.now();
      if (lastEvt && now - lastEvt > 0) gaps.push(now - lastEvt);
      lastEvt = now;
      let interim = ''; sessionFinal = '';
      for (let i = 0; i < e.results.length; i++) { const res = e.results[i]; if (res.isFinal) sessionFinal += res[0].transcript + ' '; else interim += res[0].transcript; }
      onText && onText((base + sessionFinal).replace(/\s+/g, ' ').trim(), interim.trim());
    };
    r.onerror = (e) => {
      const code = e.error || 'error';
      if (code === 'no-speech' || code === 'aborted') return; // restart handles it
      active = false; onError && onError(code);
    };
    r.onend = () => {
      base = (base + sessionFinal).replace(/\s+/g, ' ').trim() + ' ';
      if (active && restarts < 30) { restarts++; try { rec = make(); rec.start(); return; } catch (err) { active = false; onError && onError('restart-failed'); } }
      active = false; onState && onState(false);
    };
    return r;
  }
  return {
    start(existing = '') {
      base = existing ? existing.trim() + ' ' : ''; restarts = 0; gaps.length = 0; lastEvt = 0; startedAt = performance.now();
      try { rec = make(); active = true; rec.start(); onState && onState(true); return true; } catch (e) { active = false; onError && onError(String(e.name || 'start-failed')); return false; }
    },
    stop() { active = false; try { rec && rec.stop(); } catch { /* ignore */ } onState && onState(false); },
    get active() { return active; },
    stats() { return { gaps: gaps.slice(), ms: startedAt ? performance.now() - startedAt : 0 }; },
  };
}

// ---------- Recorder ----------
export function pickMime() {
  if (!self.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
  for (const m of ['audio/mp4', 'audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm']) if (MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
export async function startRecorder() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = pickMime();
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined);
  const chunks = [];
  mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.start(1000);
  const t0 = performance.now();
  return {
    stop: () => new Promise((res) => {
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); res({ blob: new Blob(chunks, { type: mr.mimeType || mime || 'audio/mp4' }), ms: performance.now() - t0 }); };
      try { mr.stop(); } catch { stream.getTracks().forEach((t) => t.stop()); res(null); }
    }),
  };
}
