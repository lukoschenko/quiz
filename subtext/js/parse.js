// Parsers for exported chats: WhatsApp (.txt / .zip, iOS + Android, any locale)
// and Telegram Desktop (result.json). Output is one normalized shape:
// { source, title, participants: [name], messages: [{ t, name, text, media, deleted }] }

import { isZip, listZip, readZipEntry } from './zip.js';

const INVISIBLE = /[‎‏‪-‮⁦-⁩﻿]/g;
const SPACES = /[   ]/g;

const HEADER = new RegExp(
  '^\\[?' +
  '(\\d{1,4})[./-](\\d{1,2})[./-](\\d{1,4}),?\\s+' +       // date
  '(\\d{1,2})[:.](\\d{2})(?:[:.](\\d{2}))?' +               // time
  '\\s*([AaPp]\\.?\\s?[Mm]\\.?)?' +                            // am/pm
  '\\]?\\s*(?:[-–—]\\s*)?(.*)$'
);

const MEDIA = [
  /^<media omitted>$/i, /^<без медиафайлов>$/i, /^<медиа пропущено>$/i,
  /\bomitted$/i, /отсутствует$/i, /^<attached: .+>$/i, /^<прикреплено: .+>$/i,
  /\(file attached\)$/i, /\(файл добавлен\)$/i, /^null$/,
];
const DELETED = [
  /^this message was deleted\.?$/i, /^you deleted this message\.?$/i,
  /^данное сообщение удалено\.?$/i, /^вы удалили (это|данное) сообщение\.?$/i,
  /^сообщение удалено\.?$/i,
];
const SYSTEM = [
  /end-to-end encrypted/i, /сквозным шифрованием/i, /защищены шифрованием/i,
  /disappearing messages/i, /исчезающие сообщения/i, /security code (changed|изменился)/i,
  /код безопасности/i, /^missed (voice|video) call/i, /^пропущенный (аудио|видео)?звонок/i,
];
const EDITED = /\s*<(this message was edited|сообщение изменено|изменено)>\s*$/i;

export function cleanLine(s) {
  return s.replace(INVISIBLE, '').replace(SPACES, ' ');
}

export function chatNameFromFilename(filename) {
  if (!filename) return null;
  const base = filename.replace(/\.(zip|txt|json)$/i, '').replace(/\s*\(\d+\)$/, '').trim();
  const m = base.match(/(?:WhatsApp Chat(?: with| -)|Чат WhatsApp(?: с| -)|WhatsApp-Chat mit|Chat de WhatsApp con|Discussion WhatsApp avec)\s*(.+)$/i);
  return m ? m[1].trim() : null;
}

function detectDateOrder(rows) {
  let dmy = false, mdy = false, ymd = false, ampm = false;
  for (const r of rows) {
    if (r.a.length === 4) { ymd = true; continue; }
    if (+r.a > 12) dmy = true;
    if (+r.b > 12) mdy = true;
    if (r.ap) ampm = true;
  }
  if (ymd) return 'ymd';
  if (dmy && !mdy) return 'dmy';
  if (mdy && !dmy) return 'mdy';
  return ampm ? 'mdy' : 'dmy';
}

function toTime(r, order) {
  let d, m, y;
  if (order === 'ymd') { y = +r.a; m = +r.b; d = +r.c; }
  else if (order === 'mdy') { m = +r.a; d = +r.b; y = +r.c; }
  else { d = +r.a; m = +r.b; y = +r.c; }
  if (y < 100) y += 2000;
  let h = +r.h;
  if (r.ap) {
    const pm = /p/i.test(r.ap);
    if (pm && h < 12) h += 12;
    if (!pm && h === 12) h = 0;
  }
  return new Date(y, m - 1, d, h, +r.mi, +(r.s || 0)).getTime();
}

export function parseWhatsApp(text) {
  const lines = text.split(/\r?\n/);
  const rows = [];
  let cur = null;
  for (const raw of lines) {
    const line = cleanLine(raw);
    const m = line.match(HEADER);
    if (m && +m[2] >= 1 && +m[2] <= 31 && +m[4] < 24) {
      cur = { a: m[1], b: m[2], c: m[3], h: m[4], mi: m[5], s: m[6], ap: m[7], rest: m[8] };
      rows.push(cur);
    } else if (cur) {
      cur.rest += '\n' + line;
    }
  }
  if (!rows.length) return null;
  const order = detectDateOrder(rows);
  const messages = [];
  for (const r of rows) {
    const sm = r.rest.match(/^([^:\n]{1,80}?):\s([\s\S]*)$/) || r.rest.match(/^([^:\n]{1,80}?):()$/);
    if (!sm) continue; // system line ("X joined", "Messages are encrypted"...)
    const name = sm[1].trim();
    let body = sm[2].trim().replace(EDITED, '');
    if (SYSTEM.some((re) => re.test(body))) continue;
    const media = MEDIA.some((re) => re.test(body));
    const deleted = DELETED.some((re) => re.test(body));
    messages.push({ t: toTime(r, order), name, text: media || deleted ? '' : body, media, deleted });
  }
  return finalize('whatsapp', null, messages);
}

function tgText(t) {
  if (typeof t === 'string') return t;
  if (Array.isArray(t)) return t.map((p) => (typeof p === 'string' ? p : p.text || '')).join('');
  return '';
}

export function parseTelegram(json) {
  let chat = json;
  if (json && json.chats && Array.isArray(json.chats.list)) {
    const personal = json.chats.list.filter((c) => c.type === 'personal_chat');
    chat = personal.sort((x, y) => (y.messages?.length || 0) - (x.messages?.length || 0))[0];
  }
  if (!chat || !Array.isArray(chat.messages)) return null;
  const messages = [];
  for (const m of chat.messages) {
    if (m.type !== 'message' || !m.from) continue;
    const t = m.date_unixtime ? +m.date_unixtime * 1000 : new Date(m.date).getTime();
    const text = tgText(m.text).trim();
    const media = !text && !!(m.media_type || m.photo || m.file || m.sticker_emoji);
    messages.push({ t, name: String(m.from), text, media, deleted: false });
  }
  return finalize('telegram', chat.name || null, messages);
}

function finalize(source, title, messages) {
  messages.sort((a, b) => a.t - b.t);
  const counts = new Map();
  for (const m of messages) counts.set(m.name, (counts.get(m.name) || 0) + 1);
  const participants = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  return { source, title, participants, messages };
}

const norm = (s) => cleanLine(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

// Pick "them" (the other person) using the chat title / file name.
export function guessThem(chat, hint) {
  const want = norm(hint || chat.title);
  if (!want) return null;
  return chat.participants.find((p) => norm(p) === want)
    || chat.participants.find((p) => norm(p) && (want.includes(norm(p)) || norm(p).includes(want)))
    || null;
}

async function blobText(blob) {
  return new TextDecoder('utf-8').decode(await blob.arrayBuffer());
}

export async function loadChatFile(file) {
  const fname = file.name || '';
  let text, innerName = fname;
  if (await isZip(file)) {
    const entries = await listZip(file);
    const pick = entries.find((e) => /(^|\/)_chat\.txt$/i.test(e.name))
      || entries.find((e) => /\.txt$/i.test(e.name) && !/__MACOSX/.test(e.name))
      || entries.find((e) => /result\.json$/i.test(e.name))
      || entries.find((e) => /\.json$/i.test(e.name));
    if (!pick) throw new Error('no-chat-in-zip');
    innerName = pick.name;
    text = new TextDecoder('utf-8').decode(await readZipEntry(file, pick));
  } else {
    text = await blobText(file);
  }
  return parseChatText(text, chatNameFromFilename(fname) || chatNameFromFilename(innerName.split('/').pop()));
}

export function parseChatText(text, titleHint) {
  const trimmed = text.replace(/^﻿/, '').trimStart();
  let chat = null;
  if (trimmed.startsWith('{')) {
    try { chat = parseTelegram(JSON.parse(trimmed)); } catch { chat = null; }
  } else {
    chat = parseWhatsApp(trimmed);
  }
  if (!chat || chat.messages.length < 2) throw new Error('unrecognized');
  if (!chat.title && titleHint) chat.title = titleHint;
  return chat;
}
