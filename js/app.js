'use strict';
/* Движок шаблона приглашения: PIN → вступление → вопрос → шаги сценария → финал → отправка ответа.
   Логика полностью зависит от window.CONFIG (js/config.js) + того, что пришло в ссылке (#d=...). */

const C = window.CONFIG || {};
const $ = (id) => document.getElementById(id);

/* ---------- экраны ---------- */
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on'));
  const el = $(id);
  if (el) el.classList.add('on');
  window.scrollTo(0, 0);
}

/* ---------- подстановки в текстах ---------- */
function tpl(s) {
  const n = String(C.guestName || '').trim();
  s = String(s == null ? '' : s);
  s = s.replace(/\{name\}\s*,\s*/g, n ? n + ', ' : '')
       .replace(/\{name\}/g, n)
       .replace(/\{sender\}/g, C.senderName || '');
  if (!n) s = s.replace(/^(\s*)([а-яёa-z])/, (m, sp, ch) => sp + ch.toUpperCase());
  return s;
}

/* ---------- фон: лепестки ---------- */
function petals() {
  if (C.petals === false) return;
  const box = $('petals');
  if (!box) return;
  const glyphs = C.glyphs || ['🌸', '💗', '✨', '💞', '🌷'];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.textContent = glyphs[i % glyphs.length];
    s.style.left = (Math.random() * 100).toFixed(1) + '%';
    s.style.animationDuration = (7 + Math.random() * 8).toFixed(1) + 's';
    s.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
    s.style.fontSize = (14 + Math.random() * 12).toFixed(0) + 'px';
    box.appendChild(s);
  }
}

/* ---------- бренд внизу ---------- */
function brandFoot() {
  const b = C.brand || {};
  if (!b.name) return;
  const foot = $('brandFoot'), a = $('brandLink');
  if (!foot || !a) return;
  a.textContent = b.name;
  if (b.url) a.href = b.url; else a.removeAttribute('href');
  if (b.url) a.target = '_blank', a.rel = 'noopener';
  foot.hidden = false;
}

/* ---------- PIN ---------- */
function initPin() {
  const pin = String(C.pin || '');
  if (!pin) return false;
  if (sessionStorage.getItem('invite3-unlocked') === '1') return false;
  const dots = [...$('pinDots').children];
  const box = $('pinDots');
  const hint = $('pinHint');
  let buf = '';
  const paint = () => dots.forEach((d, i) => d.classList.toggle('fill', i < buf.length));
  const press = (k) => {
    if (k === 'del') { buf = buf.slice(0, -1); paint(); return; }
    if (buf.length >= 4) return;
    buf += k; paint();
    if (buf.length === 4) {
      if (buf === pin) {
        sessionStorage.setItem('invite3-unlocked', '1');
        setTimeout(start, 220);
      } else {
        box.classList.add('shake');
        hint.textContent = 'Не тот код. Попробуй ещё раз';
        setTimeout(() => {
          box.classList.remove('shake');
          buf = ''; paint(); hint.textContent = '';
        }, 520);
      }
    }
  };
  $('keypad').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) press(b.dataset.k);
  });
  document.addEventListener('keydown', (e) => {
    if (!$('sPin').classList.contains('on')) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
  });
  return true;
}

/* ---------- вступление: сердечко ---------- */
function initIntro() {
  const cfg = C.intro || {};
  const taps = cfg.taps == null ? 3 : Number(cfg.taps);
  if (!taps) { first(); return; }
  if (cfg.lead) $('introLead').innerHTML = cfg.lead;
  if (cfg.cats === false) { const c = $('cats'); if (c) c.remove(); }
  const heart = $('warmHeart');
  if (cfg.glyph) heart.textContent = cfg.glyph;
  const dotsBox = $('heartDots');
  dotsBox.innerHTML = '';
  for (let i = 0; i < taps; i++) dotsBox.appendChild(document.createElement('i'));
  const dots = [...dotsBox.children];
  const hints = Array.isArray(cfg.hints) && cfg.hints.length ? cfg.hints : ['Нажми на сердечко'];
  const hint = $('warmHint');
  let n = 0;
  const paint = () => {
    dots.forEach((d, i) => d.classList.toggle('on', i < n));
    hint.textContent = hints[Math.min(n, hints.length - 1)] || '';
  };
  paint();
  heart.addEventListener('click', () => {
    if (n >= taps) return;
    n++;
    heart.classList.remove('bump');
    void heart.offsetWidth;
    heart.classList.add('bump');
    paint();
    if (n >= taps) {
      heart.classList.add('done');
      hint.textContent = 'Готово!';
      setTimeout(first, 520);
    }
  });
}

/* ---------- вопрос ---------- */
function first() {
  show('s1');
  const q = C.question || {};
  if (q.photo) {
    const img = $('photo');
    img.src = q.photo;
    img.onerror = () => { const w = $('photoWrap'); if (w) w.style.display = 'none'; };
  } else {
    const w = $('photoWrap');
    if (w) w.remove();
  }
  $('question').textContent = tpl(q.text || 'У меня к тебе вопрос 💌');
  $('yesBtn').textContent = q.yes || 'Да!';
  $('noBtn').textContent = q.no || 'Нет';
  wireNo(q.noMode || 'runaway', q.noReplies || []);
  $('yesBtn').addEventListener('click', yes);
}

function yes() {
  hearts($('yesBtn'));
  const steps = C.steps || [];
  visitGuard = 0;
  order = [];
  if (steps.length) renderStep(steps[0]);
  else finish();
}

/* кнопка «Нет» */
function wireNo(mode, replies) {
  const btn = $('noBtn');
  let count = 0;
  const dodge = () => {
    count++;
    btn.textContent = replies[Math.min(count - 1, replies.length - 1)] || 'Нет';
    if (mode === 'shrink') {
      const fs = Math.max(10, 16 - count * 1.2);
      btn.style.fontSize = fs + 'px';
      btn.style.padding = Math.max(6, 15 - count * 1.5) + 'px ' + Math.max(10, 26 - count * 2) + 'px';
      if (count > 8) btn.classList.add('gone');
    } else if (mode === 'split') {
      for (let i = 0; i < 2 && count < 8; i++) {
        const c = btn.cloneNode(true);
        c.textContent = replies[Math.floor(Math.random() * replies.length)] || 'Нет';
        c.style.position = 'absolute';
        c.style.transform = 'translate(' + (Math.random() * 160 - 80) + 'px,' + (Math.random() * 80 - 40) + 'px)';
        btn.parentNode.appendChild(c);
      }
    } else if (mode === 'kiss') {
      btn.textContent = '😘';
      if (count >= 2) btn.classList.add('gone');
    } else {
      // runaway: убегает от курсора/пальца
      btn.style.position = 'relative';
      btn.style.transform = 'translate(' + (Math.random() * 180 - 90) + 'px,' + (Math.random() * 70 - 35) + 'px)';
    }
  };
  btn.addEventListener('mouseenter', dodge);
  btn.addEventListener('click', (e) => { e.preventDefault(); dodge(); });
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); dodge(); }, { passive: false });
}

/* ---------- сердечки при «Да» ---------- */
function hearts(anchor) {
  const r = anchor.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const h = document.createElement('span');
    h.className = 'flying';
    h.textContent = ['❤️', '💛', '💗', '✨', '💞'][i % 5];
    h.style.left = (r.left + r.width / 2) + 'px';
    h.style.top = (r.top + r.height / 2) + 'px';
    h.style.setProperty('--dx', (Math.random() * 300 - 150).toFixed(0) + 'px');
    h.style.setProperty('--dy', (-80 - Math.random() * 200).toFixed(0) + 'px');
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 1300);
  }
}

/* ---------- шаги сценария ---------- */
let answers = {};      // id шага -> { picked: [подписи], own: '', optionId }
let order = [];        // порядок пройденных шагов (для сводки)
let current = null;    // текущий шаг
let visitGuard = 0;

function stepById(id) {
  return (C.steps || []).find((s) => s.id === id) || null;
}

function chip(opt) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  const e = document.createElement('span'); e.className = 'emo'; e.textContent = opt.e || '💛';
  const t = document.createElement('span'); t.className = 'lbl'; t.textContent = opt.t || '';
  b.appendChild(e); b.appendChild(t);
  return b;
}

function renderStep(step) {
  visitGuard++;
  if (visitGuard > 64) { finish(); return; }
  current = step;
  if (!order.includes(step.id)) order.push(step.id);
  show('sStep');

  const st = step;
  $('stepTitle').textContent = tpl(st.title || '');
  $('stepSub').textContent = tpl(st.sub || '');
  $('stepSub').hidden = !st.sub;

  // картинки-сцены
  const scene = $('stepScene'), i1 = $('stepImg'), i2 = $('stepImg2');
  scene.hidden = true; i1.hidden = true; i2.hidden = true;
  if (st.image) { i1.src = st.image; i1.hidden = false; scene.hidden = false; }
  if (st.image2) { i2.src = st.image2; i2.hidden = false; scene.hidden = false; }

  const a = answers[st.id] = { picked: [], own: '', optionId: '' };
  const box = $('stepChips');
  box.innerHTML = '';
  const nextBtn = $('stepNext');
  const refresh = () => { nextBtn.disabled = !(a.picked.length || a.own.trim()); };
  nextBtn.hidden = !st.multi;

  (st.options || []).forEach((o) => {
    const b = chip(o);
    b.addEventListener('click', () => {
      if (st.multi) {
        const on = b.classList.toggle('sel');
        if (on) a.picked.push(o.t);
        else a.picked = a.picked.filter((x) => x !== o.t);
        refresh();
      } else {
        box.querySelectorAll('.chip').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel');
        a.picked = [o.t];
        a.optionId = o.id || '';
        setTimeout(() => leave(st), 280);
      }
    });
    box.appendChild(b);
  });

  // свой вариант
  const ownWrap = $('ownWrap'), ownInput = $('ownInput');
  ownWrap.hidden = true;
  ownInput.value = '';
  if (st.own) {
    const b = chip({ e: st.own.e || '✨', t: st.own.t || 'Твой вариант' });
    b.addEventListener('click', () => {
      const on = b.classList.toggle('sel');
      ownWrap.hidden = !on;
      if (on) { ownInput.placeholder = st.own.placeholder || 'Твой вариант'; ownInput.focus(); }
      else { ownInput.value = ''; a.own = ''; }
      refresh();
    });
    box.appendChild(b);
  }
  ownInput.oninput = () => { a.own = ownInput.value; refresh(); };
  nextBtn.onclick = () => leave(st);

  refresh();
}

function leave(step) {
  const a = answers[step.id] || {};
  const opt = (step.options || []).find((o) => o.id === a.optionId);
  let nx = (opt && opt.next) || (typeof step.next === 'string' ? step.next : '');
  if (typeof step.next === 'object' && step.next && a.optionId) nx = nx || step.next[a.optionId] || '';
  if (!nx) {
    const i = (C.steps || []).indexOf(step);
    nx = (i >= 0 && i + 1 < C.steps.length) ? C.steps[i + 1].id : 'final';
  }
  const target = nx === 'final' ? null : stepById(nx);
  if (target && target !== current) renderStep(target);
  else finish();
}

/* ---------- сводка ответов ---------- */
function summaryLines() {
  const lines = [];
  const seen = (C.steps || []).slice().sort((x, y) => {
    const ix = order.indexOf(x.id), iy = order.indexOf(y.id);
    return (ix < 0 ? 999 : ix) - (iy < 0 ? 999 : iy);
  });
  seen.forEach((s) => {
    const a = answers[s.id];
    if (!a) return;
    const parts = a.picked.slice();
    if (a.own && a.own.trim()) parts.push('«' + a.own.trim() + '»');
    if (!parts.length) return;
    const t = tpl(s.title || '').replace(/[\s?.!]+$/, '');
    lines.push((s.icon ? s.icon + ' ' : '• ') + t + ': ' + parts.join(', '));
  });
  return lines;
}

function fullMessage() {
  const head = '💌 Ответ на приглашение';
  const lines = summaryLines();
  const body = lines.length ? lines.join('\n') : '• Ответ: Да!';
  const sign = C.senderName ? '\n\n— ' + C.senderName : '';
  return head + '\n' + body + sign;
}

/* ---------- финал ---------- */
function finish() {
  show('s5');
  const f = C.final || {};
  $('finalEmoji').textContent = f.emoji || '🎉';
  $('finalTitle').textContent = tpl(f.title || 'Ура! 💛');

  const lines = summaryLines();
  $('finalText').innerHTML = '';
  lines.forEach((ln, i) => {
    if (i) $('finalText').appendChild(document.createElement('br'));
    $('finalText').appendChild(document.createTextNode(ln));
  });

  // видео
  const vid = $('finalVideo');
  if (f.video) {
    vid.src = f.video;
    if (f.videoPoster) vid.poster = f.videoPoster;
    try { const p = vid.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  } else vid.remove();

  // котик
  const cat = $('finalCat');
  if (cat && f.cats === false) cat.remove();

  // конверт с секретом
  const env = $('envelope'), sec = $('secret');
  if (f.secret) {
    $('envLabel').textContent = f.envelope || 'тут ещё кое-что для тебя';
    env.onclick = () => {
      env.classList.add('open');
      sec.textContent = tpl(f.secret);
      sec.classList.add('show');
    };
  } else env.remove();

  // подпись
  if (C.senderName) {
    $('signedBy').textContent = C.senderName;
    $('signedWrap').hidden = false;
  } else $('signedWrap').remove();

  hearts($('finalTitle'));
  sendAnswer(fullMessage());
}

/* ---------- отправка ответа ---------- */
async function sendAnswer(text) {
  const d = C.delivery || {};
  const ch = d.channel || 'none';
  try {
    if (ch === 'telegram' && d.tg && d.tg.token && d.tg.chat) {
      const r = await fetch('https://api.telegram.org/bot' + d.tg.token + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: d.tg.chat, text, disable_web_page_preview: true })
      });
      if (!r.ok) console.warn('[invite] telegram ответ:', r.status);
    } else if (ch === 'email' && d.email) {
      const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(d.email), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: 'Ответ на приглашение 💌', message: text })
      });
      if (!r.ok) console.warn('[invite] email ответ:', r.status);
    } else if (ch === 'max' && d.max && d.max.token && (d.max.userId || d.max.chatId)) {
      const to = d.max.userId
        ? 'user_id=' + encodeURIComponent(d.max.userId)
        : 'chat_id=' + encodeURIComponent(d.max.chatId);
      const r = await fetch('https://platform-api2.max.ru/messages?' + to, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': d.max.token },
        body: JSON.stringify({ text })
      });
      if (!r.ok) console.warn('[invite] max ответ:', r.status);
    } else if (ch === 'whatsapp' && d.whatsapp && d.whatsapp.phone && d.whatsapp.apiKey) {
      // CallMeBot: привязка номера разовая — см. README
      const wa = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(d.whatsapp.phone) +
        '&text=' + encodeURIComponent(text) + '&apikey=' + encodeURIComponent(d.whatsapp.apiKey);
      await fetch(wa, { mode: 'no-cors' });
    } else {
      console.info('[invite] ответ (канал не настроен):\n' + text);
    }
  } catch (e) {
    console.warn('[invite] не удалось отправить ответ:', e);
  }
}

/* ---------- старт ---------- */
function start() {
  const needPin = initPin();
  if (needPin) return;                       // ждём код доступа
  if ((C.intro || {}).taps === 0) { first(); return; }
  show('s0');
  initIntro();
}

petals();
brandFoot();
start();
