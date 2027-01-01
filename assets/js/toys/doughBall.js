// 吸手指手作球
// 戳一下手指会被吸住，球面凹进去就不会回弹，捏成什么样就是什么样，不会拉丝也不会延伸。
// 按住拖动时会把球面的颜色揉混，留下永久的凹坑和混色纹路。
import { capturePointer, clamp, rand } from '../utils.js';

const TEX = 380;
const CENTER = TEX / 2;
const RADIUS = TEX / 2;

// ---------- 程序化大理石纹理（球体外观） ----------
const MAX_COLORS = 3;
const COLOR_PRESETS = [
  { name: '薄荷青', value: '#4FBCBF' },
  { name: '樱花粉', value: '#FF8FB2' },
  { name: '奶油黄', value: '#FFD166' },
  { name: '抹茶绿', value: '#9EE3B7' },
  { name: '葡萄紫', value: '#B9A1F2' },
  { name: '天空蓝', value: '#7CC8F5' },
];
const DEFAULT_COLORS = ['#4FBCBF'];

function normalizeColor(value) {
  if (typeof value !== 'string') return null;
  const clean = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean.slice(1).split('').map((c) => c + c).join('')}`.toUpperCase();
  }
  return null;
}

function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').padEnd(6, '0').slice(0, 6);
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function rgbString(rgb, alpha = 1) {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

function rgbToHex(rgb) {
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function buildShades(colors) {
  const rgbs = (colors.length ? colors : DEFAULT_COLORS).map(parseHex);
  const avg = [0, 1, 2].map((ch) => rgbs.reduce((sum, c) => sum + c[ch], 0) / rgbs.length);
  const dark = [24, 18, 18];
  return {
    deep: mixRgb(avg, dark, 0.58),
    dark: mixRgb(avg, dark, 0.42),
    mid: mixRgb(avg, dark, 0.22),
    light: mixRgb(avg, [255, 255, 255], 0.5),
  };
}

function buildMarbleStops(colors) {
  const rgbs = colors.map(parseHex);
  const white = [255, 255, 255];
  const black = [26, 38, 44];
  const light = (c, t) => mixRgb(c, white, t);
  const dark = (c, t) => mixRgb(c, black, t);
  if (rgbs.length === 1) {
    const c = rgbs[0];
    return [
      [0, light(c, 0.9)],
      [0.16, light(c, 0.55)],
      [0.3, c],
      [0.42, dark(c, 0.12)],
      [0.54, light(c, 0.35)],
      [0.66, dark(c, 0.06)],
      [0.8, light(c, 0.6)],
      [0.92, light(c, 0.84)],
      [1, light(c, 0.74)],
    ];
  }
  // 2~3 种颜色：让几种颜色在纹理里交替出现，再叠加明暗变化，形成彩色大理石纹
  const cycles = 4;
  const total = cycles * rgbs.length;
  const stops = [];
  for (let i = 0; i <= total; i += 1) {
    const c = rgbs[i % rgbs.length];
    const cyc = Math.floor(i / rgbs.length) % cycles;
    let col;
    if (cyc === 0) col = light(c, 0.72);
    else if (cyc === 1) col = c;
    else if (cyc === 2) col = light(c, 0.28);
    else col = dark(c, 0.08);
    stops.push([i / total, col]);
  }
  return stops;
}

function buildLut(colors) {
  const stops = buildMarbleStops(colors);
  const lut = new Uint8ClampedArray(256 * 3);
  let seg = 0;
  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    while (seg < stops.length - 2 && t > stops[seg + 1][0]) seg += 1;
    const [p0, c0] = stops[seg];
    const [p1, c1] = stops[seg + 1];
    const k = clamp((t - p0) / (p1 - p0 || 1), 0, 1);
    lut[i * 3] = c0[0] + (c1[0] - c0[0]) * k;
    lut[i * 3 + 1] = c0[1] + (c1[1] - c0[1]) * k;
    lut[i * 3 + 2] = c0[2] + (c1[2] - c0[2]) * k;
  }
  return lut;
}

function hash2(ix, iy) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x, y) {
  return valueNoise(x, y) * 0.62 + valueNoise(x * 2.07 + 7.3, y * 2.07 + 3.1) * 0.38;
}

const marbleCache = new Map();

function getBaseMarble(colors = DEFAULT_COLORS) {
  const palette = colors.map(normalizeColor).filter(Boolean);
  const safeColors = palette.length ? palette.slice(0, MAX_COLORS) : DEFAULT_COLORS;
  const key = safeColors.join('|');
  if (marbleCache.has(key)) return marbleCache.get(key);
  const lut = buildLut(safeColors);
  const img = new ImageData(TEX, TEX);
  const data = img.data;
  let i = 0;
  for (let y = 0; y < TEX; y += 1) {
    const v = y / TEX;
    for (let x = 0; x < TEX; x += 1) {
      const u = x / TEX;
      const w1 = fbm2(u * 2.3 + 11.3, v * 2.3 + 4.7);
      const w2 = fbm2(u * 2.3 + 5.1, v * 2.3 + 9.4);
      const n0 = fbm2(u * 3.15 + (w1 - 0.5) * 2.9, v * 3.15 + (w2 - 0.5) * 2.9);
      const ripple = 0.14 * Math.sin((u * 0.9 + v * 1.3) * Math.PI * 2 + (w1 - 0.5) * 6.2);
      const n = clamp((n0 - 0.5) * 2.25 + 0.5 + ripple, 0, 0.9999);
      const ci = ((n * 255) | 0) * 3;
      const grain = (hash2(x * 3 + 17, y * 3 + 29) - 0.5) * 9;
      data[i] = lut[ci] + grain;
      data[i + 1] = lut[ci + 1] + grain;
      data[i + 2] = lut[ci + 2] + grain;
      data[i + 3] = 255;
      i += 4;
    }
  }
  if (marbleCache.size >= 12) marbleCache.delete(marbleCache.keys().next().value);
  marbleCache.set(key, img);
  return img;
}

const meta = {
  id: 'dough-ball',
  name: '吸手指手作球',
  shortName: '手作球',
  category: 'handmade',
  descriptor: '能捏凹也能拉凸',
  cardMeta: '手作 · 可自选最多 3 色 · 拖拽混色',
  tip: '球始终稳稳待在中间：向内捏拽会凹进去，向外拉扯会鼓出来，都不会回弹；可以自选颜色，一个球最多同时混三种颜色，按住拖动还能把颜色揉混，像揉面团一样。',
  theme: {
    bg: '#D3F1F2',
    bg2: '#F4FDFD',
    ink: '#1D4A4E',
    accent: '#2E9AA0',
    pill: '#A9E2E0',
    word: 'STICKY',
  },

  mount(root, ctx) {
    root.innerHTML = `
      <div class="toy-scene dough-scene">
        <span class="toy-floor dough-floor" aria-hidden="true"></span>
        <div class="dough-wrap">
          <div class="dough-ball" role="application" aria-label="吸手指手作球，按下去会凹进去不回弹，按住拖动可以混色">
            <canvas class="dough-canvas" width="${TEX}" height="${TEX}"></canvas>
            <span class="dough-gloss" aria-hidden="true"></span>
            <span class="dough-film" aria-hidden="true"></span>
          </div>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="dough-panel" role="group" aria-label="手作球颜色，最多选择三种颜色混合">
        <div class="dough-panel-row">
          <span class="dough-panel-title">自选颜色 · 最多 3 种</span>
          <span class="dough-color-count">1 / 3</span>
        </div>
        <div class="pigments dough-presets">
          ${COLOR_PRESETS.map((c) => `<button type="button" class="pigment" data-color="${c.value}" style="--p:${c.value}" title="${c.name}" aria-label="${c.name}" aria-pressed="false"></button>`).join('')}
          <span class="dough-custom-slot"></span>
          <label class="pigment pigment-custom" title="自定义颜色">
            <input type="color" value="${DEFAULT_COLORS[0]}" aria-label="自定义颜色">
            <span>+</span>
          </label>
        </div>
      </div>
    `);

    const scene = root.querySelector('.dough-scene');
    const wrapEl = root.querySelector('.dough-wrap');
    const ballEl = root.querySelector('.dough-ball');
    const canvas = root.querySelector('.dough-canvas');
    const colorCount = extra.querySelector('.dough-color-count');
    const presetWrap = extra.querySelector('.dough-presets');
    const presetButtons = [...presetWrap.querySelectorAll('.pigment[data-color]')];
    const customSlot = extra.querySelector('.dough-custom-slot');
    const customWrap = extra.querySelector('.pigment-custom');
    const customInput = customWrap.querySelector('input[type="color"]');

    const savedColorsRaw = Array.isArray(ctx.prefs.doughColors) ? ctx.prefs.doughColors : DEFAULT_COLORS;
    const savedColors = [];
    savedColorsRaw.forEach((value) => {
      const color = normalizeColor(value);
      if (color && !savedColors.includes(color) && savedColors.length < MAX_COLORS) savedColors.push(color);
    });
    let colors = savedColors.length ? savedColors : [...DEFAULT_COLORS];
    let shades = buildShades(colors);

    function applySceneShade() {
      wrapEl.style.setProperty('--dough-inset', rgbString(shades.deep, 0.3));
    }
    applySceneShade();

    const c2d = canvas.getContext('2d');
    c2d.putImageData(getBaseMarble(colors), 0, 0);

    // 拖拽混色用的临时画布
    const tmpCanvas = document.createElement('canvas');
    const SMEAR = 88;
    tmpCanvas.width = SMEAR;
    tmpCanvas.height = SMEAR;
    const tmpCtx = tmpCanvas.getContext('2d');

    let active = null;
    let pressCount = 0;
    let mix = 0;
    let healTimer = null;
    const deform = { tx: 0, ty: 0 };
    const outlineDeforms = [];
    let dragClient = null;
    let deformRaf = null;
    let deformLast = 0;

    // 轮廓形变用指数缓动平滑逼近目标：捏进去、拉出来都是柔和的变化
    function stepDeform(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - deformLast) / 1000 || 0.016));
      deformLast = now;
      let moving = false;
      const k = 1 - Math.exp(-dt / 0.085);
      outlineDeforms.forEach((d) => {
        const diff = d.amount - d.current;
        if (Math.abs(diff) > 0.0006) {
          d.current += diff * k;
          moving = true;
        } else {
          d.current = d.amount;
        }
      });
      applyDeform();
      deformRaf = moving ? requestAnimationFrame(stepDeform) : null;
    }

    function kickDeform() {
      if (deformRaf == null) {
        deformLast = performance.now();
        deformRaf = requestAnimationFrame(stepDeform);
      }
    }

    function applyDeform() {
      const baseY = 14;
      // 球始终留在正中间，只改变轮廓形状，不做整体平移
      wrapEl.style.transform = `translateY(${baseY}px)`;
      if (!outlineDeforms.length) {
        wrapEl.style.clipPath = '';
        return;
      }
      const pts = [];
      const N = 96;
      for (let i = 0; i < N; i += 1) {
        const a = (Math.PI * 2 * i) / N;
        let delta = 0;
        outlineDeforms.forEach((d) => {
          const diff = Math.atan2(Math.sin(a - d.angle), Math.cos(a - d.angle));
          const g = Math.exp(-(diff * diff) / (2 * d.width * d.width));
          delta += d.current * g;
        });
        const rr = 49.6 * (1 + clamp(delta, -0.24, 0.21));
        const x = 50 + Math.cos(a) * rr;
        const y = 50 + Math.sin(a) * rr;
        pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
      }
      wrapEl.style.clipPath = `polygon(${pts.join(', ')})`;
    }

    function addOutlineDent(angle, amount, width = 0.42) {
      const existing = outlineDeforms.find((d) => {
        const diff = Math.atan2(Math.sin(d.angle - angle), Math.cos(d.angle - angle));
        return Math.abs(diff) < 0.42;
      });
      if (existing) {
        existing.amount = clamp(existing.amount + amount * 0.75, -0.25, 0.21);
        existing.width = clamp(Math.max(existing.width, width) + 0.03, 0.28, 0.68);
      } else {
        if (outlineDeforms.length >= 18) outlineDeforms.shift();
        outlineDeforms.push({
          angle,
          amount: clamp(amount, -0.25, 0.21),
          current: 0,
          width: clamp(width, 0.28, 0.68),
        });
      }
      kickDeform();
    }

    function pointAngle(local) {
      const dx = local.x - CENTER;
      const dy = local.y - CENTER;
      if (Math.hypot(dx, dy) < 24) return rand(0, Math.PI * 2);
      return Math.atan2(dy, dx);
    }

    function wrapRect() {
      return wrapEl.getBoundingClientRect();
    }

    function toLocal(clientX, clientY) {
      const rect = wrapRect();
      return {
        x: ((clientX - rect.left) / (rect.width || 1)) * TEX,
        y: ((clientY - rect.top) / (rect.height || 1)) * TEX,
      };
    }

    function isInsideBall(clientX, clientY) {
      const rect = wrapRect();
      const dx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      return dx * dx + dy * dy <= 0.98;
    }

    function clampToBall(local) {
      const dx = local.x - CENTER;
      const dy = local.y - CENTER;
      const d = Math.hypot(dx, dy);
      const max = RADIUS - 6;
      if (d <= max) return { x: local.x, y: local.y };
      return { x: CENTER + (dx / d) * max, y: CENTER + (dy / d) * max };
    }

    const presetValues = COLOR_PRESETS.map((c) => c.value);

    function updateExtra() {
      extra.classList.toggle('is-hot', active != null);
    }

    function syncPaletteUI() {
      colorCount.textContent = `${colors.length} / ${MAX_COLORS}`;
      const full = colors.length >= MAX_COLORS;
      presetButtons.forEach((btn) => {
        const activeColor = colors.includes(btn.dataset.color);
        btn.classList.toggle('is-active', activeColor);
        btn.setAttribute('aria-pressed', activeColor ? 'true' : 'false');
        const disabled = full && !activeColor;
        btn.classList.toggle('is-disabled', disabled);
        btn.disabled = disabled;
      });
      customWrap.classList.toggle('is-disabled', full);
      customInput.disabled = full;
      const customColors = colors.filter((c) => !presetValues.includes(c));
      customSlot.innerHTML = customColors
        .map((c) => `<button type="button" class="pigment is-active" data-color="${c}" style="--p:${c}" title="${c} · 点击移除" aria-label="移除颜色 ${c}"></button>`)
        .join('');
      customSlot.querySelectorAll('.pigment').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (colors.length <= 1) return;
          applyColors(colors.filter((c) => c !== btn.dataset.color));
        });
      });
      if (customColors.length) customInput.value = customColors[customColors.length - 1];
    }

    function applyColors(next, { sound = true } = {}) {
      colors = next.slice(0, MAX_COLORS);
      ctx.prefs.doughColors = colors.slice();
      ctx.savePrefs();
      shades = buildShades(colors);
      applySceneShade();
      active = null;
      dragClient = null;
      scene.classList.remove('is-pressing');
      outlineDeforms.length = 0;
      if (deformRaf != null) cancelAnimationFrame(deformRaf);
      deformRaf = null;
      applyDeform();
      mix = 0;
      c2d.putImageData(getBaseMarble(colors), 0, 0);
      updateExtra();
      syncPaletteUI();
      if (sound) ctx.sound.click();
    }

    // 永久凹坑：直接画进 canvas，不会回弹
    function stampDent(x, y, radius, strength = 1, angle = 0) {
      c2d.save();
      c2d.translate(x, y);
      c2d.rotate(angle);
      const g = c2d.createRadialGradient(-radius * 0.12, -radius * 0.14, radius * 0.04, 0, 0, radius * 1.12);
      g.addColorStop(0, rgbString(shades.dark, 0.28 * strength));
      g.addColorStop(0.52, rgbString(shades.mid, 0.14 * strength));
      g.addColorStop(1, rgbString(shades.mid, 0));
      c2d.fillStyle = g;
      c2d.beginPath();
      c2d.ellipse(0, 0, radius * 1.16, radius * 0.92, 0, 0, Math.PI * 2);
      c2d.fill();

      // 坑底内阴影（跟随所选颜色柔和过渡）
      c2d.strokeStyle = rgbString(shades.deep, 0.24 * strength);
      c2d.lineWidth = Math.max(1.4, radius * 0.08);
      c2d.lineCap = 'round';
      c2d.beginPath();
      c2d.arc(radius * 0.1, radius * 0.12, radius * 0.6, 0.42, 1.72);
      c2d.stroke();

      // 坑沿高光
      c2d.strokeStyle = `rgba(255, 255, 255, ${(0.5 * strength).toFixed(3)})`;
      c2d.lineWidth = Math.max(1, radius * 0.055);
      c2d.beginPath();
      c2d.arc(-radius * 0.12, -radius * 0.14, radius * 0.66, 3.5, 4.75);
      c2d.stroke();
      c2d.restore();
    }

    // 向外拉扯出来的鼓包：迎着光的一侧发亮，背光一侧有一圈柔和的影子
    function stampBulge(x, y, radius, strength = 1, angle = 0) {
      c2d.save();
      c2d.translate(x, y);
      c2d.rotate(angle);

      // 背光侧柔和阴影
      const shadow = c2d.createRadialGradient(radius * 0.2, radius * 0.24, radius * 0.05, radius * 0.12, radius * 0.16, radius * 1.12);
      shadow.addColorStop(0, rgbString(shades.dark, 0.24 * strength));
      shadow.addColorStop(0.55, rgbString(shades.mid, 0.1 * strength));
      shadow.addColorStop(1, rgbString(shades.mid, 0));
      c2d.fillStyle = shadow;
      c2d.beginPath();
      c2d.ellipse(0, 0, radius * 1.12, radius * 0.94, 0, 0, Math.PI * 2);
      c2d.fill();

      // 迎光侧高光
      const shine = c2d.createRadialGradient(-radius * 0.22, -radius * 0.26, radius * 0.04, -radius * 0.16, -radius * 0.18, radius * 0.86);
      shine.addColorStop(0, `rgba(255, 255, 255, ${(0.62 * strength).toFixed(3)})`);
      shine.addColorStop(0.45, `rgba(255, 255, 255, ${(0.28 * strength).toFixed(3)})`);
      shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c2d.fillStyle = shine;
      c2d.beginPath();
      c2d.ellipse(0, 0, radius * 0.92, radius * 0.76, 0, 0, Math.PI * 2);
      c2d.fill();

      // 鼓包边缘的一小段弧形高光
      c2d.strokeStyle = `rgba(255, 255, 255, ${(0.55 * strength).toFixed(3)})`;
      c2d.lineWidth = Math.max(1.2, radius * 0.07);
      c2d.lineCap = 'round';
      c2d.beginPath();
      c2d.arc(-radius * 0.06, -radius * 0.08, radius * 0.52, 3.5, 4.7);
      c2d.stroke();
      c2d.restore();
    }

    // 拖拽揉色：把附近的颜色沿拖动方向抹开混合
    function smearColor(x, y, dx, dy) {
      const half = SMEAR / 2;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const srcX = x - ux * 22 - half;
      const srcY = y - uy * 22 - half;
      tmpCtx.clearRect(0, 0, SMEAR, SMEAR);
      tmpCtx.drawImage(canvas, srcX, srcY, SMEAR, SMEAR, 0, 0, SMEAR, SMEAR);

      c2d.save();
      c2d.beginPath();
      c2d.arc(x, y, half * 0.95, 0, Math.PI * 2);
      c2d.clip();
      c2d.translate(x, y);
      c2d.rotate(Math.atan2(uy, ux) * 0.28);
      c2d.globalAlpha = 0.56;
      c2d.drawImage(tmpCanvas, -half + ux * 12, -half + uy * 12, SMEAR, SMEAR);
      c2d.globalAlpha = 0.34;
      c2d.drawImage(tmpCanvas, -half - ux * 8 + rand(-4, 4), -half - uy * 8 + rand(-4, 4), SMEAR, SMEAR);
      c2d.restore();

      // 取附近颜色的平均值，轻轻晕染回原处，让颜色真正揉混在一起
      const sx = clamp(Math.round(x - 14), 0, TEX - 28);
      const sy = clamp(Math.round(y - 14), 0, TEX - 28);
      const patch = c2d.getImageData(sx, sy, 28, 28).data;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let i = 0; i < patch.length; i += 16) {
        r += patch[i];
        g += patch[i + 1];
        b += patch[i + 2];
        n += 1;
      }
      if (n) {
        const grad = c2d.createRadialGradient(x, y, 2, x, y, 46);
        grad.addColorStop(0, `rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, .32)`);
        grad.addColorStop(1, `rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, 0)`);
        c2d.save();
        c2d.beginPath();
        c2d.arc(x, y, 46, 0, Math.PI * 2);
        c2d.clip();
        c2d.fillStyle = grad;
        c2d.fillRect(x - 46, y - 46, 92, 92);
        c2d.restore();
      }
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (!isInsideBall(event.clientX, event.clientY)) return;
      event.preventDefault();
      capturePointer(ballEl, event);
      const local = clampToBall(toLocal(event.clientX, event.clientY));
      dragClient = { x: event.clientX, y: event.clientY };
      active = {
        id: event.pointerId,
        lastX: local.x,
        lastY: local.y,
        lastDentX: local.x,
        lastDentY: local.y,
        angle: rand(0, Math.PI),
      };
      pressCount += 1;
      scene.classList.add('is-pressing');
      stampDent(local.x, local.y, rand(42, 54), 1, active.angle);
      const a = pointAngle(local);
      const depth = 0.045 + rand(0, 0.03);
      addOutlineDent(a, -depth, 0.44 + rand(0, 0.08));
      // 按下去的同时把面团往两侧挤开，保持整体大小，不会越捏越小
      addOutlineDent(a + 0.95, depth * 0.62, 0.54);
      addOutlineDent(a - 0.95, depth * 0.62, 0.54);
      ctx.sound.stick(rand(0.92, 1.12));
      const burstColors = ['#FFFFFF', rgbToHex(shades.light), ...colors.map((c) => rgbToHex(mixRgb(parseHex(c), [255, 255, 255], 0.4)))];
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: 5, colors: burstColors, spread: 46, size: [3, 6],
      });
      updateExtra();
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const local = clampToBall(toLocal(event.clientX, event.clientY));
      const prevX = active.lastX;
      const prevY = active.lastY;
      const dx = local.x - prevX;
      const dy = local.y - prevY;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) return;
      active.lastX = local.x;
      active.lastY = local.y;
      active.angle = Math.atan2(dy, dx);

      // 相对球心的径向变化：向内拖 = 捏凹进去，向外拖 = 拉扯鼓出来
      const prevR = Math.hypot(prevX - CENTER, prevY - CENTER);
      const newR = Math.hypot(local.x - CENTER, local.y - CENTER);
      const radial = newR - prevR;
      const radialAngle = Math.atan2(local.y - CENTER, local.x - CENTER);

      smearColor(local.x, local.y, dx, dy);
      mix = clamp(mix + dist * 0.075, 0, 100);

      const dentDist = Math.hypot(local.x - active.lastDentX, local.y - active.lastDentY);
      if (dentDist >= 11) {
        if (radial > 0.5) {
          // 向外拉扯：鼓出一个软软的凸起
          const push = 0.024 + Math.min(0.036, dist * 0.0015);
          stampBulge(local.x, local.y, rand(22, 30), 0.85, radialAngle);
          addOutlineDent(radialAngle, push, 0.56);
          addOutlineDent(radialAngle + Math.PI, -push * 0.3, 0.68);
        } else {
          // 向内捏拽：凹进去
          const pull = 0.02 + Math.min(0.032, dist * 0.0015);
          stampDent(local.x, local.y, rand(20, 28), 0.9, radialAngle);
          addOutlineDent(radialAngle, -pull, 0.52);
          // 凹下去的地方把面团往两侧挤一点，保持体积感
          addOutlineDent(radialAngle + 0.88, pull * 0.46, 0.58);
          addOutlineDent(radialAngle - 0.88, pull * 0.46, 0.58);
        }
        active.lastDentX = local.x;
        active.lastDentY = local.y;
      }
      if (dist > 9 && Math.random() < 0.2) ctx.sound.stick(rand(1, 1.25));
      updateExtra();
    }

    function endPress(event) {
      if (!active || (event && event.pointerId !== active.id)) return;
      active = null;
      dragClient = null;
      scene.classList.remove('is-pressing');
      // 凹坑、混色和轮廓凹陷都留在球上，球始终在中间，不会回弹
      updateExtra();
    }

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.color;
        if (colors.includes(c)) {
          if (colors.length <= 1) return;
          applyColors(colors.filter((x) => x !== c));
        } else {
          if (colors.length >= MAX_COLORS) return;
          applyColors([...colors, c]);
        }
      });
    });
    customInput.addEventListener('input', () => {
      const hex = normalizeColor(customInput.value);
      if (!hex || colors.includes(hex) || colors.length >= MAX_COLORS) return;
      applyColors([...colors, hex], { sound: false });
    });
    customInput.addEventListener('change', () => ctx.sound.click());
    syncPaletteUI();

    ballEl.addEventListener('pointerdown', onPointerDown);
    ballEl.addEventListener('pointermove', onPointerMove);
    ballEl.addEventListener('pointerup', endPress);
    ballEl.addEventListener('pointercancel', endPress);
    ballEl.addEventListener('lostpointercapture', endPress);

    return {
      reset() {
        active = null;
        dragClient = null;
        deform.tx = 0;
        deform.ty = 0;
        if (deformRaf != null) cancelAnimationFrame(deformRaf);
        deformRaf = null;
        outlineDeforms.length = 0;
        applyDeform();
        pressCount = 0;
        mix = 0;
        scene.classList.remove('is-pressing');
        c2d.putImageData(getBaseMarble(colors), 0, 0);
        extra.classList.remove('is-hot');
        scene.classList.remove('is-healed');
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
        if (deformRaf != null) cancelAnimationFrame(deformRaf);
        deformRaf = null;
        if (healTimer) clearTimeout(healTimer);
      },
    };
  },
};

export default meta;
