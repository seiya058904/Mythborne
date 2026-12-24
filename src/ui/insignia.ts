import { cloud } from './ornament';

/** Small cast-metal silhouettes. One path per relief, in a 24 px em square. */
const relief = {
  campaign: 'M2 1 7 2 19 14 22 12 23 14 20 17 23 20 23 22 20 22 17 19 14 22 12 20 14 18 3 6ZM16 3 22 1 21 6 15 12 11 8ZM2 13 4 12 6 14 8 12 12 16 10 18 12 20 10 22 7 19 4 22H1V20L4 17 1 15Z',
  roster: 'M11 1H13L15 5 21 3 19 8 15 9 16 12H8L9 9 5 8 3 3 9 5ZM8 13H16V16L12 20 8 16ZM7 13 2 14V16L0 17 2 20 1 22H11L6 17ZM17 13 22 14V16L24 17 22 20 23 22H13L18 17Z',
  treasures: 'M9 1H15V3H13V5H18V4H22V6H20V9H23V13H21V16H18V18H16L18 22H15L13 19H11L9 22H6L8 18H6V16H3V13H1V9H4V6H2V4H6V5H11V3H9ZM4 10V13H6V10ZM18 10V13H20V10ZM8 8V10H16V8ZM12 11 9 14 12 17 15 14Z',
  packs: 'M5 3H18V5H20V19H18V21H5V19H3V5H5ZM5 6V8H18V6ZM5 16V18H18V16ZM12 8 9 12 12 16 15 12ZM21 1H23V4H22V7H21ZM1 19H2V23H0V21H1Z',
  settings: 'M9 1H15L16 4 19 3 22 7 20 10 23 11V15L20 16 20 19 16 22 14 20 12 23H9L8 20 5 21 2 17 4 14 1 13V9L4 8 3 6 7 3 9 4ZM12 7A5 5 0 1 0 12.01 7Z',
  slots: 'M2 4L5 1H19L22 4V20L19 23H5L2 20ZM5 6V18H19V6ZM7 8H17V11H7ZM7 13H13V16H7Z',
  back: 'M10 3 1 12 10 21H14L7 14H22V10H7L14 3Z',
  search: 'M10 1A9 9 0 1 0 15 17L21 23 23 21 17 15A9 9 0 0 0 10 1ZM10 4A6 6 0 1 1 9.99 4Z',
  star: 'M12 1 15 8 23 9 17 15 19 23 12 18 5 23 7 15 1 9 9 8Z',
  lock: 'M5 10V6L9 2H15L19 6V10H21V21H3V10ZM8 10H16V7L14 5H10L8 7ZM11 13V18H13V13Z',
  check: 'M1 11 4 8 9 14 20 3 23 6 9 21Z',
  compare: 'M8 2H11L7 6H23V10H7L11 14H8L1 8ZM16 10 23 16 16 22H13L17 18H1V14H17L13 10Z',
  plus: 'M10 3H14V10H21V14H14V21H10V14H3V10H10Z',
  speed: 'M3 4 13 12 3 20ZM13 4 23 12 13 20Z',
  pause: 'M5 4H10V20H5ZM14 4H19V20H14Z',
  play: 'M6 3 21 12 6 21Z',
  sound: 'M1 9H5L11 3V21L5 15H1ZM14 7Q21 12 14 17L13 15Q17 12 13 9ZM17 3Q29 12 17 21L16 19Q24 12 16 5Z',
  close: 'M4 2 12 10 20 2 22 4 14 12 22 20 20 22 12 14 4 22 2 20 10 12 2 4Z',
  scroll: 'M1 3H7V5H17V3H23V21H17V19H7V21H1ZM7 7V17H17V7ZM9 9H15V11H9ZM9 13H14V15H9Z',
};
export type Icon = keyof typeof relief;
export const icon = (name: Icon) => `<svg aria-hidden="true" class="sigil sigil-${name}" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${relief[name]}"/></svg>`;

// Three-tone cloisonné counters. Crisp pixel silhouettes at 20px and 40px.
const counters = {
  gold: ['#b34e10','#ffb41d','#ffe68a','M0 7H3V9H6V6H8V4H12V6H14V9H17V7H20V12H18V15H16V17H4V15H2V12H0Z','M1 8H3V10H7V7H9V5H11V7H13V10H17V8H19V11H16V13H4V11H1Z','M2 9H4V11H9V12H5V11H2ZM8 6H11V8H8ZM14 10H17V11H14Z'],
  jade: ['#176a61','#40e4ad','#c7ffdf','M6 1H14V3H17V6H19V14H17V17H14V19H6V17H3V14H1V6H3V3H6ZM8 7V13H12V7Z','M6 2H14V4H17V7H18V12H16V15H13V17H6V15H4V13H2V7H4V4H6ZM7 6V8H6V12H8V14H12V12H14V8H12V6Z','M7 3H12V5H7V7H5V10H3V6H5V4H7ZM13 12H15V14H13Z'],
  elixir: ['#853248','#f86358','#ffe1ab','M6 1H14V4H12V7H15V9H17V16H14V19H6V16H3V9H5V7H8V4H6Z','M7 2H13V4H7ZM5 10H7V8H13V10H16V14H14V16H6V14H5Z','M6 10H9V12H6ZM9 9H12V10H9ZM10 13H13V15H10Z'],
  essence: ['#613491','#bd79ff','#fae0ff','M9 0H11L16 6V13L10 20 4 13V6Z','M10 1 15 7V12L10 18 5 12V7Z','M9 3 11 8 9 13 6 8ZM12 12H14L11 16Z'],
  spiritStone: ['#265a9a','#55ccff','#e4ffff','M7 0H13L17 5V13L10 20 3 13V5Z','M7 1H13L16 6V12L10 17 4 12V6Z','M7 3H11L8 8V13H6V7ZM12 11H14L11 15Z'],
  shards: ['#8a4738','#ed9065','#fff3c7','M2 13 5 2 10 1 12 6 7 16ZM10 18 13 9 18 6 17 14Z','M3 12 6 3 9 2 10 6 7 14ZM11 16 14 9 17 8 16 13Z','M4 11 6 3H8ZM12 15 14 9H16Z'],
  scroll: ['#a0542c','#e5ad63','#fff2ad','M2 1H17V4H15V16H17V19H2V16H4V4H2Z','M3 2H16V4H3ZM5 5H14V15H5ZM3 16H16V18H3Z','M6 6H12V8H6ZM6 11H10V13H6Z'],
} as const;
export type Coin = keyof typeof counters;
export function token(key: Coin) {
  const c = counters[key];
  return `<svg class="token" aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 20 20">${[0,1,2].map(i =>
    `<path fill-rule="evenodd" fill="${c[i]}" d="${c[3+i]}"/>`).join('')}</svg>`;
}
export const corners = '<i class="fret" aria-hidden="true"></i><i class="fret fret-end" aria-hidden="true"></i>';
export const headline = (label: string) => `<h2 class="rubric">${cloud}${label}${cloud}</h2>`;
export const alertDot = (label: string) => `<i class="vermillion" role="img" aria-label="${label}" title="${label}"></i>`;
export const pedestal = `<div class="altar" aria-hidden="true"><b></b><i></i>${cloud}${cloud}</div>`;
export const seal = (text: string) => `<span class="seal">${text}</span>`;

export const fmt = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
export const percent = (n: number) => `${fmt(n * 100)}%`;
