// 慢回弹引擎：按下去的力度越大、方向不同，就会压出不同形状的凹坑与褶皱；
// 松手后停顿一小会儿，再用 2 秒多慢慢恢复；完全回弹后凹坑图层会被移除，不留浅痕迹。
// 每个凹坑的深度由「长出进度」×「回弹进度」共同决定，两个进度都是连续曲线，
// 所以无论多快松手、连续点按还是中途重新按下，深度都不会突变，回弹始终连贯。
import { rand, clamp } from './utils.js';

const smoothstep = (t) => t * t * (3 - 2 * t);

export function createSlowDentEngine({
  layer,
  createDent,
  applyDent,
  frame,
  radius = [62, 80],
  trailRadius = [42, 56],
  trailDistance = 27,
  recovery = [2100, 2900],
  holdMs = 120,
  delayJitter = 200,
  maxDents = 200,
  growMs = 110,
}) {
  const dents = [];
  let active = null;
  let pressing = false;
  let rafId = null;
  let lastFrame = 0;
  let lastTrail = null;

  function emit(total) {
    const keepAlive = frame({
      totalDepth: total,
      pressing,
      active,
      count: dents.length,
      now: performance.now(),
    });
    return Boolean(keepAlive);
  }

  function trim() {
    while (dents.length >= maxDents) {
      const idx = dents.findIndex((d) => d !== active);
      if (idx < 0) break;
      const [old] = dents.splice(idx, 1);
      if (old.refs && old.refs.el) old.refs.el.remove();
    }
  }

  function makeDent(x, y, target, kind, { angle = -Math.PI / 2, force = 0.55, outward = false } = {}) {
    const [rMin, rMax] = kind === 'trail' ? trailRadius : radius;
    const dent = {
      x,
      y,
      r: rand(rMin, rMax),
      target,
      kind,
      angle,
      force,
      outward,
      grow: 0,
      cur: 0,
      recovering: false,
      releaseAt: 0,
      recoverMs: 1,
      delay: 0,
      refs: null,
    };
    trim();
    dent.refs = createDent(dent);
    dents.push(dent);
    return dent;
  }

  function startRecovery(dent, now) {
    if (dent.recovering) return;
    dent.recovering = true;
    dent.releaseAt = now;
    // 用力越猛，回弹越慢
    dent.recoverMs = rand(recovery[0], recovery[1]) * (0.82 + 0.42 * (dent.force || 0.55));
    dent.delay = holdMs + rand(0, delayJitter);
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000 || 0.016));
    lastFrame = now;
    let total = 0;
    let animating = false;

    if (pressing && active && !active.recovering) {
      // 按得越久，力度越大
      active.force = clamp(active.force + dt * 0.8, 0.35, 1);
      active.target = 0.58 + 0.42 * active.force;
    }

    for (let i = dents.length - 1; i >= 0; i -= 1) {
      const dent = dents[i];
      animating = true;
      // 长出进度一直推进（不因松手而清零），保证按下瞬间就松手也能平滑地鼓起再回弹
      dent.grow = Math.min(1, dent.grow + dt / (growMs / 1000));
      const appear = smoothstep(dent.grow);
      let fade = 1;
      if (dent.recovering) {
        const elapsed = now - dent.releaseAt - dent.delay;
        const progress = clamp(elapsed / dent.recoverMs, 0, 1);
        if (progress >= 1 && dent !== active) {
          // 完全鼓回原样：撤掉凹坑图层，不留任何浅痕迹
          dent.cur = 0;
          applyDent(dent, 0);
          if (dent.refs && dent.refs.el) dent.refs.el.remove();
          dents.splice(i, 1);
          continue;
        }
        fade = 1 - smoothstep(progress);
      }
      dent.cur = dent.target * appear * fade;
      total += dent.cur;
      applyDent(dent, dent.cur);
    }

    const keepAlive = emit(total);
    if (animating || pressing || keepAlive) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      emit(0);
    }
  }

  function kick() {
    if (rafId == null) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  return {
    press(x, y, options = {}) {
      if (active) {
        startRecovery(active, performance.now());
        active = null;
      }
      pressing = true;
      const force = options.force ?? 0.55;
      const angle = options.angle ?? -Math.PI / 2;
      const outward = Boolean(options.outward);
      active = makeDent(x, y, 0.58 + 0.42 * force, 'active', { angle, force, outward });
      lastTrail = { x, y };
      kick();
    },

    move(x, y, { trail = true, outward = null } = {}) {
      if (!active) return;
      const now = performance.now();
      const px = active.x;
      const py = active.y;
      active.x = x;
      active.y = y;
      if (outward !== null) active.outward = Boolean(outward);

      const dx = x - px;
      const dy = y - py;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        active.angle = Math.atan2(dy, dx);
        const speed = dist / Math.max(4, now - lastFrame || 16); // px/ms
        const moveForce = clamp(0.35 + speed * 0.55, 0.35, 1);
        active.force = Math.max(active.force, moveForce);
        active.target = 0.58 + 0.42 * active.force;
      }

      if (trail && lastTrail) {
        const trailDist = Math.hypot(x - lastTrail.x, y - lastTrail.y);
        if (trailDist >= trailDistance) {
          makeDent(x + rand(-7, 7), y + rand(-7, 7), 0.46 + 0.36 * active.force, 'trail', {
            angle: active.angle,
            force: active.force * 0.9,
            outward: active.outward,
          });
          lastTrail = { x, y };
        }
      }
      kick();
    },

    release() {
      const now = performance.now();
      pressing = false;
      dents.forEach((dent) => {
        if (!dent.recovering) startRecovery(dent, now);
      });
      active = null;
      lastTrail = null;
      kick();
    },

    reset() {
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = null;
      dents.forEach((dent) => {
        if (dent.refs && dent.refs.el) dent.refs.el.remove();
      });
      dents.length = 0;
      active = null;
      pressing = false;
      lastTrail = null;
      emit(0);
    },

    destroy() {
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = null;
      active = null;
      pressing = false;
    },

    isPressing() {
      return pressing;
    },

    count() {
      return dents.length;
    },
  };
}
