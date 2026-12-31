// 通用工具与分类元数据
export const CATEGORIES = {
  crispy: { id: 'crispy', name: '脆皮捏捏', en: 'CRISPY SKIN', color: '#FFE08A', text: '#5B3A0E' },
  slow: { id: 'slow', name: '慢回弹', en: 'SLOW REBOUND', color: '#FFC2A6', text: '#6B2A12' },
  handmade: { id: 'handmade', name: '手作球', en: 'HANDMADE', color: '#B6E7C6', text: '#174D34' },
  silicone: { id: 'silicone', name: '硅胶捏捏', en: 'SILICONE', color: '#C7D9FF', text: '#243F78' },
};

export const CATEGORY_ORDER = ['crispy', 'slow', 'handmade', 'silicone'];

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (min, max) => min + Math.random() * (max - min);
export const randInt = (min, max) => Math.floor(rand(min, max + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

let uidCounter = 0;
export function nextUid(prefix = 'u') {
  uidCounter += 1;
  return `${prefix}${uidCounter}`;
}

export function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const numberFormatter = new Intl.NumberFormat('zh-CN');
export function formatNumber(value) {
  if (!Number.isFinite(value)) return '—';
  return numberFormatter.format(Math.max(0, Math.round(value)));
}

/** 将指针的屏幕坐标换算成 SVG viewBox 坐标系下的坐标 */
export function svgPoint(svg, clientX, clientY) {
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width
    ? svg.viewBox.baseVal
    : { x: 0, y: 0, width: rect.width || 1, height: rect.height || 1 };
  const nx = clamp((clientX - rect.left) / (rect.width || 1), 0, 1);
  const ny = clamp((clientY - rect.top) / (rect.height || 1), 0, 1);
  return {
    x: vb.x + nx * vb.width,
    y: vb.y + ny * vb.height,
    nx,
    ny,
    rect,
  };
}

/** 生成一条自然、带细微弯折的裂缝（SVG path d） */
export function jaggedPath(cx, cy, angle, length, segments = 4, wobble = 0.55) {
  const count = Math.max(3, Math.round(segments * 2));
  const step = length / count;
  const pts = [[cx, cy]];
  let a = angle;
  let x = cx;
  let y = cy;
  for (let i = 0; i < count; i += 1) {
    a += rand(-wobble, wobble) * (i % 2 ? 0.5 : 0.82);
    const side = (i % 2 ? 1 : -1) * step * rand(0.04, 0.24) * wobble;
    const perp = a + Math.PI / 2;
    x += Math.cos(a) * step + Math.cos(perp) * side;
    y += Math.sin(a) * step + Math.sin(perp) * side;
    pts.push([x, y]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const tail = pts[pts.length - 1];
  d += ` L${tail[0].toFixed(1)} ${tail[1].toFixed(1)}`;
  return { d, pts };
}

/** 生成一块形状不规则的脆皮碎片（SVG path d） */
export function irregularShard(cx, cy, radius) {
  const sides = randInt(4, 5);
  const start = rand(0, Math.PI * 2);
  const pts = [];
  for (let i = 0; i < sides; i += 1) {
    const a = start + (Math.PI * 2 * i) / sides + rand(-0.32, 0.32);
    const r = radius * rand(0.55, 1.12);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return `${pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} Z`;
}

/** 圆润但边缘不规则的团块，用来画被捏烂/破开的内馅 */
export function organicBlobPath(cx, cy, rx, ry, wobble = 0.08, phase = 1.7) {
  const n = 10;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + Math.sin(i * 2.3 + phase) * wobble + (i % 2 === 0 ? wobble * 0.4 : -wobble * 0.3);
    pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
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

/**
 * 穿过一组点画一条闭合的平滑曲线（Catmull-Rom 转三次贝塞尔）。
 * 每个转折都是圆弧过渡，不会出现尖角，用来画圆润的脆皮块与碎屑。
 */
export function smoothClosedPath(points, tension = 0.5) {
  const n = points.length;
  if (n < 3) return '';
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1.x + ((p2.x - p0.x) * tension) / 3;
    const c1y = p1.y + ((p2.y - p0.y) * tension) / 3;
    const c2x = p2.x - ((p3.x - p1.x) * tension) / 3;
    const c2y = p2.y - ((p3.y - p1.y) * tension) / 3;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

/** 轻量自定义事件：pointerdown 统一走 pointer capture，避免拖出元素后丢失 */
export function capturePointer(el, event) {
  try {
    el.setPointerCapture(event.pointerId);
  } catch {
    /* 某些浏览器在 pointerup 后调用会抛错，直接忽略 */
  }
}

/** 解析十六进制颜色并生成明暗变体 */
export function shadeColor(hex, amount) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = clamp(((num >> 16) & 255) + amount, 0, 255);
  const g = clamp(((num >> 8) & 255) + amount, 0, 255);
  const b = clamp((num & 255) + amount, 0, 255);
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
