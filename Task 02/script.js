/* CHRONO – stopwatch logic (vanilla JS)
 * Time is always computed from performance.now() timestamps, never by counting
 * interval ticks, so the display cannot drift. requestAnimationFrame only repaints. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ui = {
    start: $('start'), pause: $('pause'), lap: $('lap'), reset: $('reset'), clear: $('clear'),
    main: $('main'), ms: $('ms'), bar: $('bar'), status: $('status'),
    rows: $('rows'), empty: $('empty'), wrap: $('table-wrap'), announce: $('announce'),
    total: $('s-total'), count: $('s-count'), fast: $('s-fast'), slow: $('s-slow'), avg: $('s-avg'),
    sound: $('sound'), theme: $('theme')
  };
  const CIRC = 2 * Math.PI * 140;           // ring circumference (r = 140)

  // ---- State ----
  const state = { status: 'idle', startTs: 0, accum: 0, raf: 0, laps: [], lastTotal: 0, sound: false };

  /** Elapsed milliseconds: banked time + current running segment. */
  const elapsed = () => state.status === 'running' ? state.accum + (performance.now() - state.startTs) : state.accum;

  // ---- Formatting ----
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const parts = t => ({ h: Math.floor(t / 3600000), m: Math.floor(t / 60000) % 60, s: Math.floor(t / 1000) % 60, ms: Math.floor(t % 1000) });
  const fmtMain = t => { const p = parts(t); return `${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`; };
  /** Compact time for stats/table: m:ss.mmm, or h:mm:ss.mmm past one hour. */
  const fmt = t => {
    const p = parts(t);
    return (p.h ? `${p.h}:${pad(p.m)}` : `${p.m}`) + `:${pad(p.s)}.${pad(p.ms, 3)}`;
  };

  // ---- Rendering ----
  function paint() {
    const t = elapsed();
    ui.main.textContent = fmtMain(t);
    ui.ms.textContent = '.' + pad(parts(t).ms, 3);
    ui.bar.style.strokeDashoffset = CIRC * (1 - (t % 60000) / 60000);
    ui.total.textContent = fmt(t);
    document.title = state.status === 'running' ? `${fmtMain(t)} – CHRONO` : 'CHRONO – Precision Timekeeper';
  }
  const loop = () => { paint(); state.raf = requestAnimationFrame(loop); };

  function syncControls() {
    const { status } = state;
    document.body.dataset.status = status;
    ui.status.textContent = { idle: 'Ready', running: 'Running', paused: 'Paused' }[status];
    ui.start.textContent = status === 'paused' ? 'Resume' : 'Start';
    ui.start.disabled = status === 'running';
    ui.pause.disabled = status !== 'running';
    ui.lap.disabled = status !== 'running';
    ui.reset.disabled = status === 'idle';
  }

  function renderLaps(newN) {
    const { laps } = state, has = laps.length > 0;
    ui.empty.hidden = has; ui.wrap.hidden = !has; ui.clear.disabled = !has;
    const splits = laps.map(l => l.split);
    const min = Math.min(...splits), max = Math.max(...splits), mark = laps.length > 1;
    ui.rows.innerHTML = laps.slice().reverse().map(l => {
      const cls = [l.n === newN ? 'new' : '', mark && l.split === min ? 'fast' : '', mark && l.split === max ? 'slow' : ''].join(' ').trim();
      const badge = mark && l.split === min ? '<span class="badge">Fastest</span>' : mark && l.split === max ? '<span class="badge">Slowest</span>' : '';
      return `<tr class="${cls}"><td>${l.n}${badge}</td><td>${fmt(l.split)}</td><td>${fmt(l.total)}</td></tr>`;
    }).join('');
    ui.count.textContent = laps.length;
    ui.fast.textContent = has ? fmt(min) : '–';
    ui.slow.textContent = has ? fmt(max) : '–';
    ui.avg.textContent = has ? fmt(splits.reduce((a, b) => a + b, 0) / laps.length) : '–';
  }

  // ---- Actions ----
  function start() {
    if (state.status === 'running') return;          // guard: never two loops
    cancelAnimationFrame(state.raf);
    state.startTs = performance.now();
    state.status = 'running';
    syncControls(); loop(); click(660);
  }
  function pause() {
    if (state.status !== 'running') return;
    state.accum = elapsed();                          // bank elapsed time
    state.status = 'paused';
    cancelAnimationFrame(state.raf);
    syncControls(); paint(); click(440);
  }
  function lap() {
    if (state.status !== 'running') return;
    const total = elapsed();
    const entry = { n: state.laps.length + 1, split: total - state.lastTotal, total };
    state.lastTotal = total; state.laps.push(entry);
    renderLaps(entry.n); click(880);
    ui.announce.textContent = `Lap ${entry.n}: ${fmt(entry.split)}`;
  }
  function reset() {
    if (state.status === 'idle') return;
    cancelAnimationFrame(state.raf);
    Object.assign(state, { status: 'idle', accum: 0, startTs: 0, lastTotal: 0, laps: [] });
    syncControls(); paint(); renderLaps(); click(330);
    ui.announce.textContent = 'Stopwatch reset';
  }
  function clearLaps() {
    state.laps = []; state.lastTotal = elapsed();     // next lap measures from now
    renderLaps(); ui.announce.textContent = 'Laps cleared';
  }

  // ---- Sound (optional, off by default) ----
  let ctx;
  function click(freq) {
    if (!state.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .07);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .08);
    } catch (e) { /* audio unavailable – ignore */ }
  }

  // ---- Preferences ----
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    ui.theme.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    store.set('chrono-theme', t);
  }
  function setSound(on) {
    state.sound = on;
    ui.sound.setAttribute('aria-pressed', on);
    ui.sound.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    store.set('chrono-sound', on ? '1' : '0');
  }

  // ---- Events ----
  ui.start.addEventListener('click', start);
  ui.pause.addEventListener('click', pause);
  ui.lap.addEventListener('click', lap);
  ui.reset.addEventListener('click', reset);
  ui.clear.addEventListener('click', clearLaps);
  ui.theme.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  ui.sound.addEventListener('click', () => { setSound(!state.sound); click(660); });

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') {
      e.preventDefault();                              // stop page scroll / button re-click
      state.status === 'running' ? pause() : start();
    } else if (k === 'l') lap();
    else if (k === 'r') reset();
  });
  document.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); });

  // ---- Init ----
  setTheme(store.get('chrono-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  setSound(store.get('chrono-sound') === '1');
  syncControls(); paint(); renderLaps();
})();
