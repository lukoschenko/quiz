import { loadChatFile, parseChatText, guessThem } from './parse.js';
import { analyze, sampleSnippets } from './analyze.js';
import { demoChat } from './demo.js';
import { detectLang, makeT } from './i18n.js';
import { ask } from './ai.js';

const app = document.getElementById('app');
const S = { lang: detectLang(), chat: null, them: null, me: null, gender: null, relation: null, report: null, qa: [] };
let t = makeT(S.lang);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
function mount(html, cls) {
  app.innerHTML = `<section class="screen ${cls}">${html}</section>`;
  return app.firstElementChild;
}
function mark(text, phrase) {
  const e = esc(text);
  if (!phrase) return e;
  const p = esc(phrase);
  const i = e.toLowerCase().indexOf(p.toLowerCase());
  return i < 0 ? e : e.slice(0, i) + '<mark>' + e.slice(i, i + p.length) + '</mark>' + e.slice(i + p.length);
}
const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  flag: (c) => `<svg viewBox="0 0 24 24"><path d="M5 21V4" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M5 4h12l-2.5 4L17 12H5z" fill="${c}"/></svg>`,
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
};
const FLAG_COLORS = { red: '#d6626d', yellow: '#d9b632', green: '#4f9a5b' };

// ---------------------------------------------------------------- welcome
function welcome(error) {
  const el = mount(`
    <div class="top">
      <div class="brand"><span class="logo sm">s.</span> Subtext</div>
      <button class="lang" data-act="lang">${S.lang === 'ru' ? 'EN' : 'RU'}</button>
    </div>
    <h1>${esc(t('welcomeTitle'))}</h1>
    <p class="sub">${esc(t('welcomeSub'))}</p>
    <div class="preview-bubbles" aria-hidden="true">${previewBubbles()}</div>
    ${error ? `<div class="error">${esc(error)}</div>` : ''}
    <div class="cta">
      <button class="btn" data-act="upload">${esc(t('upload'))}</button>
      <button class="btn ghost" data-act="demo">${esc(t('demo'))}</button>
      <input type="file" id="file" accept=".zip,.txt,.json,application/zip,text/plain,application/json" hidden>
    </div>
    <div class="privacy">${ICON.lock}<span>${esc(t('privacy'))}</span></div>
    <div class="howto">
      <h3>${esc(t('howTitle'))}</h3>
      <ol>${t('howWa').map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <p><b>Telegram:</b> ${esc(t('howTg'))}</p>
      <p>${esc(t('howShare'))}</p>
    </div>`, 'welcome');
  $('[data-act=lang]', el).onclick = () => { S.lang = S.lang === 'ru' ? 'en' : 'ru'; try { localStorage.setItem('subtext.lang', S.lang); } catch { /* ignore */ } t = makeT(S.lang); welcome(); };
  $('[data-act=upload]', el).onclick = () => $('#file', el).click();
  $('#file', el).onchange = (e) => e.target.files[0] && openFile(e.target.files[0]);
  $('[data-act=demo]', el).onclick = () => {
    const d = demoChat(S.lang);
    start(parseChatText(d.text, d.title));
  };
}

function previewBubbles() {
  const lines = S.lang === 'ru'
    ? [['прости, сел телефон', 0, 6, 8], ['ты был в сети в полночь', 1, 44, 34], ['задержусь на работе, не жди', 0, 2, 62], ['кто такая Соня?', 1, 52, 92], ['ты накручиваешь', 0, 18, 118]]
    : [['sorry phone died', 0, 6, 8], ['you were online at midnight', 1, 40, 34], ["working late, don't wait up", 0, 2, 62], ['who is Sophie?', 1, 56, 92], ["you're overthinking it", 0, 16, 118]];
  return lines.map(([s, g, x, y]) => `<span class="b ${g ? 'g' : ''}" style="left:${x}%;top:${y}px">${esc(s)}</span>`).join('');
}

async function openFile(file) {
  try {
    start(await loadChatFile(file));
  } catch (e) {
    welcome(e.message === 'no-chat-in-zip' ? t('errNoChat') : t('errUnrecognized'));
  }
}

function start(chat) {
  S.chat = chat; S.qa = [];
  S.them = guessThem(chat);
  const names = chat.participants;
  if (!S.them) return pickThem();
  S.me = names.find((n) => n !== S.them);
  askGender();
}

// ---------------------------------------------------------------- questions
function qShell(inner, onBack) {
  const el = mount(`
    <div><button class="back" data-act="back" aria-label="back">${ICON.back}</button></div>
    <div class="head"><span class="logo">s.</span><span class="label">${esc(t('twoQuestions'))}</span></div>
    <div class="panel">${inner}</div>`, 'q');
  $('[data-act=back]', el).onclick = onBack;
  return el;
}

function pickThem() {
  const top = S.chat.participants.slice(0, 6);
  const el = qShell(`
    <h2>${esc(t('pickTitle'))}</h2><p class="hint">${esc(t('pickSub'))}</p>
    <div class="list">${top.map((n, i) => `<button class="row" data-i="${i}"><span class="emo">👤</span>${esc(n)}<span class="chev">›</span></button>`).join('')}</div>`,
  () => welcome());
  $$('.row', el).forEach((b) => (b.onclick = () => {
    S.them = top[+b.dataset.i];
    S.me = S.chat.participants.find((n) => n !== S.them);
    askGender();
  }));
}

function askGender() {
  const el = qShell(`
    <h2>${esc(t('q1', { name: S.them }))}</h2><p class="hint">${esc(t('q1sub'))}</p>
    <div class="choices">
      <button class="choice ${S.gender === 'f' ? 'on' : ''}" data-g="f"><span class="emo">👱‍♀️</span>${esc(t('girl'))}</button>
      <button class="choice ${S.gender === 'm' ? 'on' : ''}" data-g="m"><span class="emo">👱‍♂️</span>${esc(t('guy'))}</button>
    </div>`, () => welcome());
  $$('.choice', el).forEach((b) => (b.onclick = () => {
    $$('.choice', el).forEach((x) => x.classList.toggle('on', x === b));
    S.gender = b.dataset.g; t = makeT(S.lang, S.gender);
    setTimeout(askRelation, 260);
  }));
}

function askRelation() {
  const rels = [['crush', '😍'], ['partner', '❤️'], ['ex', '💔'], ['friend', '🤝']];
  const gi = S.gender === 'f' ? 1 : 0;
  const el = qShell(`
    <h2 style="text-align:left;margin-bottom:16px">${esc(t('q2'))}</h2>
    <div class="list">${rels.map(([k, e]) => `<button class="row ${S.relation === k ? 'on' : ''}" data-r="${k}"><span class="emo">${e}</span>${esc(t('rel')[k][gi])}<span class="chev">›</span></button>`).join('')}</div>`,
  askGender);
  $$('.row', el).forEach((b) => (b.onclick = () => {
    $$('.row', el).forEach((x) => x.classList.toggle('on', x === b));
    S.relation = b.dataset.r;
    setTimeout(loading, 220);
  }));
}

// ---------------------------------------------------------------- loading
function loading() {
  const total = S.chat.messages.length;
  const el = mount(`
    <div class="brandbar"><span class="logo sm">s.</span> Subtext</div>
    <div class="center"><span class="logo xl">s.</span></div>
    <div id="floats"></div>
    <h2>${esc(t('loading'))}</h2>
    <div class="with">${esc(t('loadingWith'))} ${esc(S.them)}</div>
    <div class="bar"><i></i></div>
    <div class="meta"><span id="n">0</span><span id="pct">0%</span></div>`, 'loading');
  const snippets = sampleSnippets(S.chat, 18);
  const floats = $('#floats', el);
  let k = 0;
  const spawn = setInterval(() => {
    const m = snippets[k++ % snippets.length];
    if (!m) return;
    const b = document.createElement('span');
    b.className = 'float' + (m.name === S.me ? ' g' : '');
    b.textContent = m.text;
    const left = m.name === S.me ? 52 + Math.random() * 18 : 4 + Math.random() * 18;
    b.style.cssText = `left:${left}%;top:${12 + Math.random() * 46}%;--dx:${(Math.random() - .5) * 30}px`;
    floats.appendChild(b);
    setTimeout(() => b.remove(), 3600);
  }, 260);

  let report = null, error = null;
  setTimeout(() => {
    try { report = analyze(S.chat, { them: S.them, me: S.me, gender: S.gender, relation: S.relation }); } catch (e) { error = e; }
  }, 350);
  const t0 = performance.now(), D = 3600;
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / D);
    const e = 1 - Math.pow(1 - p, 2.2);
    $('.bar i', el).style.width = (e * 100).toFixed(1) + '%';
    $('#n', el).textContent = t('messagesN', { count: t.num(Math.round(e * total)) });
    $('#pct', el).textContent = Math.round(e * 100) + '%';
    if (p < 1 || (!report && !error)) return requestAnimationFrame(tick);
    clearInterval(spawn);
    if (error) return welcome(error.message === 'too-short' ? t('errShort') : t('errUnrecognized'));
    S.report = report;
    setTimeout(() => showReport(), 250);
  };
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- report
function showReport(tab = 0) {
  const R = S.report;
  const el = mount(`
    <header class="rep-head">
      <button class="icon-btn" data-act="new" aria-label="${esc(t('newChat'))}">${ICON.back}</button>
      <div class="title"><b><span class="logo sm">s.</span>${esc(t('reportTitle'))}</b><small>${esc(t('youAnd', { name: R.them }))}</small></div>
      <button class="icon-btn" data-act="share" aria-label="share">${ICON.share}</button>
    </header>
    <nav class="tabs">${t('tabs').map((n, i) => `<button data-tab="${i}" class="${i === tab ? 'on' : ''}">${esc(n)}</button>`).join('')}</nav>
    <div class="panes">
      <div class="pane snap ${tab === 0 ? 'on' : ''}" data-pane="0">${relationshipPane(R)}</div>
      <div class="pane ${tab === 1 ? 'on' : ''}" data-pane="1">${statsPane(R)}</div>
      <div class="pane ${tab === 2 ? 'on' : ''}" data-pane="2">${momentsPane(R)}</div>
      <div class="pane ${tab === 3 ? 'on' : ''}" data-pane="3">${patternsPane(R)}</div>
    </div>
    <form class="ask" autocomplete="off"><input name="q" placeholder="${esc(t('askPlaceholder'))}" enterkeyhint="send"><button aria-label="send">${ICON.send}</button></form>`,
  'report');

  $$('.tabs button', el).forEach((b) => (b.onclick = () => {
    $$('.tabs button', el).forEach((x) => x.classList.toggle('on', x === b));
    $$('.pane', el).forEach((p) => p.classList.toggle('on', p.dataset.pane === b.dataset.tab));
  }));
  $('[data-act=new]', el).onclick = () => { S.gender = S.relation = null; t = makeT(S.lang); welcome(); };
  $('[data-act=share]', el).onclick = shareReport;
  $$('[data-next]', el).forEach((a) => (a.onclick = () => { const s = a.closest('.sec').nextElementSibling; s && s.scrollIntoView({ behavior: 'smooth' }); }));
  $$('[data-flags]', el).forEach((b) => (b.onclick = () => flagSheet(b.dataset.flags)));
  $('[data-excuses]', el)?.addEventListener('click', excuseSheet);
  const car = $('.carousel', el);
  if (car) car.addEventListener('scroll', () => {
    const i = Math.round(car.scrollLeft / (car.firstElementChild.offsetWidth + 12));
    $$('.dots i', el).forEach((d, j) => d.classList.toggle('on', j === i));
  }, { passive: true });
  $('.ask', el).onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); e.target.q.value = ''; chatSheet(q); };
  $('.ask input', el).onfocus = (e) => { if (!$('.chat.sheet')) { e.target.blur(); chatSheet(''); } };
  requestAnimationFrame(() => { const arc = $('.gauge .arc', el); if (arc) arc.style.strokeDashoffset = arc.dataset.to; });
}

function level(R) {
  const v = R.score.value;
  return t(`levels.${R.score.kind}`)[v < 25 ? 0 : v < 50 ? 1 : v < 80 ? 2 : 3];
}

function summaryText(R) {
  const p = { ...R.score.params, month: t.month(R.split) };
  if (R.score.kind === 'suspicion') {
    if (R.score.value < 25 || !R.score.drivers.length) return t('calm');
    const fr = R.score.drivers.map((k) => t(`frag.${k}`, p));
    return t('since', p) + ' ' + fr[0] + (fr[1] ? t('and') + fr[1] : '') + '.';
  }
  const pos = R.score.value >= 50 ? 0 : 1;
  const fr = R.score.drivers.map((k) => t.fmt(t('ifrag')[k][pos], p));
  return t.cap(fr[0]) + (fr[1] ? t('andPos') + fr[1] : '') + '.';
}

function gauge(v) {
  const r = 82, cx = 105, cy = 100, sweep = 270, start = 135;
  const pt = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = pt(start), [x1, y1] = pt(start + sweep);
  const d = `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 1 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  const len = (Math.PI * 2 * r * sweep) / 360;
  return `<div class="gauge"><svg viewBox="0 0 210 190">
      <path d="${d}" fill="none" stroke="var(--track)" stroke-width="16" stroke-linecap="round"/>
      <path class="arc" d="${d}" fill="none" stroke="var(--coral)" stroke-width="16" stroke-linecap="round"
        stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${len.toFixed(1)}" data-to="${(len * (1 - v / 100)).toFixed(1)}"
        style="transition: stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1) .15s"/>
    </svg><div class="val"><b>${v}<small>%</small></b><span>${esc(level(S.report))}</span></div></div>`;
}

function flagText(f, R) {
  const p = { ...f, month: t.month(R.split) };
  for (const k of ['recent', 'base', 'day', 'night']) if (typeof f[k] === 'number' && ['slower', 'slowerMild', 'fastReplies', 'dayNight'].includes(f.id)) p[k] = t.dur(f[k]);
  if (f.id === 'newName') p.date = t.date(f.first);
  if (f.id === 'phoneDied') p.base = f.base;
  if (f.id === 'oneWord') p.examples = f.examples.map((w) => `«${w}»`).join(', ');
  const [title, detail] = t(`flags.${f.id}`);
  return { title: t.fmt(title, p), detail: t.fmt(detail, p) };
}

function relationshipPane(R) {
  const head = t(`headline.${R.relation}`);
  const month = t.month(R.split);
  const ex = R.excuses;
  const st = R.stories.slice(0, 6);
  const fl = R.flags;
  const flagCard = (c) => {
    const list = fl[c];
    if (!list.length) return '';
    const shown = list.slice(0, 5).map((f) => `<li>${esc(flagText(f, R).title)}</li>`).join('');
    return `<button class="flagcard ${c}" data-flags="${c}">
      <div class="h">${ICON.flag(FLAG_COLORS[c])}${esc(t(`${c}N`, { count: list.length }))}<span class="chev">›</span></div>
      <ul>${shown}</ul>${list.length > 5 ? `<div class="plus">${esc(t('more', { count: list.length - 5 }))}</div>` : ''}</button>`;
  };
  return `
  <section class="sec mint">
    <h2 class="big" style="text-align:center">${esc(head)}</h2>
    ${gauge(R.score.value)}
    <p class="summary">${esc(summaryText(R))}</p>
    <div class="shaped">${esc(t('shaped'))}</div>
    <div class="bars">${R.score.bars.map((b) => `<div class="col"><div class="tube"><i style="height:${Math.max(8, b.value * 100).toFixed(0)}%;opacity:${(0.45 + b.value * 0.55).toFixed(2)}"></i></div><span>${esc(t('bars')[b.key])}</span></div>`).join('')}</div>
    <button class="more" data-next>${esc(t('seeMore'))} ›</button>
  </section>
  <section class="sec mint">
    <h3 class="mid">${esc(t('excusesTitle'))}</h3>
    ${ex.count ? `<div class="count">${esc(t('excusesCount', { count: ex.count, month }))}</div>
    <div class="bubbles">${ex.items.slice(-6).map((m) => `<div class="bub"><p>${mark(m.text, null)}</p><time>${esc(t.date(m.t))}</time></div>`).join('')}</div>
    ${ex.late ? `<p class="note">${esc(t('excusesLate', { late: ex.late }))}</p>` : ''}
    ${ex.items.length > 6 ? `<button class="more" data-excuses>${esc(t('seeMore'))} ›</button>` : `<button class="more" data-next>${esc(t('seeMore'))} ›</button>`}`
    : `<p class="note">${esc(t('excusesNone'))}</p>`}
  </section>
  <section class="sec pink">
    <h3 class="mid">${esc(t('storiesTitle'))}</h3>
    ${st.length ? `<div class="count">${esc(t('storiesCount', { count: st.length }))}</div>
    <div class="carousel">${st.map(storyCard).join('')}</div>
    <div class="dots">${st.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <button class="more" data-next>${esc(t('seeMore'))} ›</button>`
    : `<p class="note">${esc(t('storiesNone'))}</p>`}
  </section>
  <section class="sec paper">
    <h3 class="mid">${esc(t('flagsTitle'))}</h3>
    ${flagCard('red')}${flagCard('yellow')}${flagCard('green')}
    ${!fl.red.length && !fl.yellow.length && !fl.green.length ? `<p class="note">${esc(t('noFlags'))}</p>` : ''}
    <p class="disclaimer">${esc(t('disclaimer'))}</p>
  </section>`;
}

function storyCard(s) {
  const gap = s.kind !== 'where' && s.sameNight ? t('sameNight') : t('daysApart', { n: Math.max(1, s.gapDays) });
  return `<article class="story">
    <h4>${esc(t(`storyKind.${s.kind}`))}</h4>
    ${s.items.map((m) => `<div class="msg ${m.who}"><time>${esc(t.weekdayDate(m.t))}</time><p>${mark(m.text, m.hl)}</p></div>`).join('')}
    <div class="gap">${esc(gap)}</div>
  </article>`;
}

function sheet(title, body, cls = '') {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  const sh = document.createElement('div');
  sh.className = 'sheet ' + cls;
  sh.innerHTML = `<div class="sh"><h3>${esc(title)}</h3><button class="close" aria-label="close">✕</button></div><div class="sb">${body}</div>`;
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  sh.querySelector('.close').onclick = close;
  app.firstElementChild.append(bg, sh);
  return sh;
}

function flagSheet(c) {
  const R = S.report;
  const items = R.flags[c].map((f) => { const x = flagText(f, R); return `<div class="fl ${c}"><b>${esc(x.title)}</b><p>${esc(x.detail)}</p></div>`; }).join('');
  sheet(t(`sheet.${c}`), `<div class="bigcount">${ICON.flag(FLAG_COLORS[c]).replace('<svg', '<svg width="22" height="22"')}${esc(t(`${c}N`, { count: R.flags[c].length }))}</div>${items}`);
}

function excuseSheet() {
  const R = S.report;
  sheet(t('excusesTitle'), `<div class="bigcount">${esc(t('excusesCount', { count: R.excuses.count, month: t.month(R.split) }))}</div>
    <div class="bubbles">${[...R.excuses.items].reverse().map((m) => `<div class="bub"><p>${mark(m.text, m.hl)}</p><time>${esc(t.date(m.t, true))}</time></div>`).join('')}</div>`);
}

// ---------------------------------------------------------------- stats
function statsPane(R) {
  const s = R.stats;
  const row = (label, me, them, fmt = (x) => t.num(x)) => {
    const tot = (me || 0) + (them || 0) || 1;
    return `<div class="r"><div class="lbl"><span>${esc(label)}</span><span><b>${esc(fmt(me))}</b> · <b>${esc(fmt(them))}</b></span></div>
      <div class="split"><i style="width:${((me / tot) * 100).toFixed(1)}%"></i><i style="width:${((them / tot) * 100).toFixed(1)}%"></i></div></div>`;
  };
  const legend = `<div class="legend"><span><i class="c-me"></i>${esc(t('meName'))}</span><span><i class="c-them"></i>${esc(R.them)}</span></div>`;
  const pct = (x) => Math.round(x * 100) + '%';
  return `<div class="wrap">
    <div class="card"><h4>${esc(t('youAnd', { name: R.them }))}</h4>${legend}<div class="vs">
      ${row(t('stats.messages'), s.count.me, s.count.them)}
      ${row(t('stats.words'), s.words.me, s.words.them)}
      ${row(t('stats.avgWords'), s.avgWords.me, s.avgWords.them, (x) => x.toFixed(1))}
      ${row(t('stats.reply'), s.reply.me || 0, s.reply.them || 0, (x) => t.dur(x))}
      ${row(t('stats.initiates'), s.initiates.me, s.initiates.them, pct)}
      ${row(t('stats.love'), s.love.me, s.love.them)}
      ${s.media.me + s.media.them ? row(t('stats.media'), s.media.me, s.media.them) : ''}
      ${s.deleted.me + s.deleted.them ? row(t('stats.deleted'), s.deleted.me, s.deleted.them) : ''}
    </div></div>
    <div class="card"><h4>${esc(t('stats.hours'))}</h4>${legend}${hoursChart(s.hours)}</div>
    <div class="card"><h4>${esc(t('stats.months'))}</h4>${legend}${monthsChart(R)}</div>
    ${s.emojis.me.length + s.emojis.them.length ? `<div class="card"><h4>${esc(t('stats.emojis'))}</h4><div class="emo-row">
      <div>${esc(t('meName'))}<span>${s.emojis.me.map(([e]) => e).join('') || '—'}</span></div>
      <div style="text-align:right">${esc(R.them)}<span>${s.emojis.them.map(([e]) => e).join('') || '—'}</span></div></div></div>` : ''}
    <div class="foot">${esc(t('stats.span', { days: s.days, active: s.activeDays }))}</div>
  </div>`;
}

function hoursChart(h) {
  const W = 300, H = 110, bw = W / 24;
  const max = Math.max(...h.me.map((v, i) => v + h.them[i]), 1);
  let out = '';
  for (let i = 0; i < 24; i++) {
    const a = (h.me[i] / max) * (H - 16), b = (h.them[i] / max) * (H - 16);
    out += `<rect x="${i * bw + 1}" y="${H - 14 - a - b}" width="${bw - 2}" height="${b}" rx="1.5" fill="var(--coral)"/>`;
    out += `<rect x="${i * bw + 1}" y="${H - 14 - a}" width="${bw - 2}" height="${a}" rx="1.5" fill="var(--dark)"/>`;
    if (i % 3 === 0) out += `<text x="${i * bw + bw / 2}" y="${H - 2}" text-anchor="middle">${i}</text>`;
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

function monthLabel(ts) {
  return new Date(ts).toLocaleDateString(S.lang === 'ru' ? 'ru-RU' : 'en-GB', { month: 'short' }).replace('.', '');
}

function monthsChart(R) {
  const ser = R.series, W = 300, H = 120, n = ser.length, bw = W / n;
  const max = Math.max(...ser.map((m) => Math.max(m.me, m.them)), 1);
  let out = '';
  ser.forEach((m, i) => {
    const a = (m.me / max) * (H - 18), b = (m.them / max) * (H - 18);
    const w = Math.max(2, bw / 2 - 2);
    out += `<rect x="${i * bw + bw / 2 - w - 1}" y="${H - 14 - a}" width="${w}" height="${a}" rx="2" fill="var(--dark)"/>`;
    out += `<rect x="${i * bw + bw / 2 + 1}" y="${H - 14 - b}" width="${w}" height="${b}" rx="2" fill="var(--coral)"/>`;
    if (n <= 14 || i % Math.ceil(n / 12) === 0) out += `<text x="${i * bw + bw / 2}" y="${H - 2}" text-anchor="middle">${esc(monthLabel(m.t))}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${out}${splitLine(R, W, H)}</svg>`;
}

function splitLine(R, W, H) {
  const i = R.series.findIndex((m) => m.t >= R.split);
  if (i <= 0) return '';
  const x = (i * W) / R.series.length;
  return `<line x1="${x}" y1="0" x2="${x}" y2="${H - 14}" stroke="var(--ink-2)" stroke-dasharray="3 3" stroke-width="1"/>`;
}

function lineChart(R, key, { color = 'var(--coral)', scale = 1, fmt = (v) => Math.round(v) } = {}) {
  const ser = R.series, W = 300, H = 110, n = ser.length;
  const vals = ser.map((m) => (m[key] == null ? null : m[key] * scale));
  const max = Math.max(...vals.filter((v) => v != null), 1);
  const x = (i) => (n === 1 ? W / 2 : 10 + (i * (W - 20)) / (n - 1));
  const y = (v) => H - 16 - (v / max) * (H - 30);
  let d = '', dots = '', labels = '';
  vals.forEach((v, i) => {
    if (v == null) return;
    d += (d ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1);
    dots += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${color}"/>`;
    if (n <= 10 || i % Math.ceil(n / 8) === 0 || i === n - 1) labels += `<text x="${x(i).toFixed(1)}" y="${(y(v) - 6).toFixed(1)}" text-anchor="middle">${fmt(v)}</text>`;
  });
  const months = ser.map((m, i) => (n <= 12 || i % Math.ceil(n / 10) === 0 ? `<text x="${x(i).toFixed(1)}" y="${H - 2}" text-anchor="middle">${esc(monthLabel(m.t))}</text>` : '')).join('');
  const si = ser.findIndex((m) => m.t >= R.split);
  const sl = si > 0 ? `<line x1="${((x(si - 1) + x(si)) / 2).toFixed(1)}" y1="4" x2="${((x(si - 1) + x(si)) / 2).toFixed(1)}" y2="${H - 14}" stroke="var(--ink-2)" stroke-dasharray="3 3" stroke-width="1"/>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${sl}<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>${dots}${labels}${months}</svg>`;
}

function patternsPane(R) {
  const p = { name: R.them };
  const card = (title, chart) => `<div class="card"><h4>${esc(title)}</h4>${chart}</div>`;
  return `<div class="wrap">
    ${card(t('patterns.reply'), lineChart(R, 'reply', { fmt: (v) => (v < 10 ? v.toFixed(1) : Math.round(v)) }))}
    ${card(t('patterns.nights'), lineChart(R, 'nights', { scale: 100, color: 'var(--dark)' }))}
    ${card(t('patterns.goodnight', p), lineChart(R, 'goodnight', { color: 'var(--dark)' }))}
    ${card(t('patterns.love'), lineChart(R, 'love', { fmt: (v) => v.toFixed(1) }))}
    ${card(t('patterns.init'), lineChart(R, 'init', { scale: 100, color: 'var(--dark)' }))}
    <div class="foot">${esc(t('patterns.note', { month: t.month(R.split) }))}</div>
  </div>`;
}

// ---------------------------------------------------------------- moments
function momentsPane(R) {
  const who = (w) => (w === 'them' ? R.them : t('meName'));
  const items = R.moments.map((m) => {
    let b = t(`moments.${m.id}`, { name: m.name || R.them }), p = '', q = '';
    if (m.text) q = `<div class="q">${esc(m.text)}</div>`;
    if (m.id === 'busiest') p = t('moments.busiestD', { count: m.count });
    if (m.id === 'longestTalk') p = t('moments.longestTalkD', { count: m.count, dur: t.dur(m.dur) });
    if (m.id === 'lateTalk') p = t('moments.lateTalkD', { count: m.count, time: t.time(m.end) });
    if (m.id === 'silence') p = t('moments.silenceD', { dur: t.dur(m.gap), who: who(m.who) });
    if (m.id === 'first' || m.id === 'firstLove') p = who(m.who);
    const warn = ['nameAppears', 'lastGoodnight', 'silence'].includes(m.id);
    return `<div class="tl ${warn ? 'warn' : ''}"><time>${esc(t.date(m.t))}</time><b>${esc(b)}</b>${p ? `<p>${esc(p)}</p>` : ''}${q}</div>`;
  }).join('');
  return `<div class="wrap"><div class="timeline">${items}</div></div>`;
}

// ---------------------------------------------------------------- ask
function chatSheet(firstQ) {
  const R = S.report;
  const chips = t('askChips').filter((c, i) => i !== 1 || R.score.params.name).map((c) => t.fmt(c, { name: R.score.params.name || '' }));
  const sh = sheet(t('askPlaceholder'), `<div class="chips">${chips.map((c) => `<button class="chip">${esc(c)}</button>`).join('')}</div>`, 'chat');
  const body = $('.sb', sh);
  const form = document.createElement('form');
  form.className = 'ask';
  form.autocomplete = 'off';
  form.innerHTML = `<input name="q" placeholder="${esc(t('askPlaceholder'))}" enterkeyhint="send"><button aria-label="send">${ICON.send}</button>`;
  sh.appendChild(form);
  const renderQA = () => {
    $$('.qa-q,.qa-a', body).forEach((x) => x.remove());
    for (const m of S.qa) body.insertAdjacentHTML('beforeend', m.role === 'user' ? `<div class="qa-q">${esc(m.content)}</div>` : answerHtml(m));
    body.scrollTop = body.scrollHeight;
  };
  const send = async (q) => {
    if (!q) return;
    S.qa.push({ role: 'user', content: q });
    renderQA();
    body.insertAdjacentHTML('beforeend', `<div class="qa-a pending"><span class="typing"><i></i><i></i><i></i></span> ${esc(t('thinking'))}</div>`);
    body.scrollTop = body.scrollHeight;
    const history = S.qa.slice(0, -1).filter((m) => m.kind !== 'search' && m.kind !== 'error').map(({ role, content }) => ({ role, content }));
    const res = await ask({ chat: S.chat, report: R, question: q, history, lang: S.lang, t });
    S.qa.push({ role: 'assistant', content: res.text, ...res });
    renderQA();
  };
  $$('.chip', body).forEach((c) => (c.onclick = () => send(c.textContent)));
  form.onsubmit = (e) => { e.preventDefault(); const q = form.q.value.trim(); form.q.value = ''; send(q); };
  renderQA();
  if (firstQ) send(firstQ); else setTimeout(() => form.q.focus(), 300);
}

function answerHtml(m) {
  let extra = '';
  if (m.kind === 'search') {
    const R = S.report;
    const red = R.flags.red.slice(0, 3).map((f) => '• ' + flagText(f, R).title).join('\n');
    extra = `<div class="hit">${esc(summaryText(R))}${red ? '\n\n' + esc(red) : ''}</div>`;
    if (m.hits?.length) extra += `<small>${esc(t('aiHits'))}</small>`;
  }
  if (m.kind === 'search' && m.hits) extra += m.hits.map((h) => `<div class="hit"><time>${esc(t.date(h.t, true))}</time>${esc(h.who === 'them' ? S.report.them : t('meName'))}: ${esc(h.text)}</div>`).join('');
  return `<div class="qa-a">${esc(m.content)}${extra}${m.note ? `<small>${esc(m.note)}</small>` : ''}</div>`;
}

async function shareReport() {
  const R = S.report;
  const text = `${t(`headline.${R.relation}`)} ${R.score.value}% — ${level(R)}\n${summaryText(R)}\n\nSubtext`;
  try {
    if (navigator.share) await navigator.share({ title: 'Subtext', text });
    else { await navigator.clipboard.writeText(text); }
  } catch { /* cancelled */ }
}

// ---------------------------------------------------------------- boot
async function boot() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  const params = new URLSearchParams(location.search);
  if (params.has('shared') && 'caches' in window) {
    const cache = await caches.open('subtext-share');
    const res = await cache.match('shared-file');
    if (res) {
      const blob = await res.blob();
      await cache.delete('shared-file');
      history.replaceState(null, '', location.pathname);
      return openFile(new File([blob], decodeURIComponent(res.headers.get('x-filename') || 'chat.zip')));
    }
  }
  if (params.has('demo')) {
    const d = demoChat(S.lang);
    const chat = parseChatText(d.text, d.title);
    S.chat = chat; S.them = guessThem(chat); S.me = chat.participants.find((n) => n !== S.them);
    S.gender = 'm'; S.relation = params.get('demo') || 'partner'; t = makeT(S.lang, 'm');
    S.report = analyze(chat, { them: S.them, me: S.me, gender: 'm', relation: S.relation });
    return showReport(+(params.get('tab') || 0));
  }
  welcome();
}
boot();
