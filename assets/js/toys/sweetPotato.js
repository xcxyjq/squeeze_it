// 烤红薯捏捏 · 脆皮捏捏
// 整颗大烤红薯放在烘焙纸上，不再是袋装三小颗。可选红薯 / 紫薯：捏到哪，哪里的烤脆薯皮就裂开、露出软糯薯肉；
// 同一个位置再捏会顺着裂痕碎开并爆出流心蜜浆，紫薯是真实的紫色外皮配紫色薯肉。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, randInt, pick, irregularShard, organicBlobPath } from '../utils.js';
import { registerDamage, pulseClass } from '../shellCrack.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const POTATO = { x: 200, y: 198, rx: 84, ry: 156 };
const SKIN_PATH = organicBlobPath(POTATO.x, POTATO.y, POTATO.rx, POTATO.ry, 0.06, 3.1);
const VARIETIES = {
  orange: {
    name: '红薯',
    skin: ['#D9864C', '#B05A2D', '#763318'],
    skinColors: ['#D9864C', '#B05A2D', '#E39A60', '#8E4226', '#C9763F'],
    flesh: ['#FFDFA0', '#FF9E30', '#E8710E'],
    fleshEdge: '#B85C12',
    cream: ['#FFF0BE', '#FFBD3E', '#FF8A18'],
    stroke: '#6E3418',
    crackLight: '#FFD49A',
    crackDark: '#5A2B12',
    blister: '#6A3418',
    sheen: '#FFC27A',
    shadow: '#6B2E12',
  },
  purple: {
    name: '紫薯',
    skin: ['#A477D0', '#7448A6', '#452A6C'],
    skinColors: ['#A477D0', '#7448A6', '#BE96E4', '#563178', '#8D5DBD'],
    flesh: ['#F7EAFF', '#C497EA', '#8F5FC5'],
    fleshEdge: '#6C45A3',
    cream: ['#FFF5FF', '#E3C2FF', '#B98BE6'],
    stroke: '#382158',
    crackLight: '#E0C2FA',
    crackDark: '#2E1A4A',
    blister: '#3B2456',
    sheen: '#D8B8F4',
    shadow: '#3A2258',
  },
};

const meta = {
  id: 'sweet-potato',
  name: '烤红薯捏捏',
  shortName: '红薯捏捏',
  category: 'crispy',
  descriptor: '整颗红薯 / 紫薯爆浆',
  cardMeta: '脆皮 · 整颗烤薯爆浆',
  bag: true, // 敲一敲声：改用真空捏捏的隔袋闷响
  knockCrisp: 2.8,
  knockPitch: 0.95,
  tip: '一整颗竖着长长的烤红薯/紫薯放在烘焙纸上，可切换红薯或紫薯；捏到哪里就破到哪里，边边角角都能捏出破口，同一处再捏会顺着裂痕碎开并爆出粘稠的流心蜜浆，紫薯是紫色外皮配紫色薯肉。',
  theme: {
    bg: '#FFE8D0',
    bg2: '#FFF8EF',
    ink: '#5A3018',
    accent: '#D9762F',
    pill: '#FFC08A',
    word: 'YUMMY!',
  },

  mount(root, ctx) {
    const uid = nextUid('sp');
    let variety = VARIETIES[ctx.prefs.sweetPotatoColor] ? ctx.prefs.sweetPotatoColor : 'orange';

    root.innerHTML = `
      <div class="toy-scene sp-scene sp-v2">
        <span class="toy-floor sp-floor" aria-hidden="true"></span>
        <div class="sp-wrap">
          <svg class="toy-svg sp-svg" viewBox="0 0 400 390" role="img" aria-label="一整颗烤红薯放在烘焙纸上，可切换红薯或紫薯，捏开烤脆的薯皮会爆出流心蜜浆">
            <defs>
              <radialGradient id="${uid}-skin" cx=".34" cy=".26" r=".86">
                <stop class="sp-skin-stop-a" offset="0" stop-color="#D9864C"/>
                <stop class="sp-skin-stop-b" offset=".56" stop-color="#B05A2D"/>
                <stop class="sp-skin-stop-c" offset="1" stop-color="#763318"/>
              </radialGradient>
              <radialGradient id="${uid}-flesh" cx=".4" cy=".34" r=".74">
                <stop class="sp-flesh-stop-a" offset="0" stop-color="#FFEBC0"/>
                <stop class="sp-flesh-stop-b" offset=".55" stop-color="#F9B24A"/>
                <stop class="sp-flesh-stop-c" offset="1" stop-color="#E3882C"/>
              </radialGradient>
              <radialGradient id="${uid}-cream" cx=".4" cy=".34" r=".72">
                <stop class="sp-cream-stop-a" offset="0" stop-color="#FFF7DD"/>
                <stop class="sp-cream-stop-b" offset=".55" stop-color="#FFD36B"/>
                <stop class="sp-cream-stop-c" offset="1" stop-color="#FFB43C"/>
              </radialGradient>
              <linearGradient id="${uid}-paper" x1="0" y1="0" x2=".6" y2="1">
                <stop offset="0" stop-color="#FFFDF7"/>
                <stop offset=".6" stop-color="#FBF2E2"/>
                <stop offset="1" stop-color="#EFDFC6"/>
              </linearGradient>
              <linearGradient id="${uid}-roast" x1="0" y1="0" x2=".3" y2="1">
                <stop offset="0" stop-color="#FFF6E4" stop-opacity=".22"/>
                <stop offset=".4" stop-color="#FFF6E4" stop-opacity="0"/>
                <stop offset=".72" stop-color="#75401F" stop-opacity=".07"/>
                <stop offset="1" stop-color="#4B2714" stop-opacity=".14"/>
              </linearGradient>
              <clipPath id="${uid}-clip"><path d="${SKIN_PATH}"/></clipPath>
            </defs>

            <ellipse cx="200" cy="338" rx="168" ry="20" fill="#6B2E12" opacity=".14"/>
            <path class="sp-paper" d="M38 300C66 282 108 276 148 284C186 292 216 286 252 278C292 270 332 272 364 294C370 308 352 328 324 338C280 352 132 352 82 338C54 330 32 316 38 300Z" fill="url(#${uid}-paper)" stroke="#E4D2B6" stroke-width="2"/>
            <path d="M66 306C110 296 140 302 176 306" fill="none" stroke="#EADAC0" stroke-width="2" stroke-linecap="round" opacity=".8"/>
            <path d="M242 318C282 322 310 316 342 304" fill="none" stroke="#EADAC0" stroke-width="2" stroke-linecap="round" opacity=".8"/>

            <ellipse cx="204" cy="348" rx="72" ry="16" fill="var(--sp-shadow)" opacity=".2"/>
            <g class="sp-potato">
              <g transform="rotate(-4 ${POTATO.x} ${POTATO.y})">
                <path class="sp-skin-under" d="${SKIN_PATH}" transform="translate(5 7)" fill="var(--sp-shadow)" opacity=".16"/>
                <path class="sp-skin" d="${SKIN_PATH}" fill="url(#${uid}-skin)" stroke="var(--sp-stroke)" stroke-width="2.2"/>
                <g clip-path="url(#${uid}-clip)">
                  <path class="sp-sheen" d="M124 150C140 102 178 76 222 76" fill="none" stroke="var(--sp-sheen)" stroke-width="9" stroke-linecap="round" opacity=".34"/>
                  <path d="M118 196C112 234 124 274 150 300" fill="none" stroke="var(--sp-sheen)" stroke-width="5" stroke-linecap="round" opacity=".18"/>
                  <ellipse cx="156" cy="124" rx="24" ry="13" transform="rotate(-34 156 124)" fill="#FFF3DE" opacity=".28"/>

                  <g class="sp-blisters" fill="var(--sp-blister)" opacity=".4">
                    <ellipse cx="246" cy="148" rx="3.2" ry="5.2" transform="rotate(18 246 148)"/>
                    <ellipse cx="266" cy="208" rx="2.6" ry="4.4" transform="rotate(-12 266 208)"/>
                    <ellipse cx="228" cy="256" rx="3" ry="5" transform="rotate(24 228 256)"/>
                    <ellipse cx="174" cy="300" rx="2.4" ry="4" transform="rotate(-18 174 300)"/>
                    <ellipse cx="136" cy="236" rx="2.4" ry="4" transform="rotate(10 136 236)"/>
                    <ellipse cx="160" cy="176" rx="2" ry="3.4"/>
                    <ellipse cx="206" cy="94" rx="2.2" ry="3.6"/>
                    <ellipse cx="288" cy="258" rx="1.8" ry="3.2"/>
                  </g>
                  <g fill="none" stroke="var(--sp-blister)" stroke-width="1.8" stroke-linecap="round" opacity=".3">
                    <path d="M148 208C158 232 178 252 202 264"/>
                    <path d="M236 176C238 204 230 232 214 250"/>
                    <path d="M184 130C196 118 212 114 226 118"/>
                    <path d="M128 270C142 286 158 296 178 302"/>
                    <path d="M254 112C252 100 244 90 234 86"/>
                  </g>
                  <g fill="#FFF3DE" opacity=".34">
                    <ellipse cx="212" cy="214" rx="2.2" ry="1.5"/><ellipse cx="178" cy="252" rx="2" ry="1.3"/>
                    <ellipse cx="256" cy="176" rx="1.8" ry="1.2"/><ellipse cx="196" cy="132" rx="2" ry="1.3"/>
                    <ellipse cx="152" cy="288" rx="1.8" ry="1.2"/>
                  </g>

                  <path class="sp-roast" d="${SKIN_PATH}" fill="url(#${uid}-roast)" pointer-events="none"/>

                  <g class="sp-dents"></g>
                  <!-- 裂痕只画在薯皮上；露出的内馅（破口与爆浆）盖在裂痕上方，像咸鸭蛋一样内馅在脆皮上方 -->
                  <g class="sp-cracks"></g>
                  <g class="sp-holes"></g>
                  <g class="sp-lava"></g>
                  <g class="sp-smear"></g>
                  <!-- 薯皮碎屑放在主体内部，随红薯一起晃动变形 -->
                  <g class="sp-crumbs"></g>
                </g>
                <path class="sp-skin-line" d="${SKIN_PATH}" fill="none" stroke="var(--sp-stroke)" stroke-width="1.4" opacity=".3"/>
                <g class="sp-edge-opens"></g>
                <path class="sp-stem" d="M186 72C190 56 198 46 207 40C210 50 208 64 203 75Z" fill="var(--sp-stroke)" opacity=".72"/>
                <path d="M196 55C208 44 222 44 232 50" fill="none" stroke="var(--sp-stroke)" stroke-width="3.4" stroke-linecap="round" opacity=".5"/>
              </g>
            </g>

            <g class="sp-lava-drips"></g>
          </svg>
        </div>
      </div>
    `;

    const extra = ctx.setExtra(`
      <div class="dolphin-palette sp-palette" role="group" aria-label="选择红薯或紫薯">
        <span class="palette-label">选品种</span>
        <div class="swatches">
          <button type="button" class="swatch sp-swatch" data-variety="orange" style="--c:#F6A33B" title="红薯" aria-label="红薯"></button>
          <button type="button" class="swatch sp-swatch" data-variety="purple" style="--c:#9A63CC" title="紫薯" aria-label="紫薯"></button>
        </div>
        <span class="sp-variety-name">红薯</span>
      </div>
    `);

    const scene = root.querySelector('.sp-scene');
    const svg = root.querySelector('.sp-svg');
    const potatoEl = svg.querySelector('.sp-potato');
    const dentsLayer = svg.querySelector('.sp-dents');
    const holesLayer = svg.querySelector('.sp-holes');
    const lavaLayer = svg.querySelector('.sp-lava');
    const dripsLayer = svg.querySelector('.sp-lava-drips');
    const cracksLayer = svg.querySelector('.sp-cracks');
    const edgeOpensLayer = svg.querySelector('.sp-edge-opens');
    const smearLayer = svg.querySelector('.sp-smear');
    const crumbsLayer = svg.querySelector('.sp-crumbs');
    const extraLabel = extra.querySelector('.sp-variety-name');
    const swatches = [...extra.querySelectorAll('.sp-swatch')];
    const stops = {
      skin: [svg.querySelector('.sp-skin-stop-a'), svg.querySelector('.sp-skin-stop-b'), svg.querySelector('.sp-skin-stop-c')],
      flesh: [svg.querySelector('.sp-flesh-stop-a'), svg.querySelector('.sp-flesh-stop-b'), svg.querySelector('.sp-flesh-stop-c')],
      cream: [svg.querySelector('.sp-cream-stop-a'), svg.querySelector('.sp-cream-stop-b'), svg.querySelector('.sp-cream-stop-c')],
    };

    let active = null;
    let pressTimer = null;
    let zones = [];
    let opened = false;
    let lavaCount = 0;
    let lavaSpots = [];
    let mash = 0;
    const deform = { sx: 1, sy: 1, rot: 0, tx: 0, ty: 0 };

    function applyVariety(key) {
      variety = VARIETIES[key] ? key : 'orange';
      const v = VARIETIES[variety];
      Object.entries(stops).forEach(([part, list]) => {
        list.forEach((stop, i) => {
          if (stop) stop.setAttribute('stop-color', v[part][i]);
        });
      });
      scene.style.setProperty('--sp-stroke', v.stroke);
      scene.style.setProperty('--sp-shadow', v.shadow);
      scene.style.setProperty('--sp-sheen', v.sheen);
      scene.style.setProperty('--sp-blister', v.blister);
      scene.style.setProperty('--sp-crack-light', v.crackLight);
      scene.style.setProperty('--sp-crack-dark', v.crackDark);
      scene.style.setProperty('--sp-flesh-edge', v.fleshEdge);
      extraLabel.textContent = v.name;
      swatches.forEach((btn) => {
        const on = btn.dataset.variety === variety;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function inPotato(p) {
      const dx = p.x - POTATO.x;
      const dy = p.y - POTATO.y;
      return (dx * dx) / (POTATO.rx * POTATO.rx) + (dy * dy) / (POTATO.ry * POTATO.ry) <= 1.1;
    }

    function applyShape() {
      // 越捏越摊开：宽度明显往外铺开，高度基本不再缩
      potatoEl.style.transform = `translate(${deform.tx.toFixed(1)}px, ${deform.ty.toFixed(1)}px) rotate(${deform.rot.toFixed(1)}deg) scale(${(deform.sx * (1 + mash * 0.22)).toFixed(3)}, ${(1).toFixed(3)})`;
    }

    function deformPotato(level, isNew) {
      const amp = isNew ? 1 : 0.7;
      // 烤薯被按扁后向烘焙纸铺开，宽度增加、高度下降，重心保持在中线。
      deform.sx = clamp(deform.sx * (1 + rand(0.002, 0.006) * amp), 1, 1.08);
      deform.sy = 1;
      deform.rot *= 0.78;
      deform.tx *= 0.86;
      deform.ty = clamp(deform.ty + rand(0.1, 0.45) * amp, 0, 10);
      applyShape();
    }

    function updateExtra() {
      const v = VARIETIES[variety];
      if (zones.length === 0) extraLabel.textContent = v.name;
      else if (opened) extraLabel.textContent = `${v.name} · 爆浆啦`;
      else extraLabel.textContent = `${v.name} · 裂皮了`;
      extra.classList.toggle('is-hot', opened);
    }

    function addCrackAt(z, level, isNew) {
      const count = isNew ? 1 : level === 2 ? 2 : level === 3 ? 2 : 3;
      for (let i = 0; i < count; i += 1) {
        const sx = clamp(z.x + rand(-4, 4), 88, 312);
        const sy = clamp(z.y + rand(-4, 4), 66, 330);
        const len = isNew ? rand(18, 28) : level === 2 ? rand(30, 46) : level === 3 ? rand(36, 56) : rand(22, 40);
        const { d } = jaggedPath(sx, sy, rand(0, Math.PI * 2), len, isNew ? 3 : 4, 0.62);
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'sp-crack-pair');
        const light = document.createElementNS(SVG_NS, 'path');
        light.setAttribute('d', d);
        light.setAttribute('pathLength', '1');
        light.setAttribute('class', 'sp-crack-light');
        light.style.strokeWidth = level >= 4 ? '0.9' : level >= 2 ? '1.8' : '1.2';
        const dark = document.createElementNS(SVG_NS, 'path');
        dark.setAttribute('d', d);
        dark.setAttribute('pathLength', '1');
        dark.setAttribute('class', 'sp-crack-dark');
        dark.style.strokeWidth = level >= 4 ? '0.85' : level >= 2 ? '1.9' : '1.3';
        g.appendChild(light);
        g.appendChild(dark);
        cracksLayer.appendChild(g);
      }
    }

    function addCrumbs(z, level, isNew) {
      const colors = VARIETIES[variety].skinColors;
      const count = isNew ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
      const size = isNew ? rand(7, 11) : level === 2 ? rand(5.5, 8.5) : level === 3 ? rand(3.6, 6) : rand(2, 4);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const dist = rand(10, level >= 3 ? 32 : 42);
        const sx = clamp(z.x + Math.cos(a) * dist, 70, 330);
        const sy = clamp(z.y + Math.sin(a) * dist, 78, 338);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(sx, sy, size * rand(0.78, 1.15)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', VARIETIES[variety].stroke);
        shard.setAttribute('stroke-opacity', '.5');
        shard.setAttribute('stroke-width', '0.9');
        shard.setAttribute('opacity', rand(0.82, 0.97).toFixed(2));
        shard.setAttribute('class', 'sp-crumb');
        shard._sx = sx;
        shard._sy = sy;
        crumbsLayer.appendChild(shard);
      }
    }

    function addLavaBurst(zone, level, drag = false) {
      lavaCount += 1;
      const r = level >= 3 ? rand(22, 29) : rand(15, 21);
      // 粘稠的薯泥爆浆：贴着裂口厚厚地鼓出来，就在原地堆着，不会顺着薯皮往下流到纸上
      const lobes = level >= 3 ? 3 : 2;
      for (let i = 0; i < lobes; i += 1) {
        const a = rand(0, Math.PI * 2);
        const off = i === 0 ? 0 : rand(r * 0.35, r * 0.75);
        const lr = i === 0 ? r : r * rand(0.5, 0.72);
        const lx = zone.x + Math.cos(a) * off;
        const ly = zone.y + Math.sin(a) * off;
        lavaSpots.push({ x: lx, y: ly, r: lr });
        const lobe = document.createElementNS(SVG_NS, 'path');
        lobe.setAttribute('d', organicBlobPath(
          lx,
          ly,
          lr * 1.12,
          lr * 0.9,
          0.16,
          zone.x * 0.07 + lavaCount + i * 1.7,
        ));
        lobe.setAttribute('fill', `url(#${uid}-cream)`);
        lobe.setAttribute('stroke', 'none');
        lobe.setAttribute('stroke-width', '0');
        lobe.setAttribute('class', i === 0 ? 'sp-lava-blob' : 'sp-lava-blob sp-lava-lobe');
        lavaLayer.appendChild(lobe);
      }

      // 拖动时不再沿途闪出一串白色高光，避免白色斜向划过的残影
      if (!drag) {
        const shine = document.createElementNS(SVG_NS, 'ellipse');
        shine.setAttribute('cx', (zone.x - r * 0.28).toFixed(1));
        shine.setAttribute('cy', (zone.y - r * 0.3).toFixed(1));
        shine.setAttribute('rx', (r * 0.32).toFixed(1));
        shine.setAttribute('ry', (r * 0.18).toFixed(1));
        shine.setAttribute('fill', '#FFFFFF');
        shine.setAttribute('opacity', '.78');
        shine.setAttribute('class', 'sp-lava-shine');
        lavaLayer.appendChild(shine);
      }
    }

    function openSkinEdge(p, level, zone) {
      const dx = p.x - POTATO.x;
      const dy = p.y - POTATO.y;
      const e = Math.hypot(dx / POTATO.rx, dy / POTATO.ry);
      if (e < 0.8) return;
      if (!zone.edgeAnchor) zone.edgeAnchor = { x: POTATO.x + dx / e, y: POTATO.y + dy / e };
      const bx = zone.edgeAnchor.x;
      const by = zone.edgeAnchor.y;
      if (level < 2) {
        // 第一下按在薯皮边缘：只压裂这一小段边界，不露馅
        if (zone.edgeCracked) return;
        zone.edgeCracked = true;
        for (let i = 0; i < 2; i += 1) {
          const { d: crackD } = jaggedPath(bx + rand(-3, 3), by + rand(-3, 3), rand(0, Math.PI * 2), rand(13, 21), 3, 0.65);
          const crack = document.createElementNS(SVG_NS, 'path');
          crack.setAttribute('d', crackD);
          crack.setAttribute('class', 'sp-edge-crack');
          edgeOpensLayer.appendChild(crack);
        }
        return;
      }
      // 第二下起：边界被捏烂捏断，同一个位置只保留一块向外摊开的薯肉破口
      // 约一半的边缘破口会缩到原来的一半大小，让边缘露馅更细碎
      if (zone.edgeScale == null) zone.edgeScale = Math.random() < 0.5 ? 0.5 : 1;
      const r = [0, 7, 12, 18, 26][level] * zone.edgeScale;
      let blob = zone.edgeEl;
      const fresh = !blob;
      if (!blob) {
        blob = document.createElementNS(SVG_NS, 'path');
        blob.setAttribute('class', 'sp-edge-open');
        edgeOpensLayer.appendChild(blob);
        zone.edgeEl = blob;
      }
      blob.setAttribute('d', organicBlobPath(bx, by, r * 1.14, r * 0.96, 0.18, bx * 0.07 + level));
      blob.setAttribute('fill', `url(#${uid}-flesh)`);
      blob.setAttribute('stroke', 'none');
      blob.setAttribute('stroke-width', '0');
      pulseClass(blob, fresh ? 'is-pulsing' : 'is-bumping');
    }

    function addCrushedSpBits(zone) {
      const colors = VARIETIES[variety].skinColors;
      const count = randInt(2, 4);
      for (let i = 0; i < count; i += 1) {
        const a = rand(0, Math.PI * 2);
        const d = rand(6, 18);
        const x = clamp(zone.x + Math.cos(a) * d, 76, 324);
        const y = clamp(zone.y + Math.sin(a) * d, 60, 338);
        const shard = document.createElementNS(SVG_NS, 'path');
        shard.setAttribute('d', irregularShard(x, y, rand(2.2, 4.8)));
        shard.setAttribute('fill', pick(colors));
        shard.setAttribute('stroke', VARIETIES[variety].stroke);
        shard.setAttribute('stroke-opacity', '.4');
        shard.setAttribute('stroke-width', '.7');
        shard.setAttribute('opacity', rand(0.62, 0.9).toFixed(2));
        shard.setAttribute('class', 'sp-crumb');
        crumbsLayer.appendChild(shard);
      }
    }

    function addZone(p, drag) {
      // 不再把落点往中间收：捏在薯皮哪里就在哪里破，只在极靠边的位置稍微收一点，避免落到皮外
      const qx = clamp(p.x, POTATO.x - POTATO.rx * 0.97, POTATO.x + POTATO.rx * 0.97);
      const qy = clamp(p.y, POTATO.y - POTATO.ry * 0.97, POTATO.y + POTATO.ry * 0.97);
      const res = registerDamage(zones, qx, qy, { merge: drag ? 12 : 19, maxZones: 200 });
      const { zone, level, isNew, repeat } = res;
      if (repeat) {
        if (zone.patch) pulseClass(zone.patch, 'is-bumping');
        if (zone.edgeEl) pulseClass(zone.edgeEl, 'is-bumping');
        addCrushedSpBits(zone);
        return res;
      }
      zone.level = level;
      // 软糯薯肉：越靠红薯内部越大，越靠外皮边缘越小
      const edge = clamp(Math.hypot((zone.x - POTATO.x) / POTATO.rx, (zone.y - POTATO.y) / POTATO.ry), 0, 1);
      const base = [0, 18, 34, 52, 70][level];
      const radius = base * (0.94 + 0.1 * (1 - edge));
      zone.radius = radius;
      if (level >= 2) {
        zone.opened = true;
        let freshPatch = false;
        if (!zone.patch) {
          const patch = document.createElementNS(SVG_NS, 'path');
          patch.setAttribute('class', 'sp-hole');
          patch.setAttribute('fill', `url(#${uid}-flesh)`);
          patch.setAttribute('stroke', 'none');
          patch.setAttribute('stroke-width', '0');
          holesLayer.appendChild(patch);
          zone.patch = patch;
          freshPatch = true;
        }
        zone.patch.setAttribute('d', organicBlobPath(zone.x, zone.y, radius, radius * 0.95, 0.16, zone.x * 0.07));
        pulseClass(zone.patch, freshPatch ? 'is-pulsing' : 'is-bumping');

        if (!drag) {
          const gleam = document.createElementNS(SVG_NS, 'ellipse');
          gleam.setAttribute('cx', (zone.x - radius * 0.27).toFixed(1));
          gleam.setAttribute('cy', (zone.y - radius * 0.31).toFixed(1));
          gleam.setAttribute('rx', (radius * 0.3).toFixed(1));
          gleam.setAttribute('ry', (radius * 0.17).toFixed(1));
          gleam.setAttribute('fill', '#FFFFFF');
          gleam.setAttribute('opacity', '.72');
          gleam.setAttribute('class', 'sp-hole-gleam');
          holesLayer.appendChild(gleam);
          window.setTimeout(() => gleam.remove(), 900);
        }
      }

      addCrackAt(zone, level, isNew);
      addCrumbs(zone, level, isNew);
      openSkinEdge(p, level, zone);
      return res;
    }

    function softAtSp(x, y) {
      return zones.some((z) => z.level >= 2 && Math.hypot(x - z.x, y - z.y) <= (z.radius || 18) + 12);
    }

    function lavaAtSp(x, y) {
      return lavaSpots.some((s) => Math.hypot(x - s.x, y - s.y) <= s.r * 0.96 + 12);
    }

    function spSmearAt(p) {
      return { soft: softAtSp(p.x, p.y), lava: lavaAtSp(p.x, p.y) };
    }

    function mergeSpSmear(a, b) {
      return { soft: Boolean((a && a.soft) || b.soft), lava: Boolean((a && a.lava) || b.lava) };
    }

    let spLump = null;

    function ensureSpLump() {
      if (spLump) return spLump;
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'sp-drag-lump');
      const blob = document.createElementNS(SVG_NS, 'path');
      blob.setAttribute('class', 'sp-smear-blob');
      g.appendChild(blob);
      smearLayer.appendChild(g);
      spLump = { g, blob, phase: rand(0.4, 4.2) };
      return spLump;
    }

    function moveSpLump(info, x, y, angle = 0, stretch = 1) {
      const lump = ensureSpLump();
      const mixed = Boolean(info.soft && info.lava);
      lump.blob.setAttribute('fill', mixed ? `url(#${uid}-cream)` : info.lava ? `url(#${uid}-cream)` : `url(#${uid}-flesh)`);
      lump.blob.setAttribute('stroke', 'none');
      lump.blob.setAttribute('stroke-width', '0');
      lump.blob.setAttribute('opacity', mixed ? '.94' : info.lava ? '.92' : '.88');
      const rx = 23 * clamp(stretch, 1, 1.42);
      const ry = 17 / Math.pow(clamp(stretch, 1, 1.42), 0.45);
      lump.blob.setAttribute('d', organicBlobPath(0, 0, rx, ry, 0.07, lump.phase));
      const cx = clamp(x, 78, 322);
      const cy = clamp(y, 58, 340);
      const deg = (angle * 180) / Math.PI || 0;
      lump.g.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${deg.toFixed(0)})`);
    }

    function squish(p, event, { drag = false, angle = 0 } = {}) {
      scene.classList.add('is-pressing');
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => {
        scene.classList.remove('is-pressing');
        pressTimer = null;
      }, 130);

      const hadOpened = opened;
      const hit = addZone(p, drag);
      deformPotato(hit.level, hit.isNew);
      if (hit.level >= 2 && !hit.repeat) {
        opened = true;
        addLavaBurst(hit.zone, hit.level, drag);
      }
      if (drag && opened) {
        mash = clamp(mash + 0.035, 0, 1);
        applyShape();
      }

      if (hit.repeat) {
        // 同一个位置已经捏烂：只剩软烂脆皮的闷响，不再叠加爆浆声
        ctx.sound.squish(rand(1.02, 1.2));
        ctx.sound.crinkle(rand(0.9, 1.08), 0.65);
      } else if (hit.level >= 2) {
        // 出流心：先咔嚓裂开，再“咕唧”一声把蜜浆挤出来
        ctx.sound.crunch(rand(0.95, 1.15));
        ctx.sound.ooze(rand(0.92, 1.08));
      } else if (drag) {
        ctx.sound.crunch(rand(1.02, 1.22));
        ctx.sound.tear(rand(0.96, 1.1));
      } else {
        // 第一下：烤脆薯皮被扯开的纤维撕裂声
        ctx.sound.tear(rand(0.94, 1.12));
        ctx.sound.crisp(rand(0.94, 1.12), { strength: 0.9 });
      }
      if (opened && !hadOpened) {
        ctx.sound.snap();
        ctx.sound.ooze(1.16);
      }
      const v = VARIETIES[variety];
      // 拖动时不再撒白色/奶油色飞屑，避免白色碎块沿拖动路径飘过
      if (!drag) {
        ctx.spawnBurst(event.clientX, event.clientY, {
          count: hit.level >= 3 ? 7 : hit.isNew ? 3 : 5,
          colors: opened ? [...v.flesh, ...v.cream] : [...v.skinColors, '#FFF3DE'],
          spread: hit.isNew ? 36 : 52,
          size: hit.level >= 4 ? [2, 4.5] : [3, 7],
          shape: opened && hit.level >= 2 ? 'circle' : 'square',
        });
      }
      updateExtra();
    }

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (!inPotato(p)) return;
      event.preventDefault();
      capturePointer(svg, event);
      active = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now(), startX: p.x, startY: p.y };
      // 拖拽始终经过“压裂外皮—挤出薯肉/流心—抹开混合”完整流程。
      squish(p, event);
    }

    function onPointerMove(event) {
      if (!active || event.pointerId !== active.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const dx = p.x - active.lastX;
      const dy = p.y - active.lastY;
      const dist = Math.hypot(dx, dy);
      const now = performance.now();
      if (dist >= 12 && now - active.lastTime >= 28) {
        const clamped = {
          x: clamp(p.x, POTATO.x - POTATO.rx * 0.97, POTATO.x + POTATO.rx * 0.97),
          y: clamp(p.y, POTATO.y - POTATO.ry * 0.97, POTATO.y + POTATO.ry * 0.97),
        };
        if (inPotato(clamped)) {
          const angle = Math.atan2(dy, dx);
          squish(clamped, event, { drag: true, angle });
        }
        active.lastX = p.x;
        active.lastY = p.y;
        active.lastTime = now;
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

    function reset() {
      active = null;
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      zones = [];
      opened = false;
      lavaCount = 0;
      mash = 0;
      deform.sx = 1;
      deform.sy = 1;
      deform.rot = 0;
      deform.tx = 0;
      deform.ty = 0;
      potatoEl.style.transform = '';
      dentsLayer.replaceChildren();
      holesLayer.replaceChildren();
      lavaLayer.replaceChildren();
      smearLayer.replaceChildren();
      spLump = null;
      lavaSpots = [];
      dripsLayer.replaceChildren();
      cracksLayer.replaceChildren();
      edgeOpensLayer.replaceChildren();
      crumbsLayer.replaceChildren();
      scene.classList.remove('is-pressing');
      updateExtra();
      scene.classList.remove('is-healed');
      void scene.offsetWidth;
      scene.classList.add('is-healed');
      window.setTimeout(() => scene.classList.remove('is-healed'), 540);
    }

    swatches.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.variety;
        if (!VARIETIES[next] || next === variety) return;
        applyVariety(next);
        ctx.prefs.sweetPotatoColor = next;
        ctx.savePrefs();
        reset();
        ctx.refreshKnock?.();
        ctx.sound.click();
        ctx.toast(`已换成${VARIETIES[next].name}，继续捏吧`);
      });
    });

    applyVariety(variety);
    updateExtra();

    return {
      reset,
      destroy() {
        active = null;
        if (pressTimer) clearTimeout(pressTimer);
      },
    };
  },
};

export default meta;
