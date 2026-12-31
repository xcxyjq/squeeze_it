// 红豆牛乳棒 · 脆皮捏捏
// 一盒包装里并排竖着 5 根白色脆皮牛乳棒，捏碎白色外壳后露出里面满满的红豆内馅。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, pick, irregularShard, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';
import { createMixPainter } from '../mixPaint.js';
import { heatSealMarkup, gapCreasesMarkup, createVacuumWrinkleBag, pouchLabelMarkup, pouchLabelDefs, pouchLabelController } from '../vacuumBag.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const COUNT = 5;
const STICK_W = 54;
const STICK_H = 194;
const STICK_Y = 68;
const STICK_GAP = 2;
const STICK_XS = Array.from({ length: COUNT }, (_, i) => (440 - (COUNT * STICK_W + (COUNT - 1) * STICK_GAP)) / 2 + i * (STICK_W + STICK_GAP));
const PITCH = [0.92, 0.98, 1.04, 1.1, 1.16];
// 五根牛乳棒之间四条缝隙的中心线，袋子与标签上的竖向褶皱都对齐到这里
const STICK_GAPS = Array.from({ length: COUNT - 1 }, (_, i) => (STICK_XS[i] + STICK_W + STICK_XS[i + 1]) / 2);
const GAP_CREASE_PATHS = STICK_GAPS.map((gx, i) => {
  const bend = (i % 2 === 0 ? 1 : -1) * 2.8;
  return `M${gx.toFixed(1)} 96C${(gx + bend).toFixed(1)} 142 ${(gx - bend).toFixed(1)} 204 ${gx.toFixed(1)} 250`;
});

function beanMarkup(x, index) {
  const lp = x + STICK_W / 2;
  return `
    <rect class="milk-bean-base" x="${x}" y="${STICK_Y}" width="${STICK_W}" height="${STICK_H}" rx="27" fill="url(#__UID__-bean)"/>
    <g opacity=".92">
      <ellipse cx="${lp - 10}" cy="${STICK_Y + 34}" rx="9" ry="6" transform="rotate(-22 ${lp - 10} ${STICK_Y + 34})" fill="#D98078"/>
      <ellipse cx="${lp + 8}" cy="${STICK_Y + 58}" rx="7" ry="4.8" transform="rotate(14 ${lp + 8} ${STICK_Y + 58})" fill="#A64A44"/>
      <ellipse cx="${lp - 7}" cy="${STICK_Y + 86}" rx="9.5" ry="6.2" transform="rotate(8 ${lp - 7} ${STICK_Y + 86})" fill="#C9685F"/>
      <ellipse cx="${lp + 9}" cy="${STICK_Y + 114}" rx="7.6" ry="5" transform="rotate(-18 ${lp + 9} ${STICK_Y + 114})" fill="#A64A44"/>
      <ellipse cx="${lp - 9}" cy="${STICK_Y + 140}" rx="8.4" ry="5.6" transform="rotate(20 ${lp - 9} ${STICK_Y + 140})" fill="#D98078"/>
      <ellipse cx="${lp + 7}" cy="${STICK_Y + 164}" rx="6.8" ry="4.4" transform="rotate(-8 ${lp + 7} ${STICK_Y + 164})" fill="#A64A44"/>
      <ellipse cx="${lp - 4}" cy="${STICK_Y + 180}" rx="6" ry="4" transform="rotate(16 ${lp - 4} ${STICK_Y + 180})" fill="#C9685F"/>
    </g>
    <g fill="#FFFFFF" opacity=".34">
      <ellipse cx="${lp - 13}" cy="${STICK_Y + 32}" rx="3" ry="1.6"/>
      <ellipse cx="${lp + 5}" cy="${STICK_Y + 56}" rx="2.6" ry="1.4"/>
      <ellipse cx="${lp - 11}" cy="${STICK_Y + 84}" rx="3" ry="1.6"/>
      <ellipse cx="${lp + 6}" cy="${STICK_Y + 112}" rx="2.4" ry="1.2"/>
      <ellipse cx="${lp - 12}" cy="${STICK_Y + 138}" rx="2.6" ry="1.4"/>
      <ellipse cx="${lp + 4}" cy="${STICK_Y + 162}" rx="2.2" ry="1.2"/>
    </g>
    <path d="M${lp - 12} ${STICK_Y + 20}C${lp - 4} ${STICK_Y + 12} ${lp + 8} ${STICK_Y + 14} ${lp + 13} ${STICK_Y + 24}" fill="none" stroke="#FFD9D2" stroke-width="3.2" stroke-linecap="round" opacity=".55"/>
  `;
}

function stickMarkup(x, i) {
  const lp = x + STICK_W / 2;
  return `
    <g class="milk-stick" data-stick="${i}" style="--i:${i}">
      <g class="milk-stick-inner">
        <path class="milk-fill-mass" d="${organicBlobPath(x + STICK_W / 2, STICK_Y + STICK_H / 2, STICK_W * 0.58, STICK_H * 0.5, 0.12, i + 1)}" fill="url(#__UID__-bean)"/>
        <g class="milk-beans">${beanMarkup(x, i)}</g>
        <g class="milk-shell">
          <rect x="${x}" y="${STICK_Y}" width="${STICK_W}" height="${STICK_H}" rx="27" fill="url(#__UID__-milk)" stroke="#E3C9AA" stroke-width="2.4"/>
          <path d="M${x + 12} ${STICK_Y + 18}C${x + 22} ${STICK_Y + 10} ${x + 36} ${STICK_Y + 10} ${x + 42} ${STICK_Y + 18}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".85"/>
          <path d="M${x + 8} ${STICK_Y + 52}C${x + 14} ${STICK_Y + 96} ${x + 12} ${STICK_Y + 140} ${x + 16} ${STICK_Y + 176}" fill="none" stroke="#F0DDC4" stroke-width="4" stroke-linecap="round" opacity=".7"/>
          <path d="M${x + 28} ${STICK_Y + 96}C${x + 32} ${STICK_Y + 128} ${x + 26} ${STICK_Y + 158} ${x + 30} ${STICK_Y + 180}" fill="none" stroke="#F6E8D4" stroke-width="3" stroke-linecap="round" opacity=".8"/>
        </g>
        <g clip-path="url(#__UID__-clip-${i})">
          <g class="milk-holes"></g>
          <g class="milk-cracks"></g>
          <g class="milk-reveal"></g>
        </g>
        <g class="milk-edge-opens"></g>
        <rect class="milk-shell-outline" x="${x}" y="${STICK_Y}" width="${STICK_W}" height="${STICK_H}" rx="27" fill="none" stroke="#C9987E" stroke-width="1.4" opacity=".24"/>
      </g>
    </g>
  `;
}

const meta = {
  id: 'milk-stick',
  name: '红豆牛乳棒',
  shortName: '红豆牛乳棒',
  category: 'crispy',
  descriptor: '透明袋装牛乳',
  cardMeta: '脆皮 · 并排牛乳棒',
  bag: false, // 敲一敲声：无袋干脆敲击，脆度最低，再闷一点、再小声一点
  knockCrisp: 0.65,
  knockMuffle: 0.58,
  knockPitch: 0.72,
  tip: '透明袋里灌着乳白牛乳，5 根白色脆皮牛乳棒并排挤在一起；捏碎后按到牛乳棒的边缘，红豆内馅会从按到的边界往外摊开、混进牛乳里，牛乳棒不会变扁消失，全捏碎后是软糯的沙沙声。',
  theme: {
    bg: '#FFDFD7',
    bg2: '#FFF5F0',
    ink: '#5C231D',
    accent: '#E2574C',
    pill: '#FFB3A8',
    word: 'CRUNCH!',
  },

  mount(root, ctx) {
    const uid = nextUid('milk');
    const sticksAll = STICK_XS.map((x, i) => stickMarkup(x, i)).join('').replaceAll('__UID__', uid);
    const clips = STICK_XS.map((x, i) => `<clipPath id="${uid}-clip-${i}"><rect x="${x}" y="${STICK_Y}" width="${STICK_W}" height="${STICK_H}" rx="27"/></clipPath>`).join('');

    root.innerHTML = `
      <div class="toy-scene milk-scene">
        <span class="toy-floor milk-floor" aria-hidden="true"></span>
        <div class="milk-wrap">
          <svg class="toy-svg milk-svg" viewBox="0 0 440 330" role="img" aria-label="红豆牛乳棒，包装里竖着五根白色脆皮棒，捏碎露出红豆馅">
            <defs>
              <linearGradient id="${uid}-milk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFFFB"/>
                <stop offset=".52" stop-color="#FFF6E8"/>
                <stop offset="1" stop-color="#EAD0B2"/>
              </linearGradient>
              <linearGradient id="${uid}-bean" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#C8685F"/>
                <stop offset=".55" stop-color="#B0514A"/>
                <stop offset="1" stop-color="#8C3B37"/>
              </linearGradient>
              <linearGradient id="${uid}-pack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFE4DC"/>
                <stop offset="1" stop-color="#F8C7BC"/>
              </linearGradient>
              <linearGradient id="${uid}-milk-sauce" x1="0" y1="0" x2=".3" y2="1">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".55" stop-color="#FCF8F1"/>
                <stop offset="1" stop-color="#F0E4D2"/>
              </linearGradient>
              <clipPath id="${uid}-bag-clip"><path d="M68 45C104 34 336 34 372 45C400 66 410 118 408 170C406 226 402 262 380 282C356 302 300 300 220 300C140 300 84 302 60 282C38 262 34 226 32 170C30 118 40 66 68 45Z"/></clipPath>
              ${clips}
              ${pouchLabelDefs({ id: `${uid}-lbl`, text: '红豆牛乳棒', seed: 37 })}
            </defs>

            <ellipse cx="220" cy="306" rx="196" ry="14" fill="#5C231D" opacity=".12"/>

            <!-- 抽真空透明袋，里面灌满牛乳 -->
            <path class="milk-bag" d="M68 45C104 34 336 34 372 45C400 66 410 118 408 170C406 226 402 262 380 282C356 302 300 300 220 300C140 300 84 302 60 282C38 262 34 226 32 170C30 118 40 66 68 45Z" fill="url(#${uid}-milk-sauce)" stroke="#D9BFA2" stroke-width="3"/>
            <g clip-path="url(#${uid}-bag-clip)">
              <ellipse cx="94" cy="72" rx="62" ry="24" transform="rotate(-18 94 72)" fill="#FFFFFF" opacity=".72"/>
              <ellipse cx="350" cy="256" rx="58" ry="22" transform="rotate(14 350 256)" fill="#E9D8C2" opacity=".24"/>
              <path d="M36 200C96 178 138 220 200 196C262 172 314 214 406 186" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".42"/>
              <foreignObject x="0" y="0" width="440" height="330" class="mix-fo">
                <canvas class="milk-mix-canvas" width="440" height="330"></canvas>
              </foreignObject>
            </g>

            <g class="milk-sticks" clip-path="url(#${uid}-bag-clip)">${sticksAll}</g>
            <!-- 捏碎后混进牛乳里的白色脆皮小片 -->
            <g class="milk-shards" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 抽真空吸附褶皱：顺着五根牛乳棒之间缝隙的竖向张力纹 -->
            <g clip-path="url(#${uid}-bag-clip)">${gapCreasesMarkup({ paths: GAP_CREASE_PATHS, light: 'rgba(255,255,255,.88)', shade: 'rgba(120,82,58,.2)', width: 2.2 })}</g>
            <g class="vac-crease-layer" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 透明袋的褶皱与封边 -->
            <g class="milk-wrinkles" fill="none" stroke="#FFFFFF" stroke-linecap="round" opacity=".58">
              <path d="M62 76C88 54 120 46 154 44" stroke-width="5"/>
              <path d="M130 52C150 44 170 42 190 42" stroke-width="3.4"/>
              <path d="M298 44C324 48 344 56 362 68" stroke-width="3.4"/>
              <path d="M44 118C39 146 39 178 45 208" stroke-width="4"/>
              <path d="M394 112C399 142 399 180 392 214" stroke-width="4"/>
              <path d="M52 234C62 258 80 276 102 286" stroke-width="4.2"/>
              <path d="M384 238C374 260 358 276 336 286" stroke-width="4.2"/>
              <path d="M76 286C108 296 146 298 184 296" stroke-width="5"/>
              <path d="M264 294C300 296 336 290 364 272" stroke-width="4"/>
              <path d="M220 40C234 48 244 48 258 40" stroke-width="3" opacity=".8"/>
              <path d="M220 296C236 288 248 288 264 296" stroke-width="3" opacity=".8"/>
            </g>

            <path class="milk-bag-film" d="M68 45C104 34 336 34 372 45C400 66 410 118 408 170C406 226 402 262 380 282C356 302 300 300 220 300C140 300 84 302 60 282C38 262 34 226 32 170C30 118 40 66 68 45Z" fill="#FFFFFF" opacity=".14"/>
            <path class="milk-bag-outline" d="M68 45C104 34 336 34 372 45C400 66 410 118 408 170C406 226 402 262 380 282C356 302 300 300 220 300C140 300 84 302 60 282C38 262 34 226 32 170C30 118 40 66 68 45Z" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".8"/>
            <path d="M66 90C84 70 106 58 132 52" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".65"/>
            <path d="M330 274C354 268 378 254 394 238" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".45"/>
            <path d="M48 160C46 180 47 200 52 220" fill="none" stroke="#E9D2B8" stroke-width="3" stroke-linecap="round" opacity=".6"/>
            <path d="M390 148C393 170 393 194 389 218" fill="none" stroke="#E9D2B8" stroke-width="3" stroke-linecap="round" opacity=".6"/>
            <!-- 压口机压出的热封封口 -->
            ${heatSealMarkup({ x: 54, y: 33, width: 332, height: 19, light: 'rgba(255,255,255,.84)', shade: 'rgba(120,82,58,.15)' })}
            <!-- 正中间贴着的名字小标签 -->
            ${pouchLabelMarkup({
              cx: 220,
              cy: 166,
              text: '红豆牛乳棒',
              accent: '#B4695A',
              ink: '#5A2E26',
              rot: -2,
              id: `${uid}-lbl`,
              seed: 37,
              folds: ({ h }) => {
                const top = -h / 2 + 4;
                const bot = h / 2 - 4;
                const mid = (top + bot) / 2;
                return STICK_GAPS.map((gx) => {
                  const sx = gx - 220;
                  return `M${(sx - 1.2).toFixed(1)} ${top.toFixed(1)}C${(sx + 1.6).toFixed(1)} ${(top + (mid - top) * 0.5).toFixed(1)} ${(sx - 1.6).toFixed(1)} ${(mid + (bot - mid) * 0.5).toFixed(1)} ${(sx + 0.8).toFixed(1)} ${bot.toFixed(1)}`;
                });
              },
            })}
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="extra-card milk-extra">
        <span class="extra-dot"></span>
        <span class="milk-extra-label">还没开捏</span>
        <b class="milk-extra-num">0 / 5 根</b>
      </div>
    `);

    const scene = root.querySelector('.milk-scene');
    const wrap = root.querySelector('.milk-wrap');
    const svg = root.querySelector('.milk-svg');
    const labelFx = pouchLabelController(root, `${uid}-lbl`);
    const wrinkleFx = createVacuumWrinkleBag(root, { light: 'rgba(255,255,255,.88)', shade: 'rgba(120,82,58,.2)' });
    const extraLabel = extra.querySelector('.milk-extra-label');
    const extraNum = extra.querySelector('.milk-extra-num');
    const shardsLayer = svg.querySelector('.milk-shards');
    const wrinklesLayer = svg.querySelector('.milk-wrinkles');
    const mixPainter = createMixPainter({ canvas: svg.querySelector('.milk-mix-canvas'), width: 440, height: 330 });

    const sticks = STICK_XS.map((x, i) => {
      const el = svg.querySelector(`.milk-stick[data-stick="${i}"]`);
      return {
        index: i,
        x,
        y: STICK_Y,
        w: STICK_W,
        h: STICK_H,
        el,
        cracks: el.querySelector('.milk-cracks'),
        holes: el.querySelector('.milk-holes'),
        reveal: el.querySelector('.milk-reveal'),
        edgeOpens: el.querySelector('.milk-edge-opens'),
        zones: [],
        hits: 0,
        broken: false,
        mash: 0,
        bx: 0,
        by: 0,
        brot: 0,
        bsx: 1,
        bsy: 1,
      };
    });

    let active = null;
    let pressTimer = null;
    let lastSoftSound = 0;

    function stickAt(p) {
      for (let i = sticks.length - 1; i >= 0; i -= 1) {
        const s = sticks[i];
        const padX = 10;
        const padY = 12;
        if (p.x >= s.x - padX && p.x <= s.x + s.w + padX && p.y >= s.y - padY && p.y <= s.y + s.h + padY) return s;
      }
      return null;
    }

    function updateExtra() {
      const broken = sticks.filter((s) => s.broken).length;
      const touched = sticks.filter((s) => s.hits > 0).length;
      extraNum.textContent = `${broken} / 5 根`;
      extraLabel.textContent = touched === 0 ? '还没开捏' : broken === 5 ? '五根全碎，红豆满满' : `已捏碎 ${broken} 根`;
      extra.classList.toggle('is-hot', broken > 0);
    }

    function addCrackAt(stick, z, level, isNew) {
      const cx = stick.x + stick.w / 2;
      const count = isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < count; i += 1) {
        const sx = clamp(z.x + rand(-4, 4), stick.x + 8, stick.x + stick.w - 8);
        const sy = clamp(z.y + rand(-5, 5), stick.y + 12, stick.y + stick.h - 12);
        const angle = clamp((sx - cx) * 0.03, -1.1, 1.1) + rand(-1.3, 1.3);
        const len = isNew ? rand(16, 24) : level === 2 ? rand(26, 40) : level === 3 ? rand(30, 46) : rand(18, 32);
        const { d } = jaggedPath(sx, sy, angle, len, isNew ? 3 : 4, 0.6);
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'milk-crack-pair');

        const light = document.createElementNS(SVG_NS, 'path');
        light.setAttribute('d', d);
        light.setAttribute('pathLength', '1');
        light.setAttribute('class', 'milk-crack-base');
        light.style.strokeWidth = level >= 4 ? '0.9' : level >= 2 ? '1.7' : '1.2';

        const dark = document.createElementNS(SVG_NS, 'path');
        dark.setAttribute('d', d);
        dark.setAttribute('pathLength', '1');
        dark.setAttribute('class', 'milk-crack-main');
        dark.style.strokeWidth = level >= 4 ? '0.85' : level >= 2 ? '1.8' : '1.3';

        g.appendChild(light);
        g.appendChild(dark);
        stick.cracks.appendChild(g);
      }
    }

    function addZoneShards(stick, zone, level, isNew) {
      const colors = ['#FFFBF2', '#F3E3CD', '#FFFFFF', '#EBD5B9'];
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(6.5, 10) : level === 2 ? rand(5, 8) : level === 3 ? rand(3.4, 6) : rand(2, 3.8);
      for (let i = 0; i < count; i += 1) {
        const sx = clamp(zone.x + rand(-26, 26), 36, 404);
        const sy = clamp(zone.y + rand(-32, 32), 44, 296);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.78, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#E0C8AC');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.78, 0.95).toFixed(2));
        shard.setAttribute('class', 'milk-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function openStickEdge(stick, p, level, zone) {
      const cx = stick.x + stick.w / 2;
      const cy = stick.y + stick.h / 2;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const hybrid = Math.hypot(dx / (stick.w / 2), dy / (stick.h / 2));
      if (hybrid < 0.68) return;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      const rx = stick.w / 2;
      const ry = stick.h / 2;
      const t = 1 / Math.max(Math.abs(ux) / rx, Math.abs(uy) / ry);
      if (!zone.edgeAnchor) zone.edgeAnchor = { x: cx + ux * t, y: cy + uy * t };
      const bx = zone.edgeAnchor.x;
      const by = zone.edgeAnchor.y;
      const k = stick.w / 54;
      if (level < 2) {
        // 第一下按在边角：只顺着边界裂开，不露馅
        if (zone.edgeCracked) return;
        zone.edgeCracked = true;
        for (let i = 0; i < 2; i += 1) {
          const { d: crackD } = jaggedPath(bx + rand(-3, 3), by + rand(-4, 4), rand(0.6, 2.4), rand(10, 16) * k, 3, 0.65);
          const crack = document.createElementNS(SVG_NS, 'path');
          crack.setAttribute('d', crackD);
          crack.setAttribute('class', 'milk-edge-crack');
          stick.edgeOpens.appendChild(crack);
        }
        return;
      }
      // 第二下起：边界被捏烂捏断，同一个位置只保留一块向外摊开的红豆爆浆
      const r = [0, 6, 9, 13, 18][level] * k;
      let blob = zone.edgeEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'milk-edge-open');
        stick.edgeOpens.appendChild(blob);
        zone.edgeEl = blob;
      }
      blob.setAttribute('d', organicBlobPath(bx, by, r * 1.12, r * 0.94, 0.18, bx * 0.07 + level));
      blob.setAttribute('fill', `url(#${uid}-bean)`);
      blob.setAttribute('stroke', '#8C3B37');
      blob.setAttribute('stroke-width', '1.2');
      pulseClass(blob, fresh ? 'is-pulsing' : 'is-bumping');
    }

    function addCrushedBits(stick, zone) {
      const colors = ['#FFF8EC', '#EBD3B7', '#F2D8D2', '#D99086'];
      const count = 2 + Math.floor(rand(0, 2.99));
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const d = rand(6, 16);
        const sx = clamp(zone.x + Math.cos(a) * d, stick.x + 4, stick.x + stick.w - 4);
        const sy = clamp(zone.y + Math.sin(a) * d, stick.y + 4, stick.y + stick.h - 4);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(2.2, 4.6)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#C4A78C');
        shard.setAttribute('stroke-width', '.7');
        shard.setAttribute('opacity', rand(0.68, 0.92).toFixed(2));
        shard.setAttribute('class', 'milk-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function addZone(stick, p, drag) {
      const qx = clamp(p.x, stick.x + 6, stick.x + stick.w - 6);
      const qy = clamp(p.y, stick.y + 8, stick.y + stick.h - 8);
      const res = registerDamage(stick.zones, qx, qy, { merge: drag ? 18 : 28, maxZones: 30 });
      const { zone, level, isNew, repeat } = res;
      if (repeat) {
        if (zone.patch) pulseClass(zone.patch, 'is-bumping');
        if (zone.edgeEl) pulseClass(zone.edgeEl, 'is-bumping');
        addCrushedBits(stick, zone);
        return res;
      }
      zone.level = level;
      const k = stick.w / 54;
      // 软糯红豆馅：越靠棒子内部越大，越靠边角越小
      const edgeN = clamp(Math.max(Math.abs(zone.x - (stick.x + stick.w / 2)) / (stick.w / 2), Math.abs(zone.y - (stick.y + stick.h / 2)) / (stick.h / 2)), 0, 1);
      const radius = [0, 6, 11, 17, 23][level] * k * (0.64 + 0.46 * (1 - edgeN));
      zone.radius = radius;
      if (level >= 2) {
        zone.opened = true;
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'milk-hole');
          patch.setAttribute('fill', `url(#${uid}-bean)`);
          stick.holes.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius * 0.82, radius * 1.1, 0.16, zone.y * 0.07));
        pulseClass(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping');

        const gleam = document.createElementNS(SVG_NS, 'ellipse');
        gleam.setAttribute('cx', (zone.x - radius * 0.25).toFixed(1));
        gleam.setAttribute('cy', (zone.y - radius * 0.32).toFixed(1));
        gleam.setAttribute('rx', (radius * 0.26).toFixed(1));
        gleam.setAttribute('ry', (radius * 0.34).toFixed(1));
        gleam.setAttribute('fill', '#FFD9D2');
        gleam.setAttribute('opacity', '.62');
        gleam.setAttribute('class', 'milk-hole-gleam');
        stick.holes.appendChild(gleam);
        window.setTimeout(() => gleam.remove(), 900);
      }

      addCrackAt(stick, zone, level, isNew);
      addZoneShards(stick, zone, level, isNew);
      openStickEdge(stick, p, level, zone);
      return res;
    }

    function addShards(stick, p, count) {
      const colors = ['#FFFBF2', '#F3E3CD', '#FFFFFF', '#EBD5B9'];
      for (let i = 0; i < count; i += 1) {
        const sx = clamp(stick.x + rand(-26, stick.w + 26), 36, 404);
        const sy = clamp(p.y + rand(-40, 40), 44, 296);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(5, 11)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#E0C8AC');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.78, 0.95).toFixed(2));
        shard.setAttribute('class', 'milk-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function nudgeShards(p, dx, dy) {
      const stepX = clamp(dx, -18, 18) * 0.42;
      const stepY = clamp(dy, -18, 18) * 0.42;
      [...shardsLayer.children].forEach((el) => {
        if (el._sx == null || Math.hypot(p.x - el._sx, p.y - el._sy) > 66) return;
        el._ox = clamp((el._ox || 0) + stepX + rand(-1.1, 1.1), -28, 28);
        el._oy = clamp((el._oy || 0) + stepY + rand(-1.1, 1.1), -24, 24);
        el._or = clamp((el._or || 0) + rand(-4, 4), -32, 32);
        el.style.transform = `translate(${el._ox.toFixed(1)}px, ${el._oy.toFixed(1)}px) rotate(${el._or.toFixed(1)}deg)`;
      });
    }

    function applyStickShape(stick) {
      // 捏软了只会被揉歪一点，不会越捏越扁、更不会消失
      stick.el.style.transform = `translate(${stick.bx.toFixed(1)}px, ${stick.by.toFixed(1)}px) rotate(${stick.brot.toFixed(1)}deg) scale(${stick.bsx.toFixed(3)}, ${stick.bsy.toFixed(3)})`;
      stick.el.style.opacity = '';
      stick.el.style.filter = '';
    }

    function deformStick(stick, justBroke, drag) {
      // 牛乳棒被按到只会稍微捏歪
      const amp = justBroke ? 1.3 : drag ? 0.42 : 0.8;
      stick.bsx = clamp(stick.bsx * (1 + rand(0.012, 0.032) * amp), 1, 1.28);
      stick.bsy = clamp(stick.bsy * (1 - rand(0.002, 0.008) * amp), 0.94, 1);
      stick.brot *= 0.82;
      stick.bx *= 0.86;
      stick.by = clamp(stick.by + rand(0.05, 0.22) * amp, 0, 5);
      applyStickShape(stick);
    }

    function spreadIntoMix(stick, p, drag) {
      // 按到的边界位置：红豆馅从这根的边缘摊开，再和牛乳混在一起
      const cx = stick.x + stick.w / 2;
      const cy = stick.y + stick.h / 2;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy);
      let ux;
      let uy;
      let dist;
      if (d < 4) {
        const a = rand(0, Math.PI * 2);
        ux = Math.cos(a);
        uy = Math.sin(a);
        dist = 1;
      } else {
        ux = dx / d;
        uy = dy / d;
        dist = clamp(d / (Math.min(stick.w, stick.h) / 2), 0, 1);
      }
      const rx = stick.w / 2;
      const ry = stick.h / 2;
      const edgeScale = 1 / Math.sqrt((ux * ux) / (rx * rx) + (uy * uy) / (ry * ry));
      const radius = edgeScale * (0.9 + 0.1 * dist);
      const bx = cx + ux * radius;
      const by = cy + uy * radius;
      const size = drag ? 20 : 16;
      mixPainter.paint(bx, by, ux * 10, uy * 10, ['#F8DCD8', '#D99086', '#B0514A'], { size, streak: drag });
      mixPainter.paint(bx + ux * 9, by + uy * 9, ux * 8, uy * 8, ['#F2D8D2', '#D99086', '#FFF1EE'], { size: size * 0.85, streak: drag });
    }

    function addMix(p, drag, angle = 0) {
      if (!sticks.some((s) => s.broken)) return;
      const dx = drag ? Math.cos(angle) * 12 : 0;
      const dy = drag ? Math.sin(angle) * 12 : 0;
      // 只混合红豆馅和牛乳，白色脆壳不参与变色
      mixPainter.paint(p.x, p.y, dx, dy, ['#D99086', '#B0514A', '#F2D8D2'], { size: drag ? 24 : 17, streak: drag });
    }

    function mashNear(p, amount = 0.05) {
      sticks.forEach((s) => {
        if (!s.broken || s.mash >= 1) return;
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        const dx = Math.max(Math.abs(p.x - cx) - s.w / 2, 0);
        const dy = Math.max(Math.abs(p.y - cy) - s.h / 2, 0);
        const dist = Math.hypot(dx, dy);
        if (dist > 42) return;
        const k = 1 - dist / 42;
        s.mash = clamp(s.mash + amount * (0.35 + k * 0.65), 0, 1);
        applyStickShape(s);
      });
    }

    function allBroken() {
      return sticks.every((s) => s.broken);
    }

    // 全部捏碎后袋子的声音跟荧光捏捏一样：薄膜轻响 + 软糯的闷声
    function playBagSoft() {
      ctx.sound.crinkle(rand(0.9, 1.15), 0.95);
      ctx.sound.squish(rand(1.02, 1.26));
    }

    function squishStick(stick, p, event, { drag = false, angle = 0 } = {}) {
      if (!drag) stick.hits += 1;
      stick.el.classList.add('is-pressing');
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => {
        sticks.forEach((s) => s.el.classList.remove('is-pressing'));
        pressTimer = null;
      }, 130);

      const wasSoft = allBroken();
      const wasBroken = stick.broken;
      const hit = addZone(stick, p, drag);
      const openedNow = hit.level >= 1 && !hit.repeat;
      if (openedNow) {
        stick.broken = true;
        stick.el.classList.add('is-broken');
      }
      deformStick(stick, openedNow && !wasBroken, drag);
      if (stick.broken) {
        stick.mash = clamp(stick.mash + (hit.repeat ? 0.015 : drag ? 0.02 : 0.04), 0, 1);
        spreadIntoMix(stick, p, drag);
        addMix(p, drag, angle);
      }
      const nowSoft = allBroken();

      if (wasSoft || nowSoft) ctx.sound.crunch(PITCH[stick.index] * rand(0.84, 0.96));
      else if (hit.repeat) {
        ctx.sound.squish(rand(1.02, 1.2));
        ctx.sound.crinkle(rand(0.9, 1.08), 0.6);
      } else if (hit.level >= 2) ctx.sound.crunch(PITCH[stick.index] * rand(0.96, 1.06));
      else if (drag) ctx.sound.crunch(PITCH[stick.index] * rand(0.98, 1.08));
      else ctx.sound.crisp(PITCH[stick.index] * rand(0.96, 1.05), { strength: 1.0 });
      // 每一根（包括最后一根）被捏爆时都要有“咔嚓”的爆裂声
      if (openedNow && !wasBroken) ctx.sound.snap();

      ctx.spawnBurst(event.clientX, event.clientY, {
        count: hit.repeat ? 2 : hit.isNew ? 3 : hit.level >= 3 ? 6 : 4,
        colors: openedNow
          ? ['#FFF8EC', '#EBD3B7', '#B9574F', '#D17C72', '#A64A44', '#FFFFFF']
          : ['#FFF8EC', '#EBD3B7', '#FFFFFF', '#F5E1C8'],
        spread: hit.isNew ? 34 : 48,
        size: hit.level >= 4 ? [2, 4.5] : [3, 6.5],
        shape: 'square',
      });

      updateExtra();
    }

    function exposedFillAt(p) {
      return sticks.some((it) => it.broken && it.zones.some((z) => z.level >= 1 && z.radius && Math.hypot(p.x - z.x, p.y - z.y) <= z.radius * 1.8));
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      labelFx.press(p);
      wrinkleFx.press(p);
      const stick = stickAt(p);
      if (!stick) {
        const inBag = p.x > 38 && p.x < 402 && p.y > 40 && p.y < 298;
        if (inBag) {
          event.preventDefault();
          capturePointer(svg, event);
          active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now(), stick: null, bagDrag: true };
          scene.classList.add('is-pressing');
          ctx.sound.crinkle(rand(0.92, 1.12), 0.65);
        }
        return;
      }
      event.preventDefault();
      capturePointer(svg, event);
      active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now(), stick };
      scene.classList.add('is-pressing');
      squishStick(stick, p, event);
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const dx = p.x - active.lastX;
      const dy = p.y - active.lastY;
      const dist = Math.hypot(dx, dy);
      const now = performance.now();
      if (active.bagDrag) {
        if (dist >= 12 && now - active.lastTime >= 28) {
          addMix(p, true, Math.atan2(dy, dx));
          ctx.sound.crinkle(rand(0.94, 1.16), 0.58);
          labelFx.press(p, 0.7);
          wrinkleFx.press(p, dx, dy, true);
          active.lastX = p.x;
          active.lastY = p.y;
          active.lastTime = now;
        }
        return;
      }
      if (dist >= 12 && now - active.lastTime >= 28) {
        const angle = Math.atan2(dy, dx);
        const stick = stickAt(p);
        if (stick) {
          squishStick(stick, p, event, { drag: true, angle });
          mashNear(p, 0.035);
        } else if (p.x > 38 && p.x < 402 && p.y > 44 && p.y < 296) {
          mashNear(p, 0.055);
          if (allBroken() && now - lastSoftSound > 140) {
            lastSoftSound = now;
            ctx.sound.crinkle(rand(0.95, 1.25), 0.55);
          }
        }
        wrinkleFx.press(p, dx, dy, true);
        active.lastX = p.x;
        active.lastY = p.y;
        active.lastTime = now;
        nudgeShards(p, dx, dy);
      }
    }

    function endPress(event) {
      if (!active || (event && event.pointerId !== active.id)) return;
      active = null;
      scene.classList.remove('is-pressing');
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    updateExtra();

    return {
      reset() {
        labelFx.reset();
        wrinkleFx.reset();
        active = null;
        if (pressTimer) {
          clearTimeout(pressTimer);
          pressTimer = null;
        }
        sticks.forEach((s) => {
          s.hits = 0;
          s.broken = false;
          s.mash = 0;
          s.bx = 0;
          s.by = 0;
          s.brot = 0;
          s.bsx = 1;
          s.bsy = 1;
          s.el.classList.remove('is-pressing', 'is-broken');
          s.el.style.transform = '';
          s.el.style.opacity = '';
          s.el.style.filter = '';
          s.cracks.replaceChildren();
          s.holes.replaceChildren();
          s.reveal.replaceChildren();
          s.edgeOpens.replaceChildren();
          s.zones = [];
        });
        shardsLayer.replaceChildren();
        mixPainter.clear();
        updateExtra();
        scene.classList.remove('is-healed');
        void scene.offsetWidth;
        scene.classList.add('is-healed');
        window.setTimeout(() => scene.classList.remove('is-healed'), 540);
      },
      destroy() {
        active = null;
        if (pressTimer) clearTimeout(pressTimer);
      },
    };
  },
};

export default meta;
