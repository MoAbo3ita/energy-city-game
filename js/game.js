/* مدينة الطاقة – تحدي المخترعين
   لعبة تعليمية: طلاقة + مرونة + أصالة */

// ================= الحالة =================
const S = newState();
function newState() {
  return {
    name: '', avatar: AVATARS[0],
    fl: 0, fx: 0, or: 0, det: 0,      // النقاط الأساسية
    rare: [],                          // أفكار نادرة للمراجعة {text, where, fl, or, provisional, status}
    done: new Set(),                   // الأحياء اللي اتنورت
    stage1Ideas: 0, wheelFull: false, inventions: [],
    muted: false,
  };
}
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// تطبيع النص العربي عشان المقارنة
function norm(s) {
  return String(s).toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/^ال/, '').replace(/\sال/g, ' ')
    .replace(/[^؀-ۿa-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
const stripAl = (k) => norm(k);
function matchBank(text, bank) {
  const n = ' ' + norm(text) + ' ';
  for (let i = 0; i < bank.length; i++) {
    for (const k of bank[i].k) {
      const kk = stripAl(k);
      if (kk.length >= 2 && n.includes(kk)) return i;
    }
  }
  return -1;
}
const hasAny = (text, list) => { const n = norm(text); return list.some((k) => n.includes(stripAl(k))); };

// ================= النقاط =================
const counted = (r) => r.status === 'yes' || (r.status === 'pending' && r.provisional);
function totals() {
  const t = { fl: S.fl, fx: S.fx, or: S.or, det: S.det };
  S.rare.forEach((r) => { if (counted(r)) { t.fl += r.fl; t.or += r.or; } });
  return t;
}
let lastTotals = { fl: 0, fx: 0, or: 0 };
function updateHud() {
  const t = totals();
  [['fl', '#sFl'], ['fx', '#sFx'], ['or', '#sOr']].forEach(([k, sel]) => {
    const node = $(sel); node.textContent = t[k];
    if (t[k] !== lastTotals[k]) { const p = node.parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  });
  lastTotals = t;
}
function addRare(text, where, fl, or, provisional) {
  S.rare.push({ text, where, fl, or, provisional, status: 'pending' });
}

// ================= الصوت =================
let actx = null;
function tone(freq, dur = 0.12, type = 'sine', when = 0, vol = 0.12) {
  if (S.muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = actx.currentTime + when;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* مفيش صوت */ }
}
const sfx = {
  ok: () => { tone(660, 0.1, 'triangle'); tone(990, 0.12, 'triangle', 0.08); },
  rare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.15, 'triangle', i * 0.08)),
  soft: () => tone(300, 0.15, 'sine', 0, 0.08),
  tick: () => tone(880, 0.05, 'square', 0, 0.04),
  cat: () => { tone(440, 0.1, 'sawtooth', 0, 0.06); tone(880, 0.15, 'triangle', 0.1); },
  win: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.12, 0.1)),
};
function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return toast('المتصفح ده مش بيدعم القراءة الصوتية');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-EG'; u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch (e) { /* تجاهل */ }
}

// ================= واجهة عامة =================
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('#' + id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('#volt').classList.remove('show');
  if (id === 'scr-map') renderMap();
}
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800);
}
let voltT;
function volt(msg, ms = 5000) {
  $('#voltText').textContent = msg; $('#volt').classList.add('show');
  clearTimeout(voltT); voltT = setTimeout(() => $('#volt').classList.remove('show'), ms);
}
const ROLES = ['مهندس صوت', 'طباخ', 'فلاح', 'لاعب كورة', 'دكتور', 'رائد فضاء', 'كيميائي', 'سواق تاكسي', 'رسام'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) show(go.dataset.go);
});
$('#muteBtn').onclick = () => { S.muted = !S.muted; $('#muteBtn').textContent = S.muted ? '🔇' : '🔈'; };

// ================= المدينة (SVG) =================
function rng(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function districtSVG(id, x0, w, label, seed) {
  const r = rng(seed); let out = '';
  let x = x0 + 6;
  while (x < x0 + w - 30) {
    const bw = 28 + Math.floor(r() * 26), bh = 70 + Math.floor(r() * 120), by = 250 - bh;
    out += `<rect class="bld" x="${x}" y="${by}" width="${bw}" height="${bh}" rx="3"/>`;
    for (let wy = by + 10; wy < 240; wy += 16) for (let wx = x + 5; wx < x + bw - 8; wx += 11) {
      if (r() > 0.25) out += `<rect class="win" x="${wx}" y="${wy}" width="6" height="8" rx="1"/>`;
    }
    x += bw + 4;
  }
  out += `<rect class="lamp" x="${x0 + 10}" y="252" width="${w - 20}" height="3" rx="1.5"/>`;
  return `<g class="district-g ${S.done.has(id) ? 'lit' : ''}" id="dg-${id}">${out}<text class="dlabel" x="${x0 + w / 2}" y="280" text-anchor="middle">${label}</text><text class="lock" x="${x0 + w / 2}" y="40" text-anchor="middle">🔒</text></g>`;
}
function stationSVG(x0, w) {
  const lit = S.done.has(4) ? 'lit' : '';
  let wins = '';
  for (let wy = 170; wy < 240; wy += 16) for (let wx = x0 + 34; wx < x0 + w - 40; wx += 14) wins += `<rect class="win" x="${wx}" y="${wy}" width="8" height="9" rx="1"/>`;
  return `<g class="district-g ${lit}" id="dg-4">
    <rect class="bld" x="${x0 + 24}" y="150" width="${w - 48}" height="100" rx="4"/>${wins}
    <rect class="bld" x="${x0 + 40}" y="100" width="18" height="50"/>
    <rect class="bld" x="${x0 + w - 70}" y="110" width="18" height="40"/>
    <line x1="${x0 + w - 30}" y1="250" x2="${x0 + w - 30}" y2="90" stroke="#2a3a75" stroke-width="4"/>
    <g transform="translate(${x0 + w - 30} 90)"><g class="${lit ? 'spin' : ''}">
      <path d="M0 0 L-4 -40 L4 -40Z M0 0 L34 20 L30 26Z M0 0 L-34 20 L-30 26Z" fill="#b9c3ea" opacity=".85"/></g></g>
    <circle class="lamp" cx="${x0 + w / 2}" cy="130" r="10"/>
    <rect class="lamp" x="${x0 + 10}" y="252" width="${w - 20}" height="3" rx="1.5"/>
    <text class="dlabel" x="${x0 + w / 2}" y="280" text-anchor="middle">محطة نورستان</text>
    <text class="lock" x="${x0 + w / 2}" y="40" text-anchor="middle">🔒</text></g>`;
}
function citySVG() {
  return `<svg viewBox="0 0 760 300" role="img" aria-label="خريطة مدينة نورستان">
    <style>.spin{animation:spin 3s linear infinite;transform-origin:0 0}@keyframes spin{to{transform:rotate(360deg)}}</style>
    <circle cx="70" cy="50" r="22" fill="#fdf1c4" opacity=".9"/><circle cx="80" cy="44" r="20" fill="#070c20"/>
    <rect x="0" y="250" width="760" height="50" fill="#0b1230"/>
    ${stationSVG(16, 170)}
    ${districtSVG(3, 196, 176, 'معمل الاختراع', 31)}
    ${districtSVG(2, 380, 176, 'ورشة التحويلات', 77)}
    ${districtSVG(1, 564, 180, 'حي الأفكار السريعة', 11)}
  </svg>`;
}
function paintCity(sel) { $(sel).innerHTML = citySVG(); }

// ================= البداية والشخصية =================
function renderAvatars() {
  const box = $('#avatars'); box.innerHTML = '';
  AVATARS.forEach((a) => {
    const b = el('button', 'avatar' + (a === S.avatar ? ' sel' : ''), a);
    b.type = 'button'; b.setAttribute('aria-label', 'اختار الشخصية');
    b.onclick = () => { S.avatar = a; renderAvatars(); sfx.soft(); };
    box.appendChild(b);
  });
}
renderAvatars();
$('#createBtn').onclick = () => {
  const n = $('#playerName').value.trim();
  if (!n) { toast('اكتب اسمك الأول'); $('#playerName').focus(); return; }
  S.name = n;
  $('#hudName').textContent = n; $('#hudAvatar').textContent = S.avatar;
  $('#hud').classList.remove('hidden');
  startIntro();
};
$('#playerName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#createBtn').click(); });

function startIntro() {
  show('scr-intro');
  S.done = new Set([1, 2, 3, 4]); paintCity('#introCity');
  const ids = [1, 2, 3, 4];
  ids.forEach((id, i) => setTimeout(() => { const g = $('#introCity #dg-' + id); if (g) g.classList.remove('lit'); sfx.soft(); }, 900 + i * 500));
  S.done = new Set();
  const msg = `أهلًا يا ${S.name}! نور مدينة نورستان قطع فجأة 😱. محتاجين مخترع بيفكر كتير، وبيفكر بطرق مختلفة، وبيفكر في حاجات محدش فكر فيها. كل حي هتنوره بأفكارك، وفي الآخر هتبني محطة الطاقة للمدينة كلها. جاهز؟`;
  typewrite($('#introText'), msg);
}
function typewrite(node, text) {
  node.textContent = ''; let i = 0;
  const t = setInterval(() => { node.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t); }, 25);
}

// ================= الخريطة =================
const DISTRICTS = [
  { id: 1, name: 'حي الأفكار السريعة', skill: 'الطلاقة', icon: '💧', run: () => runStage(stage1()) },
  { id: 2, name: 'ورشة التحويلات', skill: 'المرونة', icon: '🔄', run: () => runStage(stage2()) },
  { id: 3, name: 'معمل الاختراع', skill: 'الأصالة', icon: '⭐', run: () => runStage(stage3()) },
  { id: 4, name: 'محطة نورستان', skill: 'المهارات التلاتة', icon: '⚡', run: () => runStage(stage4()) },
];
function renderMap() {
  paintCity('#mapCity');
  const box = $('#districts'); box.innerHTML = '';
  DISTRICTS.forEach((d) => {
    const open = d.id === 1 || S.done.has(d.id - 1);
    const done = S.done.has(d.id);
    const b = el('button', 'district' + (done ? ' done' : ''),
      `<div class="di">${done ? '✅' : open ? d.icon : '🔒'}</div><b>${d.name}</b><small>${d.skill}</small>`);
    b.disabled = !open || done;
    b.onclick = d.run;
    box.appendChild(b);
  });
}

// ================= محرك التحديات =================
let timerInt = null, idleInt = null, lastInput = Date.now();
function stopTimers() { clearInterval(timerInt); clearInterval(idleInt); timerInt = idleInt = null; }
function startTimer(sec, onEnd) {
  const box = $('#timer'), ring = $('#timerRing'), num = $('#timerNum');
  box.hidden = false; let left = sec;
  const paint = () => { num.textContent = left; ring.style.strokeDashoffset = 119.4 * (1 - left / sec); box.classList.toggle('low', left <= 10); };
  paint();
  timerInt = setInterval(() => {
    left--; paint();
    if (left <= 5 && left > 0) sfx.tick();
    if (left <= 0) { stopTimers(); onEnd(); }
  }, 1000);
}
function watchIdle(hints) {
  lastInput = Date.now();
  idleInt = setInterval(() => {
    if (Date.now() - lastInput > 20000) { lastInput = Date.now(); volt(pick(hints)); }
  }, 1000);
}
const touch = () => { lastInput = Date.now(); };

let stageCtx = null;
function runStage(stage) {
  stageCtx = { stage, i: 0, before: totals() };
  nextChallenge();
}
function nextChallenge() {
  stopTimers();
  const { stage } = stageCtx;
  if (stageCtx.i >= stage.challenges.length) return finishStage();
  const ch = stage.challenges[stageCtx.i++];
  show('scr-challenge');
  $('#chTag').textContent = `${stage.tag} · ${stageCtx.i}/${stage.challenges.length}`;
  $('#chTitle').textContent = ch.title;
  $('#chText').textContent = ch.text;
  $('#speakBtn').onclick = () => speak(ch.title + '. ' + ch.text);
  $('#timer').hidden = true;
  const body = $('#chBody'); body.innerHTML = '';
  const skip = $('#chSkip');
  skip.textContent = ch.doneLabel || 'خلصت';
  skip.disabled = !!ch.lockDone;
  skip.onclick = () => { stopTimers(); ch.onDone && ch.onDone(); nextChallenge(); };
  ch.render(body, skip);
  if (ch.time) startTimer(ch.time, () => { toast('الوقت خلص! ⏰'); ch.onDone && ch.onDone(); setTimeout(nextChallenge, 900); });
  if (ch.hints) watchIdle(ch.hints);
}
function finishStage() {
  stopTimers();
  const { stage, before } = stageCtx;
  S.done.add(stage.id);
  const after = totals();
  show('scr-result');
  $('#resEmoji').textContent = stage.id === 4 ? '🏙️' : '💡';
  $('#resTitle').textContent = stage.id === 4 ? 'نورستان نوّرت كلها!' : `نوّرت ${stage.name}!`;
  $('#resText').textContent = stage.resultText();
  const box = $('#resList'); box.innerHTML = '';
  const row = el('div', 'res-row');
  [['💧 طلاقة', after.fl - before.fl], ['🔄 مرونة', after.fx - before.fx], ['⭐ أصالة', after.or - before.or]].forEach(([l, v]) => {
    row.appendChild(el('div', 'res-box', `<span>${l}</span><b>+${v}</b>`));
  });
  box.appendChild(row);
  if (stage.learn) box.appendChild(el('div', 'learn', stage.learn()));
  sfx.win();
  $('#resNext').textContent = stage.id === 4 ? 'شوف شهادتك' : 'رجوع للخريطة';
  $('#resNext').onclick = () => (stage.id === 4 ? showCert() : show('scr-map'));
}

// ---------- مُدخل الأفكار العام (المرحلة 1) ----------
function ideaEntry(body, placeholder, onIdea) {
  const meter = el('div', 'spark-meter'); for (let i = 0; i < 12; i++) meter.appendChild(el('i'));
  const entry = el('div', 'entry');
  const inp = el('input'); inp.placeholder = placeholder; inp.setAttribute('aria-label', placeholder);
  const btn = el('button', 'btn primary', 'أضف');
  entry.append(inp, btn);
  const list = el('div', 'ideas');
  body.append(meter, entry, list);
  let lit = 0;
  const submit = () => {
    const v = inp.value.trim(); touch();
    if (!v) return;
    inp.value = ''; inp.focus();
    const res = onIdea(v);
    const chip = el('span', 'idea ' + res.cls, esc(v) + (res.badge ? ' ' + res.badge : ''));
    list.prepend(chip);
    if (res.cls === 'ok' || res.cls === 'rare') { if (lit < 12) meter.children[lit++].classList.add('on'); }
    updateHud();
  };
  btn.onclick = submit;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  inp.addEventListener('input', touch);
  setTimeout(() => inp.focus(), 50);
}
function bankChallenge(bank, where, usedSet, counter) {
  return (v) => {
    const i = matchBank(v, bank);
    if (i >= 0) {
      if (usedSet.has(i)) { sfx.soft(); toast('قلتها قبل كده 😉'); return { cls: 'no', badge: '🔁' }; }
      usedSet.add(i); S.fl += 1; counter && counter();
      if (bank[i].t === 'r') { S.or += 2; sfx.rare(); toast('فكرة قليلة! +2 أصالة'); return { cls: 'rare', badge: '✨' }; }
      sfx.ok(); return { cls: 'ok', badge: '✔' };
    }
    if (norm(v).length < 3) { sfx.soft(); return { cls: 'no', badge: '' }; }
    // مش في البنك: يا إما فكرة نادرة يا إما بعيدة عن الموضوع ← المعلم يقرر
    addRare(v, where, 1, 5, false);
    sfx.soft(); toast('فكرة جديدة علينا! هتتراجع مع المعلم 🧐');
    return { cls: 'no', badge: '🧐' };
  };
}

// ================= المرحلة 1: الطلاقة =================
function stage1() {
  const usedD = new Set(), usedS = new Set(), usedP = new Set();
  const cnt = () => S.stage1Ideas++;
  return {
    id: 1, name: 'حي الأفكار السريعة', tag: 'المرحلة 1 · الطلاقة',
    challenges: [
      {
        title: 'اجمع الشرارات ⚡', time: 90,
        text: 'اكتب أكبر عدد من الأجهزة اللي في بيتك وبتحول الطاقة الكهربية لصورة تانية (حركة، ضوء، حرارة، صوت...). كل جهاز صح = شرارة!',
        hints: ['بص حواليك في المطبخ... فيه أجهزة كتير!', 'فكّر في الحمام وأوضة النوم كمان 🛁', 'إيه اللي بيعمل صوت في البيت؟ 🔔', 'إيه الأجهزة اللي بتسخن؟ 🔥'],
        render: (b) => ideaEntry(b, 'مثلًا: المروحة', bankChallenge(BANK_DEVICES, 'أجهزة كهربية', usedD, cnt)),
      },
      {
        title: 'الشمس بتعمل إيه؟ ☀️', time: 60,
        text: 'اكتب أكبر عدد من استخدامات الطاقة الشمسية في حياتنا اليومية.',
        hints: ['ماما بتستخدم الشمس في إيه في البيت؟', 'النبات بيستفيد من الشمس إزاي؟ 🌱', 'فكّر في الأكل اللي بيتنشف في الشمس'],
        render: (b) => ideaEntry(b, 'مثلًا: تسخين المياه', bankChallenge(BANK_SUN, 'استخدامات الشمس', usedS, cnt)),
      },
      {
        title: 'سلسلة التحول في الموبايل 📱', time: 60,
        text: 'اختار تحولات الطاقة اللي بتحصل جوه الموبايل: الطاقة بتتحول من إيه لإيه؟ كل تحول صحيح = نقطة.',
        hints: ['البطارية جواها مواد كيميائية...', 'إيه اللي بيحصل لما حد يتصل والموبايل صامت؟ 📳', 'الموبايل بيسخن ليه وإنت بتلعب؟'],
        render: (b) => phoneChain(b, usedP, cnt),
      },
    ],
    resultText: () => `كتبت ${S.stage1Ideas} فكرة صحيحة. الطلاقة يعني تطلّع أفكار كتير بسرعة، وإنت عملتها!`,
    learn: () => {
      const missed = BANK_DEVICES.filter((_, i) => !usedD.has(i)).slice(0, 8).map((x) => x.k[0]);
      return `<b>أجهزة تانية كان ممكن تكتبها:</b> ${missed.join('، ')}.<br><b>افتكر:</b> الطاقة لا تفنى ولا تُستحدث من العدم، لكنها بتتحول من صورة لصورة.`;
    },
  };
}
function phoneChain(body, used, cnt) {
  const wrap = el('div');
  wrap.innerHTML = '<div class="phone">📱</div>';
  const cb = el('div', 'chain-builder');
  const mk = () => { const s = el('select'); ENERGY_TYPES.forEach((t) => s.appendChild(new Option(`${t.icon} ${t.name}`, t.id))); return s; };
  const from = mk(), to = mk(); to.value = 'light';
  from.setAttribute('aria-label', 'من'); to.setAttribute('aria-label', 'إلى');
  const btn = el('button', 'btn primary', 'أضف التحول');
  cb.append(el('span', '', 'من'), from, el('span', 'arrow', '←'), el('span', '', 'إلى'), to, btn);
  const list = el('div', 'ideas');
  wrap.append(cb, list); body.appendChild(wrap);
  const name = (id) => ENERGY_TYPES.find((t) => t.id === id);
  btn.onclick = () => {
    touch();
    const key = from.value + '>' + to.value;
    if (from.value === to.value) { toast('التحول لازم يكون بين صورتين مختلفتين'); return; }
    const label = `${name(from.value).name} ← ${name(to.value).name}`;
    if (used.has(key)) { toast('اخترت التحول ده قبل كده 😉'); return; }
    if (PHONE_CHAINS[key]) {
      used.add(key); S.fl += 1; cnt();
      const common = ['chem>elec', 'elec>light', 'elec>sound'].includes(key);
      if (!common) { S.or += 2; sfx.rare(); } else sfx.ok();
      list.prepend(el('span', 'idea ' + (common ? 'ok' : 'rare'), `${label} — ${PHONE_CHAINS[key]}${common ? '' : ' ✨'}`));
      updateHud();
    } else {
      sfx.soft();
      list.prepend(el('span', 'idea no', `${label} — فكّر تاني: فين ده بيحصل في الموبايل؟`));
    }
  };
}

// ================= المرحلة 2: المرونة =================
function stage2() {
  const mk = (data) => {
    const used = new Set(); const items = []; let streak = { cat: null, n: 0 };
    return {
      title: data.title, text: data.text, time: 120,
      hints: [`جرّب تفكر فيها كأنك ${pick(ROLES)}!`, 'لسه فيه خانات فاضية في العجلة... أنهي صورة طاقة ما جربتهاش؟', 'فكّر في الصوت أو الكيمياء، دول بيتنسوا كتير!'],
      render: (body) => {
        const grid = el('div', 'flex-grid');
        const left = el('div'); left.innerHTML = wheelSVG(used);
        const right = el('div');
        right.innerHTML = '<b>1) اختار صورة الطاقة:</b>';
        const cats = el('div', 'cat-btns'); let sel = null;
        ENERGY_TYPES.forEach((t) => {
          const b = el('button', 'cat-btn', `${t.icon} ${t.name}`); b.type = 'button';
          b.onclick = () => { sel = t.id; cats.querySelectorAll('.cat-btn').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); touch(); };
          cats.appendChild(b);
        });
        const entry = el('div', 'entry');
        const inp = el('input'); inp.placeholder = 'اكتب فكرتك هنا'; inp.setAttribute('aria-label', 'الفكرة');
        const add = el('button', 'btn primary', 'أضف');
        entry.append(inp, add);
        const list = el('div', 'flex-list');
        right.append(cats, el('b', '', '2) اكتب الحل:'), entry, list);
        grid.append(left, right); body.appendChild(grid);
        inp.addEventListener('input', touch);
        const submit = () => {
          touch();
          const v = inp.value.trim();
          if (!sel) { toast('اختار صورة الطاقة الأول ☝️'); return; }
          if (norm(v).length < 3) { toast('اكتب الفكرة بشكل أوضح'); return; }
          if (items.some((x) => norm(x) === norm(v))) { toast('الفكرة دي مكتوبة قبل كده'); return; }
          items.push(v); inp.value = ''; inp.focus();
          const t = ENERGY_TYPES.find((x) => x.id === sel);
          S.fl += 1;
          let extra = '';
          if (!used.has(sel)) { used.add(sel); S.fx += 3; sfx.cat(); toast(`صورة جديدة: ${t.name}! +3 مرونة`); left.innerHTML = wheelSVG(used); } else sfx.ok();
          if (hasAny(v, data.common)) extra = '';
          else { addRare(v, data.title, 0, 5, true); extra = ' ✨'; }
          const it = el('div', 'flex-item', `${t.icon} ${esc(v)}${extra}`); it.style.borderColor = t.color;
          list.prepend(it);
          // كارت فولت لو 3 أفكار ورا بعض من نفس الفئة
          if (streak.cat === sel) streak.n++; else streak = { cat: sel, n: 1 };
          if (streak.n >= 3) { volt(`3 أفكار ${t.name} ورا بعض! جرّب تفكر فيها كأنك ${pick(ROLES)} 🤔`); streak.n = 0; }
          if (used.size === 6 && !S.wheelFull) { S.wheelFull = true; volt('العجلة اتملت كلها! إنت «المتحوّل» 🏅'); }
          updateHud();
        };
        add.onclick = submit;
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      },
    };
  };
  return {
    id: 2, name: 'ورشة التحويلات', tag: 'المرحلة 2 · المرونة',
    challenges: FLEX_CHALLENGES.map(mk),
    resultText: () => 'المرونة يعني تبص للمشكلة من زوايا مختلفة. كل صورة طاقة جديدة استخدمتها فتحت باب لحلول جديدة.',
    learn: () => '<b>صور الطاقة الست:</b> الحركية، والحرارية، والضوئية، والصوتية، والكهربية، والكيميائية. أي مشكلة ممكن يتلاقالها حل من كل صورة فيهم.',
  };
}
function wheelSVG(used) {
  const cx = 150, cy = 150, R = 130, n = ENERGY_TYPES.length;
  let s = `<svg class="wheel" viewBox="0 0 300 300" role="img" aria-label="عجلة صور الطاقة">`;
  ENERGY_TYPES.forEach((t, i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => `${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}`;
    const am = (a0 + a1) / 2;
    s += `<path d="M${cx} ${cy} L${p(a0)} A${R} ${R} 0 0 1 ${p(a1)} Z" fill="${t.color}" fill-opacity="${used.has(t.id) ? 1 : 0.15}"/>`;
    s += `<text x="${cx + 82 * Math.cos(am)}" y="${cy + 82 * Math.sin(am)}" text-anchor="middle"><tspan x="${cx + 82 * Math.cos(am)}" dy="-4" font-size="22">${t.icon}</tspan><tspan x="${cx + 82 * Math.cos(am)}" dy="20">${t.name}</tspan></text>`;
  });
  s += `<circle cx="${cx}" cy="${cy}" r="34" fill="#0d1530"/><text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="22" style="font-weight:800">${used.size}/6</text></svg>`;
  return s;
}

// ================= المرحلة 3: الأصالة =================
function stage3() {
  const typesUsed = new Set();
  let rareHere = 0;
  return {
    id: 3, name: 'معمل الاختراع', tag: 'المرحلة 3 · الأصالة',
    challenges: [{
      title: 'دمج المستحيل 🃏', lockDone: true, doneLabel: 'خلصت اختراعاتي',
      text: 'اسحب كارتين: حاجة عادية + صورة طاقة. صمم اختراع بيجمعهم، واكتب اسمه وفكرته، وابني سلسلة تحولات الطاقة فيه، وارسمه. ممكن تعمل أكتر من اختراع!',
      hints: ['الفكرة الغريبة أحسن من الفكرة المعروفة هنا 😉', 'تخيل الحاجة دي في سنة 2100... شكلها هيبقى إزاي؟', 'جرّب تقلب الفكرة: بدل ما الحاجة تستهلك طاقة، خليها تنتج طاقة!'],
      render: (body, doneBtn) => {
        let obj, en, chain = [], drew = false;
        const lab = el('div', 'lab');
        const a = el('div'), b = el('div');
        const deal = el('div', 'deal');
        const redeal = el('button', 'btn ghost', '🔀 اسحب كروت جديدة');
        const dealCards = () => {
          obj = pick(OBJECT_CARDS); en = pick(ENERGY_TYPES);
          deal.innerHTML = `<div class="pcard"><div><div class="pi">${obj.icon}</div><b>${obj.name}</b></div></div><span class="plus">+</span><div class="pcard"><div><div class="pi">${en.icon}</div><b>طاقة ${en.name}</b></div></div>`;
          sfx.soft();
        };
        redeal.onclick = () => { dealCards(); touch(); };
        dealCards();
        a.append(deal, redeal);
        const fName = el('label', '', '<span>اسم الاختراع</span>'); const iName = el('input'); iName.maxLength = 40; fName.appendChild(iName);
        const fIdea = el('label', '', '<span>فكرته: بيعمل إيه وإزاي؟</span>'); const iIdea = el('textarea'); fIdea.appendChild(iIdea);
        const chainBox = el('div', 'chain'); const chainAdd = el('div', 'chip-add');
        const paintChain = () => {
          chainBox.innerHTML = chain.length ? '' : '<small class="sub">دوس على صور الطاقة بالترتيب</small>';
          chain.forEach((id, i) => {
            const t = ENERGY_TYPES.find((x) => x.id === id);
            if (i) chainBox.appendChild(el('span', 'arrow', '←'));
            const c = el('span', 'chip', `${t.icon} ${t.name}`); c.style.background = t.color; chainBox.appendChild(c);
          });
        };
        ENERGY_TYPES.forEach((t) => { const bb = el('button', '', `+ ${t.name}`); bb.type = 'button'; bb.onclick = () => { if (chain.length < 5) { chain.push(t.id); paintChain(); touch(); } }; chainAdd.appendChild(bb); });
        const clr = el('button', '', '✖ امسح'); clr.type = 'button'; clr.onclick = () => { chain = []; paintChain(); }; chainAdd.appendChild(clr);
        paintChain();
        a.append(el('div', '', '<br>'), fName, fIdea, el('span', 'sub', 'سلسلة تحولات الطاقة:'), chainBox, chainAdd);
        // الرسم
        b.appendChild(el('span', 'sub', 'ارسم اختراعك:'));
        const cv = el('canvas'); cv.id = 'pad'; cv.width = 480; cv.height = 360; b.appendChild(cv);
        const ctx = cv.getContext('2d'); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#1d2a58';
        const tools = el('div', 'pad-tools');
        ['#1d2a58', '#ef6c3a', '#f5c22b', '#4fb286', '#3aa0f0', '#e85d9c'].forEach((c, i) => {
          const t = el('button', i ? '' : 'sel'); t.type = 'button'; t.style.background = c; t.setAttribute('aria-label', 'لون');
          t.onclick = () => { ctx.strokeStyle = c; tools.querySelectorAll('button').forEach((x) => x.classList.remove('sel')); t.classList.add('sel'); };
          tools.appendChild(t);
        });
        const clear = el('button', 'btn ghost', 'امسح الرسمة'); clear.style.minHeight = '32px'; clear.style.padding = '2px 12px';
        clear.onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); drew = false; };
        tools.appendChild(clear); b.appendChild(tools);
        let down = false;
        const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
        cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); touch(); });
        cv.addEventListener('pointermove', (e) => { if (!down) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); drew = true; });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => cv.addEventListener(ev, () => { down = false; }));

        const save = el('button', 'btn primary', '💾 سجّل الاختراع');
        const invList = el('div', 'inv-list');
        b.append(el('div', '', '<br>'), save, invList);
        lab.append(a, b); body.appendChild(lab);

        save.onclick = () => {
          touch();
          const n = iName.value.trim(), d = iIdea.value.trim();
          if (!n) { toast('سمّي اختراعك الأول'); iName.focus(); return; }
          if (d.length < 10) { toast('اشرح فكرتك في جملة على الأقل'); iIdea.focus(); return; }
          S.fl += 1;
          if (!typesUsed.has(en.id)) { typesUsed.add(en.id); S.fx += 3; }
          const det = (n.length >= 3 ? 1 : 0) + (chain.length >= 2 ? 1 : 0) + (drew ? 1 : 0);
          S.det += det;
          const full = `${n}: ${d}`;
          let tag;
          if (hasAny(full, INVENTION_COMMON)) { S.or += 2; tag = 'فكرة قليلة +2'; sfx.ok(); }
          else { addRare(full, `اختراع (${obj.name} + ${en.name})`, 0, 5, true); rareHere++; tag = 'فكرة نادرة ✨ +5'; sfx.rare(); }
          const img = drew ? `<img src="${cv.toDataURL('image/png')}" alt="" style="width:64px;border-radius:8px;float:left;background:#fff">` : '';
          S.inventions.push({ name: n, idea: d, obj: obj.name, en: en.name });
          invList.prepend(el('div', 'inv', `${img}<b>${obj.icon} ${esc(n)}</b> — ${tag}<br><small>${esc(d)}</small><div style="clear:both"></div>`));
          toast(tag);
          iName.value = ''; iIdea.value = ''; chain = []; paintChain(); ctx.clearRect(0, 0, cv.width, cv.height); drew = false;
          dealCards();
          doneBtn.disabled = false;
          if (S.inventions.length === 1) volt('اختراع أول عظيم! تقدر تعمل كمان واحد، أو تدوس «خلصت اختراعاتي».');
          updateHud();
        };
      },
    }],
    resultText: () => `سجّلت ${S.inventions.length} اختراع، منهم ${rareHere} فكرة نادرة. الأصالة يعني فكرتك تبقى بتاعتك إنت وبس!`,
    learn: () => '<b>إزاي تطلّع فكرة أصيلة؟</b><ul><li>ادمج حاجتين ملهمش علاقة ببعض.</li><li>اقلب الفكرة: اللي بيستهلك طاقة خليه ينتجها.</li><li>متحكمش على الفكرة الغريبة بسرعة.</li></ul>',
  };
}

// ================= المرحلة 4: المحطة =================
function stage4() {
  const sel = new Set();
  let chosen = [];
  return {
    id: 4, name: 'محطة نورستان', tag: 'التحدي النهائي',
    challenges: [{
      title: 'ابنِ محطة نورستان ⚡', lockDone: true, doneLabel: '⚡ شغّل المحطة',
      text: 'اختار مصادر الطاقة اللي هتشغل المدينة كلها. الشروط: 3 مصادر على الأقل، فيهم مصدر متجدد ومصدر غير متجدد، وفكرة واحدة من عندك مش موجودة في أي مدينة تانية.',
      hints: ['فيه مصادر متجددة كتير: الشمس والرياح والمياه...', 'المحطة محتاجة فكرة من دماغك إنت 💡'],
      render: (body, doneBtn) => {
        const grid = el('div', 'sources');
        STATION_SOURCES.forEach((s) => {
          const b = el('button', 'src', `<span class="si">${s.icon}</span>${s.name}`); b.type = 'button';
          b.onclick = () => { sel.has(s.id) ? sel.delete(s.id) : sel.add(s.id); b.classList.toggle('sel'); sfx.soft(); check(); touch(); };
          grid.appendChild(b);
        });
        const checks = el('ul', 'checks');
        checks.innerHTML = '<li id="c1">3 مصادر طاقة على الأقل (طلاقة)</li><li id="c2">مصدر متجدد + مصدر غير متجدد (مرونة)</li><li id="c3">فكرة أصيلة من عندك للمحطة (أصالة)</li>';
        const f = el('label', 'field', '<span>فكرتك الأصيلة للمحطة</span>'); f.style.maxWidth = '640px';
        const ta = el('textarea'); ta.placeholder = 'مثلًا: طريقة جديدة تولّد بيها كهربا من حاجة في المدينة...'; f.appendChild(ta);
        body.append(grid, checks, f);
        ta.addEventListener('input', () => { check(); touch(); });
        function check() {
          const arr = STATION_SOURCES.filter((s) => sel.has(s.id));
          const c1 = arr.length >= 3, c2 = arr.some((s) => s.renew) && arr.some((s) => !s.renew), c3 = ta.value.trim().length >= 15;
          $('#c1').classList.toggle('ok', c1); $('#c2').classList.toggle('ok', c2); $('#c3').classList.toggle('ok', c3);
          doneBtn.disabled = !(c1 && c2 && c3);
        }
        body._getIdea = () => ta.value.trim();
      },
      onDone: () => {
        chosen = STATION_SOURCES.filter((s) => sel.has(s.id));
        S.fl += chosen.length; S.fx += 6;
        const idea = $('#chBody')._getIdea ? $('#chBody')._getIdea() : '';
        if (idea) { if (hasAny(idea, STATION_COMMON)) S.or += 2; else addRare(idea, 'فكرة المحطة', 0, 5, true); }
        updateHud();
      },
    }],
    resultText: () => 'المدينة كلها نوّرت بفضل أفكارك! 🎉',
    learn: () => {
      const li = chosen.map((s) => `<li>${s.icon} ${s.name}: <b>${s.renew ? 'متجددة ♻️' : 'غير متجددة ⏳'}</b></li>`).join('');
      return `<b>المصادر اللي اخترتها:</b><ul>${li}</ul><b>المتجددة</b> مبتخلصش زي الشمس والرياح، و<b>غير المتجددة</b> بتخلص مع الاستخدام زي الفحم والبترول.`;
    },
  };
}

// ================= الشهادة =================
const TARGET = { fl: 35, fx: 36, or: 35 };
function showCert() {
  show('scr-cert');
  paintCity('#finalCity');
  $('#cName').textContent = S.name; $('#cAvatar').textContent = S.avatar;
  $('#cDate').textContent = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  renderCert();
}
function renderCert() {
  const t = totals();
  const rows = [
    ['fluency', 'fl', '💧 الطلاقة', '#3aa0f0'],
    ['flexibility', 'fx', '🔄 المرونة', '#4fb286'],
    ['originality', 'or', '⭐ الأصالة', '#e0a000'],
  ];
  const m = $('#meters'); m.innerHTML = '';
  let weakest = null, low = 2;
  rows.forEach(([key, k, label, color]) => {
    const pct = Math.min(1, t[k] / TARGET[k]);
    if (pct < low) { low = pct; weakest = key; }
    const r = el('div', 'meter-row', `<span>${label}</span><div class="bar"><i style="background:${color}"></i></div><span>${t[k]}</span>`);
    m.appendChild(r);
    requestAnimationFrame(() => setTimeout(() => { r.querySelector('i').style.width = Math.round(pct * 100) + '%'; }, 100));
  });
  if (t.det) m.appendChild(el('p', 'cert-extra', `✏️ نقاط تفاصيل إضافية على وصف ورسم الاختراعات: <b>+${t.det}</b>`));
  const rareInv = S.rare.filter((r) => r.where.startsWith('اختراع') && r.status !== 'no').length;
  const b1 = S.stage1Ideas >= 12, b2 = S.wheelFull, b3 = rareInv >= 2;
  const badges = [
    [b1, '🌊', 'ينبوع الأفكار', '12 فكرة في المرحلة الأولى'],
    [b2, '🎡', 'المتحوّل', 'ملا عجلة الطاقة كلها'],
    [b3, '🦄', 'المخترع النادر', 'اختراعين نادرين'],
    [b1 && b2 && b3, '🌟', 'نجم نورستان', 'كل الأوسمة'],
  ];
  $('#badges').innerHTML = badges.map(([on, i, n, d]) => `<div class="badge ${on ? '' : 'off'}"><span class="bi">${i}</span><b>${n}</b><br><small>${d}</small></div>`).join('');
  $('#advice').textContent = ADVICE[weakest];
}
$('#replayBtn').onclick = () => { Object.assign(S, newState(), { muted: S.muted }); lastTotals = { fl: 0, fx: 0, or: 0 }; updateHud(); $('#hud').classList.add('hidden'); $('#playerName').value = ''; renderAvatars(); show('scr-create'); };

// ================= لوحة المعلم =================
$('#teacherBtn').onclick = () => { renderTeacher(); show('scr-teacher'); };
$('#teacherDone').onclick = () => { updateHud(); showCert(); };
function renderTeacher() {
  const box = $('#teacherList'); box.innerHTML = '';
  if (!S.rare.length) { box.appendChild(el('p', 'note', 'مفيش أفكار محتاجة مراجعة.')); return; }
  S.rare.forEach((r) => {
    const row = el('div', 't-item');
    const pts = r.fl ? `+${r.fl} طلاقة و+${r.or} أصالة لو اتقبلت` : `+${r.or} أصالة`;
    row.innerHTML = `<p>${esc(r.text)}<small>${esc(r.where)} · ${pts}${r.provisional ? ' · محسوبة مبدئيًا' : ' · مش محسوبة لحد ما تتقبل'}</small></p>`;
    const yes = el('button', 'yes' + (r.status === 'yes' ? ' on' : ''), '✔ مقبولة');
    const no = el('button', 'no' + (r.status === 'no' ? ' on' : ''), '✖ مرفوضة');
    yes.onclick = () => { r.status = r.status === 'yes' ? 'pending' : 'yes'; renderTeacher(); updateHud(); };
    no.onclick = () => { r.status = r.status === 'no' ? 'pending' : 'no'; renderTeacher(); updateHud(); };
    row.append(yes, no); box.appendChild(row);
  });
}
