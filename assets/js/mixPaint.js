// 酱汁/内馅混合画布：把颜色像手作球一样沿拖拽方向揉开、抹匀，混色会一直留在画布上
function clamp(v, min, max) {
  return Math.min(Math.max(v, min), max);
}

function parseHex(hex) {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgba(hex, alpha) {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function createMixPainter({ canvas, width, height }) {
  const ctx = canvas.getContext('2d');
  const tmp = document.createElement('canvas');
  const TS = 86;
  tmp.width = TS;
  tmp.height = TS;
  const tmpCtx = tmp.getContext('2d');

  function softBlob(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.62));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function paint(x, y, dx, dy, colors, { size = 24, alpha = 1, streak = false } = {}) {
    if (!ctx || !colors || !colors.length) return;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const half = TS / 2;
    const count = colors.length;

    // 拖拽涂抹：顺着拖拽方向连续抹出一串自然晕开的软馅，不画规整的椭圆印
    if (streak && len > 2) {
      const dirX = dx / len;
      const dirY = dy / len;
      const reach = size * 1.35;
      const dabs = 7;
      for (let i = 0; i < dabs; i += 1) {
        const t = (i / (dabs - 1) - 0.45) * 2 * reach;
        const across = (Math.random() * 2 - 1) * size * 0.24;
        const px = x + dirX * t - dirY * across;
        const py = y + dirY * t + dirX * across;
        const rr = size * (0.3 + Math.random() * 0.3);
        softBlob(px, py, rr, colors[i % colors.length], (i < 2 ? 0.36 : 0.46) * alpha);
      }
    }

    // 把拖拽路径后方的颜色取样出来，往前抹开
    const sx = clamp(x - ux * 14 - half, 0, Math.max(0, width - TS));
    const sy = clamp(y - uy * 14 - half, 0, Math.max(0, height - TS));
    tmpCtx.clearRect(0, 0, TS, TS);
    tmpCtx.drawImage(canvas, sx, sy, TS, TS, 0, 0, TS, TS);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size * 1.08, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.58 * alpha;
    ctx.drawImage(tmp, x - half + ux * 10, y - half + uy * 10);
    ctx.globalAlpha = 0.32 * alpha;
    ctx.drawImage(tmp, x - half - ux * 8 + (Math.random() * 8 - 4), y - half - uy * 8 + (Math.random() * 8 - 4));
    ctx.restore();

    // 再补上几种颜色，最后一种是混合后的主色
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const dist = size * (0.25 + Math.random() * 0.32);
      softBlob(
        x + Math.cos(a) * dist,
        y + Math.sin(a) * dist,
        size * (0.72 + Math.random() * 0.48),
        colors[i],
        (i === count - 1 ? 0.52 : 0.42) * alpha,
      );
    }
  }

  function clear() {
    if (ctx) ctx.clearRect(0, 0, width, height);
  }

  return { paint, clear };
}
