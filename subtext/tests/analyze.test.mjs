import test from 'node:test';
import assert from 'node:assert/strict';
import { demoChat } from '../js/demo.js';
import { parseChatText, guessThem } from '../js/parse.js';
import { analyze } from '../js/analyze.js';
import { makeT } from '../js/i18n.js';

for (const lang of ['en', 'ru']) {
  test(`demo chat (${lang}) produces the expected report`, () => {
    const d = demoChat(lang);
    const chat = parseChatText(d.text, d.title);
    const them = guessThem(chat);
    const r = analyze(chat, { them, gender: 'm', relation: 'partner' });
    assert.equal(new Date(r.split).getMonth(), 7, 'change detected in August');
    assert.ok(r.score.value >= 65, `suspicion score ${r.score.value}`);
    assert.ok(r.excuses.count >= 10);
    const kinds = r.stories.map((s) => s.kind).sort();
    assert.deepEqual(kinds, ['phone', 'sleep', 'where']);
    const red = r.flags.red.map((f) => f.id);
    for (const id of ['quietNights', 'phoneDied', 'newName', 'goodnight', 'cancels']) assert.ok(red.includes(id), id);
    assert.equal(r.flags.red.find((f) => f.id === 'newName').name, lang === 'ru' ? 'Соня' : 'Sophie');
  });
}

test('a steady, happy chat scores low', () => {
  const lines = [];
  const pad = (n) => String(n).padStart(2, '0');
  for (let day = 0; day < 200; day++) {
    const d = new Date(2026, 0, 1 + day);
    const ds = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    lines.push(`[${ds}, 08:0${day % 10}:00] Sam: morning! how did you sleep?`);
    lines.push(`[${ds}, 08:1${day % 10}:00] Me: great thanks x`);
    lines.push(`[${ds}, 19:00:00] Me: what are we cooking tonight?`);
    lines.push(`[${ds}, 19:02:00] Sam: pasta? i'll grab stuff on the way home`);
    lines.push(`[${ds}, 23:10:00] Sam: goodnight, love you ❤️`);
    lines.push(`[${ds}, 23:11:00] Me: love you too`);
  }
  const chat = parseChatText(lines.join('\n'), 'Sam');
  const r = analyze(chat, { them: 'Sam', gender: 'f', relation: 'partner' });
  assert.ok(r.score.value < 25, `score ${r.score.value}`);
  assert.deepEqual(r.flags.red.map((f) => f.id), []);
  assert.equal(r.stories.length, 0);
});

test('i18n plurals and pronouns', () => {
  const ru = makeT('ru', 'f');
  assert.equal(ru('messagesN', { count: 21 }), '21 сообщение');
  assert.equal(ru('messagesN', { count: 24 }), '24 сообщения');
  assert.equal(ru('messagesN', { count: 11 }), '11 сообщений');
  assert.equal(ru('headline.partner'), 'Она изменяет?');
  assert.equal(ru('flags.goodnight')[0].replace('{a}', 'X'), 'Перестал{a} желать спокойной ночи'.replace('{a}', 'X'));
  assert.equal(ru.fmt(ru('flags.goodnight')[0]), 'Перестала желать спокойной ночи');
  const en = makeT('en', 'm');
  assert.equal(en('headline.crush'), 'Is he into you?');
  assert.equal(en('storiesCount', { count: 1 }), '1 time');
});
