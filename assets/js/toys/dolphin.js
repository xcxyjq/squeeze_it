// 自选色小海豹 · 脆皮捏捏
// 糖果形状的紧身肤感袋：左右两端用扎带扎紧，袋子较紧地裹住一只大大的白色小海豹脆皮球，周围是海蓝色酱汁。
// 白色海豹球是脆皮的，捏碎后里面的白色内馅会掉出来；拖拽能把白色内馅和蓝色酱汁混在一起，最终变成宝宝浅蓝色。捏袋子其他位置则是软软的。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, pick, irregularShard, shadeColor, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';
import { createMixPainter } from '../mixPaint.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_COLOR = '#1AA6E8';
// 旧版本默认色（棕色）和早期的蓝色渐变都迁移到现在的海水蓝
const LEGACY_DEFAULTS = ['#B86A45', '#7CC8F5', '#2F8FDE', '#1E6BC4'];
const COLORS = [
  { name: '海水蓝', value: '#1AA6E8' },
  { name: '蜜桃粉', value: '#EF7FA3' },
  { name: '薄荷绿', value: '#57C29B' },
  { name: '奶油黄', value: '#F2BE4E' },
  { name: '葡萄紫', value: '#9678DE' },
  { name: '落日橙', value: '#F18549' },
  { name: '可可棕', value: '#B86A45' },
];
const BAG_PATH = 'M148 78C182 62 298 62 332 78C362 92 372 132 372 180C372 236 350 280 310 294C280 302 200 302 170 294C130 280 108 236 108 180C108 132 118 92 148 78Z';
const BALL = { x: 240, y: 184, r: 102 };
const BABY_BLUE = '#C4EAFF';

function normalizeHex(value) {
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean.slice(1).split('').map((c) => c + c).join('')}`.toUpperCase();
  }
  return null;
}

const meta = {
  id: 'dolphin',
  name: '自选色小海豹',
  shortName: '小海豹',
  category: 'crispy',
  descriptor: '紧身袋脆球酱汁',
  cardMeta: '脆皮球 · 拖拽处混成浅蓝',
  bag: true, // 敲一敲声：有袋子更闷，没袋子更脆
  knockPitch: 0.66,
  knockMuffle: 0.5,
  tip: '紧身肤感袋裹着大大只的小海豹脆皮球，表情印在袋子表面不会被捏掉；袋子其他位置捏起来是软的，把白球捏碎后里面的白色内馅会掉出来，拖拽过的地方会被混成宝宝浅蓝色。',
  theme: {
    bg: '#B4DDFB',
    bg2: '#F0FAFF',
    ink: '#0F3A60',
    accent: '#FF7F9F',
    pill: '#86C9F5',
    word: 'SQUISH',
  },

  mount(root, ctx) {
    const uid = nextUid('dolphin');
    const swatchButtons = COLORS.map(
      (c) => `<button type="button" class="swatch" data-color="${c.value}" style="--c:${c.value}" title="${c.name}" aria-label="${c.name}"></button>`,
    ).join('');

    root.innerHTML = `
      <div class="toy-scene dolphin-scene">
        <span class="toy-floor dolphin-floor" aria-hidden="true"></span>
        <div class="dolphin-wrap">
          <svg class="toy-svg dolphin-svg" viewBox="0 0 480 360" role="img" aria-label="糖果形状的肤感袋，左右用扎带扎起，袋子里是软软的小海豹白球和彩色酱汁，点击或拖动来捏它">
            <defs>
              <linearGradient id="${uid}-sauce" x1="0" y1="0" x2=".8" y2="1">
                <stop offset="0" class="d-stop-1"/>
                <stop offset=".5" class="d-stop-2"/>
                <stop offset="1" class="d-stop-3"/>
              </linearGradient>
              <linearGradient id="${uid}-bag" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".55" stop-color="#F3F7FB"/>
                <stop offset="1" stop-color="#DDE6EF"/>
              </linearGradient>
              <linearGradient id="${uid}-wrapper" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".5" stop-color="#EFF5FA"/>
                <stop offset="1" stop-color="#D6E4F0"/>
              </linearGradient>
              <linearGradient id="${uid}-tie" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" class="d-stop-1"/>
                <stop offset="1" class="d-stop-3"/>
              </linearGradient>
              <radialGradient id="${uid}-ball" cx=".36" cy=".28" r=".85">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".55" stop-color="#FCF9F2"/>
                <stop offset=".85" stop-color="#EFE8DB"/>
                <stop offset="1" stop-color="#DED4C3"/>
              </radialGradient>
              <radialGradient id="${uid}-ball-shade" cx=".5" cy=".42" r=".62">
                <stop offset=".55" stop-color="#A08C70" stop-opacity="0"/>
                <stop offset="1" stop-color="#A08C70" stop-opacity=".22"/>
              </radialGradient>
              <radialGradient id="${uid}-filling" cx=".4" cy=".34" r=".78">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".58" stop-color="#FFF9ED"/>
                <stop offset="1" stop-color="#ECDDC2"/>
              </radialGradient>
              <!-- 被捏的位置只用一层柔和的透亮高光，不再变暗 -->
              <radialGradient id="${uid}-dent" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#FFFFFF" stop-opacity=".42"/>
                <stop offset=".55" stop-color="#FFFFFF" stop-opacity=".17"/>
                <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
              </radialGradient>
              <clipPath id="${uid}-bag-clip"><path d="${BAG_PATH}"/></clipPath>
              <clipPath id="${uid}-ball-clip"><circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}"/></clipPath>
            </defs>

            <!-- 两端糖纸与扎带 -->
            <g class="d-wrapper">
              <path class="d-wrap-end" d="M126 124C102 114 76 98 48 70C68 108 72 144 72 180C72 216 68 252 48 290C76 262 102 246 126 236Z" fill="url(#${uid}-wrapper)" stroke="#C0D1E0" stroke-width="2.4"/>
              <g fill="none" stroke="#C7D8E6" stroke-width="2.2" stroke-linecap="round" opacity=".85">
                <path d="M114 138C94 122 72 102 60 84"/>
                <path d="M114 162C90 152 70 142 60 134"/>
                <path d="M114 202C90 212 70 224 60 234"/>
                <path d="M114 226C94 242 72 262 60 280"/>
              </g>
              <path class="d-wrap-end" d="M354 124C378 114 404 98 432 70C412 108 408 144 408 180C408 216 412 252 432 290C404 262 378 246 354 236Z" fill="url(#${uid}-wrapper)" stroke="#C0D1E0" stroke-width="2.4"/>
              <g fill="none" stroke="#C7D8E6" stroke-width="2.2" stroke-linecap="round" opacity=".85">
                <path d="M366 138C386 122 408 102 420 84"/>
                <path d="M366 162C390 152 410 142 420 134"/>
                <path d="M366 202C390 212 410 224 420 234"/>
                <path d="M366 226C386 242 408 262 420 280"/>
              </g>
            </g>

            <g class="d-bag-group">
              <path class="d-bag-base" d="${BAG_PATH}" fill="url(#${uid}-bag)"/>

              <g clip-path="url(#${uid}-bag-clip)">
                <!-- 酱汁 -->
                <path d="${BAG_PATH}" fill="url(#${uid}-sauce)" class="d-sauce-base"/>
                <g class="d-sauce-swirl">
                  <ellipse cx="154" cy="126" rx="54" ry="40" transform="rotate(-24 154 126)" fill="var(--d-light)" opacity=".62"/>
                  <ellipse cx="330" cy="142" rx="44" ry="36" transform="rotate(22 330 142)" fill="var(--d-dark)" opacity=".2"/>
                  <ellipse cx="170" cy="272" rx="54" ry="30" transform="rotate(-10 170 272)" fill="var(--d-dark)" opacity=".16"/>
                  <ellipse cx="320" cy="270" rx="46" ry="28" transform="rotate(12 320 270)" fill="var(--d-light)" opacity=".46"/>
                  <ellipse cx="140" cy="112" rx="28" ry="10" transform="rotate(-34 140 112)" fill="#FFFFFF" opacity=".54"/>
                  <ellipse cx="332" cy="96" rx="22" ry="8" transform="rotate(28 332 96)" fill="#FFFFFF" opacity=".4"/>
                  <ellipse cx="246" cy="306" rx="60" ry="14" transform="rotate(-6 246 306)" fill="#FFFFFF" opacity=".22"/>
                </g>

                <foreignObject x="0" y="0" width="480" height="360" class="mix-fo">
                  <canvas class="dolphin-mix-canvas" width="480" height="360"></canvas>
                </foreignObject>

                <!-- 白色海豹脆皮球 -->
                <g class="d-ball-group">
                  <ellipse cx="${BALL.x + 4}" cy="${BALL.y + BALL.r * 0.86}" rx="${BALL.r * 0.82}" ry="${BALL.r * 0.22}" fill="var(--d-deep)" opacity=".22"/>
                  <g class="d-ball-shell">
                    <circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="url(#${uid}-ball)" stroke="#E4DACA" stroke-width="2.8"/>
                    <g clip-path="url(#${uid}-ball-clip)">
                      <circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="url(#${uid}-ball-shade)"/>
                      <ellipse cx="${BALL.x - 38}" cy="${BALL.y - 54}" rx="35" ry="17" transform="rotate(-30 ${BALL.x - 38} ${BALL.y - 54})" fill="#FFFFFF" opacity=".78"/>
                      <ellipse cx="${BALL.x - 52}" cy="${BALL.y - 64}" rx="12" ry="6.5" transform="rotate(-32 ${BALL.x - 52} ${BALL.y - 64})" fill="#FFFFFF" opacity=".9"/>
                    </g>
                    <circle cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="none" stroke="#C9BEA9" stroke-width="1.6" opacity=".4"/>
                  </g>
                  <g clip-path="url(#${uid}-ball-clip)">
                    <!-- 裂痕先画在脆壳上，再由破口内馅盖住，避免裂痕出现在内馅上 -->
                    <g class="d-ball-cracks"></g>
                    <g class="d-ball-holes"></g>
                    <g class="d-ball-fill"></g>
                  </g>
                </g>

                <!-- 白球捏碎后掉进酱汁里的脆壳碎片与混合纹路 -->
                <g class="d-shards"></g>

                <!-- 袋面凹坑与折纹 -->
                <g class="d-dents"></g>
                <g class="d-crinkles"></g>

                <!-- 小海豹表情印在袋子表面，不随球被捏碎或缩放 -->
                <g class="d-seal-face">
                  <ellipse cx="${BALL.x - 50}" cy="${BALL.y + 21}" rx="13" ry="8" fill="#FFB3C5" opacity=".72"/>
                  <ellipse cx="${BALL.x + 50}" cy="${BALL.y + 21}" rx="13" ry="8" fill="#FFB3C5" opacity=".72"/>
                  <ellipse cx="${BALL.x - 34}" cy="${BALL.y - 11}" rx="7.6" ry="9.2" fill="#3D4A55"/>
                  <ellipse cx="${BALL.x + 34}" cy="${BALL.y - 11}" rx="7.6" ry="9.2" fill="#3D4A55"/>
                  <circle cx="${BALL.x - 36.8}" cy="${BALL.y - 14.4}" r="2.6" fill="#FFFFFF"/>
                  <circle cx="${BALL.x + 31.2}" cy="${BALL.y - 14.4}" r="2.6" fill="#FFFFFF"/>
                  <ellipse cx="${BALL.x}" cy="${BALL.y + 14}" rx="10.5" ry="7.8" fill="#4A5661"/>
                  <ellipse cx="${BALL.x - 2.8}" cy="${BALL.y + 11.6}" rx="2.9" ry="1.8" fill="#FFFFFF" opacity=".62"/>
                  <path d="M${BALL.x} ${BALL.y + 21.5}C${BALL.x - 9.5} ${BALL.y + 34} ${BALL.x - 25} ${BALL.y + 28} ${BALL.x - 29.5} ${BALL.y + 19}" fill="none" stroke="#6A7680" stroke-width="2.7" stroke-linecap="round"/>
                  <path d="M${BALL.x} ${BALL.y + 21.5}C${BALL.x + 9.5} ${BALL.y + 34} ${BALL.x + 25} ${BALL.y + 28} ${BALL.x + 29.5} ${BALL.y + 19}" fill="none" stroke="#6A7680" stroke-width="2.7" stroke-linecap="round"/>
                  <g fill="none" stroke="#B9AFA0" stroke-width="1.8" stroke-linecap="round" opacity=".9">
                    <path d="M${BALL.x - 40} ${BALL.y + 15}C${BALL.x - 54} ${BALL.y + 12} ${BALL.x - 66} ${BALL.y + 9} ${BALL.x - 76} ${BALL.y + 7}"/>
                    <path d="M${BALL.x - 40} ${BALL.y + 21}C${BALL.x - 55} ${BALL.y + 24} ${BALL.x - 67} ${BALL.y + 26} ${BALL.x - 77} ${BALL.y + 29}"/>
                    <path d="M${BALL.x + 40} ${BALL.y + 15}C${BALL.x + 54} ${BALL.y + 12} ${BALL.x + 66} ${BALL.y + 9} ${BALL.x + 76} ${BALL.y + 7}"/>
                    <path d="M${BALL.x + 40} ${BALL.y + 21}C${BALL.x + 55} ${BALL.y + 24} ${BALL.x + 67} ${BALL.y + 26} ${BALL.x + 77} ${BALL.y + 29}"/>
                  </g>
                </g>

                <!-- 肤感袋柔光 -->
                <path d="${BAG_PATH}" fill="url(#${uid}-bag)" opacity=".4" class="d-bag-film"/>
                <path d="M136 92C170 68 216 60 258 60" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".55"/>
                <path d="M128 288C152 310 190 320 228 322" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".35"/>
              </g>

              <path d="${BAG_PATH}" fill="none" class="d-bag-outline"/>
              <path d="M148 78C184 60 224 56 256 56C288 56 330 62 364 92" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="2 8" opacity=".72"/>
            </g>

            <!-- 左右扎带 -->
            <g class="d-ties">
              <rect x="102" y="112" width="20" height="136" rx="10" fill="url(#${uid}-tie)" stroke="var(--d-deep)" stroke-opacity=".35" stroke-width="1.8"/>
              <rect x="107" y="126" width="5" height="108" rx="2.5" fill="#FFFFFF" opacity=".42"/>
              <ellipse cx="112" cy="180" rx="16" ry="13" fill="url(#${uid}-tie)" stroke="var(--d-deep)" stroke-opacity=".3" stroke-width="1.6"/>
              <ellipse cx="108" cy="175" rx="5" ry="4" fill="#FFFFFF" opacity=".45"/>

              <rect x="358" y="112" width="20" height="136" rx="10" fill="url(#${uid}-tie)" stroke="var(--d-deep)" stroke-opacity=".35" stroke-width="1.8"/>
              <rect x="363" y="126" width="5" height="108" rx="2.5" fill="#FFFFFF" opacity=".42"/>
              <ellipse cx="368" cy="180" rx="16" ry="13" fill="url(#${uid}-tie)" stroke="var(--d-deep)" stroke-opacity=".3" stroke-width="1.6"/>
              <ellipse cx="364" cy="175" rx="5" ry="4" fill="#FFFFFF" opacity=".45"/>
            </g>
          </svg>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="dolphin-palette" role="group" aria-label="给小海豹选酱汁颜色">
        <span class="palette-label">自选颜色</span>
        <div class="swatches">
          ${swatchButtons}
          <label class="swatch swatch-custom" title="调色盘：自定义颜色">
            <input type="color" value="${DEFAULT_COLOR}" aria-label="自定义酱汁颜色">
            <span aria-hidden="true">+</span>
          </label>
        </div>
      </div>
    `);

    const scene = root.querySelector('.dolphin-scene');
    const wrap = root.querySelector('.dolphin-wrap');
    const svg = root.querySelector('.dolphin-svg');
    const bagEl = root.querySelector('.d-bag-base');
    const ballFillLayer = root.querySelector('.d-ball-fill');
    const ballHolesLayer = root.querySelector('.d-ball-holes');
    const ballCracksLayer = root.querySelector('.d-ball-cracks');
    const shardsLayer = root.querySelector('.d-shards');
    const ballGroup = root.querySelector('.d-ball-group');
    const mixPainter = createMixPainter({ canvas: root.querySelector('.dolphin-mix-canvas'), width: 480, height: 360 });
    const crinklesLayer = root.querySelector('.d-crinkles');
    const dentsLayer = root.querySelector('.d-dents');
    const swatches = [...extra.querySelectorAll('.swatch')];
    const customInput = extra.querySelector('input[type="color"]');

    // ---------- 颜色 ----------
    let currentColor = DEFAULT_COLOR;

    function setColor(hex, { sound = false, persist = true } = {}) {
      const color = normalizeHex(hex);
      if (!color) return;
      currentColor = color;
      scene.style.setProperty('--d-body', color);
      scene.style.setProperty('--d-light', shadeColor(color, 56));
      scene.style.setProperty('--d-dark', shadeColor(color, -28));
      scene.style.setProperty('--d-deep', shadeColor(color, -52));
      scene.style.setProperty('--d-belly', shadeColor(color, 94));
      customInput.value = color;
      let matched = false;
      swatches.forEach((btn) => {
        if (!btn.dataset.color) return;
        const active = btn.dataset.color.toUpperCase() === color;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) matched = true;
      });
      swatches.forEach((btn) => {
        if (btn.classList.contains('swatch-custom')) btn.classList.toggle('is-active', !matched);
      });
      if (persist) {
        ctx.prefs.dolphinColor = color;
        ctx.savePrefs();
      }
      if (sound) ctx.sound.pop();
    }

    swatches.forEach((btn) => {
      if (!btn.dataset.color) return;
      btn.addEventListener('click', () => {
        if (btn.dataset.color.toUpperCase() === currentColor) return;
        setColor(btn.dataset.color, { sound: true });
        resetDolphin();
        ctx.refreshKnock?.();
        ctx.toast(`已换成${btn.title}，重新开捏吧`);
      });
    });
    customInput.addEventListener('input', () => setColor(customInput.value, { sound: false }));
    customInput.addEventListener('change', () => {
      resetDolphin();
      ctx.refreshKnock?.();
      ctx.sound.click();
    });

    const savedRaw = ctx.prefs.dolphinColor || DEFAULT_COLOR;
    const savedColor = LEGACY_DEFAULTS.includes(String(savedRaw).toUpperCase()) ? DEFAULT_COLOR : savedRaw;
    setColor(savedColor, { persist: false });

    // ---------- 弹簧形变 ----------
    const spring = {
      tx: { x: 0, v: 0, t: 0 },
      ty: { x: 0, v: 0, t: 0 },
      rot: { x: 0, v: 0, t: 0 },
      sx: { x: 1, v: 0, t: 1 },
      sy: { x: 1, v: 0, t: 1 },
    };
    let rafId = null;
    let lastFrame = 0;
    let pressing = false;
    let active = null;
    let ballHits = 0;
    let ballBroken = false;
    let ballMash = 0;
  let ballRingBroken = false;
    let ballZones = [];
    let ballDeform = { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 };
    let lastSoftSound = 0;

    function applyTransform() {
      wrap.style.transform = `translate(${spring.tx.x.toFixed(2)}px, ${spring.ty.x.toFixed(2)}px) rotate(${spring.rot.x.toFixed(2)}deg) scale(${spring.sx.x.toFixed(4)}, ${spring.sy.x.toFixed(4)})`;
    }

    function tick(now) {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastFrame) / 1000 || 0.016));
      lastFrame = now;
      let moving = false;
      Object.keys(spring).forEach((key) => {
        const s = spring[key];
        const isScale = key === 'sx' || key === 'sy';
        const k = isScale ? 280 : 230;
        const c = isScale ? 21 : 23;
        const accel = -k * (s.x - s.t) - c * s.v;
        s.v += accel * dt;
        s.x += s.v * dt;
        if (Math.abs(s.v) > 0.0006 || Math.abs(s.x - s.t) > 0.0008) {
          moving = true;
        } else {
          s.x = s.t;
          s.v = 0;
        }
      });
      applyTransform();
      if (moving || pressing) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function kickSpring() {
      if (rafId == null) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function aimAt(x, y) {
      const nx = clamp((x - 240) / 200, -1, 1);
      const ny = clamp((y - 180) / 150, -1, 1);
      spring.tx.t = nx * 10;
      spring.ty.t = ny * 7;
      spring.rot.t = nx * 3;
      spring.sx.t = 1 + 0.04 + 0.045 * Math.abs(nx) - 0.015 * Math.abs(ny);
      spring.sy.t = 1 - 0.05 - 0.028 * Math.abs(ny) + 0.015 * Math.abs(nx);
    }

    function releaseAim() {
      spring.tx.t = 0;
      spring.ty.t = 0;
      spring.rot.t = 0;
      spring.sx.t = 1;
      spring.sy.t = 1;
    }

    // ---------- 折纹与凹坑 ----------
    function isOnCandy(x, y) {
      try {
        if (bagEl.isPointInFill(new DOMPoint(x, y))) return true;
      } catch {
        /* 忽略 */
      }
      return x > 20 && x < 460 && y > 64 && y < 312;
    }

    function isOnBall(x, y) {
      return Math.hypot(x - BALL.x, y - BALL.y) <= BALL.r + 4;
    }

    function addCrinkle(p, drag) {
      const angle = rand(0, Math.PI * 2);
      const len = drag ? rand(26, 44) : rand(36, 62);
      const { d } = jaggedPath(clamp(p.x, 42, 438), clamp(p.y, 76, 300), angle, len, 4, 0.6);
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('pathLength', '1');
      path.setAttribute('class', 'd-crinkle');
      crinklesLayer.appendChild(path);
      if (!drag && Math.random() < 0.5) {
        const branch = jaggedPath(
          clamp(p.x + rand(-12, 12), 42, 438),
          clamp(p.y + rand(-10, 10), 76, 300),
          angle + rand(1.4, 2.2),
          rand(20, 34),
          3,
          0.68,
        );
        const p2 = document.createElementNS(SVG_NS, 'path');
        p2.setAttribute('d', branch.d);
        p2.setAttribute('pathLength', '1');
        p2.setAttribute('class', 'd-crinkle d-crinkle-thin');
        crinklesLayer.appendChild(p2);
      }
    }

    function addDent(p, radius) {
      const ellipse = document.createElementNS(SVG_NS, 'ellipse');
      ellipse.setAttribute('cx', clamp(p.x, 98, 382).toFixed(1));
      ellipse.setAttribute('cy', clamp(p.y, 66, 312).toFixed(1));
      ellipse.setAttribute('rx', radius.toFixed(1));
      ellipse.setAttribute('ry', (radius * 0.76).toFixed(1));
      ellipse.setAttribute('fill', `url(#${uid}-dent)`);
      ellipse.setAttribute('class', 'd-dent-mark');
      dentsLayer.appendChild(ellipse);
    }

    function addBallCrackAt(z, level, isNew) {
      const count = isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < count; i += 1) {
        const angle = rand(0, Math.PI * 2);
        const len = isNew ? rand(16, 26) : level === 2 ? rand(28, 44) : level === 3 ? rand(34, 52) : rand(22, 38);
        const sx = clamp(z.x + rand(-5, 5), BALL.x - BALL.r * 0.86, BALL.x + BALL.r * 0.86);
        const sy = clamp(z.y + rand(-5, 5), BALL.y - BALL.r * 0.86, BALL.y + BALL.r * 0.86);
        const { d } = jaggedPath(sx, sy, angle, len, isNew ? 3 : 4, 0.56);
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('pathLength', '1');
        path.setAttribute('class', 'd-ball-crack');
        path.style.strokeWidth = level >= 4 ? '0.9' : level >= 2 ? '1.8' : '1.3';
        ballCracksLayer.appendChild(path);
      }
    }

    function addBallShards(zone, level, isNew) {
      const colors = ['#FCF9F2', '#F0E9DB', '#FFFFFF', '#E6DCCB'];
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(8, 13) : level === 2 ? rand(6, 10) : level === 3 ? rand(4, 7) : rand(2.2, 4.4);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(12, level >= 3 ? 32 : 42);
        const sx = clamp(zone.x + Math.cos(a) * dist, 128, 352);
        const sy = clamp(zone.y + Math.sin(a) * dist, 86, 284);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.78, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#D0C2AE');
        shard.setAttribute('stroke-width', '1.1');
        shard.setAttribute('opacity', rand(0.84, 0.96).toFixed(2));
        shard.setAttribute('class', 'd-shard');
        shard._sx = sx;
        shard._sy = sy;
        shard.setAttribute('transform', `rotate(${rand(-60, 60).toFixed(0)} ${sx.toFixed(1)} ${sy.toFixed(1)})`);
        shardsLayer.appendChild(shard);
      }
    }

    function addBallZone(p, drag) {
      const qx = p.x - BALL.x;
      const qy = p.y - BALL.y;
      const d = Math.hypot(qx, qy) || 1;
      const maxR = BALL.r * 0.9;
      const k = Math.min(1, maxR / d);
      const zx = BALL.x + qx * k;
      const zy = BALL.y + qy * k;
      // 整只球表面都能被捏破，不限制破口数量
      const res = registerDamage(ballZones, zx, zy, { merge: drag ? 12 : 20, maxZones: 48 });
      const { zone, level, isNew } = res;
      zone.level = level;
      const radius = [0, 15, 27, 40, 52][level];
      // 和薄荷生巧一样：第一下只在脆壳上裂开并掉碎屑，第二下起才露出白色内馅的破口
      if (level >= 2) {
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'd-ball-hole');
          patch.setAttribute('fill', `url(#${uid}-filling)`);
          patch.setAttribute('stroke', '#C7AD86');
          patch.setAttribute('stroke-width', '2');
          ballHolesLayer.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius, radius * 0.93, 0.16, zone.x * 0.06));
        pulseClass(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping');

        const gleam = document.createElementNS(SVG_NS, 'ellipse');
        gleam.setAttribute('cx', (zone.x - radius * 0.26).toFixed(1));
        gleam.setAttribute('cy', (zone.y - radius * 0.3).toFixed(1));
        gleam.setAttribute('rx', (radius * 0.3).toFixed(1));
        gleam.setAttribute('ry', (radius * 0.17).toFixed(1));
        gleam.setAttribute('fill', '#FFFFFF');
        gleam.setAttribute('opacity', '.9');
        gleam.setAttribute('class', 'd-ball-hole-gleam');
        ballHolesLayer.appendChild(gleam);
        window.setTimeout(() => gleam.remove(), 950);

        addBallFill({ x: zone.x, y: zone.y }, drag, level >= 3 ? 3 : 2);
      }
      addBallCrackAt(zone, level, isNew);
      addBallShards(zone, level, isNew);
      return res;
    }

    function addBallFill(p, drag, count) {
      const colors = ['#FFFFFF', '#FFFDF7', '#FFF7EA', '#FFFFFF'];
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const rr = rand(0, 18 + count * 3);
        const cx = clamp(p.x + Math.cos(a) * rr, BALL.x - BALL.r * 0.7, BALL.x + BALL.r * 0.7);
        const cy = clamp(p.y + Math.sin(a) * rr, BALL.y - BALL.r * 0.7, BALL.y + BALL.r * 0.7);
        const r = drag ? rand(5, 9) : rand(8, 13);
        const blob = document.createElementNS(SVG_NS, 'ellipse');
        blob.setAttribute('cx', cx.toFixed(1));
        blob.setAttribute('cy', cy.toFixed(1));
        blob.setAttribute('rx', (r * rand(0.9, 1.25)).toFixed(1));
        blob.setAttribute('ry', (r * rand(0.72, 1)).toFixed(1));
        blob.setAttribute('transform', `rotate(${rand(-40, 40).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})`);
        blob.setAttribute('fill', pick(colors));
        blob.setAttribute('stroke', '#CEB892');
        blob.setAttribute('stroke-width', '1.2');
        blob.setAttribute('opacity', '1');
        blob.setAttribute('class', 'd-ball-fill-blob');
        ballFillLayer.appendChild(blob);
      }
    }

    function nudgeShards(p, dx, dy) {
      const stepX = clamp(dx, -20, 20) * 0.42;
      const stepY = clamp(dy, -20, 20) * 0.42;
      [...shardsLayer.children].forEach((el) => {
        if (el._sx == null || Math.hypot(p.x - el._sx, p.y - el._sy) > 66) return;
        el._ox = clamp((el._ox || 0) + stepX + rand(-1.1, 1.1), -28, 28);
        el._oy = clamp((el._oy || 0) + stepY + rand(-1.1, 1.1), -24, 24);
        el.setAttribute('transform', `translate(${el._ox.toFixed(1)} ${el._oy.toFixed(1)}) rotate(${rand(-60, 60).toFixed(0)} ${el._sx.toFixed(1)} ${el._sy.toFixed(1)})`);
      });
    }

    function applyBallCrushShape() {
      // 和薄荷生巧里的脆块一样：被按到只会稍微揉歪一点，不会变扁、变透明或消失
      const d = ballDeform;
      ballGroup.style.transform = `translate(${d.tx.toFixed(1)}px, ${d.ty.toFixed(1)}px) rotate(${d.rot.toFixed(1)}deg) scale(${d.sx.toFixed(3)}, ${d.sy.toFixed(3)})`;
      ballGroup.style.opacity = '';
      ballGroup.style.filter = '';
    }

    function deformBall(justOpened, drag) {
      // 与薄荷生巧 deformPiece 完全一致的受力逻辑
      const amp = justOpened ? 1.3 : drag ? 0.42 : 0.8;
      const d = ballDeform;
      d.sx = clamp(d.sx * (1 + rand(0.012, 0.034) * amp), 1, 1.3);
      d.sy = clamp(d.sy * (1 - rand(0.002, 0.008) * amp), 0.94, 1);
      d.rot *= 0.8;
      d.tx *= 0.86;
      d.ty = clamp(d.ty + rand(0.05, 0.22) * amp, 0, 5);
      applyBallCrushShape();
    }

    function nearExposedFilling(p) {
      return ballZones.some((z) => z.level >= 2 && Math.hypot(p.x - z.x, p.y - z.y) <= 18 + z.level * 14);
    }

    function refreshRingBroken() {
      if (ballRingBroken) return;
      // 整圈 8 个方向都至少有一个捏开的破口后，海豹球就可以像手作球一样自由混色
      const sectors = new Set();
      ballZones.forEach((z) => {
        if (z.level < 2) return;
        const a = Math.atan2(z.y - BALL.y, z.x - BALL.x);
        // 扇区中心偏移半格，避免恰好落在 45° 边界的破口被重复计入同一格
        sectors.add(Math.floor((((a + Math.PI) / (Math.PI * 2)) * 8) + 0.5) % 8);
      });
      if (sectors.size >= 8) {
        ballRingBroken = true;
        scene.classList.add('is-ring-broken');
      }
    }

    function addMix(p, drag, angle = 0) {
      if (!ballBroken) return;
      const dx = drag ? Math.cos(angle) * 12 : 0;
      const dy = drag ? Math.sin(angle) * 12 : 0;
      const ring = ballRingBroken;
      // 只有揉到破口、白色内馅真正露出来的地方，才把白馅和酱汁混在一起；
      // 整圈都捏碎后，就像手作球一样揉到哪都能混色；还没破开时只抹开原本的酱汁。
      const hasFilling = ring || nearExposedFilling(p) || (ballMash > 0.04 && Math.hypot(p.x - BALL.x, p.y - BALL.y) <= BALL.r * 1.18);
      // 混色只用干净的亮蓝 + 白 + 同色系亮色，不掺黑灰或暗色
      const palette = ring
        ? ['#FFFFFF', '#F0FCFF', '#9FE8FF', shadeColor(currentColor, 84), shadeColor(currentColor, 52), shadeColor(currentColor, 26)]
        : hasFilling
          ? ['#FFFFFF', '#F2FBFF', shadeColor(currentColor, 76), shadeColor(currentColor, 44)]
          : [shadeColor(currentColor, 38), shadeColor(currentColor, 20), shadeColor(currentColor, 6)];
      mixPainter.paint(p.x, p.y, dx, dy, palette, { size: ring && drag ? 30 : drag ? (hasFilling ? 25 : 22) : 18 });
    }

    function mashBallNear(p, amount = 0.05) {
      if (!ballBroken || ballMash >= 1) return;
      const d = Math.hypot(p.x - BALL.x, p.y - BALL.y);
      if (d > BALL.r * 1.5) return;
      const k = clamp(1 - d / (BALL.r * 1.5), 0.25, 1);
      ballMash = clamp(ballMash + amount * k, 0, 1);
      applyBallCrushShape();
    }

    function squishAt(p, event, { drag = false, angle = 0 } = {}) {
      const onBall = isOnBall(p.x, p.y);
      scene.classList.toggle('is-ball-press', onBall);
      if (onBall) {
        // 白色海豹球是脆皮的：按到哪碎到哪，同一个位置越捏越碎；揉久了才会软成一滩
        if (!drag) ballHits += 1;
        const wasSoft = ballBroken;
        const wasBroken = ballBroken;
        const hit = addBallZone(p, drag);
        const openedNow = hit.level >= 2;
        if (openedNow) {
          ballBroken = true;
          scene.classList.add('is-ball-broken');
        }
        refreshRingBroken();
        deformBall(openedNow && !wasBroken, drag);
        if (drag && ballBroken) {
          ballMash = clamp(ballMash + 0.035, 0, 1);
          applyBallCrushShape();
        }
        addMix(p, drag, angle);
        if (openedNow && !wasBroken) ctx.sound.snap();
        if (wasSoft) ctx.sound.mush(rand(0.92, 1.08), 0.88);
        else if (hit.level >= 2) ctx.sound.crunch(rand(0.98, 1.14));
        else if (drag) ctx.sound.crunch(rand(0.98, 1.24));
        else ctx.sound.crisp(rand(0.96, 1.18), { strength: 0.86 });
      } else {
        // 袋子和酱汁是软软的：只留下软凹坑和软折纹
        addDent(p, drag ? rand(15, 22) : rand(24, 34));
        addCrinkle(p, drag);
        addMix(p, drag, angle);
        if (drag) {
          ctx.sound.crinkle(rand(0.94, 1.18), 0.72);
          ctx.sound.squish(rand(1.0, 1.14));
        } else {
          ctx.sound.crinkle(rand(0.9, 1.12), 0.62);
        }
      }
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: onBall ? (drag ? 3 : 6) : drag ? 3 : 5,
        colors: onBall
          ? ['#FFFFFF', '#F7F1E6', BABY_BLUE, '#EBE2D2']
          : [currentColor, shadeColor(currentColor, 48), shadeColor(currentColor, -40), '#FFFFFF'],
        spread: drag ? 44 : 72,
        size: [3, 7],
        shape: onBall ? 'square' : 'circle',
      });
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (!isOnCandy(p.x, p.y)) return;
      event.preventDefault();
      capturePointer(svg, event);
      pressing = true;
      active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now() };
      scene.classList.add('is-pressing');
      aimAt(p.x, p.y);
      kickSpring();
      squishAt(p, event);
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      aimAt(p.x, p.y);
      scene.classList.toggle('is-ball-press', isOnBall(p.x, p.y));
      const dx = p.x - active.lastX;
      const dy = p.y - active.lastY;
      const dist = Math.hypot(dx, dy);
      const now = performance.now();
      if (dist >= 32 && now - active.lastTime >= 70) {
        const angle = Math.atan2(dy, dx);
        if (isOnCandy(p.x, p.y)) {
          const onBall = isOnBall(p.x, p.y);
          squishAt(p, event, { drag: true, angle });
          mashBallNear(p, onBall ? 0.02 : 0.055);
          if (ballBroken && !onBall && now - lastSoftSound > 140) {
            lastSoftSound = now;
            ctx.sound.mush(rand(0.9, 1.08), 0.82);
          }
        }
        active.lastX = p.x;
        active.lastY = p.y;
        active.lastTime = now;
        nudgeShards(p, dx, dy);
      }
      kickSpring();
    }

    function endPress(event) {
      if (!active || (event && event.pointerId !== active.id)) return;
      active = null;
      pressing = false;
      scene.classList.remove('is-pressing');
      scene.classList.remove('is-ball-press');
      releaseAim();
      kickSpring();
    }

    function resetDolphin() {
      active = null;
      pressing = false;
      ballHits = 0;
      ballBroken = false;
      ballMash = 0;
      ballRingBroken = false;
      ballZones = [];
      ballDeform = { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 };
      ballGroup.style.transform = '';
      ballGroup.style.opacity = '';
      ballGroup.style.filter = '';
      crinklesLayer.replaceChildren();
      dentsLayer.replaceChildren();
      ballFillLayer.replaceChildren();
      ballHolesLayer.replaceChildren();
      ballCracksLayer.replaceChildren();
      shardsLayer.replaceChildren();
      mixPainter.clear();
      scene.classList.remove('is-pressing', 'is-ball-press', 'is-ball-broken', 'is-ring-broken');
      spring.sx.x = 0.93;
      spring.sy.x = 1.06;
      spring.tx.x = 0;
      spring.ty.x = 0;
      spring.rot.x = -1.5;
      releaseAim();
      kickSpring();
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    return {
      reset() {
        resetDolphin();
        setColor(DEFAULT_COLOR, { persist: false });
      },
      destroy() {
        active = null;
        pressing = false;
        if (rafId != null) cancelAnimationFrame(rafId);
        rafId = null;
      },
    };
  },
};

export default meta;
