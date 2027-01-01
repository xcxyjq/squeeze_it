// 粉兔子 · 慢回弹
// 毛茸茸的粉兔子：两只又大又胖的耳朵并拢成一整块、一起被拉扯，按下去身体变扁、耳朵耷拉；
// 向内捏出凹坑、向外拉扯鼓出凸起，松手后都连贯地慢慢回弹。
import { nextUid, svgPoint, capturePointer, clamp, rand } from '../utils.js';
import { createSlowDentEngine } from '../dentEngine.js';
import { createSlowSurface } from './slowSurface.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
// 轮廓与锚点参考 references/bunny.png：大双峰耳朵 + 单独的脑袋 + 独立的小身子
// 脑袋是独立的一整块，横向宽、纵向扁，上窄下宽（扁脸倒过来）
const BODY_PATH =
  'M200 348C258 348 298 332 310 300C322 266 312 222 272 196C248 180 222 172 200 172C178 172 152 180 128 196C88 222 78 266 90 300C102 332 142 348 200 348Z';
// 身子在脑袋下方：中间身体比之前收窄 1/4（约 144 宽），左右胳膊对称紧贴身体两侧，腿部曲线更圆
const TORSO_PATH =
  'M200 274C236 274 260 284 278 296C286 300 288 310 288 320L288 350C288 362 281 371 273 371C265 371 258 362 258 350L258 381C258 394 251 403 235 406C219 409 206 403 200 394C194 403 181 409 165 406C149 403 142 394 142 381L142 350C142 362 135 371 127 371C119 371 112 362 112 350L112 320C112 310 114 300 122 296C140 284 164 274 200 274Z';
// 两只耳朵是一整块双峰轮廓，耳根向下延伸成圆弧藏到脑袋后面
const EARS_PATH =
  'M100 208C93.7 197.3 84.7 192.5 78 182C71.3 171.5 64 157.3 60 145C56 132.7 54.8 119.5 54 108C53.2 96.5 53.7 84.8 55 76C56.3 67.2 58.8 61.2 62 55C65.2 48.8 68.7 44.2 74 39C79.3 33.8 87.7 28 94 24C100.3 20 105.7 17.2 112 15C118.3 12.8 124.7 11.5 132 11C139.3 10.5 148.7 11 156 12C163.3 13 168.7 13.7 176 17C183.3 20.3 192 32 200 32C208 32 216.7 20.3 224 17C231.3 13.7 236.7 13 244 12C251.3 11 260.7 10.5 268 11C275.3 11.5 281.7 12.8 288 15C294.3 17.2 299.7 20 306 24C312.3 28 320.7 33.8 326 39C331.3 44.2 334.8 48.8 338 55C341.2 61.2 343.7 67.2 345 76C346.3 84.8 346.8 96.5 346 108C345.2 119.5 344 132.7 340 145C336 157.3 328.7 171.5 322 182C315.3 192.5 306.3 197.3 300 208C296 217 284 223 264 229C246 236 224 241 200 241C176 241 154 236 136 229C116 223 104 217 100 208Z';
// 耳内粉红块以 (0,0) 为中心，放置时左右各自旋转，让上端微微往外倾斜
const INNER_EAR_PATH =
  'M0 -78C20 -78 32 -52 32 -20C32 8 26 34 20 54C14 68 7 74 0 74C-7 74 -14 68 -20 54C-26 34 -32 8 -32 -20C-32 -52 -20 -78 0 -78Z';

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const meta = {
  id: 'bunny',
  name: '粉兔子',
  shortName: '粉兔子',
  category: 'slow',
  descriptor: '毛茸茸的耳朵能拉',
  cardMeta: '慢回弹 · 毛茸茸 · 耳朵可拉',
  tip: '毛茸茸的粉兔子，两只又大又胖的耳朵并拢成一个整体、可以揪着往外拉；向内捏会凹下去、向外拉开会鼓起来，松手后都慢慢连贯地回弹。',
  theme: {
    bg: '#FFD9E5',
    bg2: '#FFF4F8',
    ink: '#62253B',
    accent: '#F06C97',
    pill: '#FFB4CB',
    word: 'SOFT',
  },

  mount(root, ctx) {
    const uid = nextUid('bunny');
    root.innerHTML = `
      <div class="toy-scene bunny-scene">
        <span class="toy-floor bunny-floor" aria-hidden="true"></span>
        <div class="bunny-wrap">
          <svg class="toy-svg bunny-svg" viewBox="0 0 400 440" role="img" aria-label="毛茸茸的粉兔子慢回弹捏捏，并排居中的两只耳朵可以拉扯，按下去会慢慢鼓回来">
            <defs>
              <radialGradient id="${uid}-face" cx=".34" cy=".24" r=".86">
                <stop offset="0" stop-color="#FFDDE9"/>
                <stop offset=".45" stop-color="#FFD9E7"/>
                <stop offset=".8" stop-color="#FFD6E5"/>
                <stop offset="1" stop-color="#FFD2E2"/>
              </radialGradient>
              <radialGradient id="${uid}-body" cx=".34" cy=".24" r=".86">
                <stop offset="0" stop-color="#FFDDE9"/>
                <stop offset=".45" stop-color="#FFD8E6"/>
                <stop offset=".8" stop-color="#FFD5E4"/>
                <stop offset="1" stop-color="#FFD2E2"/>
              </radialGradient>
              <linearGradient id="${uid}-ear" x1=".18" y1="0" x2=".82" y2="1">
                <stop offset="0" stop-color="#FFDDE9"/>
                <stop offset=".45" stop-color="#FFD8E6"/>
                <stop offset="1" stop-color="#FFD3E3"/>
              </linearGradient>
              <radialGradient id="${uid}-inner-ear" cx=".5" cy=".42" r=".62">
                <stop offset="0" stop-color="#F6A7C0"/>
                <stop offset=".7" stop-color="#EE8FAF"/>
                <stop offset="1" stop-color="#E07F9F"/>
              </radialGradient>
              <radialGradient id="${uid}-belly" cx=".5" cy=".46" r=".6">
                <stop offset="0" stop-color="#FFF9FB" stop-opacity=".92"/>
                <stop offset=".62" stop-color="#FFE2EC" stop-opacity=".6"/>
                <stop offset="1" stop-color="#FFD2E2" stop-opacity="0"/>
              </radialGradient>
              <radialGradient id="${uid}-shade" cx=".5" cy=".42" r=".66">
                <stop offset=".55" stop-color="#A94D77" stop-opacity="0"/>
                <stop offset=".88" stop-color="#A94D77" stop-opacity=".1"/>
                <stop offset="1" stop-color="#8E3D63" stop-opacity=".2"/>
              </radialGradient>
              <radialGradient id="${uid}-dent" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#C86B91" stop-opacity=".32"/>
                <stop offset=".52" stop-color="#D98BA7" stop-opacity=".15"/>
                <stop offset="1" stop-color="#E3A8BD" stop-opacity="0"/>
              </radialGradient>
              <filter id="${uid}-blur" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5"/>
              </filter>
              <filter id="${uid}-blur-sm" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.2"/>
              </filter>
              <!-- 毛茸茸的轮廓：高频噪声把边缘打散成细碎的绒毛，再轻微柔化 -->
              <filter id="${uid}-fluff" x="-16%" y="-12%" width="132%" height="124%" color-interpolation-filters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.23 0.29" numOctaves="3" seed="9" result="noise"/>
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" result="fuzzy"/>
                <feGaussianBlur in="fuzzy" stdDeviation=".55"/>
              </filter>
              <filter id="${uid}-fluff-ear" x="-22%" y="-12%" width="144%" height="124%" color-interpolation-filters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.25 0.3" numOctaves="3" seed="21" result="noise"/>
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="6.5" xChannelSelector="R" yChannelSelector="G" result="fuzzy"/>
                <feGaussianBlur in="fuzzy" stdDeviation=".5"/>
              </filter>
              <!-- 最外层柔和的一圈绒毛光晕 -->
              <filter id="${uid}-fuzz-soft" x="-18%" y="-14%" width="136%" height="128%" color-interpolation-filters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.11 0.14" numOctaves="2" seed="33" result="noise"/>
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="11" xChannelSelector="R" yChannelSelector="G" result="fuzzy"/>
                <feGaussianBlur stdDeviation="2.1"/>
              </filter>
              <!-- 绒毛簇的柔焦，避免一根根硬刺 -->
              <filter id="${uid}-fuzz-blur" x="-14%" y="-10%" width="128%" height="120%">
                <feGaussianBlur stdDeviation=".55"/>
              </filter>
              <clipPath id="${uid}-clip"><path d="${BODY_PATH}"/><path d="${TORSO_PATH}"/></clipPath>
            </defs>

            <!-- 两只又大又胖、并拢成一整块的毛绒长耳朵：一个整体轮廓，没有中间的分割线，可以揪着一起往外拉 -->
            <g class="bunny-ears">
              <path d="${EARS_PATH}" fill="#FFDDE9" filter="url(#${uid}-fuzz-soft)" opacity=".9"/>
              <path d="${EARS_PATH}" fill="#FFD8E6" filter="url(#${uid}-fluff-ear)" opacity=".97"/>
              <path class="bunny-ear-shape" d="${EARS_PATH}" fill="url(#${uid}-ear)" stroke="rgba(160, 64, 100, .16)" stroke-width="1.2"/>
              <path d="${INNER_EAR_PATH}" transform="translate(140 138) rotate(-15)" fill="url(#${uid}-inner-ear)" opacity=".74"/>
              <path d="${INNER_EAR_PATH}" transform="translate(260 138) rotate(15)" fill="url(#${uid}-inner-ear)" opacity=".74"/>
              <!-- 并拢处只用很柔很淡的一道阴影暗示两只耳朵贴在一起，不再画竖直的线 -->
              <path d="M200 36C198 86 198 160 200 228" fill="none" stroke="#E79EB9" stroke-width="10" stroke-linecap="round" opacity=".16" filter="url(#${uid}-blur-sm)"/>
              <g class="bunny-ear-fuzz" pointer-events="none" filter="url(#${uid}-fuzz-blur)"></g>
            </g>

            <!-- 独立的小身子：整组都在脑袋后面，绒毛和涂层不会跑到脸上 -->
            <g class="bunny-torso-group">
              <path d="${TORSO_PATH}" fill="#FFDDE9" filter="url(#${uid}-fuzz-soft)" opacity=".85"/>
              <path d="${TORSO_PATH}" fill="#FFD8E6" filter="url(#${uid}-fluff)" opacity=".96"/>
              <path class="bunny-torso" d="${TORSO_PATH}" fill="url(#${uid}-body)" stroke="rgba(160, 64, 100, .22)" stroke-width="1.3"/>
              <g clip-path="url(#${uid}-clip)">
                <path d="${TORSO_PATH}" fill="url(#${uid}-shade)" opacity=".2"/>
                <ellipse cx="200" cy="380" rx="30" ry="18" fill="url(#${uid}-belly)" opacity=".22"/>
                <ellipse cx="127" cy="330" rx="7" ry="13" fill="#FFF4F8" opacity=".07" filter="url(#${uid}-blur-sm)"/>
                <ellipse cx="273" cy="330" rx="7" ry="13" fill="#FFF4F8" opacity=".07" filter="url(#${uid}-blur-sm)"/>
                <!-- 胳膊与身体之间的细淡分界线 -->
                <path d="M258 304L258 350" fill="none" stroke="rgba(160, 64, 100, .24)" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
                <path d="M142 304L142 350" fill="none" stroke="rgba(160, 64, 100, .24)" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
              </g>
              <g class="bunny-torso-fuzz" pointer-events="none" filter="url(#${uid}-fuzz-blur)"></g>
            </g>

            <!-- 毛茸茸的圆脑袋：外圈绒毛和软胶本体的绒毛都先画，脸部涂层再盖在最上面 -->
            <g class="bunny-head-group">
              <path d="${BODY_PATH}" fill="#FFDDE9" filter="url(#${uid}-fuzz-soft)" opacity=".85"/>
              <path d="${BODY_PATH}" fill="#FFD8E6" filter="url(#${uid}-fluff)" opacity=".96"/>
              <path class="bunny-body" d="${BODY_PATH}" fill="url(#${uid}-face)" stroke="rgba(160, 64, 100, .16)" stroke-width="1.3"/>
              <g class="bunny-head-fuzz" pointer-events="none" filter="url(#${uid}-fuzz-blur)"></g>
            </g>
            <g clip-path="url(#${uid}-clip)">
              <path d="${BODY_PATH}" fill="url(#${uid}-shade)" opacity=".35"/>
              <ellipse cx="138" cy="216" rx="54" ry="26" transform="rotate(-28 138 216)" fill="#FFFFFF" opacity=".06" filter="url(#${uid}-blur)"/>
              <path d="M122 208C140 186 170 174 198 174C170 183 148 196 132 220Z" fill="#FFFFFF" opacity=".06" filter="url(#${uid}-blur-sm)"/>
              <!-- 细密的绒毛纹理 -->
              <g class="bunny-nap"></g>
            </g>

            <!-- 慢回弹凹坑层：画在五官下面，按压时的白色涂层不会盖住眼睛、鼻子和腮红 -->
            <g class="bunny-dents" clip-path="url(#${uid}-clip)"></g>

            <!-- 五官单独盖在最上层 -->
            <g class="bunny-face-features" clip-path="url(#${uid}-clip)" pointer-events="none">
              <ellipse cx="128" cy="288" rx="19" ry="15" fill="#EF8AAE" opacity=".3" filter="url(#${uid}-blur-sm)"/>
              <ellipse cx="272" cy="288" rx="19" ry="15" fill="#EF8AAE" opacity=".3" filter="url(#${uid}-blur-sm)"/>
              <!-- 大大的浅红豆色圆眼睛，没有高光 -->
              <g class="bunny-eye-open" fill="#C98282">
                <ellipse cx="152" cy="264" rx="10.2" ry="10"/>
                <ellipse cx="248" cy="264" rx="10.2" ry="10"/>
              </g>
              <!-- 扁一点的粉嫩圆润倒三角鼻子：最上缘和眼睛圆心在同一水平线（y=264），下方尖尖改成圆角 -->
              <path d="M188 267C191 263 209 263 212 267C215 270 213 274 210 276.8C207.5 279.8 203.8 282.5 200 282.5C196.2 282.5 192.5 279.8 190 276.8C187 274 185 270 188 267Z" fill="#FF8FB8"/>
            </g>
          </svg>
        </div>
      </div>
    `;

    const extraPanel = ctx.setExtra(`
      <div class="extra-card slow-meter bunny-meter">
        <div class="slow-meter-top">
          <span class="slow-meter-dot" aria-hidden="true"></span>
          <span class="slow-meter-label">回弹完毕</span>
          <b class="slow-meter-pct">100%</b>
        </div>
        <div class="slow-meter-track" role="presentation"><i class="slow-meter-fill"></i></div>
      </div>
    `);

    const scene = root.querySelector('.bunny-scene');
    const wrap = root.querySelector('.bunny-wrap');
    const svg = root.querySelector('.bunny-svg');
    const bodyEl = svg.querySelector('.bunny-body');
    const torsoEl = svg.querySelector('.bunny-torso');
    const dentsLayer = svg.querySelector('.bunny-dents');
    const headFuzzLayer = svg.querySelector('.bunny-head-fuzz');
    const torsoFuzzLayer = svg.querySelector('.bunny-torso-fuzz');
    const napLayer = svg.querySelector('.bunny-nap');
    const earsGroup = svg.querySelector('.bunny-ears');
    const earsShape = earsGroup.querySelector('.bunny-ear-shape');
    const earsFuzz = earsGroup.querySelector('.bunny-ear-fuzz');
    const meterLabel = extraPanel.querySelector('.slow-meter-label');
    const meterPct = extraPanel.querySelector('.slow-meter-pct');
    const meterFill = extraPanel.querySelector('.slow-meter-fill');

    // ------------------------------------------------------------------ //
    // 毛茸茸细节：沿着轮廓长出一圈细软绒毛，身体上铺一层顺着毛流的短绒
    // ------------------------------------------------------------------ //
    function addFur(stroke, d, width, opacity) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', width.toFixed(2));
      p.setAttribute('opacity', opacity.toFixed(2));
      return p;
    }

    function addTuft(fill, d, opacity) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', fill);
      p.setAttribute('opacity', opacity.toFixed(2));
      return p;
    }

    // 沿轮廓长出一圈细软的小绒毛簇：短、密、互相压叠，边缘是蓬松的绒毛而不是一根根针
    function growEdgeFur(pathEl, layer, count, center, lenMin, lenMax, rng) {
      let total = 0;
      try {
        total = pathEl.getTotalLength();
      } catch {
        return;
      }
      if (!total) return;
      const frag = document.createDocumentFragment();
      const tones = ['#FFF6FA', '#FFE6F0', '#FFD0E2', '#FFDBE9', '#F7B9D2'];
      for (let i = 0; i < count; i += 1) {
        const t = ((i + rng() * 0.85) / count) * total;
        const p = pathEl.getPointAtLength(t);
        const q = pathEl.getPointAtLength((t + 2) % total);
        let tx = q.x - p.x;
        let ty = q.y - p.y;
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl;
        ty /= tl;
        let nx = -ty;
        let ny = tx;
        if ((p.x - center.x) * nx + (p.y - center.y) * ny < 0) {
          nx = -nx;
          ny = -ny;
        }
        // 毛发顺着轮廓有一点点倾斜，一撮压一撮
        const lean = (rng() - 0.5) * 0.9 + (ty < 0 ? 0.22 : -0.22) * (nx >= 0 ? 1 : -1);
        const ux = nx * Math.cos(lean) - ny * Math.sin(lean);
        const uy = nx * Math.sin(lean) + ny * Math.cos(lean) + 0.16;
        const ul = Math.hypot(ux, uy) || 1;
        const dx = ux / ul;
        const dy = uy / ul;
        // 与方向垂直的切向
        const px = -dy;
        const py = dx;
        const len = lenMin + rng() * (lenMax - lenMin);
        const w = 1.1 + rng() * 2.1;
        const bend = (rng() - 0.5) * len * 0.45;
        const bx = p.x - dx * 2.2;
        const by = p.y - dy * 2.2;
        const b1x = bx - px * w;
        const b1y = by - py * w;
        const b2x = bx + px * w;
        const b2y = by + py * w;
        const tx0 = p.x + dx * len + px * bend;
        const ty0 = p.y + dy * len + py * bend;
        const cax = p.x + dx * len * 0.5 + px * (bend + w * 1.15);
        const cay = p.y + dy * len * 0.5 + py * (bend + w * 1.15);
        const cbx = p.x + dx * len * 0.5 + px * (bend - w * 1.15);
        const cby = p.y + dy * len * 0.5 + py * (bend - w * 1.15);
        const d = `M${b1x.toFixed(1)} ${b1y.toFixed(1)}Q${cax.toFixed(1)} ${cay.toFixed(1)} ${tx0.toFixed(1)} ${ty0.toFixed(1)}Q${cbx.toFixed(1)} ${cby.toFixed(1)} ${b2x.toFixed(1)} ${b2y.toFixed(1)}Z`;
        frag.appendChild(addTuft(tones[Math.floor(rng() * tones.length)], d, 0.3 + rng() * 0.34));
      }
      layer.appendChild(frag);
    }

    function growNap(count, rng) {
      let inside = (x, y) => {
        try {
          return bodyEl.isPointInFill(new DOMPoint(x, y));
        } catch {
          return x > 80 && x < 320 && y > 172 && y < 349;
        }
      };
      const frag = document.createDocumentFragment();
      let made = 0;
      let guard = 0;
      while (made < count && guard < count * 8) {
        guard += 1;
        const x = 82 + rng() * 236;
        const y = 174 + rng() * 173;
        if (!inside(x, y)) continue;
        const len = 5 + rng() * 8;
        const ang = Math.PI / 2 + (rng() - 0.5) * 0.8 + (x - 200) * 0.0018;
        const bx = Math.cos(ang) * len * 0.3;
        const by = Math.sin(ang) * len * 0.3;
        const d = `M${x.toFixed(1)} ${y.toFixed(1)}q${bx.toFixed(1)} ${by.toFixed(1)} ${(Math.cos(ang) * len).toFixed(1)} ${(Math.sin(ang) * len).toFixed(1)}`;
        frag.appendChild(addFur(rng() < 0.6 ? '#FFFFFF' : '#FFB9D1', d, 1 + rng() * 1.3, 0.16 + rng() * 0.26));
        made += 1;
      }
      napLayer.appendChild(frag);
    }

    const rng = seeded(20260112);
    growEdgeFur(bodyEl, headFuzzLayer, 300, { x: 200, y: 260 }, 2.6, 7.2, rng);
    growEdgeFur(torsoEl, torsoFuzzLayer, 150, { x: 200, y: 398 }, 2.4, 6.5, rng);
    growEdgeFur(earsShape, earsFuzz, 240, { x: 200, y: 160 }, 2.2, 6.2, rng);
    growNap(170, rng);

    // ------------------------------------------------------------------ //
    // 状态与平滑形变
    // ------------------------------------------------------------------ //
    let pressCount = 0;
    let activePointer = null;
    let dragState = null;
    let pullX = 0;
    let pullY = 0;
    let biasX = 0;
    let biasY = 0;
    let targetPullX = 0;
    let targetPullY = 0;
    let healTimer = null;
    let lastPct = -1;
    let lastLabel = '';
    const shape = { total: 0, pressing: false, active: null };
    let loopId = null;
    let lastLoopTime = 0;
    // 两只耳朵是一体的：共用一份拉扯 / 回弹状态，永远一起动
    const earState = { x: 0, y: 0, st: 1, rot: 0, tx: 0, ty: 0, stt: 1, trot: 0 };
    let earDrag = null;
    let pullMode = false;
    let pressRadial = 0;
    const CX = 200;
    const CY = 286;

    const hitPath = (pathEl, x, y) => {
      try {
        return pathEl.isPointInFill(new DOMPoint(x, y));
      } catch {
        return false;
      }
    };

    function isInsideEar(x, y) {
      if (hitPath(bodyEl, x, y) || hitPath(torsoEl, x, y)) return null;
      if (hitPath(earsShape, x, y)) return x < 200 ? 'left' : 'right';
      return null;
    }

    function isInsideBunny(x, y) {
      try {
        return bodyEl.isPointInFill(new DOMPoint(x, y)) || torsoEl.isPointInFill(new DOMPoint(x, y));
      } catch {
        return x > 86 && x < 314 && y > 166 && y < 432;
      }
    }

    function updateMeter(totalDepth, pressing) {
      const pct = Math.round((1 - clamp(totalDepth, 0, 1)) * 100);
      let label = '回弹完毕';
      if (pressing) label = '正在按压…';
      else if (earDrag) label = '正在拉耳朵…';
      else if (pct < 99) label = pct <= 8 ? '刚松手，等它慢慢鼓' : '慢慢回弹中';
      if (pct !== lastPct) {
        meterPct.textContent = `${pct}%`;
        meterFill.style.width = `${pct}%`;
        lastPct = pct;
      }
      if (label !== lastLabel) {
        meterLabel.textContent = label;
        lastLabel = label;
      }
      extraPanel.classList.toggle('is-rebounding', pressing || pct < 99);
    }

    function earAtRest(e) {
      return e.x === 0 && e.y === 0 && e.st === 1 && e.rot === 0 && e.tx === 0 && e.ty === 0 && e.stt === 1 && e.trot === 0;
    }

    function applyShape(dt) {
      const k = 1.45 * Math.tanh(shape.total / 1.45);
      const active = shape.pressing ? shape.active : null;
      // 按压方向 / 位置带来的偏移和倾斜也做平滑过渡：松手（active 变空）时不会瞬间弹回去，避免形状突变
      const targetBx = active ? clamp((active.x - 200) / 140, -1, 1) : 0;
      const targetBy = active ? clamp((active.y - 280) / 160, -1, 1) : 0;
      const biasFollow = 1 - Math.exp(-dt / 0.24);
      biasX += (targetBx - biasX) * biasFollow;
      biasY += (targetBy - biasY) * biasFollow;
      if (Math.abs(targetBx) < 0.001 && Math.abs(biasX) < 0.002) biasX = 0;
      if (Math.abs(targetBy) < 0.001 && Math.abs(biasY) < 0.002) biasY = 0;
      const nx = biasX;
      const ny = biasY;
      const pulling = Math.abs(targetPullX) + Math.abs(targetPullY) > 0.5;
      const follow = 1 - Math.exp(-dt / (pulling ? 0.075 : 0.62));
      pullX += (targetPullX - pullX) * follow;
      pullY += (targetPullY - pullY) * follow;
      if (!pulling && Math.abs(targetPullX) < 0.01 && Math.abs(pullX) < 0.02) pullX = 0;
      if (!pulling && Math.abs(targetPullY) < 0.01 && Math.abs(pullY) < 0.02) pullY = 0;

      // 耳朵整体（两只耳朵一体的那一块）：拖拽时跟手，松开后慢慢回弹（tau 更大 = 更慢）
      const earFollow = 1 - Math.exp(-dt / (earDrag ? 0.07 : 0.41));
      const e = earState;
      e.x += (e.tx - e.x) * earFollow;
      e.y += (e.ty - e.y) * earFollow;
      e.st += (e.stt - e.st) * earFollow;
      e.rot += (e.trot - e.rot) * earFollow;
      if (!earDrag && Math.abs(e.tx) < 0.01 && Math.abs(e.x) < 0.02) e.x = 0;
      if (!earDrag && Math.abs(e.ty) < 0.01 && Math.abs(e.y) < 0.02) e.y = 0;
      if (!earDrag && Math.abs(e.trot) < 0.02 && Math.abs(e.rot) < 0.03) e.rot = 0;
      if (!earDrag && Math.abs(e.stt - 1) < 0.001 && Math.abs(e.st - 1) < 0.002) e.st = 1;

      if (k < 0.0005 && pullX === 0 && pullY === 0 && biasX === 0 && biasY === 0 && earAtRest(earState)) {
        wrap.style.transform = '';
        earsGroup.style.transform = '';
        scene.classList.remove('is-squishing');
        updateMeter(0, shape.pressing);
        return true;
      }

      const pull = Math.hypot(pullX, pullY);
      const pullDeg = pull > 0.05 ? (Math.atan2(pullY, pullX) * 180) / Math.PI : 0;
      const stretch = 1 + Math.min(0.3, pull * 0.0068);
      const pinch = 1 - Math.min(0.085, pull * 0.002);
      const tx = pullX + nx * 8 * k;
      const ty = pullY + ny * 5 * k;
      wrap.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${pullDeg.toFixed(2)}deg) scale(${((1 + 0.105 * k) * stretch).toFixed(4)}, ${((1 - 0.145 * k) * pinch).toFixed(4)}) rotate(${(-pullDeg).toFixed(2)}deg) rotate(${(nx * 1.8 * k).toFixed(2)}deg)`;

      const droop = 15 * k;
      const droopDrop = 6 * k;
      const droopSquash = 1 - 0.045 * k;
      const earSx = 1 / Math.sqrt(e.st);
      // 压下去时整块耳朵一起轻轻往下弯，两只耳朵始终作为一个整体不分开
      earsGroup.style.transform = `translate(${(e.x - droop * 0.05).toFixed(2)}px, ${(e.y + droopDrop).toFixed(2)}px) rotate(${(e.rot - droop * 0.1).toFixed(2)}deg) scale(${earSx.toFixed(3)}, ${(e.st * droopSquash).toFixed(3)})`;

      scene.classList.toggle('is-squishing', shape.pressing);
      updateMeter(shape.total, shape.pressing);
      return false;
    }

    function loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastLoopTime) / 1000 || 0.016));
      lastLoopTime = now;
      const resting = applyShape(dt);
      if (resting && !shape.pressing && !earDrag && engine.count() === 0) {
        loopId = null;
        return;
      }
      loopId = requestAnimationFrame(loop);
    }

    function kickLoop() {
      if (loopId == null) {
        lastLoopTime = performance.now();
        loopId = requestAnimationFrame(loop);
      }
    }

    function frame(state) {
      shape.total = state.totalDepth;
      shape.pressing = state.pressing;
      shape.active = state.active;
      kickLoop();
    }

    const surface = createSlowSurface({
      fill: `url(#${uid}-dent)`,
      rim: '#FFF7FA',
      fold: '#9C3A60',
      aspect: 0.8,
    });

    function createDent(dent) {
      const refs = surface.createDent();
      dentsLayer.appendChild(refs.el);
      return refs;
    }

    const engine = createSlowDentEngine({
      layer: dentsLayer,
      createDent,
      applyDent: surface.applyDent,
      frame,
      radius: [54, 72],
      trailRadius: [38, 50],
      trailDistance: 29,
      recovery: [1460, 2000],
      holdMs: 130,
      delayJitter: 220,
      maxDents: 200,
    });

    function onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      const ear = isInsideEar(p.x, p.y);
      if (ear) {
        event.preventDefault();
        capturePointer(svg, event);
        earDrag = { id: event.pointerId, ear, startX: p.x, startY: p.y };
        activePointer = { id: event.pointerId, ear: true };
        kickLoop();
        ctx.sound.squish(rand(1.05, 1.2));
        return;
      }
      if (!isInsideBunny(p.x, p.y)) return;
      event.preventDefault();
      capturePointer(svg, event);
      activePointer = { id: event.pointerId };
      dragState = { id: event.pointerId, startX: p.x, startY: p.y };
      pressRadial = Math.hypot(p.x - CX, p.y - CY);
      pullMode = false;
      targetPullX = 0;
      targetPullY = 0;
      pressCount += 1;
      engine.press(p.x, p.y, { angle: Math.atan2(p.y - CY, p.x - CX), force: 0.55, outward: false });
      kickLoop();
      ctx.sound.squish(rand(1.02, 1.12));
      if (pressCount % 2 === 1) ctx.sound.squeak(rand(0.95, 1.1));
    }

    function onPointerMove(event) {
      if (!activePointer || event.pointerId !== activePointer.id) return;
      const p = svgPoint(svg, event.clientX, event.clientY);
      if (earDrag) {
        const dx = p.x - earDrag.startX;
        const dy = p.y - earDrag.startY;
        const e = earState;
        // 两只耳朵一体：不管揪哪一边，整块耳朵一起被提长 / 压扁 / 歪过去
        e.tx = clamp(dx * 0.55, -34, 34);
        e.ty = clamp(dy * 0.42, -26, 24);
        e.stt = clamp(1 - dy * 0.0055 + Math.abs(dx) * 0.0012, 0.78, 1.62);
        e.trot = clamp(dx * 0.28, -15, 15);
        kickLoop();
        return;
      }
      if (dragState && dragState.id === event.pointerId) {
        targetPullX = clamp((p.x - dragState.startX) * 0.5, -40, 40);
        targetPullY = clamp((p.y - dragState.startY) * 0.46, -36, 36);
        const radial = Math.hypot(p.x - CX, p.y - CY) - pressRadial;
        if (!pullMode && radial > 10) pullMode = true;
        else if (pullMode && radial < -4) pullMode = false;
      }
      engine.move(clamp(p.x, 86, 314), clamp(p.y, 152, 398), { trail: true, outward: pullMode });
      kickLoop();
    }

    function endPress(event) {
      if (!activePointer || (event && event.pointerId !== activePointer.id)) return;
      if (earDrag) {
        earDrag = null;
        activePointer = null;
        Object.assign(earState, { tx: 0, ty: 0, stt: 1, trot: 0 });
        kickLoop();
        return;
      }
      activePointer = null;
      dragState = null;
      targetPullX = 0;
      targetPullY = 0;
      pullMode = false;
      engine.release();
      kickLoop();
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', endPress);
    svg.addEventListener('pointercancel', endPress);
    svg.addEventListener('lostpointercapture', endPress);

    return {
      reset() {
        activePointer = null;
        dragState = null;
        earDrag = null;
        targetPullX = 0;
        targetPullY = 0;
        pullX = 0;
        pullY = 0;
        biasX = 0;
        biasY = 0;
        pullMode = false;
        pressCount = 0;
        Object.assign(earState, { x: 0, y: 0, st: 1, rot: 0, tx: 0, ty: 0, stt: 1, trot: 0 });
        if (loopId != null) cancelAnimationFrame(loopId);
        loopId = null;
        shape.total = 0;
        shape.pressing = false;
        shape.active = null;
        engine.reset();
        wrap.style.transform = '';
        earsGroup.style.transform = '';
        scene.classList.remove('is-healed');
        void scene.offsetWidth;
        scene.classList.add('is-healed');
        if (healTimer) clearTimeout(healTimer);
        healTimer = window.setTimeout(() => {
          scene.classList.remove('is-healed');
          healTimer = null;
        }, 540);
        updateMeter(0, false);
      },
      destroy() {
        activePointer = null;
        earDrag = null;
        engine.destroy();
        if (loopId != null) cancelAnimationFrame(loopId);
        loopId = null;
        if (healTimer) clearTimeout(healTimer);
      },
    };
  },
};

export default meta;
