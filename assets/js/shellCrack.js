// 脆皮局部碎裂：把每一次按压落到具体位置，同一块壳越捏越碎，而不是捏 n 下后整块消失。
export function damageLevel(hits) {
  if (hits <= 1) return 1;
  if (hits === 2) return 2;
  if (hits <= 4) return 3;
  return 4;
}

export function registerDamage(zones, x, y, { merge = 24, maxZones = 5, repeatAtMax = false } = {}) {
  let best = null;
  let bestD = merge;
  for (const z of zones) {
    const d = Math.hypot(z.x - x, z.y - y);
    if (d <= bestD) {
      bestD = d;
      best = z;
    }
  }
  if (!best && zones.length >= maxZones) {
    best = zones.reduce((a, b) => (Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b));
  }
  if (best) {
    // 已经捏到最碎的区域：继续按压只做轻微回弹反馈，不再无限堆叠裂纹、碎片和强制重排。
    const repeat = repeatAtMax && best.level >= 4;
    best.hits += 1;
    const level = damageLevel(best.hits);
    best.level = Math.max(best.level, level);
    return { zone: best, isNew: false, level: best.level, repeat };
  }
  const zone = { x, y, hits: 1, level: 1 };
  zones.push(zone);
  return { zone, isNew: true, level: 1 };
}

export function pulseClass(el, cls) {
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  el.classList.add(cls);
}
