// 捏它吧 · 主程序：图鉴、筛选、工作台切换（保留每款捏坏的状态）、音效、访客统计与页面小交互
import { CATEGORIES, CATEGORY_ORDER, clamp, formatNumber, prefersReducedMotion, pick, rand } from './utils.js';
import { SoundEngine } from './audio.js?v=20270101r';
import { ensurePreviewDefs, previewSvg } from './previews.js?v=20270101r';
import { initComments } from './comments.js';

import duckEgg from './toys/duckEgg.js?v=20270101r';
import dolphin from './toys/dolphin.js?v=20270101r';
import sodaBubbles from './toys/sodaBubbles.js?v=20270101r';
import osmanthusBall from './toys/osmanthusBall.js?v=20270101r';
import mintChoco from './toys/mintChoco.js?v=20270101r';
import milkStick from './toys/milkStick.js?v=20270101r';
import sweetPotato from './toys/sweetPotato.js?v=20270101r';
import luminol from './toys/luminol.js?v=20270101r';
import bread from './toys/bread.js?v=20270101r';
import bunny from './toys/bunny.js?v=20270101r';
import doughBall from './toys/doughBall.js?v=20270101r';
import siliconePaw from './toys/siliconePaw.js?v=20270101r';

const TOYS = [duckEgg, sweetPotato, dolphin, sodaBubbles, luminol, osmanthusBall, mintChoco, milkStick, bread, bunny, doughBall, siliconePaw];
const PREFS_KEY = 'squeeze-lab-prefs-v1';
const VISIT_NAMESPACE = 'squeeze-it-lab-site-2026';
const CHECK_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.2l2.6 2.6L10 3.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const els = {
  html: document.documentElement,
  header: $('#siteHeader'),
  visitorChip: $('#visitorChip'),
  boardStatus: $('#boardStatus'),
  heroResetBtn: $('#heroResetBtn'),
  stageCard: $('#stageCard'),
  stageCategory: $('#stageCategory'),
  stageName: $('#stageName'),
  soundBtn: $('#soundBtn'),
  toyStage: $('#toyStage'),
  stageWord: $('#stageWord'),
  toyMount: $('#toyMount'),
  toyExtra: $('#toyExtra'),
  floatLayer: $('#floatLayer'),
  squishCount: $('#squishCount'),
  squishCountWrap: $('.squish-count'),
  resetBtn: $('#resetBtn'),
  resetBtnIcon: $('#resetBtn svg'),
  randomBtn: $('#randomBtn'),
  filterRow: $('#filterRow'),
  toyList: $('#toyList'),
  toast: $('#toast'),
  navLinks: $$('.nav-link'),
  textureCards: $$('.texture-card'),
  revealEls: $$('.reveal'),
};

let prefs = loadPrefs();
let currentToyId = null;
let currentInstance = null;
let currentSquishCount = 0;
const instances = new Map();
let mountingExtraWrap = null;
let activeFilter = 'all';
let toastTimer = null;
let bumpTimer = null;
let spinTimer = null;

const sound = new SoundEngine(prefs.sound !== false);
const ctx = {
  sound,
  prefs,
  savePrefs,
  // 换色后相当于换了一只新的捏捏，重新给当前脆皮款装上“敲一敲”
  refreshKnock() {
    const entry = instances.get(currentToyId);
    if (!entry) return;
    entry.knocked = false;
    entry.installKnockButton?.();
  },
  setExtra(markup) {
    const target = mountingExtraWrap || els.toyExtra;
    target.innerHTML = markup;
    return target.firstElementChild;
  },
  popText(text, clientX, clientY, variant = '') {
    const rect = els.toyStage.getBoundingClientRect();
    const node = document.createElement('span');
    node.className = `pop-text${variant ? ` ${variant}` : ''}`;
    node.textContent = text;
    node.style.left = `${clamp(clientX - rect.left, 44, rect.width - 44).toFixed(1)}px`;
    node.style.top = `${clamp(clientY - rect.top, 48, rect.height - 64).toFixed(1)}px`;
    node.style.setProperty('--tilt', `${rand(-9, 9).toFixed(1)}deg`);
    node.style.setProperty('--dx', `${rand(-26, 26).toFixed(0)}px`);
    els.floatLayer.appendChild(node);
    const remove = () => node.remove();
    node.addEventListener('animationend', remove, { once: true });
    window.setTimeout(remove, 1400);
  },
  spawnBurst(clientX, clientY, options = {}) {
    const { count = 6, colors = ['#FFFFFF'], spread = 60, size = [3, 7], shape = 'circle' } = options;
    const rect = els.toyStage.getBoundingClientRect();
    const originX = clamp(clientX - rect.left, 4, rect.width - 4);
    const originY = clamp(clientY - rect.top, 4, rect.height - 4);
    for (let i = 0; i < count; i += 1) {
      const bit = document.createElement('i');
      bit.className = 'burst-bit';
      const angle = rand(0, Math.PI * 2);
      const dist = spread * rand(0.35, 1);
      const s = rand(size[0], size[1]);
      const w = shape === 'square' ? s * rand(0.8, 1.35) : s;
      const h = shape === 'square' ? s * rand(0.7, 1.2) : s;
      bit.style.left = `${(originX + rand(-8, 8)).toFixed(1)}px`;
      bit.style.top = `${(originY + rand(-8, 8)).toFixed(1)}px`;
      bit.style.width = `${w.toFixed(1)}px`;
      bit.style.height = `${h.toFixed(1)}px`;
      bit.style.background = pick(colors);
      bit.style.borderRadius = shape === 'square' ? '2px' : '50%';
      bit.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      bit.style.setProperty('--dy', `${(Math.sin(angle) * dist - rand(8, 26)).toFixed(1)}px`);
      bit.style.setProperty('--rot', `${rand(-200, 200).toFixed(0)}deg`);
      bit.style.animationDuration = `${rand(0.62, 0.9).toFixed(2)}s`;
      els.floatLayer.appendChild(bit);
      window.setTimeout(() => bit.remove(), 1100);
    }
    while (els.floatLayer.childElementCount > 140) els.floatLayer.firstElementChild.remove();
  },
  toast(message) {
    showToast(message);
  },
};

// --------------------------------------------------------------------------- //
// 偏好设置 / 音效
// --------------------------------------------------------------------------- //
function loadPrefs() {
  const defaults = { sound: true, dolphinColor: '#2F8FDE', doughPigment: '#FF6F9F' };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      sound: parsed.sound !== false,
      dolphinColor: typeof parsed.dolphinColor === 'string' ? parsed.dolphinColor : defaults.dolphinColor,
      doughPigment: typeof parsed.doughPigment === 'string' ? parsed.doughPigment : defaults.doughPigment,
    };
  } catch {
    return defaults;
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* 隐身模式或禁用存储时忽略 */
  }
}

function syncSoundButton() {
  const enabled = sound.enabled;
  els.soundBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  els.soundBtn.setAttribute('aria-label', enabled ? '关闭音效' : '打开音效');
  els.soundBtn.title = enabled ? '音效：开（点击关闭）' : '音效：关（点击开启）';
}

// --------------------------------------------------------------------------- //
// 预览小插画 & Toast
// --------------------------------------------------------------------------- //
function hydratePreviews(scope = document) {
  $$('[data-preview]', scope).forEach((slot) => {
    if (slot.dataset.previewReady === '1') return;
    slot.innerHTML = previewSvg(slot.dataset.preview);
    slot.dataset.previewReady = '1';
  });
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.toast.classList.remove('is-show');
    toastTimer = null;
  }, 2200);
}

// --------------------------------------------------------------------------- //
// 图鉴与筛选
// --------------------------------------------------------------------------- //
const toyById = (id) => TOYS.find((toy) => toy.id === id);

function initialToyId() {
  try {
    const id = new URLSearchParams(window.location.search).get('toy');
    return toyById(id) ? id : TOYS[0].id;
  } catch {
    return TOYS[0].id;
  }
}

function syncToyUrl(id) {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('toy') === id) return;
    url.searchParams.set('toy', id);
    window.history.replaceState(null, '', url.toString());
  } catch {
    /* file:// 等环境忽略 */
  }
}

function renderFilterChips() {
  const items = [{ id: 'all', name: '全部', count: TOYS.length }].concat(
    CATEGORY_ORDER.map((key) => ({
      id: key,
      name: CATEGORIES[key].name,
      count: TOYS.filter((toy) => toy.category === key).length,
    })),
  );
  els.filterRow.innerHTML = items
    .map((item) => `<button type="button" class="filter-chip${item.id === activeFilter ? ' is-active' : ''}" data-filter="${item.id}" aria-pressed="${item.id === activeFilter ? 'true' : 'false'}">${item.name}<span>${item.count}</span></button>`)
    .join('');
}

function toyCardMarkup(toy) {
  const cat = CATEGORIES[toy.category];
  const theme = toy.theme || {};
  const bg = theme.bg || cat.color;
  const bg2 = theme.bg2 || '#FFF8EF';
  const accent = theme.accent || theme.pill || cat.color;
  const active = toy.id === currentToyId;
  return `
    <button type="button" class="toy-card${active ? ' is-active' : ''}" data-toy-id="${toy.id}" aria-pressed="${active ? 'true' : 'false'}" title="${toy.name} · ${toy.descriptor}" style="--card-bg:${bg2};--card-accent:${accent};">
      <span class="toy-thumb" style="background:linear-gradient(135deg, ${bg2}, ${bg})" aria-hidden="true">${previewSvg(toy.id)}</span>
      <span class="toy-info">
        <span class="toy-card-name">${toy.name}</span>
      </span>
      <span class="toy-card-check" aria-hidden="true">${CHECK_SVG}</span>
    </button>`;
}

function renderToyList() {
  const list = TOYS.filter((toy) => activeFilter === 'all' || toy.category === activeFilter);
  els.toyList.innerHTML = list.map(toyCardMarkup).join('');
}

function updateCatalogActive() {
  $$('.toy-card', els.toyList).forEach((card) => {
    const active = card.dataset.toyId === currentToyId;
    card.classList.toggle('is-active', active);
    card.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function updateFilterChips() {
  $$('.filter-chip', els.filterRow).forEach((chip) => {
    const active = chip.dataset.filter === activeFilter;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setFilter(filter) {
  activeFilter = filter;
  updateFilterChips();
  renderToyList();
}

// --------------------------------------------------------------------------- //
// 工作台
// --------------------------------------------------------------------------- //
function realisticTone(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  let r = ((num >> 16) & 255) / 255;
  let g = ((num >> 8) & 255) / 255;
  let b = (num & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (l < 0.22) return hex;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  s = Math.min(s * 0.58, 0.34);
  const nl = Math.min(0.95, l * 0.965);
  const q = nl < 0.5 ? nl * (1 + s) : nl + s - nl * s;
  const p0 = 2 * nl - q;
  const hue = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p0 + (q - p0) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p0 + (q - p0) * (2 / 3 - t) * 6;
    return p0;
  };
  const toHex = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  r = hue(h + 1 / 3); g = hue(h); b = hue(h - 1 / 3);
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function applyStageTheme(toy) {
  const t = toy.theme;
  els.stageCard.style.setProperty('--stage-bg', realisticTone(t.bg));
  els.stageCard.style.setProperty('--stage-bg-2', realisticTone(t.bg2));
  els.stageCard.style.setProperty('--stage-ink', t.ink);
  els.stageCard.style.setProperty('--stage-accent', realisticTone(t.accent));
  els.stageCard.style.setProperty('--stage-pill', realisticTone(t.pill));
  els.stageCategory.textContent = CATEGORIES[toy.category].name;
  els.stageName.textContent = toy.name;
  els.stageWord.textContent = t.word;
  els.toyMount.setAttribute('aria-label', `${toy.name}互动区：${toy.tip}`);
}

function updateSquishCounter(bump = false) {
  els.squishCount.textContent = String(currentSquishCount);
  if (!bump) return;
  els.squishCountWrap.classList.remove('is-bumping');
  void els.squishCountWrap.offsetWidth;
  els.squishCountWrap.classList.add('is-bumping');
  if (bumpTimer) clearTimeout(bumpTimer);
  bumpTimer = window.setTimeout(() => {
    els.squishCountWrap.classList.remove('is-bumping');
    bumpTimer = null;
  }, 330);
}

function ensureInstance(toy) {
  if (instances.has(toy.id)) return instances.get(toy.id);
  const root = document.createElement('div');
  root.className = 'toy-root';
  root.dataset.toy = toy.id;
  const extraWrap = document.createElement('div');
  extraWrap.className = 'toy-extra-inner';
  let instance;
  mountingExtraWrap = extraWrap;
  try {
    instance = toy.mount(root, ctx);
  } catch (error) {
    console.error(`[捏它吧] ${toy.name} 加载失败：`, error);
    root.innerHTML = '<p class="toy-error">这款捏捏走神了，换一款试试吧。</p>';
    instance = { reset() {}, destroy() {} };
  } finally {
    mountingExtraWrap = null;
  }
  const entry = { toy, root, extraWrap, instance, squishCount: 0, knocked: false };
  entry.installKnockButton = () => {
    if (toy.category !== 'crispy' || entry.knocked || root.querySelector('.knock-button')) return;
    const knock = document.createElement('button');
    knock.type = 'button';
    knock.className = 'knock-button';
    knock.textContent = '敲一敲';
    knock.setAttribute('aria-label', '敲一敲脆皮，播放三下四指敲击声；可以一直敲，开始捏之后按钮会消失');
    knock.addEventListener('click', (event) => {
      event.stopPropagation();
      // 还没开始捏之前可以一直敲：每敲一次都响一声，只有第一次真正开捏时按钮才消失
      if (entry.knocked) return;
      const rect = knock.getBoundingClientRect();
      const toyIndex = Math.max(0, TOYS.indexOf(entry.toy));
      sound.fingerKnock(rand(0.96, 1.04) * (0.88 + toyIndex * 0.035) * (Number(entry.toy.knockPitch) || 1), 1 + (toyIndex % 4) * 0.08, {
        muffled: Boolean(entry.toy.bag),
        water: Boolean(entry.toy.waterKnock),
        crisp: typeof entry.toy.knockCrisp === 'number' ? entry.toy.knockCrisp : Boolean(entry.toy.knockCrisp),
        muffle: Number(entry.toy.knockMuffle) || 0,
      });
      ctx.spawnBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, {
        count: 8,
        colors: ['#FFF8E8', '#F6D99A', '#FFFFFF'],
        spread: 34,
        size: [2, 5],
        shape: 'square',
      });
      knock.classList.remove('is-knocking');
      void knock.offsetWidth;
      knock.classList.add('is-knocking');
    });
    root.appendChild(knock);
  };
  entry.installKnockButton();
  instances.set(toy.id, entry);
  return entry;
}

function selectToy(id, { user = false, scroll = false } = {}) {
  const toy = toyById(id);
  if (!toy) return;
  if (currentToyId === id && currentInstance) {
    if (user) sound.click();
    if (scroll) scrollToStage();
    return;
  }
  const entry = ensureInstance(toy);
  currentToyId = id;
  currentInstance = entry.instance;
  syncToyUrl(id);
  currentSquishCount = entry.squishCount;
  updateSquishCounter(false);
  applyStageTheme(toy);

  els.toyMount.replaceChildren(entry.root);
  els.toyExtra.replaceChildren(entry.extraWrap);
  els.floatLayer.replaceChildren();
  updateCatalogActive();
  if (user) sound.select();
  if (scroll) scrollToStage();
}

function scrollToStage() {
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
  const isStacked = window.matchMedia('(max-width: 1040px)').matches;
  if (isStacked) {
    els.stageCard.scrollIntoView({ behavior, block: 'start' });
  }
}

function resetCurrent({ silent = false, scroll = false } = {}) {
  if (!currentInstance) return;
  currentInstance.reset();
  const entry = instances.get(currentToyId);
  if (entry) {
    entry.squishCount = 0;
    entry.knocked = false;
    entry.installKnockButton?.();
  }
  currentSquishCount = 0;
  updateSquishCounter(false);
  els.floatLayer.replaceChildren();
  if (!silent) sound.heal();
  if (els.resetBtnIcon) {
    els.resetBtnIcon.classList.remove('is-spinning');
    void els.resetBtnIcon.getBoundingClientRect();
    els.resetBtnIcon.classList.add('is-spinning');
    if (spinTimer) clearTimeout(spinTimer);
    spinTimer = window.setTimeout(() => {
      els.resetBtnIcon.classList.remove('is-spinning');
      spinTimer = null;
    }, 620);
  }
  if (scroll) {
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    document.getElementById('lab').scrollIntoView({ behavior, block: 'start' });
  }
  if (!silent) showToast('已经恢复原样，可以再来一轮啦');
}

function resetAll({ silent = false, scroll = false } = {}) {
  instances.forEach((entry) => {
    try {
      entry.instance.reset();
    } catch (error) {
      console.warn('[捏它吧] 重置失败：', error);
    }
    entry.squishCount = 0;
    entry.knocked = false;
    entry.installKnockButton?.();
  });
  currentSquishCount = 0;
  updateSquishCounter(false);
  els.floatLayer.replaceChildren();
  if (!silent) sound.heal();
  if (els.resetBtnIcon) {
    els.resetBtnIcon.classList.remove('is-spinning');
    void els.resetBtnIcon.getBoundingClientRect();
    els.resetBtnIcon.classList.add('is-spinning');
    if (spinTimer) clearTimeout(spinTimer);
    spinTimer = window.setTimeout(() => {
      els.resetBtnIcon.classList.remove('is-spinning');
      spinTimer = null;
    }, 620);
  }
  if (scroll) {
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    document.getElementById('lab').scrollIntoView({ behavior, block: 'start' });
  }
  if (!silent) showToast('全部捏捏都恢复原样啦');
}

// --------------------------------------------------------------------------- //
// 事件绑定
// --------------------------------------------------------------------------- //
function bumpSquish() {
  currentSquishCount += 1;
  const entry = instances.get(currentToyId);
  if (entry) entry.squishCount = currentSquishCount;
  updateSquishCounter(true);
}

function bindEvents() {
  // 只在真正命中捏捏（模块调用了 preventDefault）时才计数
  els.toyMount.addEventListener('pointerdown', (event) => {
    if (!event.defaultPrevented) return;
    const entry = instances.get(currentToyId);
    if (entry?.toy.category === 'crispy' && !entry.knocked) {
      entry.knocked = true;
      entry.root.querySelector('.knock-button')?.remove();
    }
    bumpSquish();
  });

  els.soundBtn.addEventListener('click', () => {
    const next = !sound.enabled;
    sound.setEnabled(next);
    prefs.sound = next;
    savePrefs();
    syncSoundButton();
    if (next) sound.pop();
    showToast(next ? '音效已打开，捏起来更解压' : '音效已关闭，安静地捏');
  });

  els.resetBtn.addEventListener('click', () => resetCurrent());
  els.heroResetBtn.addEventListener('click', () => resetAll({ scroll: true }));

  els.randomBtn.addEventListener('click', () => {
    let pool = TOYS.filter((toy) => (activeFilter === 'all' || toy.category === activeFilter) && toy.id !== currentToyId);
    if (!pool.length) {
      activeFilter = 'all';
      updateFilterChips();
      renderToyList();
      pool = TOYS.filter((toy) => toy.id !== currentToyId);
    }
    const toy = pick(pool);
    selectToy(toy.id, { user: true });
    showToast(`随机到「${toy.name}」，开捏！`);
    scrollToStage();
  });

  els.filterRow.addEventListener('click', (event) => {
    const chip = event.target.closest('.filter-chip');
    if (!chip) return;
    const filter = chip.dataset.filter;
    if (filter === activeFilter) return;
    setFilter(filter);
    sound.click();
  });

  els.toyList.addEventListener('click', (event) => {
    const card = event.target.closest('.toy-card');
    if (!card) return;
    const toy = toyById(card.dataset.toyId);
    if (!toy) return;
    if (toy.id === currentToyId) {
      scrollToStage();
      sound.click();
      return;
    }
    selectToy(toy.id, { user: true });
    scrollToStage();
  });

  els.textureCards.forEach((card) => {
    card.addEventListener('click', () => {
      const cat = card.dataset.filter;
      const info = CATEGORIES[cat];
      if (!info) return;
      setFilter(cat);
      sound.click();
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
      document.getElementById('lab').scrollIntoView({ behavior, block: 'start' });
      showToast(`已筛选「${info.name}」，点一个开始捏`);
    });
  });

  const onScroll = () => {
    els.header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// --------------------------------------------------------------------------- //
// 滚动出现动画 & 导航高亮
// --------------------------------------------------------------------------- //
function initReveal() {
  els.html.classList.add('js-ready');
  if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
    els.revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
  );
  els.revealEls.forEach((el) => observer.observe(el));
}

function initNav() {
  const sectionIds = ['lab'];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  if (!('IntersectionObserver' in window)) return;
  const setActive = (id) => {
    els.navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
    });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: '-38% 0px -55% 0px', threshold: 0 },
  );
  sections.forEach((section) => observer.observe(section));
}

// --------------------------------------------------------------------------- //
// 公开访客统计（POST 记录一次来访，GET 只读查询）
// --------------------------------------------------------------------------- //
function animateNumber(el, target) {
  const from = Number(el.dataset.value || 0);
  el.dataset.value = String(target);
  if (prefersReducedMotion()) {
    el.textContent = formatNumber(target);
    return;
  }
  const duration = 950;
  const start = performance.now();
  const step = (now) => {
    const progress = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatNumber(from + (target - from) * eased);
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = formatNumber(target);
  };
  requestAnimationFrame(step);
}

function applyVisitorData(data) {
  ['total', 'unique', 'today'].forEach((key) => {
    const value = Number(data[key] || 0);
    $$(`[data-visitor-${key}]`).forEach((el) => animateNumber(el, value));
  });
  els.visitorChip.classList.remove('is-offline');
  if (els.boardStatus) {
    els.boardStatus.classList.remove('is-offline');
    const statusText = els.boardStatus.querySelector('span');
    if (statusText) statusText.textContent = '实时公开';
  }
}

function setVisitorOffline(reason = 'offline') {
  const offline = reason === 'offline';
  els.visitorChip.classList.add('is-offline');
  els.visitorChip.title = offline ? '当前没有网络，离线访问不会计入访客统计' : '访客统计服务暂时不可用，请稍后再试';
  const chipText = els.visitorChip.querySelector('.visitor-chip-text');
  if (chipText) chipText.textContent = offline ? '当前无网络 · 未计入来访' : '访客统计 · 暂不可用';
  if (els.boardStatus) {
    els.boardStatus.classList.add('is-offline');
    const statusText = els.boardStatus.querySelector('span');
    if (statusText) statusText.textContent = offline ? '当前无网络' : '统计服务离线';
  }
  $$('[data-visitor-total], [data-visitor-unique], [data-visitor-today]').forEach((el) => {
    el.textContent = '—';
  });
}

function localDateKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// 纯静态托管时的公网访客计数：同一会话刷新不重复累加，独立访客按浏览器分别记一次
async function initStaticVisitors() {
  const counter = async (op, key) => {
    const response = await fetch(`https://abacus.jasoncameron.dev/${op}/${VISIT_NAMESPACE}/${key}`, {
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`counter ${response.status}`);
    const data = await response.json();
    const value = Number(data.value);
    if (!Number.isFinite(value)) throw new Error('bad counter payload');
    return value;
  };
  let isNewVisitor = true;
  try {
    if (localStorage.getItem('squeeze-it-visitor-seen')) isNewVisitor = false;
    else localStorage.setItem('squeeze-it-visitor-seen', '1');
  } catch {
    isNewVisitor = true;
  }
  let countedSession = false;
  try {
    countedSession = Boolean(sessionStorage.getItem('squeeze-it-session-counted'));
  } catch {
    countedSession = false;
  }
  const dayKey = `today-${localDateKey()}`;
  let total;
  let unique;
  let today;
  if (countedSession) {
    [total, unique, today] = await Promise.all([counter('get', 'total'), counter('get', 'unique'), counter('get', dayKey)]);
  } else {
    const totalPromise = counter('hit', 'total');
    const todayPromise = counter('hit', dayKey);
    const uniquePromise = isNewVisitor ? counter('hit', 'unique') : counter('get', 'unique');
    [total, unique, today] = await Promise.all([totalPromise, uniquePromise, todayPromise]);
    try {
      sessionStorage.setItem('squeeze-it-session-counted', '1');
    } catch {
      /* ignore */
    }
  }
  applyVisitorData({ total, unique, today });
}

async function initVisitors() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setVisitorOffline('offline');
    return;
  }
  const request = async (method) => {
    const response = await fetch('/api/visits', {
      method,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data || !data.ok) throw new Error('bad payload');
    return data;
  };
  try {
    applyVisitorData(await request('POST'));
    return;
  } catch (error) {
    console.warn('[捏它吧] 记录来访失败，尝试只读查询：', error);
  }
  try {
    applyVisitorData(await request('GET'));
    return;
  } catch (error) {
    console.warn('[捏它吧] 本地访客统计暂不可用，改用公网计数器：', error);
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setVisitorOffline('offline');
      return;
    }
    await initStaticVisitors();
  } catch (error) {
    console.warn('[捏它吧] 访客统计暂不可用：', error);
    setVisitorOffline(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'unavailable');
  }
}

// --------------------------------------------------------------------------- //
// 启动
// --------------------------------------------------------------------------- //
function initOfflineSupport() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js?v=20270101r').catch((error) => {
      console.warn('[捏它吧] 离线缓存注册失败：', error);
    });
  });
}

function init() {
  initOfflineSupport();
  window.addEventListener('offline', () => setVisitorOffline('offline'));
  window.addEventListener('online', () => initVisitors());
  ensurePreviewDefs();
  hydratePreviews();
  renderFilterChips();
  renderToyList();
  syncSoundButton();
  bindEvents();
  initReveal();
  initNav();
  selectToy(initialToyId());
  initVisitors();
  initComments();
}

init();
