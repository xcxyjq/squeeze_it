// 生吐司 · 慢回弹
// 按下去是一个软乎乎的坑，松手后要等 2 秒多才慢慢鼓回来；拖动会留下一串渐渐变浅的指印。
import { nextUid, svgPoint, capturePointer, clamp, rand } from '../utils.js';
import { createSlowDentEngine } from '../dentEngine.js';
import { createSlowSurface } from './slowSurface.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOAST_PATH =
  'M112 364C102 364 94 356 94 344L94 218C58 198 42 158 56 118C74 66 134 40 200 40C266 40 326 66 344 118C358 158 342 198 306 218L306 344C306 356 298 364 288 364Z';

const meta = {
  id: 'bread',
  name: '生吐司',
  shortName: '生吐司',
  category: 'slow',
  descriptor: '慢慢鼓回来',
  cardMeta: '慢回弹 · 约 2.5 秒',
  tip: '向内按着拖会把吐司捏凹进去，向外拉开又会鼓出一块凸起；松手后都会慢慢、连贯地弹回去。',
  theme: {
    bg: '#FFECBD',
    bg2: '#FFF9E9',
    ink: '#5A3816',
    accent: '#F08B4B',
    pill: '#FFD77E',
    word: 'SOFT',
  },

  mount(root, ctx) {
    const uid = nextUid('bread');
    root.innerHTML = `
      <div class="toy-scene bread-scene">
        <span class="toy-floor bread-floor" aria-hidden="true"></span>
        <div class="bread-wrap">
          <svg class="toy-svg bread-svg" viewBox="0 0 400 400" role="img" aria-label="生吐司，按下去会有慢慢回弹的凹坑">
            <defs>
              <linearGradient id="${uid}-crust" x1="0" y1="0" x2=".9" y2="1">
                <stop offset="0" stop-color="#F0BD78"/>
                <stop offset=".45" stop-color="#DC9A50"/>
                <stop offset="1" stop-color="#B87333"/>
              </linearGradient>
              <linearGradient id="${uid}-crumb" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFCF3"/>
                <stop offset=".55" stop-color="#FFF5E2"/>
                <stop offset="1" stop-color="#F9E6C6"/>
              </linearGradient>
              <radialGradient id="${uid}-crumb-shade" cx=".5" cy=".4" r=".64">
                <stop offset=".62" stop-color="#C08A4E" stop-opacity="0"/>
                <stop offset="1" stop-color="#B97A38" stop-opacity=".26"/>
              </radialGradient>
              <linearGradient id="${uid}-butter" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFF0A8"/>
                <stop offset="1" stop-color="#FFC84A"/>
              </linearGradient>
              <radialGradient id="${uid}-dent" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#D0B084" stop-opacity=".3"/>
                <stop offset=".5" stop-color="#D8BD96" stop-opacity=".14"/>
                <stop offset="1" stop-color="#D8BD96" stop-opacity="0"/>
              </radialGradient>
              <clipPath id="${uid}-clip"><path d="${TOAST_PATH}"/></clipPath>
              <clipPath id="${uid}-crumb-clip"><path d="${TOAST_PATH}" transform="translate(200 202) scale(.855) translate(-200 -202)"/></clipPath>
            </defs>

            <path class="bread-crust" d="${TOAST_PATH}" fill="url(#${uid}-crust)" stroke="#A96731" stroke-width="3.5" stroke-opacity=".55"/>
            <path d="M84 132C96 88 136 60 184 51" fill="none" stroke="#FFDDA8" stroke-width="9" stroke-linecap="round" opacity=".48"/>
            <g clip-path="url(#${uid}-clip)">
              <path d="${TOAST_PATH}" fill="url(#${uid}-crumb-shade)"/>
              <g transform="translate(200 202) scale(.855) translate(-200 -202)">
                <path d="${TOAST_PATH}" fill="url(#${uid}-crumb)" stroke="#F3DFC0" stroke-width="6"/>
              </g>
              <!-- 面包芯的细密气孔和柔软纹理 -->
              <g clip-path="url(#${uid}-crumb-clip)">
                <g fill="#D9BB8E" opacity=".5">
                  <ellipse cx="128" cy="108" rx="5" ry="3.4" transform="rotate(-18 128 108)"/>
                  <ellipse cx="164" cy="96" rx="3.6" ry="2.6" transform="rotate(12 164 96)"/>
                  <ellipse cx="232" cy="92" rx="4.4" ry="3" transform="rotate(-14 232 92)"/>
                  <ellipse cx="274" cy="112" rx="5.2" ry="3.4" transform="rotate(20 274 112)"/>
                  <ellipse cx="120" cy="156" rx="4" ry="2.8" transform="rotate(16 120 156)"/>
                  <ellipse cx="284" cy="168" rx="4.2" ry="2.8" transform="rotate(-22 284 168)"/>
                  <ellipse cx="146" cy="214" rx="3.6" ry="2.6" transform="rotate(-10 146 214)"/>
                  <ellipse cx="260" cy="226" rx="4.6" ry="3" transform="rotate(14 260 226)"/>
                  <ellipse cx="112" cy="272" rx="4.8" ry="3.2" transform="rotate(-16 112 272)"/>
                  <ellipse cx="292" cy="290" rx="4.4" ry="3" transform="rotate(18 292 290)"/>
                  <ellipse cx="150" cy="318" rx="4" ry="2.6" transform="rotate(-8 150 318)"/>
                  <ellipse cx="252" cy="336" rx="5" ry="3.2" transform="rotate(10 252 336)"/>
                  <ellipse cx="198" cy="176" rx="3.4" ry="2.4" transform="rotate(24 198 176)"/>
                  <ellipse cx="208" cy="250" rx="4" ry="2.6" transform="rotate(-18 208 250)"/>
                </g>
                <g fill="#FFFFFF" opacity=".55">
                  <ellipse cx="144" cy="132" rx="5" ry="2.4" transform="rotate(-18 144 132)"/>
                  <ellipse cx="248" cy="144" rx="5.4" ry="2.6" transform="rotate(16 248 144)"/>
                  <ellipse cx="184" cy="290" rx="5" ry="2.4" transform="rotate(-12 184 290)"/>
                  <ellipse cx="246" cy="308" rx="4.4" ry="2.2" transform="rotate(18 246 308)"/>
                </g>
                <g fill="none" stroke="#EAD3AF" stroke-width="1.6" stroke-linecap="round" opacity=".6">
                  <path d="M138 180C158 172 176 174 194 182"/>
                  <path d="M226 198C244 190 262 192 280 200"/>
                  <path d="M148 262C168 254 188 256 206 264"/>
                  <path d="M214 286C232 278 250 280 268 288"/>
                </g>
              </g>
              <g fill="#6B4327">
                <ellipse cx="128" cy="86" rx="3.6" ry="2.2" transform="rotate(28 128 86)"/>
                <ellipse cx="150" cy="72" rx="3.4" ry="2.1" transform="rotate(-18 150 72)"/>
                <ellipse cx="248" cy="74" rx="3.6" ry="2.2" transform="rotate(14 248 74)"/>
                <ellipse cx="272" cy="88" rx="3.2" ry="2" transform="rotate(-32 272 88)"/>
              </g>

              <!-- 慢回弹凹坑层 -->
              <g class="bread-dents"></g>
            </g>
          </svg>
        </div>
      </div>
    `;

    const extraPanel = ctx.setExtra(`
      <div class="extra-card slow-meter bread-meter">
        <div class="slow-meter-top">
          <span class="slow-meter-dot" aria-hidden="true"></span>
          <span class="slow-meter-label">回弹完毕</span>
          <b class="slow-meter-pct">100%</b>
        </div>
        <div class="slow-meter-track" role="presentation"><i class="slow-meter-fill"></i></div>
      </div>
    `);

    const scene = root.querySelector('.bread-scene');
    const wrap = root.querySelector('.bread-wrap');
    const svg = root.querySelector('.bread-svg');
    const toastEl = svg.querySelector('.bread-crust');
    const dentsLayer = svg.querySelector('.bread-dents');
    const meterLabel = extraPanel.querySelector('.slow-meter-label');
    const meterPct = extraPanel.querySelector('.slow-meter-pct');
    const meterFill = extraPanel.querySelector('.slow-meter-fill');

    let pressCount = 0;
    let activePointer = null;
    let dragState = null;
    let pullX = 0;
    let pullY = 0;
    let biasX = 0;
    let biasY = 0;
    let targetPullX = 0;
    let targetPullY = 0;
    let healTimer = null;
    let lastPct = -1;
    let lastLabel = '';
    // 引擎每帧只更新状态，形变统一由时间驱动的循环平滑计算，避免掉帧或回弹结束时突然跳动
    const shape = { total: 0, pressing: false, active: null };
    let loopId = null;
    let lastLoopTime = 0;

    function isInsideToast(x, y) {
      try {
        return toastEl.isPointInFill(new DOMPoint(x, y));
      } catch {
        return x > 56 && x < 344 && y > 40 && y < 364;
      }
    }

    function updateMeter(totalDepth, pressing) {
      const pct = Math.round((1 - clamp(totalDepth, 0, 1)) * 100);
      let label = '回弹完毕';
      if (pressing) label = '正在按压…';
      else if (pct < 99) label = pct <= 8 ? '刚松手，等它慢慢鼓' : '慢慢回弹中';
      if (pct !== lastPct) {
        meterPct.textContent = `${pct}%`;
        meterFill.style.width = `${pct}%`;
        lastPct = pct;
      }
      if (label !== lastLabel) {
        meterLabel.textContent = label;
        lastLabel = label;
      }
      extraPanel.classList.toggle('is-rebounding', pressing || pct < 99);
    }

    function applyShape(dt) {
      const k = 1.45 * Math.tanh(shape.total / 1.45);
      const active = shape.pressing ? shape.active : null;
      // 按压位置带来的偏移与倾斜也平滑过渡：松手时（active 变空）不会瞬间弹回，避免回弹时形状突变
      const targetBx = active ? clamp((active.x - 200) / 150, -1, 1) : 0;
      const targetBy = active ? clamp((active.y - 200) / 170, -1, 1) : 0;
      const biasFollow = 1 - Math.exp(-dt / 0.24);
      biasX += (targetBx - biasX) * biasFollow;
      biasY += (targetBy - biasY) * biasFollow;
      if (Math.abs(targetBx) < 0.001 && Math.abs(biasX) < 0.002) biasX = 0;
      if (Math.abs(targetBy) < 0.001 && Math.abs(biasY) < 0.002) biasY = 0;
      const nx = biasX;
      const ny = biasY;
      const pulling = Math.abs(targetPullX) + Math.abs(targetPullY) > 0.5;
      // 指数缓动与帧率无关：拉扯时跟手，松手后slowly回到原位，永远不会跳变
      const follow = 1 - Math.exp(-dt / (pulling ? 0.075 : 0.62));
      pullX += (targetPullX - pullX) * follow;
      pullY += (targetPullY - pullY) * follow;
      if (!pulling && Math.abs(targetPullX) < 0.01 && Math.abs(pullX) < 0.02) pullX = 0;
      if (!pulling && Math.abs(targetPullY) < 0.01 && Math.abs(pullY) < 0.02) pullY = 0;
      if (k < 0.0005 && pullX === 0 && pullY === 0 && biasX === 0 && biasY === 0) {
        wrap.style.transform = '';
        scene.classList.remove('is-squishing');
        updateMeter(0, shape.pressing);
        return true;
      }
      const pull = Math.hypot(pullX, pullY);
      const pullDeg = pull > 0.05 ? (Math.atan2(pullY, pullX) * 180) / Math.PI : 0;
      const stretch = 1 + Math.min(0.3, pull * 0.0066);
      const pinch = 1 - Math.min(0.085, pull * 0.002);
      const tx = pullX + nx * 5 * k;
      const ty = pullY + ny * 4 * k;
      wrap.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${pullDeg.toFixed(2)}deg) scale(${((1 + 0.03 * k) * stretch).toFixed(4)}, ${((1 - 0.048 * k) * pinch).toFixed(4)}) rotate(${(-pullDeg).toFixed(2)}deg) rotate(${(nx * 1.2 * k).toFixed(2)}deg)`;
      scene.classList.toggle('is-squishing', shape.pressing);
      updateMeter(shape.total, shape.pressing);
      return false;
    }

    function loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastLoopTime) / 1000 || 0.016));
      lastLoopTime = now;
      const resting = applyShape(dt);
      const engineBusy = engine.count() > 0;
      if (resting && !shape.pressing && !engineBusy) {
        loopId = null;
        return;
      }
      loopId = requestAnimationFrame(loop);
    }

    function kickLoop() {
      if (loopId == null) {
        lastLoopTime = performance.now();
        loopId = requestAnimationFrame(loop);
      }
    }

    function frame(state) {
      shape.total = state.totalDepth;
      shape.pressing = state.pressing;
      shape.active = state.active;
      kickLoop();
    }

    const surface = createSlowSurface({
      fill: `url(#${uid}-dent)`,
      rim: '#FFF8E8',
      fold: '#8A4F1B',
      aspect: 0.78,
    });

    function createDent(dent) {
      const refs = surface.createDent();
      dentsLayer.appendChild(refs.el);
      return refs;
    }

    const engine = createSlowDentEngine({
      layer: dentsLayer,
      createDent,
      applyDent: surface.applyDent,
      frame,
      radius: [58, 76],
      trailRadius: [40, 54],
      trailDistance: 28,
      recovery: [2200, 3000],
      holdMs: 130,
      delayJitter: 200,
      maxDents: 200,
    });

    // 离吐司中心越远 = 向外拉扯（鼓包）；越近 = 向内捏（凹坑）
    const CX = 200;
    const CY = 205;
    let pressRadial = 0;
    let pullMode = false;

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (!isInsideToast(p.x, p.y)) return;
      event.preventDefault();
      capturePointer(svg, event);
      activePointer = { id: event.pointerId };
      dragState = { id: event.pointerId, startX: p.x, startY: p.y };
      pressRadial = Math.hypot(p.x - CX, p.y - CY);
      pullMode = false;
      targetPullX = 0;
      targetPullY = 0;
      pressCount += 1;
      engine.press(p.x, p.y, { angle: Math.atan2(p.y - CY, p.x - CX), force: 0.55, outward: false });
      kickLoop();
      ctx.sound.squish(rand(0.84, 0.95));
    }

    function onPointerMove(event) {
      if (!activePointer || event.pointerId !== activePointer.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (dragState && dragState.id === event.pointerId) {
        targetPullX = clamp((p.x - dragState.startX) * 0.5, -40, 40);
        targetPullY = clamp((p.y - dragState.startY) * 0.46, -36, 36);
        // 带一点迟滞，方向切换不会来回抖
        const radial = Math.hypot(p.x - CX, p.y - CY) - pressRadial;
        if (!pullMode && radial > 10) pullMode = true;
        else if (pullMode && radial < -4) pullMode = false;
      }
      engine.move(clamp(p.x, 74, 326), clamp(p.y, 60, 352), { trail: true, outward: pullMode });
      kickLoop();
    }

    function endPress(event) {
      if (!activePointer || (event && event.pointerId !== activePointer.id)) return;
      activePointer = null;
      dragState = null;
      targetPullX = 0;
      targetPullY = 0;
      pullMode = false;
      engine.release();
      kickLoop();
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    return {
      reset() {
        activePointer = null;
        dragState = null;
        targetPullX = 0;
        targetPullY = 0;
        pullX = 0;
        pullY = 0;
        biasX = 0;
        biasY = 0;
        pullMode = false;
        pressCount = 0;
        if (loopId != null) cancelAnimationFrame(loopId);
        loopId = null;
        shape.total = 0;
        shape.pressing = false;
        shape.active = null;
        engine.reset();
        wrap.style.transform = '';
        scene.classList.remove('is-healed');
        void scene.offsetWidth;
        scene.classList.add('is-healed');
        if (healTimer) clearTimeout(healTimer);
        healTimer = window.setTimeout(() => {
          scene.classList.remove('is-healed');
          healTimer = null;
        }, 540);
        updateMeter(0, false);
      },
      destroy() {
        activePointer = null;
        engine.destroy();
        if (loopId != null) cancelAnimationFrame(loopId);
        loopId = null;
        if (healTimer) clearTimeout(healTimer);
      },
    };
  },
};

export default meta;
