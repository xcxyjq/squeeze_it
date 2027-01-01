// 图鉴 / 首屏 / 手感卡片共用的小插画（纯内联 SVG，无需任何图片资源）
import { nextUid, smoothClosedPath } from './utils.js';

/** 圆角胖星星：所有星角都是圆弧，没有尖角 */
function puffyStar(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.8;
    const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return smoothClosedPath(pts, 0.5);
}

const DEFS = `
<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="pg-egg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FCFDF9"/><stop offset=".55" stop-color="#DDEBE4"/><stop offset="1" stop-color="#B4D5CB"/>
    </linearGradient>
    <linearGradient id="pg-dolphin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#D9F0FF"/><stop offset="1" stop-color="#8CCBF5"/>
    </linearGradient>
    <linearGradient id="pg-soda" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E9FFFA"/><stop offset=".5" stop-color="#9FE9DC"/><stop offset="1" stop-color="#5FD0C0"/>
    </linearGradient>
    <linearGradient id="pg-luminol" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D8FFF9"/><stop offset=".5" stop-color="#5CE6FF"/><stop offset="1" stop-color="#2A8FD6"/>
    </linearGradient>
    <radialGradient id="pg-glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#7CFFEA" stop-opacity=".9"/><stop offset="1" stop-color="#7CFFEA" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pg-sauce" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE28A"/><stop offset="1" stop-color="#E8A02E"/>
    </linearGradient>
    <linearGradient id="pg-mint-fill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#DFFFF2"/><stop offset="1" stop-color="#6CC7A7"/>
    </linearGradient>
    <linearGradient id="pg-choco-yellow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FBD17B"/><stop offset="1" stop-color="#E6A143"/>
    </linearGradient>
    <linearGradient id="pg-choco-cream" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF9EE"/><stop offset="1" stop-color="#EED8BA"/>
    </linearGradient>
    <linearGradient id="pg-choco-mint" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C1F1DF"/><stop offset="1" stop-color="#7BCDB4"/>
    </linearGradient>
    <linearGradient id="pg-choco-dark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#80503F"/><stop offset="1" stop-color="#4D2B23"/>
    </linearGradient>
    <linearGradient id="pg-milk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFB"/><stop offset="1" stop-color="#F2DFC8"/>
    </linearGradient>
    <linearGradient id="pg-crust" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F0BC73"/><stop offset="1" stop-color="#CF8A45"/>
    </linearGradient>
    <linearGradient id="pg-crumb" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF9EA"/><stop offset="1" stop-color="#FBE4B9"/>
    </linearGradient>
    <linearGradient id="pg-bunny" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFDDE9"/><stop offset="1" stop-color="#FFD3E3"/>
    </linearGradient>
    <linearGradient id="pg-bunny-face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFDDE9"/><stop offset="1" stop-color="#FFD3E3"/>
    </linearGradient>
    <linearGradient id="pg-paw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F8DFFC"/><stop offset="1" stop-color="#DEA6EC"/>
    </linearGradient>
    <linearGradient id="pg-bean" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFA9C0"/><stop offset="1" stop-color="#F26A92"/>
    </linearGradient>
    <radialGradient id="pg-sweet" cx=".4" cy=".34" r=".74">
      <stop offset="0" stop-color="#FFE8B4"/><stop offset=".55" stop-color="#F9B24A"/><stop offset="1" stop-color="#E3882C"/>
    </radialGradient>
    <radialGradient id="pg-sweet-purple" cx=".4" cy=".34" r=".74">
      <stop offset="0" stop-color="#F7E8FF"/><stop offset=".55" stop-color="#CD9FF2"/><stop offset="1" stop-color="#9A63CC"/>
    </radialGradient>
    <linearGradient id="pg-dough" x1=".15" y1="0" x2=".85" y2="1">
      <stop offset="0" stop-color="#E9FCFB"/><stop offset=".3" stop-color="#8CE1DC"/><stop offset=".58" stop-color="#4FBCBF"/><stop offset=".8" stop-color="#A9E8E3"/><stop offset="1" stop-color="#3FAFB6"/>
    </linearGradient>
  </defs>
</svg>`;

export function ensurePreviewDefs() {
  if (document.getElementById('preview-global-defs')) return;
  const holder = document.createElement('div');
  holder.id = 'preview-global-defs';
  holder.innerHTML = DEFS;
  document.body.prepend(holder);
}

const wrappers = {
  'duck-egg': () => `
    <ellipse cx="60" cy="106" rx="35" ry="6" fill="#3a2b12" opacity=".12"/>
    <path d="M60 13C78 13 95 47 95 75C95 94 80 107 60 107C40 107 25 94 25 75C25 47 42 13 60 13Z" fill="url(#pg-egg)"/>
    <ellipse cx="45" cy="41" rx="8" ry="14" transform="rotate(-20 45 41)" fill="#fff" opacity=".62"/>
    <g fill="#9DB5AB" opacity=".55">
      <circle cx="35" cy="68" r="1.6"/><circle cx="39" cy="88" r="2"/><circle cx="72" cy="95" r="1.4"/>
      <circle cx="86" cy="62" r="1.7"/><circle cx="56" cy="31" r="1.3"/><circle cx="76" cy="78" r="1.2"/>
    </g>
    <path d="M46 49l9 8-7 9 11 6-5 10 10 7-4 9 8 6" fill="none" stroke="#6E685B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M55 66l12-2M57 82l8 2" stroke="#6E685B" stroke-width="1.8" stroke-linecap="round" opacity=".72"/>
    <g transform="rotate(12 86 38)">
      <circle cx="86" cy="38" r="13" fill="#FF9E45" stroke="#FFF8E7" stroke-width="2.5"/>
      <text x="86" y="42.5" text-anchor="middle" font-size="12" font-weight="800" fill="#572B09">油</text>
    </g>`,

  dolphin: () => `
    <ellipse cx="60" cy="112" rx="40" ry="6" fill="#0D3A57" opacity=".12"/>
    <path d="M32 40C23 35 13 28 5 18C11 33 13 48 13 62C13 76 11 90 5 104C13 94 23 88 32 84Z" fill="#EFF6FC" stroke="#C0D1E0" stroke-width="2"/>
    <path d="M88 40C97 35 107 28 115 18C109 33 107 48 107 62C107 76 109 90 115 104C107 94 97 88 88 84Z" fill="#EFF6FC" stroke="#C0D1E0" stroke-width="2"/>
    <path d="M35 32C45 22 75 22 85 32C94 40 96 70 94 88C92 99 78 104 60 104C42 104 28 99 26 88C24 70 26 40 35 32Z" fill="#E9F6FF" stroke="#A7D4F2" stroke-width="2"/>
    <ellipse cx="42" cy="42" rx="14" ry="5" transform="rotate(-28 42 42)" fill="#fff" opacity=".72"/>
    <ellipse cx="80" cy="88" rx="14" ry="5" transform="rotate(14 80 88)" fill="#86C9F5" opacity=".4"/>
    <g fill="#3D4A55"><ellipse cx="46" cy="62" rx="4" ry="5"/><ellipse cx="74" cy="62" rx="4" ry="5"/></g>
    <g fill="#fff"><circle cx="47.5" cy="60.5" r="1.4"/><circle cx="75.5" cy="60.5" r="1.4"/></g>
    <ellipse cx="60" cy="72" rx="5.5" ry="4" fill="#4A5661"/>
    <ellipse cx="36" cy="76" rx="7" ry="3.6" fill="#FFB3C5" opacity=".75"/><ellipse cx="84" cy="76" rx="7" ry="3.6" fill="#FFB3C5" opacity=".75"/>
    <path d="M55 80c3 3 7 3 10 0M60 77v4" fill="none" stroke="#5C7486" stroke-width="1.6" stroke-linecap="round"/>
    <g fill="none" stroke="#A7D4F2" stroke-width="1.6" stroke-linecap="round" opacity=".8">
      <path d="M24 68l8 2M24 76l8-1M96 68l-8 2M96 76l-8-1"/>
    </g>
    <path d="M36 34C45 26 72 26 82 34" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,

  'soda-bubbles': () => `
    <ellipse cx="60" cy="110" rx="38" ry="5" fill="#0E4C48" opacity=".14"/>
    <path d="M16 76C16 46 34 26 60 26C86 26 104 46 104 76C104 94 86 104 60 104C34 104 16 94 16 76Z" fill="url(#pg-soda)" stroke="#A9EEE2" stroke-width="2"/>
    <path d="M25 66C32 43 46 31 60 31C74 31 88 43 95 66" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 5" opacity=".7"/>
    <path d="${puffyStar(40, 64, 10)}" fill="#D6E8FF" stroke="#9EC8FA" stroke-width="1.4"/>
    <path d="M71 54C80 50 90 56 90 66C90 74 82 78 74 75C68 72 66 62 71 54Z" fill="#FFF3BF" stroke="#EFD07A" stroke-width="1.3"/>
    <path d="M62 82c-7-6-14 0-10 6 3 5 9 4 10 8 1-4 7-3 10-8 4-6-3-12-10-6Z" fill="#FFD7E6" stroke="#F0A3C4" stroke-width="1.2"/>
    <path d="M36 83c-3-7-9-7-11-2-1 5 4 7 6 10 2-3 7-5 5-8Z" fill="#E6D9FF" stroke="#B9A1EE" stroke-width="1.2"/>
    <g fill="#fff" opacity=".95"><circle cx="76" cy="88" r="3.2"/><circle cx="92" cy="86" r="2.2"/><circle cx="26" cy="86" r="2.6"/><circle cx="30" cy="52" r="2"/></g>
    <path d="M30 36C40 30 56 29 70 31" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>`,

  luminol: () => `
    <rect x="6" y="8" width="108" height="104" rx="20" fill="#14203F"/>
    <circle cx="60" cy="62" r="46" fill="url(#pg-glow)"/>
    <path d="M18 78C18 46 36 26 60 26C84 26 102 46 102 78C102 94 84 104 60 104C36 104 18 94 18 78Z" fill="url(#pg-luminol)" stroke="#C8FFF8" stroke-width="2"/>
    <path d="M26 64C32 42 46 30 60 30C74 30 88 42 94 64" fill="none" stroke="#E9FFFC" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 5" opacity=".8"/>
    <path d="${puffyStar(45, 64, 10)}" fill="#EFFFFB" stroke="#9FE4E8" stroke-width="1.2"/>
    <ellipse cx="78" cy="64" rx="8" ry="8" fill="#D8F3FF" stroke="#9FDCEC" stroke-width="1.2"/>
    <ellipse cx="83" cy="59" rx="3" ry="8" fill="url(#pg-luminol)"/>
    <path d="M64 86c0-4 5-7 9-5 1-4 7-5 10-1 4 0 6 4 3 6-4 3-14 3-22 0Z" fill="#DFFFF9" stroke="#9FE4E8" stroke-width="1.2"/>
    <g fill="none" stroke="#fff" stroke-width="1.8" opacity=".95">
      <circle cx="34" cy="84" r="4"/><circle cx="90" cy="88" r="3"/><circle cx="72" cy="94" r="2"/>
    </g>
    <g fill="#E9FFFC"><circle cx="92" cy="46" r="3"/><circle cx="84" cy="38" r="1.8" opacity=".8"/><circle cx="26" cy="52" r="2.2" opacity=".8"/><circle cx="32" cy="44" r="1.4" opacity=".7"/></g>`,

  'osmanthus-ball': () => `
    <ellipse cx="60" cy="110" rx="46" ry="6" fill="#5A3710" opacity=".14"/>
    <path d="M20 34C34 24 86 24 100 34C108 40 110 64 109 82C108 98 94 106 78 107C62 108 46 108 34 106C20 104 12 96 11 80C10 64 12 40 20 34Z" fill="url(#pg-sauce)" stroke="#E3B45C" stroke-width="2"/>
    <ellipse cx="34" cy="45" rx="15" ry="5" transform="rotate(-18 34 45)" fill="#FFF3C4" opacity=".55"/>
    <g stroke="#E8D2A8" stroke-width="1.8" fill="url(#pg-choco-cream)">
      <circle cx="34" cy="66" r="14"/><circle cx="66" cy="58" r="15"/><circle cx="90" cy="76" r="13"/>
      <circle cx="47" cy="88" r="13"/><circle cx="74" cy="90" r="12"/>
    </g>
    <g fill="#F29A2E"><circle cx="24" cy="46" r="3"/><circle cx="94" cy="54" r="2.6"/><circle cx="58" cy="42" r="2.4"/></g>
    <g fill="#FFD773"><circle cx="24" cy="46" r="1.4"/><circle cx="94" cy="54" r="1.2"/><circle cx="58" cy="42" r="1.1"/></g>
    <path d="M18 36C34 26 86 26 102 36C108 42 110 64 108 82" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
    <rect x="74" y="28" width="26" height="9" rx="4.5" fill="#FFF6DE" stroke="#DDB25E" stroke-width="1.2"/>`,

  'mint-choco': () => `
    <ellipse cx="60" cy="110" rx="44" ry="6" fill="#1F3F32" opacity=".14"/>
    <path d="M16 32C30 22 86 22 102 32C110 40 110 68 108 84C106 100 90 108 60 108C30 108 16 100 14 84C12 68 12 40 16 32Z" fill="url(#pg-choco-mint)" stroke="#7CC8AC" stroke-width="2"/>
    <ellipse cx="34" cy="44" rx="15" ry="5" transform="rotate(-24 34 44)" fill="#fff" opacity=".5"/>
    <g stroke="#3A1E17" stroke-width="2">
      <rect x="18" y="20" width="40" height="42" rx="12" fill="url(#pg-choco-dark)"/>
      <rect x="62" y="20" width="40" height="42" rx="12" fill="url(#pg-choco-dark)"/>
      <rect x="20" y="66" width="38" height="38" rx="11" fill="url(#pg-choco-dark)"/>
      <rect x="62" y="66" width="40" height="38" rx="11" fill="url(#pg-choco-dark)"/>
    </g>
    <g fill="url(#pg-mint-fill)">
      <path d="M30 38C36 34 44 38 44 46C44 53 38 58 32 55C27 52 26 44 30 38Z"/>
      <path d="M74 38C80 34 88 38 88 46C88 53 82 58 76 55C71 52 70 44 74 38Z"/>
      <path d="M32 80C38 76 46 80 46 87C46 92 40 96 34 94C29 91 28 85 32 80Z"/>
      <path d="M74 80C80 76 88 80 88 87C88 92 82 96 76 94C71 91 70 85 74 80Z"/>
    </g>
    <g fill="none" stroke="#FFF4DC" stroke-width="1.4" stroke-linecap="round" opacity=".7">
      <path d="M29 38l4 6-3 5"/><path d="M73 38l4 6-3 5"/><path d="M31 80l4 5-3 5"/><path d="M73 80l4 5-3 5"/>
    </g>
    <path d="M59 17V108" stroke="#F2FFF9" stroke-width="2.4" opacity=".55"/>
    <path d="M13 61C40 58 80 64 110 61" stroke="#F2FFF9" stroke-width="2.4" opacity=".55"/>
    <rect x="74" y="26" width="24" height="9" rx="4.5" fill="#F2FFF9" stroke="#8CCFB6" stroke-width="1.2"/>
    <path d="M24 23c5-6 13-5 17 0-6 3-12 3-17 0Z" fill="#9FE6CC"/>`,

  'milk-stick': () => `
    <ellipse cx="60" cy="110" rx="48" ry="5" fill="#5C231D" opacity=".12"/>
    <path d="M18 34C30 24 90 24 102 34C110 42 110 72 108 88C106 104 88 110 60 110C32 110 14 104 12 88C10 72 10 42 18 34Z" fill="url(#pg-milk)" stroke="#D9BFA2" stroke-width="2"/>
    <ellipse cx="32" cy="42" rx="15" ry="5" transform="rotate(-18 32 42)" fill="#fff" opacity=".72"/>
    <g stroke="#E3C9AA" stroke-width="1.2">
      <rect x="24" y="37" width="13" height="61" rx="6.5" fill="#FFFDF7"/>
      <rect x="39" y="36" width="13" height="63" rx="6.5" fill="#FFFDF7"/>
      <rect x="54" y="35" width="13" height="65" rx="6.5" fill="#FFFDF7"/>
      <rect x="69" y="36" width="13" height="63" rx="6.5" fill="#FFFDF7"/>
      <rect x="84" y="37" width="13" height="61" rx="6.5" fill="#FFFDF7"/>
    </g>
    <g fill="#D98078" opacity=".85">
      <ellipse cx="31" cy="56" rx="3.6" ry="2.4" transform="rotate(-22 31 56)"/>
      <ellipse cx="45" cy="72" rx="3.6" ry="2.4" transform="rotate(14 45 72)"/>
      <ellipse cx="61" cy="60" rx="4" ry="2.6" transform="rotate(-10 61 60)"/>
      <ellipse cx="76" cy="80" rx="3.8" ry="2.4" transform="rotate(18 76 80)"/>
      <ellipse cx="90" cy="58" rx="3.4" ry="2.2" transform="rotate(-16 90 58)"/>
    </g>
    <g fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity=".82">
      <path d="M38 34C39 58 37 84 38 100"/><path d="M53 32C54 58 52 86 53 102"/><path d="M68 32C69 58 67 86 68 102"/><path d="M83 34C84 58 82 84 83 100"/>
    </g>
    <rect x="46" y="26" width="28" height="9" rx="4.5" fill="#FFF7F1" stroke="#D9B0A0" stroke-width="1.2"/>`,

  'sweet-potato': () => `
    <ellipse cx="60" cy="110" rx="44" ry="6" fill="#6B2E12" opacity=".14"/>
    <path d="M12 86C24 78 96 78 108 86C112 98 98 106 60 106C22 106 8 98 12 86Z" fill="#F8EBD6" stroke="#E4D2B6" stroke-width="1.8"/>
    <g transform="rotate(-16 42 64)">
      <ellipse cx="42" cy="64" rx="20" ry="31" fill="url(#pg-crust)" stroke="#7B4527" stroke-width="2"/>
      <ellipse cx="36" cy="52" rx="6" ry="11" fill="#FFD89A" opacity=".45"/>
      <path d="M42 39C50 49 50 64 43 81C40 88 37 92 36 93C30 80 28 58 34 43Z" fill="url(#pg-sweet)"/>
      <path d="M42 43l4 8-3 8 4 9" fill="none" stroke="#FFF3D2" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
    </g>
    <g transform="rotate(14 80 66)">
      <ellipse cx="80" cy="66" rx="19" ry="30" fill="url(#pg-crust)" stroke="#7B4527" stroke-width="2"/>
      <ellipse cx="75" cy="54" rx="5" ry="10" fill="#FFD89A" opacity=".4"/>
      <path d="M80 43C87 52 87 66 81 81C78 88 76 91 75 92C69 80 68 61 72 47Z" fill="url(#pg-sweet-purple)"/>
      <path d="M80 47l3 8-2 7 3 8" fill="none" stroke="#FBEFFF" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
    </g>
    <path d="M20 84C40 78 82 78 102 84" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round" opacity=".55"/>`,

  bread: () => `
    <ellipse cx="60" cy="108" rx="36" ry="6" fill="#5a3816" opacity=".12"/>
    <path d="M35 106C31 106 29 102 29 98L29 67C21 60 18 49 23 40C30 27 44 22 60 22C76 22 90 27 97 40C102 49 99 60 91 67L91 98C91 102 89 106 85 106Z" fill="url(#pg-crust)"/>
    <path d="M37 104C34.5 104 34 101 34 98L34 65.5C27 59 24.5 50 29 43C34.5 32.5 46 27 60 27C74 27 85.5 32.5 91 43C95.5 50 93 59 86 65.5L86 98C86 101 85.5 104 83 104Z" fill="url(#pg-crumb)"/>
    <g fill="#E8C99A" opacity=".8">
      <circle cx="40" cy="54" r="2"/><circle cx="77" cy="47" r="1.8"/><circle cx="83" cy="88" r="2.2"/><circle cx="39" cy="88" r="1.6"/><circle cx="73" cy="94" r="1.5"/>
    </g>
    <g transform="rotate(-8 60 52)"><rect x="48" y="44" width="24" height="17" rx="4" fill="#FFE089" stroke="#F0B94A" stroke-width="2"/><path d="M52 48h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>
    <g fill="#5B3D2A"><ellipse cx="47" cy="80" rx="2.8" ry="3.5"/><ellipse cx="73" cy="80" rx="2.8" ry="3.5"/></g>
    <path d="M55 86c2 4 8 4 10 0" fill="none" stroke="#5B3D2A" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="39" cy="88" rx="5" ry="3.2" fill="#FF9E8C" opacity=".55"/><ellipse cx="81" cy="88" rx="5" ry="3.2" fill="#FF9E8C" opacity=".55"/>`,

  bunny: () => `
    <ellipse cx="60" cy="108" rx="32" ry="5.5" fill="#62253b" opacity=".11"/>
    <g>
      <path d="M33 52.5C31.3 49.8 28.9 48.6 27.1 45.9C25.3 43.2 23.3 39.5 22.2 36.4C21.1 33.2 20.8 29.9 20.6 27C20.4 24.1 20.5 21.1 20.8 18.8C21.1 16.6 21.8 15.1 22.7 13.5C23.6 11.9 24.6 10.7 26 9.4C27.4 8.1 29.7 6.6 31.4 5.6C33.1 4.6 34.5 3.8 36.2 3.3C37.9 2.8 39.6 2.4 41.6 2.3C43.6 2.2 46.1 2.2 48.1 2.5C50.1 2.8 51.5 2.9 53.5 3.8C55.5 4.6 57.8 7.6 60 7.6C62.2 7.6 64.5 4.6 66.5 3.8C68.5 2.9 69.9 2.8 71.9 2.5C73.9 2.2 76.4 2.2 78.4 2.3C80.4 2.4 82.1 2.8 83.8 3.3C85.5 3.8 86.9 4.6 88.6 5.6C90.3 6.6 92.5 8.1 94 9.4C95.5 10.7 96.4 11.9 97.3 13.5C98.2 15.1 98.8 16.6 99.2 18.8C99.6 21.1 99.6 24.1 99.4 27C99.2 29.9 98.9 33.2 97.8 36.4C96.7 39.5 94.7 43.2 92.9 45.9C91.1 48.6 88.7 49.8 87 52.5C85.3 55.2 84 58.3 82.7 62.2C81.4 66.1 80.8 72.2 78.9 76C77 79.8 74.5 83.1 71.3 85.1C68.1 87.1 63.8 88.2 60 88.2C56.2 88.2 51.9 87.1 48.7 85.1C45.6 83.1 43 79.8 41.1 76C39.2 72.2 38.6 66.1 37.3 62.2C35.9 58.3 34.7 55.2 33 52.5Z" fill="url(#pg-bunny)"/>
      <path d="M45.4 54.5C44.1 53.8 42.4 52.5 41.1 50.5C39.9 48.5 38.4 45.4 37.9 42.8C37.4 40.1 37.6 37.6 37.9 34.6C38.2 31.6 38.6 27.8 39.5 24.9C40.4 22 41.9 19.1 43.3 17.3C44.7 15.5 46.7 14.3 48.1 14.2C49.5 14.1 50.8 15.2 51.9 16.8C53 18.4 54.1 21.3 54.6 23.9C55.1 26.4 55.3 29.2 55.1 32.1C54.9 35 54.2 38.3 53.5 41.3C52.8 44.3 51.6 47.7 50.8 49.9C50 52.1 49.6 53.7 48.7 54.5C47.8 55.3 46.7 55.2 45.4 54.5Z" transform="translate(-2.7 0) rotate(-15 46.5 36)" fill="#FF93B4" opacity=".68"/>
      <path d="M71.3 54.5C70.4 53.7 70 52.1 69.2 49.9C68.4 47.7 67.2 44.3 66.5 41.3C65.8 38.3 65.1 35 64.9 32.1C64.7 29.2 64.9 26.4 65.4 23.9C65.9 21.3 67 18.4 68.1 16.8C69.2 15.2 70.5 14.1 71.9 14.2C73.3 14.3 75.3 15.5 76.7 17.3C78.1 19.1 79.6 22 80.5 24.9C81.4 27.8 81.8 31.6 82.1 34.6C82.4 37.6 82.6 40.1 82.1 42.8C81.6 45.4 80.2 48.5 78.9 50.5C77.7 52.5 75.9 53.8 74.6 54.5C73.3 55.2 72.2 55.3 71.3 54.5Z" transform="translate(2.7 0) rotate(15 73.5 36)" fill="#FF93B4" opacity=".68"/>
    </g>
    <g fill="none" stroke="#FFE6EF" stroke-width="1.7" stroke-linecap="round">
      <path d="M22 42l-4-2M22 52l-4 1M34 24l-3-3M46 9l-1-4M74 9l1-4M86 24l3-3M98 42l4-2M98 52l4 1"/>
    </g>
    <path d="M60 69C69 69 76 72 81 75C83 76 84 79 84 81L84 88C84 91 82 94 79 94C77 94 75 91 75 88L75 98C75 101 74 103 70 104C66 105 62 103 60 100C58 103 54 105 50 104C46 103 45 101 45 98L45 88C45 91 43 94 41 94C38 94 36 91 36 88L36 81C36 79 37 76 39 75C44 72 51 69 60 69Z" fill="url(#pg-bunny)"/>
    <ellipse cx="60" cy="65.8" rx="32.4" ry="22.2" fill="url(#pg-bunny-face)"/>
    <ellipse cx="46" cy="55" rx="12" ry="5.2" fill="#fff" opacity=".12"/>
    <g fill="#C98282"><ellipse cx="47" cy="66.8" rx="3.4" ry="3.4"/><ellipse cx="73" cy="66.8" rx="3.4" ry="3.4"/></g>
    <ellipse cx="40.6" cy="73" rx="5.3" ry="4" fill="#EF8AAE" opacity=".3"/><ellipse cx="79.4" cy="73" rx="5.3" ry="4" fill="#EF8AAE" opacity=".3"/>
    <path d="M56.1 67.5C56.9 66.4 63.1 66.4 63.9 67.5C64.7 68.3 64.2 69.4 63.1 70.1C62.2 70.8 61.1 71.7 60 71.7C58.9 71.7 57.8 70.8 56.9 70.1C55.8 69.4 55.3 68.3 56.1 67.5Z" fill="#FF8FB8"/>`,

  'dough-ball': () => {
    const uid = nextUid('dough');
    return `
    <ellipse cx="60" cy="107" rx="35" ry="6" fill="#1D5E66" opacity=".15"/>
    <g clip-path="url(#${uid})">
      <rect x="13" y="13" width="94" height="94" fill="url(#pg-dough)"/>
      <path d="M10 46C30 20 44 68 62 42S94 34 112 54" fill="none" stroke="#E9FCFB" stroke-width="11" stroke-linecap="round" opacity=".78"/>
      <path d="M14 78C34 54 52 92 72 74S94 74 108 88" fill="none" stroke="#3FAFB6" stroke-width="9" stroke-linecap="round" opacity=".65"/>
      <path d="M24 26C40 42 42 66 30 96" fill="none" stroke="#D4F6F2" stroke-width="6" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="44" cy="72" rx="12" ry="9" fill="#1D6E6A" opacity=".35"/>
      <ellipse cx="46" cy="74" rx="7" ry="5" fill="#14565D" opacity=".32"/>
      <ellipse cx="78" cy="50" rx="9" ry="7" fill="#1D6E6A" opacity=".28"/>
    </g>
    <circle cx="60" cy="60" r="46" fill="none" stroke="#fff" stroke-width="2.5" opacity=".78"/>
    <ellipse cx="43" cy="37" rx="13" ry="8" transform="rotate(-32 43 37)" fill="#fff" opacity=".58"/>
    <defs><clipPath id="${uid}"><circle cx="60" cy="60" r="46"/></clipPath></defs>`;
  },

  'silicone-paw': () => `
    <ellipse cx="60" cy="106" rx="38" ry="6" fill="#352466" opacity=".13"/>
    <path d="M13 78C13 59 30 50 47 51L59 45L73 51C90 50 107 59 107 78C107 96 91 104 74 104H46C29 104 13 96 13 78Z" fill="url(#pg-paw)"/>
    <g fill="url(#pg-paw)">
      <ellipse cx="24" cy="42" rx="12.5" ry="16.5" transform="rotate(-24 24 42)"/>
      <ellipse cx="47" cy="27" rx="12.8" ry="17.5" transform="rotate(-7 47 27)"/>
      <ellipse cx="73" cy="27" rx="12.8" ry="17.5" transform="rotate(7 73 27)"/>
      <ellipse cx="96" cy="42" rx="12.5" ry="16.5" transform="rotate(24 96 42)"/>
    </g>
    <g fill="url(#pg-bean)">
      <ellipse cx="24.5" cy="46" rx="6.8" ry="9" transform="rotate(-24 24.5 46)"/>
      <ellipse cx="47.5" cy="32" rx="7" ry="9.5" transform="rotate(-7 47.5 32)"/>
      <ellipse cx="72.5" cy="32" rx="7" ry="9.5" transform="rotate(7 72.5 32)"/>
      <ellipse cx="95.5" cy="46" rx="6.8" ry="9" transform="rotate(24 95.5 46)"/>
      <path d="M60 67C68 63 80 68 78 79C77 88 68 92 60 98C52 92 43 88 42 79C40 68 52 63 60 67Z"/>
    </g>
    <g fill="#fff" opacity=".55">
      <ellipse cx="22" cy="41.5" rx="2.2" ry="3" transform="rotate(-24 22 41.5)"/>
      <ellipse cx="45" cy="27.5" rx="2.2" ry="3.2" transform="rotate(-7 45 27.5)"/>
      <ellipse cx="70" cy="27.5" rx="2.2" ry="3.2" transform="rotate(7 70 27.5)"/>
      <ellipse cx="93.5" cy="41.5" rx="2.2" ry="3" transform="rotate(24 93.5 41.5)"/>
      <ellipse cx="55" cy="73" rx="4" ry="5.5" transform="rotate(-20 55 73)"/>
    </g>`,
};

export function previewSvg(id) {
  const render = wrappers[id];
  if (!render) return '';
  return `<svg class="preview-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">${render()}</svg>`;
}
