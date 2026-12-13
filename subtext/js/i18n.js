// All user-facing text. Templates support:
//   {param}                     plain substitution
//   {he} {He} {his} {His} {him}  pronouns for the other person (gendered)
//   {a}                          Russian past-tense ending (был / была)
//   {count|one|few|many}         plural form chosen by a numeric param (EN: {count|one|many})

const ru = {
  appTagline: 'Что на самом деле в вашей переписке',
  welcomeTitle: 'Что на самом деле\nв вашей переписке?',
  welcomeSub: 'Загрузи экспорт чата из WhatsApp или Telegram — Subtext найдёт отмазки, нестыковки и красные флаги.',
  upload: 'Загрузить чат',
  demo: 'Посмотреть на примере',
  privacy: 'Анализ идёт прямо на твоём телефоне. Переписка никуда не отправляется, пока ты сам не задашь вопрос AI.',
  howTitle: 'Как выгрузить чат',
  howWa: ['Открой чат в WhatsApp и нажми на имя', '«Экспорт чата» → «Без медиафайлов»', '«Сохранить в Файлы» и выбери файл здесь'],
  howTg: 'Telegram Desktop → ⋮ → «Экспорт истории чата» → формат JSON',
  howShare: 'На Android можно сразу выбрать Subtext в меню «Поделиться».',
  errUnrecognized: 'Не получилось прочитать файл. Нужен .zip или .txt из WhatsApp либо result.json из Telegram.',
  errNoChat: 'В архиве нет файла переписки.',
  errShort: 'В чате слишком мало сообщений для анализа.',
  pickTitle: 'Кто из них — не ты?',
  pickSub: 'Не получилось понять по названию файла.',
  twoQuestions: 'Два быстрых вопроса',
  q1: 'Кто такой {name}?',
  q1sub: 'Чтобы Subtext правильно прочитал переписку.',
  girl: 'Девушка', guy: 'Парень',
  q2: 'Кто {he} тебе?',
  rel: { partner: ['Парень', 'Девушка'], crush: ['Краш', 'Краш'], ex: ['Бывший', 'Бывшая'], friend: ['Друг', 'Подруга'] },
  loading: 'Собираем ваши сообщения',
  loadingWith: 'С',
  messagesN: '{count} {count|сообщение|сообщения|сообщений}',
  reportTitle: 'Отчёт Subtext',
  youAnd: 'Ты и {name}',
  tabs: ['Отношения', 'Статистика', 'Моменты', 'Паттерны'],
  headline: {
    partner: '{He} изменяет?',
    crush: 'Ты {him} нравишься?',
    ex: '{He} всё ещё думает о тебе?',
    friend: '{He} ценит вашу дружбу?',
  },
  levels: {
    suspicion: ['Маловероятно', 'Возможно', 'Вероятно', 'Очень вероятно'],
    interest: ['Вряд ли', 'Есть шанс', 'Похоже на то', 'Определённо'],
  },
  since: 'С {month}',
  frag: {
    excuses: 'отмазок стало в {excRatio} {excRatio|раз|раза|раз} больше',
    stories: '{his} истории перестали сходиться',
    replyPace: '{he} отвечает в {latRatio} раза медленнее',
    lateNights: 'по вечерам {he} пропадает',
    defensive: 'на вопросы {he} отвечает обвинениями',
    warmth: 'нежностей стало заметно меньше',
    newName: 'в переписке появилось имя «{name}»',
    goodnight: '{he} перестал{a} желать спокойной ночи',
  },
  ifrag: {
    initiates: ['{he} часто пишет первым', '{he} редко пишет первым'],
    speed: ['{he} отвечает быстро', '{he} отвечает с большой задержкой'],
    length: ['{he} пишет развёрнуто', '{he} отвечает коротко'],
    questions: ['{he} задаёт тебе вопросы', '{he} почти не задаёт вопросов'],
    warmth: ['в сообщениях много тепла', 'в сообщениях мало тепла'],
    trend: ['{he} пишет всё чаще', '{he} пишет всё реже'],
  },
  and: ', а ',
  andPos: ', и ',
  calm: 'Ничего тревожного: {he} пишет так же, как раньше.',
  shaped: 'Что повлияло',
  bars: {
    excuses: 'Отмазки', stories: 'Истории', replyPace: 'Темп ответов', lateNights: 'Поздние ночи', defensive: 'Защита', warmth: 'Теплота',
    initiates: 'Пишет первым', speed: 'Скорость', length: 'Длина', questions: 'Вопросы', trend: 'Динамика',
  },
  seeMore: 'Подробнее',
  excusesTitle: '{His} отмазки',
  excusesCount: '{count} с {month}',
  excusesLate: '{late} из них — после 22:00.',
  excusesNone: 'Отмазок почти нет. Уже хорошо.',
  storiesTitle: 'Истории,\nкоторые не сходятся',
  storiesCount: '{count} {count|раз|раза|раз}',
  storiesNone: 'Явных нестыковок не нашлось. Спроси внизу — AI прочитает переписку целиком.',
  storyKind: { where: 'Где {he} был{a}', phone: 'Почему телефон был выключен', sleep: '«Уснул{a}»', story: 'Новая версия событий' },
  sameNight: 'В ту же ночь.',
  daysApart: 'Через {n} {n|день|дня|дней}.',
  you: 'Ты',
  flagsTitle: 'Твои флаги',
  redN: '{count} {count|красный флаг|красных флага|красных флагов}',
  yellowN: '{count} {count|жёлтый флаг|жёлтых флага|жёлтых флагов}',
  greenN: '{count} {count|зелёный флаг|зелёных флага|зелёных флагов}',
  more: '+{count} ещё',
  sheet: { red: 'Красные флаги', yellow: 'Жёлтые флаги', green: 'Зелёные флаги' },
  flags: {
    quietNights: ['Пропадает по вечерам, с 22:00 до 01:00', 'Раньше {he} писал{a} в это время в {base}% вечеров, теперь — в {recent}%.'],
    phoneDied: ['Телефон «садился» {count} {count|раз|раза|раз} с {month}', 'До этого — {base} за {baseMonths} мес.'],
    defensive: ['Защищается, когда ты спрашиваешь', '{count} {count|раз|раза|раз}, например: «{example}»'],
    newName: ['«{name}» — {count} {count|упоминание|упоминания|упоминаний}', 'Впервые — {date}, раньше это имя не встречалось.'],
    goodnight: ['Перестал{a} желать спокойной ночи', 'Раньше ~{base} раз в месяц, сейчас ~{recent}.'],
    cancels: ['Отменяет планы в тот же день', '{count} {count|раз|раза|раз} с {month}, почти всегда из-за работы.'],
    oneWord: ['Отвечает одним словом, когда спрашиваешь о {him}', '{rate}% ответов вроде: {examples}.'],
    stories: ['Меняет версии событий', '{count} {count|нестыковка|нестыковки|нестыковок} — смотри выше.'],
    lessLove: ['Стало меньше нежностей', '«Люблю», «скучаю» и сердечки — в {ratio} {ratio|раз|раза|раз} реже.'],
    excuses: ['Отмазок в {ratio} {ratio|раз|раза|раз} больше', '{count} с {month}.'],
    slower: ['Отвечает в {ratio} {ratio|раз|раза|раз} медленнее', 'Сейчас обычно через {recent}.'],
    dayNight: ['Днём отвечает за минуты, ночью — часами', 'Днём ~{day}, ночью ~{night}.'],
    initiates: ['Реже пишет первым', 'Раньше начинал{a} {base}% разговоров, теперь {recent}%.'],
    slowerMild: ['Стал{a} отвечать медленнее', 'Было ~{base}, стало ~{recent}.'],
    someExcuses: ['Иногда оправдывается', '{count} {count|отмазка|отмазки|отмазок} с {month}.'],
    cancelOnce: ['Отменял{a} планы', '{count} {count|раз|раза|раз} за последнее время.'],
    initiatesOften: ['Часто пишет первым', '{share}% разговоров начинает {he}.'],
    fastReplies: ['Отвечает быстро', 'Обычно через {recent}.'],
    warm: ['Много тепла', 'Тёплые слова в {rate} из 100 сообщений.'],
    goodnightKeeps: ['Желает спокойной ночи', '~{recent} раз в месяц.'],
    curious: ['Интересуется тобой', 'Вопросы в {rate}% сообщений.'],
  },
  noFlags: 'Пусто — и это хорошо.',
  disclaimer: 'Subtext ищет закономерности в тексте. Это не доказательство — лучший следующий шаг всегда разговор.',
  stats: {
    messages: 'Сообщения', words: 'Слова', avgWords: 'Слов в сообщении', reply: 'Время ответа (медиана)', initiates: 'Начинает разговор',
    love: 'Тёплые сообщения', media: 'Фото и видео', deleted: 'Удалено', hours: 'Активность по часам', months: 'Сообщения по месяцам',
    emojis: 'Любимые эмодзи', span: '{days} {days|день|дня|дней} переписки, из них {active} — активных',
  },
  moments: {
    first: 'Первое сообщение', firstLove: 'Первое «люблю»', busiest: 'Самый насыщенный день', longestTalk: 'Самый долгий разговор',
    lateTalk: 'Ночной разговор', silence: 'Самое долгое молчание', nameAppears: 'Впервые появляется {name}', lastGoodnight: 'Последнее «спокойной ночи» от {name}',
    busiestD: '{count} {count|сообщение|сообщения|сообщений} за день', longestTalkD: '{count} {count|сообщение|сообщения|сообщений} за {dur}',
    lateTalkD: '{count} {count|сообщение|сообщения|сообщений}, до {time}', silenceD: '{dur} тишины. Первым написал(а): {who}.',
  },
  patterns: {
    volume: 'Сообщения по месяцам', reply: 'Как быстро {he} отвечает, мин', init: 'Кто начинает разговор: {he}, %',
    goodnight: '«Спокойной ночи» от {name}, раз в месяц', love: 'Нежности на 100 {his} сообщений', nights: 'Пишет ли {he} после 22:00, % вечеров',
    shift: 'перемена', note: 'Пунктир — момент, когда переписка изменилась: {month}.',
  },
  askPlaceholder: 'Спроси о переписке',
  askChips: ['Когда всё изменилось?', 'Кто это — {name}?', 'Как {he} реагирует на вопросы?', 'Что {he} пишет про выходные?'],
  thinking: 'Читаю переписку…',
  aiOff: 'AI-сервер не подключён, поэтому отвечаю по отчёту.',
  aiHits: 'Сообщения по словам из вопроса:',
  aiNothing: 'Ничего не нашлось по этим словам.',
  aiError: 'Не удалось получить ответ. Попробуй ещё раз.',
  aiSent: 'В AI отправлено {count} {count|сообщение|сообщения|сообщений}, связанных с вопросом.',
  newChat: 'Новый чат',
  monthsGen: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  dur: { min: 'мин', h: 'ч', d: 'дн.' },
  meName: 'Ты',
};

const en = {
  appTagline: 'What your messages are really saying',
  welcomeTitle: 'What are your messages\nreally saying?',
  welcomeSub: 'Upload a WhatsApp or Telegram chat export — Subtext finds the excuses, the stories that don’t add up and the red flags.',
  upload: 'Upload a chat',
  demo: 'Try the example',
  privacy: 'The analysis runs on your phone. Your chat stays here unless you ask the AI a question.',
  howTitle: 'How to export a chat',
  howWa: ['Open the chat in WhatsApp and tap the name', '“Export chat” → “Without media”', '“Save to Files”, then pick the file here'],
  howTg: 'Telegram Desktop → ⋮ → “Export chat history” → JSON',
  howShare: 'On Android you can pick Subtext straight from the share sheet.',
  errUnrecognized: 'Couldn’t read that file. Use the .zip or .txt from WhatsApp, or result.json from Telegram.',
  errNoChat: 'There’s no chat file in that archive.',
  errShort: 'This chat is too short to analyse.',
  pickTitle: 'Which one isn’t you?',
  pickSub: 'We couldn’t tell from the file name.',
  twoQuestions: 'Two quick questions',
  q1: 'Who is {name}?',
  q1sub: 'So Subtext reads the chat the right way.',
  girl: 'A girl', guy: 'A guy',
  q2: 'Who is {he} to you?',
  rel: { partner: ['Boyfriend', 'Girlfriend'], crush: ['Crush', 'Crush'], ex: ['Ex', 'Ex'], friend: ['Friend', 'Friend'] },
  loading: 'Grabbing your messages',
  loadingWith: 'With',
  messagesN: '{count} {count|message|messages}',
  reportTitle: 'Subtext report',
  youAnd: 'You and {name}',
  tabs: ['Relationship', 'Stats', 'Moments', 'Patterns'],
  headline: { partner: 'Is {he} cheating?', crush: 'Is {he} into you?', ex: 'Is {he} still thinking about you?', friend: 'Does {he} value the friendship?' },
  levels: { suspicion: ['Unlikely', 'Possible', 'Likely', 'Very likely'], interest: ['Not really', 'Maybe', 'Looks like it', 'Definitely'] },
  since: 'Since {month}',
  frag: {
    excuses: 'the excuses went up {excRatio}×', stories: '{his} stories stopped matching', replyPace: '{he} replies {latRatio}× slower',
    lateNights: '{he} goes quiet at night', defensive: '{he} gets defensive when you ask', warmth: 'the affection dropped off',
    newName: '{name} started showing up', goodnight: '{he} stopped saying goodnight',
  },
  ifrag: {
    initiates: ['{he} often texts first', '{he} rarely texts first'], speed: ['{he} replies fast', '{he} takes ages to reply'],
    length: ['{he} writes properly', '{he} keeps it short'], questions: ['{he} asks about you', '{he} barely asks questions'],
    warmth: ['the messages are warm', 'the messages feel cold'], trend: ['{he} texts more and more', '{he} texts less and less'],
  },
  and: ', and ', andPos: ', and ',
  calm: 'Nothing alarming — {he} texts the way {he} always has.',
  shaped: 'What shaped it',
  bars: {
    excuses: 'Excuses', stories: 'Stories', replyPace: 'Reply pace', lateNights: 'Late nights', defensive: 'Defensive', warmth: 'Warmth',
    initiates: 'Texts first', speed: 'Speed', length: 'Length', questions: 'Questions', trend: 'Trend',
  },
  seeMore: 'See more',
  excusesTitle: '{His} excuses',
  excusesCount: '{count} since {month}',
  excusesLate: '{late} of them came after 10pm.',
  excusesNone: 'Hardly any excuses. That’s a good sign.',
  storiesTitle: 'Stories that\ndon’t match',
  storiesCount: '{count} {count|time|times}',
  storiesNone: 'No obvious contradictions. Ask below — the AI reads the whole chat.',
  storyKind: { where: 'Where {he} was', phone: 'Why {his} phone was off', sleep: '“Fell asleep”', story: 'A new version of events' },
  sameNight: 'The same night.',
  daysApart: '{n} {n|day|days} apart.',
  you: 'You',
  flagsTitle: 'Your flags',
  redN: '{count} {count|red flag|red flags}', yellowN: '{count} {count|yellow flag|yellow flags}', greenN: '{count} {count|green flag|green flags}',
  more: '+{count} more',
  sheet: { red: 'Red flags', yellow: 'Yellow flags', green: 'Green flags' },
  flags: {
    quietNights: ['Goes quiet most nights between 10pm and 1am', '{He} used to text then on {base}% of evenings — now {recent}%.'],
    phoneDied: ['{His} phone has “died” {count} times since {month}', 'Before that: {base} in {baseMonths} months.'],
    defensive: ['Gets defensive when you ask where {he} was', '{count} times, e.g. “{example}”'],
    newName: ['Mentions {name} {count} times', 'First appears on {date}, never before that.'],
    goodnight: ['Stopped saying goodnight', 'About {base} a month before, {recent} a month now.'],
    cancels: ['Cancels plans the same day', '{count} times since {month}, usually with a work reason.'],
    oneWord: ['Replies in one word when you ask about {his} day', '{rate}% of answers, like {examples}.'],
    stories: ['Changes {his} story', '{count} {count|contradiction|contradictions} — see above.'],
    lessLove: ['Less affection', '“Love you”, “miss you” and hearts: {ratio}× less often.'],
    excuses: ['{ratio}× more excuses', '{count} since {month}.'],
    slower: ['Replies {ratio}× slower', 'Usually after {recent} now.'],
    dayNight: ['Replies in minutes at work, hours at night', '~{day} in the day, ~{night} at night.'],
    initiates: ['Texts first less often', 'Used to start {base}% of chats, now {recent}%.'],
    slowerMild: ['Slower to reply', 'Was ~{base}, now ~{recent}.'],
    someExcuses: ['The odd excuse', '{count} since {month}.'],
    cancelOnce: ['Cancelled plans', '{count} {count|time|times} lately.'],
    initiatesOften: ['Often texts first', '{He} starts {share}% of your chats.'],
    fastReplies: ['Replies fast', 'Usually within {recent}.'],
    warm: ['Lots of warmth', 'Affection in {rate} of every 100 messages.'],
    goodnightKeeps: ['Still says goodnight', 'About {recent} times a month.'],
    curious: ['Curious about you', 'Questions in {rate}% of messages.'],
  },
  noFlags: 'Nothing here — and that’s good.',
  disclaimer: 'Subtext looks for patterns in text. It isn’t proof — the best next step is always a conversation.',
  stats: {
    messages: 'Messages', words: 'Words', avgWords: 'Words per message', reply: 'Reply time (median)', initiates: 'Starts the chat',
    love: 'Affectionate messages', media: 'Photos & videos', deleted: 'Deleted', hours: 'Activity by hour', months: 'Messages by month',
    emojis: 'Favourite emoji', span: '{days} days of messages, {active} of them active',
  },
  moments: {
    first: 'First message', firstLove: 'First “love you”', busiest: 'Busiest day', longestTalk: 'Longest conversation',
    lateTalk: 'Late-night talk', silence: 'Longest silence', nameAppears: '{name} first shows up', lastGoodnight: 'Last goodnight from {name}',
    busiestD: '{count} messages in one day', longestTalkD: '{count} messages over {dur}', lateTalkD: '{count} messages, until {time}',
    silenceD: '{dur} of silence. {who} broke it.',
  },
  patterns: {
    volume: 'Messages by month', reply: 'How fast {he} replies, min', init: 'Who starts the chat: {he}, %',
    goodnight: 'Goodnights from {name} per month', love: 'Affection per 100 of {his} messages', nights: 'Does {he} text after 10pm, % of evenings',
    shift: 'shift', note: 'The dashed line marks when things changed: {month}.',
  },
  askPlaceholder: 'Ask about your messages',
  askChips: ['When did things change?', 'Who is {name}?', 'How does {he} react when I ask questions?', 'What does {he} say about weekends?'],
  thinking: 'Reading your messages…',
  aiOff: 'The AI server isn’t connected, so this answer comes from the report.',
  aiHits: 'Messages matching your question:',
  aiNothing: 'Nothing matched those words.',
  aiError: 'Couldn’t get an answer. Try again.',
  aiSent: '{count} messages related to your question were sent to the AI.',
  newChat: 'New chat',
  monthsGen: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  dur: { min: 'min', h: 'h', d: 'd' },
  meName: 'You',
};

const DICTS = { ru, en };

export function detectLang() {
  let saved = null;
  try { saved = localStorage.getItem('subtext.lang'); } catch { /* storage unavailable */ }
  if (saved && DICTS[saved]) return saved;
  return (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

function pluralRu(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export function makeT(lang, gender = 'm') {
  const D = DICTS[lang] || en;
  const pro = lang === 'ru'
    ? (gender === 'f' ? { he: 'она', his: 'её', him: 'ей', a: 'а' } : { he: 'он', his: 'его', him: 'ему', a: '' })
    : (gender === 'f' ? { he: 'she', his: 'her', him: 'her', a: '' } : { he: 'he', his: 'his', him: 'him', a: '' });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function fmt(str, p = {}) {
    return str.replace(/\{(\w+)((?:\|[^|}]*)+)?\}/g, (m, key, forms) => {
      if (forms) {
        const n = Number(p[key]);
        const f = forms.slice(1).split('|');
        if (lang === 'ru') return pluralRu(n, f[0], f[1], f[2] ?? f[1]);
        return n === 1 ? f[0] : f[1] ?? f[0];
      }
      if (key in p) return String(p[key]);
      if (key in pro) return pro[key];
      const low = key.toLowerCase();
      if (low in pro && key[0] === key[0].toUpperCase()) return cap(pro[low]);
      return m;
    });
  }
  function t(path, p) {
    const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), D);
    if (typeof v === 'string') return fmt(v, p);
    return v;
  }
  t.fmt = fmt;
  t.lang = lang;
  t.cap = cap;
  t.month = (ts) => D.monthsGen[new Date(ts).getMonth()];
  t.date = (ts, withTime) => new Date(ts).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB',
    { day: 'numeric', month: 'short', year: new Date(ts).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
  t.weekdayDate = (ts) => new Date(ts).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB',
    { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  t.time = (ts) => new Date(ts).toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  t.dur = (ms) => {
    if (!Number.isFinite(ms)) return '—';
    const min = Math.round(ms / 6e4);
    if (min < 60) return `${Math.max(min, 1)} ${D.dur.min}`;
    const h = Math.floor(min / 60), mm = min % 60;
    if (h < 48) return mm && h < 10 ? `${h} ${D.dur.h} ${mm} ${D.dur.min}` : `${h} ${D.dur.h}`;
    return `${Math.round(h / 24)} ${D.dur.d}`;
  };
  t.num = (n) => Math.round(n).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB');
  return t;
}
