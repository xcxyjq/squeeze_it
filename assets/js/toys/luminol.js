// 荧光捏捏 · 脆皮捏捏
// 饺子形透明袋里装着药水和几块裹蜡脆皮块。捏碎脆皮块后，里面的鲁米诺粉末混合发生反应，在暗处亮起蓝光。
import { mountChemPouch } from './chemPouch.js?v=20270101r';

const meta = {
  id: 'luminol',
  name: '荧光捏捏',
  shortName: '荧光捏捏',
  category: 'crispy',
  descriptor: '鲁米诺反应',
  cardMeta: '脆皮 · 饺子袋暗处发蓝光',
  bag: true, // 敲一敲声：有袋子更闷，没袋子更脆
  knockPitch: 0.82,
  waterKnock: true, // 敲一敲时带出咕叽咕叽的水声
  tip: '圆滚滚的透明袋里泡着 4~6 块随机摆放的脆皮块（淡蓝星星、淡黄月亮、淡粉蝴蝶、淡紫小花）；捏碎哪一块，蓝光就只从那一块周围亮起来，不会整袋背景变色。',
  theme: {
    bg: '#0F1B38',
    bg2: '#243A66',
    ink: '#E9F4FF',
    accent: '#5CE6FF',
    pill: '#2E4D82',
    word: 'GLOW!',
  },

  mount(root, ctx) {
    return mountChemPouch(root, ctx, {
      prefix: 'luminol',
      ariaLabel: '荧光捏捏，饺子形透明袋里装着脆皮块，捏碎后会亮起蓝光',
      burstColors: ['#B8FFFF', '#7FF4FF', '#E6FFFC', '#6FC2FF', '#FFFFFF'],
      glowColor: '#8CB8FF',
      idleLabel: '捏碎脆皮块',
      idleNum: '0 块',
      reactedLabel: '鲁米诺反应',
      reactedNum: '发出蓝光',
      bubbleCount: 16,
      glow: true,
      flash: true,
    });
  },
};

export default meta;
