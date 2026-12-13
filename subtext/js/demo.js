// Generates a believable demo chat (WhatsApp iOS export format) so the app can
// be tried without exporting anything. Deterministic: same output every time.

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const L = {
  en: {
    me: 'Emma', them: 'Jake ❤️', friend: 'Tom', other: 'Sophie',
    morningHim: ['morning babe ☀️', 'morning gorgeous', 'good morning ❤️ sleep ok?', 'morninggg', 'up already? x'],
    morningMe: ['morning ❤️', 'morning! barely awake lol', 'morning babe x', 'just got to the station', 'stuck on the district line, home soon'],
    smallHim: ['how was the checkup?', 'what are you having for lunch', 'boss is in a mood today', 'grab some ice cream on the way if you want',
      'are you going to make it back before the match starts?', 'you are an angel', 'told you so haha', 'what time are you finishing',
      'saw a dog that looked exactly like Biscuit', 'thinking about you x', 'cant wait to see you tonight', 'so proud of you honestly',
      'shall we get thai later', 'just finished the gym', 'that meme killed me 😂', 'drive safe xx'],
    smallMe: ['no rush, put the curry on simmer', 'dentist ran over, heading to car now', 'all good, just need to floss more apparently',
      'traffic on the m4 is crawl, see you at 7', 'save me a plate', 'did you call your mum back?', 'what do you fancy for dinner',
      'omg the new episode is out', 'can you pick up milk', 'are you on your way back?', 'haha stop', 'lol yes', 'love that',
      'how was your day?', 'what are you up to tonight?', 'are you coming over later?'],
    longHim: ['honestly such a long day, meeting after meeting but we finally signed the client', 'yeah it was really good, we went to that new place by the canal, you would love it',
      'mum says hi btw, she wants us over for sunday lunch', 'cant stop thinking about the weekend, we should book somewhere'],
    gnHim: ['goodnight babe ❤️ love you', 'night night, love you xx', 'sleep well gorgeous ❤️', 'goodnight, miss you already', 'night babe x love you'],
    gnMe: ['night ❤️ love you', 'goodnight x', 'love you, sleep tight'],
    loveHim: ['love you', 'miss you ❤️', 'love you babe', '😘'],
    excuseRecent: ['working late again, don\'t wait up', 'sorry phone died', 'fell asleep, only just seen this', 'it was just a work thing',
      'stuck at work, call you tomorrow', 'been so busy today sorry', 'sorry was busy', 'phone was dead all afternoon'],
    excuseBase: ['stuck in traffic, 10 mins late'],
    defensive: ["you're overthinking it", 'why are you asking me that', 'you\'re being paranoid', 'can we not do this tonight', 'not this again'],
    cancel: ["can't make it tonight, something came up", 'have to cancel dinner, work stuff', 'rain check on tomorrow?', "won't make it saturday sorry"],
    oneWord: ['fine', 'nothing', 'just tired', 'yeah', 'ok'],
    askNight: ['how was your night?', 'what did you get up to?', 'where were you tonight?', 'how was work?'],
    sophie: ['Sophie from work says hi lol', 'Sophie is covering for me friday', 'had lunch with Sophie and the team', 'Sophie sent me the funniest video',
      'Sophie thinks the client will sign', 'stayed late with Sophie to finish the deck', 'Sophie has the same trainers as you haha'],
    stories: [
      { d: [2026, 10, 3, 23, 52], h: 'just got home, was at Tom\'s all night', next: [[2026, 10, 5, 8, 15, 'me', 'is Tom coming on Friday?'], [2026, 10, 5, 11, 40, 'them', 'haven\'t seen Tom in weeks, think he\'s away']] },
      { d: [2026, 9, 19, 9, 2], h: 'sorry phone died', next: [[2026, 9, 19, 9, 5, 'me', 'you were online at midnight'], [2026, 9, 19, 9, 41, 'them', 'i was up late on a call with the lads']] },
      { d: [2026, 9, 29, 7, 58], h: 'fell asleep, only just seen this', next: [[2026, 9, 29, 8, 1, 'me', 'but you said you were out with Sophie\'s team?'], [2026, 9, 29, 9, 30, 'them', 'we went for one drink then i went home and crashed']] },
    ],
  },
  ru: {
    me: 'Аня', them: 'Макс ❤️', friend: 'Тома', other: 'Соня',
    morningHim: ['доброе утро, зай ☀️', 'доброе утро, солнышко', 'доброе ❤️ как спалось?', 'утречкооо', 'уже проснулась? целую'],
    morningMe: ['доброе ❤️', 'доброе! еле глаза открыла', 'утро, любимый', 'еду в метро', 'застряла на кольцевой, скоро буду'],
    smallHim: ['как сходила к врачу?', 'что на обед?', 'шеф сегодня не в духе', 'возьми мороженое по дороге, если хочешь',
      'успеешь до начала матча?', 'ты лучшая', 'я же говорил хаха', 'во сколько заканчиваешь?', 'видел собаку прямо как Бублик',
      'думаю о тебе', 'жду вечера', 'горжусь тобой, правда', 'может закажем суши?', 'только из зала', 'этот мем 😂', 'аккуратнее на дороге'],
    smallMe: ['не спеши, я поставила плов', 'у врача задержали, иду к машине', 'всё норм, сказали чаще пользоваться ниткой',
      'на мкаде всё стоит, буду к семи', 'оставь мне покушать', 'маме перезвонил?', 'что хочешь на ужин?', 'вышла новая серия!!',
      'купишь молоко?', 'ты уже едешь?', 'ахах перестань', 'ахах да', 'обожаю', 'как день прошёл?', 'что делаешь вечером?', 'приедешь сегодня?'],
    longHim: ['честно, бесконечный день, совещание за совещанием, но клиента мы всё-таки подписали', 'да, было классно, сходили в то новое место у набережной, тебе бы понравилось',
      'мама передаёт привет, зовёт нас в воскресенье на обед', 'не могу перестать думать про выходные, давай что-нибудь забронируем'],
    gnHim: ['спокойной ночи, зай ❤️ люблю', 'сладких снов, люблю тебя', 'спокойной, солнышко ❤️', 'спокойной ночи, уже скучаю', 'спокойной ночи, целую'],
    gnMe: ['спокойной ❤️ люблю', 'спокойной ночи', 'люблю, сладких снов'],
    loveHim: ['люблю тебя', 'скучаю ❤️', 'люблю', '😘'],
    excuseRecent: ['опять задержусь на работе, не жди', 'прости, сел телефон', 'уснул, только увидел', 'да это просто по работе было',
      'завал на работе, наберу завтра', 'весь день был занят, прости', 'был занят', 'телефон разрядился ещё днём'],
    excuseBase: ['стою в пробке, опоздаю минут на 10'],
    defensive: ['ты накручиваешь', 'зачем ты это спрашиваешь', 'ты параноишь', 'давай не сегодня', 'опять начинаешь'],
    cancel: ['сегодня не получится, кое-что случилось', 'ужин отменяется, рабочие дела', 'давай в другой раз?', 'в субботу не смогу, прости'],
    oneWord: ['нормально', 'ничего', 'устал', 'да', 'ок'],
    askNight: ['как вечер прошёл?', 'чем занимался?', 'где ты был сегодня?', 'как работа?'],
    sophie: ['Соня с работы передаёт привет', 'Соня подменит меня в пятницу', 'обедал с Соней и командой', 'Соня скинула смешное видео',
      'Соня думает, клиент подпишет', 'задержался с Соней, доделывали презу', 'у Сони такие же кроссы как у тебя ахах'],
    stories: [
      { d: [2026, 10, 3, 23, 52], h: 'только пришёл домой, был у Тома всю ночь', next: [[2026, 10, 5, 8, 15, 'me', 'Том придёт в пятницу?'], [2026, 10, 5, 11, 40, 'them', 'не видел Тома уже несколько недель, он вроде уехал']] },
      { d: [2026, 9, 19, 9, 2], h: 'прости, сел телефон', next: [[2026, 9, 19, 9, 5, 'me', 'ты был в сети в полночь'], [2026, 9, 19, 9, 41, 'them', 'я допоздна созванивался с пацанами']] },
      { d: [2026, 9, 29, 7, 58], h: 'уснул, только увидел', next: [[2026, 9, 29, 8, 1, 'me', 'ты же говорил, что вы с командой Сони в баре?'], [2026, 9, 29, 9, 30, 'them', 'выпили по одной и я поехал домой и вырубился']] },
    ],
  },
};

const pad = (n) => String(n).padStart(2, '0');
function stamp(t) {
  const d = new Date(t);
  return `[${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]`;
}

export function demoChat(lang = 'en') {
  const T = L[lang] || L.en;
  const r = rng(42);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const chance = (p) => r() < p;
  const out = []; // { t, who, text }
  const say = (t, who, text) => out.push({ t, who, text });
  const MIN = 6e4;
  const lat = (lo, hi) => (lo + (hi - lo) * r() * r()) * MIN;

  const start = new Date(2026, 1, 16).getTime();
  const turn = new Date(2026, 7, 1).getTime();
  const sophieFrom = new Date(2026, 6, 14).getTime();
  const end = new Date(2026, 9, 13).getTime();

  for (let day = start; day <= end; day += 864e5) {
    const recent = day >= turn;
    const d0 = new Date(day);
    const at = (h, m) => new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), h, m, Math.floor(r() * 60)).getTime();
    const hisLat = (night) => (recent ? (night ? lat(25, 200) : lat(2, 25)) : lat(0.3, 6));
    const myLat = () => lat(0.3, 8);

    // morning
    if (chance(recent ? 0.6 : 0.85)) {
      let t = at(7, 20 + Math.floor(r() * 50));
      const himFirst = chance(recent ? 0.3 : 0.55);
      if (himFirst) { say(t, 'them', pick(T.morningHim)); t += myLat(); say(t, 'me', pick(T.morningMe)); }
      else { say(t, 'me', pick(T.morningMe)); t += hisLat(false); say(t, 'them', pick(T.morningHim)); }
    }
    // midday
    if (chance(0.7)) {
      let t = at(12 + Math.floor(r() * 3), Math.floor(r() * 60));
      const n = 3 + Math.floor(r() * 6);
      let who = chance(recent ? 0.3 : 0.5) ? 'them' : 'me';
      for (let i = 0; i < n; i++) {
        say(t, who, who === 'them' ? (chance(0.12) && !recent ? pick(T.longHim) : pick(T.smallHim)) : pick(T.smallMe));
        who = who === 'them' ? 'me' : 'them';
        t += who === 'them' ? hisLat(false) : myLat();
      }
    }
    if (day >= sophieFrom && chance(0.26)) say(at(15, Math.floor(r() * 59)), 'them', pick(T.sophie));
    // evening
    let t = at(18 + Math.floor(r() * 2), Math.floor(r() * 60));
    const stopHour = recent ? 21 + r() * 0.8 : 23 + r() * 0.9;
    let who = chance(recent ? 0.25 : 0.5) ? 'them' : 'me';
    let lastHim = t;
    while (new Date(t).getHours() + new Date(t).getMinutes() / 60 < stopHour) {
      if (who === 'me' && chance(0.1)) {
        say(t, 'me', pick(T.askNight));
        t += hisLat(false);
        say(t, 'them', recent && chance(0.7) ? pick(T.oneWord) : pick(T.longHim));
        lastHim = t; t += myLat(); who = 'me';
        continue;
      }
      if (who === 'them') {
        if (!recent && chance(0.08)) say(t, 'them', pick(T.loveHim));
        else say(t, 'them', pick(T.smallHim));
        lastHim = t;
      } else say(t, 'me', pick(T.smallMe));
      who = who === 'them' ? 'me' : 'them';
      t += who === 'them' ? hisLat(false) : myLat();
    }
    if (!recent) {
      if (chance(0.88)) { say(t, 'them', pick(T.gnHim)); t += myLat(); say(t, 'me', pick(T.gnMe)); }
      if (chance(0.03)) say(at(18, 40), 'them', pick(T.excuseBase));
    } else {
      // he goes quiet; she says goodnight into the void, he answers in the morning with an excuse
      t = Math.max(t, lastHim) + lat(5, 40);
      say(t, 'me', pick(T.gnMe));
      if (chance(0.09)) say(t + hisLat(true), 'them', pick(T.gnHim));
      const k = Math.round((day - turn) / 864e5);
      if (k % 9 === 3) say(at(9, 5 + Math.floor(r() * 40)), 'them', chance(0.5) ? T.excuseRecent[1] : T.excuseRecent[7]);
      if (chance(0.3)) say(chance(0.65) ? at(22, 10 + Math.floor(r() * 45)) : at(8, 30 + Math.floor(r() * 25)), 'them', pick(T.excuseRecent));
      if (k % 12 === 5) say(at(17, Math.floor(r() * 50)), 'them', pick(T.cancel));
      if (k % 13 === 7) { const q = at(21, 30); say(q, 'me', pick(T.askNight)); say(q + hisLat(true), 'them', pick(T.defensive)); }
    }
  }

  // scripted stories
  for (const s of T.stories) {
    const [y, mo, d, h, mi] = s.d;
    say(new Date(y, mo - 1, d, h, mi).getTime(), 'them', s.h);
    for (const [ny, nmo, nd, nh, nmi, who, text] of s.next) say(new Date(ny, nmo - 1, nd, nh, nmi).getTime(), who, text);
  }

  out.sort((a, b) => a.t - b.t);
  const lines = [`${stamp(start - 6e5)} ${T.them}: ‎Messages and calls are end-to-end encrypted.`];
  for (const m of out) lines.push(`${stamp(m.t)} ${m.who === 'them' ? T.them : T.me}: ${m.text}`);
  return { text: lines.join('\n'), title: T.them, filename: `WhatsApp Chat - ${T.them}.zip` };
}
