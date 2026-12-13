// Phrase lists (EN + RU) used by the analyzer. Each entry is a regex source;
// `*` at the end of a word means "any word ending" (handy for Russian).

function build(list) {
  const src = list
    .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+').replace(/\\\*|\*/g, '\\p{L}*'))
    .join('|');
  return new RegExp('(?<![\\p{L}])(?:' + src + ')(?![\\p{L}])', 'iu');
}

export const EXCUSE = build([
  // EN
  'working late', 'work late', 'stuck at work', 'late at work', 'work thing', 'just a work thing', 'work stuff',
  'phone died', 'my phone died', 'phone was dead', 'battery died', 'no battery', 'low battery', 'no signal', 'had no signal',
  'fell asleep', 'i fell asleep', 'passed out', 'dozed off', 'was asleep',
  'only just seen', 'just seen this', "didn't see your message", 'didnt see your message', 'missed your call',
  'been busy', 'was busy', 'so busy', 'crazy busy', 'swamped', 'something came up', 'last minute',
  'with the lads', 'with the boys', 'with the guys', 'with the girls',
  'traffic', 'train was', 'got held up',
  // RU
  'задерж* на работе', 'задержусь', 'задержался', 'задержалась', 'на работе завал*', 'завал на работе', 'по работе',
  'рабочие дела', 'работа была', 'аврал', 'на созвоне',
  'сел телефон', 'телефон сел', 'разрядил*', 'батарея села', 'не было связи', 'нет связи', 'не ловил*', 'без связи',
  'уснул', 'уснула', 'заснул', 'заснула', 'вырубил*', 'отрубил*', 'спал', 'спала',
  'не видел* сообщени*', 'не видел* твоё', 'не видел* твое', 'только увидел*', 'только сейчас увидел*', 'не заметил*', 'не слышал* звонок',
  'был занят', 'была занята', 'занят был', 'закрутил*', 'замотал*', 'дела были', 'не до телефона',
  'с пацанами', 'с ребятами', 'с парнями', 'с девчонками', 'с подругами',
  'пробк*', 'электричк*',
]);

export const PHONE = build([
  'phone died', 'phone was dead', 'battery died', 'no battery', 'low battery', 'phone was off', 'no signal',
  'сел телефон', 'телефон сел', 'разрядил*', 'батарея села', 'телефон был выключен', 'выключил* телефон', 'не было связи', 'без связи',
]);

export const SLEEP_CLAIM = build([
  'fell asleep', 'was asleep', 'went to bed early', 'passed out', 'dozed off',
  'уснул', 'уснула', 'заснул', 'заснула', 'вырубил*', 'рано лег', 'рано легла', 'спал уже', 'спала уже',
]);

export const CANCEL = build([
  "can't make it", 'cant make it', "won't make it", 'wont make it', 'rain check', 'have to cancel', 'need to cancel',
  'cancel tonight', 'not tonight', 'can we do another', 'can we not do this tonight', 'reschedule', 'something came up',
  'не получится', 'не смогу', 'не успеваю', 'перенес*', 'отменя*', 'давай в другой раз', 'давай завтра', 'сегодня никак',
]);

export const DEFENSIVE = build([
  'overthinking', 'paranoid', "you're crazy", 'youre crazy', 'crazy', 'jealous', 'insecure', 'why are you asking',
  'stop interrogating', 'interrogat*', 'always do this', 'trust me', "don't start", 'dont start', 'not this again',
  'drama', 'chill', 'calm down', 'relax',
  'накручиваешь', 'накрутила', 'паранои*', 'ревнуешь', 'ревнивая', 'ревнивый', 'опять начинаешь', 'не начинай',
  'выносишь мозг', 'истери*', 'допрос*', 'сколько можно', 'ты придумываешь', 'успокойся', 'не выдумывай', 'доверяй',
]);

export const CHALLENGE = build([
  'you said', 'but you said', 'thought you said', 'you told me', 'you were online', 'you were active', 'saw you online',
  'online at', 'you were on whatsapp', "that's not what you", 'thats not what you', 'that’s not what you',
  'ты же говорил*', 'ты говорил*', 'ты сказал*', 'ты же писал*', 'ты был* в сети', 'был* онлайн', 'видела тебя в сети',
  'видел тебя в сети', 'ты же был*', 'а как же',
]);

export const LOVE = build([
  'love you', 'love u', 'luv u', 'miss you', 'miss u', 'babe', 'baby', 'sweetheart', 'darling', 'my love', 'gorgeous',
  'xx', 'xxx',
  'люблю', 'любимая', 'любимый', 'любимка', 'скучаю', 'соскучил*', 'целую', 'обнимаю', 'зайка', 'солнышко', 'котик',
  'малыш', 'родная', 'родной', 'милая', 'милый',
]);

export const HEART = /(?:❤️|❤|😘|😍|🥰|💕|💖|💗|💓|💞|😻|♥️|♥)/u;

export const GOODNIGHT = build([
  'good night', 'goodnight', 'night night', 'nighty night', 'nite', 'gn', 'sweet dreams', 'sleep well', 'sleep tight',
  'спокойной ночи', 'спокойной', 'сладких снов', 'добрых снов', 'спокойки', 'споки', 'доброй ночи',
]);

export const QUESTION_TO_THEM = /\?\s*$/;

export const ALIBI = /(?<![\p{L}])(?:was at|i'm at|im at|at|with|staying at|у|с|со|у\s+)\s+([A-ZА-ЯЁ][\p{L}]{2,})(?:'s)?/u;
export const NOT_SEEN = /(?<![\p{L}])(?:haven'?t seen|havent seen|not seen|didn'?t see|не видел[аи]?(?:сь)?(?:\s+с[о]?)?|не виделся\s+с|давно не видел[аи]?)\s+([A-ZА-ЯЁ][\p{L}]{2,})/iu;

// Capitalised words that are not people.
export const NAME_STOP = new Set(`
I Im I'm Ill I'll Id I'd Ive I've Ok Okay OK Lol Lmao Omg Haha Hahaha Yes No Yeah Yep Nope Hey Hi Hello Thanks Thank Sorry Please
The A An And But Or So If Then When What Where Why Who How Is It Its It's That This These Those There Here We You Your He She They
My Me Our Us Just Not Also Too Very Well Oh Ah Wow Cool Nice Good Great Fine Sure Maybe Love Miss Babe Baby
Monday Tuesday Wednesday Thursday Friday Saturday Sunday Mon Tue Wed Thu Fri Sat Sun Today Tomorrow Tonight Yesterday
January February March April May June July August September October November December Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec
Christmas Easter God Jesus Netflix Uber Instagram Insta Whatsapp WhatsApp Google Facebook Tiktok TikTok Amazon Spotify Youtube YouTube
London Tesco Starbucks Mcdonalds McDonalds Costa Pret Lidl Aldi Asda English Friday's Saturday's Sunday's Media Missed Messages
Ага Ок Окей Да Нет Ну Привет Пока Спасибо Пожалуйста Извини Прости Хорошо Ладно Давай Слушай Кстати Блин Короче Вообще Просто Только
Я Ты Он Она Мы Вы Они Мой Моя Твой Твоя Это Эта Этот Там Тут Здесь Сейчас Потом Сегодня Завтра Вчера Утром Вечером Ночью
Как Когда Где Что Кто Почему Зачем Если Но А И Или Так Уже Еще Ещё Тоже Очень Все Всё Вот Надо Можно Нужно Будет Было Была Был
Понедельник Вторник Среда Среду Четверг Пятница Пятницу Суббота Субботу Воскресенье Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь
Любимая Любимый Люблю Скучаю Целую Малыш Зайка Солнышко Котик Милая Милый Родная Родной Доброе Спокойной Сладких Москва Москве Питер Питере
Яндекс Такси Телеграм Инста Ватсап Вотсап Гугл Ютуб Озон Вайлдберриз Новый Год Господи Боже Хаха Ахах Ахаха Ахахах Хахах Лол Ммм Эх Ох
`.split(/\s+/).filter(Boolean));
