// Frozen teammate pools. Each row supplies three front and three back positions;
// the evaluated hero uses one seat and the control arm leaves that seat empty.
export const PEAK_PROTOCOL = 'peak-seat-v1';

const shells = {
  balancedA: [
    'ao_bing xingtian yang_jian guanyin yunxiao baize',
    'chaos_bell fantian_yin qian_kun_ding jade_disc_fate',
    'array_jiuqu art_divine_focus art_battle_drum art_shift_formation',
  ],
  balancedB: [
    'zhu_bajie niu_mowang xifang tang_sanzang nezha shen_gongbao',
    'hongmeng_ruler dinghai_pearls jin_gang_zhuo zi_jin_gourd',
    'array_bagua art_aegis_bell art_break_array art_spirit_breath',
  ],
  fire: [
    'niu_mowang xingtian tieshan guanyin nezha hong_haier',
    'feng_huo_banner chaos_bell zi_jin_gourd fantian_yin',
    'array_wuxing art_divine_focus art_battle_drum art_golden_elixir',
  ],
  thunder: [
    'ao_bing donghuang sha_wujing yunxiao wen_zhong leizhenzi',
    'dinghai_pearls yu_jing_bottle chaos_bell luo_shu_hetu',
    'array_wuxing art_divine_focus art_battle_drum art_golden_elixir',
  ],
  shield: [
    'pangu donghuang ao_bing nuwa baize yuhuang',
    'kaiti_axe qian_kun_ding chaos_bell jade_disc_fate',
    'array_liangyi art_aegis_bell art_shift_formation art_divine_focus',
  ],
  hunt: [
    'yang_jian sun_wukong xingtian jiang_ziya hou_yi kunpeng',
    'xuanyuan_sword hongmeng_ruler fantian_yin chaos_bell',
    'array_zhuxian art_divine_focus art_break_array art_battle_drum',
  ],
  longevity: [
    'laojun donghuang xifang guanyin zhao_gongming fuxi',
    'jade_disc_fate qian_kun_ding chaos_bell hongmeng_ruler',
    'array_jiuqu art_golden_elixir art_shift_formation art_battle_drum',
  ],
  pilgrimage: [
    'sun_wukong zhu_bajie sha_wujing tang_sanzang yuhuang baize',
    'chaos_bell fantian_yin qian_kun_ding jade_disc_fate',
    'array_liangyi art_shift_formation art_divine_focus guard_qingxin',
  ],
  trinity: [
    'tongtian laojun yuanshi hongjun luohou nuwa',
    'zi_jin_gourd annihilation_mill jade_disc_fate chaos_bell',
    'art_divine_focus art_battle_drum array_jiuqu art_shift_formation',
  ],
  pressure: [
    'donghuang xifang yuanshi wen_zhong shen_gongbao yunxiao',
    'chaos_bell hongmeng_ruler dinghai_pearls jade_disc_fate',
    'array_jiuqu art_weak_curse art_break_array art_battle_drum',
  ],
};

const affinities = {
  pangu: ['shield', 'longevity'], sun_wukong: ['hunt', 'pilgrimage'],
  nezha: ['fire', 'hunt'], yang_jian: ['hunt', 'pilgrimage'], xingtian: ['hunt', 'shield'],
  hou_yi: ['hunt', 'shield'], zhu_bajie: ['pilgrimage', 'shield'], tongtian: ['trinity', 'pressure'],
  yuanshi: ['trinity', 'pressure'], hong_haier: ['fire', 'longevity'], tieshan: ['fire', 'pressure'],
  yunxiao: ['thunder', 'pressure'], leizhenzi: ['thunder', 'pressure'], shen_gongbao: ['pressure', 'fire'],
  nuwa: ['shield', 'hunt'], laojun: ['trinity', 'longevity'], fuxi: ['longevity', 'thunder'],
  zhao_gongming: ['longevity', 'hunt'], guanyin: ['longevity', 'pilgrimage'], jiang_ziya: ['hunt', 'trinity'],
  sha_wujing: ['pilgrimage', 'longevity'], baize: ['hunt', 'shield'], xifang: ['pressure', 'longevity'],
  donghuang: ['shield', 'pressure'], yuhuang: ['shield', 'pilgrimage'], kunpeng: ['hunt', 'pressure'],
  hongjun: ['trinity', 'longevity'], luohou: ['trinity', 'fire'], ao_bing: ['thunder', 'shield'],
  wen_zhong: ['thunder', 'pressure'], niu_mowang: ['fire', 'shield'], tang_sanzang: ['pilgrimage', 'longevity'],
};
const preferredFront = new Set([
  'pangu', 'sun_wukong', 'nezha', 'xingtian', 'zhu_bajie', 'zhao_gongming', 'sha_wujing',
  'donghuang', 'luohou', 'ao_bing', 'niu_mowang',
]);

export function peakDesign(engine, mode, seed, focus) {
  const cases = [];
  const rounds = { quick: 16, standard: 72, deep: 128 }[mode];
  const roster = Object.keys(affinities);
  if (roster.length !== engine.PLAYABLE_DEITY_IDS.length || roster.some(id => !engine.PLAYABLE_DEITY_IDS.includes(id)))
    throw new Error('Update the peak protocol when the playable roster changes');
  for (const [i, id] of roster.entries()) {
    if (focus && !focus.has(id)) continue;
    const front = preferredFront.has(id);
    for (const [j, theme] of ['balancedA', 'balancedB', ...affinities[id]].entries()) {
      const [formation, treasures, scrolls] = shells[theme].map(x => x.split(' '));
      const position = formation.includes(id) ? formation.indexOf(id) : (i + j) % 3 +
        (j === 1 ? (front ? 3 : 0) : (front ? 0 : 3));
      // Keep all other units, investments, passive relics, cards and positions
      // equal. Both builds legitimately include any bonds their units activate.
      formation[position] = id;
      if (formation.some(h => !engine.PLAYABLE_DEITY_IDS.includes(h))
          || treasures.some(t => !engine.ALL_TREASURE_IDS.includes(t))
          || scrolls.some(s => !engine.ALL_SCROLL_IDS.includes(s))) throw new Error('Invalid benchmark shell ' + theme);
      const build = { formation, treasures, scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' };
      cases.push({ group: 'peak:' + id + ':' + theme, split: 'hold', peak: true,
        builds: [{ ...build, formation: formation.with(position, null) }, build], runs: rounds,
        seed: (seed + i * 7919 + j * 179) >>> 0 });
    }
  }
  return cases;
}
