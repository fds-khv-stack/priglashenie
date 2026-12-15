'use strict';
/* Конструктор приглашения: форма → ссылка. Данные живут в самой ссылке (#d=base64url(JSON)).
   Превью открывается с &preview&skip — без PIN, без вступления, ответы не отправляются. */

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const DRAFT = 'invite-template-draft-v1';

/* ---------- значения по умолчанию (зеркало js/config.js) ---------- */
const AFTER_OPTS = [
  { e: '🍷', t: 'Вино', next: 0 },
  { e: '🥂', t: 'Шампанское', next: 0 },
  { e: '💨', t: 'Кальян', next: 0 },
  { e: '💆', t: 'Массаж', next: 0 },
  { e: '🎬', t: 'Кино', next: 0 },
  { e: '📺', t: 'Сериал', next: 0 }
];
const toLines = (arr) => arr.map((o) => (o.e ? o.e + ' ' : '') + o.t + (o.next ? ' → ' + o.next : '')).join('\n');

const DEFAULT = {
  guestName: '', senderName: '', pin: '0000',
  brandName: '', brandUrl: '',
  theme: 'coral', font: 'geo', petals: true,
  introLead: 'Тут кое-что для тебя.<br>Только не спеши — сначала согрей.',
  introGlyph: '❤', introTaps: '3',
  introHints: ['Нажми три раза на сердечко', 'Ещё два раза…', 'Ещё один раз…'],
  introCats: true,
  qText: '{name}, пойдёшь со мной на свидание?',
  qPhoto: '', qYes: 'Да! 😍', qNo: 'Нет', noMode: 'runaway',
  qNoReplies: ['Неа', 'Не хочу', 'Не пойду', 'Точно нет', 'Ни за что', 'Не сегодня',
               'Я пас', 'Нетушки', 'Мимо', 'Отказываюсь'],
  steps: [
    { title: 'Как проведём вечер?', sub: 'Выбери — подстроюсь.', icon: '', multi: false, next: 0,
      options: [{ e: '🍽', t: 'Ужинаем в кафе', next: 3 }, { e: '🏠', t: 'Ужинаем дома', next: 2 }],
      ownOn: false, ownT: '', ownP: '', img: '', img2: '' },
    { title: 'Какие пожелания на ужин?', sub: 'Можно несколько — соберу стол.', icon: '', multi: true, next: 4,
      options: [{ e: '🍕', t: 'Пицца', next: 0 }, { e: '🍣', t: 'Роллы', next: 0 },
                { e: '🥗', t: 'Салаты', next: 0 }, { e: '🧀', t: 'Лёгкая закуска', next: 0 }],
      ownOn: true, ownT: 'Твой вариант', ownP: 'Что закажем?', img: '', img2: '' },
    { title: 'Что выберешь после ужина?', sub: 'Можно несколько.', icon: '', multi: true, next: 5,
      options: clone(AFTER_OPTS),
      ownOn: true, ownT: 'Твой вариант', ownP: 'Что бы ты выбрал(а)?', img: '', img2: '' },
    { title: 'Что выберешь после ужина?', sub: 'Можно несколько.', icon: '', multi: true, next: 5,
      options: clone(AFTER_OPTS),
      ownOn: true, ownT: 'Твой вариант', ownP: 'Что бы ты выбрал(а)?', img: '', img2: '' },
    { title: 'Утро субботы. Завтрак?', sub: 'Можно всё сразу.', icon: '🥞', multi: true, next: 'final',
      options: [{ e: '☕', t: 'Кофе', next: 0 }, { e: '🤗', t: 'Обнимашки', next: 0 },
                { e: '📺', t: 'Сериальчик', next: 0 }, { e: '🎬', t: 'Киношка', next: 0 },
                { e: '🥪', t: 'Бутерброды', next: 0 }, { e: '🥞', t: 'Блинчики с мёдом', next: 0 }],
      ownOn: true, ownT: 'Твой вариант', ownP: 'Что бы ты хотел(а) на завтрак?',
      img: 'img/saturday.webp', img2: 'img/saturday2.webp' }
  ],
  finalEmoji: '🎉', finalTitle: 'Ура! Это свидание 💛',
  finalVideo: 'video/ura.mp4', finalPoster: 'video/ura-poster.jpg',
  finalEnvelope: 'тут ещё кое-что для тебя', finalSecret: 'Спасибо, что ты есть ❤️', finalCats: true,
  channel: 'none', email: '', tgToken: '', tgChat: '', maxToken: '', maxUser: ''
};

/* ---------- готовые сценарии ---------- */
const PRESETS = {
  date: () => ({
    qText: DEFAULT.qText,
    finalEmoji: '🎉', finalTitle: 'Ура! Это свидание 💛',
    finalVideo: 'video/ura.mp4', finalPoster: 'video/ura-poster.jpg',
    finalSecret: DEFAULT.finalSecret,
    steps: clone(DEFAULT.steps)
  }),
  bday: () => ({
    qText: '{name}, придёшь ко мне на день рождения?',
    finalEmoji: '🎂', finalTitle: 'Жду тебя на празднике!',
    finalVideo: '', finalPoster: '', finalSecret: 'Ты — лучший подарок ❤️',
    steps: [
      { title: 'Когда тебе удобнее?', sub: 'Выбери день — подстроюсь.', icon: '📅', multi: false, next: 2,
        options: [{ e: '🎉', t: 'Пятница, вечер', next: 0 }, { e: '🎈', t: 'Суббота, днём', next: 0 },
                  { e: '🥂', t: 'Суббота, вечером', next: 0 }],
        ownOn: false, ownT: '', ownP: '', img: '', img2: '' },
      { title: 'Что возьмёшь с собой?', sub: 'Только себя — обязательно 😄', icon: '🎁', multi: true, next: 3,
        options: [{ e: '🎁', t: 'Подарок (себя)', next: 0 }, { e: '🍰', t: 'Торт', next: 0 },
                  { e: '🥤', t: 'Напитки', next: 0 }, { e: '🎵', t: 'Плейлист', next: 0 }],
        ownOn: true, ownT: 'Свой вариант', ownP: 'Что принесёшь?', img: '', img2: '' },
      { title: 'Во что сыграем?', sub: 'Выбирай — подготовлю.', icon: '🎲', multi: true, next: 'final',
        options: [{ e: '🎲', t: 'Настолки', next: 0 }, { e: '🎤', t: 'Караоке', next: 0 },
                  { e: '🕺', t: 'Танцы', next: 0 }, { e: '📸', t: 'Фотки', next: 0 }],
        ownOn: true, ownT: 'Свой вариант', ownP: 'Твоя идея?', img: '', img2: '' }
    ]
  }),
  anniv: () => ({
    qText: '{name}, отметим нашу годовщину вместе?',
    finalEmoji: '💞', finalTitle: 'С годовщиной нас!',
    finalVideo: '', finalPoster: '', finalSecret: 'Спасибо, что ты рядом ❤️',
    steps: [
      { title: 'Куда пойдём?', sub: 'Выбери — забронирую.', icon: '🍽', multi: false, next: 2,
        options: [{ e: '🍽', t: 'Уютный ресторан', next: 0 }, { e: '🏠', t: 'Ужин дома при свечах', next: 0 },
                  { e: '🌃', t: 'Прогулка и кофе', next: 0 }],
        ownOn: false, ownT: '', ownP: '', img: '', img2: '' },
      { title: 'Что добавим к вечеру?', sub: 'Можно несколько.', icon: '✨', multi: true, next: 3,
        options: [{ e: '🍷', t: 'Вино', next: 0 }, { e: '💐', t: 'Цветы', next: 0 },
                  { e: '🎬', t: 'Любимый фильм', next: 0 }, { e: '🎁', t: 'Сюрприз', next: 0 }],
        ownOn: true, ownT: 'Свой вариант', ownP: 'Что добавим?', img: '', img2: '' },
      { title: 'Утро?', sub: 'Как начнём день?', icon: '🥞', multi: true, next: 'final',
        options: [{ e: '🥞', t: 'Завтрак в постель', next: 0 }, { e: '☕', t: 'Кофе на балконе', next: 0 },
                  { e: '🤗', t: 'Ещё поспать', next: 0 }],
        ownOn: true, ownT: 'Свой вариант', ownP: 'Твоя идея?', img: '', img2: '' }
    ]
  })
};

/* ---------- состояние ---------- */
function loadDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { return null; }
}
function saveDraft() {
  try { localStorage.setItem(DRAFT, JSON.stringify(state)); } catch (e) {}
}
let state = Object.assign({}, clone(DEFAULT), loadDraft() || {});
if (!Array.isArray(state.steps)) state.steps = clone(DEFAULT.steps);

/* ---------- парсинг строк «🍷 Вино → 2» ---------- */
function parseOpts(text) {
  return String(text || '').split('\n').map((s) => s.trim()).filter(Boolean).map((line) => {
    let next = 0;
    const parts = line.split(/\s*(?:→|->|=>)\s*/);
    const m = parts[1] && String(parts[1]).trim().match(/^(\d+)$/);
    if (m) next = parseInt(m[1], 10);
    const main = parts[0].trim();
    const mm = main.match(/^([^\p{L}\p{N}]+)\s*(.+)$/u);
    return mm ? { e: mm[1].trim(), t: mm[2].trim(), next } : { e: '💛', t: main, next };
  });
}
function splitLines(text) {
  return String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);
}

/* ---------- ссылка ---------- */
function b64urlBytes(bytes) {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64url(json) {
  return b64urlBytes(new TextEncoder().encode(json));
}
/* сжимаем deflate-raw (#z=…), если браузер умеет CompressionStream */
async function encodeHash() {
  const json = JSON.stringify(payload());
  if (typeof CompressionStream === 'undefined') return 'd=' + b64url(json);
  try {
    const cs = new CompressionStream('deflate-raw');
    const buf = await new Response(new Blob([json]).stream().pipeThrough(cs)).arrayBuffer();
    return 'z=' + b64urlBytes(new Uint8Array(buf));
  } catch (e) {
    return 'd=' + b64url(json);
  }
}
function shape(s) {
  const n = s.steps.length;
  const mapNext = (v, i) => {
    if (v === 'final') return 'final';
    const k = parseInt(v, 10);
    if (k >= 1 && k <= n) return 's' + k;
    return i + 1 < n ? 's' + (i + 2) : 'final';
  };
  const steps = s.steps.map((st, i) => {
    const out = {
      id: 's' + (i + 1),
      title: st.title || '',
      sub: st.sub || '',
      multi: !!st.multi,
      next: mapNext(st.next, i),
      options: (st.options || []).map((o, j) => {
        const x = { id: 'o' + (j + 1), t: o.t, e: o.e || '💛' };
        if (o.next) x.next = mapNext(o.next, i);
        return x;
      })
    };
    if (st.ownOn) out.own = { t: st.ownT || 'Твой вариант', e: '✨', placeholder: st.ownP || 'Твой вариант' };
    if (st.icon) out.icon = st.icon;
    if (st.img) out.image = st.img;
    if (st.img2) out.image2 = st.img2;
    return out;
  });
  return {
    guestName: String(s.guestName || '').trim(),
    senderName: String(s.senderName || '').trim(),
    pin: String(s.pin || '').trim(),
    brand: { name: String(s.brandName || '').trim(), url: String(s.brandUrl || '').trim() },
    theme: s.theme, font: s.font, petals: !!s.petals,
    intro: {
      lead: s.introLead, glyph: s.introGlyph || '❤',
      taps: Math.max(0, parseInt(s.introTaps, 10) || 0),
      hints: s.introHints, cats: !!s.introCats
    },
    question: {
      text: s.qText, photo: String(s.qPhoto || '').trim(), yes: s.qYes, no: s.qNo,
      noMode: s.noMode, noReplies: s.qNoReplies
    },
    steps,
    final: {
      emoji: s.finalEmoji, title: s.finalTitle,
      video: String(s.finalVideo || '').trim(), videoPoster: String(s.finalPoster || '').trim(),
      envelope: s.finalEnvelope, secret: s.finalSecret, cats: !!s.finalCats
    },
    delivery: {
      channel: s.channel,
      email: String(s.email || '').trim(),
      tg: { token: String(s.tgToken || '').trim(), chat: String(s.tgChat || '').trim() },
      max: { token: String(s.maxToken || '').trim(), userId: String(s.maxUser || '').trim() }
    }
  };
}
/* в ссылку — только отличия от значений по умолчанию */
function payload() {
  const full = shape(state), base = shape(DEFAULT), out = { v: 3 };
  Object.keys(full).forEach((k) => {
    if (JSON.stringify(full[k]) !== JSON.stringify(base[k])) out[k] = full[k];
  });
  return out;
}
function baseDir() {
  return location.href.replace(/constructor\.html.*$/, '');
}
let curLink = '';

/* ---------- темы ---------- */
function renderThemes() {
  const box = $('themeCards');
  box.innerHTML = '';
  Object.keys(window.VIBES).forEach((key) => {
    const v = window.VIBES[key];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-card' + (state.theme === key ? ' sel' : '');
    b.style.setProperty('--tg', v.grad);
    b.innerHTML = '<span class="sw"></span><b>' + v.label + '</b>';
    b.addEventListener('click', () => {
      state.theme = key;
      renderThemes();
      applyPageVibe();
      update();
    });
    box.appendChild(b);
  });
}
function applyPageVibe() {
  const v = window.VIBES[state.theme] || window.VIBES.coral;
  document.body.style.background = v.grad;
}

/* ---------- редактор шагов ---------- */
function nextOptionsHtml(val) {
  const n = state.steps.length;
  let h = '<option value="">Следующий шаг</option>';
  for (let i = 1; i <= n; i++) {
    h += '<option value="' + i + '"' + (String(val) === String(i) ? ' selected' : '') + '>Шаг ' + i + '</option>';
  }
  h += '<option value="final"' + (val === 'final' ? ' selected' : '') + '>Финал</option>';
  return h;
}

function renderSteps() {
  const box = $('steps');
  box.innerHTML = '';
  if (!state.steps.length) {
    box.innerHTML = '<p class="step-empty">Шагов нет — после «Да» сразу финал.</p>';
    return;
  }
  state.steps.forEach((st, i) => {
    const card = document.createElement('div');
    card.className = 'step-card';
    card.innerHTML =
      '<div class="step-head"><b>Шаг ' + (i + 1) + '</b>' +
        '<span class="step-mv">' +
          '<button type="button" data-act="up" title="Выше">↑</button>' +
          '<button type="button" data-act="down" title="Ниже">↓</button>' +
          '<button type="button" data-act="del" title="Удалить">✕</button>' +
        '</span></div>' +
      '<label>Заголовок<input class="st-title"></label>' +
      '<label>Подзаголовок<input class="st-sub"></label>' +
      '<label>Варианты — по строке: <code>🍷 Вино</code> или <code>🏠 Дома → 3</code>' +
        '<textarea class="st-opts" rows="4"></textarea></label>' +
      '<div class="row">' +
        '<label>Далее<select class="st-next"></select></label>' +
        '<label>Эмодзи для сводки<input class="st-icon" maxlength="4"></label>' +
      '</div>' +
      '<div class="checks">' +
        '<label class="check st-multi"><input type="checkbox"> Можно несколько</label>' +
        '<label class="check st-own"><input type="checkbox"> Свой вариант</label>' +
      '</div>' +
      '<div class="row st-ownrow">' +
        '<label>Подпись своего варианта<input class="st-ownt" placeholder="Твой вариант"></label>' +
        '<label>Подсказка в поле<input class="st-ownp"></label>' +
      '</div>' +
      '<div class="row">' +
        '<label>Картинка-сцена (путь или URL)<input class="st-img"></label>' +
        '<label>Вторая картинка<input class="st-img2"></label>' +
      '</div>';

    const q = (sel) => card.querySelector(sel);
    q('.st-title').value = st.title || '';
    q('.st-sub').value = st.sub || '';
    q('.st-opts').value = toLines(st.options || []);
    q('.st-icon').value = st.icon || '';
    q('.st-next').innerHTML = nextOptionsHtml(st.next);
    q('.st-multi').querySelector('input').checked = !!st.multi;
    q('.st-own').querySelector('input').checked = !!st.ownOn;
    q('.st-ownt').value = st.ownT || '';
    q('.st-ownp').value = st.ownP || '';
    q('.st-img').value = st.img || '';
    q('.st-img2').value = st.img2 || '';
    const ownRow = q('.st-ownrow');
    ownRow.hidden = !st.ownOn;

    q('.st-title').addEventListener('input', (e) => { st.title = e.target.value; update(); });
    q('.st-sub').addEventListener('input', (e) => { st.sub = e.target.value; update(); });
    q('.st-icon').addEventListener('input', (e) => { st.icon = e.target.value; update(); });
    q('.st-opts').addEventListener('input', (e) => { st.options = parseOpts(e.target.value); update(); });
    q('.st-next').addEventListener('change', (e) => {
      const v = e.target.value;
      st.next = v === '' ? 0 : v === 'final' ? 'final' : parseInt(v, 10);
      update();
    });
    q('.st-multi').querySelector('input').addEventListener('change', (e) => { st.multi = e.target.checked; update(); });
    q('.st-own').querySelector('input').addEventListener('change', (e) => {
      st.ownOn = e.target.checked;
      ownRow.hidden = !st.ownOn;
      update();
    });
    q('.st-ownt').addEventListener('input', (e) => { st.ownT = e.target.value; update(); });
    q('.st-ownp').addEventListener('input', (e) => { st.ownP = e.target.value; update(); });
    q('.st-img').addEventListener('input', (e) => { st.img = e.target.value; update(); });
    q('.st-img2').addEventListener('input', (e) => { st.img2 = e.target.value; update(); });

    card.querySelector('.step-mv').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'del') {
        if (!confirm('Удалить шаг ' + (i + 1) + '?')) return;
        state.steps.splice(i, 1);
      } else if (act === 'up' && i > 0) {
        const t = state.steps[i - 1]; state.steps[i - 1] = state.steps[i]; state.steps[i] = t;
      } else if (act === 'down' && i < state.steps.length - 1) {
        const t = state.steps[i + 1]; state.steps[i + 1] = state.steps[i]; state.steps[i] = t;
      } else return;
      renderSteps();
      update();
    });

    box.appendChild(card);
  });
}

/* ---------- статические поля ---------- */
const TEXT_FIELDS = {
  guestName: 'guestName', senderName: 'senderName', pin: 'pin',
  introGlyph: 'introGlyph', introTaps: 'introTaps',
  qText: 'qText', qPhoto: 'qPhoto', qYes: 'qYes', qNo: 'qNo', noMode: 'noMode',
  finalEmoji: 'finalEmoji', finalTitle: 'finalTitle',
  finalVideo: 'finalVideo', finalPoster: 'finalPoster',
  finalEnvelope: 'finalEnvelope', finalSecret: 'finalSecret',
  font: 'font', brandName: 'brandName', brandUrl: 'brandUrl',
  email: 'email', tgToken: 'tgToken', tgChat: 'tgChat', maxToken: 'maxToken', maxUser: 'maxUser',
  channel: 'channel'
};

function fillForm() {
  Object.keys(TEXT_FIELDS).forEach((id) => {
    const el = $(id);
    if (el) el.value = state[TEXT_FIELDS[id]] == null ? '' : state[TEXT_FIELDS[id]];
  });
  $('introLead').value = state.introLead || '';
  $('introHints').value = (state.introHints || []).join('\n');
  $('qNoReplies').value = (state.qNoReplies || []).join('\n');
  $('introCats').checked = !!state.introCats;
  $('finalCats').checked = !!state.finalCats;
  $('petals').checked = !!state.petals;
  renderThemes();
  renderSteps();
  applyPageVibe();
  showDelivery();
}

function showDelivery() {
  const ch = state.channel || 'none';
  $('dvEmail').hidden = ch !== 'email';
  $('dvTg').hidden = ch !== 'telegram';
  $('dvMax').hidden = ch !== 'max';
}

/* ---------- превью и ссылка ---------- */
let timer = null;
let seq = 0;
function update() {
  clearTimeout(timer);
  timer = setTimeout(render, 350);
}
async function render() {
  const my = ++seq;
  const h = await encodeHash();
  if (my !== seq) return;
  curLink = baseDir() + '#' + h;
  $('linkOut').value = curLink;
  $('preview').src = baseDir() + 'index.html?t=' + Date.now() + '#' + h + '&preview&skip';
  $('lenHint').textContent = 'Длина ссылки: ' + curLink.length + ' символов' +
    (curLink.length > 1900 ? ' — длинновато, часть мессенджеров может обрезать.' : '');
  saveDraft();
}

/* ---------- привязки ---------- */
function bind() {
  Object.keys(TEXT_FIELDS).forEach((id) => {
    const el = $(id);
    if (!el) return;
    const key = TEXT_FIELDS[id];
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      state[key] = el.value;
      if (id === 'channel') showDelivery();
      update();
    });
  });
  $('introLead').addEventListener('input', (e) => { state.introLead = e.target.value; update(); });
  $('introHints').addEventListener('input', (e) => { state.introHints = splitLines(e.target.value); update(); });
  $('qNoReplies').addEventListener('input', (e) => { state.qNoReplies = splitLines(e.target.value); update(); });
  $('introCats').addEventListener('change', (e) => { state.introCats = e.target.checked; update(); });
  $('finalCats').addEventListener('change', (e) => { state.finalCats = e.target.checked; update(); });
  $('petals').addEventListener('change', (e) => { state.petals = e.target.checked; update(); });

  $('preset').addEventListener('change', (e) => {
    const key = e.target.value;
    if (!key) return;
    const label = e.target.selectedOptions[0].textContent;
    const p = PRESETS[key]();
    Object.assign(state, p);
    $('preset').value = '';
    fillForm();
    update();
    toast('Сценарий «' + label + '» применён');
  });

  $('addStep').addEventListener('click', () => {
    state.steps.push({ title: 'Новый шаг', sub: '', icon: '', multi: false, next: 0,
      options: [{ e: '✨', t: 'Вариант 1', next: 0 }, { e: '💛', t: 'Вариант 2', next: 0 }],
      ownOn: false, ownT: '', ownP: '', img: '', img2: '' });
    renderSteps();
    update();
  });

  $('copyBtn').addEventListener('click', copyLink);
  $('openBtn').addEventListener('click', () => { if (curLink) window.open(curLink, '_blank'); });
  $('resetBtn').addEventListener('click', () => {
    if (!confirm('Вернуть значения по умолчанию?')) return;
    state = clone(DEFAULT);
    try { localStorage.removeItem(DRAFT); } catch (e) {}
    fillForm();
    render();
  });
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
}

async function copyLink() {
  const link = curLink || (baseDir() + '#' + await encodeHash());
  try {
    await navigator.clipboard.writeText(link);
    toast('Ссылка скопирована');
  } catch (e) {
    const ta = $('linkOut');
    ta.focus(); ta.select();
    try { document.execCommand('copy'); } catch (e2) {}
    toast('Ссылка скопирована');
  }
}

bind();
fillForm();
render();
