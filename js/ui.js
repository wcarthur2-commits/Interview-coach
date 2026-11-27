// DOM helpers, icons, rings, sheets, toast. Content strings are set as text, never innerHTML.
const SVGNS = 'http://www.w3.org/2000/svg';
function add(el, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    el.append(c instanceof Node ? c : String(c));
  }
}
function setProps(el, props, svg) {
  if (!props) return;
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'text') el.textContent = v;
    else if (!svg && (k === 'value' || k === 'checked' || k === 'disabled')) el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
}
export function h(tag, props, ...kids) { const el = document.createElement(tag); setProps(el, props, false); add(el, kids); return el; }
export function s(tag, props, ...kids) { const el = document.createElementNS(SVGNS, tag); setProps(el, props, true); add(el, kids); return el; }
export const btn = (label, onClick, cls = '', extra = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick: onClick, ...extra }, label);

const P = {
  mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  back: 'M15 5l-7 7 7 7',
  play: 'M7 4l13 8-13 8z',
  stop: 'M6 6h12v12H6z',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  mic: 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3M8 21h8',
  speaker: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  rec: 'M12 7a5 5 0 100 10 5 5 0 000-10z',
  chat: 'M4 5h16v11H9l-5 4z',
  bank: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  both: 'M3 10l6-4 6 4M5 10v7M9 10v7M13 10v7M2 18h14M17 8l4 1.5v3c0 2.5-1.8 4-4 4.5',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  scale: 'M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M16 11a3 3 0 100-6M18 20a6 6 0 00-3-5.2',
  coin: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9h4.5a1.5 1.5 0 010 3H10h4a1.5 1.5 0 010 3H9M11 7v2M11 15v2',
  handshake: 'M2 12l5-5 4 2 4-2 5 5-7 7-2-2-2 2zM7 7l5 5',
  dot: 'M12 9a3 3 0 100 6 3 3 0 000-6z',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  book: 'M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  checklist: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  check: 'M5 12l4 4 10-10',
  x: 'M6 6l12 12M18 6L6 18',
  info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 100 18 9 9 0 000-18z',
  timer: 'M12 8v5l3 2M9 2h6M12 4a9 9 0 100 18 9 9 0 000-18z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  question: 'M9 9a3 3 0 115 2c-1 .7-2 1.3-2 3M12 18h.01M12 3a9 9 0 100 18 9 9 0 000-18z',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  repeat: 'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  bot: 'M5 9h14v10H5zM12 5v4M9 13h.01M15 13h.01M9 16h6M3 13v2M21 13v2M12 3a2 2 0 100 4',
  tree: 'M12 3v6M12 9l-6 5M12 9l6 5M6 14v3M18 14v3M4 17h4v4H4zM16 17h4v4h-4zM10 1h4v4h-4z',
  trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4a4 4 0 004 4M16 6h4a4 4 0 01-4 4M12 13v4M8 21h8M10 17h4',
};
export function icon(name, size = 22, cls = '') {
  return s('svg', { viewBox: '0 0 24 24', width: size, height: size, class: 'ic ' + cls, 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    s('path', { d: P[name] || P.dot }));
}
export function ring(pct, size = 64, label = null, color = 'var(--acc)') {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct || 0));
  return h('div', { class: 'ring', style: `width:${size}px;height:${size}px` },
    s('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' },
      s('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--track)', 'stroke-width': 7 }),
      v <= 0 ? null : s('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': `${(c * v) / 100} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})` })),
    h('span', { class: 'ring-l' }, label == null ? String(Math.round(v)) : label));
}
export function bar(pct, color = 'var(--acc)') {
  return h('div', { class: 'bar' }, h('i', { style: `width:${Math.max(0, Math.min(100, pct))}%;background:${color}` }));
}
export function chip(label, on, onClick, ic) {
  return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: onClick }, ic ? icon(ic, 16) : null, label);
}
// Tap-to-reveal block: details hidden until tapped.
export function reveal(title, body, open = false, ic = 'info') {
  const d = h('details', { class: 'reveal', open: open || null });
  d.append(h('summary', null, icon(ic, 18), h('span', null, title), icon('plus', 16, 'rv-x')), h('div', { class: 'rv-b' }, body));
  return d;
}
let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
export function sheet(title, body, actions = []) {
  closeSheets();
  const wrap = h('div', { class: 'sheet-wrap', onclick: (e) => { if (e.target === wrap) closeSheets(); } });
  const box = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'sheet-h' }, h('h2', null, title), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: closeSheets }, icon('x', 20))),
    h('div', { class: 'sheet-b' }, body), actions.length ? h('div', { class: 'sheet-a' }, actions) : null);
  wrap.append(box);
  document.body.append(wrap);
  return wrap;
}
export function closeSheets() { document.querySelectorAll('.sheet-wrap').forEach((x) => x.remove()); }
export function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
