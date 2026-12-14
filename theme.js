(function () {
  const KEY = 'woahUI';
  const DEF = { ui: 'woah', theme: 'system', motion: 'auto' };
  const html = document.documentElement;
  let P = Object.assign({}, DEF);
  try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const mqDark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener() {} };
  const mqCalm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {} };
  const PHOTOS = ['img/p1.webp', 'img/p2.webp', 'img/p3.webp', 'img/p4.webp', 'img/p5.webp', 'img/p6.webp'];
  const FACES = [12, 45, 40, 15, 35, 42];   // how far down each photo the faces are, so a short header still shows them

  function resolved() {
    return {
      ui: P.ui === 'retro' || P.ui === 'ledger' || P.ui === 'tide' ? P.ui : 'woah',
      theme: P.theme === 'light' || P.theme === 'dark' ? P.theme : (mqDark.matches ? 'dark' : 'light'),
      motion: P.motion === 'max' || P.motion === 'full' || P.motion === 'reduced' || P.motion === 'off' ? P.motion : (mqCalm.matches ? 'reduced' : 'full'),
    };
  }
  function apply(animate) {
    const r = resolved();
    if (animate && r.motion !== 'off') { html.classList.add('w-switching'); setTimeout(() => html.classList.remove('w-switching'), 450); }
    html.dataset.ui = r.ui; html.dataset.theme = r.theme; html.dataset.motion = r.motion;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; (document.head || html).appendChild(m); }
    m.content = r.ui === 'woah' ? (r.theme === 'dark' ? '#04212F' : '#F5F1E8') : r.ui === 'ledger' ? (r.theme === 'dark' ? '#1B2F4A' : '#1F4E8C') : r.ui === 'tide' ? (r.theme === 'dark' ? '#021A22' : '#0A4F5E') : (r.theme === 'dark' ? '#0e171b' : '#f4f7f8');
    if (document.body) decorate();
    drawPanel();
  }
  function save(patch) { Object.assign(P, patch); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} apply(true); }
  mqDark.addEventListener && mqDark.addEventListener('change', () => { if (P.theme === 'system') apply(true); });
  mqCalm.addEventListener && mqCalm.addEventListener('change', () => { if (P.motion === 'auto') apply(false); });
  apply(false);
  let BOOT = false;
  try { BOOT = !!localStorage.getItem('woahKey') && !!localStorage.getItem('woahEmail'); } catch (e) {}
  const MAX = () => html.dataset.motion === 'max';   // the loading screen and page-change animation are only in Max
  if (!MAX()) BOOT = false;
  if (BOOT) html.classList.add('w-boot');
  const CAME_BY_LINK = (() => { try { const v = sessionStorage.getItem('wNav'); sessionStorage.removeItem('wNav'); return !!v && Date.now() - Number(v) < 8000; } catch (e) { return false; } })();
  if (CAME_BY_LINK && MAX()) html.classList.add('w-arrive');

  // decoration (WOAH UI only)
  // logo rotates every 2 min, same on every device
  const LOGOS = [''].concat(Array.from({ length: 9 }, (_, i) => 'img/logos/logo-' + String(i + 1).padStart(2, '0') + '.webp'));
  const LOGO_MS = 120000;
  const logoNow = () => Math.floor(Date.now() / LOGO_MS) % LOGOS.length;
  function logoSlide(i, on) {
    return i === 0 ? `<span class="w-slide${on ? ' on' : ''}" data-i="0"><img class="w-logo w-logo-light" src="img/logo-light.webp" alt="WOAH Festival" width="180" height="86"><img class="w-logo w-logo-dark" src="img/logo-dark.webp" alt="WOAH Festival" width="180" height="81"></span>`
      : `<span class="w-slide alt${on ? ' on' : ''}" data-i="${i}"><img class="w-alt w-alt-light" src="${LOGOS[i]}" alt="WOAH Festival"><img class="w-alt w-alt-dark" src="${LOGOS[i].replace('.webp', '-dark.webp')}" alt="WOAH Festival"></span>`;
  }
  function logoHTML() { return `<span class="w-rot">${logoSlide(logoNow(), true)}</span>`; }
  let logoTimer = null;
  function logoTick() {
    const i = logoNow(), rots = document.querySelectorAll('.w-rot');
    const swap = () => rots.forEach(r => {
      const old = r.querySelector('.w-slide.on'); if (old && Number(old.dataset.i) === i) return;
      r.insertAdjacentHTML('beforeend', logoSlide(i, false));
      const nw = r.lastElementChild; void nw.offsetWidth;   // start from hidden so the fade runs
      nw.classList.add('on'); if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 1600); }
    });
    if (rots.length && i) { const im = new Image(); im.onload = im.onerror = swap; im.src = html.dataset.theme === 'dark' ? LOGOS[i].replace('.webp', '-dark.webp') : LOGOS[i]; } else swap();
    logoTimer = setTimeout(logoTick, LOGO_MS - (Date.now() % LOGO_MS) + 50);
  }
  function startLogos() { if (!logoTimer) logoTimer = setTimeout(logoTick, LOGO_MS - (Date.now() % LOGO_MS) + 50); }
  function decorateLogos(root) {
    (root || document).querySelectorAll('h1 > span:first-child').forEach(s => {
      if (s.dataset.w || s.textContent.trim() !== 'WOAH') return;
      s.dataset.w = '1'; s.classList.add('w-mark');
      s.insertAdjacentHTML('afterend', logoHTML());
      s.parentNode.classList.add('w-h1');
      const sib = s.parentNode.querySelectorAll('img.w-logo, img.w-alt');
      sib.forEach(i => { i.decoding = 'async'; });
      startLogos();
      if (!sessionStorage.getItem('wLogoSeen')) { s.parentNode.classList.add('w-reveal'); try { sessionStorage.setItem('wLogoSeen', '1'); } catch (e) {} }
    });
  }
  let heroTimer = null;
  function hero() {
    const app = document.getElementById('app');
    if (!app || document.querySelector('.w-hero')) return;
    const h = document.createElement('div');
    h.className = 'w-hero'; h.setAttribute('aria-hidden', 'true');
    const start = Math.floor(Date.now() / 86400000) % PHOTOS.length;   // a different photo leads each day
    h.innerHTML = PHOTOS.map((src, i) => { const k = (start + i) % PHOTOS.length; return `<div class="w-ph${i === 0 ? ' on' : ''}" data-src="${PHOTOS[k]}" style="background-position:center ${FACES[k]}%"></div>`; }).join('');
    app.insertBefore(h, app.firstChild);
    const ph = [...h.children];
    ph[0].style.backgroundImage = `url(${ph[0].dataset.src})`;
    setTimeout(() => ph.forEach(p => { p.style.backgroundImage = `url(${p.dataset.src})`; }), 1500);   // the rest after the page has loaded
    let i = 0;
    clearInterval(heroTimer);
    heroTimer = setInterval(() => {
      if (document.hidden || html.dataset.motion === 'off' || html.dataset.ui !== 'woah') return;
      ph[i].classList.remove('on'); i = (i + 1) % ph.length; ph[i].classList.add('on');
    }, 8000);
  }
  function loginBg() {
    if (document.querySelector('.w-loginbg')) return;
    const b = document.createElement('div');
    b.className = 'w-loginbg'; b.setAttribute('aria-hidden', 'true');
    b.style.backgroundImage = `url(${PHOTOS[Math.floor(Date.now() / 86400000) % PHOTOS.length]})`;
    document.body.insertBefore(b, document.body.firstChild);
  }
  function watchLogin() {
    const app = document.getElementById('app'), login = document.getElementById('login');
    if (!app || !login) return;
    const sync = () => {
      const inApp = getComputedStyle(app).display !== 'none';
      const was = html.classList.contains('w-in-login');
      html.classList.toggle('w-in-login', !inApp);
      if (was && inApp) {   // just logged in: the colour comes back, then the photo makes way for the page
        html.classList.add('w-unlock'); setTimeout(() => html.classList.remove('w-unlock'), 1400);
        firstRender = Date.now();
      }
    };
    sync();
    new MutationObserver(sync).observe(app, { attributes: true, attributeFilter: ['style'] });
  }

  // animations
  let firstRender = Date.now(), lastAction = 0;
  const ANIM = '.card, .hitem, .gap, .pp-item, .banner, .msg, .owner-h, .c-sec, .flow .card, .confirm, .okbox, .waitfor, .checkbox';
  let lastDir = 1;
  document.addEventListener('click', e => {
    const t = e.target.closest('button, a, .chip, label, select'); if (!t) return;
    lastAction = Date.now();
    html.classList.add('w-acted'); clearTimeout(html._wa); html._wa = setTimeout(() => html.classList.remove('w-acted'), 900);
    const grp = t.closest('.tabs, .seg, .c-nav, .w-seg');
    if (grp) { const items = [...grp.querySelectorAll('button, a')]; const now = items.indexOf(t), was = items.findIndex(x => x.classList.contains('active') || x.classList.contains('on') || x.classList.contains('here')); lastDir = now >= was ? 1 : -1; }
    else lastDir = 1;
  }, true);
  document.addEventListener('change', () => { lastAction = Date.now(); }, true);
  function animateNodes(nodes) {
    const m = html.dataset.motion;
    if (m === 'off' || !moves()) return;
    let n = 0;
    nodes.forEach(el => {
      if (el.dataset.wIn) return;
      el.dataset.wIn = '1';
      if (el.closest('.w-hero, .w-panel')) return;
      el.style.setProperty('--wi', Math.min(n++, 14));
      el.classList.remove('w-in'); void el.offsetWidth; el.classList.add('w-in');
    });
  }
  function countUp(root) {
    if (!/^(full|max)$/.test(html.dataset.motion) || !moves()) return;
    (root || document).querySelectorAll('.stat .n').forEach(el => {
      if (el.dataset.wCount) return;
      el.dataset.wCount = '1';
      const t = el.textContent.trim(); if (!/^\d{1,5}$/.test(t)) return;
      const to = Number(t); if (!to) return;
      const t0 = performance.now(), dur = 700;
      const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); else el.textContent = t; };
      requestAnimationFrame(step);
    });
  }
  function onMutations(muts) {
    const fresh = Date.now() - firstRender < 4000 || Date.now() - lastAction < 900;
    const add = [];
    muts.forEach(m => m.addedNodes.forEach(nd => {
      if (nd.nodeType !== 1) return;
      decorateLogos(nd.parentNode || nd);
      if (!fresh) { nd.matches && nd.matches(ANIM) && (nd.dataset.wIn = '1'); nd.querySelectorAll && nd.querySelectorAll(ANIM).forEach(x => { x.dataset.wIn = '1'; }); return; }
      if (nd.matches && nd.matches(ANIM)) add.push(nd);
      nd.querySelectorAll && nd.querySelectorAll(ANIM).forEach(x => add.push(x));
    }));
    if (add.length) animateNodes(add);
    if (fresh) countUp();
    if (Date.now() - lastAction < 900 && moves() && html.dataset.motion !== 'off') {
      const areas = new Set();
      muts.forEach(m => {
        const t = m.target;
        if (t.nodeType !== 1 || !m.addedNodes.length || /^(BUTTON|SPAN|A|B|I|SMALL|OPTION|SELECT|LABEL|TEXTAREA|INPUT)$/.test(t.tagName)) return;
        if (t.closest('header, nav, .w-panel, .w-load, .w-hero, .tabs, .seg') || t === document.body) return;
        if (t.offsetHeight < 50) return;
        areas.add(t);
      });
      [...areas].filter(a => ![...areas].some(b => b !== a && b.contains(a))).forEach(swap);
    }
  }
  function swap(el) {
    el.style.setProperty('--wdx', (lastDir * 18) + 'px');
    el.classList.remove('w-swap'); void el.offsetWidth; el.classList.add('w-swap');
    let n = 0;
    el.querySelectorAll(':scope > *, :scope > table > tbody > tr, :scope tbody > tr').forEach(c => { if (n > 14) return; c.style.setProperty('--wi', n++); c.classList.remove('w-row'); void c.offsetWidth; c.classList.add('w-row'); });
    setTimeout(() => el.classList.remove('w-swap'), 700);
  }
  function moves() { return html.dataset.ui === 'woah' || html.dataset.ui === 'tide'; }

  // tide: light moving on water behind the page title
  let seaEl = null, seaRaf = 0, seaTimer = null;
  function sea() {
    if (html.dataset.ui !== 'tide') {
      if (seaEl) { cancelAnimationFrame(seaRaf); clearInterval(seaTimer); seaEl.remove(); seaEl = null; }
      return;
    }
    if (seaEl || !document.body) return;
    seaEl = document.createElement('div'); seaEl.className = 't-sea'; seaEl.setAttribute('aria-hidden', 'true');
    const pi = Math.floor(Date.now() / 86400000) % PHOTOS.length;
    seaEl.innerHTML = `<div class="t-ph" style="background-image:url(${PHOTOS[pi]});background-position:center ${FACES[pi]}%"></div><div class="t-tint"></div>`;
    const cv = document.createElement('canvas'); seaEl.appendChild(cv);
    document.body.insertBefore(seaEl, document.body.firstChild);
    const g = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!g) return;
    const FS = `precision highp float;
uniform float t; uniform vec2 r; uniform float k; uniform float px;
void main() {
  vec2 uv = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y) * px;
  vec2 p = mod(uv / 460.0 * 6.2832, 6.2832) - 250.0, i = p;
  float c = 1.0, tm = t * 0.35 + 23.0;
  for (int n = 0; n < 4; n++) {
    float tt = tm * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005)));
  }
  c = min(pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0), 1.0);
  gl_FragColor = vec4(vec3(0.47, 0.88, 0.84) * c * k, 1.0);
}`;
    const sh = (type, src) => { const o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 v; void main() { gl_Position = vec4(v, 0.0, 1.0); }'));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS));
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return;
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const vl = g.getAttribLocation(pr, 'v'); g.enableVertexAttribArray(vl); g.vertexAttribPointer(vl, 2, g.FLOAT, false, 0, 0);
    const U = n => g.getUniformLocation(pr, n), uT = U('t'), uR = U('r'), uK = U('k'), uP = U('px');
    const S = 2, el = seaEl;
    let last = 0;
    function size() {
      const full = html.classList.contains('w-in-login');
      const hd = document.querySelector('#app > header');
      el.classList.toggle('full', full);
      const H = full ? innerHeight : (hd && hd.offsetParent ? Math.ceil(hd.getBoundingClientRect().bottom + scrollY) : 0);
      if (!full) el.style.height = H + 'px';
      const w = Math.max(1, Math.ceil(innerWidth / S)), h = Math.max(1, Math.ceil(H / S));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); }
    }
    function draw(t) {
      if (cv.height < 2) return;
      const dark = html.dataset.theme === 'dark';
      g.uniform1f(uT, t / 1000); g.uniform2f(uR, cv.width, cv.height); g.uniform1f(uP, S);
      g.uniform1f(uK, dark ? .5 : .65);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    function loop(t) {
      if (el !== seaEl) return;
      seaRaf = requestAnimationFrame(loop);
      if (document.hidden || !/^(full|max)$/.test(html.dataset.motion) || t - last < 33) return;
      last = t; draw(t);
    }
    size(); draw(performance.now());
    seaRaf = requestAnimationFrame(loop);
    addEventListener('resize', () => { if (el === seaEl) { size(); draw(performance.now()); } });
    seaTimer = setInterval(() => { size(); if (!/^(full|max)$/.test(html.dataset.motion)) draw(20000); }, 800);
  }

  // settings panel
  const GEAR = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>';
  function drawPanel() {
    const p = document.getElementById('wPanel'); if (!p) return;
    const opt = (k, v, label) => `<button type="button" target="_self" class="${(P[k] === v || (k === 'motion' && v === 'full' && P.motion === 'auto' && !mqCalm.matches) || (k === 'motion' && v === 'reduced' && P.motion === 'auto' && mqCalm.matches)) ? 'on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    p.innerHTML = `<div class="w-ph-h">Look</div><div class="w-seg">${opt('ui', 'woah', 'WOAH')}${opt('ui', 'tide', 'Tide')}${opt('ui', 'ledger', 'Ledger')}${opt('ui', 'retro', 'Retro')}</div>
      <div class="w-ph-h">Theme</div><div class="w-seg">${opt('theme', 'light', 'Light')}${opt('theme', 'dark', 'Dark')}${opt('theme', 'system', 'System')}</div>
      <div class="w-ph-h">Animations</div><div class="w-seg">${opt('motion', 'max', 'Max')}${opt('motion', 'full', 'Full')}${opt('motion', 'reduced', 'Calm')}${opt('motion', 'off', 'Off')}</div>
      <div class="w-ph-note">Max adds a loading screen and page-change animation. Saved on this device only.${mqCalm.matches ? ' Your device asks for less motion, so Calm is the default.' : ''}</div>`;
  }
  function gear() {
    if (document.getElementById('wGear')) return;
    const b = document.createElement('button');
    b.id = 'wGear'; b.type = 'button'; b.className = 'w-gear'; b.title = 'Look & theme'; b.setAttribute('aria-label', 'Look and theme settings'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('target', '_self');
    b.innerHTML = GEAR;
    const p = document.createElement('div'); p.id = 'wPanel'; p.className = 'w-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Look and theme');
    const r = document.getElementById('refresh');
    if (r && r.parentNode) { r.parentNode.insertBefore(b, r.nextSibling); } else { b.classList.add('w-gear-float'); document.body.appendChild(b); }
    document.body.appendChild(p);
    const place = () => { const rc = b.getBoundingClientRect(); p.style.top = (rc.bottom + window.scrollY + 8) + 'px'; p.style.right = Math.max(12, document.documentElement.clientWidth - rc.right) + 'px'; };
    b.addEventListener('click', e => { e.stopPropagation(); const open = !p.classList.contains('open'); if (open) { drawPanel(); place(); } p.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); });
    p.addEventListener('click', e => { e.stopPropagation(); const x = e.target.closest('button[data-k]'); if (!x) return; save({ [x.dataset.k]: x.dataset.v }); place(); });
    document.addEventListener('click', () => { p.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { p.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
    window.addEventListener('resize', () => { if (p.classList.contains('open')) place(); });
    // the login screen has no Refresh button: keep a floating gear there
    const login = document.getElementById('login');
    if (login && r) {
      const f = b.cloneNode(true); f.id = 'wGearLogin'; f.classList.add('w-gear-float', 'w-only-login');
      document.body.appendChild(f);
      f.addEventListener('click', e => { e.stopPropagation(); drawPanel(); const rc = f.getBoundingClientRect(); p.style.top = (rc.bottom + window.scrollY + 8) + 'px'; p.style.right = '16px'; p.classList.toggle('open'); });
    }
  }

  // loader
  const MSGS = ['Asking Chris…', 'Reading the WOAH inbox…', 'Checking the Planner…', 'Counting reminders…', 'Lining up the emails…', 'Almost there…'];
  // login lines
  const LOGIN_FIRST = "Asking Chris if you're allowed in…";
  const LOGIN_FUN = [
    'Chris is checking the guest list…', 'Making sure you’re not a cartoon fish…', 'Fun fact: every letter in the WOAH logo is a different sea creature.',
    'The W is coral. The O is a wave.', 'The A is an octopus tentacle. Look closely.', 'And the H? That’s an eel.', 'This year’s theme is REEF: Reconnect, Educate, Experience, Fun.',
    'WOAH 2027 is the 7th edition. Sanur, February.', 'Bring the colour back.', 'Chris is waking up the eel in the H…', 'Asking the octopus to let go of the A…',
    'Counting how many emails Chris read today…', 'Polishing the waves…', 'Coral grows on the coral before it. So does WOAH.', 'Rule #1 of WOAH design: no cartoon fish. Ever.',
  ];
  const PAGE_JOKES = [
    'Chris is on his third coffee…', 'Untangling the octopus…', 'Telling the eel to sit still…', 'Checking nobody drew a cartoon fish…',
    'Chris says hi. He’s busy.', 'Bringing the colour back…', 'Asking the coral nicely…', 'Chris pretends this is easy…',
    'Waking up the wave in the O…', 'Reminding Chris who’s boss…',
  ];
  function pageMsgs() {   // the normal lines in order, with a couple of jokes sneaked in
    const j = PAGE_JOKES.slice().sort(() => Math.random() - .5);
    return [MSGS[0], MSGS[1], j[0], MSGS[2], MSGS[3], j[1], MSGS[4], MSGS[5]];
  }
  let MSGSET = MSGS, loginNext = false, Llogin = false;
  let L = null, Lp = 0, Lt0 = 0, Lraf = 0, Lmsg = 0, Lbig = false, Lopen = 0, bigNext = BOOT, bootDone = !BOOT;
  function loaderEl() {
    if (L) return L;
    L = document.createElement('div'); L.className = 'w-load'; L.id = 'wLoad'; L.setAttribute('role', 'status'); L.setAttribute('aria-live', 'polite');
    L.innerHTML = `<div class="w-load-box"><div class="w-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="w-ring-bg" cx="60" cy="60" r="52"/><circle class="w-ring-fg" cx="60" cy="60" r="52"/></svg><img src="img/chris.webp" alt="Chris"></div>
      <div class="w-load-pct"><span>0</span>%</div><div class="w-load-msg">${MSGS[0]}</div></div>`;
    document.body.appendChild(L);
    const bar = document.createElement('div'); bar.className = 'w-bar'; bar.id = 'wBar'; document.body.appendChild(bar);
    return L;
  }
  function paint() {
    const el = loaderEl(), k = Math.round(Lp);
    el.querySelector('.w-load-pct span').textContent = k;
    el.style.setProperty('--wp', (Lp / 100).toFixed(3)); html.style.setProperty('--wp', (Lp / 100).toFixed(3));
    document.getElementById('wBar').style.transform = `scaleX(${(Lp / 100).toFixed(3)})`;
  }
  function tick() {
    const t = (performance.now() - Lt0) / 1000;
    Lp = Math.max(Lp, 94 * (1 - Math.exp(-t / 2.3)));
    if (Lfin) { const k = Math.min(1, (performance.now() - Lfin.t) / 2000); Lp = Lfin.from + (100 - Lfin.from) * (1 - Math.pow(1 - k, 2)); }   // eases to 94%, then 2 s to 100% once Chris answers
    const m = Math.min(MSGSET.length - 1, Math.floor(t / (Llogin ? 2.2 : 1.4)));
    if (m !== Lmsg) { Lmsg = m; const e = L.querySelector('.w-load-msg'); e.classList.remove('w-msg-in'); void e.offsetWidth; e.textContent = MSGSET[m]; e.classList.add('w-msg-in'); }
    paint(); Lraf = requestAnimationFrame(tick);
  }
  function startLoad() {
    if (!document.body) return;
    const big = bigNext && MAX(); bigNext = false;
    const isLogin = loginNext; loginNext = false;
    Lopen++;
    if (Lopen > 1 && !big) return;
    loaderEl(); cancelAnimationFrame(Lraf);
    Lp = 0; Lt0 = performance.now(); Lmsg = 0; Lbig = big || Lbig;
    Llogin = isLogin; html.classList.toggle('w-login-load', isLogin);
    MSGSET = isLogin ? [LOGIN_FIRST].concat(LOGIN_FUN.slice().sort(() => Math.random() - .5)) : pageMsgs();
    L.querySelector('.w-load-msg').textContent = MSGSET[0];
    html.classList.toggle('w-loading-big', Lbig); html.classList.add('w-loading');
    Lraf = requestAnimationFrame(tick);
  }
  let Lhold = 0, Lfin = null;
  function endLoad() {
    Lopen = Math.max(0, Lopen - 1); if (Lopen) return;
    if (Llogin && !Lhold && Lbig) {   // stay 2 s longer at login so the lines get a turn
      Lfin = { t: performance.now(), from: Lp };
      Lhold = setTimeout(() => { Lhold = 0; Lfin = null; Llogin = false; if (!Lopen) { Lopen = 1; endLoad(); } }, 2000);
      return;
    }
    cancelAnimationFrame(Lraf); Lp = 100; if (L) paint();
    setTimeout(() => {
      if (Lbig && bootDone) { html.classList.add('w-booted'); setTimeout(() => html.classList.remove('w-booted'), 1200); }   // the page rises in only once the loader is at 100%
      html.classList.remove('w-loading', 'w-loading-big', 'w-arrive', 'w-leaving', 'w-login-load'); Lbig = false;
      if (!bootDone) { bootDone = true; html.classList.remove('w-boot'); html.classList.add('w-booted'); setTimeout(() => html.classList.remove('w-booted'), 1200); firstRender = Date.now(); }
    }, Lbig ? 180 : 120);
  }
  const _fetch = window.fetch;
  window.fetch = function (u) {
    if (!/script\.google(usercontent)?\.com\/macros/.test(String(u && u.url || u))) return _fetch.apply(this, arguments);
    startLoad();
    return _fetch.apply(this, arguments).then(r => { endLoad(); return r; }, e => { endLoad(); throw e; });
  };
  document.addEventListener('click', e => { if (e.target.closest('#refresh')) bigNext = true; }, true);
  document.addEventListener('submit', e => { if (e.target.closest('#login')) { bigNext = true; loginNext = true; } }, true);

  // page change
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const tgt = (a.getAttribute('target') || (document.querySelector('base[target]') || {}).target || '_self');
    if (tgt !== '_self' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || (url.pathname === location.pathname && url.search === location.search)) return;
    if (!MAX()) return;
    e.preventDefault();
    try { sessionStorage.setItem('wNav', String(Date.now())); } catch (er) {}
    html.classList.add('w-leaving');
    loaderEl(); Lp = 0; paint(); L.querySelector('.w-load-msg').textContent = MSGS[0];
    setTimeout(() => { location.href = url.href; }, 220);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) html.classList.remove('w-leaving', 'w-loading', 'w-loading-big'); });

  let decorated = false;
  function decorate() {
    if (!document.body) return;
    gear();
    decorateLogos();
    if (html.dataset.ui === 'woah') { hero(); loginBg(); }
    sea();
    if (!decorated) {
      decorated = true;
      watchLogin();
      loaderEl(); paint();
      if (BOOT) { setTimeout(() => { if (!bootDone && !Lopen) { bootDone = true; html.classList.remove('w-boot', 'w-arrive'); firstRender = Date.now(); } }, 2500); }
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
      animateNodes([...document.querySelectorAll(ANIM)]);
      countUp();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorate); else decorate();

  // feedback: what you pressed pops, what you picked lights up, saving pulses, errors shake
  const FB = { btn: null, on: '', at: 0 };
  const fbAdd = (el, cls, ms) => { if (!el || !el.isConnected) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['_' + cls]); el['_' + cls] = setTimeout(() => el.classList.remove(cls), ms); };
  const fbFind = () => FB.btn && FB.btn.isConnected ? FB.btn : (FB.on ? [...document.querySelectorAll('[onclick]')].find(x => x.getAttribute('onclick') === FB.on && x.offsetParent) : null);
  const picked = el => el && (el.matches('.on, .active, .sel, .selected, [aria-selected="true"], [aria-pressed="true"]') || !!el.querySelector('input:checked'));
  document.addEventListener('click', e => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;   // typing in a box: no bounce
    const t = e.target.closest('button, a.btn, .chip, [role="tab"], .m-list > label'); if (!t || t.closest('nav.pages, .w-panel')) return;
    const r = t.getBoundingClientRect(); if (r.width * r.height > 90000) return;   // never bounce big cards or panels
    FB.btn = t; FB.on = t.getAttribute('onclick') || ''; FB.at = Date.now();
    setTimeout(() => { const el = fbFind(); if (el && !el.classList.contains('w-shake')) fbAdd(el, picked(el) ? 'w-pick' : 'w-tap', 450); }, 40);
  }, true);   // before the page's own onclick, so errors it shows are tied to this press
  window.woahFb = {
    start() {
      if (Date.now() - FB.at > 1500) return null;
      let el = fbFind(), timer = setTimeout(() => { el = fbFind() || el; if (el && el.isConnected) el.classList.add('w-busy'); }, 200);
      const done = () => { clearTimeout(timer); document.querySelectorAll('.w-busy').forEach(x => x.classList.remove('w-busy')); };
      return { ok() { done(); const b = fbFind(); if (b) fbAdd(b, 'w-ok', 800); }, bad() { done(); const b = fbFind(); if (b) fbAdd(b, 'w-shake', 700); } };
    },
    shake(el) { fbAdd(el, 'w-shake', 700); }
  };
  // an error message appears or changes: shake it, and the button just pressed
  const ERRS = '.err, [id$="Err"], [id$="err"], .warnline, .banner.bad';
  const errText = new WeakMap(), shookAt = new Map();   // the same message redrawn without a new press doesn't shake again
  new MutationObserver(muts => {
    const seen = new Set();
    muts.forEach(m => {
      const n = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      const hits = [];
      if (n && n.closest) { const c = n.closest(ERRS); if (c) hits.push(c); }
      m.addedNodes.forEach(a => { if (a.nodeType === 1) { if (a.matches(ERRS)) hits.push(a); a.querySelectorAll(ERRS).forEach(x => hits.push(x)); } });
      hits.forEach(h => seen.add(h));
    });
    seen.forEach(h => {
      const t = (h.textContent || '').trim();
      if (!t || errText.get(h) === t || !h.offsetParent) { errText.set(h, t); return; }
      errText.set(h, t);
      if ((shookAt.get(t) || 0) > FB.at) return;
      shookAt.set(t, Date.now());
      fbAdd(h, 'w-shake', 700);
      if (Date.now() - FB.at < 1500) { const b = fbFind(); if (b) fbAdd(b, 'w-shake', 700); }
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  // a "couldn't / can't" popup right after a press: shake the button too
  const nativeAlert = window.alert.bind(window);
  window.alert = msg => { if (Date.now() - FB.at < 3000 && /couldn|can't|cannot|not |error|failed|wrong|check |pick |type |say /i.test(String(msg))) { const b = fbFind(); if (b) setTimeout(() => fbAdd(b, 'w-shake', 700), 30); } return nativeAlert(msg); };
})();
