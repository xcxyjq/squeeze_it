// 慢回弹表面：柔和的凹坑 / 鼓包 + 随力度和方向变化的浅褶皱
// dent.angle 是按压 / 拖动的方向，dent.force 是力度（0~1），dent.outward 为 true 时是向外拉扯出的鼓包。
// 所有元素都用柔焦渐变和低透明度叠加，配合 CSS 模糊，看起来像真实软胶被按出的自然凹痕，而不是生硬描边。
const SVG_NS = 'http://www.w3.org/2000/svg';
const FOLD_COUNT = 4;

export function createSlowSurface({ fill, rim = '#FFF8E8', fold = '#8C521D', aspect = 0.78 }) {
  function createDent() {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'slow-dent');

    const shade = document.createElementNS(SVG_NS, 'ellipse');
    shade.setAttribute('class', 'slow-dent-shade');

    const rimEl = document.createElementNS(SVG_NS, 'ellipse');
    rimEl.setAttribute('class', 'slow-dent-rim');

    const foldsEl = document.createElementNS(SVG_NS, 'g');
    foldsEl.setAttribute('class', 'slow-folds');
    const paths = [];
    for (let i = 0; i < FOLD_COUNT; i += 1) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      foldsEl.appendChild(p);
      paths.push(p);
    }

    g.appendChild(shade);
    g.appendChild(rimEl);
    g.appendChild(foldsEl);
    return { el: g, shade, rim: rimEl, foldsEl, paths };
  }

  function applyDent(dent, depth) {
    const force = Math.min(1, Math.max(0.2, dent.force || 0.55));
    const angleDeg = ((dent.angle ?? -Math.PI / 2) * 180) / Math.PI;
    const outward = Boolean(dent.outward);
    // 深度占目标深度的比例：长出时由 0 → 1，回弹时由 1 → 0，两端都是平滑曲线
    const target = Math.max(0.4, dent.target || 0.8);
    const ratio = Math.min(1, Math.max(0, depth / target));
    const alpha = Math.min(1, depth * 1.5);

    const k = 0.58 + 0.42 * ratio;
    const stretch = 1 + 0.24 * force;
    const pinch = 1 - 0.09 * force;
    const rx = Math.max(1, dent.r * k * stretch);
    const ry = Math.max(1, dent.r * aspect * k * pinch);
    const { shade, rim: rimEl, foldsEl, paths } = dent.refs;
    const rot = `rotate(${angleDeg.toFixed(2)} ${dent.x.toFixed(1)} ${dent.y.toFixed(1)})`;

    if (outward) {
      // 向外拉扯出来的鼓包：迎着光的一侧泛白高光，背光一侧压一点淡淡的影子
      shade.setAttribute('fill', rim);
      shade.setAttribute('cx', (dent.x - rx * 0.16).toFixed(1));
      shade.setAttribute('cy', (dent.y - ry * 0.18).toFixed(1));
      shade.setAttribute('rx', (rx * 1.02).toFixed(1));
      shade.setAttribute('ry', (ry * 1.02).toFixed(1));
      shade.setAttribute('transform', rot);
      shade.setAttribute('opacity', (0.62 * alpha).toFixed(3));

      rimEl.setAttribute('fill', fill);
      rimEl.setAttribute('cx', (dent.x + rx * 0.12).toFixed(1));
      rimEl.setAttribute('cy', (dent.y + ry * 0.16).toFixed(1));
      rimEl.setAttribute('rx', (rx * 0.98).toFixed(1));
      rimEl.setAttribute('ry', (ry * 0.98).toFixed(1));
      rimEl.setAttribute('transform', rot);
      rimEl.setAttribute('opacity', (0.85 * alpha).toFixed(3));

      foldsEl.setAttribute('transform', `translate(${dent.x.toFixed(1)} ${dent.y.toFixed(1)}) rotate(${angleDeg.toFixed(2)})`);
      foldsEl.setAttribute('stroke', rim);
      const bulge = 1.0 + 0.22 * force;
      const d = [
        `M${(-rx * 0.62).toFixed(1)} ${(-ry * 0.56).toFixed(1)}Q0 ${(-ry * bulge).toFixed(1)} ${(rx * 0.62).toFixed(1)} ${(-ry * 0.56).toFixed(1)}`,
        `M${(-rx * 0.72).toFixed(1)} ${(ry * 0.4).toFixed(1)}Q0 ${(ry * 0.92).toFixed(1)} ${(rx * 0.72).toFixed(1)} ${(ry * 0.4).toFixed(1)}`,
        `M${(-rx * 0.2).toFixed(1)} ${(-ry * 0.34).toFixed(1)}Q${(rx * 0.34).toFixed(1)} ${(-ry * 0.1).toFixed(1)} ${(rx * 0.2).toFixed(1)} ${(ry * 0.26).toFixed(1)}`,
        `M${(-rx * 0.86).toFixed(1)} 0Q${(-rx * (bulge + 0.08)).toFixed(1)} ${(ry * 0.2).toFixed(1)} ${(-rx * 0.8).toFixed(1)} ${(ry * 0.56).toFixed(1)}`,
      ];
      paths.forEach((p, i) => {
        p.setAttribute('d', d[i]);
        p.setAttribute('stroke-width', (1.1 + 1.7 * force).toFixed(2));
        p.setAttribute('opacity', (alpha * (0.2 + 0.2 * force) * (i === 2 ? 0.8 : 1)).toFixed(3));
      });
    } else {
      // 向内捏出的凹坑：中心柔和的暗部，背光的内壁带一点反光，边缘几道浅浅的褶
      shade.setAttribute('fill', fill);
      shade.setAttribute('cx', dent.x.toFixed(1));
      shade.setAttribute('cy', dent.y.toFixed(1));
      shade.setAttribute('rx', rx.toFixed(1));
      shade.setAttribute('ry', ry.toFixed(1));
      shade.setAttribute('transform', rot);
      shade.setAttribute('opacity', (0.92 * alpha).toFixed(3));

      rimEl.setAttribute('fill', rim);
      rimEl.setAttribute('cx', (dent.x + rx * 0.1).toFixed(1));
      rimEl.setAttribute('cy', (dent.y + ry * 0.14).toFixed(1));
      rimEl.setAttribute('rx', (rx * 0.82).toFixed(1));
      rimEl.setAttribute('ry', (ry * 0.78).toFixed(1));
      rimEl.setAttribute('transform', rot);
      rimEl.setAttribute('opacity', (0.3 * alpha).toFixed(3));

      foldsEl.setAttribute('transform', `translate(${dent.x.toFixed(1)} ${dent.y.toFixed(1)}) rotate(${angleDeg.toFixed(2)})`);
      foldsEl.setAttribute('stroke', fold);
      const bulge = 1.0 + 0.24 * force;
      const d = [
        `M${(-rx * 0.84).toFixed(1)} ${(-ry * 0.42).toFixed(1)}Q${(-rx * bulge).toFixed(1)} 0 ${(-rx * 0.84).toFixed(1)} ${(ry * 0.42).toFixed(1)}`,
        `M${(rx * 0.84).toFixed(1)} ${(-ry * 0.42).toFixed(1)}Q${(rx * bulge).toFixed(1)} 0 ${(rx * 0.84).toFixed(1)} ${(ry * 0.42).toFixed(1)}`,
        `M${(-rx * 0.46).toFixed(1)} ${(-ry * 0.84).toFixed(1)}Q0 ${(-ry * bulge).toFixed(1)} ${(rx * 0.46).toFixed(1)} ${(-ry * 0.84).toFixed(1)}`,
        `M${(-rx * 0.46).toFixed(1)} ${(ry * 0.84).toFixed(1)}Q0 ${(ry * bulge).toFixed(1)} ${(rx * 0.46).toFixed(1)} ${(ry * 0.84).toFixed(1)}`,
      ];
      paths.forEach((p, i) => {
        p.setAttribute('d', d[i]);
        p.setAttribute('stroke-width', (1.2 + 1.9 * force).toFixed(2));
        p.setAttribute('opacity', (alpha * (0.26 + 0.2 * force) * (i === 0 || i === 1 ? 1 : 0.72)).toFixed(3));
      });
    }

    dent.refs.el.setAttribute('opacity', '1');
  }

  return { createDent, applyDent };
}
