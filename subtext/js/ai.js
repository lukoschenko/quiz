// "Ask about your messages": sends the question plus the relevant part of the
// chat to api/ask.php (Claude). If no server is configured, falls back to a
// plain keyword search so the feature still does something useful.

const FULL_CHAT_LIMIT = 150_000; // characters; smaller chats are sent whole
const EXCERPT_LIMIT = 90_000;

const pad = (n) => String(n).padStart(2, '0');
function line(m, names) {
  const d = new Date(m.t);
  const who = m.who === 'them' ? names.them : names.me;
  const body = m.media ? '<media>' : m.deleted ? '<deleted>' : m.text;
  return `[${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}] ${who}: ${body}`;
}

function terms(q) {
  return [...new Set((q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).map((w) => (/[а-яё]/.test(w) && w.length > 5 ? w.slice(0, 5) : w)))]
    .filter((w) => !STOP.has(w));
}
const STOP = new Set('the and you your was were what when where who why how does did has have with about that this from them his her him she they are for not any all тебе тебя меня когда где что кто как почему его она они это был была были есть или про для там тут чем все всё ему ней него'.split(' '));

export function buildContext(chat, report, question) {
  const names = { them: report.them, me: report.me || 'Me' };
  const msgs = chat.messages
    .filter((m) => m.name === report.them || m.name === report.me)
    .map((m) => ({ ...m, who: m.name === report.them ? 'them' : 'me' }));
  const all = msgs.map((m) => line(m, names));
  const size = all.reduce((s, l) => s + l.length + 1, 0);
  if (size <= FULL_CHAT_LIMIT) return { text: all.join('\n'), sent: msgs.length, full: true };

  const want = new Set();
  const ts = terms(question);
  const scored = [];
  msgs.forEach((m, i) => {
    if (!m.text) return;
    const low = m.text.toLowerCase();
    const s = ts.reduce((a, w) => a + (low.includes(w) ? 1 : 0), 0);
    if (s) scored.push([i, s]);
  });
  scored.sort((a, b) => b[1] - a[1]);
  for (const [i] of scored.slice(0, 200)) for (let k = i - 3; k <= i + 3; k++) if (k >= 0 && k < msgs.length) want.add(k);
  const storyTimes = new Set(report.stories.flatMap((s) => s.items.map((it) => it.t)));
  msgs.forEach((m, i) => { if (storyTimes.has(m.t)) for (let k = i - 2; k <= i + 2; k++) if (k >= 0 && k < msgs.length) want.add(k); });
  for (let k = Math.max(0, msgs.length - 400); k < msgs.length; k++) want.add(k);
  // even sample across the whole history for overall shape
  const step = Math.max(1, Math.floor(msgs.length / 600));
  for (let k = 0; k < msgs.length; k += step) want.add(k);

  const idx = [...want].sort((a, b) => a - b);
  const out = [];
  let chars = 0, prev = -2;
  for (const i of idx) {
    const l = (i !== prev + 1 ? '…\n' : '') + all[i];
    if (chars + l.length > EXCERPT_LIMIT) break;
    out.push(l); chars += l.length + 1; prev = i;
  }
  return { text: out.join('\n'), sent: out.length, full: false };
}

export function summarize(report) {
  const flags = ['red', 'yellow', 'green'].map((c) =>
    `${c} flags: ${report.flags[c].map(({ id, ...p }) => `${id} ${JSON.stringify(p)}`).join('; ') || 'none'}`);
  return [
    `Headline score (${report.score.kind}): ${report.score.value}%`,
    `Things changed around: ${new Date(report.split).toISOString().slice(0, 10)}`,
    `Excuses since then: ${report.excuses.count}`,
    ...flags,
  ].join('\n');
}

export async function ask({ chat, report, question, history, lang, t }) {
  const ctx = buildContext(chat, report, question);
  const body = {
    lang, question, history,
    them: report.them, me: report.me, gender: report.gender, relation: report.relation,
    summary: summarize(report), chat: ctx.text, excerpt: !ctx.full,
  };
  let res;
  try {
    res = await fetch('api/ask.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    return localSearch(chat, report, question, t);
  }
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return localSearch(chat, report, question, t); // static hosting: php not executed
  const data = await res.json().catch(() => ({}));
  if (res.status === 501 || data.error === 'not_configured') return localSearch(chat, report, question, t);
  if (!res.ok || !data.answer) return { kind: 'error', text: t('aiError') };
  return { kind: 'ai', text: data.answer, note: ctx.full ? null : t('aiSent', { count: ctx.sent }) };
}

function localSearch(chat, report, question, t) {
  const ts = terms(question);
  const hits = [];
  for (const m of chat.messages) {
    if (!m.text || (m.name !== report.them && m.name !== report.me)) continue;
    const low = m.text.toLowerCase();
    if (ts.some((w) => low.includes(w))) hits.push(m);
  }
  return {
    kind: 'search',
    text: t('aiOff'),
    hits: hits.slice(-12).map((m) => ({ t: m.t, who: m.name === report.them ? 'them' : 'me', text: m.text })),
  };
}
