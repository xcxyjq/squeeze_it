// 抽真空透明袋的共用细节：压口机热封压纹、真空吸附褶皱、正中间的小标签贴纸。
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 压口机压出的热封边：磨砂带上密密的压纹，上下压痕线，边上一个小撕口 */
export function heatSealMarkup({
  x, y, width, height,
  ribGap = 5,
  light = 'rgba(255,255,255,.62)',
  shade = 'rgba(80,48,24,.13)',
  notch = true,
}) {
  const ribs = [];
  for (let rx = x + 5; rx <= x + width - 5; rx += ribGap) {
    ribs.push(`<line x1="${rx.toFixed(1)}" y1="${y + 2.5}" x2="${rx.toFixed(1)}" y2="${y + height - 2.5}"/>`);
  }
  const notchMarkup = notch
    ? `<path d="M${x + width} ${y + height * 0.5 - 3.2}l5 3.2-5 3.2Z" fill="${shade}"/>`
    : '';
  return `<g class="pouch-seal" pointer-events="none">
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="rgba(255,255,255,.24)" stroke="${light}" stroke-width="1.3"/>
    <g stroke="${light}" stroke-width="1.45" opacity=".62">${ribs.join('')}</g>
    <g stroke="${shade}" stroke-width="1.05" opacity=".7" transform="translate(2.5 0)">${ribs.join('')}</g>
    <line x1="${x + 3}" y1="${y + 1.8}" x2="${x + width - 3}" y2="${y + 1.8}" stroke="rgba(255,255,255,.85)" stroke-width="1.1"/>
    <line x1="${x + 3}" y1="${y + height - 1.8}" x2="${x + width - 3}" y2="${y + height - 1.8}" stroke="${shade}" stroke-width="1.1"/>
    ${notchMarkup}
  </g>`;
}

/** 抽真空吸附褶皱：从馅料边缘向袋壁放射的亮纹 + 暗纹张力褶 */
export function vacuumCreasesMarkup({
  cx, cy, rx, ry,
  seed = 1, count = 18,
  light = 'rgba(255,255,255,.72)',
  shade = 'rgba(96,58,28,.16)',
}) {
  const rng = rngFrom(seed);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const r0 = 0.68 + rng() * 0.2;
    const r1 = 1.16 + rng() * 0.24;
    const sx = cx + Math.cos(a) * rx * r0;
    const sy = cy + Math.sin(a) * ry * r0;
    const ex = cx + Math.cos(a + (rng() - 0.5) * 0.16) * rx * r1;
    const ey = cy + Math.sin(a + (rng() - 0.5) * 0.16) * ry * r1;
    const mx = (sx + ex) / 2 + (rng() - 0.5) * 16 - Math.sin(a) * (rng() - 0.5) * 22;
    const my = (sy + ey) / 2 + (rng() - 0.5) * 12 + Math.cos(a) * (rng() - 0.5) * 22;
    const w = 0.9 + rng() * 1.9;
    const q = `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    out.push(`<path d="${q}" stroke="${shade}" stroke-width="${(w + 0.8).toFixed(2)}" opacity="${(0.12 + rng() * 0.1).toFixed(2)}" transform="translate(1.4 1.2)"/>`);
    out.push(`<path d="${q}" stroke="${light}" stroke-width="${w.toFixed(2)}" opacity="${(0.3 + rng() * 0.32).toFixed(2)}"/>`);
    if (rng() < 0.4) {
      const fx = sx + (ex - sx) * (0.72 + rng() * 0.12);
      const fy = sy + (ey - sy) * (0.72 + rng() * 0.12);
      out.push(`<path d="M${fx.toFixed(1)} ${fy.toFixed(1)}L${(fx + (rng() - 0.5) * 26).toFixed(1)} ${(fy + (rng() - 0.5) * 20).toFixed(1)}" stroke="${light}" stroke-width="${(w * 0.65).toFixed(2)}" opacity="${(0.22 + rng() * 0.2).toFixed(2)}"/>`);
    }
  }
  return `<g class="pouch-crease" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">${out.join('')}</g>`;
}

function labelMetrics(text, height = 42) {
  const nameSize = text.length >= 7 ? 14 : text.length >= 5 ? 15.5 : 17;
  const w = Math.max(114, text.length * nameSize * 1.04 + 38);
  return { w, h: height, nameSize };
}

/** 标签用的扭曲滤镜 + 裁剪框：让贴纸像一张薄薄的纸贴在凹凸不平的馅料上 */
export function pouchLabelDefs({ id, text, height = 42, seed = 1 }) {
  const { w, h } = labelMetrics(text, height);
  return `<filter id="${id}-filter" x="-12%" y="-22%" width="124%" height="144%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".026 .09" numOctaves="2" seed="${seed}" result="turb"/>
      <feDisplacementMap class="pouch-label-warp" in="SourceGraphic" in2="turb" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <clipPath id="${id}-clip"><rect x="${(-w / 2 + 2).toFixed(1)}" y="${(-h / 2 + 2).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${h - 4}" rx="7"/></clipPath>`;
}

/** 贴在袋子正中间的标签：被馅料顶得微微起伏，表面有顺着凸起的折痕，按压还会起皱 */
export function pouchLabelMarkup({
  cx, cy, text,
  accent = '#C98A2E',
  ink = '#4A2B1A',
  rot = -2,
  height = 42,
  id,
  seed = 1,
  folds: foldBuilder = null,
}) {
  const { w, h, nameSize } = labelMetrics(text, height);
  // 标签上的静态折痕（亮面 + 暗槽）：可以由每款玩具指定，顺着馅料缝隙的方向走
  const rng = rngFrom(seed);
  const folds = [];
  const customFolds = typeof foldBuilder === 'function' ? foldBuilder({ w, h }) : null;
  if (Array.isArray(customFolds) && customFolds.length) {
    customFolds.forEach((d, i) => {
      folds.push(`<path d="${d}" fill="none" stroke="rgba(96,62,26,.16)" stroke-width="1.1" transform="translate(.8 .9)"/>`);
      folds.push(`<path d="${d}" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="${(1.05 + ((i * 0.23 + seed * 0.11) % 0.7)).toFixed(2)}"/>`);
    });
  } else {
    for (let i = 0; i < 4; i += 1) {
      const y0 = -h / 2 + 8 + i * ((h - 16) / 3) + (rng() - 0.5) * 3;
      const x0 = -w / 2 + 8 + rng() * 8;
      const x1 = w / 2 - 8 - rng() * 10;
      const bend = (rng() - 0.5) * 10;
      const d = `M${x0.toFixed(1)} ${y0.toFixed(1)}C${(-w * 0.16).toFixed(1)} ${(y0 + bend).toFixed(1)} ${(w * 0.16).toFixed(1)} ${(y0 - bend).toFixed(1)} ${x1.toFixed(1)} ${(y0 + bend * 0.4).toFixed(1)}`;
      folds.push(`<path d="${d}" fill="none" stroke="rgba(96,62,26,.16)" stroke-width="1.1" transform="translate(.8 .9)"/>`);
      folds.push(`<path d="${d}" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="${(1 + rng() * 1.1).toFixed(2)}"/>`);
    }
  }
  return `<g class="pouch-label" data-cx="${cx}" data-cy="${cy}" data-rot="${rot}" data-w="${w.toFixed(1)}" data-h="${h}" transform="translate(${cx} ${cy}) rotate(${rot})" pointer-events="none">
    <g class="pouch-label-inner">
      <g filter="url(#${id}-filter)">
        <rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="9" fill="#FFFEFA" stroke="${accent}" stroke-opacity=".62" stroke-width="1.7"/>
        <rect x="${(-w / 2 + 3.5).toFixed(1)}" y="${(-h / 2 + 3.5).toFixed(1)}" width="${(w - 7).toFixed(1)}" height="${h - 7}" rx="6.2" fill="rgba(255,255,255,.34)" stroke="${accent}" stroke-opacity=".32" stroke-width="1" stroke-dasharray="2.6 3"/>
        <circle cx="${(-w / 2 + 12).toFixed(1)}" cy="${(-h / 2 + 11).toFixed(1)}" r="2.6" fill="${accent}" opacity=".9"/>
        <path d="M${(-w / 2 + 8).toFixed(1)} ${(h / 2 - 8).toFixed(1)}C${(-w / 2 + 18).toFixed(1)} ${(h / 2 - 12).toFixed(1)} ${(-w / 2 + 28).toFixed(1)} ${(h / 2 - 8).toFixed(1)} ${(-w / 2 + 38).toFixed(1)} ${(h / 2 - 11).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
        <text class="pouch-label-name" x="0" y="1.5" text-anchor="middle" font-size="${nameSize}" fill="${ink}">${text}</text>
        <text class="pouch-label-sub" x="0" y="${(h / 2 - 7.5).toFixed(1)}" text-anchor="middle" font-size="6" letter-spacing="1.4" fill="${accent}">SQUEEZE IT · 真空鲜封</text>
      </g>
      <g class="pouch-label-folds" clip-path="url(#${id}-clip)">${folds.join('')}</g>
      <g class="pouch-label-crinkle" clip-path="url(#${id}-clip)"></g>
    </g>
  </g>`;
}

/** 标签控制器：按压时标签跟着起皱、轻微抖动，并在按到的位置留下皱纹 */
export function pouchLabelController(root, filterId) {
  const label = root.querySelector('.pouch-label');
  const crinkle = label?.querySelector('.pouch-label-crinkle');
  const warp = root.querySelector(`#${filterId}-filter feDisplacementMap`);
  const state = { timer: null, count: 0 };
  const base = Number(warp?.getAttribute('scale')) || 3.4;
  if (!label || !crinkle) return { press() {}, reset() {} };
  const cx = Number(label.dataset.cx);
  const cy = Number(label.dataset.cy);
  const rot = Number(label.dataset.rot) || 0;
  const w = Number(label.dataset.w);
  const h = Number(label.dataset.h);
  const rad = (-rot * Math.PI) / 180;
  return {
    press(p, strength = 1) {
      const amt = Math.min(1, Math.max(0.35, strength));
      if (warp) {
        warp.setAttribute('scale', (base + 4.2 * amt).toFixed(1));
        clearTimeout(state.timer);
        state.timer = window.setTimeout(() => warp.setAttribute('scale', base.toFixed(1)), 240);
      }
      label.classList.remove('is-pressed');
      void label.getBoundingClientRect();
      label.classList.add('is-pressed');
      if (!p) return;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) > w / 2 + 8 || Math.abs(ly) > h / 2 + 8) return;
      const px = Math.max(-w / 2 + 7, Math.min(w / 2 - 7, lx));
      const py = Math.max(-h / 2 + 5, Math.min(h / 2 - 5, ly));
      const a = Math.random() * Math.PI * 2;
      const len = 6 + Math.random() * 9;
      const ex = px + Math.cos(a) * len;
      const ey = py + Math.sin(a) * len;
      const qx = (px + ex) / 2 - Math.sin(a) * 4.5;
      const qy = (py + ey) / 2 + Math.cos(a) * 4.5;
      const d = `M${px.toFixed(1)} ${py.toFixed(1)}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      const ns = 'http://www.w3.org/2000/svg';
      const mk = (cls, stroke, sw, tr) => {
        const el = document.createElementNS(ns, 'path');
        el.setAttribute('d', d);
        el.setAttribute('class', cls);
        el.setAttribute('fill', 'none');
        el.setAttribute('stroke', stroke);
        el.setAttribute('stroke-width', sw);
        el.setAttribute('stroke-linecap', 'round');
        el.setAttribute('transform', tr);
        crinkle.appendChild(el);
      };
      mk('pouch-label-crinkle-shade', 'rgba(90,58,24,.2)', '1.4', 'translate(.7 .8)');
      mk('pouch-label-crinkle-light', 'rgba(255,255,255,.78)', '1.2', 'translate(0 0)');
      state.count += 1;
      while (crinkle.childElementCount > 24) crinkle.removeChild(crinkle.firstElementChild);
    },
    reset() {
      clearTimeout(state.timer);
      crinkle.replaceChildren();
      label.classList.remove('is-pressed');
      if (warp) warp.setAttribute('scale', base.toFixed(1));
    },
  };
}

/** 缝隙折痕：顺着馅料之间的缝隙画出抽真空吸附褶皱（亮纹 + 暗槽） */
export function gapCreasesMarkup({ paths, light = 'rgba(255,255,255,.82)', shade = 'rgba(90,58,28,.16)', width = 1.8 }) {
  const out = [];
  paths.forEach((d) => {
    out.push(`<path d="${d}" stroke="${shade}" stroke-width="${(width + 1).toFixed(2)}" opacity=".62" transform="translate(1.2 1.1)"/>`);
  });
  paths.forEach((d) => {
    out.push(`<path d="${d}" stroke="${light}" stroke-width="${width.toFixed(2)}" opacity=".78"/>`);
  });
  return `<g class="pouch-crease pouch-gap-crease" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">${out.join('')}</g>`;
}

/** 袋身被捏压时动态起皱：和荧光/碳酸袋子的褶皱一样，按在哪就在哪留下弧形折痕 */
export function createVacuumWrinkleBag(root, { light = 'rgba(255,255,255,.82)', shade = 'rgba(90,58,28,.16)' } = {}) {
  const layer = root.querySelector('.vac-crease-layer');
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  if (!layer) return { press() {}, reset() {} };
  const staticCrease = root.querySelector('.pouch-gap-crease');
  const bagWrap = root.querySelector('.osm-wrap, .mint-wrap, .milk-wrap');
  return {
    press(p, dx = 0, dy = 0, drag = false) {
      if (!p) return;
      // 整只袋子跟着捏压一起颤抖形变
      if (bagWrap) {
        bagWrap.classList.remove('is-bag-jiggling');
        void bagWrap.getBoundingClientRect();
        bagWrap.classList.add('is-bag-jiggling');
      }
      // 袋面的褶皱跟着捏压一起晃动、拉伸变形
      if (staticCrease) {
        staticCrease.classList.remove('is-swaying');
        void staticCrease.getBoundingClientRect();
        staticCrease.classList.add('is-swaying');
      }
      layer.classList.remove('is-twitching');
      void layer.getBoundingClientRect();
      layer.classList.add('is-twitching');
      while (layer.childElementCount > 70) layer.firstElementChild.remove();
      const cx = clamp(p.x, 44, 356);
      const cy = clamp(p.y, 56, 316);
      const mag = Math.hypot(dx, dy);
      const push = mag > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
      const base = push + Math.PI / 2 + (Math.random() - 0.5) * 0.9;
      const folds = drag ? 2 : 3;
      for (let i = 0; i < folds; i += 1) {
        const a = base + (Math.random() - 0.5) * 1.6;
        const len = (drag ? 15 + Math.random() * 19 : 21 + Math.random() * 25) * (i === 0 ? 1 : 0.7);
        const bend = (0.2 + Math.random() * 0.24) * (Math.random() < 0.5 ? -1 : 1);
        const side = (Math.random() - 0.5) * 18;
        const ox = cx - Math.sin(a) * side;
        const oy = cy + Math.cos(a) * side;
        const mx = ox + Math.cos(a) * len * 0.5 - Math.sin(a) * len * bend;
        const my = oy + Math.sin(a) * len * 0.5 + Math.cos(a) * len * bend;
        const ex = ox + Math.cos(a) * len;
        const ey = oy + Math.sin(a) * len;
        const d = `M${ox.toFixed(1)} ${oy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
        const crease = document.createElementNS(NS, 'path');
        crease.setAttribute('d', d);
        crease.setAttribute('class', 'vac-wrinkle vac-wrinkle-shade');
        crease.setAttribute('stroke', shade);
        layer.appendChild(crease);
        const gloss = document.createElementNS(NS, 'path');
        gloss.setAttribute('d', d);
        gloss.setAttribute('pathLength', '1');
        gloss.setAttribute('class', 'vac-wrinkle');
        gloss.setAttribute('stroke', light);
        layer.appendChild(gloss);
      }
    },
    reset() {
      layer.replaceChildren();
      layer.classList.remove('is-twitching');
      if (staticCrease) staticCrease.classList.remove('is-swaying');
      if (bagWrap) bagWrap.classList.remove('is-bag-jiggling');
    },
  };
}
