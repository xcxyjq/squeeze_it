// 碳酸气泡捏捏 · 脆皮捏捏
// 饺子形透明袋里装着调色水和几块裹蜡脆皮块。捏碎脆皮块后，里面的粉末和调色水混合产生气泡，袋子会被撑得鼓起来。
import { mountChemPouch } from './chemPouch.js?v=20270101r';

const meta = {
  id: 'soda-bubbles',
  name: '碳酸气泡捏捏',
  shortName: '碳酸气泡',
  category: 'crispy',
  descriptor: '脆皮块遇水冒泡',
  cardMeta: '脆皮 · 饺子袋反应膨胀',
  bag: true, // 敲一敲声：有袋子更闷，没袋子更脆
  knockPitch: 1.22,
  waterKnock: true, // 敲一敲时带出咕叽咕叽的水声
  tip: '圆滚滚的透明袋里装着青绿色药水和 4~6 块随机摆放的脆皮块（淡蓝星星、淡黄月亮、淡粉蝴蝶、淡紫小花）；捏碎哪一块，气泡就从哪一块冒出来并停在原地，袋子也会越涨越大。',
  theme: {
    bg: '#C4F0E7',
    bg2: '#F2FFFC',
    ink: '#0F4C48',
    accent: '#FF8B5C',
    pill: '#8AE0D0',
    word: 'FIZZ!',
  },

  mount(root, ctx) {
    return mountChemPouch(root, ctx, {
      prefix: 'soda',
      ariaLabel: '碳酸气泡捏捏，饺子形透明袋里装着脆皮块，捏碎后会冒泡并膨胀',
      burstColors: ['#FFFFFF', '#E4FFFA', '#BFF3EC', '#9FE4DC', '#FFFFFF'],
      glowColor: '#DFFFF8',
      idleLabel: '捏碎脆皮块',
      idleNum: '0 块',
      reactedLabel: '气泡反应中',
      reactedNum: '膨胀啦',
      bubbleCount: 86,
      inflate: true,
    });
  },
};

export default meta;
