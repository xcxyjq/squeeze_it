// 化学水袋捏捏（碳酸气泡 / 荧光捏捏共用）
// 饺子形状的透明袋子里装着调色水，水里随机泡着 4~6 块裹蜡脆皮块（星星、月亮、蝴蝶、小花）。
// 袋子底部是一整段饱满的圆弧，没有尖尖的下摆。
// 捏碎脆皮块后，里面的粉末和水混合反应：碳酸款冒泡膨胀，荧光款亮起蓝光。
import { nextUid, svgPoint, jaggedPath, capturePointer, clamp, rand, randInt, pick, smoothClosedPath } from '../utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CRIMP_PATH = 'M88 99H312';
const WATER_Y = 134;
const INFLATE_SINK = 176;
const INFLATE_SPREAD = 0.55;
const INFLATE_BELLY = 150;
const INFLATE_LIFT = 42;
const BUBBLE_SINK = 120;

/** 袋子轮廓：顶部平直封口、两侧微微外鼓、底部是一整段饱满的圆弧 */
function bagPathAt(level = 0) {
  const side = 48 * level;
  const belly = INFLATE_BELLY * level;
  const lx = 42 - side;
  const rx = 358 + side;
  const arcRx = 158 + side;
  const arcRy = 110 + belly;
  return `M94 90C68 90 46 103 46 126C46 164 ${lx.toFixed(1)} 206 ${lx.toFixed(1)} 248A${arcRx.toFixed(1)} ${arcRy.toFixed(1)} 0 0 0 ${rx.toFixed(1)} 248C${rx.toFixed(1)} 206 354 164 354 126C354 103 332 90 306 90Z`;
}
const BAG_PATH = bagPathAt(0);

/** 液体部分单独成一条路径（从液面往下），这样袋子膨胀时液体可以跟着弧形袋壁一起变大，又不用每帧重算裁剪 */
const WATER_DROP = 56;

// 把袋壁右下方的三次贝塞尔曲线在液面高度处切开，返回切点与剩下半段曲线的控制点
function splitSideAtY(p0, p1, p2, p3, targetY) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i += 1) {
    const t = (lo + hi) / 2;
    const mt = 1 - t;
    const y = mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y;
    if (y < targetY) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  const mt = 1 - t;
  const pt = (a, b, c, d) => mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
  const lerp = (a, b) => a + (b - a) * t;
  const l1 = { x: lerp(p0.x, p1.x), y: lerp(p0.y, p1.y) };
  const l2 = { x: lerp(p1.x, p2.x), y: lerp(p1.y, p2.y) };
  const l3 = { x: lerp(p2.x, p3.x), y: lerp(p2.y, p3.y) };
  const m1 = { x: lerp(l1.x, l2.x), y: lerp(l1.y, l2.y) };
  const m2 = { x: lerp(l2.x, l3.x), y: lerp(l2.y, l3.y) };
  const q = { x: lerp(m1.x, m2.x), y: lerp(m1.y, m2.y) };
  return {
    x: pt(p0.x, p1.x, p2.x, p3.x),
    y: pt(p0.y, p1.y, p2.y, p3.y),
    c1: m2,
    c2: l3,
    end: p3,
  };
}

function liquidPathAt(level = 0) {
  const side = 48 * level;
  const belly = INFLATE_BELLY * level;
  const lx = 42 - side;
  const rx = 358 + side;
  const arcRx = 158 + side;
  const arcRy = 110 + belly;
  const waterY = WATER_Y + WATER_DROP * level;
  // 按袋子本身膨胀后的下侧轮廓切出液体：液面下降后，液体仍然严丝合缝地充满袋子下半部
  const right = splitSideAtY(
    { x: 354, y: 126 },
    { x: 354, y: 164 },
    { x: rx, y: 206 },
    { x: rx, y: 248 },
    waterY,
  );
  const leftX = 400 - right.x;
  return `M${leftX.toFixed(1)} ${waterY.toFixed(1)}L${right.x.toFixed(1)} ${waterY.toFixed(1)}C${right.c1.x.toFixed(1)} ${right.c1.y.toFixed(1)} ${right.c2.x.toFixed(1)} ${right.c2.y.toFixed(1)} ${right.end.x.toFixed(1)} ${right.end.y.toFixed(1)}A${arcRx.toFixed(1)} ${arcRy.toFixed(1)} 0 0 1 ${lx.toFixed(1)} 248C${(400 - right.c2.x).toFixed(1)} ${right.c2.y.toFixed(1)} ${(400 - right.c1.x).toFixed(1)} ${right.c1.y.toFixed(1)} ${leftX.toFixed(1)} ${waterY.toFixed(1)}Z`;
}
const LIQUID_PATH = liquidPathAt(0);

// 脆皮块的形状、大小和配色：淡蓝星星、淡黄月亮、淡粉蝴蝶、淡紫花朵
const SHAPE_META = {
  // ex / ey 是形状相对 size 的真实半宽、半高，用来确保整块连同描边都留在袋子里
  star: { size: 46, fill: '#D6E8FF', tint: '#9EC8FA', spread: 0.95, spacing: 0.95, margin: 0.8, ex: 1.05, ey: 1.05 },
  moon: { size: 54, fill: '#FFF3BF', tint: '#EFD07A', spread: 1.06, spacing: 1.04, margin: 0.92, ex: 0.98, ey: 1.04 },
  butterfly: { size: 48, fill: '#FFD7E6', tint: '#F0A3C4', spread: 1.72, spacing: 1.46, margin: 1.22, ex: 1.76, ey: 1.22 },
  flower: { size: 52, fill: '#E6D9FF', tint: '#B9A1EE', spread: 1.0, spacing: 1.0, margin: 0.84, ex: 1.04, ey: 1.04 },
};
const SHAPE_ORDER = ['star', 'moon', 'butterfly', 'flower'];
const SURFACE_TOP = 124;
const SURFACE_BOTTOM = 140;

function organicBlobPath(cx, cy, rx, ry) {
  const n = 14;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const wobble = 1 + Math.sin(i * 2.3 + 1.7) * 0.09 + (i % 2 === 0 ? 0.04 : -0.03);
    pts.push({ x: cx + Math.cos(a) * rx * wobble, y: cy + Math.sin(a) * ry * wobble });
  }
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const start = mid(pts[n - 1], pts[0]);
  let d = `M${start.x.toFixed(1)} ${start.y.toFixed(1)}`;
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    const m = mid(p, q);
    d += ` Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

/** 圆角胖星星：穿过 10 个采样点的平滑闭合曲线，每个星角都是圆弧，没有一个尖点 */
function starPath(r) {
  const pts = [];
  const tips = 5;
  for (let i = 0; i < tips * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.8;
    const a = (Math.PI * 2 * i) / (tips * 2) - Math.PI / 2;
    pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
  }
  return smoothClosedPath(pts, 0.5);
}

/** 圆润胖月亮：外圆大弧 + 内圆凹弧在两端顺滑相接，月牙两角是圆弧而不是尖角 */
function moonPath(r) {
  // 参考手绘轮廓：外弧占绝大部分面积，内凹是一条宽而深的圆弧，两个收口都钝圆。
  const x = r * 0.92;
  const y = r * 0.98;
  const inner = r * 0.62;
  return `M${(-x * 0.12).toFixed(1)} ${(-y).toFixed(1)}
    C${(x * 0.48).toFixed(1)} ${(-y * 1.02).toFixed(1)} ${(x * 0.9).toFixed(1)} ${(-y * 0.72).toFixed(1)} ${x.toFixed(1)} ${(-y * 0.08).toFixed(1)}
    C${(x * 1.02).toFixed(1)} ${(y * 0.5).toFixed(1)} ${(x * 0.58).toFixed(1)} ${(y * 0.94).toFixed(1)} ${(-x * 0.1).toFixed(1)} ${y.toFixed(1)}
    C${(-x * 0.52).toFixed(1)} ${(y * 1.01).toFixed(1)} ${(-x * 0.93).toFixed(1)} ${(y * 0.72).toFixed(1)} ${(-x * 0.82).toFixed(1)} ${(y * 0.48).toFixed(1)}
    C${(-x * 0.74).toFixed(1)} ${(y * 0.31).toFixed(1)} ${(-inner * 0.42).toFixed(1)} ${(y * 0.12).toFixed(1)} ${(-inner * 0.36).toFixed(1)} 0
    C${(-inner * 0.3).toFixed(1)} ${(-y * 0.15).toFixed(1)} ${(-x * 0.74).toFixed(1)} ${(-y * 0.32).toFixed(1)} ${(-x * 0.82).toFixed(1)} ${(-y * 0.5).toFixed(1)}
    C${(-x * 0.94).toFixed(1)} ${(-y * 0.72).toFixed(1)} ${(-x * 0.56).toFixed(1)} ${(-y * 0.98).toFixed(1)} ${(-x * 0.12).toFixed(1)} ${(-y).toFixed(1)}Z`;
}

/** 圆润不规则碎屑：像裹蜡脆皮掉下的蜡屑，边缘全部是弧线 */
function pebblePath(cx, cy, r, seed = 0) {
  const n = 6;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n + seed * 0.7;
    const k = 0.82 + Math.sin(i * 1.9 + seed * 1.3) * 0.16;
    pts.push({ x: cx + Math.cos(a) * r * k, y: cy + Math.sin(a) * r * k });
  }
  return smoothClosedPath(pts, 0.5);
}

/** 胖乎乎的六瓣小花：波瓣又宽又圆，瓣与瓣之间凹得更浅，整朵花胖成一个圆润的小云朵 */
function flowerPath(r) {
  const pts = [];
  const n = 72;
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const petal = 0.5 + 0.5 * Math.cos(6 * (a + Math.PI / 2));
    const radius = r * (0.77 + 0.23 * Math.pow(petal, 0.4));
    pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
  }
  return smoothClosedPath(pts, 0.5);
}

function blockShapeMarkup(shape, r, fill, tint) {
  const stroke = tint;
  if (shape === 'star') {
    const d = starPath(r);
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${(-r * 0.34).toFixed(1)} ${(-r * 0.36).toFixed(1)}C${(-r * 0.12).toFixed(1)} ${(-r * 0.58).toFixed(1)} ${(r * 0.16).toFixed(1)} ${(-r * 0.6).toFixed(1)} ${(r * 0.34).toFixed(1)} ${(-r * 0.38).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
  }
  if (shape === 'moon') {
    const d = moonPath(r);
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${(r * 0.3).toFixed(1)} ${(-r * 0.42).toFixed(1)} C${(r * 0.56).toFixed(1)} ${(-r * 0.34).toFixed(1)} ${(r * 0.7).toFixed(1)} ${(-r * 0.12).toFixed(1)} ${(r * 0.74).toFixed(1)} ${(r * 0.12).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity=".62"/>`;
  }
  if (shape === 'butterfly') {
    // 胖蝴蝶：四片翅膀又宽又圆，上翅更大更饱满，整只蝴蝶横向再胖一圈
    const d = `M0 -${(r * 0.1).toFixed(1)}
      C-${(r * 0.26).toFixed(1)} -${(r * 0.36).toFixed(1)} -${(r * 0.7).toFixed(1)} -${(r * 1.12).toFixed(1)} -${(r * 1.36).toFixed(1)} -${(r * 0.93).toFixed(1)}
      C-${(r * 1.7).toFixed(1)} -${(r * 0.76).toFixed(1)} -${(r * 1.66).toFixed(1)} -${(r * 0.14).toFixed(1)} -${(r * 1.22).toFixed(1)} 0
      C-${(r * 0.94).toFixed(1)} ${(r * 0.1).toFixed(1)} -${(r * 0.66).toFixed(1)} ${(r * 0.1).toFixed(1)} -${(r * 0.64).toFixed(1)} ${(r * 0.14).toFixed(1)}
      C-${(r * 0.98).toFixed(1)} ${(r * 0.23).toFixed(1)} -${(r * 1.36).toFixed(1)} ${(r * 0.5).toFixed(1)} -${(r * 1.22).toFixed(1)} ${(r * 0.85).toFixed(1)}
      C-${(r * 1.08).toFixed(1)} ${(r * 1.16).toFixed(1)} -${(r * 0.56).toFixed(1)} ${(r * 1.16).toFixed(1)} -${(r * 0.3).toFixed(1)} ${(r * 0.9).toFixed(1)}
      C-${(r * 0.16).toFixed(1)} ${(r * 0.76).toFixed(1)} -${(r * 0.06).toFixed(1)} ${(r * 0.62).toFixed(1)} 0 ${(r * 0.72).toFixed(1)}
      C${(r * 0.06).toFixed(1)} ${(r * 0.62).toFixed(1)} ${(r * 0.16).toFixed(1)} ${(r * 0.76).toFixed(1)} ${(r * 0.3).toFixed(1)} ${(r * 0.9).toFixed(1)}
      C${(r * 0.56).toFixed(1)} ${(r * 1.16).toFixed(1)} ${(r * 1.08).toFixed(1)} ${(r * 1.16).toFixed(1)} ${(r * 1.22).toFixed(1)} ${(r * 0.85).toFixed(1)}
      C${(r * 1.36).toFixed(1)} ${(r * 0.5).toFixed(1)} ${(r * 0.98).toFixed(1)} ${(r * 0.23).toFixed(1)} ${(r * 0.64).toFixed(1)} ${(r * 0.14).toFixed(1)}
      C${(r * 0.66).toFixed(1)} ${(r * 0.1).toFixed(1)} ${(r * 0.94).toFixed(1)} ${(r * 0.1).toFixed(1)} ${(r * 1.22).toFixed(1)} 0
      C${(r * 1.66).toFixed(1)} -${(r * 0.14).toFixed(1)} ${(r * 1.7).toFixed(1)} -${(r * 0.76).toFixed(1)} ${(r * 1.36).toFixed(1)} -${(r * 0.93).toFixed(1)}
      C${(r * 0.7).toFixed(1)} -${(r * 1.12).toFixed(1)} ${(r * 0.26).toFixed(1)} -${(r * 0.36).toFixed(1)} 0 -${(r * 0.1).toFixed(1)}Z`;
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round"/><path d="M0 -${(r * 0.4).toFixed(1)}C${(r * 0.14).toFixed(1)} -${(r * 0.12).toFixed(1)} ${(r * 0.14).toFixed(1)} ${(r * 0.22).toFixed(1)} 0 ${(r * 0.5).toFixed(1)}C-${(r * 0.14).toFixed(1)} ${(r * 0.22).toFixed(1)} -${(r * 0.14).toFixed(1)} -${(r * 0.12).toFixed(1)} 0 -${(r * 0.4).toFixed(1)}Z" fill="${tint}" opacity=".8"/>`;
  }
  const d = flowerPath(r);
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/><circle r="${(r * 0.25).toFixed(1)}" fill="${tint}" opacity=".9"/><circle r="${(r * 0.11).toFixed(1)}" fill="#FFFFFF" opacity=".55"/>`;
}

/** 袋内安全区域：水位线以下、左右袋壁以内、底部按袋底圆弧收拢 */
function insideSafeBag(x, y) {
  if (y < 128) return false;
  if (y <= 248) return x >= 54 && x <= 346;
  const dx = (x - 200) / 148;
  const dy = (y - 248) / 102;
  return dx * dx + dy * dy <= 1;
}

/** 气泡整颗（含描边与漂浮后的位置）都要落在袋子轮廓内，避免被袋子裁剪截断 */
function bubblePointInside(px, py, pad, level = 0) {
  const sink = BUBBLE_SINK * level;
  const visualY = py + sink;
  const side = 48 * level;
  const arcRx = 158 + side;
  const arcRy = 110 + INFLATE_BELLY * level;
  if (visualY < 96 + pad || visualY > 248 + arcRy - pad) return false;
  if (visualY <= 248) {
    const edge = visualY < 130 ? 58 : 46;
    return px >= edge - side + pad && px <= 400 - edge + side - pad;
  }
  const dx = (px - 200) / (arcRx - pad);
  const dy = (visualY - 248) / (arcRy - pad);
  return dx * dx + dy * dy <= 1;
}

function clampBubblePoint(x, y, r, drift = 0, rise = 0, level = 0) {
  const pad = r * 1.32 + 1.5;
  const sink = BUBBLE_SINK * level;
  const fits = (px, py) => bubblePointInside(px, py, pad, level) && bubblePointInside(px + drift, py + rise, pad, level);
  const side = 48 * level;
  const px = clamp(x, 52 - side, 348 + side);
  const minY = 104 - sink;
  const maxY = 356 + (INFLATE_BELLY - BUBBLE_SINK) * level;
  const py = clamp(y, minY, maxY);
  if (fits(px, py)) return { x: px, y: py };
  const centerY = 248 - sink;
  for (let k = 1; k > 0; k -= 0.035) {
    const tx = 200 + (px - 200) * k;
    const ty = centerY + (py - centerY) * k;
    if (fits(tx, ty)) return { x: tx, y: ty };
  }
  return { x: 200, y: centerY };
}

/** 整块脆皮块的包围盒（含旋转余量）完全落在袋内，避免被袋子截断 */
function blockFits(x, y, halfW, halfH) {
  return insideSafeBag(x - halfW, y - halfH)
    && insideSafeBag(x + halfW, y - halfH)
    && insideSafeBag(x - halfW, y + halfH)
    && insideSafeBag(x + halfW, y + halfH)
    && insideSafeBag(x, y - halfH)
    && insideSafeBag(x, y + halfH)
    && insideSafeBag(x - halfW, y)
    && insideSafeBag(x + halfW, y);
}

/** 每一袋随机放 4~6 块脆皮块，形状、大小、位置、角度都随机，尽量分散、少重叠 */
function circleOverlapArea(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a = r1 * r1 * Math.acos(clamp((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1));
  const b = r2 * r2 * Math.acos(clamp((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1));
  const c = 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
  return a + b - c;
}

/** 每一袋随机放 4~6 块脆皮块，形状、大小、位置、角度都随机；任意两块的重叠面积都不超过小块面积的三分之一 */
function dealBlocks() {
  const count = randInt(4, 6);
  const baseShapes = SHAPE_ORDER.slice();
  for (let i = baseShapes.length - 1; i > 0; i -= 1) {
    const j = randInt(0, i);
    [baseShapes[i], baseShapes[j]] = [baseShapes[j], baseShapes[i]];
  }
  const shapes = baseShapes.slice();
  while (shapes.length < count) shapes.push(pick(SHAPE_ORDER));

  for (let attempt = 0; attempt < 36; attempt += 1) {
    const shrink = Math.pow(0.94, attempt);
    // 块数多的时候整体稍微缩小一点，给每块之间留出空隙
    const sizeScale = (count >= 6 ? 0.74 : count === 5 ? 0.82 : 1) * shrink;
    const layout = [];
    let failed = false;
    for (const shape of shapes.slice(0, count)) {
      const meta = SHAPE_META[shape];
      const size = meta.size * sizeScale * rand(0.92, 1.04);
      const extent = size * meta.spread;
      const spacing = size * meta.spacing;
      const rot = rand(-16, 16);
      const rad = (Math.abs(rot) * Math.PI) / 180;
      const exX = size * meta.ex;
      const exY = size * meta.ey;
      const halfW = exX * Math.cos(rad) + exY * Math.sin(rad) + 4;
      const halfH = exX * Math.sin(rad) + exY * Math.cos(rad) + 4;
      const radius = Math.sqrt(meta.ex * meta.ey) * size;
      const minX = 54 + halfW;
      const maxX = 346 - halfW;
      const minY = 128 + halfH;
      const maxY = 342 - halfH;
      const overlapOK = (x, y) => layout.every((other) => {
        const d = Math.hypot(other.x - x, other.y - y);
        const maxOverlap = Math.PI * Math.min(other.radius, radius) ** 2 / 3;
        return circleOverlapArea(other.radius, radius, d) <= maxOverlap;
      });
      const validAt = (x, y) => blockFits(x, y, halfW, halfH) && overlapOK(x, y);
      const scoreAt = (x, y) => {
        let minGap = Infinity;
        layout.forEach((other) => {
          const gap = Math.hypot(other.x - x, other.y - y) / Math.max(1, other.spacing + spacing);
          if (gap < minGap) minGap = gap;
        });
        return minGap;
      };
      let bestSpot = null;
      let bestScore = -Infinity;
      if (minX <= maxX && minY <= maxY) {
        for (let n = 0; n < 2000; n += 1) {
          const x = rand(minX, maxX);
          const y = rand(minY, maxY);
          if (!validAt(x, y)) continue;
          const score = scoreAt(x, y);
          if (score > bestScore) {
            bestScore = score;
            bestSpot = { x, y };
          }
          if (score >= 1.02) break;
        }
      }
      if (!bestSpot) {
        // 兜底：网格扫描整个安全区域，只接受不超重叠上限的位置
        for (let gy = minY; gy <= maxY; gy += 5) {
          for (let gx = minX; gx <= maxX; gx += 5) {
            if (!validAt(gx, gy)) continue;
            const score = scoreAt(gx, gy);
            if (score > bestScore) {
              bestScore = score;
              bestSpot = { x: gx, y: gy };
            }
          }
        }
      }
      if (!bestSpot) {
        failed = true;
        break;
      }
      layout.push({
        shape,
        size,
        extent,
        spacing,
        x: bestSpot.x,
        y: bestSpot.y,
        rot,
        halfW,
        halfH,
        radius,
        fill: meta.fill,
        tint: meta.tint,
      });
    }
    if (!failed) {
      return layout.map((item, index) => ({ ...item, baseX: item.x, baseY: item.y, index, hits: 0, broken: false }));
    }
  }
  return [];
}

function buildBlocksMarkup(blocks) {
  return blocks
    .map((b) => {
      const hx = b.shape === 'moon' ? b.size * 0.38 : -b.size * 0.26;
      const hy = b.shape === 'moon' ? -b.size * 0.26 : -b.size * 0.3;
      return `
        <g class="chem-block" data-block="${b.index}">
          <g class="chem-block-inner">
            <g transform="translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(1)})">
              <ellipse cx="3" cy="${(b.size * 0.46).toFixed(1)}" rx="${(b.size * (b.shape === 'butterfly' ? 1.18 : 0.86)).toFixed(1)}" ry="${(b.size * 0.4).toFixed(1)}" fill="#2A1230" opacity=".14"/>
              ${blockShapeMarkup(b.shape, b.size, b.fill, b.tint)}
              <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="${(b.size * 0.2).toFixed(1)}" ry="${(b.size * 0.1).toFixed(1)}" transform="rotate(-28 ${hx.toFixed(1)} ${hy.toFixed(1)})" fill="#FFFFFF" opacity=".68"/>
              <g class="chem-block-cracks"></g>
            </g>
          </g>
        </g>`;
    })
    .join('');
}

export function mountChemPouch(root, ctx, cfg) {
  const uid = nextUid(cfg.prefix);
  const sceneClass = `${cfg.prefix}-scene`;
  let blocks = dealBlocks();
  let blocksMarkup = buildBlocksMarkup(blocks);

  root.innerHTML = `
    <div class="toy-scene chem-scene ${sceneClass}">
      <span class="toy-floor chem-floor" aria-hidden="true"></span>
      <div class="chem-wrap ${cfg.prefix}-wrap">
        <svg class="toy-svg chem-svg" viewBox="0 0 400 400" role="img" aria-label="${cfg.ariaLabel}">
          <defs>
            <linearGradient id="${uid}-liquid" x1="0" y1="0" x2=".35" y2="1">
              <stop offset="0" class="chem-stop-a"/>
              <stop offset=".55" class="chem-stop-b"/>
              <stop offset="1" class="chem-stop-c"/>
            </linearGradient>
            <radialGradient id="${uid}-aura" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="${cfg.glowColor || '#7CFFEA'}" stop-opacity=".85"/>
              <stop offset=".55" stop-color="${cfg.glowColor || '#7CFFEA'}" stop-opacity=".34"/>
              <stop offset="1" stop-color="${cfg.glowColor || '#7CFFEA'}" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${uid}-local-liquid" cx=".5" cy=".5" r=".5">
              <stop offset="0" class="chem-local-stop-a"/>
              <stop offset=".55" class="chem-local-stop-b"/>
              <stop offset="1" class="chem-local-stop-c"/>
            </radialGradient>
            <radialGradient id="${uid}-dent" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="#1B0E33" stop-opacity=".2"/>
              <stop offset=".55" stop-color="#1B0E33" stop-opacity=".08"/>
              <stop offset="1" stop-color="#1B0E33" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="${uid}-film" x1="0" y1="0" x2=".4" y2="1">
              <stop offset="0" stop-color="#FFFFFF" stop-opacity=".26"/>
              <stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/>
              <stop offset=".78" stop-color="#FFFFFF" stop-opacity="0"/>
              <stop offset="1" stop-color="#000000" stop-opacity=".08"/>
            </linearGradient>
            <clipPath id="${uid}-clip"><path d="${BAG_PATH}"/></clipPath>
            <clipPath id="${uid}-water"><path d="${BAG_PATH}"/><rect x="0" y="${WATER_Y}" width="400" height="276"/></clipPath>
          </defs>

          <circle class="chem-aura" cx="200" cy="226" r="196" fill="url(#${uid}-aura)"/>

          <g class="chem-bag">
            <path class="chem-bag-airbase" d="${BAG_PATH}" fill="#FFFFFF" opacity=".12"/>
            <path class="chem-bag-liquid" d="${LIQUID_PATH}" fill="url(#${uid}-liquid)"/>
            <g class="chem-liquid-surface">
              <line x1="62" y1="${WATER_Y}" x2="338" y2="${WATER_Y}" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
              <path class="chem-liquid-wave chem-sheen" d="M20 136C82 114 132 154 200 132C268 112 318 154 380 132L380 60L20 60Z" fill="#FFFFFF" opacity=".2"/>
              <path class="chem-liquid-wave chem-wave-2 chem-sheen" d="M20 184C86 206 138 164 204 184C270 204 324 166 380 186L380 236C320 216 270 250 204 230C138 210 86 248 20 228Z" fill="#FFFFFF" opacity=".1"/>
            </g>

            <g clip-path="url(#${uid}-clip)">
              <ellipse class="chem-sheen" cx="110" cy="176" rx="58" ry="20" transform="rotate(-28 110 176)" fill="#FFFFFF" opacity=".34"/>
              <ellipse class="chem-sheen" cx="92" cy="206" rx="10" ry="22" transform="rotate(-28 92 206)" fill="#FFFFFF" opacity=".26"/>

              <g class="chem-air">
                <ellipse class="chem-air-pocket" cx="200" cy="116" rx="146" ry="10" fill="#FFFFFF" opacity=".22"/>
              </g>
              <g class="chem-foam"></g>
              <g class="chem-crumbs"></g>
              <g class="chem-local-liquid-layer"></g>

              <g class="chem-blocks">${blocksMarkup}</g>
              <g class="chem-glow-flow"></g>
              <g class="chem-bubbles"></g>
              <ellipse class="chem-sheen" cx="286" cy="318" rx="42" ry="18" transform="rotate(-18 286 318)" fill="#FFFFFF" opacity=".2"/>
              <path class="chem-sheen" d="M110 312C116 332 136 344 160 348" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".26"/>

              <g class="chem-dents"></g>
              <g class="chem-wrinkles"></g>
            </g>

            <path class="chem-bag-film-sheen" d="${BAG_PATH}" fill="url(#${uid}-film)" pointer-events="none"/>
            <path d="${BAG_PATH}" fill="none" class="chem-bag-outline"/>

            <g class="chem-seal">
              <path d="${CRIMP_PATH}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="17" stroke-linecap="round"/>
              <path d="${CRIMP_PATH}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="15" stroke-linecap="round" stroke-dasharray="1.6 4.4"/>
              <path d="${CRIMP_PATH}" fill="none" stroke="rgba(40,20,60,.14)" stroke-width="15" stroke-linecap="round" stroke-dasharray="1.1 4.9" stroke-dashoffset="2.6"/>
              <path d="${CRIMP_PATH}" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
            </g>

            <g class="chem-glint" fill="none" stroke="#FFFFFF" stroke-linecap="round">
              <path d="M318 124C329 118 339 124 341 136" stroke-width="3.2" opacity=".46"/>
              <path d="M68 284C62 295 64 306 73 314" stroke-width="2.6" opacity=".36"/>
              <ellipse cx="112" cy="164" rx="44" ry="13" transform="rotate(-26 112 164)" fill="#FFFFFF" stroke="none" opacity=".2"/>
            </g>
          </g>

          <g class="chem-sparks" fill="${cfg.glowColor || '#7CFFEA'}"></g>
        </svg>
      </div>
    </div>
  `;

  const extra = ctx.setExtra(`
    <div class="extra-card chem-extra ${cfg.prefix}-extra">
      <span class="extra-dot"></span>
      <span class="chem-extra-label">${cfg.idleLabel}</span>
      <b class="chem-extra-num">${cfg.idleNum}</b>
    </div>
  `);

  const scene = root.querySelector('.chem-scene');
  const wrap = root.querySelector('.chem-wrap');
  const svg = root.querySelector('.chem-svg');
  const bagMorphAir = svg.querySelector('.chem-bag-airbase');
  const bagMorphLiquid = svg.querySelector('.chem-bag-liquid');
  const bagMorphFilm = svg.querySelector('.chem-bag-film-sheen');
  const bagMorphOutline = svg.querySelector('.chem-bag-outline');
  const bagMorphClip = svg.querySelector(`#${uid}-clip path`);
  const defsEl = svg.querySelector('defs');
  const bubblesLayer = root.querySelector('.chem-bubbles');
  const blocksLayer = root.querySelector('.chem-blocks');
  const foamLayer = root.querySelector('.chem-foam');
  const crumbsLayer = root.querySelector('.chem-crumbs');
  const sparksLayer = root.querySelector('.chem-sparks');
  const airLayer = root.querySelector('.chem-air');
  const glowFlowLayer = root.querySelector('.chem-glow-flow');
  const localLiquidLayer = root.querySelector('.chem-local-liquid-layer');
  const liquidSurface = root.querySelector('.chem-liquid-surface');
  const wrinklesLayer = root.querySelector('.chem-wrinkles');
  const dentsLayer = root.querySelector('.chem-dents');
  const extraLabel = extra.querySelector('.chem-extra-label');
  const extraNum = extra.querySelector('.chem-extra-num');
  let blockEls = blocks.map((b) => svg.querySelector(`.chem-block[data-block="${b.index}"]`));
  const FLASH_MS = 1800;
  let reacted = false;
  let flashActive = false;
  let flashTimer = null;
  let airLevel = 0;
  let bagShapeLevel = 0;
  let bagMorphTarget = 0;
  let bagMorphFrame = null;
  let bagMorphLast = 0;
  let bagMorphLastApply = 0;
  let lastClipLevel = 0;
  let lastBrokenOrigin = null;
  let dragging = null;
  let pressTimer = null;
  let localSeq = 0;
  let bubbleSeq = 0;
  const timers = new Set();

  function later(fn, ms) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function updateExtra() {
    const broken = blocks.filter((b) => b.broken).length;
    if (cfg.flash) {
      extraLabel.textContent = flashActive ? '亮了一下，正在褪色' : cfg.idleLabel;
      extraNum.textContent = flashActive ? `${broken}/${blocks.length} 块 · 蓝 → 淡紫` : `${broken}/${blocks.length} 块`;
      extra.classList.toggle('is-hot', flashActive);
      return;
    }
    if (reacted) {
      extraLabel.textContent = cfg.reactedLabel;
      extraNum.textContent = `${cfg.reactedNum} · ${broken}/${blocks.length} 块`;
    } else {
      extraLabel.textContent = cfg.idleLabel;
      extraNum.textContent = `${broken}/${blocks.length} 块`;
    }
    extra.classList.toggle('is-hot', reacted);
  }

  function addFoamAt(x, y, baseR) {
    if (foamLayer.childElementCount >= 90) return;
    const c = document.createElementNS(SVG_NS, 'circle');
    const r = clamp(baseR * rand(0.45, 0.78), 2.8, 8.5);
    c.setAttribute('cx', clamp(x, 76, 324).toFixed(1));
    c.setAttribute('cy', clamp(y, SURFACE_TOP - 2, SURFACE_BOTTOM + 12).toFixed(1));
    c.setAttribute('r', r.toFixed(1));
    c.setAttribute('class', 'chem-foam-dot');
    c.setAttribute('fill', 'rgba(255,255,255,.58)');
    c.setAttribute('stroke', 'rgba(255,255,255,.72)');
    c.setAttribute('stroke-width', '.9');
    c.style.animationDelay = `${rand(0, 1.2).toFixed(2)}s`;
    foamLayer.appendChild(c);
  }

  function createBubbles(count, origin = { x: 200, y: 320 }, { foam = true } = {}) {
    // 荧光款只发光、不冒泡
    if (cfg.flash) return;
    const ox = clamp(origin.x, 72, 328);
    const oy = clamp(origin.y, 164, 340);
    for (let i = 0; i < count; i += 1) {
      if (bubblesLayer.querySelectorAll('.chem-bubble').length >= 240) break;
      const c = document.createElementNS(SVG_NS, 'circle');
      const r = rand(4.2, 12.4);
      const rawX = clamp(ox + rand(-24, 24), 62, 338);
      const rawY = clamp(oy + rand(-16, 18), 110, 344);
      const surfaceY = clamp(rand(SURFACE_TOP, SURFACE_BOTTOM) + WATER_DROP * airLevel, 96, Math.max(98, rawY - 24));
      const rise = -(rawY - surfaceY);
      const drift = rand(-14, 14);
      const spot = clampBubblePoint(rawX, rawY, r, drift, rise);
      const x = spot.x;
      const y = spot.y;
      const delay = rand(0, 0.34);
      const dur = clamp(Math.abs(rise) / 46 + rand(0.55, 1.05), 1.15, 3.3);
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
      c.setAttribute('r', r.toFixed(1));
      c.setAttribute('class', 'chem-bubble');
      c.setAttribute('fill', 'rgba(255,255,255,.78)');
      c.setAttribute('stroke', '#FFFFFF');
      c.setAttribute('stroke-width', Math.max(1.2, r * 0.18).toFixed(1));
      c.setAttribute('stroke-opacity', '0.96');
      c.style.setProperty('--rise', `${rise.toFixed(0)}px`);
      c.style.setProperty('--drift', `${drift.toFixed(0)}px`);
      c.style.animationDuration = `${dur.toFixed(2)}s`;
      c.style.animationDelay = `${delay.toFixed(2)}s`;
      bubblesLayer.appendChild(c);

      const popAt = (dur + delay) * 1000 + 90;
      const willFoam = foam && Math.random() < 0.68;
      later(() => {
        c.remove();
        if (willFoam) addFoamAt(x + drift, surfaceY + rand(-4, 6), r);
      }, popAt);
    }
  }

  // 少量气泡会从捏碎处慢慢往上飘，升到液面附近后消失
  function spawnRisingBubble(origin) {
    const level = bagShapeLevel;
    const sink = BUBBLE_SINK * level;
    const side = 48 * level;
    const ox = clamp(origin.x, 72 - side, 328 + side);
    const oy = clamp(origin.y, 164 - sink, 338 + (INFLATE_BELLY - BUBBLE_SINK) * level);
    const rawX = clamp(ox + rand(-42, 42), 62 - side, 338 + side);
    const rawY = clamp(oy + rand(-28, 22), 146 - sink, 344 + (INFLATE_BELLY - BUBBLE_SINK) * level);
    // 上浮气泡要比袋内固定气泡更有存在感，像碳酸饮料里不断冒出的“大泡”。
    const r = rand(5.2, 12.8);
    const rise = -rand(52, Math.max(70, rawY - 118));
    const drift = rand(-18, 18);
    const spot = clampBubblePoint(rawX, rawY, r, drift, rise, level);
    const x = spot.x;
    const y = spot.y;
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'chem-bubble is-rise');
    g.style.setProperty('--rise', `${rise.toFixed(0)}px`);
    g.style.setProperty('--drift', `${drift.toFixed(0)}px`);
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', x.toFixed(1));
    c.setAttribute('cy', y.toFixed(1));
    c.setAttribute('r', r.toFixed(1));
    c.setAttribute('fill', 'rgba(255,255,255,.8)');
    c.setAttribute('stroke', '#FFFFFF');
    c.setAttribute('stroke-width', Math.max(1.1, r * 0.2).toFixed(1));
    c.setAttribute('stroke-opacity', '0.92');
    g.appendChild(c);
    const glint = document.createElementNS(SVG_NS, 'circle');
    glint.setAttribute('cx', (x - r * 0.3).toFixed(1));
    glint.setAttribute('cy', (y - r * 0.34).toFixed(1));
    glint.setAttribute('r', Math.max(1, r * 0.22).toFixed(1));
    glint.setAttribute('fill', '#FFFFFF');
    glint.setAttribute('opacity', '.9');
    g.appendChild(glint);
    const dur = rand(2.6, 4.4);
    const delay = rand(0.05, 1.1);
    g.style.animationDuration = `${dur.toFixed(2)}s`;
    g.style.animationDelay = `${delay.toFixed(2)}s`;
    bubblesLayer.appendChild(g);
    later(() => g.remove(), (dur + delay) * 1000 + 160);
  }

  function keepRisingBubbles() {
    if (!reacted || !cfg.inflate || !root.isConnected) return;
    const origin = lastBrokenOrigin || { x: 200, y: 300 };
    const rising = bubblesLayer.querySelectorAll('.chem-bubble.is-rise').length;
    if (rising < 32) {
      const n = randInt(2, 4);
      for (let i = 0; i < n; i += 1) spawnRisingBubble(origin);
    }
    later(keepRisingBubbles, randInt(420, 680));
  }

  // 碳酸款：捏碎的位置冒出一大堆白色气泡，大多数停在原地可继续按破，少量慢慢上升
  function createSteadyBubbles(origin, count = 40) {
    const level = bagShapeLevel;
    const sink = BUBBLE_SINK * level;
    const side = 48 * level;
    const ox = clamp(origin.x, 72 - side, 328 + side);
    // 气泡图层会随袋内脆皮块整体下沉，生成时先把坐标换算回图层本地坐标
    const localSinkMax = 344 + (INFLATE_BELLY - BUBBLE_SINK) * level;
    const oy = clamp(origin.y - sink, 150 - sink, localSinkMax);
    const existing = bubblesLayer.querySelectorAll('.chem-bubble').length;
    const total = Math.min(count, Math.max(0, 220 - existing));
    const frag = document.createDocumentFragment();
    let made = 0;
    for (let i = 0; i < total; i += 1) {
      if (i % 5 === 0) { spawnRisingBubble({ x: ox + rand(-22, 22), y: oy + rand(-18, 18) }); continue; }
      const a = rand(0, Math.PI * 2);
      // 气泡密密地挤在捏碎点周围，不往上飘；少数散得远一点，铺满被捏的区域
      // 固定气泡是细密的“珠链”，尺寸明显小于上浮气泡，集中填在反应点周围。
      const d = i < total * 0.84 ? Math.sqrt(Math.random()) * 30 : Math.sqrt(Math.random()) * 48;
      const r = d < 34 ? rand(1.9, 5.2) : rand(2.6, 6.4);
      const spot = clampBubblePoint(
        clamp(ox + Math.cos(a) * d * 1.05, 62 - side, 338 + side),
        clamp(oy + Math.sin(a) * d * 0.82, 148 - sink, 346 + (INFLATE_BELLY - BUBBLE_SINK) * level),
        r,
        0,
        0,
        level,
      );
      const x = spot.x;
      const y = spot.y;
      const bid = `b${bubbleSeq}`;
      bubbleSeq += 1;
      const c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
      c.setAttribute('r', r.toFixed(1));
      c.setAttribute('class', 'chem-bubble is-steady');
      c.setAttribute('fill', 'rgba(255,255,255,.96)');
      c.setAttribute('stroke', '#FFFFFF');
      c.setAttribute('stroke-width', Math.max(1.2, r * 0.18).toFixed(1));
      c.setAttribute('stroke-opacity', '0.96');
      c.setAttribute('data-bubble-id', bid);
      c.style.animationDelay = `${rand(0, 1.8).toFixed(2)}s`;
      frag.appendChild(c);
      made += 1;
      if (i % 2 === 1) continue;
      const glint = document.createElementNS(SVG_NS, 'circle');
      glint.setAttribute('cx', (x - r * 0.32).toFixed(1));
      glint.setAttribute('cy', (y - r * 0.36).toFixed(1));
      glint.setAttribute('r', Math.max(1.2, r * 0.2).toFixed(1));
      glint.setAttribute('fill', '#FFFFFF');
      glint.setAttribute('opacity', '.9');
      glint.setAttribute('class', 'chem-bubble-glint');
      glint.setAttribute('data-bubble-id', bid);
      frag.appendChild(glint);
    }
    if (made || frag.childNodes.length) bubblesLayer.appendChild(frag);
    return made;
  }

  function popSteadyBubblesNear(point, radius = 36) {
    const popped = new Map();
    // 气泡实际显示位置比本地坐标整体下移了 sink，命中判断也要按显示位置来
    const sink = BUBBLE_SINK * bagShapeLevel;
    [...bubblesLayer.querySelectorAll('.chem-bubble.is-steady')].forEach((c) => {
      const bx = parseFloat(c.getAttribute('cx'));
      const by = parseFloat(c.getAttribute('cy')) + sink;
      if (Math.hypot(bx - point.x, by - point.y) > radius) return;
      const id = c.getAttribute('data-bubble-id');
      const rise = -(20 + rand(0, 26));
      const drift = rand(-9, 9);
      popped.set(id, { rise, drift });
      c.style.setProperty('--rise', `${rise.toFixed(0)}px`);
      c.style.setProperty('--drift', `${drift.toFixed(0)}px`);
      c.classList.remove('is-steady');
      c.classList.add('is-popping');
      later(() => c.remove(), 640);
    });
    if (!popped.size) return 0;
    // 气泡上的高光跟着一起上浮淡出，不再突然消失
    [...bubblesLayer.querySelectorAll('.chem-bubble-glint')].forEach((g) => {
      const id = g.getAttribute('data-bubble-id');
      const info = popped.get(id);
      if (!info) return;
      g.style.setProperty('--rise', `${info.rise.toFixed(0)}px`);
      g.style.setProperty('--drift', `${info.drift.toFixed(0)}px`);
      g.classList.add('is-popping');
      later(() => g.remove(), 640);
    });
    return popped.size;
  }

  function createFoam(originX = 200) {
    // 反应浮沫沿着整个水面散开，不再只堆在左上角
    for (let i = 0; i < 8; i += 1) {
      const x = i < 2 ? originX + rand(-48, 48) : rand(86, 314);
      addFoamAt(x, rand(SURFACE_TOP, SURFACE_BOTTOM + 10) + WATER_DROP * airLevel, rand(5, 12));
    }
  }

  // 捏压袋身：薄膜表面顺着受力方向起褶皱，同时留下一个软软的按压凹陷
  function addBagDent(p, strength = 1) {
    const side = 48 * bagShapeLevel;
    const bottom = 342 + INFLATE_BELLY * bagShapeLevel;
    const e = document.createElementNS(SVG_NS, 'ellipse');
    e.setAttribute('cx', clamp(p.x, 78 - side, 322 + side).toFixed(1));
    e.setAttribute('cy', clamp(p.y, 118, bottom).toFixed(1));
    e.setAttribute('rx', (34 + strength * 16).toFixed(1));
    e.setAttribute('ry', (23 + strength * 10).toFixed(1));
    e.setAttribute('fill', `url(#${uid}-dent)`);
    e.setAttribute('class', 'chem-dent');
    dentsLayer.appendChild(e);
    later(() => e.remove(), 260);
  }

  function addBagWrinkle(p, dx = 0, dy = 0, drag = false) {
    // 只保留最近的 24 条褶皱（明暗两条算一组），避免越捏越糊
    while (wrinklesLayer.childElementCount > 48) wrinklesLayer.firstElementChild.remove();
    const side = 48 * bagShapeLevel;
    const cx = clamp(p.x, 68 - side, 332 + side);
    const cy = clamp(p.y, 110, 342 + INFLATE_BELLY * bagShapeLevel);
    const mag = Math.hypot(dx, dy);
    const push = mag > 1 ? Math.atan2(dy, dx) : rand(0, Math.PI * 2);
    // 薄膜被压出折痕时，褶子大体沿着受力方向的垂直方向铺开，并带一点弧形弯曲
    const base = push + Math.PI / 2 + rand(-0.45, 0.45);
    const folds = drag ? 2 : 3;
    for (let i = 0; i < folds; i += 1) {
      const a = base + rand(-0.8, 0.8);
      const len = (drag ? rand(20, 38) : rand(26, 54)) * (i === 0 ? 1 : 0.7);
      const bend = rand(0.18, 0.4) * (Math.random() < 0.5 ? -1 : 1);
      const side = rand(-9, 9);
      const ox = cx - Math.sin(a) * side;
      const oy = cy + Math.cos(a) * side;
      const mx = ox + Math.cos(a) * len * 0.5 - Math.sin(a) * len * bend;
      const my = oy + Math.sin(a) * len * 0.5 + Math.cos(a) * len * bend;
      const ex = ox + Math.cos(a) * len;
      const ey = oy + Math.sin(a) * len;
      const d = `M${ox.toFixed(1)} ${oy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      const crease = document.createElementNS(SVG_NS, 'path');
      crease.setAttribute('d', d);
      crease.setAttribute('pathLength', '1');
      crease.setAttribute('class', 'chem-wrinkle chem-wrinkle-shade');
      wrinklesLayer.appendChild(crease);
      const gloss = document.createElementNS(SVG_NS, 'path');
      gloss.setAttribute('d', d);
      gloss.setAttribute('pathLength', '1');
      gloss.setAttribute('class', 'chem-wrinkle');
      wrinklesLayer.appendChild(gloss);
    }
  }

  function addCrumbs(block) {
    // 裹蜡脆皮碎成几块圆润蜡屑和细渣，碎片留在原地不会凭空消失
    for (let i = 0; i < 5; i += 1) {
      const s = rand(6, 11);
      const sx = clamp(block.x + rand(-block.size * 0.62, block.size * 0.62), 62, 342);
      const sy = clamp(block.y + rand(-block.size * 0.52, block.size * 0.56), 106, 338);
      const c = document.createElementNS(SVG_NS, 'path');
      c.setAttribute('d', pebblePath(sx, sy, s, rand(0, 6)));
      c.setAttribute('fill', pick([block.fill, block.tint, block.fill, '#FFFFFF']));
      c.setAttribute('stroke', block.tint);
      c.setAttribute('stroke-width', '1.1');
      c.setAttribute('opacity', rand(0.82, 0.96).toFixed(2));
      c.setAttribute('class', 'chem-crumb chem-shard');
      crumbsLayer.appendChild(c);
    }
    for (let i = 0; i < 12; i += 1) {
      const c = document.createElementNS(SVG_NS, 'path');
      const s = rand(2.6, 5.8);
      const x = block.x + rand(-block.size * 0.7, block.size * 0.7);
      const y = block.y + rand(-block.size * 0.5, block.size * 0.6);
      c.setAttribute('d', pebblePath(x, y, s, rand(0, 6)));
      c.setAttribute('fill', pick([block.fill, block.tint, '#FFFFFF']));
      c.setAttribute('opacity', rand(0.55, 0.9).toFixed(2));
      c.setAttribute('class', 'chem-crumb');
      crumbsLayer.appendChild(c);
    }
  }

  function createSparks(origin, count = 8, lifeMs = FLASH_MS) {
    if (!cfg.glow) return;
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'chem-sparks-local');
    g.setAttribute('transform', `translate(${clamp(origin.x, 62, 338).toFixed(1)} ${clamp(origin.y, 104, 336).toFixed(1)})`);
    for (let i = 0; i < count; i += 1) {
      // 荧光反应散开的是柔和光点，不是带尖角的星芒
      const p = document.createElementNS(SVG_NS, 'circle');
      const a = rand(0, Math.PI * 2);
      const d = rand(14, 54);
      p.setAttribute('cx', (Math.cos(a) * d).toFixed(1));
      p.setAttribute('cy', (Math.sin(a) * d).toFixed(1));
      p.setAttribute('r', rand(2.2, 4.8).toFixed(1));
      p.setAttribute('class', 'chem-spark');
      p.style.animationDelay = `${rand(0, 0.42).toFixed(2)}s`;
      g.appendChild(p);
    }
    sparksLayer.appendChild(g);
    later(() => g.remove(), lifeMs + 320);
  }

  function blockFitsInflated(x, y, halfW, halfH, level) {
    const side = 48 * level;
    const rx = 158 + side - 3;
    const ry = 110 + INFLATE_BELLY * level - 3;
    const inside = (px, py) => {
      if (py < 124) return false;
      if (py <= 248) return px >= 42 - side + 2 && px <= 358 + side - 2;
      const dx = (px - 200) / rx;
      const dy = (py - 248) / ry;
      return dx * dx + dy * dy <= 1;
    };
    return inside(x - halfW, y - halfH)
      && inside(x + halfW, y - halfH)
      && inside(x - halfW, y + halfH)
      && inside(x + halfW, y + halfH)
      && inside(x, y - halfH)
      && inside(x, y + halfH)
      && inside(x - halfW, y)
      && inside(x + halfW, y);
  }

  // 袋子膨胀：平滑地改袋身轮廓、液体轮廓和裁剪范围，让膨胀后的袋内容物不被截断
  function applyBagShape(level) {
    const d = bagPathAt(level);
    if (bagMorphAir) bagMorphAir.setAttribute('d', d);
    if (bagMorphLiquid) bagMorphLiquid.setAttribute('d', liquidPathAt(level));
    if (bagMorphFilm) bagMorphFilm.setAttribute('d', d);
    if (bagMorphOutline) bagMorphOutline.setAttribute('d', d);
    // 裁剪路径不需要每一帧都重算：每变化 5% 或首尾帧再更新一次，并稍微提前一点避免裁到内容
    if (bagMorphClip && (level <= 0.0005 || level >= 0.9995 || Math.abs(level - lastClipLevel) >= 0.05)) {
      lastClipLevel = level;
      bagMorphClip.setAttribute('d', level <= 0.0005 ? BAG_PATH : level >= 0.9995 ? d : bagPathAt(Math.min(1, level + 0.05)));
    }
    // 袋子向下鼓得很大时把整个袋子轻轻抬起，避免底部被舞台边缘裁掉
    if (wrap && cfg.inflate) {
      wrap.style.transform = level > 0.001 ? `translateY(${(-INFLATE_LIFT * level).toFixed(1)}px)` : '';
      scene.classList.toggle('is-inflated', level > 0.01);
    }
    // 袋子鼓起来时液面跟着下降
    if (liquidSurface) liquidSurface.setAttribute('transform', `translate(0 ${(WATER_DROP * level).toFixed(1)})`);
    // 气泡跟着袋里的脆皮块一起往下沉
    if (bubblesLayer) bubblesLayer.setAttribute('transform', level > 0.0005 ? `translate(0 ${(BUBBLE_SINK * level).toFixed(1)})` : '');
    // 袋里的脆皮块随液面大幅下沉，同时横向分散开，并保证整块始终留在膨胀后的袋子里面
    const sink = INFLATE_SINK * level;
    const spread = 1 + INFLATE_SPREAD * level;
    blocks.forEach((b, i) => {
      const halfW = b.halfW || b.size * 1.1;
      const halfH = b.halfH || b.size * 1.1;
      const dxBase = b.baseX - 200;
      const targetY = b.baseY + sink;
      let factor = spread;
      let nx = 200 + dxBase * factor;
      let ny = targetY;
      // 横向分散优先：先保持两边的目标位置，只把下坠深度贴到袋底圆弧上
      const clampY = () => {
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 16; k += 1) {
          const mid = (lo + hi) / 2;
          const ty = b.baseY + (targetY - b.baseY) * mid;
          if (blockFitsInflated(nx, ty, halfW, halfH, level)) lo = mid;
          else hi = mid;
        }
        ny = b.baseY + (targetY - b.baseY) * lo;
      };
      if (!blockFitsInflated(nx, ny, halfW, halfH, level)) {
        clampY();
        // 若当前位置连原本高度都放不下，才把横向分散略微收回一点
        while (factor > 0 && !blockFitsInflated(nx, b.baseY, halfW, halfH, level)) {
          factor = Math.max(0, factor - 0.04);
          nx = 200 + dxBase * factor;
        }
        if (!blockFitsInflated(nx, ny, halfW, halfH, level)) clampY();
      }
      if (Math.abs(nx - b.x) < 0.05 && Math.abs(ny - b.y) < 0.05) return;
      b.x = nx;
      b.y = ny;
      const g = blockEls[i]?.querySelector('.chem-block-inner > g');
      if (g) g.setAttribute('transform', `translate(${nx.toFixed(1)} ${ny.toFixed(1)}) rotate(${b.rot.toFixed(1)})`);
    });
  }

  function animateBagShape(target) {
    bagMorphTarget = target;
    if (bagMorphFrame != null) return;
    bagMorphLast = performance.now();
    bagMorphLastApply = 0;
    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - bagMorphLast) / 1000));
      bagMorphLast = now;
      const follow = 1 - Math.exp(-dt / 0.36);
      bagShapeLevel += (bagMorphTarget - bagShapeLevel) * follow;
      const settled = Math.abs(bagMorphTarget - bagShapeLevel) < 0.002;
      if (settled) bagShapeLevel = bagMorphTarget;
      // 约 45fps 更新一次 SVG 路径，减少大路径重绘带来的卡顿，同时保留平滑的膨胀手感
      if (settled || now - bagMorphLastApply >= 21) {
        bagMorphLastApply = now;
        applyBagShape(bagShapeLevel);
      }
      if (settled) bagMorphFrame = null;
      else bagMorphFrame = requestAnimationFrame(step);
    };
    bagMorphFrame = requestAnimationFrame(step);
  }

  function inflateStep() {
    return 1 / Math.max(1, blocks.length);
  }

  function growAir(amount) {
    airLevel = clamp(airLevel + amount, 0, 1);
    animateBagShape(airLevel);
    const pocket = airLayer.querySelector('.chem-air-pocket');
    if (pocket) {
      pocket.setAttribute('ry', (10 + airLevel * 40).toFixed(1));
      pocket.setAttribute('cy', (116 - airLevel * 22).toFixed(1));
      pocket.setAttribute('opacity', (0.22 + airLevel * 0.42).toFixed(2));
    }
  }

  function addGlowFlow(x, y, dx = 0, dy = 0) {
    const mag = Math.hypot(dx, dy);
    const angle = mag > 0.5 ? (Math.atan2(dy, dx) * 180) / Math.PI : rand(-24, 24);
    const cx = clamp(x, 58, 342);
    const cy = clamp(y, 112, 338);
    const el = document.createElementNS(SVG_NS, 'ellipse');
    el.setAttribute('cx', cx.toFixed(1));
    el.setAttribute('cy', cy.toFixed(1));
    el.setAttribute('rx', (24 + Math.min(30, mag * 1.5)).toFixed(1));
    el.setAttribute('ry', (10 + Math.min(8, mag * 0.35)).toFixed(1));
    el.setAttribute('fill', Math.random() < 0.5 ? '#BFF4FF' : '#D7C2FF');
    el.setAttribute('opacity', '.7');
    el.setAttribute('class', 'chem-glow-flow');
    el.setAttribute('transform', `rotate(${angle.toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})`);
    glowFlowLayer.appendChild(el);
    later(() => el.remove(), 860);
  }

  function createLocalLiquid(origin, size = 52) {
    const cx = clamp(origin.x, 62, 338);
    const cy = clamp(origin.y, 104, 336);
    const gid = `${uid}-ll-${localSeq}`;
    localSeq += 1;
    const grad = document.createElementNS(SVG_NS, 'radialGradient');
    grad.setAttribute('id', gid);
    grad.setAttribute('cx', '.5');
    grad.setAttribute('cy', '.5');
    grad.setAttribute('r', '.5');
    ['chem-local-stop-a', 'chem-local-stop-b', 'chem-local-stop-c'].forEach((cls, i) => {
      const stop = document.createElementNS(SVG_NS, 'stop');
      stop.setAttribute('offset', i === 0 ? '0' : i === 1 ? '.55' : '1');
      stop.setAttribute('class', cls);
      if (i === 0) stop.setAttribute('stop-opacity', '1');
      else if (i === 1) stop.setAttribute('stop-opacity', '.68');
      else stop.setAttribute('stop-opacity', '0');
      grad.appendChild(stop);
    });
    defsEl.appendChild(grad);

    const blob = document.createElementNS(SVG_NS, 'path');
    blob.setAttribute('d', organicBlobPath(cx, cy, size * 2.05, size * 1.72));
    blob.setAttribute('fill', `url(#${gid})`);
    blob.setAttribute('class', 'chem-local-liquid');
    localLiquidLayer.appendChild(blob);
    later(() => {
      blob.remove();
      grad.remove();
    }, FLASH_MS + 120);
  }

  function triggerFlash(origin, blockSize = 52) {
    flashActive = true;
    const cx = clamp(origin.x, 62, 338);
    const cy = clamp(origin.y, 104, 336);
    // 捏碎的块越多、颜色越往淡紫走，亮光范围越大
    const brokenNow = blocks.filter((b) => b.broken).length;
    const progress = Math.min(1, Math.max(0, (brokenNow - 1) / Math.max(1, blocks.length - 1)));
    const glowR = blockSize * (1.72 + progress * 0.95);

    // 液体里被捏碎的这一块先变色发亮，再慢慢暗下去；不改变整袋背景
    createLocalLiquid(origin, blockSize * (1 + progress * 0.34));

    const halo = document.createElementNS(SVG_NS, 'path');
    halo.setAttribute('d', organicBlobPath(cx, cy, glowR, glowR * 0.88));
    halo.setAttribute('fill', `url(#${uid}-aura)`);
    halo.setAttribute('class', 'chem-local-glow');
    glowFlowLayer.appendChild(halo);

    const core = document.createElementNS(SVG_NS, 'path');
    core.setAttribute('d', organicBlobPath(cx, cy, blockSize * 0.78, blockSize * 0.66));
    core.setAttribute('fill', '#9FC8FF');
    core.setAttribute('class', 'chem-local-glow chem-local-core');
    glowFlowLayer.appendChild(core);

    createSparks(origin, 12);
    later(() => {
      halo.remove();
      core.remove();
    }, FLASH_MS + 80);

    if (flashTimer != null) clearTimeout(flashTimer);
    flashTimer = later(() => {
      flashActive = false;
      flashTimer = null;
      updateExtra();
    }, FLASH_MS);
  }

  function playReactFx(event) {
    if (cfg.inflate) {
      // 碳酸反应：粉末落水后持续嘶嘶冒泡，气泡声由密到疏，不抢清脆的 pop
      // 用一条连续的长气声模拟反应，而不是把同一声效切成多次重播。
      ctx.sound.fizz(rand(0.96, 1.06), 3.4);
      ctx.sound.sizzle(rand(1.05, 1.28), 3.05);
    } else {
      ctx.sound.pop();
      ctx.sound.sizzle(rand(0.9, 1.15), 0.6);
      later(() => {
        ctx.sound.sizzle(rand(1.05, 1.25), 0.5);
        ctx.sound.squish(rand(0.9, 1.05));
      }, 180);
    }

    const burstColors = [...cfg.burstColors, '#FFFFFF'];
    ctx.spawnBurst(event.clientX, event.clientY, {
      count: cfg.inflate ? 18 : 12,
      colors: burstColors,
      spread: cfg.inflate ? 104 : 90,
      size: [3, 8],
    });
    later(() => {
      ctx.spawnBurst(event.clientX + rand(-26, 26), event.clientY + rand(-22, 22), {
        count: cfg.inflate ? 15 : 10,
        colors: burstColors,
        spread: 96,
        size: [3, 7],
      });
    }, 220);
  }

  function growBag(event, amount, origin, bubbleCount = 0) {
    if (!cfg.inflate) return;
    growAir(amount);
    if (bubbleCount > 0) createSteadyBubbles(origin || lastBrokenOrigin || { x: 200, y: 300 }, bubbleCount);
    ctx.sound.fizz(rand(0.95, 1.1), 2.25);
    ctx.sound.gurgle(rand(0.9, 1.12));
    ctx.sound.sizzle(rand(1.12, 1.42), 2.05);
    ctx.spawnBurst(event.clientX, event.clientY, {
      count: cfg.inflate ? 6 : 4,
      colors: [...cfg.burstColors, '#FFFFFF'],
      spread: 52,
      size: [3, 6],
    });
    updateExtra();
  }

  function react(event, origin = { x: 200, y: 300 }, blockSize = 52) {
    if (cfg.flash) {
      triggerFlash(origin, blockSize);
      playReactFx(event);
      createBubbles(randInt(12, 16), origin);
      ctx.sound.gurgle(rand(0.96, 1.12));
      updateExtra();
      return;
    }
    if (reacted) return;
    reacted = true;
    scene.classList.add('is-reacted');
    if (cfg.inflate) later(keepRisingBubbles, 1200);
    createFoam(origin.x);
    if (cfg.inflate) {
      // 捏碎的那一块周围立刻鼓出一大堆白色气泡，停在原地，之后再按就能按破
      createSteadyBubbles(origin, 64);
    } else {
      createBubbles(cfg.bubbleCount || 16, origin);
    }
    createSparks(origin, 10, 1800);
    if (cfg.inflate) {
      growAir(inflateStep());
      ctx.sound.gurgle(rand(0.92, 1.08));
      ctx.sound.bubbleRise(rand(0.96, 1.06));
    }
    playReactFx(event);
    updateExtra();
  }

  function blockAt(p) {
    for (let i = blocks.length - 1; i >= 0; i -= 1) {
      const b = blocks[i];
      if (b.broken) continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d <= b.size * (b.shape === 'butterfly' ? 1.42 : 1.14)) return b;
    }
    return null;
  }

  function addBlockCrack(block, localX, localY) {
    const cracks = blockEls[block.index].querySelector('.chem-block-cracks');
    const count = 2;
    for (let i = 0; i < count; i += 1) {
      const { d } = jaggedPath(localX, localY, rand(0, Math.PI * 2), rand(block.size * 0.5, block.size * 0.95), 3, 0.7);
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'chem-block-crack');
      cracks.appendChild(p);
    }
  }

  function hitBlock(block, p, event) {
    block.hits += 1;
    addBagDent(p, 0.7);
    addBagWrinkle(p, 0, 0, false);
    const cx = Math.cos((-block.rot * Math.PI) / 180);
    const sn = Math.sin((-block.rot * Math.PI) / 180);
    const dx = clamp(p.x - block.x, -block.size * 0.5, block.size * 0.5);
    const dy = clamp(p.y - block.y, -block.size * 0.5, block.size * 0.5);
    const lx = dx * cx - dy * sn;
    const ly = dx * sn + dy * cx;
    addBlockCrack(block, lx, ly);
    ctx.sound.crisp(rand(0.92, 1.14), { strength: 0.95 });
    ctx.spawnBurst(event.clientX, event.clientY, {
      count: 5,
      colors: [block.fill, block.tint, '#FFFFFF', '#FFF5DC'],
      spread: 52,
      size: [3, 7],
      shape: 'square',
    });

    const justBroke = block.hits >= 2;
    if (justBroke) {
      block.broken = true;
      blockEls[block.index].classList.add('is-broken');
      addCrumbs(block);
      ctx.sound.crunch(rand(0.98, 1.18));
      ctx.spawnBurst(event.clientX, event.clientY, {
        count: 12,
        colors: [block.fill, block.tint, '#FFFFFF', ...cfg.burstColors],
        spread: 92,
        size: [3, 9],
        shape: 'square',
      });
      const blockOrigin = { x: block.x, y: block.y };
      // 碳酸款的气泡直接从被捏碎的脆皮块里冒出来
      const pressOrigin = { x: block.x + clamp(p.x - block.x, -block.size * 0.3, block.size * 0.3), y: block.y + clamp(p.y - block.y, -block.size * 0.3, block.size * 0.3) };
      lastBrokenOrigin = pressOrigin;
      if (cfg.flash) react(event, blockOrigin, block.size);
      else if (!reacted) react(event, pressOrigin, block.size);
      else if (cfg.inflate) growBag(event, inflateStep(), pressOrigin, randInt(36, 48));
    }
    updateExtra();
  }

  function allBroken() {
    return blocks.every((b) => b.broken);
  }

  function squishBag(event, point, moveDx = 0, moveDy = 0) {
    scene.classList.add('is-pressing');
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = later(() => {
      scene.classList.remove('is-pressing');
      pressTimer = null;
    }, 150);
    addBagDent(point, 1);
    addBagWrinkle(point, moveDx, moveDy, Boolean(moveDx || moveDy));
    ctx.sound.crinkle(rand(0.9, 1.15), 0.95);
    ctx.sound.squish(rand(1.02, 1.26));
    ctx.spawnBurst(event.clientX, event.clientY, {
      count: 2,
      colors: [...cfg.burstColors, '#FFFFFF'],
      spread: 38,
      size: [2.5, 5],
    });
    if (cfg.flash && flashActive) {
      addGlowFlow(point.x, point.y, moveDx, moveDy);
      createBubbles(randInt(2, 4), point);
    } else if (cfg.inflate && reacted) {
      const quiet = allBroken();
      const popped = popSteadyBubblesNear(point, 38);
      // 每次按在袋面，都从手指按下的位置再冒出一小簇固定气泡
      const added = createSteadyBubbles(point, quiet ? 12 : 20);
      if (added && !quiet) ctx.sound.fizz(rand(1.02, 1.22), 0.24);
      if (popped) {
        // 按在气泡上：气泡当场捏破，并带出比捏碎脆皮块时更小、更轻的水声、气泡声和吱吱声
        if (!quiet) ctx.sound.pop();
        ctx.sound.bubbleTap(rand(1.05, 1.35) * (popped > 3 ? 0.96 : 1.08));
        ctx.spawnBurst(event.clientX, event.clientY, {
          count: Math.min(10, 3 + popped * 2),
          colors: ['#FFFFFF', '#E4FFFA', '#BFF3EC'],
          spread: 44,
          size: [2.5, 6],
        });
      }
    }
  }

  // 袋身膨胀后底部会超出原 SVG 视口，这里不做边界钳制，按真实位置换算
  function eventPoint(event) {
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const nx = (event.clientX - rect.left) / (rect.width || 1);
    const ny = (event.clientY - rect.top) / (rect.height || 1);
    return { x: vb.x + nx * vb.width, y: vb.y + ny * vb.height, nx, ny };
  }

  function inPressArea(p) {
    const level = bagShapeLevel;
    const side = 48 * level;
    const left = Math.min(28, 42 - side);
    const right = Math.max(372, 358 + side);
    const bottom = Math.max(372, 248 + 110 + INFLATE_BELLY * level + 4);
    if (p.x < left || p.x > right || p.y < 64 || p.y > bottom) return false;
    if (level > 0.01 && p.y > 248) {
      const rx = 158 + side + 6;
      const ry = 110 + INFLATE_BELLY * level + 8;
      const dx = (p.x - 200) / rx;
      const dy = (p.y - 248) / ry;
      if (dx * dx + dy * dy > 1) return false;
    }
    return true;
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const p = eventPoint(event);
    if (!inPressArea(p)) return;
    event.preventDefault();
    capturePointer(wrap, event);
    dragging = { id: event.pointerId, lastX: p.x, lastY: p.y, lastTime: performance.now(), lastFlowTime: 0 };
    scene.classList.add('is-pressing');
    const block = blockAt(p);
    if (block) hitBlock(block, p, event);
    else squishBag(event, p);
    if (cfg.flash && flashActive) addGlowFlow(p.x, p.y, 0, 0);
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== dragging.id) return;
    const p = eventPoint(event);
    const dx = p.x - dragging.lastX;
    const dy = p.y - dragging.lastY;
    const now = performance.now();
    if (cfg.flash && flashActive) {
      const moved = Math.hypot(dx, dy);
      if (moved >= 6 && now - dragging.lastFlowTime >= 45) {
        addGlowFlow(p.x, p.y, dx, dy);
        if (Math.random() < 0.65) createBubbles(randInt(2, 3), p);
        dragging.lastFlowTime = now;
        dragging.lastX = p.x;
        dragging.lastY = p.y;
      }
      return;
    }
    if (cfg.inflate && reacted && !allBroken()) {
      const dist = Math.hypot(dx, dy);
      if (dist >= 34 && now - dragging.lastTime >= 110) {
        dragging.lastTime = now;
        dragging.lastX = p.x;
        dragging.lastY = p.y;
        if (inPressArea(p)) squishBag(event, p, dx, dy);
      }
      return;
    }
    // 平时在袋面上拖动：一路把袋子搓出细小的折痕
    const moved = Math.hypot(dx, dy);
    if (moved >= 16 && now - dragging.lastTime >= 54) {
      if (inPressArea(p)) {
        addBagDent(p, 0.55);
        addBagWrinkle(p, dx, dy, true);
        ctx.sound.crinkle(rand(0.95, 1.25), 0.55);
      }
      dragging.lastTime = now;
      dragging.lastX = p.x;
      dragging.lastY = p.y;
    }
  }

  function endPress(event) {
    if (!dragging || (event && event.pointerId !== dragging.id)) return;
    dragging = null;
    scene.classList.remove('is-pressing');
  }

  wrap.addEventListener('pointerdown', onPointerDown);
  wrap.addEventListener('pointermove', onPointerMove);
  wrap.addEventListener('pointerup', endPress);
  wrap.addEventListener('pointercancel', endPress);
  wrap.addEventListener('lostpointercapture', endPress);

  updateExtra();

  return {
    reset() {
      dragging = null;
      reacted = false;
      flashActive = false;
      flashTimer = null;
      airLevel = 0;
      bagShapeLevel = 0;
      bagMorphTarget = 0;
      bagMorphLastApply = 0;
      lastClipLevel = 0;
      if (bagMorphFrame != null) cancelAnimationFrame(bagMorphFrame);
      bagMorphFrame = null;
      applyBagShape(0);
      lastBrokenOrigin = null;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      pressTimer = null;
      scene.classList.remove('is-reacted', 'is-pressing', 'is-glowing');
      scene.style.removeProperty('--chem-grow');
      bubblesLayer.replaceChildren();
      foamLayer.replaceChildren();
      crumbsLayer.replaceChildren();
      localLiquidLayer.replaceChildren();
      wrinklesLayer.replaceChildren();
      dentsLayer.replaceChildren();
      svg.querySelectorAll(`radialGradient[id^="${uid}-ll-"]`).forEach((g) => g.remove());
      sparksLayer.replaceChildren();
      glowFlowLayer.replaceChildren();
      const pocket = airLayer.querySelector('.chem-air-pocket');
      if (pocket) {
        pocket.setAttribute('ry', '10');
        pocket.setAttribute('cy', '116');
        pocket.setAttribute('opacity', '0.22');
      }
      // 复原时重新随机：每袋的脆皮块数量、形状和位置都重新洗牌
      blocks = dealBlocks();
      blocksMarkup = buildBlocksMarkup(blocks);
      blocksLayer.innerHTML = blocksMarkup;
      blockEls = blocks.map((b) => svg.querySelector(`.chem-block[data-block="${b.index}"]`));
      updateExtra();
      scene.classList.remove('is-healed');
      void scene.offsetWidth;
      scene.classList.add('is-healed');
      later(() => scene.classList.remove('is-healed'), 540);
    },
    destroy() {
      dragging = null;
      if (bagMorphFrame != null) cancelAnimationFrame(bagMorphFrame);
      if (pressTimer) clearTimeout(pressTimer);
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    },
  };
}
