// Poziome linie (separatory) zachowujące się jak szarpane struny, wzorowane na oryginale gws.pl.
// Fizyka: y = 20 + a * exp(-u * 3.1) * cos(u * 34), wygasa po ~1.9 s.
// Nasłuch na window (pointermove/touchmove) z pointer-events: none, aby nie blokować żadnych kliknięć.
import { clamp } from './util.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

const SELECTORS = [
  '.nav-inner',
  '.hero-skroty',
  '.sekcja',
  '.d-poz',
  '.f-lista details',
  '.st-warstwy',
  '.k-link',
];

export function initSeparatory({ onPluck } = {}) {
  const reducedMQ = matchMedia(REDUCED_QUERY);
  const items = [];
  const targets = new Set();

  SELECTORS.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => targets.add(el));
  });

  // Wyklucz podwójne linie w tym samym miejscu i zamontuj SVG wyłącznie na liniach widocznych w DOM.
  let idx = 0;
  targets.forEach((el) => {
    // Wyznacz czy linia siedzi na górze czy na dole elementu.
    const isBottom = el.classList.contains('nav-inner');
    const host = el.matches('.d-poz, .f-lista details') ? (el.querySelector('summary') || el) : el;
    const svg = document.createElementNS(SVG_NS, 'svg');
    const path = document.createElementNS(SVG_NS, 'path');
    svg.setAttribute('class', `sep-struna${isBottom ? ' is-bottom' : ' is-top'}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 1000 40');
    svg.setAttribute('preserveAspectRatio', 'none');
    path.setAttribute('d', 'M0 20 L1000 20');
    svg.append(path);

    // W nawigacji oraz sekcjach z szerokim pasem wyrównaj SVG do krawędzi samej linii CSS.
    if (el.classList.contains('nav-inner')) {
      el.append(svg);
    } else if (el.classList.contains('sekcja')) {
      el.prepend(svg);
    } else {
      host.prepend(svg);
    }

    el.setAttribute('data-sep-ok', 'true');
    items.push({
      id: idx++,
      el,
      host,
      svg,
      path,
      isBottom,
      amp: 0,
      t0: 0,
      px: 500,
      dir: 1,
      active: false,
      lastPluck: 0,
    });
  });

  let raf = 0;
  let lastX = null;
  let lastY = null;
  let lastTime = 0;
  let destroyed = false;

  const setRest = (it) => {
    it.active = false;
    it.amp = 0;
    it.path.setAttribute('d', 'M0 20 L1000 20');
    it.svg.classList.remove('is-vib');
    it.svg.style.removeProperty('--sep-glow');
    it.el.setAttribute('data-sep-amp', '0');
  };

  const stepFrame = (now) => {
    raf = 0;
    if (destroyed || document.hidden) return;
    if (reducedMQ.matches) {
      items.forEach((it) => { if (it.active) setRest(it); });
      return;
    }
    let anyActive = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.active) continue;
      const u = (now - it.t0) / 1000;
      if (u > 1.9) {
        setRest(it);
        continue;
      }
      anyActive = true;
      const decay = Math.exp(-u * 3.1);
      const y = 20 + it.amp * it.dir * decay * Math.cos(u * 34);
      const qy = (y * 2 - 20).toFixed(2);
      it.path.setAttribute('d', `M0 20 Q${it.px.toFixed(1)} ${qy} 1000 20`);
      it.svg.style.setProperty('--sep-glow', Math.min(1, decay * (it.amp / 10)).toFixed(3));
      it.el.setAttribute('data-sep-amp', (it.amp * decay).toFixed(2));
    }
    if (anyActive) raf = requestAnimationFrame(stepFrame);
  };

  const startLoop = () => {
    if (!raf && !destroyed && !document.hidden && !reducedMQ.matches) {
      raf = requestAnimationFrame(stepFrame);
    }
  };

  const pluck = (it, clientX, dir = 1, strength = 1) => {
    if (reducedMQ.matches || destroyed) return;
    const now = performance.now();
    if (now - it.lastPluck < 90) return;
    const b = it.svg.getBoundingClientRect();
    if (b.width < 10 || b.height < 2) return;
    it.lastPluck = now;
    it.px = clamp((clientX - b.left) / b.width, 0.06, 0.94) * 1000;
    it.amp = clamp(11 * strength, 6, 13.5);
    it.dir = dir >= 0 ? 1 : -1;
    it.t0 = now;
    it.active = true;
    it.svg.classList.add('is-vib');
    onPluck?.((it.id * 0.13) % 1, clamp(0.32 * strength, 0.18, 0.45));
    startLoop();
  };

  const checkCrossing = (x, y, px, py, speedFactor = 1) => {
    if (reducedMQ.matches || destroyed) return;
    const yMin = Math.min(y, py);
    const yMax = Math.max(y, py);
    const dir = y >= py ? 1 : -1;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const b = it.svg.getBoundingClientRect();
      if (b.width < 10 || b.bottom < -40 || b.top > window.innerHeight + 40) continue;
      const lineY = b.top + b.height / 2;
      if (x < b.left - 2 || x > b.right + 2) continue;
      const crossed = (py <= lineY && y >= lineY) || (py >= lineY && y <= lineY);
      const near = yMin - 3 <= lineY && yMax + 3 >= lineY && Math.abs(y - py) > 1.5;
      if (crossed || near) {
        pluck(it, x, dir, speedFactor);
      }
    }
  };

  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const now = performance.now();
    const x = e.clientX;
    const y = e.clientY;
    if (lastX !== null && lastY !== null && now - lastTime < 220) {
      const dist = Math.hypot(x - lastX, y - lastY);
      const speedFactor = clamp(0.85 + dist / 140, 0.85, 1.2);
      checkCrossing(x, y, lastX, lastY, speedFactor);
    }
    lastX = x;
    lastY = y;
    lastTime = now;
  };

  let touchLast = null;
  const onTouchStart = (e) => {
    const t = e.touches && e.touches[0];
    if (t) touchLast = { x: t.clientX, y: t.clientY };
  };
  const onTouchMove = (e) => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (touchLast) {
      checkCrossing(t.clientX, t.clientY, touchLast.x, touchLast.y, 1.0);
    }
    touchLast = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = () => { touchLast = null; };
  const onPointerLeave = () => { lastX = null; lastY = null; };
  const onVisibility = () => {
    if (document.hidden) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else if (items.some((it) => it.active)) {
      startLoop();
    }
  };
  const onReducedChange = () => {
    if (reducedMQ.matches) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      items.forEach(setRest);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  reducedMQ.addEventListener('change', onReducedChange);

  return {
    items,
    pluckByIndex(i, normX = 0.5, strength = 1) {
      const it = items[i];
      if (!it) return;
      const b = it.svg.getBoundingClientRect();
      pluck(it, b.left + b.width * clamp(normX, 0.08, 0.92), 1, strength);
    },
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMQ.removeEventListener('change', onReducedChange);
      items.forEach((it) => {
        it.svg.remove();
        it.el.removeAttribute('data-sep-ok');
        it.el.removeAttribute('data-sep-amp');
      });
    },
  };
}
