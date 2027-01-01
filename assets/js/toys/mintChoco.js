// 薄荷生巧 · 脆皮捏捏
// 巧克力脆壳里包着薄荷绿内馅：四块挤在一起，捏裂外壳后露出薄荷色生巧，拖拽能把内馅和更乳白的薄荷奶酱混在一起。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, pick, irregularShard, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';
import { createMixPainter } from '../mixPaint.js';
import { heatSealMarkup, gapCreasesMarkup, createVacuumWrinkleBag, pouchLabelMarkup, pouchLabelDefs, pouchLabelController } from '../vacuumBag.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PIECES = [
  { x: 32, y: 44, w: 148, h: 132, rx: 36, pitch: 0.94 },
  { x: 198, y: 44, w: 148, h: 132, rx: 36, pitch: 1.05 },
  { x: 46, y: 180, w: 140, h: 124, rx: 34, pitch: 0.99 },
  { x: 190, y: 180, w: 150, h: 124, rx: 34, pitch: 1.09 },
];

const meta = {
  id: 'mint-choco',
  name: '薄荷生巧',
  shortName: '薄荷生巧',
  category: 'crispy',
  descriptor: '四块薄荷生巧奶酱',
  cardMeta: '脆皮 · 四块挤在薄荷奶酱里',
  bag: false, // 敲一敲声：无袋干脆敲击，脆度居中，稍微带一点闷
  knockCrisp: 1.0,
  knockMuffle: 0.42,
  knockPitch: 0.86,
  tip: '透明袋里灌着薄荷奶酱，四块巧克力脆壳生巧挤在一起；捏裂后按到脆块的边缘，薄荷内馅会从按到的边界往外摊开、混进奶酱里，脆块不会变扁消失，全捏碎后是软糯的沙沙声。',
  theme: {
    bg: '#D6EFE2',
    bg2: '#F4FCF8',
    ink: '#1F3F32',
    accent: '#3B8A6E',
    pill: '#A9DEC7',
    word: 'MINT!',
  },

  mount(root, ctx) {
    const uid = nextUid('mint');

    const clips = PIECES.map((p, i) => `<clipPath id="${uid}-c${i}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx}"/></clipPath>`).join('');

    const piecesMarkup = PIECES.map((p, i) => `
      <g class="mint-piece" data-piece="${i}">
        <g class="mint-piece-inner">
          <path class="mint-fill-mass" d="${organicBlobPath(p.x + p.w / 2, p.y + p.h / 2, p.w * 0.47, p.h * 0.45, 0.1, i + 0.8)}" fill="url(#${uid}-mint)"/>
          <g class="mint-shell">
            <rect x="${p.x + 4}" y="${p.y + 8}" width="${p.w}" height="${p.h}" rx="${p.rx}" fill="#1C3A2E" opacity=".14"/>
            <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx}" fill="url(#${uid}-choco)" stroke="#3A1E17" stroke-opacity=".14" stroke-width="1.4"/>
            <path d="M${p.x + 22} ${p.y + 22}H${p.x + p.w - 40}" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".22"/>
            <path d="M${p.x + p.w - 30} ${p.y + 20}l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4Z" fill="#F0C08E" opacity=".42"/>
            <path d="M${p.x + 10} ${p.y + p.h - 22}C${p.x + p.w * 0.3} ${p.y + p.h - 46} ${p.x + p.w * 0.55} ${p.y + p.h - 12} ${p.x + p.w - 8} ${p.y + p.h - 40}" fill="none" stroke="#2A1410" stroke-width="6" stroke-linecap="round" opacity=".28"/>
            <rect class="mint-shell-outline" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx}" fill="none" stroke="#C4967C" stroke-width="1" opacity=".1"/>
          </g>
          <g clip-path="url(#${uid}-c${i})">
            <!-- 裂痕先画在巧克力壳上，再由露出的薄荷内馅盖住，避免裂痕留在内馅表面 -->
            <g class="mint-cracks"></g>
            <g class="mint-holes"></g>
            <g class="mint-reveal"></g>
          </g>
          <g class="mint-edge-opens"></g>
        </g>
      </g>
    `).join('');

    root.innerHTML = `
      <div class="toy-scene mint-scene">
        <span class="toy-floor mint-floor" aria-hidden="true"></span>
        <div class="mint-wrap">
          <svg class="toy-svg mint-svg" viewBox="0 0 380 340" role="img" aria-label="薄荷生巧，巧克力脆壳捏开后露出薄荷色内馅">
            <defs>
              <linearGradient id="${uid}-choco" x1="0" y1="0" x2=".85" y2="1">
                <stop offset="0" stop-color="#7A4A39"/>
                <stop offset=".5" stop-color="#5A3127"/>
                <stop offset="1" stop-color="#3B1E18"/>
              </linearGradient>
              <radialGradient id="${uid}-mint" cx=".4" cy=".34" r=".72">
                <stop offset="0" stop-color="#DFFFF2"/>
                <stop offset=".5" stop-color="#9FE6CC"/>
                <stop offset="1" stop-color="#5FBE9F"/>
              </radialGradient>
              <linearGradient id="${uid}-plate" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFFFF"/>
                <stop offset="1" stop-color="#DDEBE4"/>
              </linearGradient>
              <linearGradient id="${uid}-milk-sauce" x1="0" y1="0" x2=".4" y2="1">
                <stop offset="0" stop-color="#F2FFF8"/>
                <stop offset=".5" stop-color="#D7F0E3"/>
                <stop offset="1" stop-color="#B4DDCA"/>
              </linearGradient>
              <clipPath id="${uid}-bag-clip"><path d="M56 48C90 38 290 38 324 48C352 68 358 124 358 190C358 250 354 286 334 304C312 322 262 320 190 320C118 320 68 322 46 304C26 286 22 250 22 190C22 124 28 68 56 48Z"/></clipPath>
              ${clips}
              ${pouchLabelDefs({ id: `${uid}-lbl`, text: '薄荷生巧', seed: 23 })}
            </defs>

            <ellipse cx="190" cy="326" rx="170" ry="14" fill="#1C3A2E" opacity=".14"/>

            <!-- 抽真空透明袋，里面是薄荷奶酱 -->
            <path class="mint-bag" d="M56 48C90 38 290 38 324 48C352 68 358 124 358 190C358 250 354 286 334 304C312 322 262 320 190 320C118 320 68 322 46 304C26 286 22 250 22 190C22 124 28 68 56 48Z" fill="url(#${uid}-milk-sauce)" stroke="#9FCFBA" stroke-width="3"/>
            <g clip-path="url(#${uid}-bag-clip)">
              <ellipse cx="86" cy="86" rx="58" ry="22" transform="rotate(-24 86 86)" fill="#F6FFFA" opacity=".46"/>
              <ellipse cx="308" cy="270" rx="54" ry="20" transform="rotate(18 308 270)" fill="#98CBB4" opacity=".28"/>
              <path d="M36 220C80 196 120 236 170 210C220 184 264 228 348 200" fill="none" stroke="#F4FFF9" stroke-width="9" stroke-linecap="round" opacity=".32"/>
              <foreignObject x="0" y="0" width="380" height="340" class="mix-fo">
                <canvas class="mint-mix-canvas" width="380" height="340"></canvas>
              </foreignObject>
            </g>

            <g class="mint-pieces" clip-path="url(#${uid}-bag-clip)">${piecesMarkup}</g>
            <!-- 捏碎后掉进薄荷奶酱里的巧克力脆壳碎片 -->
            <g class="mint-shards" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 抽真空吸附褶皱：顺着四块生巧之间的十字缝隙画出的张力纹 -->
            <g clip-path="url(#${uid}-bag-clip)">${gapCreasesMarkup({
              paths: [
                'M190 78C195 134 185 226 190 288',
                'M58 178C116 173 264 183 322 178',
              ],
              light: 'rgba(255,255,255,.86)',
              shade: 'rgba(60,104,86,.22)',
              width: 2.2,
            })}</g>
            <g class="vac-crease-layer" clip-path="url(#${uid}-bag-clip)"></g>

            <!-- 抽真空袋膜与封边 -->
            <path class="mint-bag-film" d="M56 48C90 38 290 38 324 48C352 68 358 124 358 190C358 250 354 286 334 304C312 322 262 320 190 320C118 320 68 322 46 304C26 286 22 250 22 190C22 124 28 68 56 48Z" fill="#FFFFFF" opacity=".12"/>
            <path d="M56 48C90 38 290 38 324 48C352 68 358 124 358 190C358 250 354 286 334 304C312 322 262 320 190 320C118 320 68 322 46 304C26 286 22 250 22 190C22 124 28 68 56 48Z" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".76"/>
            <path d="M52 86C82 60 128 52 174 50" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".55"/>
            <path d="M60 282C86 304 124 314 160 316" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".35"/>
            <!-- 压口机压出的热封封口 -->
            ${heatSealMarkup({ x: 42, y: 36, width: 296, height: 19, light: 'rgba(255,255,255,.82)', shade: 'rgba(60,104,86,.16)' })}
            <!-- 正中间贴着的名字小标签 -->
            ${pouchLabelMarkup({
              cx: 190,
              cy: 178,
              text: '薄荷生巧',
              accent: '#4FA98A',
              ink: '#224C3C',
              rot: -2,
              id: `${uid}-lbl`,
              seed: 23,
              folds: ({ w, h }) => [
                `M0 ${(-h / 2 + 3).toFixed(1)}C1.5 ${(-h * 0.16).toFixed(1)} -1.5 ${(h * 0.16).toFixed(1)} 0 ${(h / 2 - 3).toFixed(1)}`,
                `M${(-w / 2 + 5).toFixed(1)} 0C${(-w * 0.18).toFixed(1)} -1.4 ${(w * 0.18).toFixed(1)} 1.4 ${(w / 2 - 5).toFixed(1)} 0`,
              ],
            })}

            <g fill="#9FE6CC" opacity=".85">
              <path d="M60 24c8-10 22-8 28 0-10 6-20 6-28 0Z"/>
              <path d="M292 20c7-9 20-7 25 0-9 5-18 5-25 0Z"/>
            </g>
          </svg>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="extra-card mint-extra">
        <span class="extra-dot"></span>
        <span class="mint-extra-label">还没开捏</span>
        <b class="mint-extra-num">0 / 4 块</b>
      </div>
    `);

    const scene = root.querySelector('.mint-scene');
    const svg = root.querySelector('.mint-svg');
    const labelFx = pouchLabelController(root, `${uid}-lbl`);
    const wrinkleFx = createVacuumWrinkleBag(root, { light: 'rgba(255,255,255,.88)', shade: 'rgba(60,104,86,.2)' });
    const extraLabel = extra.querySelector('.mint-extra-label');
    const extraNum = extra.querySelector('.mint-extra-num');
    const shardsLayer = svg.querySelector('.mint-shards');
    const mixPainter = createMixPainter({ canvas: svg.querySelector('.mint-mix-canvas'), width: 380, height: 340 });

    const pieces = PIECES.map((p, i) => {
      const el = svg.querySelector(`.mint-piece[data-piece="${i}"]`);
      return {
        ...p,
        index: i,
        el,
        cracks: el.querySelector('.mint-cracks'),
        holes: el.querySelector('.mint-holes'),
        reveal: el.querySelector('.mint-reveal'),
        edgeOpens: el.querySelector('.mint-edge-opens'),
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

    function pieceAt(p) {
      for (let i = pieces.length - 1; i >= 0; i -= 1) {
        const piece = pieces[i];
        if (p.x >= piece.x && p.x <= piece.x + piece.w && p.y >= piece.y && p.y <= piece.y + piece.h) return piece;
      }
      return null;
    }

    function updateExtra() {
      const opened = pieces.filter((p) => p.opened).length;
      const touched = pieces.filter((p) => p.hits > 0).length;
      extraNum.textContent = `${opened} / 4 块`;
      extraLabel.textContent = touched === 0 ? '还没开捏' : opened === 4 ? '四块全开，薄荷飘香' : `已捏开 ${opened} 块`;
      extra.classList.toggle('is-hot', opened > 0);
    }

    function addCrackAt(piece, z, level, isNew) {
      const count = isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < count; i += 1) {
        const sx = clamp(z.x + rand(-4, 4), piece.x + 10, piece.x + piece.w - 10);
        const sy = clamp(z.y + rand(-4, 4), piece.y + 10, piece.y + piece.h - 10);
        const len = isNew ? rand(18, 28) : level === 2 ? rand(28, 44) : level === 3 ? rand(34, 52) : rand(22, 38);
        const { d } = jaggedPath(sx, sy, rand(0, Math.PI * 2), len, isNew ? 3 : 4, 0.6);
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'mint-crack-pair');

        const light = document.createElementNS(SVG_NS, 'path');
        light.setAttribute('d', d);
        light.setAttribute('pathLength', '1');
        light.setAttribute('class', 'mint-crack-light');
        light.style.strokeWidth = level >= 4 ? '0.9' : level >= 2 ? '1.7' : '1.25';

        const dark = document.createElementNS(SVG_NS, 'path');
        dark.setAttribute('d', d);
        dark.setAttribute('pathLength', '1');
        dark.setAttribute('class', 'mint-crack-dark');
        dark.style.strokeWidth = level >= 4 ? '0.85' : level >= 2 ? '1.8' : '1.3';

        g.appendChild(light);
        g.appendChild(dark);
        piece.cracks.appendChild(g);
      }
    }

    function addZoneShards(piece, zone, level, isNew) {
      const colors = ['#7A4A39', '#5A3127', '#8D5C48', '#4B2A22'];
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(7, 11) : level === 2 ? rand(5.5, 8.5) : level === 3 ? rand(3.8, 6.5) : rand(2.2, 4.2);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(10, level >= 3 ? 26 : 34);
        const sx = clamp(zone.x + Math.cos(a) * dist, 28, 352);
        const sy = clamp(zone.y + Math.sin(a) * dist, 42, 308);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.75, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#3E211A');
        shard.setAttribute('stroke-opacity', '.5');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.78, 0.96).toFixed(2));
        shard.setAttribute('class', 'mint-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function openPieceEdge(piece, p, level, zone) {
      const cx = piece.x + piece.w / 2;
      const cy = piece.y + piece.h / 2;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const rx = piece.w / 2;
      const ry = piece.h / 2;
      const edge = Math.max(Math.abs(dx) / rx, Math.abs(dy) / ry);
      // 脆壳不是一块完整的圆角卡片；按到内部时也会从受力点裂开，边缘只是更容易撕开。
      let bx = p.x;
      let by = p.y;
      let outwardAngle = Math.atan2(dy, dx);
      if (edge >= 0.68) {
        const d = Math.hypot(dx, dy) || 1;
        const ux = dx / d;
        const uy = dy / d;
        outwardAngle = Math.atan2(uy, ux);
        const t = 1 / Math.max(Math.abs(ux) / rx, Math.abs(uy) / ry);
        if (!zone.edgeAnchor) zone.edgeAnchor = { x: cx + ux * t, y: cy + uy * t };
        bx = zone.edgeAnchor.x;
        by = zone.edgeAnchor.y;
      }
      const k = Math.min(piece.w, piece.h) / 132;
      if (level < 2) {
        // 第一下按在边角：只把这一小段边界压裂，不露馅
        if (zone.edgeCracked) return;
        zone.edgeCracked = true;
        for (let i = 0; i < 2; i += 1) {
          const { d: crackD } = jaggedPath(bx + rand(-3, 3), by + rand(-3, 3), rand(-0.5, 0.5) + outwardAngle, rand(12, 19) * k, 3, 0.65);
          const crack = document.createElementNS(SVG_NS, 'path');
          crack.setAttribute('d', crackD);
          crack.setAttribute('class', 'mint-edge-crack');
          piece.edgeOpens.appendChild(crack);
        }
        return;
      }
      // 第二下起：边界被捏烂捏断，同一个位置只保留一块向外摊开的薄荷爆浆
      const r = [0, 8, 12, 17, 23][level] * k;
      let blob = zone.edgeEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'mint-edge-open');
        piece.edgeOpens.appendChild(blob);
        zone.edgeEl = blob;
      }
      blob.setAttribute('d', organicBlobPath(bx, by, r * 1.12, r * 0.96, 0.18, bx * 0.07 + level));
      blob.setAttribute('fill', `url(#${uid}-mint)`);
      blob.setAttribute('stroke', '#4E9E83');
      blob.setAttribute('stroke-width', '1.3');
      pulseClass(blob, fresh ? 'is-pulsing' : 'is-bumping');
    }

    function addCrushedBits(piece, zone) {
      const colors = ['#DFFFF2', '#C8F1DF', '#6D4334', '#8D5C48'];
      const count = 2 + Math.floor(rand(0, 2.99));
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const d = rand(6, 16);
        const sx = clamp(zone.x + Math.cos(a) * d, piece.x + 4, piece.x + piece.w - 4);
        const sy = clamp(zone.y + Math.sin(a) * d, piece.y + 4, piece.y + piece.h - 4);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(2.2, 4.6)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#5C3A30');
        shard.setAttribute('stroke-width', '.7');
        shard.setAttribute('opacity', rand(0.68, 0.92).toFixed(2));
        shard.setAttribute('class', 'mint-shard');
        shard._sx = sx;
        shard._sy = sy;
        shardsLayer.appendChild(shard);
      }
    }

    function addZone(piece, p, drag) {
      const qx = clamp(p.x, piece.x + 18, piece.x + piece.w - 18);
      const qy = clamp(p.y, piece.y + 18, piece.y + piece.h - 18);
      const res = registerDamage(piece.zones, qx, qy, { merge: drag ? 15 : 26, maxZones: 30 });
      const { zone, level, isNew, repeat } = res;
      if (repeat) {
        if (zone.patch) pulseClass(zone.patch, 'is-bumping');
        if (zone.edgeEl) pulseClass(zone.edgeEl, 'is-bumping');
        addCrushedBits(piece, zone);
        return res;
      }
      zone.level = level;
      const k = Math.min(piece.w, piece.h) / 132;
      // 软糯内馅：越靠生巧内部越大，越靠边角越小
      const edgeN = clamp(Math.max(Math.abs(zone.x - (piece.x + piece.w / 2)) / (piece.w / 2), Math.abs(zone.y - (piece.y + piece.h / 2)) / (piece.h / 2)), 0, 1);
      const radius = [0, 15, 28, 42, 56][level] * k * (0.7 + 0.5 * (1 - edgeN));
      zone.radius = radius;
      if (level >= 2) {
        zone.opened = true;
        piece.el.classList.add('is-shell-broken', 'is-broken');
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'mint-hole');
          patch.setAttribute('fill', `url(#${uid}-mint)`);
          piece.holes.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius * 1.35, radius * 1.18, 0.16, zone.x * 0.07));
        pulseClass(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping');

        const swirl = document.createElementNS(SVG_NS, 'path');
        swirl.setAttribute('d', `M${(zone.x - radius * 0.5).toFixed(1)} ${zone.y.toFixed(1)}c${(radius * 0.3).toFixed(1)} ${(-radius * 0.45).toFixed(1)} ${(radius * 0.7).toFixed(1)} ${(-radius * 0.2).toFixed(1)} ${radius.toFixed(1)} ${(radius * 0.25).toFixed(1)}`);
        swirl.setAttribute('fill', 'none');
        swirl.setAttribute('stroke', '#FFFFFF');
        swirl.setAttribute('stroke-width', '2.2');
        swirl.setAttribute('stroke-linecap', 'round');
        swirl.setAttribute('opacity', '.62');
        swirl.setAttribute('class', 'mint-hole-gleam');
        piece.holes.appendChild(swirl);
        window.setTimeout(() => swirl.remove(), 950);
      }

      addCrackAt(piece, zone, level, isNew);
      addZoneShards(piece, zone, level, isNew);
      openPieceEdge(piece, p, level, zone);
      return res;
    }

    function addShards(piece, p, count) {
      const colors = ['#7A4A39', '#5A3127', '#8D5C48', '#4B2A22'];
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(24, Math.max(piece.w, piece.h) * 0.5);
        const sx = clamp(p.x + Math.cos(a) * dist, 28, 352);
        const sy = clamp(p.y + Math.sin(a) * dist, 42, 308);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, rand(5, 11)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', '#3E211A');
        shard.setAttribute('stroke-opacity', '.5');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.78, 0.96).toFixed(2));
        shard.setAttribute('class', 'mint-shard');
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

    function applyPieceShape(piece) {
      // 捏软了只会被揉歪一点，不会越捏越扁、更不会消失
      piece.el.style.transform = `translate(${piece.tx.toFixed(1)}px, ${piece.ty.toFixed(1)}px) rotate(${piece.rot.toFixed(1)}deg) scale(${piece.sx.toFixed(3)}, ${piece.sy.toFixed(3)})`;
      piece.el.style.opacity = '';
      piece.el.style.filter = '';
    }

    function deformPiece(piece, justOpened, drag) {
      // 生巧脆块被按到只会稍微捏歪
      const amp = justOpened ? 1.3 : drag ? 0.42 : 0.8;
      piece.sx = clamp(piece.sx * (1 + rand(0.012, 0.034) * amp), 1, 1.3);
      piece.sy = clamp(piece.sy * (1 - rand(0.002, 0.008) * amp), 0.94, 1);
      piece.rot *= 0.8;
      piece.tx *= 0.86;
      piece.ty = clamp(piece.ty + rand(0.05, 0.22) * amp, 0, 5);
      applyPieceShape(piece);
    }

    function spreadIntoMix(piece, p, drag) {
      // 按到的边界位置：薄荷内馅从这块生巧边缘摊开，再和周围奶酱混合
      const cx = piece.x + piece.w / 2;
      const cy = piece.y + piece.h / 2;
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
        dist = clamp(d / (Math.min(piece.w, piece.h) / 2), 0, 1);
      }
      const rx = piece.w / 2;
      const ry = piece.h / 2;
      // 把方向映射到圆角矩形边缘
      const edgeScale = 1 / Math.sqrt((ux * ux) / (rx * rx) + (uy * uy) / (ry * ry));
      const radius = edgeScale * (0.86 + 0.14 * dist);
      const bx = cx + ux * radius;
      const by = cy + uy * radius;
      const size = drag ? 24 : 19;
      mixPainter.paint(bx, by, ux * 10, uy * 10, ['#DFFFF2', '#A6E7CD', '#5FBE9F'], { size, streak: drag });
      mixPainter.paint(bx + ux * 10, by + uy * 10, ux * 9, uy * 9, ['#E7F5ED', '#8ED9BA', '#EFFBF5'], { size: size * 0.85, streak: drag });
    }

    function addMix(p, drag, angle = 0) {
      if (!pieces.some((it) => it.opened)) return;
      const dx = drag ? Math.cos(angle) * 12 : 0;
      const dy = drag ? Math.sin(angle) * 12 : 0;
      // 只混合薄荷内馅和薄荷奶酱，巧克力脆壳只掉碎块、不参与变色
      mixPainter.paint(p.x, p.y, dx, dy, ['#A6E7CD', '#5FBE9F', '#E7F5ED'], { size: drag ? 26 : 18, streak: drag });
    }

    function mashNear(p, amount = 0.05) {
      pieces.forEach((it) => {
        if (!it.opened || it.mash >= 1) return;
        const cx = it.x + it.w / 2;
        const cy = it.y + it.h / 2;
        const d = Math.hypot(p.x - cx, p.y - cy);
        const reach = Math.max(it.w, it.h) * 0.72;
        if (d > reach) return;
        const k = clamp(1 - d / reach, 0.25, 1);
        it.mash = clamp(it.mash + amount * k, 0, 1);
        applyPieceShape(it);
      });
    }

    function allOpened() {
      return pieces.every((it) => it.opened);
    }

    // 全部捏碎后袋子的声音跟荧光捏捏一样：薄膜轻响 + 软糯的闷声
    function playBagSoft() {
      ctx.sound.crinkle(rand(0.9, 1.15), 0.95);
      ctx.sound.squish(rand(1.02, 1.26));
    }

    function squishPiece(piece, p, event, { drag = false, angle = 0 } = {}) {
      if (!drag) piece.hits += 1;
      piece.el.classList.add('is-pressing');
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => {
        pieces.forEach((it) => it.el.classList.remove('is-pressing'));
        pressTimer = null;
      }, 130);

      const wasSoft = allOpened();
      const wasOpened = piece.opened;
      const hit = addZone(piece, p, drag);
      const openedNow = hit.level >= 2 && !hit.repeat;
      if (openedNow) piece.opened = true;
      deformPiece(piece, openedNow && !wasOpened, drag);
      if (piece.opened) {
        piece.mash = clamp(piece.mash + (hit.repeat ? 0.015 : drag ? 0.02 : 0.04), 0, 1);
        addMix(p, drag, angle);
      }
      const nowSoft = allOpened();
      const justOpened = openedNow && !wasOpened;
      // 每一块（包括最后一块）被捏爆时都要有“咔嚓”的爆裂声，先响，避免被后面的软糯声盖住
      if (justOpened) ctx.sound.snap();

      if (justOpened) ctx.sound.crunch(piece.pitch * rand(0.96, 1.06));
      else if (wasSoft || nowSoft) ctx.sound.crunch(piece.pitch * rand(0.84, 0.96));
      else if (hit.repeat) {
        ctx.sound.squish(rand(1.02, 1.2));
        ctx.sound.crinkle(rand(0.9, 1.08), 0.6);
      } else if (hit.level >= 2) ctx.sound.crunch(piece.pitch * rand(0.96, 1.06));
      else if (drag) ctx.sound.crunch(piece.pitch * rand(0.98, 1.08));
      else ctx.sound.crisp(piece.pitch * rand(0.96, 1.05), { strength: 1.0 });
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: hit.repeat ? 2 : hit.isNew ? 3 : hit.level >= 3 ? 6 : 4,
        colors: ['#6D4334', '#4B2A22', '#8D5C48', '#9FE6CC', '#DFFFF2'],
        spread: hit.isNew ? 34 : 48,
        size: hit.level >= 4 ? [2, 4.5] : [3, 6.5],
        shape: 'square',
      });

      updateExtra();
    }

    function exposedFillAt(p) {
      return pieces.some((it) => it.opened && it.zones.some((z) => z.level >= 2 && z.radius && Math.hypot(p.x - z.x, p.y - z.y) <= z.radius * 1.18));
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      labelFx.press(p);
      wrinkleFx.press(p);
      const piece = pieceAt(p);
      if (!piece) {
        const inBag = p.x > 28 && p.x < 352 && p.y > 40 && p.y < 316;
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
      squishPiece(piece, p, event);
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
        const piece = pieceAt(p);
        if (piece) {
          squishPiece(piece, p, event, { drag: true, angle });
          mashNear(p, 0.035);
        } else if (p.x > 30 && p.x < 350 && p.y > 46 && p.y < 314) {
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
        pieces.forEach((piece) => {
          piece.hits = 0;
          piece.opened = false;
          piece.mash = 0;
          piece.sx = 1;
          piece.sy = 1;
          piece.rot = 0;
          piece.tx = 0;
          piece.ty = 0;
          piece.el.classList.remove('is-pressing', 'is-broken', 'is-shell-broken');
          piece.el.style.transform = '';
          piece.el.style.opacity = '';
          piece.el.style.filter = '';
          piece.cracks.replaceChildren();
          piece.holes.replaceChildren();
          piece.reveal.replaceChildren();
          piece.edgeOpens.replaceChildren();
          piece.zones = [];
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
