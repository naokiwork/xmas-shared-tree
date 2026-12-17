(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const STORE = 'shared-tree-v1';
  const svg = $('#tree');

  // ツリーの形（src/worker.js と同じ）
  const APEX_Y = 150, BASE_Y = 980, HALF_W = 400;
  const onTree = (x, y) => y >= 205 && y <= 965 && Math.abs(x - 500) <= ((y - APEX_Y) / (BASE_Y - APEX_Y)) * HALF_W - 14;

  const KINDS = [
    ['ball', 'ボール'], ['star', 'ほし'], ['bell', 'ベル'], ['cane', 'キャンディ'], ['snow', 'ゆき'], ['heart', 'ハート'], ['gift', 'プレゼント'],
  ];
  const KIND_NAME = Object.fromEntries(KINDS);
  const COLORS = ['#e63946', '#ffd166', '#4cc9f0', '#f72585', '#b5e48c', '#ffffff', '#c77dff'];

  // ---------------- 自分の設定 ----------------
  const A = ['ふわふわ', 'きらきら', 'ぽかぽか', 'もこもこ', 'わくわく', 'にこにこ', 'ほくほく', 'るんるん'];
  const B = ['トナカイ', 'ゆきだるま', 'ペンギン', 'シロクマ', 'こびと', 'サンタ', 'ねこ', 'うさぎ', 'リス', 'ふくろう'];
  const randomName = () => A[(Math.random() * A.length) | 0] + B[(Math.random() * B.length) | 0];
  let me = {};
  try { me = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* 初回 */ }
  me.name = me.name || randomName();
  me.kind = me.kind || 'ball';
  me.color = me.color || COLORS[(Math.random() * COLORS.length) | 0];
  me.id = me.id || Math.random().toString(36).slice(2, 10);
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(me)); } catch { /* 保存なしでも遊べる */ } };
  persist();

  // ---------------- SVG の部品 ----------------
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function darker(hex, k = 0.7) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.round(v * k).toString(16).padStart(2, '0');
    return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
  }
  // 飾りの形。中心 (0,0)、半径30くらい
  function ornament(kind, color, parent) {
    const g = el('g', {}, parent);
    const dk = darker(color);
    switch (kind) {
      case 'ball':
        el('rect', { x: -7, y: -38, width: 14, height: 9, rx: 2, fill: '#c9a227' }, g);
        el('circle', { r: 28, fill: color, stroke: dk, 'stroke-width': 3 }, g);
        el('path', { d: 'M-26 -4 Q0 8 26 -4', fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 4 }, g);
        el('circle', { r: 28, fill: 'url(#ballShine)' }, g);
        break;
      case 'star':
        el('path', { d: 'M0 -32 L9 -10 L32 -9 L14 6 L20 30 L0 17 L-20 30 L-14 6 L-32 -9 L-9 -10 Z', fill: color, stroke: dk, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
        el('circle', { cx: -6, cy: -8, r: 5, fill: 'rgba(255,255,255,.7)' }, g);
        break;
      case 'bell':
        el('path', { d: 'M-24 18 Q-24 -24 0 -28 Q24 -24 24 18 L30 24 L-30 24 Z', fill: color, stroke: dk, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
        el('circle', { cy: 28, r: 7, fill: dk }, g);
        el('path', { d: 'M-8 -32 Q0 -42 8 -32', fill: 'none', stroke: '#c9a227', 'stroke-width': 4 }, g);
        el('path', { d: 'M-12 -12 Q-14 4 -12 12', fill: 'none', stroke: 'rgba(255,255,255,.6)', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
        break;
      case 'cane': {
        const d = 'M8 32 L8 -14 Q8 -32 -8 -32 Q-22 -32 -22 -18';
        el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 13, 'stroke-linecap': 'round' }, g);
        el('path', { d, fill: 'none', stroke: color === '#ffffff' ? '#e63946' : color, 'stroke-width': 13, 'stroke-linecap': 'round', 'stroke-dasharray': '7 9' }, g);
        break;
      }
      case 'snow':
        for (let i = 0; i < 3; i++) {
          el('path', { d: 'M0 -30 L0 30 M-7 -22 L0 -15 L7 -22 M-7 22 L0 15 L7 22', stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none', transform: `rotate(${i * 60})` }, g);
        }
        el('circle', { r: 5, fill: color }, g);
        break;
      case 'heart':
        el('path', { d: 'M0 28 C-36 4 -30 -28 -12 -28 C-4 -28 0 -20 0 -16 C0 -20 4 -28 12 -28 C30 -28 36 4 0 28 Z', fill: color, stroke: dk, 'stroke-width': 3 }, g);
        el('ellipse', { cx: -13, cy: -14, rx: 6, ry: 4, fill: 'rgba(255,255,255,.6)', transform: 'rotate(-30 -13 -14)' }, g);
        break;
      case 'gift':
        el('rect', { x: -26, y: -16, width: 52, height: 44, rx: 4, fill: color, stroke: dk, 'stroke-width': 3 }, g);
        el('rect', { x: -5, y: -16, width: 10, height: 44, fill: color === '#ffd166' ? '#e63946' : '#ffd166' }, g);
        el('path', { d: 'M0 -16 Q-18 -36 -20 -20 Q-18 -14 0 -16 Q18 -14 20 -20 Q18 -36 0 -16', fill: color === '#ffd166' ? '#e63946' : '#ffd166' }, g);
        break;
    }
    return g;
  }

  // ---------------- ツリーを描く ----------------
  function drawTree() {
    const body = $('#treeBody');
    el('ellipse', { class: 'ground', cx: 500, cy: 1072, rx: 380, ry: 26 }, body);
    el('rect', { class: 'trunk', x: 462, y: 960, width: 76, height: 70, rx: 6 }, body);
    el('path', { class: 'pot', d: 'M390 1010 L610 1010 L590 1080 L410 1080 Z' }, body);
    el('rect', { class: 'pot-band', x: 384, y: 1004, width: 232, height: 18, rx: 6 }, body);
    // 段々のもみの木（下から順に）
    const tiers = [[560, 1000, 420], [380, 800, 340], [220, 600, 260], [110, 400, 170]];
    tiers.forEach(([top, bottom, hw]) => {
      const sc = 6, w = (hw * 2) / sc;
      let d = `M500 ${top} L${500 + hw} ${bottom - 18}`;
      for (let i = 0; i < sc; i++) {
        const x1 = 500 + hw - w * i, x2 = x1 - w;
        d += ` Q${(x1 + x2) / 2} ${bottom + 22} ${x2} ${bottom - 18}`;
      }
      d += ' Z';
      el('path', { class: 'tier', d }, body);
      let e = `M${500 + hw} ${bottom - 18}`;
      for (let i = 0; i < sc; i++) {
        const x1 = 500 + hw - w * i, x2 = x1 - w;
        e += ` Q${(x1 + x2) / 2} ${bottom + 22} ${x2} ${bottom - 18}`;
      }
      el('path', { class: 'tier-edge', d: e }, body);
    });
    // ガーランドと電球
    const lights = $('#lights');
    const garlands = [[330, 120], [520, 200], [700, 280], [880, 360]];
    const bulbColors = ['#ffd166', '#ff6b6b', '#4cc9f0', '#b5e48c', '#f72585'];
    garlands.forEach(([y, hw], gi) => {
      const d = `M${500 - hw} ${y - 30} Q500 ${y + 40} ${500 + hw} ${y - 30}`;
      el('path', { class: 'garland', d }, lights);
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const x = (1 - t) ** 2 * (500 - hw) + 2 * (1 - t) * t * 500 + t ** 2 * (500 + hw);
        const yy = (1 - t) ** 2 * (y - 30) + 2 * (1 - t) * t * (y + 40) + t ** 2 * (y - 30);
        const c = el('circle', { class: 'light', cx: x, cy: yy + 6, r: 9, fill: bulbColors[(i + gi) % bulbColors.length] }, lights);
        c.style.animationDelay = `${((i * 7 + gi * 3) % 10) / 4}s`;
      }
    });
    // てっぺんの星：みんなの飾りが増えるほど明るくなる
    const star = $('#star');
    el('circle', { class: 'glow', cx: 500, cy: 110, r: 150, fill: 'url(#starGlow)', opacity: 0.2 }, star);
    el('path', { class: 'body', d: 'M500 40 L518 88 L570 90 L529 121 L543 172 L500 143 L457 172 L471 121 L430 90 L482 88 Z' }, star);
  }

  // ---------------- 飾りの管理 ----------------
  const ornEls = new Map(); // id → 要素
  const orns = new Map(); // id → データ
  let total = 0, max = 300;

  function addOrn(o, fresh) {
    if (ornEls.has(o.id)) return;
    const wrap = el('g', { class: 'orn' + (fresh ? ' new' : ''), transform: `translate(${o.x} ${o.y}) scale(1.05)` }, $('#orns'));
    // ひもで枝から下がっている感じ
    el('path', { d: 'M0 -58 L0 -32', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 2 }, wrap);
    const inner = ornament(o.kind, o.color, wrap);
    if (o.from === me.id) {
      wrap.classList.add('mine');
      el('circle', { class: 'ring', r: 42 }, inner);
    }
    wrap.dataset.id = o.id;
    ornEls.set(o.id, wrap);
    orns.set(o.id, o);
  }
  function removeOrn(id, animate) {
    const e = ornEls.get(id);
    if (!e) return;
    ornEls.delete(id);
    orns.delete(id);
    if (animate) {
      e.classList.add('out');
      setTimeout(() => e.remove(), 850);
    } else e.remove();
  }
  function updateStats() {
    $('#total').textContent = `これまでに ${total.toLocaleString()}個`;
    const glow = $('#star .glow');
    glow.setAttribute('opacity', (0.2 + 0.8 * Math.min(1, orns.size / max)).toFixed(2));
  }

  // ---------------- 通信 ----------------
  let ws = null, backoff = 1000, pingT = 0;
  const pending = new Map(); // cid → 仮表示の要素
  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.addEventListener('open', () => {
      backoff = 1000;
      ws.send(JSON.stringify({ t: 'hello', name: me.name }));
      clearInterval(pingT);
      pingT = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 25000);
    });
    ws.addEventListener('message', (ev) => {
      if (ev.data === 'pong') return;
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      handle(m);
    });
    ws.addEventListener('close', () => {
      clearInterval(pingT);
      setOnline(null);
      setTimeout(connect, backoff);
      backoff = Math.min(backoff * 2, 15000);
    });
  }
  function setOnline(n) {
    const e = $('#online');
    e.classList.toggle('on', n != null);
    e.lastChild.textContent = n == null ? '再接続中…' : `${n}人が見ています`;
  }

  function handle(m) {
    if (m.t === 'init') {
      for (const id of [...ornEls.keys()]) removeOrn(id, false);
      m.orns.forEach((o) => addOrn(o, false));
      total = m.total;
      max = m.max || max;
      setOnline(m.online);
      updateStats();
    } else if (m.t === 'online') {
      setOnline(m.n);
    } else if (m.t === 'add') {
      const ghost = pending.get(m.cid);
      if (ghost) { ghost.remove(); pending.delete(m.cid); }
      addOrn({ ...m.o, from: m.from }, true);
      total = m.total;
      updateStats();
      const mine = m.from === me.id;
      if (!mine) {
        feed(`${m.o.name}さんが${KIND_NAME[m.o.kind] || '飾り'}を飾りました`);
        softChime(m.o.y);
      }
    } else if (m.t === 'remove') {
      m.ids.forEach((id) => removeOrn(id, true));
      updateStats();
    } else if (m.t === 'milestone') {
      milestone(m.total, m.name);
    } else if (m.t === 'slow' || m.t === 'bad') {
      const ghost = pending.get(m.cid);
      if (ghost) { ghost.remove(); pending.delete(m.cid); }
      toast(m.t === 'slow' ? 'ちょっと待ってね（連続で飾れるのは少しずつ）' : 'そこには飾れないみたい');
    } else if (m.t === 'cheer') {
      sparkleAll();
    }
  }

  // ---------------- 操作 ----------------
  function svgPoint(e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  let cooldownUntil = 0;
  svg.addEventListener('click', (e) => {
    audio();
    const target = e.target.closest('.orn');
    if (target) {
      const o = orns.get(Number(target.dataset.id));
      if (o) showBubble(e, `${o.name}さんの${KIND_NAME[o.kind]}`);
      return;
    }
    const { x, y } = svgPoint(e);
    if (y < 190 && Math.abs(x - 500) < 90) {
      // 星をタップ：みんなにキラキラを送る
      send({ t: 'cheer' });
      sparkleAll();
      return;
    }
    if (!onTree(x, y)) {
      feed('ツリーの葉っぱの上をタップしてね🎄');
      return;
    }
    const now = performance.now();
    if (now < cooldownUntil) return;
    if (!ws || ws.readyState !== 1) { toast('接続中です。少し待ってね'); return; }
    cooldownUntil = now + 1000;
    cooldownAnim();
    const cid = Math.random().toString(36).slice(2, 9);
    // 返事が来るまでの仮表示
    const ghost = el('g', { transform: `translate(${Math.round(x)} ${Math.round(y)})`, opacity: 0.55, class: 'spark' }, $('#fx'));
    ornament(me.kind, me.color, ghost);
    el('circle', { class: 'ping', r: 40 }, ghost);
    pending.set(cid, ghost);
    setTimeout(() => { if (pending.get(cid) === ghost) { ghost.remove(); pending.delete(cid); } }, 5000);
    send({ t: 'place', kind: me.kind, color: me.color, x: Math.round(x), y: Math.round(y), cid, from: me.id });
    placeChime(y);
    if (navigator.vibrate) navigator.vibrate(10);
  });
  function send(m) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
  }

  let bubbleT = 0;
  function showBubble(e, text) {
    const b = $('#bubble');
    const r = $('#treeWrap').getBoundingClientRect();
    b.textContent = text;
    b.style.left = `${e.clientX - r.left}px`;
    b.style.top = `${e.clientY - r.top}px`;
    b.hidden = false;
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => { b.hidden = true; }, 1800);
  }

  // パレット
  const kindsEl = $('#kinds');
  KINDS.forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kind';
    b.dataset.kind = k;
    b.setAttribute('aria-label', label);
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-40 -44 80 80');
    b.appendChild(s);
    const cd = document.createElement('span');
    cd.className = 'cd';
    b.appendChild(cd);
    b.addEventListener('click', () => { me.kind = k; persist(); syncPalette(); });
    kindsEl.appendChild(b);
  });
  const colorsEl = $('#colors');
  COLORS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color';
    b.style.background = c;
    b.dataset.color = c;
    b.setAttribute('aria-label', `色 ${c}`);
    b.addEventListener('click', () => { me.color = c; persist(); syncPalette(); });
    colorsEl.appendChild(b);
  });
  function syncPalette() {
    kindsEl.querySelectorAll('.kind').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.kind === me.kind));
      const s = b.querySelector('svg');
      s.textContent = '';
      ornament(b.dataset.kind, me.color, s);
    });
    colorsEl.querySelectorAll('.color').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === me.color)));
    $('#myName').textContent = me.name;
  }
  function cooldownAnim() {
    const cd = kindsEl.querySelector(`[data-kind="${me.kind}"] .cd`);
    if (!cd) return;
    const t0 = performance.now();
    const step = () => {
      const p = Math.max(0, 1 - (performance.now() - t0) / 1000);
      cd.style.setProperty('--p', `${p * 100}%`);
      if (p > 0) requestAnimationFrame(step);
    };
    step();
  }
  $('#btnName').addEventListener('click', () => {
    me.name = randomName();
    persist();
    syncPalette();
    send({ t: 'hello', name: me.name });
    toast(`あなたは「${me.name}」さん`);
  });

  // ---------------- 演出 ----------------
  let feedT = 0;
  function feed(text) {
    const f = $('#feed');
    f.textContent = text;
    f.style.opacity = 1;
    clearTimeout(feedT);
    feedT = setTimeout(() => { f.style.opacity = 0.55; }, 2500);
  }
  let toastT = 0;
  function toast(t) {
    const e = $('#toast');
    e.textContent = t;
    e.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => e.classList.remove('show'), 2400);
  }
  function sparkleAll() {
    const fx = $('#fx');
    for (let i = 0; i < 14; i++) {
      const y = 220 + Math.random() * 720;
      const hw = ((y - APEX_Y) / (BASE_Y - APEX_Y)) * HALF_W;
      const x = 500 + (Math.random() * 2 - 1) * hw * 0.9;
      const s = el('path', { d: 'M0 -18 L4 -4 L18 0 L4 4 L0 18 L-4 4 L-18 0 L-4 -4 Z', fill: '#fff6c2', class: 'spark', transform: `translate(${x} ${y})` }, fx);
      s.animate([{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(.2)` }, { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1.2)`, offset: 0.4 }, { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.4) rotate(90deg)` }], { duration: 900 + Math.random() * 500, delay: i * 40, easing: 'ease-out' }).onfinish = () => s.remove();
    }
    [1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.04, i * 0.07));
  }
  function milestone(n, name) {
    const star = $('#star');
    star.classList.remove('burst');
    void star.getBoundingClientRect();
    star.classList.add('burst');
    toast(`🎉 みんなで ${n.toLocaleString()}個目！（${name}さん）`);
    sparkleAll();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.6, 'triangle', 0.08, i * 0.12));
  }

  // ---------------- 音 ----------------
  let actx = null;
  let muted = !!me.muted;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  // スマホでは「指を離したとき」がはじめての操作として扱われるので、そこで音を使えるようにする（iOS Safari / Android Chrome）
  {
    const evs = ['pointerup', 'touchend', 'click', 'keydown'];
    const unlockAudio = () => {
      audio();
      if (!actx) return;
      try {
        // 古い iOS は無音を一度鳴らすと音が出せるようになる
        const s = actx.createBufferSource();
        s.buffer = actx.createBuffer(1, 1, 22050);
        s.connect(actx.destination);
        s.start(0);
      } catch { /* 鳴らせなくても続ける */ }
      if (actx.state === 'running') evs.forEach((t) => removeEventListener(t, unlockAudio, true));
    };
    evs.forEach((t) => addEventListener(t, unlockAudio, { capture: true, passive: true }));
  }
  function tone(freq, len = 0.3, type = 'sine', vol = 0.1, delay = 0) {
    if (muted || !actx) return;
    const t0 = actx.currentTime + delay;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g).connect(actx.destination);
    o.start(t0);
    o.stop(t0 + len + 0.05);
  }
  // 高いところに飾るほど高い音
  const pitch = (y) => 392 * 2 ** ((1 - (y - 200) / 780) * 1.6);
  function placeChime(y) { const f = pitch(y); tone(f, 0.5, 'sine', 0.1); tone(f * 1.5, 0.35, 'sine', 0.035, 0.05); }
  function softChime(y) { tone(pitch(y) * 2, 0.3, 'sine', 0.025); }
  $('#btnSound').addEventListener('click', () => {
    muted = !muted;
    me.muted = muted;
    persist();
    $('#btnSound').textContent = muted ? '🔕' : '🔔';
    audio();
    if (!muted) tone(1046.5, 0.2);
  });
  $('#btnSound').textContent = muted ? '🔕' : '🔔';

  // ---------------- 雪 ----------------
  const cv = $('#snow'), ctx = cv.getContext('2d');
  let flakes = [];
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * d;
    cv.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    flakes = Array.from({ length: Math.round(innerWidth / 9) }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 0.8 + Math.random() * 2.2, v: 0.3 + Math.random() * 0.8, s: Math.random() * 6 }));
  }
  function snow() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of flakes) {
      f.y += f.v;
      f.s += 0.01;
      f.x += Math.sin(f.s) * 0.3;
      if (f.y > innerHeight + 4) { f.y = -4; f.x = Math.random() * innerWidth; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(snow);
  }
  addEventListener('resize', resize);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { resize(); snow(); }

  drawTree();
  syncPalette();
  updateStats();
  connect();
})();
