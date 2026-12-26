import './richText.css';

const ESC: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(raw: string): string {
  return raw.replace(/[&<>"']/g, ch => ESC[ch]);
}

// Single-pass semantic tokenizer applied strictly AFTER HTML escaping so
// inserted <span> markup can never be re-matched or inject raw HTML.
const TOKEN_RE = new RegExp(
  [
    // 1. Secondary parenthetical caps/limits/qualifiers
    '(?<note>[（(][^）)\\n]{1,48}[）)])',
    // 2. Numeric percentages & multipliers
    '(?<scale>[+-]?\\d+(?:\\.\\d+)?%)',
    // 3. Elemental marks, reactions & damage terms
    '(?<fire>真火熔甲|灼烧|火伤)',
    '(?<water>潮湿|水伤)',
    '(?<thunder>水雷感电|感电|雷伤)',
    '(?<metal>剑印|金伤)',
    '(?<wood>灵木滋养|木伤)',
    '(?<earth>震岳崩岩|土伤)',
    '(?<trueDmg>真实伤害|真伤)',
    // 4. Aid / sustain / buff terms
    '(?<aid>补天契|护盾|治疗|恢复|净化|复活|不屈|造化|蓄势)',
    // 5. Control / debuff / rage-disruption terms
    '(?<ctrl>削减(?:至多|最多|敌方|目标|其)?\\d*点?怒气|窃取(?:至多|最多)?\\d+点怒气|眩晕|封法|破甲|破绽|降攻|减速|缓速|降速|迟缓|驱散|破阵|嘲讽)',
  ].join('|'),
  'g',
);

const GROUP_CLASS: Array<[string, string]> = [
  ['note', 'kw-note'],
  ['fire', 'kw-elem-fire'],
  ['water', 'kw-elem-water'],
  ['thunder', 'kw-elem-thunder'],
  ['metal', 'kw-elem-metal'],
  ['wood', 'kw-elem-wood'],
  ['earth', 'kw-elem-earth'],
  ['trueDmg', 'kw-true'],
  ['aid', 'kw-aid'],
  ['ctrl', 'kw-ctrl'],
];

/**
 * Safely format game skill/passive/scroll descriptions with lightweight semantic
 * highlight spans. Always HTML-escapes input first; keep plain strings for
 * aria-label, search keywords, and unit-test contracts.
 */
export function formatSkillText(raw: string, opts?: { scaled?: boolean }): string {
  if (!raw) return '';
  const scaleClass = opts?.scaled === false ? 'kw-num' : 'kw-scale';
  const escaped = escapeHtml(raw);
  const highlighted = escaped.replace(TOKEN_RE, (...args) => {
    const match = args[0] as string;
    const groups = args[args.length - 1] as Record<string, string | undefined> | undefined;
    if (!groups) return match;
    if (groups.scale) return `<span class="${scaleClass}">${match}</span>`;
    for (const [key, cls] of GROUP_CLASS) {
      if (groups[key]) return `<span class="${cls}">${match}</span>`;
    }
    return match;
  });
  return highlighted.replace(/\n/g, '<br>');
}
