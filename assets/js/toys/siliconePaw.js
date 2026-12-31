// 猫爪硅胶捏捏 · 硅胶捏捏
// 五个肉垫 = 五个软弹簧。按下会“duang”地弹回来，四个趾豆四个音，从左到右弹出 do re mi sol，掌心是低音 do。
import { svgPoint, capturePointer, rand, pick, clamp } from '../utils.js';

const PARTS = [
  { cx: 86, cy: 172, rx: 46, ry: 60, dx: 1, dy: 0.45, rot: 6, freq: 523.25, note: 'do' },
  { cx: 166, cy: 112, rx: 47, ry: 65, dx: 0.35, dy: 0.95, rot: 4, freq: 587.33, note: 're' },
  { cx: 234, cy: 112, rx: 47, ry: 65, dx: -0.35, dy: 0.95, rot: -4, freq: 659.25, note: 'mi' },
  { cx: 314, cy: 172, rx: 46, ry: 60, dx: -1, dy: 0.45, rot: -6, freq: 783.99, note: 'sol' },
  { cx: 200, cy: 296, rx: 84, ry: 66, dx: 0, dy: -0.1, rot: 0, freq: 261.63, note: '咚' },
];
const BASE_PATH =
  'M60 282C60 208 118 164 200 164C282 164 340 208 340 282C340 344 282 374 200 374C118 374 60 344 60 282Z';

function toeMarkup(index, cx, cy, rot) {
  return `
    <g class="paw-part" data-part="${index}">
      <ellipse cx="${cx}" cy="${cy}" rx="46" ry="60" transform="rotate(${rot} ${cx} ${cy})" fill="url(#paw-grad)" stroke="#C68AD8" stroke-width="3"/>
      <ellipse cx="${cx - 13}" cy="${cy - 26}" rx="15" ry="8.5" transform="rotate(${rot - 18} ${cx - 13} ${cy - 26})" fill="#FFFFFF" opacity=".46"/>
      <ellipse class="paw-bean" cx="${cx + 1}" cy="${cy + 9}" rx="25" ry="33" transform="rotate(${rot} ${cx + 1} ${cy + 9})" fill="url(#bean-grad)" stroke="#E3678F" stroke-width="2.4"/>
      <ellipse cx="${cx - 7}" cy="${cy - 2}" rx="7" ry="10" transform="rotate(${rot - 4} ${cx - 7} ${cy - 2})" fill="#FFFFFF" opacity=".55"/>
      <path d="M${cx + 12} ${cy + 26}C${cx + 18} ${cy + 28} ${cx + 22} ${cy + 33} ${cx + 23} ${cy + 40}" fill="none" stroke="#FFE3EB" stroke-width="4" stroke-linecap="round" opacity=".55"/>
    </g>`;
}

const meta = {
  id: 'silicone-paw',
  name: '猫爪硅胶捏捏',
  shortName: '猫爪硅胶',
  category: 'silicone',
  descriptor: 'Q 弹还会唱歌',
  cardMeta: '硅胶 · 四个趾豆四个音',
  tip: '五个肉垫都是小弹簧：按下去 Q 弹回弹，四个趾豆从左到右是 do re mi sol。',
  theme: {
    bg: '#E3D6FF',
    bg2: '#F8F4FF',
    ink: '#352466',
    accent: '#FF7EA6',
    pill: '#C7B2FF',
    word: 'BOING!',
  },

  mount(root, ctx) {
    root.innerHTML = `
      <div class="toy-scene paw-scene">
        <span class="toy-floor paw-floor" aria-hidden="true"></span>
        <div class="paw-wrap">
          <svg class="toy-svg paw-svg" viewBox="0 0 400 400" role="img" aria-label="猫爪硅胶捏捏，按下肉垫会 Q 弹回弹，四个趾豆还能发出不同音高">
            <defs>
              <linearGradient id="paw-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FBE8FE"/>
                <stop offset=".52" stop-color="#F0C5F8"/>
                <stop offset="1" stop-color="#DCA0EB"/>
              </linearGradient>
              <linearGradient id="bean-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFC3D4"/>
                <stop offset=".55" stop-color="#FF9BB8"/>
                <stop offset="1" stop-color="#F27098"/>
              </linearGradient>
              <radialGradient id="paw-shade" cx=".36" cy=".24" r=".85">
                <stop offset=".55" stop-color="#6E3B8E" stop-opacity="0"/>
                <stop offset="1" stop-color="#6E3B8E" stop-opacity=".24"/>
              </radialGradient>
            </defs>

            <g class="paw-base">
              <path d="${BASE_PATH}" fill="url(#paw-grad)" stroke="#C68AD8" stroke-width="3.2"/>
              <path d="${BASE_PATH}" fill="url(#paw-shade)"/>
              <path d="M94 238C106 204 138 182 180 176" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".5"/>
              <path d="M98 340C132 360 170 366 204 365" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".28"/>
            </g>

            ${toeMarkup(0, 86, 172, -24)}
            ${toeMarkup(1, 166, 112, -7)}
            ${toeMarkup(2, 234, 112, 7)}
            ${toeMarkup(3, 314, 172, 24)}

            <g class="paw-part" data-part="4">
              <path d="M200 242C234 226 286 244 280 292C274 330 236 347 200 362C164 347 126 330 120 292C114 244 166 226 200 242Z" fill="url(#bean-grad)" stroke="#E3678F" stroke-width="3"/>
              <ellipse cx="180" cy="264" rx="24" ry="11" transform="rotate(-24 180 264)" fill="#FFFFFF" opacity=".5"/>
              <path d="M158 322C180 336 208 334 232 318" fill="none" stroke="#FFE3EB" stroke-width="5" stroke-linecap="round" opacity=".45"/>
            </g>

            <g class="paw-sparkles" fill="#FFFFFF" aria-hidden="true">
              <path d="M356 96l3.4 8.6 8.6 3.4-8.6 3.4-3.4 8.6-3.4-8.6-8.6-3.4 8.6-3.4Z" opacity=".88"/>
              <path d="M44 252l2.6 6.6 6.6 2.6-6.6 2.6-2.6 6.6-2.6-6.6-6.6-2.6 6.6-2.6Z" opacity=".72"/>
              <circle cx="356" cy="252" r="4" opacity=".5"/><circle cx="70" cy="92" r="3.4" opacity=".45"/>
            </g>
          </svg>
        </div>
      </div>
    `;

    const scene = root.querySelector('.paw-scene');
    const wrap = root.querySelector('.paw-wrap');
    const svg = root.querySelector('.paw-svg');
    const baseEl = root.querySelector('.paw-base path');
    const partEls = [...svg.querySelectorAll('.paw-part')];

    const parts = PARTS.map(() => ({ p: 0, v: 0, t: 0 }));
    const springs = { k: 300, c: 12.5 };
    let rafId = null;
    let lastFrame = 0;
    let activePart = -1;
    let active = null;
    let pressCount = 0;
    let healTimer = null;

    function partAt(x, y) {
      let best = -1;
      let bestScore = 1.28;
      PARTS.forEach((part, i) => {
        const dist = Math.hypot((x - part.cx) / part.rx, (y - part.cy) / part.ry);
        if (dist < bestScore) {
          bestScore = dist;
          best = i;
        }
      });
      if (best >= 0) return best;
      let insideBase = false;
      try { insideBase = baseEl.isPointInFill(new DOMPoint(x, y)); } catch { insideBase = x > 60 && x < 340 && y > 164 && y < 374; }
      return insideBase ? 4 : -1;
    }

    function applyPart(i) {
      const s = parts[i];
      const q = PARTS[i];
      const sx = 1 - 0.26 * s.p;
      const sy = 1 - 0.22 * s.p;
      const tx = q.dx * 9 * s.p;
      const ty = q.dy * 8 * s.p;
      const rot = q.rot * 6 * s.p;
      partEls[i].setAttribute(
        'transform',
        `translate(${(q.cx + tx).toFixed(2)} ${(q.cy + ty).toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-q.cx} ${-q.cy})`,
      );
    }

    function applyWrap(sum) {
      const total = clamp(sum, -0.8, 1.8);
      wrap.style.transform = `translateY(${(-total * 2.2).toFixed(2)}px) scale(${(1 + total * 0.02).toFixed(4)}, ${(1 - total * 0.028).toFixed(4)})`;
    }

    function tick(now) {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastFrame) / 1000 || 0.016));
      lastFrame = now;
      let moving = false;
      let sum = 0;
      for (let i = 0; i < parts.length; i += 1) {
        const s = parts[i];
        const accel = -springs.k * (s.p - s.t) - springs.c * s.v;
        s.v += accel * dt;
        s.p += s.v * dt;
        sum += s.p;
        applyPart(i);
        if (Math.abs(s.p - s.t) > 0.0015 || Math.abs(s.v) > 0.004) moving = true;
      }
      applyWrap(sum);
      if (moving || activePart >= 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        parts.forEach((s, i) => {
          s.p = s.t;
          s.v = 0;
          applyPart(i);
        });
        applyWrap(0);
        rafId = null;
      }
    }

    function kick() {
      if (rafId == null) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function pressPart(index, event) {
      if (index < 0) return;
      parts.forEach((s, i) => {
        if (i !== index) s.t = 0;
      });
      const s = parts[index];
      if (activePart !== index) {
        s.t = 1;
        s.v += 2.2;
      }
      activePart = index;
      kick();
      const part = PARTS[index];
      ctx.sound.boing(part.freq);
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: 5, colors: ['#FFFFFF', '#FF9FBC', '#F1C6FB', '#FFE08A', '#D9C4FF'], spread: 60, size: [3, 6],
      });
      pressCount += 1;
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const idx = partAt(p.x, p.y);
      if (idx < 0) return;
      event.preventDefault();
      capturePointer(svg, event);
      active = { id: event.pointerId, part: idx, lastTime: performance.now() };
      scene.classList.add('is-pressing');
      pressPart(idx, event);
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const now = performance.now();
      if (now - active.lastTime < 38) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const idx = partAt(p.x, p.y);
      if (idx < 0) {
        if (activePart >= 0) parts[activePart].t = 0;
        activePart = -1;
        active.part = -1;
        active.lastTime = now;
        kick();
        return;
      }
      if (idx !== active.part) {
        active.part = idx;
        active.lastTime = now;
        pressPart(idx, event);
      }
    }

    function endPress(event) {
      if (!active || (event && event.pointerId !== active.id)) return;
      active = null;
      activePart = -1;
      parts.forEach((s) => { s.t = 0; });
      scene.classList.remove('is-pressing');
      kick();
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    return {
      reset() {
        if (rafId != null) cancelAnimationFrame(rafId);
        rafId = null;
        active = null;
        activePart = -1;
        pressCount = 0;
        parts.forEach((s, i) => {
          s.p = 0;
          s.v = 0;
          s.t = 0;
          applyPart(i);
        });
        applyWrap(0);
        scene.classList.remove('is-pressing', 'is-healed');
        void scene.offsetWidth;
        scene.classList.add('is-healed');
        if (healTimer) clearTimeout(healTimer);
        healTimer = window.setTimeout(() => {
          scene.classList.remove('is-healed');
          healTimer = null;
        }, 540);
      },
      destroy() {
        active = null;
        activePart = -1;
        if (rafId != null) cancelAnimationFrame(rafId);
        rafId = null;
        if (healTimer) clearTimeout(healTimer);
      },
    };
  },
};

export default meta;
