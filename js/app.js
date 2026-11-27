// Boot, router, service worker registration.
import { h, icon, closeSheets } from './ui.js?v=v2-202611270047';
import { initLang, t } from './i18n.js?v=v2-202611270047';
import { load, ST } from './store.js?v=v2-202611270047';
import { loadContent } from './content.js?v=v2-202611270047';
import { loadConfig } from './grading.js?v=v2-202611270047';
import * as S from './screens.js?v=v2-202611270047';
import { renderInterview, renderFeedback, hasLiveSession } from './interview.js?v=v2-202611270047';
import { stopSpeaking } from './voice.js?v=v2-202611270047';

// Optional children are written as `cond ? node : null`; never render them as the text 'null'.
{ const rc = Element.prototype.replaceChildren; Element.prototype.replaceChildren = function (...k) { return rc.apply(this, k.filter((x) => x != null && x !== false)); }; }

const NAV = [['#/home', 'home', 'home'], ['#/setup/bank', 'bank', 'gBank'], ['#/setup/insurance', 'shield', 'gIns'], ['#/bank', 'book', 'bank'], ['#/hot', 'flame', 'hot'], ['#/stories', 'star', 'stories'], ['#/prep', 'checklist', 'prep'], ['#/progress', 'trend', 'progress'], ['#/settings', 'gear', 'settings']];
function parse() { const p = (location.hash || '#/home').slice(2).split('/').map(decodeURIComponent); return { name: p[0] || 'home', a: p[1] }; }
let pendingReload = false;

function render() {
  const { name, a } = parse();
  closeSheets();
  if (name !== 'interview') stopSpeaking();
  if (pendingReload && !hasLiveSession()) { location.reload(); return; }
  const view = h('main', { id: 'view', class: 'view v-' + name, tabindex: '-1' });
  const R = {
    home: () => S.renderHome(view), setup: () => S.renderSetup(view, a), drill: () => S.renderDrill(view), interview: () => renderInterview(view),
    feedback: () => renderFeedback(view, a), bank: () => S.renderBank(view), q: () => S.renderQuestion(view, a), hot: () => S.renderHot(view),
    stories: () => S.renderStories(view), prep: () => S.renderPrep(view), progress: () => S.renderProgress(view), settings: () => S.renderSettings(view),
  };
  const side = h('nav', { class: 'side', 'aria-label': 'Main' }, h('div', { class: 'side-brand' }, h('span', { class: 'logo' }, icon('chat', 18)), h('b', null, t('appName'))),
    NAV.map(([hash, ic, key]) => h('a', { href: hash, class: 'side-i' + ((location.hash || '#/home') === hash ? ' on' : '') }, icon(ic, 20), h('span', null, t(key)))));
  document.getElementById('app').replaceChildren(side, view);
  (R[name] || R.home)();
  document.body.dataset.screen = name;
  if (name !== 'interview') window.scrollTo(0, 0);
}
window.__icRender = render;

async function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    let last = 0;
    try { last = Number(sessionStorage.getItem('ic-sw-reload') || 0); } catch { /* private mode */ }
    if (Date.now() - last < 30000) return;
    try { sessionStorage.setItem('ic-sw-reload', String(Date.now())); } catch { /* private mode */ }
    if (hasLiveSession()) { pendingReload = true; return; } // never interrupt a mock interview
    location.reload();
  });
  let reg = null;
  try { reg = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }); }
  catch { try { reg = await navigator.serviceWorker.register('./sw.js'); } catch { /* private mode / insecure origin */ } }
  if (reg) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
}

async function boot() {
  load();
  initLang(ST.settings.lang);
  await Promise.all([loadContent(), loadConfig()]);
  window.addEventListener('hashchange', render);
  render();
  window.__icReady && window.__icReady();
  registerSW();
}
boot().catch((err) => { console.error(err); if (window.__icFail) window.__icFail(err); });
