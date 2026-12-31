// 桂花酒酿小圆子 · 脆皮捏捏
// 一盘泡在金黄桂花酱里的白色脆皮小圆子：一颗颗捏裂，不会复原，裂开处会露出白色奶香内馅，揉搓会软成一滩，拖拽能把白馅和桂花酱一路揉开混在一起。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, pick, irregularShard, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';
import { createMixPainter } from '../mixPaint.js';
import { heatSealMarkup, gapCreasesMarkup, createVacuumWrinkleBag, pouchLabelMarkup, pouchLabelDefs, pouchLabelController } from '../vacuumBag.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BALLS = [
  { x: 112, y: 196, r: 43 },
  { x: 192, y: 166, r: 46 },
  { x: 270, y: 198, r: 42 },
  { x: 146, y: 252, r: 40 },
  { x: 236, y: 252, r: 40 },
];

function flower(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <g fill="#FFE7A0" opacity=".95">
      <ellipse cx="0" cy="-5" rx="3" ry="4.8"/><ellipse cx="5" cy="0" rx="4.8" ry="3"/>
      <ellipse cx="0" cy="5" rx="3" ry="4.8"/><ellipse cx="-5" cy="0" rx="4.8" ry="3"/>
    </g>
    <circle r="2" fill="#C77C24"/>
  </g>`;
}

const meta = {
  id: 'osmanthus-ball',
  name: '桂花酒酿小圆子',
  shortName: '桂花小圆子',
  category: 'crispy',
  descriptor: '金黄桂花酱流心',
  cardMeta: '脆皮 · 白馅桂花酱',
  bag: false, // 敲一敲声：无袋干脆敲击，脆度最高
  knockCrisp: 1.5,
  tip: '透明袋里灌满金黄桂花酱，泡着白色脆皮小圆子；捏裂后按到圆子的边缘，白馅会从按到的边界往外摊开、混进桂花酱里，圆子不会变扁消失，全捏碎后声音是软糯的沙沙声。',
  theme: {
    bg: '#FFE8B0',
    bg2: '#FFF9EA',
    ink: '#5A3710',
    accent: '#F29A2E',
    pill: '#FFD773',
    word: 'OSMANTHUS',
  },

  mount(root, ctx) {
    const uid = nextUid('osm');

    const ballsMarkup = BALLS.map((b, i) => `
      <g class="osm-ball" data-ball="${i}" style="--i:${i}">
        <g class="osm-ball-inner">
          <ellipse cx="${b.x + 4}" cy="${b.y + b.r * 0.72}" rx="${b.r * 0.9}" ry="${b.r * 0.34}" fill="#7A4A12" opacity=".12"/>
          <path class="osm-fill-mass" d="${organicBlobPath(b.x, b.y, b.r * 0.96, b.r * 0.9, 0.11, i + 1.2)}" fill="url(#${uid}-heart)"/>
          <g class="osm-shell">
            <circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="url(#${uid}-ball)" stroke="#E8D2A8" stroke-width="2.4"/>
            <g clip-path="url(#${uid}-c${i})">
              <circle cx="${b.x - b.r * 0.3}" cy="${b.y - b.r * 0.34}" r="${b.r * 0.34}" fill="#FFFFFF" opacity=".7"/>
              <ellipse cx="${b.x - b.r * 0.42}" cy="${b.y - b.r * 0.46}" rx="${b.r * 0.16}" ry="${b.r * 0.1}" transform="rotate(-28 ${b.x - b.r * 0.42} ${b.y - b.r * 0.46})" fill="#FFFFFF" opacity=".85"/>
              <path d="M${b.x - b.r * 0.78} ${b.y - b.r * 0.2}C${b.x - b.r * 0.45} ${b.y - b.r * 0.86} ${b.x + b.r * 0.2} ${b.y - b.r * 0.78} ${b.x + b.r * 0.5} ${b.y - b.r * 0.5}" fill="none" stroke="#F6B848" stroke-width="${b.r * 0.14}" stroke-linecap="round" opacity=".9"/>
              ${flower(b.x + b.r * 0.24, b.y - b.r * 0.42, 0.92)}
              ${flower(b.x - b.r * 0.08, b.y - b.r * 0.56, 0.72)}
            </g>
            <circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="none" stroke="#C99A4E" stroke-width="1.6" opacity=".28"/>
          </g>
          <g clip-path="url(#${uid}-c${i})">
            <g class="osm-holes"></g>
            <g class="osm-cracks"></g>
            <g class="osm-reveal"></g>
          </g>
          <g class="osm-edge-opens"></g>
        </g>
      </g>
    `).join('');
    const clipDefs = BALLS.map((b, i) => `<clipPath id="${uid}-c${i}"><circle cx="${b.x}" cy="${b.y}" r="${b.r}"/></clipPath>`).join('');

    root.innerHTML = `
      <div class="toy-scene osm-scene">
        <span class="toy-floor osm-floor" aria-hidden="true"></span>
        <div class="osm-wrap">
          <svg class="toy-svg osm-svg" viewBox="0 0 380 330" role="img" aria-label="桂花酒酿小圆子，点击小圆子会裂开流心">
            <defs>
              <radialGradient id="${uid}-ball" cx=".36" cy=".28" r=".82">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".58" stop-color="#FFF8EA"/>
                <stop offset="1" stop-color="#ECD8B6"/>
              </radialGradient>
              <radialGradient id="${uid}-heart" cx=".42" cy=".36" r=".7">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset=".55" stop-color="#FFFCF4"/>
                <stop offset="1" stop-color="#EFE4D0"/>
              </radialGradient>
              <radialGradient id="${uid}-pool" cx=".44" cy=".35" r=".75">
                <stop offset="0" stop-color="#FFF0B8"/>
                <stop offset=".6" stop-color="#F9CF62"/>
                <stop offset="1" stop-color="#E7A63A"/>
              </radialGradient>
              <linearGradient id="${uid}-plate" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFBF0"/>
                <stop offset="1" stop-color="#F2E2C8"/>
              </linearGradient>
              <clipPath id="${uid}-bag-clip"><path d="M88 118C110 109 270 109 292 118C326 130 346 182 342 242C338 294 308 316 260 318C212 320 150 322 108 318C62 314 40 292 40 246C40 188 56 130 88 118Z"/></clipPath>
              ${clipDefs}
              ${pouchLabelDefs({ id: `${uid}-lbl`, text: '桂花酒酿小圆子', seed: 11 })}
            </defs>

            <!-- 抽真空透明袋，里面灌满桂花酱 -->
            <ellipse cx="190" cy="316" rx="158" ry="16" fill="#7A4A12" opacity=".16"/>
            <path class="osm-bag" d="M88 118C110 109 270 109 292 118C326 130 346 182 342 242C338 294 308 316 260 318C212 320 150 322 108 318C62 314 40 292 40 246C40 188 56 130 88 118Z" fill="url(#${uid}-pool)" stroke="#D9A94E" stroke-width="3"/>
            <g clip-path="url(#${uid}-bag-clip)">
              <ellipse cx="116" cy="170" rx="54" ry="26" transform="rotate(-18 116 170)" fill="#FFF6D4" opacity=".48"/>
              <ellipse cx="286" cy="206" rx="44" ry="22" transform="rotate(16 286 206)" fill="#D8921F" opacity=".26"/>
              <ellipse cx="196" cy="306" rx="84" ry="16" fill="#D8921F" opacity=".22"/>
              <path d="M80 190C118 166 160 206 200 184C242 162 282 200 326 178" fill="none" stroke="#FFF3C2" stroke-width="8" stroke-linecap="round" opacity=".38"/>
            </g>
            ${flower(96, 302, 1.05)}${flower(292, 298, 1)}${flower(190, 308, 0.86)}${flower(240, 288, 0.7)}${flower(150, 300, 0.68)}

            <g clip-path="url(#${uid}-bag-clip)">
              <foreignObject x="0" y="0" width="380" height="330" class="mix-fo">
                <canvas class="osm-mix-canvas" width="380" height="330"></canvas>
              </foreignObject>
            </g>
            <g class="osm-balls" clip-path="url(#${uid}-bag-clip)">${ballsMarkup}</g>
            <!-- 捏碎后掉进桂花酱里的白色脆皮小片 -->
            <g class="osm-shards" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 抽真空吸附褶皱：顺着小圆子之间的缝隙画出的张力纹 -->
            <g clip-path="url(#${uid}-bag-clip)">${gapCreasesMarkup({
              paths: [
                'M145 126C148 146 152 164 160 182',
                'M224 126C222 146 227 164 234 182',
                'M74 247C92 237 108 231 124 226',
                'M191 246C192.5 260 190.5 276 191 292',
                'M170 190C176 198 181 206 186 218',
                'M211 190C205 198 200 206 195 218',
              ],
              light: 'rgba(255,248,214,.86)',
              shade: 'rgba(118,72,18,.2)',
              width: 1.9,
            })}</g>
            <g class="vac-crease-layer" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 抽真空袋的透明膜与封边 -->
            <path class="osm-bag-film" d="M88 118C110 109 270 109 292 118C326 130 346 182 342 242C338 294 308 316 260 318C212 320 150 322 108 318C62 314 40 292 40 246C40 188 56 130 88 118Z" fill="#FFFFFF" opacity=".14"/>
            <path class="osm-bag-outline" d="M88 118C110 109 270 109 292 118C326 130 346 182 342 242C338 294 308 316 260 318C212 320 150 322 108 318C62 314 40 292 40 246C40 188 56 130 88 118Z" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".78"/>
            <path d="M62 152C96 130 150 124 196 124" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".55"/>
            <path d="M64 280C82 302 112 314 144 316" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".38"/>
            <!-- 压口机压出的热封封口 -->
            ${heatSealMarkup({ x: 80, y: 107, width: 220, height: 19, light: 'rgba(255,248,222,.82)', shade: 'rgba(118,72,18,.16)' })}
            <!-- 正中间贴着的名字小标签 -->
            ${pouchLabelMarkup({
              cx: 190,
              cy: 214,
              text: '桂花酒酿小圆子',
              accent: '#C98A2E',
              ink: '#5A3410',
              rot: -2.5,
              id: `${uid}-lbl`,
              seed: 11,
              folds: ({ h }) => {
                const top = -h / 2 + 3.5;
                const bot = h / 2 - 3.5;
                const vf = (x) => `M${(x - 1.2).toFixed(1)} ${top.toFixed(1)}C${(x + 1.6).toFixed(1)} ${(top * 0.35).toFixed(1)} ${(x - 1.6).toFixed(1)} ${(bot * 0.35).toFixed(1)} ${(x + 0.8).toFixed(1)} ${bot.toFixed(1)}`;
                return [vf(-28), vf(1), vf(48)];
              },
            })}

            <g class="osm-sprinkle" fill="#FFD35C" opacity=".9">
              <circle cx="70" cy="232" r="2.6"/><circle cx="318" cy="242" r="2.4"/><circle cx="300" cy="112" r="2.2"/><circle cx="82" cy="130" r="2.2"/>
            </g>
          </svg>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="extra-card osm-extra">
        <span class="extra-dot"></span>
        <span class="osm-extra-label">还没开捏</span>
        <b class="osm-extra-num">0 / 5 颗</b>
      </div>
    `);

    const scene = root.querySelector('.osm-scene');
    const wrap = root.querySelector('.osm-wrap');
    const svg = root.querySelector('.osm-svg');
    const labelFx = pouchLabelController(root, `${uid}-lbl`);
    const wrinkleFx = createVacuumWrinkleBag(root, { light: 'rgba(255,248,214,.88)', shade: 'rgba(118,72,18,.2)' });
    const extraLabel = extra.querySelector('.osm-extra-label');
    const extraNum = extra.querySelector('.osm-extra-num');
    const shardsLayer = svg.querySelector('.osm-shards');
    const mixPainter = createMixPainter({ canvas: svg.querySelector('.osm-mix-canvas'), width: 380, height: 330 });

    const balls = BALLS.map((b, i) => {
      const el = svg.querySelector(`.osm-ball[data-ball="${i}"]`);
      return {
        ...b,
        index: i,
        el,
        inner: el.querySelector('.osm-ball-inner'),
        cracks: el.querySelector('.osm-cracks'),
        holes: el.querySelector('.osm-holes'),
        reveal: el.querySelector('.osm-reveal'),
        edgeOpens: el.querySelector('.osm-edge-opens'),
        zones: [],
        hits: 0,
        opened: false,
        mash: 0,
        sx: 1,
        sy: 1,
        rot: 0,
        tx: 0,
        ty: 0,
      };
    });

    let active = null;
    let pressTimer = null;
    let lastSoftSound = 0;

    function updateExtra() {
      const opened = balls.filter((b) => b.opened).length;
      const touched = balls.filter((b) => b.hits > 0).length;
      extraNum.textContent = `${opened} / 5 颗`;
      extraLabel.textContent = touched === 0 ? '还没开捏' : opened === 5 ? '全部白馅流心，开吃！' : `已捏到 ${touched} 颗`;
      extra.classList.toggle('is-hot', opened > 0);
    }

    function ballAt(p) {
      let found = null;
      let best = Infinity;
      balls.forEach((b) => {
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d <= b.r + 6 && d < best) {
          best = d;
          found = b;
        }
      });
      return found;
    }

    function addCrackAt(ball, z, level, isNew) {
      const count = isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < count; i += 1) {
        const startX = clamp(z.x + rand(-4, 4), ball.x - ball.r * 0.86, ball.x + ball.r * 0.86);
        const startY = clamp(z.y + rand(-4, 4), ball.y - ball.r * 0.86, ball.y + ball.r * 0.86);
        const angle = i === 0 ? rand(0, Math.PI * 2) : rand(0, Math.PI * 2);
        const len = isNew ? rand(16, 25) : level === 2 ? rand(24, 38) : level === 3 ? rand(30, 46) : rand(20, 36);
        const { d } = jaggedPath(startX, startY, angle, len, isNew ? 3 : 4, 0.62);
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', isNew ? 'osm-crack-pair osm-crack-new' : 'osm-crack-pair');

        const light = document.createElementNS(SVG_NS, 'path');
        light.setAttribute('d', d);
        light.setAttribute('pathLength', '1');
        light.setAttribute('class', 'osm-crack-light');
        light.style.strokeWidth = level >= 4 ? '0.9' : level >= 2 ? '1.7' : '1.2';

        const dark = document.createElementNS(SVG_NS, 'path');
        dark.setAttribute('d', d);
        dark.setAttribute('pathLength', '1');
        dark.setAttribute('class', 'osm-crack-dark');
        dark.style.strokeWidth = level >= 4 ? '0.85' : level >= 2 ? '1.8' : '1.3';

        g.appendChild(light);
        g.appendChild(dark);
        ball.cracks.appendChild(g);
      }
    }

    function openBallEdge(ball, p, level, zone) {
      const dx = p.x - ball.x;
      const dy = p.y - ball.y;
      const d = Math.hypot(dx, dy);
      if (d < ball.r * 0.64) return;
      const ux = dx / (d || 1);
      const uy = dy / (d || 1);
      if (!zone.edgeAnchor) zone.edgeAnchor = { x: ball.x + ux * ball.r, y: ball.y + uy * ball.r };
      const bx = zone.edgeAnchor.x;
      const by = zone.edgeAnchor.y;
      const k = ball.r / 43;
      if (level < 2) {
        // 第一下按在边角：顺着小圆子边缘裂开，还不露馅
        if (zone.edgeCracked) return;
        zone.edgeCracked = true;
        for (let i = 0; i < 2; i += 1) {
          const { d: crackD } = jaggedPath(bx + rand(-2, 2), by + rand(-2, 2), rand(0, Math.PI * 2), rand(11, 17) * k, 3, 0.65);
          const crack = document.createElementNS(SVG_NS, 'path');
          crack.setAttribute('d', crackD);
          crack.setAttribute('class', 'osm-edge-crack');
          ball.edgeOpens.appendChild(crack);
        }
        return;
      }
      // 第二下起：边界被捏烂捏断，同一个位置只保留一块向内馅和袋里液体摊开的爆浆
      const r = [0, 8, 12, 17, 22][level] * k;
      let blob = zone.edgeEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'osm-edge-open');
        ball.edgeOpens.appendChild(blob);
        zone.edgeEl = blob;
      }
      blob.setAttribute('d', organicBlobPath(bx, by, r * 1.12, r * 0.96, 0.18, bx * 0.07 + level));
      blob.setAttribute('fill', `url(#${uid}-heart)`);
      blob.setAttribute('stroke', '#D8C29A');
      blob.setAttribute('stroke-width', '1.2');
      pulseClass(blob, fresh ? 'is-pulsing' : 'is-bumping');
    }

    function addCrushedBits(ball, zone) {
      const colors = ['#FFFFFF', '#FFF6E6', '#F1E2C6', '#EAD8B8'];
      const count = 2 + Math.floor(rand(0, 2.99));
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const d = rand(6, 16);
        const sx = clamp(zone.x + Math.cos(a) * d, 44, 338);
        const sy = clamp(zone.y + Math.sin(a) * d, 122, 314);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(2.2, 4.6)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#DCC49A');
        shard.setAttribute('stroke-width', '.7');
        shard.setAttribute('opacity', rand(0.68, 0.92).toFixed(2));
        shard.setAttribute('class', 'osm-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function addZone(ball, p, drag) {
      const qx = clamp(p.x, ball.x - ball.r * 0.66, ball.x + ball.r * 0.66);
      const qy = clamp(p.y, ball.y - ball.r * 0.66, ball.y + ball.r * 0.66);
      const res = registerDamage(ball.zones, qx, qy, { merge: drag ? 14 : 24, maxZones: 30 });
      const { zone, level, isNew, repeat } = res;
      if (repeat) {
        if (zone.patch) pulseClass(zone.patch, 'is-bumping');
        if (zone.edgeEl) pulseClass(zone.edgeEl, 'is-bumping');
        addCrushedBits(ball, zone);
        return res;
      }
      zone.level = level;
      const k = ball.r / 43;
      // 软糯内馅：越靠圆子内部越大，越靠外圈越小
      const depth = 1 - clamp(Math.hypot(zone.x - ball.x, zone.y - ball.y) / (ball.r * 0.66), 0, 1);
      const radius = [0, 8, 14, 21, 27][level] * k * (0.62 + 0.48 * depth);
      zone.radius = radius;
      if (level >= 2) {
        zone.opened = true;
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'osm-hole');
          patch.setAttribute('fill', `url(#${uid}-heart)`);
          ball.holes.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius, radius * 0.92, 0.16, zone.x * 0.07));
        pulseClass(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping');

        const gleam = document.createElementNS(SVG_NS, 'ellipse');
        gleam.setAttribute('cx', (zone.x - radius * 0.28).toFixed(1));
        gleam.setAttribute('cy', (zone.y - radius * 0.3).toFixed(1));
        gleam.setAttribute('rx', (radius * 0.32).toFixed(1));
        gleam.setAttribute('ry', (radius * 0.18).toFixed(1));
        gleam.setAttribute('fill', '#FFFFFF');
        gleam.setAttribute('opacity', '.86');
        gleam.setAttribute('class', 'osm-hole-gleam');
        ball.holes.appendChild(gleam);
        window.setTimeout(() => gleam.remove(), 900);
      }

      addCrackAt(ball, zone, level, isNew);
      addZoneShards(ball, zone, level, isNew);
      openBallEdge(ball, p, level, zone);
      return res;
    }

    function addZoneShards(ball, zone, level, isNew) {
      // 刚捏裂时掉大一点的壳片；同一个位置越捏越碎，后面只掉细渣
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(7, 11) : level === 2 ? rand(5.5, 8.5) : level === 3 ? rand(3.8, 6.5) : rand(2.2, 4.2);
      const colors = ['#FFFFFF', '#FFF6E6', '#F1E2C6', '#E9D5B2'];
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(8, level >= 3 ? 24 : 30);
        const sx = clamp(zone.x + Math.cos(a) * dist, 44, 338);
        const sy = clamp(zone.y + Math.sin(a) * dist, 122, 314);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.75, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#DCC49A');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.75, 0.95).toFixed(2));
        shard.setAttribute('class', 'osm-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function addShards(ball, p, count) {
      const colors = ['#FFFFFF', '#FFF6E6', '#F1E2C6', '#E9D5B2'];
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = ball.r * rand(0.55, 1.42);
        const sx = clamp(ball.x + Math.cos(a) * dist, 44, 338);
        const sy = clamp(ball.y + Math.sin(a) * dist, 122, 314);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(5, 11.5)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#DCC49A');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.75, 0.95).toFixed(2));
        shard.setAttribute('class', 'osm-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function nudgeShards(p, dx, dy) {
      const stepX = clamp(dx, -18, 18) * 0.42;
      const stepY = clamp(dy, -18, 18) * 0.42;
      [...shardsLayer.children].forEach((el) => {
        if (el._sx == null || Math.hypot(p.x - el._sx, p.y - el._sy) > 62) return;
        el._ox = clamp((el._ox || 0) + stepX + rand(-1.1, 1.1), -26, 26);
        el._oy = clamp((el._oy || 0) + stepY + rand(-1.1, 1.1), -22, 22);
        el._or = clamp((el._or || 0) + rand(-4, 4), -32, 32);
        el.style.transform = `translate(${el._ox.toFixed(1)}px, ${el._oy.toFixed(1)}px) rotate(${el._or.toFixed(1)}deg)`;
      });
    }

    function addMix(p, drag, angle = 0) {
      if (!balls.some((b) => b.opened)) return;
      const dx = drag ? Math.cos(angle) * 12 : 0;
      const dy = drag ? Math.sin(angle) * 12 : 0;
      // 白色流心 + 桂花酱 + 奶白桂花混合色，像手作球一样被一路揉开
      mixPainter.paint(p.x, p.y, dx, dy, ['#FFFDF6', '#F3CF72', '#FFF1C7'], { size: drag ? 24 : 17, streak: drag });
    }

    function applyBallShape(ball) {
      // 捏软了也只会被揉歪一点，不会越捏越扁、更不会消失
      ball.el.style.transform = `translate(${ball.tx.toFixed(1)}px, ${ball.ty.toFixed(1)}px) rotate(${ball.rot.toFixed(1)}deg) scale(${ball.sx.toFixed(3)}, ${ball.sy.toFixed(3)})`;
      ball.el.style.opacity = '';
      ball.el.style.filter = '';
    }

    function deformBall(ball, justOpened, drag) {
      // 小圆子被按到只会稍微捏歪，不会变扁或消失
      const amp = justOpened ? 1.4 : drag ? 0.45 : 0.8;
      ball.sx = clamp(ball.sx * (1 + rand(-0.04, 0.035) * amp), 0.88, 1.08);
      ball.sy = clamp(ball.sy * (1 + rand(-0.04, 0.035) * amp), 0.88, 1.08);
      ball.rot += rand(-6, 6) * amp;
      ball.tx = clamp(ball.tx + rand(-3, 3) * amp, -8, 8);
      ball.ty = clamp(ball.ty + rand(-2.8, 2.8) * amp, -7, 7);
      applyBallShape(ball);
    }

    function spreadIntoMix(ball, p, drag) {
      // 按到的边界位置：内馅从圆子边缘往外摊开，再和桂花酱混在一起
      const dx = p.x - ball.x;
      const dy = p.y - ball.y;
      const d = Math.hypot(dx, dy);
      let ux;
      let uy;
      let radius;
      if (d < 4) {
        const a = rand(0, Math.PI * 2);
        ux = Math.cos(a);
        uy = Math.sin(a);
        radius = ball.r;
      } else {
        const a = Math.atan2(dy, dx);
        ux = Math.cos(a);
        uy = Math.sin(a);
        // 按得越靠外，摊开的位置越贴近外圈
        radius = ball.r * (0.7 + 0.3 * clamp(d / ball.r, 0, 1));
      }
      const bx = ball.x + ux * radius;
      const by = ball.y + uy * radius;
      const size = drag ? 22 : 18;
      mixPainter.paint(bx, by, ux * 10, uy * 10, ['#FFFDF6', '#FFF3D2', '#F3CF72'], { size, streak: drag });
      mixPainter.paint(bx + ux * 10, by + uy * 10, ux * 9, uy * 9, ['#FFF7DE', '#F6D27E', '#FFF1C7'], { size: size * 0.85, streak: drag });
    }

    function mashNear(p, amount = 0.05) {
      balls.forEach((b) => {
        if (!b.opened || b.mash >= 1) return;
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d > b.r * 1.65) return;
        const k = clamp(1 - d / (b.r * 1.65), 0.25, 1);
        b.mash = clamp(b.mash + amount * k, 0, 1);
        applyBallShape(b);
      });
    }

    function allOpened() {
      return balls.every((b) => b.opened);
    }

    // 全部捏碎后袋子的声音跟荧光捏捏一样：薄膜轻响 + 软糯的闷声
    function playBagSoft() {
      ctx.sound.crinkle(rand(0.9, 1.15), 0.95);
      ctx.sound.squish(rand(1.02, 1.26));
    }

    function squishBall(ball, p, event, { drag = false, angle = 0 } = {}) {
      if (!drag) ball.hits += 1;
      ball.el.classList.add('is-pressing');
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => {
        balls.forEach((b) => b.el.classList.remove('is-pressing'));
        pressTimer = null;
      }, 130);

      const wasSoft = allOpened();
      const wasOpened = ball.opened;
      const hit = addZone(ball, p, drag);
      const openedNow = hit.level >= 2 && !hit.repeat;
      if (openedNow) ball.opened = true;
      deformBall(ball, openedNow && !wasOpened, drag);
      if (ball.opened) {
        ball.mash = clamp(ball.mash + (hit.repeat ? 0.015 : drag ? 0.02 : 0.04), 0, 1);
      }
      const nowSoft = allOpened();

      if (ball.opened) addMix(p, drag, angle);
      if (wasSoft || nowSoft) ctx.sound.crunch(rand(0.84, 0.96));
      else if (hit.repeat) {
        ctx.sound.squish(rand(1.02, 1.2));
        ctx.sound.crinkle(rand(0.9, 1.08), 0.6);
      } else if (hit.level >= 2) ctx.sound.crunch(rand(0.98, 1.2));
      else if (drag) ctx.sound.crunch(rand(1.02, 1.25));
      else ctx.sound.crisp(rand(1, 1.2), { strength: 1.0 });
      // 每一颗（包括最后一颗）被捏爆时都要有“啵/咔嚓”的爆裂声
      if (openedNow && !wasOpened) ctx.sound.snap();
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: hit.repeat ? 2 : hit.isNew ? 3 : hit.level >= 3 ? 6 : 4,
        colors: ['#FFFFFF', '#FFF9EE', '#FBF1DE', '#F2E3C8', '#E8D2A8'],
        spread: hit.isNew ? 34 : 46,
        size: hit.level >= 4 ? [2, 4.5] : [3, 6],
        shape: 'square',
      });

      updateExtra();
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
        const ball = ballAt(p);
        if (ball) {
          squishBall(ball, p, event, { drag: true, angle });
          mashNear(p, 0.035);
        } else if (p.x > 48 && p.x < 334 && p.y > 120 && p.y < 312) {
          mashNear(p, 0.055);
          if (allOpened() && now - lastSoftSound > 140) {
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

    function exposedFillAt(p) {
      return balls.some((it) => it.opened && it.zones.some((z) => z.level >= 2 && z.radius && Math.hypot(p.x - z.x, p.y - z.y) <= z.radius * 1.18));
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      labelFx.press(p);
      wrinkleFx.press(p);
      const ball = ballAt(p);
      if (!ball) {
        const inBag = p.x > 44 && p.x < 340 && p.y > 120 && p.y < 316;
        if (inBag) {
          event.preventDefault();
          capturePointer(svg, event);
          active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now(), bagDrag: true };
          scene.classList.add('is-pressing');
          ctx.sound.crinkle(rand(0.92, 1.12), 0.65);
        }
        return;
      }
      event.preventDefault();
      capturePointer(svg, event);
      active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now() };
      scene.classList.add('is-pressing');
      squishBall(ball, p, event);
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
        balls.forEach((b) => {
          b.hits = 0;
          b.opened = false;
          b.mash = 0;
          b.sx = 1;
          b.sy = 1;
          b.rot = 0;
          b.tx = 0;
          b.ty = 0;
          b.el.classList.remove('is-pressing', 'is-broken');
          b.el.style.transform = '';
          b.el.style.opacity = '';
          b.el.style.filter = '';
          b.cracks.replaceChildren();
          b.holes.replaceChildren();
          b.reveal.replaceChildren();
          b.edgeOpens.replaceChildren();
          b.zones = [];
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
