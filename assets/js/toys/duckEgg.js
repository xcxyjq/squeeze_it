// 流油咸鸭蛋 · 脆皮捏捏
// 点击 / 拖拽都会留下不会消失的凹坑与裂纹；捏别的位置只露出白蛋白，只有捏到蛋黄位置把蛋黄壳捏碎才会爆浆流油，拖拽能把蛋白和蛋黄混在一起。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, randInt, pick, irregularShard, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EGG_PATH = 'M180 34C238 34 303 150 303 264C303 356 250 408 180 408C110 408 57 356 57 264C57 150 122 34 180 34Z';
const YOLK = { x: 180, y: 236, r: 96 };
// 永久保留的碎屑元素要有上限，否则捏久了 SVG 节点无限增长会掉帧、闪烁
const MAX_DENTS = 80;
const MAX_CRACK_GROUPS = 140;
const MAX_SHARDS = 260;
const MAX_OIL_BLOBS = 70;
const MAX_DRIPS = 50;

const meta = {
  id: 'duck-egg',
  name: '流油咸鸭蛋',
  shortName: '咸鸭蛋',
  category: 'crispy',
  descriptor: '捏碎蛋黄才流油',
  cardMeta: '脆皮 · 捏碎蛋黄才流油',
  bag: true, // 敲一敲声：改用真空捏捏的隔袋闷响
  knockCrisp: 3.8,
  knockPitch: 1.6,
  tip: '整颗蛋壳都能按裂，蛋白和蛋黄爆浆后可以从任意位置抓起拖拽，沿途会连续混成流动的橙黄馅料。',
  theme: {
    bg: '#FFE5A1',
    bg2: '#FFF6DD',
    ink: '#5B3A0E',
    accent: '#FF7A59',
    pill: '#FFD15C',
    word: 'CRACK!',
  },

  mount(root, ctx) {
    const uid = nextUid('egg');
    root.innerHTML = `
      <div class="toy-scene egg-scene">
        <span class="toy-floor egg-floor" aria-hidden="true"></span>
        <div class="egg-wrap">
          <svg class="egg-svg" viewBox="0 0 360 440" role="img" aria-label="流油咸鸭蛋，整颗蛋壳都可以捏裂，蛋白和蛋黄可以拖拽混合">
            <defs>
              <linearGradient id="${uid}-shell" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#FEFEFA"/>
                <stop offset=".38" stop-color="#EAF2EC"/>
                <stop offset=".72" stop-color="#CDE2D9"/>
                <stop offset="1" stop-color="#A6CCC1"/>
              </linearGradient>
              <radialGradient id="${uid}-vignette" cx=".36" cy=".28" r=".88">
                <stop offset=".55" stop-color="#3E645B" stop-opacity="0"/>
                <stop offset="1" stop-color="#3E645B" stop-opacity=".34"/>
              </radialGradient>
              <radialGradient id="${uid}-dent" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#7D9A8B" stop-opacity=".26"/>
                <stop offset=".55" stop-color="#99B3A6" stop-opacity=".12"/>
                <stop offset="1" stop-color="#99B3A6" stop-opacity="0"/>
              </radialGradient>
              <radialGradient id="${uid}-protein" cx=".42" cy=".34" r=".76">
                <stop offset="0" stop-color="#FFFDF7"/>
                <stop offset=".64" stop-color="#FFF9ED"/>
                <stop offset="1" stop-color="#F1E6D2"/>
              </radialGradient>
              <radialGradient id="${uid}-yolk-core" cx=".44" cy=".4" r=".62">
                <stop offset="0" stop-color="#FFD766"/>
                <stop offset=".55" stop-color="#FFB32A"/>
                <stop offset="1" stop-color="#F58A12"/>
              </radialGradient>
              <radialGradient id="${uid}-yolk" cx=".5" cy=".44" r=".55">
                <stop offset="0" stop-color="#FFB21F" stop-opacity=".9"/>
                <stop offset=".55" stop-color="#FF8E12" stop-opacity=".62"/>
                <stop offset="1" stop-color="#FF7A00" stop-opacity="0"/>
              </radialGradient>
              <radialGradient id="${uid}-oil" cx=".4" cy=".35" r=".7">
                <stop offset="0" stop-color="#FFE07A"/>
                <stop offset=".45" stop-color="#FFB21F"/>
                <stop offset="1" stop-color="#F07C00"/>
              </radialGradient>
              <radialGradient id="${uid}-mix-yolk" cx=".46" cy=".4" r=".62">
                <stop offset="0" stop-color="#FFB02A" stop-opacity=".96"/>
                <stop offset=".52" stop-color="#FFC554" stop-opacity=".82"/>
                <stop offset="1" stop-color="#FFF1D2" stop-opacity=".22"/>
              </radialGradient>
              <linearGradient id="${uid}-drip" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFC53D"/>
                <stop offset="1" stop-color="#F58300"/>
              </linearGradient>
              <radialGradient id="${uid}-oil-red" cx=".4" cy=".35" r=".7">
                <stop offset="0" stop-color="#FFD986"/>
                <stop offset=".45" stop-color="#FFA94C"/>
                <stop offset="1" stop-color="#EE7C3E"/>
              </radialGradient>
              <linearGradient id="${uid}-drip-red" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFB45E"/>
                <stop offset="1" stop-color="#EB7840"/>
              </linearGradient>
              <clipPath id="${uid}-clip">
                <path d="${EGG_PATH}"/>
              </clipPath>
            </defs>

            <g class="egg-body">
              <path class="egg-base egg-shell-gloss" d="${EGG_PATH}" fill="url(#${uid}-shell)"/>
              <path class="egg-fill-mass" d="${organicBlobPath(180, 248, 108, 134, 0.1, 2.4)}" fill="url(#${uid}-protein)"/>
              <g clip-path="url(#${uid}-clip)">
                <path class="egg-shell-gloss" d="${EGG_PATH}" fill="url(#${uid}-vignette)"/>
                <path class="egg-shell-gloss" d="${EGG_PATH}" fill="#FFFCF6" opacity=".58"/>
                <circle class="egg-yolk-core" cx="180" cy="236" r="96" fill="url(#${uid}-yolk-core)" opacity=".26"/>
                <g class="egg-speckles egg-shell-gloss" fill="#87A69A" opacity=".5">
                  <circle cx="90" cy="252" r="2.4"/><circle cx="108" cy="330" r="3"/><circle cx="140" cy="370" r="2"/>
                  <circle cx="224" cy="352" r="2.6"/><circle cx="262" cy="300" r="2.2"/><circle cx="122" cy="188" r="1.8"/>
                  <circle cx="158" cy="92" r="1.8"/><circle cx="210" cy="70" r="2"/><circle cx="272" cy="212" r="2.1"/>
                  <circle cx="178" cy="318" r="2.2"/><circle cx="92" cy="296" r="1.6"/><circle cx="244" cy="258" r="1.7"/>
                  <circle cx="76" cy="240" r="1.6" fill="#FFF6E4" opacity=".9"/>
                  <circle cx="146" cy="318" r="2" fill="#FFF6E4" opacity=".8"/>
                  <circle cx="236" cy="196" r="1.6" fill="#FFF6E4" opacity=".8"/>
                </g>
                <ellipse class="egg-shell-gloss" cx="119" cy="134" rx="23" ry="48" transform="rotate(18 119 134)" fill="#FFFFFF" opacity=".62"/>
                <ellipse class="egg-shell-gloss" cx="108" cy="108" rx="7" ry="13" transform="rotate(18 108 108)" fill="#FFFFFF" opacity=".8"/>
                <path class="egg-shell-gloss" d="M86 326C104 370 140 394 184 396" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".32"/>
                <g class="egg-dents"></g>
                <g class="egg-holes"></g>
                <g class="egg-mix"></g>
                <g class="egg-oil">
                  <circle class="egg-yolk-glow" cx="180" cy="236" r="96" fill="url(#${uid}-yolk)"/>
                </g>
                <g class="egg-cracks"></g>
              </g>
              <g class="egg-stamp egg-shell-gloss" transform="rotate(10 252 122)">
                <circle cx="252" cy="122" r="35" fill="#FFA149" stroke="#FFF8E8" stroke-width="4.5"/>
                <circle cx="252" cy="122" r="28" fill="none" stroke="#8A4512" stroke-width="1.6" stroke-dasharray="3 5" opacity=".55"/>
                <text x="252" y="129.5" text-anchor="middle" font-size="21" font-weight="900" fill="#5A2B08" font-family="Yuanti SC, PingFang SC, sans-serif" letter-spacing="1">流油</text>
              </g>
              <path class="egg-shell-gloss" d="${EGG_PATH}" fill="none" stroke="#5E8075" stroke-width="2.5" opacity=".28"/>
              <g class="egg-edge-opens"></g>
              <!-- 碎片放在所有图层最上面，永远不会被裂纹 / 破口 / 油花 / 封边盖住 -->
              <g class="egg-shards" clip-path="url(#${uid}-clip)"></g>
            </g>
            <g class="egg-oil-drips"></g>
          </svg>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="extra-card egg-extra">
        <span class="egg-extra-dot" aria-hidden="true"></span>
        <span class="egg-extra-text">外壳完好</span>
        <b class="egg-extra-num">0 道裂</b>
      </div>
    `);

    const scene = root.querySelector('.egg-scene');
    const wrap = root.querySelector('.egg-wrap');
    const svg = root.querySelector('.egg-svg');
    const eggBase = root.querySelector('.egg-base');
    const eggBody = root.querySelector('.egg-body');
    const dentsLayer = root.querySelector('.egg-dents');
    const holesLayer = root.querySelector('.egg-holes');
    const mixLayer = root.querySelector('.egg-mix');
    const oilLayer = root.querySelector('.egg-oil');
    const shardsLayer = root.querySelector('.egg-shards');
    const cracksLayer = root.querySelector('.egg-cracks');
    const edgeOpensLayer = root.querySelector('.egg-edge-opens');
    const dripsLayer = root.querySelector('.egg-oil-drips');
    const yolkGlow = root.querySelector('.egg-yolk-glow');
    const yolkCore = root.querySelector('.egg-yolk-core');
    const extraText = extra.querySelector('.egg-extra-text');
    const extraNum = extra.querySelector('.egg-extra-num');

    let active = null;
    let pressCount = 0;
    let crackCount = 0;
    let oilCount = 0;
    let yolkBurst = false;
    let oilHinted = false;
    let eggZones = [];
    const lastPulse = new WeakMap();

    // 达到上限后只停止新增，不再移除已有元素；反复移除旧碎片会让画面闪烁
    function appendShard(el) {
      if (shardsLayer.childElementCount >= MAX_SHARDS) return false;
      shardsLayer.appendChild(el);
      return true;
    }

    // 同一个破口反复触发同一个动画会不停强制重排，容易造成画面闪烁和卡顿
    function pulseEgg(el, cls, force = false) {
      if (!el) return;
      const now = performance.now();
      if (!force && now - (lastPulse.get(el) || 0) < 140) return;
      lastPulse.set(el, now);
      pulseClass(el, cls);
    }

    function isInsideEgg(x, y) {
      try {
        return eggBase.isPointInFill(new DOMPoint(x, y));
      } catch {
        return x > 58 && x < 302 && y > 36 && y < 406;
      }
    }

    function isYolkPoint(p) {
      return Math.hypot(p.x - YOLK.x, p.y - YOLK.y) <= YOLK.r * 0.96;
    }

    function updateExtra() {
      extraNum.textContent = `${crackCount} 道裂`;
      const opened = eggZones.filter((z) => z.level >= 2).length;
      let text = '外壳完好';
      if (yolkBurst) text = '蛋黄爆浆流油啦';
      else if (opened >= 3 || crackCount >= 10) text = '外壳碎开，白蛋白露出来啦';
      else if (opened > 0) text = '破口处露出白蛋白';
      else if (crackCount > 0) text = '外壳裂了一道缝';
      extraText.textContent = text;
      extra.classList.toggle('is-hot', yolkBurst || opened > 0);
      yolkGlow.style.opacity = '0.18';
      if (yolkCore) yolkCore.setAttribute('opacity', '0.22');
    }

    function addDent(p, radius) {
      if (dentsLayer.childElementCount >= MAX_DENTS) return;
      const ellipse = document.createElementNS(SVG_NS, 'ellipse');
      ellipse.setAttribute('cx', clamp(p.x, 68, 292).toFixed(1));
      ellipse.setAttribute('cy', clamp(p.y, 52, 396).toFixed(1));
      ellipse.setAttribute('rx', (radius * 1.2).toFixed(1));
      ellipse.setAttribute('ry', (radius * 0.96).toFixed(1));
      ellipse.setAttribute('fill', `url(#${uid}-dent)`);
      ellipse.setAttribute('class', 'egg-dent');
      dentsLayer.appendChild(ellipse);
    }

    function addCrackPair(x, y, angle, length, segments) {
      if (cracksLayer.childElementCount >= MAX_CRACK_GROUPS) return [];
      const { d, pts } = jaggedPath(x, y, angle, length, segments, 0.58);
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'crack-pair');

      const light = document.createElementNS(SVG_NS, 'path');
      light.setAttribute('d', d);
      light.setAttribute('pathLength', '1');
      light.setAttribute('class', 'crack-light');

      const dark = document.createElementNS(SVG_NS, 'path');
      dark.setAttribute('d', d);
      dark.setAttribute('pathLength', '1');
      dark.setAttribute('class', 'crack-dark');

      g.appendChild(light);
      g.appendChild(dark);
      cracksLayer.appendChild(g);
      return pts;
    }

    // 碎片不使用任何淡入淡出动画，也不会被移除：只要出现过就一直留在蛋壳上，直到一键复原
    function markFreshShard(el, extraClass = '') {
      el.setAttribute('class', extraClass ? `egg-shard ${extraClass}` : 'egg-shard');
    }

    function addShards(pts, count, { drag = false } = {}) {
      const colors = ['#FCFBF5', '#E8F0EB', '#D4E4DD', '#F3EFE1'];
      if (!pts || pts.length < 2) return;
      for (let i = 0; i < count; i += 1) {
        const anchor = pick(pts);
        const sx = clamp(anchor[0] + rand(-18, 18), 66, 294);
        const sy = clamp(anchor[1] + rand(-16, 16), 52, 392);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, drag ? rand(7, 12) : rand(10, 16)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#A8BDB2');
        shard.setAttribute('stroke-width', '1.15');
        shard.setAttribute('opacity', rand(0.86, 0.97).toFixed(2));
        markFreshShard(shard);
        shard.setAttribute('transform', `rotate(${rand(-60, 60).toFixed(0)} ${sx.toFixed(1)} ${sy.toFixed(1)})`);
        appendShard(shard);
      }
    }

    function addShellFlake(p, size) {
      const sx = clamp(p.x + rand(-14, 14), 70, 290);
      const sy = clamp(p.y + rand(-14, 14), 56, 388);
      const flake = document.createElementNS(SVG_NS, 'path');
      flake.setAttribute('d', irregularShard(sx, sy, size));
      flake.setAttribute('fill', pick(['#FCFBF5', '#EFF5F0', '#DDE9E2', '#F5F1E4']));
      flake.setAttribute('stroke', '#9BB4A7');
      flake.setAttribute('stroke-width', '1.4');
      flake.setAttribute('opacity', rand(0.9, 0.98).toFixed(2));
      markFreshShard(flake, 'egg-shell-flake');
      flake.setAttribute('transform', `rotate(${rand(-70, 70).toFixed(0)} ${sx.toFixed(1)} ${sy.toFixed(1)})`);
      appendShard(flake);
    }

    function oilCircleFits(x, y, rx, ry) {
      const steps = 8;
      for (let i = 0; i < steps; i += 1) {
        const a = (Math.PI * 2 * i) / steps;
        if (!isInsideEgg(x + Math.cos(a) * rx, y + Math.sin(a) * ry)) return false;
      }
      return isInsideEgg(x, y);
    }

    function clampOilCenter(x, y, rx, ry) {
      let px = clamp(x, 72, 288);
      let py = clamp(y, 60, 388);
      if (oilCircleFits(px, py, rx, ry)) return { x: px, y: py };
      for (let k = 1; k > 0; k -= 0.03) {
        const tx = 180 + (px - 180) * k;
        const ty = 246 + (py - 246) * k;
        if (oilCircleFits(tx, ty, rx, ry)) return { x: tx, y: ty };
      }
      return { x: 180, y: 246 };
    }

    function addOil(p, strength = 1) {
      oilCount += 1;
      if (oilLayer.querySelectorAll('.egg-oil-blob').length >= MAX_OIL_BLOBS) return;
      // 一半油花微微泛红，另一半更大更粗
      const isRed = oilCount % 2 === 0;
      const isBig = !isRed;
      const r = rand(16, 27) * strength * (isBig ? 1.36 : 1);
      const rx = r * rand(0.86, 1.24) * (isBig ? 1.14 : 1);
      const ry = r * rand(0.68, 0.98);
      const center = clampOilCenter(p.x + rand(-12, 12), p.y + rand(-10, 10), rx, ry);
      const cx = center.x;
      const cy = center.y;

      const blob = document.createElementNS(SVG_NS, 'path');
      blob.setAttribute('d', organicBlobPath(cx, cy, rx, ry, 0.22, cx * 0.07 + cy * 0.08));
      blob.setAttribute('fill', `url(#${uid}-${isRed ? 'oil-red' : 'oil'})`);
      blob.setAttribute('class', 'egg-oil-blob');
      blob._oilX = cx;
      blob._oilY = cy;
      blob._oilR = Math.max(rx, ry);
      oilLayer.appendChild(blob);

      const shine = document.createElementNS(SVG_NS, 'ellipse');
      shine.setAttribute('cx', (cx - rx * 0.25).toFixed(1));
      shine.setAttribute('cy', (cy - ry * 0.28).toFixed(1));
      shine.setAttribute('rx', (rx * 0.3).toFixed(1));
      shine.setAttribute('ry', (ry * 0.17).toFixed(1));
      shine.setAttribute('fill', isRed ? '#FFE7CE' : '#FFF6C9');
      shine.setAttribute('opacity', isRed ? '.62' : '.72');
      shine.setAttribute('class', 'egg-oil-blob');
      oilLayer.appendChild(shine);

      // 油顺着蛋壳往下滑，油柱和油珠都更饱满
      if (oilCount >= 2 && Math.random() < 0.7) {
        const len = rand(42, 98) * clamp(strength, 0.8, 1.4) * (isBig ? 1.18 : 1);
        const x0 = cx.toFixed(1);
        const y0 = cy.toFixed(1);
        const x1 = (cx + rand(-7, 7)).toFixed(1);
        const y1 = Math.min(410, cy + len).toFixed(1);
        const drip = document.createElementNS(SVG_NS, 'path');
        drip.setAttribute('d', `M${x0} ${y0} C${(cx + rand(-5, 5)).toFixed(1)} ${(cy + len * 0.4).toFixed(1)} ${x1} ${(cy + len * 0.68).toFixed(1)} ${x1} ${y1}`);
        drip.setAttribute('fill', 'none');
        drip.setAttribute('stroke', `url(#${uid}-${isRed ? 'drip-red' : 'drip'})`);
        const baseWidth = rand(9, 14);
        drip.setAttribute('stroke-width', (isBig ? baseWidth * 2 : baseWidth).toFixed(1));
        drip.setAttribute('stroke-linecap', 'round');
        drip.setAttribute('class', 'egg-drip');
        if (dripsLayer.childElementCount < MAX_DRIPS) dripsLayer.appendChild(drip);
      }
    }

    function eggBoundaryDist(ux, uy) {
      let lo = 0;
      let hi = 280;
      for (let i = 0; i < 16; i += 1) {
        const mid = (lo + hi) / 2;
        if (isInsideEgg(180 + ux * mid, 246 + uy * mid)) lo = mid;
        else hi = mid;
      }
      return lo;
    }

    function softAtEgg(x, y) {
      return eggZones.some((z) => z.level >= 2 && Math.hypot(x - z.x, y - z.y) <= (z.radius || 18) + 10);
    }

    function lavaAtEgg(x, y) {
      if (!yolkBurst || oilCount < 1) return false;
      if (Math.hypot(x - YOLK.x, y - YOLK.y) <= YOLK.r * 1.16) return true;
      return [...oilLayer.children].some((el) => {
        if (el._oilX == null) return false;
        return Math.hypot(x - el._oilX, y - el._oilY) <= el._oilR + 26;
      });
    }

    let eggMixBlobs = [];

    function eggSmearAt(p) {
      const mix = eggMixBlobs.some((blob) => Math.hypot(p.x - blob.x, p.y - blob.y) <= blob.radius);
      return { soft: softAtEgg(p.x, p.y) || mix, lava: lavaAtEgg(p.x, p.y) || mix };
    }

    function clampPoint(p, minX, minY, maxX, maxY) {
      return { x: clamp(p.x, minX, maxX), y: clamp(p.y, minY, maxY) };
    }

    function mergeEggSmear(a, b) {
      return { soft: Boolean((a && a.soft) || b.soft), lava: Boolean((a && a.lava) || b.lava) };
    }

    let eggLump = null;

    function ensureEggLump() {
      if (eggLump) return eggLump;
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'egg-drag-lump');
      const blob = document.createElementNS(SVG_NS, 'path');
      blob.setAttribute('class', 'egg-mix-blob');
      blob.setAttribute('fill', '#FFFCF4');
      g.appendChild(blob);
      mixLayer.appendChild(g);
      eggLump = { g, blob, phase: rand(0.4, 4.2) };
      return eggLump;
    }

    function addPersistentEggMix(info, x, y, scale = 1) {
      const radius = 38 * clamp(scale, 0.82, 1.45);
      const blob = document.createElementNS(SVG_NS, 'path');
      const mixed = Boolean(info.soft && info.lava);
      blob.setAttribute('d', organicBlobPath(x, y, radius, radius * rand(0.68, 0.86), 0.14, x * 0.08 + y * 0.03));
      blob.setAttribute('fill', mixed ? `url(#${uid}-mix-yolk)` : info.lava ? `url(#${uid}-oil)` : '#FFFCF4');
      blob.setAttribute('stroke', 'none');
      blob.setAttribute('stroke-width', '0');
      blob.setAttribute('opacity', mixed ? '.9' : '.78');
      blob.setAttribute('class', 'egg-mix-blob egg-mix-persistent');
      mixLayer.appendChild(blob);
      eggMixBlobs.push({ x, y, radius, soft: true, lava: true, element: blob });
      while (eggMixBlobs.length > 180) {
        const first = eggMixBlobs.shift();
        const old = first.element;
        if (!old) continue;
        // 超过上限的旧馅块也先淡出再移除，捏别的位置时不会突然消失
        old.classList.add('egg-mix-fading');
        window.setTimeout(() => old.remove(), 2000);
      }
    }

    function moveEggLump(info, x, y, angle = 0, stretch = 1) {
      const lump = ensureEggLump();
      const mixed = Boolean(info.soft && info.lava);
      lump.blob.setAttribute('fill', mixed ? `url(#${uid}-mix-yolk)` : info.lava ? `url(#${uid}-oil)` : '#FFFCF4');
      lump.blob.setAttribute('stroke', 'none');
      lump.blob.setAttribute('stroke-width', '0');
      lump.blob.setAttribute('opacity', mixed ? '0.62' : info.lava ? '0.68' : '0.5');
      const rx = 64 * clamp(stretch, 1, 1.5);
      const ry = 42 / Math.pow(clamp(stretch, 1, 1.5), 0.45);
      lump.blob.setAttribute('d', organicBlobPath(0, 0, rx, ry, 0.07, lump.phase));
      const cx = clamp(x, 28, 332);
      const cy = clamp(y, 24, 424);
      const deg = (angle * 180) / Math.PI || 0;
      lump.g.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${deg.toFixed(0)})`);
    }

    function addEggZone(p, drag) {
      const qx = clamp(p.x, 64, 296);
      const qy = clamp(p.y, 40, 404);
      const res = registerDamage(eggZones, qx, qy, { merge: drag ? 16 : 26, maxZones: 60, repeatAtMax: true });
      const { zone, level, isNew, repeat } = res;
      if (repeat) {
        // 同一个位置已经被捏烂，不再叠新破口/新内馅
        pulseEgg(zone.patch, 'is-bumping');
        return res;
      }
      zone.level = level;
      // 软糯蛋白：越靠鸭蛋内部越大，越靠蛋壳边缘越小
      const dx = p.x - 180;
      const dy = p.y - 246;
      const d = Math.hypot(dx, dy) || 1;
      const boundary = eggBoundaryDist(dx / d, dy / d) || 1;
      const depth = 1 - clamp(d / boundary, 0, 1);
      const radius = [0, 16, 28, 42, 56][level] * (0.94 + 0.08 * depth);
      zone.radius = radius;
      if (level >= 2) {
        zone.opened = true;
        eggBody.classList.add('is-shell-broken');
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'egg-hole');
          patch.setAttribute('fill', `url(#${uid}-protein)`);
          patch.setAttribute('stroke', '#D8C59F');
          patch.setAttribute('stroke-opacity', '.42');
          patch.setAttribute('stroke-width', '1.1');
          holesLayer.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius, radius * 0.94, 0.17, zone.x * 0.05));
        pulseEgg(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping', freshPatch);

        const gleam = document.createElementNS(SVG_NS, 'ellipse');
        gleam.setAttribute('cx', (zone.x - radius * 0.26).toFixed(1));
        gleam.setAttribute('cy', (zone.y - radius * 0.3).toFixed(1));
        gleam.setAttribute('rx', (radius * 0.3).toFixed(1));
        gleam.setAttribute('ry', (radius * 0.18).toFixed(1));
        gleam.setAttribute('fill', '#FFFFFF');
        gleam.setAttribute('opacity', '.86');
        gleam.setAttribute('class', 'egg-hole-gleam');
        holesLayer.appendChild(gleam);
        window.setTimeout(() => gleam.remove(), 900);
      }
      return res;
    }

    function addZoneShards(zone, level, isNew) {
      const colors = ['#FCFBF5', '#E8F0EB', '#D4E4DD', '#F3EFE1'];
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(8, 13) : level === 2 ? rand(6, 9.5) : level === 3 ? rand(4, 7) : rand(2.2, 4.4);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(10, level >= 3 ? 34 : 44);
        const sx = clamp(zone.x + Math.cos(a) * dist, 66, 294);
        const sy = clamp(zone.y + Math.sin(a) * dist, 52, 394);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.78, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#A8BDB2');
        shard.setAttribute('stroke-width', '1.05');
        shard.setAttribute('opacity', rand(0.86, 0.97).toFixed(2));
        markFreshShard(shard);
        shard.setAttribute('transform', `rotate(${rand(-60, 60).toFixed(0)} ${sx.toFixed(1)} ${sy.toFixed(1)})`);
        appendShard(shard);
      }
    }

    function openEggEdge(p, level, zone) {
      const cx = 180;
      const cy = 246;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      const boundary = eggBoundaryDist(ux, uy);
      if (d < boundary * 0.7) return;
      if (!zone.edgeAnchor) zone.edgeAnchor = { x: cx + ux * boundary * 0.88, y: cy + uy * boundary * 0.88 };
      const bx = zone.edgeAnchor.x;
      const by = zone.edgeAnchor.y;
      if (level < 2) {
        // 第一下按在蛋壳边角：只把这一段边界压裂，不露出蛋白
        if (zone.edgeCracked) return;
        zone.edgeCracked = true;
        for (let i = 0; i < 2; i += 1) {
          const { d: crackD } = jaggedPath(bx + rand(-3, 3), by + rand(-3, 3), rand(0, Math.PI * 2), rand(14, 22), 3, 0.65);
          const crack = document.createElementNS(SVG_NS, 'path');
          crack.setAttribute('d', crackD);
          crack.setAttribute('class', 'egg-edge-crack');
          edgeOpensLayer.appendChild(crack);
        }
        return;
      }
      // 第二下起：边界被捏烂捏断，同一个位置只保留一块向外摊开的蛋白破口
      const r = [0, 7, 11, 17, 24][level];
      let blob = zone.edgeEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'egg-edge-open');
        edgeOpensLayer.appendChild(blob);
        zone.edgeEl = blob;
      }
      blob.setAttribute('d', organicBlobPath(bx, by, r * 1.12, r * 0.94, 0.18, bx * 0.07 + level));
      blob.setAttribute('fill', '#FFFDF7');
      blob.setAttribute('stroke', 'none');
      blob.setAttribute('stroke-width', '0');
      pulseEgg(blob, fresh ? 'is-pulsing' : 'is-bumping', fresh);
    }

    function openEggInner(p, level, zone) {
      if (isYolkPoint(p)) return;
      const dx = p.x - 180;
      const dy = p.y - 246;
      const d = Math.hypot(dx, dy) || 1;
      const boundary = eggBoundaryDist(dx / d, dy / d);
      if (d >= boundary * 0.7) return;
      // 非蛋黄区的内部按压也会出现一块没有描边的白色蛋白破口
      let blob = zone.innerEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'egg-edge-open egg-inner-open');
        edgeOpensLayer.appendChild(blob);
        zone.innerEl = blob;
      }
      const r = [0, 8, 14, 22, 32][level];
      blob.setAttribute('d', organicBlobPath(zone.x, zone.y, r * 1.08, r * 0.94, 0.16, zone.x * 0.05 + level));
      blob.setAttribute('fill', '#FFFDF7');
      blob.setAttribute('stroke', 'none');
      blob.setAttribute('stroke-width', '0');
      pulseEgg(blob, fresh ? 'is-pulsing' : 'is-bumping', fresh);
    }

    function addCrushedEggBits(zone) {
      const colors = ['#F4EAD6', '#E8D9BF', '#FFF9EC', '#DCCBAA'];
      const count = randInt(2, 4);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const d = rand(6, 17);
        const x = clamp(zone.x + Math.cos(a) * d, 66, 294);
        const y = clamp(zone.y + Math.sin(a) * d, 52, 396);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(x, y, rand(2.4, 5)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('opacity', rand(0.6, 0.88).toFixed(2));
        markFreshShard(shard);
        appendShard(shard);
      }
    }

    function addCracks(p, { drag = false, angle = 0 } = {}) {
      const overYolk = isYolkPoint(p);
      const hit = addEggZone(p, drag);
      const { zone, level, isNew, repeat } = hit;
      if (repeat) {
        // 捏在已经烂掉的位置：只剩软烂脆皮的轻微回弹和一点碎屑，不再新增裂纹和油
        addCrushedEggBits(zone);
        updateExtra();
        return hit;
      }
      const baseAngle = rand(0, Math.PI * 2);
      const lines = drag ? 1 : isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < lines; i += 1) {
        const a = baseAngle + i * rand(1.25, 2.2) + rand(-0.35, 0.35);
        const length = isNew ? rand(18, 30) : level === 2 ? rand(40, 68) : level === 3 ? rand(52, 86) : rand(30, 56);
        addCrackPair(zone.x + rand(-4, 4), zone.y + rand(-4, 4), a, length, isNew ? 3 : randInt(4, 6));
        crackCount += 1;
      }
      if (!drag && level >= 2 && Math.random() < 0.6) {
        const a = baseAngle + Math.PI + rand(-0.8, 0.8);
        addCrackPair(zone.x + rand(-10, 10), zone.y + rand(-10, 10), a, rand(24, 44), 3);
        crackCount += 1;
      }
      addZoneShards(zone, level, isNew);
      openEggEdge(p, level, zone);
      if (!overYolk && level >= 2) openEggInner(p, level, zone);
      // 每个蛋黄区域只在第一次被捏破时流一次油，之后不会反复叠加
      if (overYolk && level >= 2 && !zone.oiled) {
        zone.oiled = true;
        yolkBurst = true;
        const blobs = level >= 3 ? 2 : 1;
        for (let i = 0; i < blobs; i += 1) {
          addOil({ x: zone.x, y: zone.y }, oilCount < 4 ? 0.74 : oilCount < 12 ? 0.98 : 1.2);
        }
      }
      updateExtra();
      return hit;
    }

    const eggDeform = { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 };

    function applyEggDeform() {
      eggBody.style.transform = `translate(${eggDeform.tx.toFixed(1)}px, ${eggDeform.ty.toFixed(1)}px) rotate(${eggDeform.rot.toFixed(1)}deg) scale(${eggDeform.sx.toFixed(3)}, ${eggDeform.sy.toFixed(3)})`;
    }

    function deformEgg(p, drag = false, angle = 0) {
      // 软馅被压扁后会向四周摊开，体积守恒地变宽变矮，不会随机翻倒。
      const amp = drag ? 0.42 : 1;
      const along = Math.abs(Math.cos(angle));
      eggDeform.sx = clamp(eggDeform.sx * (1 + rand(0.003, 0.009) * amp + (drag ? 0.004 * along : 0)), 1, 1.12);
      eggDeform.sy = 1;
      eggDeform.rot *= 0.72;
      eggDeform.tx *= 0.84;
      eggDeform.ty = clamp(eggDeform.ty + rand(0.1, 0.55) * amp, 0, 10);
      applyEggDeform();
    }

    function setSquish(p, pressing) {
      const nx = clamp((p.x - 180) / 130, -1, 1);
      const ny = clamp((p.y - 240) / 190, -1, 1);
      wrap.style.setProperty('--sx', nx.toFixed(3));
      wrap.style.setProperty('--sy', ny.toFixed(3));
      wrap.classList.toggle('is-pressing', pressing);
    }

    function crackAt(p, event, { drag = false, angle = 0 } = {}) {
      if (!isInsideEgg(p.x, p.y)) return false;
      const overYolk = isYolkPoint(p);
      deformEgg(p, drag, angle);
      addDent(p, drag ? rand(24, 34) : rand(40, 54));
      const hit = addCracks(p, { drag, angle });
      if (drag || hit.level >= 2) {
        ctx.sound.crunch(rand(0.95, 1.22));
      } else {
        ctx.sound.crisp(rand(0.9, 1.14), { strength: 0.9 });
      }
      const burstColors = overYolk
        ? ['#FFB21F', '#FF9A00', '#FFD866', '#FFC63F', '#FFF1C2']
        : ['#FFFCF4', '#F6EFDF', '#FFFFFF', '#E7EEE7', '#EADFC8'];
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: drag ? 3 : 6,
        colors: burstColors,
        spread: drag ? 42 : 68,
        size: [3, 7],
        shape: overYolk ? 'circle' : 'square',
      });
      if (overYolk && oilCount >= 3 && Math.random() < 0.55) {
        ctx.spawnBurst(event.clientX, event.clientY + 8, {
          count: drag ? 2 : 4,
          colors: ['#FFB21F', '#FF9A00', '#FFD866'],
          spread: drag ? 28 : 48,
          size: [3, 6],
        });
      }
      if (!drag) {
        pressCount += 1;
        if (yolkBurst && !oilHinted) {
          oilHinted = true;
          ctx.sound.squish(1.35);
        }
      }
      return true;
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (!isInsideEgg(p.x, p.y)) return;
      event.preventDefault();
      capturePointer(svg, event);
      active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastCrackX: p.x, lastCrackY: p.y, lastTime: performance.now(), startX: p.x, startY: p.y };
      setSquish(p, true);
      // 同一次拖拽同时压裂脆皮、挤出内馅并把液浆抹开，不切换成单独的“拖一块馅”。
      crackAt(p, event);
      active.smear = eggSmearAt(p);
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const now = performance.now();
      setSquish(p, true);
      const dx = p.x - active.lastCrackX;
      const dy = p.y - active.lastCrackY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 12 && now - active.lastTime >= 28) {
        const inside = isInsideEgg(clamp(p.x, 64, 296), clamp(p.y, 46, 400));
        if (inside) {
          active.smear = mergeEggSmear(active.smear, eggSmearAt(p));
          crackAt(p, event, { drag: true, angle: Math.atan2(dy, dx) });
          if (yolkBurst && now - (active.lastMixTime || 0) >= 120) {
            addPersistentEggMix({ soft: true, lava: true }, p.x, p.y, 1.15);
            active.lastMixTime = now;
          }
        }
        active.lastCrackX = p.x;
        active.lastCrackY = p.y;
        active.lastTime = now;
      }
    }

    function endPress(event) {
      if (!active || (event && event.pointerId !== active.id)) return;
      active = null;
      wrap.classList.remove('is-pressing');
      wrap.style.setProperty('--sx', '0');
      wrap.style.setProperty('--sy', '0');
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    updateExtra();

    return {
      reset() {
        active = null;
        pressCount = 0;
        crackCount = 0;
        oilCount = 0;
        yolkBurst = false;
        oilHinted = false;
        eggZones = [];
        dentsLayer.replaceChildren();
        holesLayer.replaceChildren();
        mixLayer.replaceChildren();
        eggLump = null;
        eggMixBlobs = [];
        cracksLayer.replaceChildren();
        edgeOpensLayer.replaceChildren();
        shardsLayer.replaceChildren();
        oilLayer.querySelectorAll('.egg-oil-blob').forEach((el) => el.remove());
        dripsLayer.replaceChildren();
        wrap.classList.remove('is-pressing');
        wrap.style.setProperty('--sx', '0');
        wrap.style.setProperty('--sy', '0');
        eggDeform.tx = 0;
        eggDeform.ty = 0;
        eggDeform.rot = 0;
        eggDeform.sx = 1;
        eggDeform.sy = 1;
        eggBody.style.transform = '';
        eggBody.classList.remove('is-shell-broken');
        scene.classList.remove('is-healed');
        void scene.offsetWidth;
        scene.classList.add('is-healed');
        window.setTimeout(() => scene.classList.remove('is-healed'), 520);
        updateExtra();
      },
      destroy() {
        active = null;
      },
    };
  },
};

export default meta;
