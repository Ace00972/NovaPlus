/* NovaPlus Christmas theme: snowfall + string lights.
   Usage: add <script src="christmas-theme.js"></script> at the end of index.html
   (or require it in renderer.js). Toggle from your settings UI with:
     window.NovaChristmas.toggle()   // returns true/false
     window.NovaChristmas.enable() / disable()
   Auto-enables Dec 1 - Jan 6 unless the user turned it off. */
(function () {
  const KEY = 'nova_christmas_enabled';
  let canvas, ctx, lights, raf, flakes = [], running = false;

  function inSeason() {
    const d = new Date(), m = d.getMonth(), day = d.getDate();
    return m === 11 || (m === 0 && day <= 6);
  }

  function userPref() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function setPref(v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('nova-xmas-style')) return;
    const s = document.createElement('style');
    s.id = 'nova-xmas-style';
    s.textContent = `
      #nova-xmas-snow { position: fixed; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 9998; }
      #nova-xmas-lights { position: fixed; top: var(--titlebar-height, 40px); left: 0; right: 0; height: 28px;
        display: flex; justify-content: space-around; align-items: flex-start;
        pointer-events: none; z-index: 9999; }
      #nova-xmas-lights::before { content: ''; position: absolute; top: 4px; left: 0; right: 0;
        height: 2px; background: rgba(255,255,255,0.15); }
      .nova-bulb { width: 10px; height: 14px; border-radius: 50% 50% 60% 60%;
        margin-top: 4px; animation: nova-twinkle 2s infinite ease-in-out; }
      .nova-bulb:nth-child(4n+1) { background: #ff3b3b; box-shadow: 0 0 10px 3px #ff3b3b88; animation-delay: 0s; }
      .nova-bulb:nth-child(4n+2) { background: #2ecc71; box-shadow: 0 0 10px 3px #2ecc7188; animation-delay: .5s; }
      .nova-bulb:nth-child(4n+3) { background: #ffd23f; box-shadow: 0 0 10px 3px #ffd23f88; animation-delay: 1s; }
      .nova-bulb:nth-child(4n)   { background: #3fa7ff; box-shadow: 0 0 10px 3px #3fa7ff88; animation-delay: 1.5s; }
      @keyframes nova-twinkle { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
      @media (prefers-reduced-motion: reduce) { .nova-bulb { animation: none; } }
    `;
    document.head.appendChild(s);
  }

  function buildLights() {
    lights = document.createElement('div');
    lights.id = 'nova-xmas-lights';
    const count = Math.max(12, Math.floor(window.innerWidth / 48));
    for (let i = 0; i < count; i++) {
      const b = document.createElement('div');
      b.className = 'nova-bulb';
      lights.appendChild(b);
    }
    document.body.appendChild(lights);
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (lights) { lights.remove(); lights = null; buildLights(); }
  }

  function makeFlake() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      r: 1 + Math.random() * 2.5,
      v: 0.6 + Math.random() * 1.2,
      drift: Math.random() * Math.PI * 2
    };
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const f of flakes) {
      f.y += f.v;
      f.drift += 0.01;
      f.x += Math.sin(f.drift) * 0.5;
      if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  function enable() {
    if (running) return true;
    injectStyles();
    canvas = document.createElement('canvas');
    canvas.id = 'nova-xmas-snow';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    flakes = Array.from({ length: 90 }, makeFlake);
    buildLights();
    running = true;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) frame();
    setPref(true);
    return true;
  }

  function disable() {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVis);
    if (canvas) canvas.remove();
    if (lights) lights.remove();
    canvas = lights = null;
    setPref(false);
    return false;
  }

  function onVis() {
    if (document.hidden) { cancelAnimationFrame(raf); }
    else if (running) { frame(); }
  }

  function toggle() { return running ? disable() : enable(); }

  window.NovaChristmas = { enable, disable, toggle };

  function init() {
    const pref = userPref();
    if (pref === '1' || (pref === null && inSeason())) enable();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
