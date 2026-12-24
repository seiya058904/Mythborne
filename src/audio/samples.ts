/** Shared by the decoder and the production asset allowlist. */
export const SFX_KEYS = [
  'ui_select',
  'ui_hover',
  'ui_tab',
  'ui_swoosh',
  'ui_error',
  'your_turn',
  'pack_hum',
  'pack_explode',
  'reveal_0',
  'reveal_1',
  'reveal_2',
  'reveal_3',
  'reveal_4',
  'atk_swing',
  'atk_impact',
  'hit_heavy',
  'skill_thunder',
  'skill_fire',
  'skill_blade',
  'skill_shield',
  'skill_heal',
  'skill_cosmic',
  'skill_void',
  'skill_water',
] as const;

export type SfxKey = (typeof SFX_KEYS)[number];
