// Turns a parsed chat into a report. Everything here is language-neutral:
// it returns numbers, dates, message references and flag ids; i18n.js turns
// them into sentences.

import {
  EXCUSE, PHONE, SLEEP_CLAIM, CANCEL, DEFENSIVE, CHALLENGE, LOVE, HEART, GOODNIGHT,
  ALIBI, NOT_SEEN, NAME_STOP,
} from './lexicon.js';

const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const SESSION_GAP = 6 * HOUR;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
const median = (arr) => {
  if (!arr.length) return NaN;
  const s = [...arr].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);
const monthKey = (t) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
const monthStart = (k) => new Date(Math.floor(k / 12), k % 12, 1).getTime();
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
const calDays = (a, b) => Math.round((new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / DAY);
const words = (s) => (s.match(/[\p{L}\p{N}']+/gu) || []).length;
const EMOJI = /\p{Extended_Pictographic}/gu;

function matchText(re, text) {
  const m = text.match(re);
  return m ? m[0] : null;
}

function nameKey(token) {
  let k = token.replace(/['’]s$/i, '').toLowerCase();
  if (/[а-яё]/.test(k) && k.length >= 4) k = k.replace(/(ой|ей|ою|ею|ом|ем|ам|ям|ах|ях|у|ю|е|ы|и|а|я)$/u, '');
  return k;
}

export function analyze(chat, opts) {
  const { them, gender = 'm', relation = 'partner' } = opts;
  const me = opts.me || chat.participants.find((p) => p !== them);
  const msgs = chat.messages
    .filter((m) => m.name === them || m.name === me)
    .map((m, i) => ({ ...m, i, who: m.name === them ? 'them' : 'me' }));
  if (msgs.length < 20) throw new Error('too-short');

  const first = msgs[0].t, last = msgs[msgs.length - 1].t;
  const span = Math.max(last - first, DAY);
  const H = msgs.filter((m) => m.who === 'them');
  const Y = msgs.filter((m) => m.who === 'me');

  // ---- replies & sessions -------------------------------------------------
  const replies = []; // { t, who, lat, prevHour }
  const sessions = []; // { start, end, who, n }
  let sess = null;
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i], p = msgs[i - 1];
    if (!p || m.t - p.t > SESSION_GAP) {
      sess = { start: m.t, end: m.t, who: m.who, n: 0, i0: i };
      sessions.push(sess);
    }
    sess.end = m.t; sess.n++;
    if (p && p.who !== m.who && m.t - p.t < SESSION_GAP) {
      replies.push({ t: m.t, who: m.who, lat: m.t - p.t, prevHour: new Date(p.t).getHours(), prev: p, msg: m });
    }
  }

  // ---- monthly series -----------------------------------------------------
  const m0 = monthKey(first), m1 = monthKey(last);
  const months = [];
  for (let k = m0; k <= m1; k++) {
    months.push({ k, t: monthStart(k), them: 0, me: 0, excuses: 0, love: 0, goodnight: 0, gnDays: new Set(),
      defensive: 0, lat: [], init: 0, sessions: 0, lateNights: 0, activeNights: 0 });
  }
  const M = (t) => months[monthKey(t) - m0];
  for (const m of msgs) {
    const b = M(m.t);
    b[m.who]++;
    if (m.who !== 'them' || !m.text) continue;
    if (EXCUSE.test(m.text)) b.excuses++;
    if (LOVE.test(m.text) || HEART.test(m.text)) b.love++;
    if (GOODNIGHT.test(m.text)) b.gnDays.add(dayKey(m.t));
    if (DEFENSIVE.test(m.text)) b.defensive++;
  }
  for (const b of months) b.goodnight = b.gnDays.size;
  for (const r of replies) if (r.who === 'them') M(r.t).lat.push(r.lat);
  for (const s of sessions) { const b = M(s.start); b.sessions++; if (s.who === 'them') b.init++; }

  // ---- nights: does he still text between 22:00 and 01:00? -----------------
  const nights = new Map(); // dayKey -> { t, active, them }
  for (const m of msgs) {
    const d = new Date(m.t), h = d.getHours();
    const evening = h >= 17 ? m.t : h < 1 ? m.t - DAY : null;
    if (evening == null) continue;
    const k = dayKey(evening);
    if (!nights.has(k)) nights.set(k, { t: evening, active: false, them: false });
    const n = nights.get(k);
    n.active = true;
    if (m.who === 'them' && (h >= 22 || h < 1)) n.them = true;
  }
  for (const n of nights.values()) { const b = M(n.t); b.activeNights++; if (n.them) b.lateNights++; }

  // ---- change point: when did things shift? --------------------------------
  const usable = months.filter((b) => b.them >= 15);
  const feat = (f) => {
    const vals = usable.map(f);
    const mu = mean(vals), sd = Math.sqrt(mean(vals.map((v) => (v - mu) ** 2))) || 1;
    return (b) => (f(b) - mu) / sd;
  };
  const zEx = feat((b) => b.excuses / b.them);
  const zLv = feat((b) => b.love / b.them);
  const zGn = feat((b) => b.goodnight);
  const zLat = feat((b) => Math.log(median(b.lat) || MIN));
  const zNight = feat((b) => (b.activeNights ? b.lateNights / b.activeNights : 0));
  const bad = (b) => zEx(b) - zLv(b) - zGn(b) + 0.7 * zLat(b) - 0.7 * zNight(b);
  let split = null, splitStrength = 0;
  if (usable.length >= 4) {
    for (let k = 2; k <= usable.length - 1; k++) {
      const d = mean(usable.slice(k).map(bad)) - mean(usable.slice(0, k).map(bad));
      if (d > splitStrength) { splitStrength = d; split = usable[k].t; }
    }
  }
  if (!split || splitStrength < 1.2) {
    split = Math.max(first + span * 0.5, last - 90 * DAY);
    split = monthStart(monthKey(split));
    if (split <= first) split = first + span * 0.5;
    splitStrength = 0;
  }
  const isRecent = (t) => t >= split;
  const baseMonths = Math.max((split - first) / (30.4 * DAY), 0.5);
  const recentMonths = Math.max((last - split) / (30.4 * DAY), 0.5);

  // ---- excuses --------------------------------------------------------------
  const excuseAll = H.filter((m) => m.text && EXCUSE.test(m.text));
  const excuseRecent = excuseAll.filter((m) => isRecent(m.t));
  const excuseBase = excuseAll.length - excuseRecent.length;
  const excuses = {
    count: excuseRecent.length,
    perMonthRecent: excuseRecent.length / recentMonths,
    perMonthBase: excuseBase / baseMonths,
    late: excuseRecent.filter((m) => { const h = new Date(m.t).getHours(); return h >= 22 || h < 4; }).length,
    items: excuseRecent.map((m) => ({ t: m.t, text: m.text, hl: matchText(EXCUSE, m.text) })),
  };
  excuses.ratio = excuses.perMonthRecent / Math.max(excuses.perMonthBase, 0.75);

  // ---- stories that don't match ----------------------------------------------
  const stories = [];
  const used = new Set();
  // (a) "was at Tom's" ... later "haven't seen Tom in weeks"
  const alibis = [];
  for (const m of H) {
    if (!m.text) continue;
    const a = m.text.match(ALIBI);
    if (a && !NAME_STOP.has(a[1]) && !isParticipant(a[1])) alibis.push({ m, key: nameKey(a[1]), name: a[1] });
    const ns = m.text.match(NOT_SEEN);
    if (ns && /^[A-ZА-ЯЁ]/.test(ns[1])) {
      const key = nameKey(ns[1]);
      const prior = [...alibis].reverse().find((x) => x.key.slice(0, 3) === key.slice(0, 3) && x.m.t < m.t && m.t - x.m.t < 21 * DAY);
      if (prior && !used.has(prior.m.i)) {
        used.add(prior.m.i); used.add(m.i);
        const between = Y.find((y) => y.t > prior.m.t && y.t < m.t && y.text && y.text.includes(ns[1].slice(0, 3)));
        const items = [ref(prior.m, prior.name + (/'s/.test(prior.m.text) ? "'s" : '')), between && ref(between), ref(m, ns[0])].filter(Boolean);
        stories.push({ kind: 'where', t: prior.m.t, items, gapDays: calDays(prior.m.t, m.t) });
      }
    }
  }
  // (b) excuse -> you push back -> a different explanation
  for (const c of Y) {
    if (!c.text || !CHALLENGE.test(c.text)) continue;
    const e = [...excuseAll].reverse().find((x) => x.t < c.t && c.t - x.t < 36 * HOUR);
    if (!e || used.has(e.i)) continue;
    const r = H.find((h) => h.t > c.t && h.t - c.t < 6 * HOUR && h.text && words(h.text) >= 3);
    if (!r || used.has(r.i)) continue;
    used.add(e.i); used.add(c.i); used.add(r.i);
    const kind = PHONE.test(e.text) ? 'phone' : SLEEP_CLAIM.test(e.text) ? 'sleep' : 'story';
    stories.push({ kind, t: e.t, items: [ref(e, matchText(EXCUSE, e.text)), ref(c, matchText(CHALLENGE, c.text)), ref(r)],
      sameNight: r.t - e.t < 20 * HOUR, gapDays: calDays(e.t, r.t) });
  }
  stories.sort((a, b) => b.t - a.t);
  const storiesRecent = stories.filter((s) => isRecent(s.t));

  function ref(m, hl) { return { t: m.t, who: m.who, text: m.text, hl: hl || null }; }
  function isParticipant(tok) {
    const k = nameKey(tok);
    return [them, me].some((p) => (p || '').split(/\s+/).some((w) => nameKey(w) === k));
  }

  // ---- new names ---------------------------------------------------------------
  const lowerCounts = new Map();
  for (const m of msgs) {
    if (!m.text) continue;
    for (const w of m.text.match(/[\p{Ll}][\p{L}']{2,}/gu) || []) lowerCounts.set(w, (lowerCounts.get(w) || 0) + 1);
  }
  const names = new Map();
  for (const m of H) {
    if (!m.text) continue;
    for (const tok of m.text.match(/[A-ZА-ЯЁ][\p{Ll}']{2,}/gu) || []) {
      const clean = tok.replace(/['’]s$/i, '');
      if (NAME_STOP.has(clean) || NAME_STOP.has(tok) || isParticipant(clean)) continue;
      const k = nameKey(clean);
      if (!names.has(k)) names.set(k, { forms: new Map(), n: 0, recent: 0, first: m.t });
      const e = names.get(k);
      e.n++; if (isRecent(m.t)) e.recent++;
      e.forms.set(clean, (e.forms.get(clean) || 0) + 1);
    }
  }
  let newName = null;
  for (const [, e] of names) {
    const form = [...e.forms.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const lower = lowerCounts.get(form.toLowerCase()) || 0;
    if (lower > e.n * 0.25) continue; // ordinary word at sentence start
    const perMonth = e.n / Math.max((last - e.first) / (30.4 * DAY), 1);
    if (e.n < 5 || e.first < first + span * 0.25 || perMonth < 3) continue;
    if (!newName || e.n > newName.count) newName = { name: form, count: e.n, first: e.first };
  }

  // ---- goodnights, warmth, one-word answers, cancels, defensiveness -----------
  const baseM = months.filter((b) => b.t < split && b.them >= 15);
  const recM = months.filter((b) => b.t >= split && b.them >= 5);
  const gnBase = mean(baseM.map((b) => b.goodnight)) || 0;
  const gnRecent = mean(recM.map((b) => b.goodnight)) || 0;

  const loveRate = (arr) => { const n = arr.reduce((a, b) => a + b.them, 0); return n ? (arr.reduce((a, b) => a + b.love, 0) / n) * 100 : 0; };
  const loveBase = loveRate(baseM), loveRecent = loveRate(recM);

  const oneWord = { base: [0, 0], recent: [0, 0], examples: new Map() };
  for (let i = 0; i < msgs.length; i++) {
    const q = msgs[i];
    if (q.who !== 'me' || !q.text || !q.text.includes('?')) continue;
    const nx = msgs[i + 1];
    if (!nx || nx.who !== 'them' || !nx.text || nx.t - q.t > 3 * HOUR) continue;
    const bucket = isRecent(q.t) ? oneWord.recent : oneWord.base;
    bucket[1]++;
    if (words(nx.text) <= 2) {
      bucket[0]++;
      if (isRecent(q.t)) { const w = nx.text.toLowerCase().replace(/[.!]+$/, ''); oneWord.examples.set(w, (oneWord.examples.get(w) || 0) + 1); }
    }
  }
  const owRate = (b) => (b[1] >= 5 ? b[0] / b[1] : 0);

  const cancels = H.filter((m) => m.text && isRecent(m.t) && CANCEL.test(m.text));
  const cancelsBase = H.filter((m) => m.text && !isRecent(m.t) && CANCEL.test(m.text)).length;
  const defensive = H.filter((m) => m.text && isRecent(m.t) && DEFENSIVE.test(m.text));
  const defensiveBase = H.filter((m) => m.text && !isRecent(m.t) && DEFENSIVE.test(m.text)).length;
  const phoneRecent = H.filter((m) => m.text && isRecent(m.t) && PHONE.test(m.text)).length;
  const phoneBase = H.filter((m) => m.text && !isRecent(m.t) && PHONE.test(m.text)).length;

  const latBase = median(replies.filter((r) => r.who === 'them' && !isRecent(r.t)).map((r) => r.lat));
  const latRecent = median(replies.filter((r) => r.who === 'them' && isRecent(r.t)).map((r) => r.lat));
  const latDay = median(replies.filter((r) => r.who === 'them' && isRecent(r.t) && r.prevHour >= 9 && r.prevHour < 18).map((r) => r.lat));
  const latNight = median(replies.filter((r) => r.who === 'them' && isRecent(r.t) && (r.prevHour >= 21 || r.prevHour < 2)).map((r) => r.lat));

  const nightShare = (arr) => { const a = arr.reduce((s, b) => s + b.activeNights, 0); return a ? arr.reduce((s, b) => s + b.lateNights, 0) / a : 0; };
  const nightsBase = nightShare(baseM), nightsRecent = nightShare(recM);

  const initShare = (arr) => { const s = arr.reduce((a, b) => a + b.sessions, 0); return s ? arr.reduce((a, b) => a + b.init, 0) / s : 0.5; };
  const initBase = initShare(baseM), initRecent = initShare(recM);

  // ---- flags -----------------------------------------------------------------
  const red = [], yellow = [], green = [];
  if (nightsBase >= 0.3 && nightsRecent < nightsBase * 0.55)
    red.push({ id: 'quietNights', base: Math.round(nightsBase * 100), recent: Math.round(nightsRecent * 100) });
  if (phoneRecent >= 3 && phoneRecent / recentMonths > (phoneBase / baseMonths) * 2)
    red.push({ id: 'phoneDied', count: phoneRecent, base: phoneBase, baseMonths: Math.round(baseMonths) });
  if (defensive.length >= 2 && defensive.length / recentMonths > (defensiveBase / baseMonths) * 1.5)
    red.push({ id: 'defensive', count: defensive.length, example: defensive[0].text });
  if (newName) red.push({ id: 'newName', name: newName.name, count: newName.count, first: newName.first });
  if (gnBase >= 4 && gnRecent < gnBase * 0.4)
    red.push({ id: 'goodnight', base: Math.round(gnBase), recent: Math.round(gnRecent) });
  if (cancels.length >= 3) red.push({ id: 'cancels', count: cancels.length });
  if (owRate(oneWord.recent) >= 0.3 && owRate(oneWord.recent) > owRate(oneWord.base) * 1.5)
    red.push({ id: 'oneWord', rate: Math.round(owRate(oneWord.recent) * 100),
      examples: [...oneWord.examples.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w) });
  if (storiesRecent.length >= 2) red.push({ id: 'stories', count: storiesRecent.length });
  if (loveBase >= 2 && loveRecent < loveBase * 0.5)
    red.push({ id: 'lessLove', ratio: Math.max(2, Math.round(loveBase / Math.max(loveRecent, 0.1))) });
  if (excuses.count >= 5 && excuses.ratio >= 2) red.push({ id: 'excuses', count: excuses.count, ratio: Math.round(excuses.ratio) });
  if (latBase && latRecent > latBase * 2 && latRecent > 10 * MIN)
    red.push({ id: 'slower', ratio: Math.round(latRecent / latBase), recent: latRecent });

  if (latDay && latNight && latNight > latDay * 4 && latNight > 20 * MIN) yellow.push({ id: 'dayNight', day: latDay, night: latNight });
  if (initBase - initRecent > 0.15) yellow.push({ id: 'initiates', base: Math.round(initBase * 100), recent: Math.round(initRecent * 100) });
  if (latBase && latRecent > latBase * 1.4 && !red.find((f) => f.id === 'slower')) yellow.push({ id: 'slowerMild', recent: latRecent, base: latBase });
  if (excuses.count >= 3 && !red.find((f) => f.id === 'excuses')) yellow.push({ id: 'someExcuses', count: excuses.count });
  if (cancels.length && cancels.length < 3 && cancelsBase === 0) yellow.push({ id: 'cancelOnce', count: cancels.length });

  if (initRecent >= 0.45) green.push({ id: 'initiatesOften', share: Math.round(initRecent * 100) });
  if (latRecent && latRecent < 10 * MIN && !(latBase && latRecent > latBase * 1.4)) green.push({ id: 'fastReplies', recent: latRecent });
  if (loveRecent >= 3 && loveRecent >= loveBase * 0.8) green.push({ id: 'warm', rate: Math.round(loveRecent) });
  if (gnRecent >= 10) green.push({ id: 'goodnightKeeps', recent: Math.round(gnRecent) });
  const qThem = H.filter((m) => isRecent(m.t) && m.text && m.text.includes('?')).length;
  const qRate = (qThem / Math.max(1, H.filter((m) => isRecent(m.t)).length)) * 100;
  if (qRate >= 12) green.push({ id: 'curious', rate: Math.round(qRate) });

  // ---- scores ----------------------------------------------------------------
  const sig = {
    excuses: clamp(0.6 * clamp(excuses.perMonthRecent / 8) + 0.4 * clamp((excuses.perMonthRecent - excuses.perMonthBase) / (excuses.perMonthBase + 2))),
    stories: clamp(storiesRecent.length / 3),
    replyPace: latBase ? clamp((latRecent / latBase - 1) / 2) : 0,
    lateNights: nightsBase >= 0.2 ? clamp((nightsBase - nightsRecent) / nightsBase) : 0,
    defensive: clamp(defensive.length / 4),
    warmth: loveBase > 0.5 ? clamp(1 - loveRecent / loveBase) : 0,
    newName: newName ? clamp(newName.count / 15) : 0,
    goodnight: gnBase >= 3 ? clamp(1 - gnRecent / gnBase) : 0,
  };
  const W = { excuses: 0.2, stories: 0.15, replyPace: 0.1, lateNights: 0.15, defensive: 0.1, warmth: 0.15, newName: 0.1, goodnight: 0.05 };
  const suspicion = Math.round(clamp(4 + 92 * Object.keys(W).reduce((s, k) => s + W[k] * sig[k], 0), 3, 97));

  const recentH = H.filter((m) => isRecent(m.t)), recentY = Y.filter((m) => isRecent(m.t));
  const avgWords = (arr) => mean(arr.filter((m) => m.text).map((m) => words(m.text))) || 0;
  const perDay = (n, ms) => n / Math.max(ms / DAY, 1);
  const isig = {
    initiates: clamp(initRecent / 0.5),
    speed: Number.isFinite(latRecent) ? clamp(1 - Math.log10(Math.max(latRecent / MIN, 2) / 2) / Math.log10(120)) : 0.5,
    length: clamp(avgWords(recentH) / Math.max(avgWords(recentY), 1)),
    questions: clamp(qRate / 15),
    warmth: clamp(loveRecent / 8),
    trend: clamp((perDay(recentH.length, last - split) / Math.max(perDay(H.length - recentH.length, split - first), 0.1)) / 1.2),
  };
  const interest = Math.round(clamp(5 + 90 * mean(Object.values(isig)), 3, 97));

  const kind = relation === 'partner' ? 'suspicion' : 'interest';
  const value = kind === 'suspicion' ? suspicion : interest;
  const bars = kind === 'suspicion'
    ? ['excuses', 'stories', 'replyPace', 'lateNights', 'defensive', 'warmth'].map((k) => ({ key: k, value: sig[k] }))
    : Object.entries(isig).map(([k, v]) => ({ key: k, value: v }));
  const drivers = kind === 'suspicion'
    ? Object.keys(W).map((k) => ({ key: k, w: W[k] * sig[k] })).sort((a, b) => b.w - a.w).filter((d) => d.w > 0.02).slice(0, 2).map((d) => d.key)
    : Object.entries(isig).sort((a, b) => (value >= 50 ? b[1] - a[1] : a[1] - b[1])).slice(0, 2).map(([k]) => k);

  // ---- stats & moments -------------------------------------------------------------
  const hours = { me: Array(24).fill(0), them: Array(24).fill(0) };
  const dayCounts = new Map();
  const emojis = { me: new Map(), them: new Map() };
  for (const m of msgs) {
    hours[m.who][new Date(m.t).getHours()]++;
    const dk = dayKey(m.t);
    dayCounts.set(dk, { t: m.t, n: (dayCounts.get(dk)?.n || 0) + 1 });
    for (const e of m.text.match(EMOJI) || []) emojis[m.who].set(e, (emojis[m.who].get(e) || 0) + 1);
  }
  const topEmoji = (map) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const busiest = [...dayCounts.values()].sort((a, b) => b.n - a.n)[0];
  let longestGap = { gap: 0 };
  for (let i = 1; i < msgs.length; i++) {
    const g = msgs[i].t - msgs[i - 1].t;
    if (g > longestGap.gap) longestGap = { gap: g, from: msgs[i - 1].t, to: msgs[i].t, who: msgs[i].who };
  }
  const longestSession = [...sessions].sort((a, b) => b.n - a.n)[0];
  const nightSession = sessions
    .filter((s) => { const h = new Date(s.end).getHours(); return h >= 0 && h < 5 && s.end - s.start > HOUR; })
    .sort((a, b) => b.n - a.n)[0];
  const firstLove = msgs.find((m) => m.text && /(?<![\p{L}])(?:love you|love u|люблю тебя|я тебя люблю|люблю)(?![\p{L}])/iu.test(m.text));
  const lastGn = [...H].reverse().find((m) => m.text && GOODNIGHT.test(m.text));
  const firstMsg = msgs.find((m) => m.text) || msgs[0];

  const moments = [
    { id: 'first', t: firstMsg.t, who: firstMsg.who, text: firstMsg.text },
    firstLove && { id: 'firstLove', t: firstLove.t, who: firstLove.who, text: firstLove.text },
    busiest && { id: 'busiest', t: busiest.t, count: busiest.n },
    longestSession && { id: 'longestTalk', t: longestSession.start, count: longestSession.n, dur: longestSession.end - longestSession.start },
    nightSession && { id: 'lateTalk', t: nightSession.start, count: nightSession.n, end: nightSession.end },
    longestGap.gap > DAY && { id: 'silence', t: longestGap.from, to: longestGap.to, gap: longestGap.gap, who: longestGap.who },
    newName && { id: 'nameAppears', t: newName.first, name: newName.name },
    lastGn && { id: 'lastGoodnight', t: lastGn.t, text: lastGn.text },
  ].filter(Boolean).sort((a, b) => a.t - b.t);

  const initAll = sessions.length ? sessions.filter((s) => s.who === 'them').length / sessions.length : 0.5;
  const stats = {
    count: { me: Y.length, them: H.length },
    words: { me: Y.reduce((s, m) => s + words(m.text), 0), them: H.reduce((s, m) => s + words(m.text), 0) },
    avgWords: { me: avgWords(Y), them: avgWords(H) },
    media: { me: Y.filter((m) => m.media).length, them: H.filter((m) => m.media).length },
    deleted: { me: Y.filter((m) => m.deleted).length, them: H.filter((m) => m.deleted).length },
    reply: { me: median(replies.filter((r) => r.who === 'me').map((r) => r.lat)), them: median(replies.filter((r) => r.who === 'them').map((r) => r.lat)) },
    initiates: { them: initAll, me: 1 - initAll },
    love: { me: Y.filter((m) => m.text && (LOVE.test(m.text) || HEART.test(m.text))).length, them: H.filter((m) => m.text && (LOVE.test(m.text) || HEART.test(m.text))).length },
    hours,
    emojis: { me: topEmoji(emojis.me), them: topEmoji(emojis.them) },
    days: Math.round(span / DAY),
    activeDays: dayCounts.size,
  };

  const series = months.map((b) => ({
    t: b.t, them: b.them, me: b.me,
    reply: b.lat.length ? median(b.lat) / MIN : null,
    init: b.sessions ? b.init / b.sessions : null,
    goodnight: b.goodnight,
    love: b.them ? (b.love / b.them) * 100 : 0,
    nights: b.activeNights ? b.lateNights / b.activeNights : null,
    excuses: b.excuses,
  }));

  return {
    them, me, gender, relation, source: chat.source,
    range: { from: first, to: last }, total: msgs.length,
    split, splitStrength,
    score: { kind, value, bars, drivers, suspicion, interest,
      params: { excRatio: Math.max(2, Math.round(excuses.ratio)), latRatio: latBase ? Math.round((latRecent / latBase) * 10) / 10 : 1,
        stories: storiesRecent.length, name: newName?.name, nightsBase: Math.round(nightsBase * 100), nightsRecent: Math.round(nightsRecent * 100),
        initRecent: Math.round(initRecent * 100), latRecent, loveRecent } },
    excuses, stories,
    flags: { red, yellow, green },
    stats, moments, series,
  };
}

// Pick snippets of the chat for the loading animation.
export function sampleSnippets(chat, n = 14) {
  const pool = chat.messages.filter((m) => m.text && m.text.length > 3 && m.text.length < 40);
  const out = [];
  for (let i = 0; i < n && pool.length; i++) out.push(pool[Math.floor((i + 0.5) * pool.length / n)]);
  return out;
}
