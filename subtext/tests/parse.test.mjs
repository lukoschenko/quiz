import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { parseChatText, guessThem, chatNameFromFilename, loadChatFile } from '../js/parse.js';

const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi).getTime();

test('WhatsApp iOS, European dates, multiline + media + system lines', () => {
  const txt = [
    '[03.10.2026, 23:52:10] Jake ❤️: ‎Messages and calls are end-to-end encrypted.',
    '[03.10.2026, 23:52:11] Jake ❤️: just got home, was at Tom\'s all night',
    'second line',
    '[05.10.2026, 08:15:00] Emma: ‎image omitted',
    '[05.10.2026, 08:16:00] Emma: is Tom coming on Friday? <This message was edited>',
  ].join('\n');
  const c = parseChatText(txt, 'Jake ❤️');
  assert.equal(c.messages.length, 3);
  assert.equal(c.messages[0].t, at(2026, 10, 3, 23, 52) + 11000);
  assert.equal(c.messages[0].text, "just got home, was at Tom's all night\nsecond line");
  assert.equal(c.messages[1].media, true);
  assert.equal(c.messages[2].text, 'is Tom coming on Friday?');
  assert.equal(guessThem(c), 'Jake ❤️');
});

test('WhatsApp Android, US dates with AM/PM and narrow no-break space', () => {
  const txt = [
    '10/3/26, 11:52 PM - Jake: hey',
    '10/13/26, 12:05 AM - Me Myself: <Media omitted>',
    '10/13/26, 9:01 AM - Jake: This message was deleted',
  ].join('\n');
  const c = parseChatText(txt);
  assert.equal(c.messages[0].t, at(2026, 10, 3, 23, 52));
  assert.equal(c.messages[1].t, at(2026, 10, 13, 0, 5));
  assert.equal(c.messages[1].media, true);
  assert.equal(c.messages[2].deleted, true);
  assert.deepEqual(c.participants.sort(), ['Jake', 'Me Myself']);
});

test('WhatsApp Android, Russian', () => {
  const txt = '13.12.2026, 21:14 - Макс: прости, сел телефон\n13.12.2026, 21:15 - Аня: <Без медиафайлов>';
  const c = parseChatText(txt);
  assert.equal(c.messages[0].t, at(2026, 12, 13, 21, 14));
  assert.equal(c.messages[1].media, true);
});

test('Telegram JSON export', () => {
  const json = JSON.stringify({ name: 'Макс', type: 'personal_chat', messages: [
    { id: 1, type: 'service', date: '2026-10-01T10:00:00', actor: 'Макс' },
    { id: 2, type: 'message', date: '2026-10-01T10:00:05', date_unixtime: '1790848805', from: 'Макс', text: ['привет ', { type: 'bold', text: 'зай' }] },
    { id: 3, type: 'message', date: '2026-10-01T10:01:00', from: 'Аня', text: '', photo: 'photos/1.jpg' },
  ] });
  const c = parseChatText(json);
  assert.equal(c.source, 'telegram');
  assert.equal(c.messages.length, 2);
  assert.equal(c.messages[0].text, 'привет зай');
  assert.equal(c.messages[1].media, true);
  assert.equal(guessThem(c), 'Макс');
});

test('chat name from export file names', () => {
  assert.equal(chatNameFromFilename('WhatsApp Chat - Jake ❤️.zip'), 'Jake ❤️');
  assert.equal(chatNameFromFilename('WhatsApp Chat with Jake (1).txt'), 'Jake');
  assert.equal(chatNameFromFilename('Чат WhatsApp с Макс.txt'), 'Макс');
  assert.equal(chatNameFromFilename('_chat.txt'), null);
});

function makeZip(files) {
  const locals = [], cens = [];
  let off = 0;
  for (const [name, content] of files) {
    const nameB = Buffer.from(name), data = Buffer.from(content), comp = zlib.deflateRawSync(data), crc = zlib.crc32(data);
    const loc = Buffer.alloc(30); loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(8, 8);
    loc.writeUInt32LE(crc, 14); loc.writeUInt32LE(comp.length, 18); loc.writeUInt32LE(data.length, 22); loc.writeUInt16LE(nameB.length, 26);
    const cen = Buffer.alloc(46); cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(comp.length, 20); cen.writeUInt32LE(data.length, 24); cen.writeUInt16LE(nameB.length, 28); cen.writeUInt32LE(off, 42);
    locals.push(loc, nameB, comp); cens.push(cen, nameB);
    off += 30 + nameB.length + comp.length;
  }
  const cenBuf = Buffer.concat(cens);
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(files.length, 8); eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cenBuf.length, 12); eocd.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cenBuf, eocd]);
}

test('WhatsApp iOS zip export (with media) is unpacked', async () => {
  const chat = '[03.10.2026, 23:52:11] Jake: hi\n[03.10.2026, 23:53:11] Emma: hey';
  const zip = makeZip([['00000012-PHOTO-2026-10-03.jpg', 'x'.repeat(500)], ['_chat.txt', chat]]);
  const c = await loadChatFile(new File([zip], 'WhatsApp Chat - Jake.zip'));
  assert.equal(c.messages.length, 2);
  assert.equal(c.title, 'Jake');
  assert.equal(guessThem(c), 'Jake');
});

test('garbage is rejected', () => {
  assert.throws(() => parseChatText('hello world'), /unrecognized/);
});
