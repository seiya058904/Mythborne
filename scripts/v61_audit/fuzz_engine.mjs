// src/data/ascendantSkills.ts
var CREATION_MAX = 5;
var BOSS_DRAIN_LIMIT = 50;
var CHAMPIONS = {
  ao_bing: {
    id: "ao_bing",
    name: "\u6556\u4E19",
    title: "\u4E1C\u6D77\u4E09\u592A\u5B50",
    rarity: 2,
    path: "martial",
    faction: "primordial",
    element: "water",
    role: "tank",
    playable: true,
    artId: "ao_bing",
    signatureProp: "prop_dragon_lance",
    lore: "\u9F99\u5BAB\u6F6E\u95E8\u591C\u5F00\uFF0C\u5C11\u5E74\u6A2A\u67AA\u7ACB\u5728\u6D77\u773C\u4E4B\u524D\u3002\u4ED6\u8EAB\u540E\u90A3\u7247\u9759\u6C34\uFF0C\u6070\u597D\u591F\u540C\u4F34\u7AD9\u7A33\u811A\u8DDF\u3002",
    baseStats: { hp: 2260, atk: 177, def: 167, spd: 105, crit: 0.14, critDmg: 1.58 },
    passive: {
      key: "ao_bing_scales",
      name: "\u9F99\u9CDE\u62A4\u5FC3",
      desc: "\u6BCF\u8F6E\u5F00\u59CB\uFF0C\u7ED9\u540C\u5217\u7684\u53E6\u4E00\u540D\u961F\u53CB\u65BD\u52A0\u6556\u4E19\u751F\u547D\u4E0A\u965012%\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002\u540C\u5217\u65E0\u4EBA\u5219\u62A4\u4F4F\u81EA\u5DF1\u3002"
    },
    basic: {
      id: "ao_bing_basic",
      name: "\u5BD2\u9CDE\u67AA",
      kind: "basic",
      target: "front_enemy",
      desc: "\u957F\u67AA\u6311\u8D77\u5BD2\u6F6E\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F2\u8F6E\u3002",
      rageGain: 36,
      rageCost: 0,
      power: 1.08,
      vfx: "basic_slash",
      propId: "prop_dragon_lance",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "ao_bing_ult",
      name: "\u82CD\u9F99\u5377\u6D77",
      kind: "ultimate",
      target: "enemy_col",
      desc: "\u9F99\u5F71\u51B2\u8FC7\u4E00\u5217\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u4F7F\u76EE\u6807\u6F6E\u6E7F\u3001\u51CF\u901F22%\uFF0C\u81EA\u8EAB\u5632\u8BBD\uFF0C\u5747\u6301\u7EED2\u8F6E\u3002",
      rageGain: 0,
      rageCost: 100,
      power: 2.18,
      vfx: "boss_tidal",
      propId: "prop_dragon_lance",
      statuses: [
        { kind: "wet", turns: 2, value: 1 },
        { kind: "spd_down", turns: 2, value: 0.22 },
        { kind: "taunt", turns: 2, value: 1, onSelf: true }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u51C0\u5316 \xB7 \u5168\u9635\u9F99\u9CDE\u7532",
      skill: {
        id: "ao_bing_ex",
        name: "\u56DB\u6D77\u9F99\u9CDE\u9635",
        kind: "exclusive",
        target: "all_allies",
        desc: "\u4E3A\u5168\u961F\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u65BD\u52A0\u6556\u4E19\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\u4E0E18%\u51CF\u4F24\uFF0C\u6301\u7EED2\u8F6E\u3002",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        vfx: "wujing_sand",
        propId: "prop_dragon_lance",
        shieldRatio: 1.65,
        cleanseCount: 1,
        allyStatuses: [{ kind: "def_up", turns: 2, value: 0.18 }]
      }
    }
  },
  wen_zhong: {
    id: "wen_zhong",
    name: "\u95FB\u4EF2",
    title: "\u4E5D\u5929\u5E94\u5143",
    rarity: 3,
    path: "immortal",
    faction: "jie",
    element: "thunder",
    role: "mage",
    playable: true,
    artId: "wen_zhong",
    signatureProp: "prop_thunder_whip",
    lore: "\u96CC\u96C4\u53CC\u97AD\u672C\u662F\u4E24\u6761\u86DF\u9F99\u3002\u95FB\u592A\u5E08\u626C\u97AD\u95EE\u7F6A\u65F6\uFF0C\u4E91\u6D77\u4E2D\u4FBF\u6709\u96F7\u90E8\u8BF8\u5C06\u5E94\u58F0\u3002",
    baseStats: { hp: 1770, atk: 237, def: 109, spd: 114, crit: 0.21, critDmg: 1.72 },
    passive: {
      key: "wen_zhong_thunder",
      name: "\u96F7\u90E8\u70B9\u5C06",
      desc: "\u6BCF\u8F6E\u5DF1\u65B9\u9996\u6B21\u89E6\u53D1\u6C34\u96F7\u611F\u7535\u65F6\uFF0C\u5168\u961F\u56DE\u590D12\u70B9\u6012\u6C14\u3002"
    },
    basic: {
      id: "wen_zhong_basic",
      name: "\u60CA\u96F7\u97AD",
      kind: "basic",
      target: "any_enemy",
      desc: "\u86DF\u97AD\u5F15\u96F7\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u65BD\u52A0\u611F\u75352\u8F6E\u3002",
      rageGain: 35,
      rageCost: 0,
      power: 1.16,
      vfx: "basic_spell",
      propId: "prop_thunder_whip",
      statuses: [{ kind: "shock", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "wen_zhong_ult",
      name: "\u4E5D\u5929\u5E94\u5143\xB7\u666E\u5316\u795E\u96F7",
      kind: "ultimate",
      target: "all_enemies",
      desc: "\u795E\u96F7\u8F70\u51FB\u5168\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u5BF9\u5DF2\u6709\u611F\u7535\u7684\u76EE\u6807\u589E\u4F2425%\u3002\u524A\u51CF16\u70B9\u6012\u6C14\uFF0C\u65BD\u52A0\u611F\u75352\u8F6E\u3002",
      rageGain: 0,
      rageCost: 100,
      power: 1.87,
      vfx: "thunder_judgment",
      propId: "prop_thunder_whip",
      rageDrain: 16,
      bonusPerStatus: { kind: "shock", mult: 0.25 },
      statuses: [{ kind: "shock", turns: 2, value: 1 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u53CC\u97AD\u593A\u52BF \xB7 \u9A71\u6563\u7729\u6655",
      skill: {
        id: "wen_zhong_ex",
        name: "\u96CC\u96C4\u53CC\u97AD\xB7\u4E8C\u86DF\u65AD\u7F6A",
        kind: "exclusive",
        target: "any_enemy",
        desc: "\u53CC\u86DF\u5939\u51FB\u5355\u4F53\uFF0C\u4E24\u51FB\u5171{power}\u96F7\u4F24\uFF0C\u9A71\u65632\u4E2A\u589E\u76CA\uFF0C\u7729\u66551\u8F6E\u3002",
        rageGain: 0,
        rageCost: 0,
        power: 2.96,
        hits: 2,
        vfx: "thunder_judgment",
        propId: "prop_thunder_whip",
        dispelCount: 2,
        statuses: [{ kind: "stun", value: 1, turns: 1 }]
      }
    }
  },
  niu_mowang: {
    id: "niu_mowang",
    name: "\u725B\u9B54\u738B",
    title: "\u5E73\u5929\u5927\u5723",
    rarity: 3,
    path: "martial",
    faction: "west",
    element: "earth",
    role: "warrior",
    playable: true,
    artId: "niu_mowang",
    signatureProp: "prop_iron_staff",
    lore: "\u79EF\u96F7\u5C71\u5934\u4E00\u58F0\u957F\u5578\uFF0C\u62AB\u6302\u4E0A\u9635\u7684\u5374\u662F\u4E2A\u4F7F\u68D2\u7684\u9B41\u68A7\u6C49\u5B50\u3002\u76FE\u8D8A\u575A\uFF0C\u4ED6\u90A3\u6839\u6DF7\u94C1\u68CD\u843D\u5F97\u8D8A\u6C89\u3002",
    baseStats: { hp: 2110, atk: 231, def: 129, spd: 102, crit: 0.19, critDmg: 1.74 },
    passive: {
      key: "niu_mowang_shatter",
      name: "\u649E\u9635\u86EE\u529B",
      desc: "\u6BCF\u8F6E\u9996\u6B21\u7528\u62DB\u5F0F\u51FB\u7834\u62A4\u76FE\u65F6\uFF0C\u56DE\u590D20\u70B9\u6012\u6C14\u3002\u76EE\u6807\u82E5\u672A\u5012\u4E0B\uFF0C\u8FFD\u52A0\u725B\u9B54\u738B\u653B\u51FB\u529B80%\u7684\u771F\u5B9E\u4F24\u5BB3\u3002"
    },
    basic: {
      id: "niu_mowang_basic",
      name: "\u6DF7\u94C1\u68CD\xB7\u64BC\u5730",
      kind: "basic",
      target: "front_enemy",
      desc: "\u91CD\u7838\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD8100%\uFF0C\u964D\u4F4E\u76EE\u680715%\u9632\u5FA12\u8F6E\u3002",
      rageGain: 34,
      rageCost: 0,
      power: 1.17,
      vfx: "basic_slash",
      propId: "prop_iron_staff",
      shieldBreakerMult: 2,
      statuses: [{ kind: "def_down", value: 0.15, turns: 2 }]
    },
    ultimate: {
      id: "niu_mowang_ult",
      name: "\u5E73\u5929\u5927\u5723\xB7\u88C2\u5CB3",
      kind: "ultimate",
      target: "enemy_row",
      desc: "\u6DF7\u94C1\u68CD\u6A2A\u65AD\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD8120%\u3002\u51FB\u7834\u654C\u9635\uFF0C\u964D\u4F4E\u76EE\u680725%\u9632\u5FA12\u8F6E\u3002",
      rageGain: 0,
      rageCost: 100,
      power: 2.36,
      vfx: "xingtian_cleave",
      propId: "prop_iron_staff",
      shieldBreakerMult: 2.2,
      breakArray: true,
      statuses: [{ kind: "def_down", value: 0.25, turns: 2 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u51B2\u950B\u8D2F\u5217 \xB7 \u55DC\u8840\u62A4\u9635",
      skill: {
        id: "niu_mowang_ex",
        name: "\u83BD\u725B\u8E0F\u9635",
        kind: "exclusive",
        target: "enemy_col",
        desc: "\u51B2\u5411\u62A4\u76FE\u603B\u91CF\u6700\u9AD8\u7684\u4E00\u5217\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3+100%\uFF0C\u6309\u5B9E\u9645\u6263\u8840\u91CF\u768425%\u5438\u8840\u3002\u81EA\u8EAB\u5632\u8BBD2\u8F6E\u3002",
        rageGain: 0,
        rageCost: 0,
        power: 2.68,
        vfx: "boss_cleave",
        propId: "prop_iron_staff",
        lifesteal: 0.25,
        shieldBreakerMult: 2,
        statuses: [{ kind: "taunt", value: 1, turns: 2, onSelf: true }]
      }
    }
  },
  tang_sanzang: {
    id: "tang_sanzang",
    name: "\u5510\u50E7",
    title: "\u5927\u5510\u5723\u50E7",
    rarity: 2,
    path: "mystic",
    faction: "west",
    element: "wood",
    role: "support",
    playable: true,
    artId: "tang_sanzang",
    signatureProp: "prop_khakkhara",
    lore: "\u4E5D\u73AF\u9521\u6756\u6572\u8FC7\u4E07\u91CC\u98CE\u6C99\uFF0C\u7D2B\u91D1\u94B5\u76C2\u4E5F\u66FE\u7A7A\u8FC7\u8BB8\u591A\u56DE\u3002\u60DF\u6709\u4E00\u5377\u5FC3\u7ECF\uFF0C\u5E08\u5F92\u56DB\u4EBA\u4E00\u8DEF\u8BF5\u6765\uFF0C\u4ECE\u672A\u843D\u4E0B\u4E00\u4E2A\u5B57\u3002",
    baseStats: { hp: 1780, atk: 192, def: 111, spd: 113, crit: 0.14, critDmg: 1.55 },
    passive: {
      key: "tang_sanzang_sutra",
      name: "\u6E05\u5FC3\u68B5\u97F3",
      desc: "\u6BCF\u8F6E\u4E3A\u9996\u540D\u5C06\u88AB\u7729\u6655\u6216\u5C01\u6CD5\u963B\u6B62\u51FA\u62DB\u7684\u961F\u53CB\u89E3\u9664\u8FD9\u4E24\u79CD\u63A7\u5236\uFF0C\u5E76\u4E3A\u5176\u84C4\u52BF1\u5C42\u3002\u5510\u50E7\u5728\u9635\u65F6\u751F\u6548\uFF0C\u53EF\u6551\u81EA\u5DF1\u3002"
    },
    basic: {
      id: "tang_sanzang_basic",
      name: "\u7D2B\u91D1\u94B5\xB7\u7518\u9732",
      kind: "basic",
      target: "lowest_ally",
      desc: "\u4E3A\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u6062\u590D\u5510\u50E7\u653B\u51FB\u529B{healRatio}\u7684\u751F\u547D\uFF0C\u56DE\u590D12\u70B9\u6012\u6C14\u3002",
      rageGain: 38,
      rageCost: 0,
      power: 0,
      vfx: "guanyin_dew",
      propId: "prop_golden_bowl",
      healRatio: 1.24,
      rageGrant: 12
    },
    ultimate: {
      id: "tang_sanzang_ult",
      name: "\u5927\u4E58\u5FC3\u7ECF\xB7\u6E21\u5384",
      kind: "ultimate",
      target: "all_allies",
      desc: "\u7ECF\u6587\u62A4\u4F51\u5168\u961F\uFF0C\u4EE5\u5510\u50E7\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u3002\u6B64\u540E2\u8F6E\uFF0C\u6BCF\u8F6E\u672B\u6062\u590D\u5404\u81EA\u751F\u547D\u4E0A\u9650\u768412%\u3002",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      vfx: "golden_bell",
      propId: "prop_khakkhara",
      healRatio: 1.84,
      cleanseCount: 2,
      allyStatuses: [{ kind: "regen", turns: 2, value: 0.12 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u7D27\u7B8D\u5492 \xB7 \u5355\u4F53\u5C01\u6CD5",
      skill: {
        id: "tang_sanzang_ex",
        name: "\u7D27\u7B8D\u5492\xB7\u5B9A\u5FC3",
        kind: "exclusive",
        target: "any_enemy",
        desc: "\u7D27\u7B8D\u6536\u675F\u5355\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u524A\u51CF35\u70B9\u6012\u6C14\u3002\u5C01\u6CD5\u5E76\u964D\u4F4E\u76EE\u680718%\u653B\u51FB\uFF0C\u6301\u7EED2\u8F6E\u3002",
        rageGain: 0,
        rageCost: 0,
        power: 1.86,
        vfx: "golden_bell",
        propId: "prop_golden_bowl",
        rageDrain: 35,
        statuses: [{ kind: "seal", value: 1, turns: 2 }, { kind: "atk_down", value: 0.18, turns: 2 }]
      }
    }
  }
};
var AWAKENING_GIFTS = {
  pangu: {
    name: "\u5F00\u5929\u6E05\u6D4A",
    desc: "\u6301\u76FE\u65BD\u653E\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u65F6\uFF0C\u65A7\u950B\u5BF9\u6BCF\u540D\u547D\u4E2D\u540E\u4ECD\u5728\u9635\u7684\u654C\u4EBA\u8FFD\u52A0\u771F\u5B9E\u4F24\u5BB3\uFF0C\u76F8\u5F53\u4E8E\u51FA\u624B\u65F6\u62A4\u76FE\u503C\u768445%\u3002\u4E0D\u6D88\u8017\u62A4\u76FE\u3002"
  },
  nuwa: {
    name: "\u4E94\u8272\u8FD8\u9B42",
    desc: "\u7EDD\u6280\u5148\u65511\u4EBA\u81F330%\u8840\uFF0C\u4E13\u5C5E\u6551\u5168\u5458\u81F345%\u8840\u3002\u9020\u5316\u514D\u6B7B\u65F6\uFF0C\u540C\u5217\u961F\u53CB\u83B72\u5C42\u9020\u5316\u3002\u8F6E\u521D\u6EE1\u5951\u4E14\u6C14\u8840\u81F3\u5C1180%\u7684\u4E3B\u653B\u56DE\u590D18\u70B9\u6012\u6C14\u3002"
  },
  fuxi: {
    name: "\u6CB3\u56FE\u5F52\u4F4D",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u7ED3\u675F\u65F6\uFF0C\u82E5\u5DF1\u65B9\u65E0\u4E3B\u9635\uFF0C\u81EA\u52A8\u7ACB\u8D772\u8F6E\u516B\u5366\u7384\u7532\u9635\u3002\u5DF2\u6709\u4E3B\u9635\u65F6\uFF0C\u6539\u4E3A\u9635\u773C\u56DE\u590D35\u70B9\u6012\u6C14\u5E76\u83B7\u5F97\u5176\u751F\u547D\u4E0A\u965020%\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002"
  },
  xingtian: {
    name: "\u65AD\u9996\u72B9\u6218",
    desc: "\u6BCF\u573A\u9996\u6B21\u53D7\u4F24\u540E\u4ECD\u5728\u9635\u4E14\u751F\u547D\u4E0D\u9AD8\u4E8E50%\u65F6\uFF0C\u51C0\u5316\u81EA\u8EAB\u5168\u90E8\u51CF\u76CA\u3001\u56DE\u6EE1\u6012\u6C14\u5E76\u83B7\u5F972\u8F6E\u4E0D\u5C48\uFF0C\u80FD\u62B5\u63211\u6B21\u81F4\u547D\u4F24\u5E76\u6062\u590D24%\u751F\u547D\u3002"
  },
  hou_yi: {
    name: "\u9010\u65E5\u7A7F\u5FC3",
    desc: "\u7EDD\u6280\u5BF9\u6BCF\u540D\u654C\u4EBA\u7684\u7B2C\u4E09\u7BAD\u65E0\u89C6\u62A4\u76FE\u3002\u8FD9\u4E00\u7BAD\u548C\u4E13\u5C5E\u6280\u547D\u4E2D\u540E\uFF0C\u8FFD\u52A0\u76EE\u6807\u5DF2\u635F\u751F\u547D20%\u7684\u7A7F\u76FE\u771F\u5B9E\u4F24\u5BB3\uFF0C\u6700\u9AD8\u4E3A\u540E\u7FBF\u653B\u51FB\u529B\u7684120%\u3002"
  },
  baize: {
    name: "\u4E07\u5996\u5C3D\u5F55",
    desc: "\u6BCF\u8F6E\u5DF1\u65B9\u795E\u5C06\u7B2C\u4E00\u6B21\u7528\u62DB\u5F0F\u547D\u4E2D\u5E26\u7834\u7EFD\u7684\u654C\u4EBA\u65F6\uFF0C\u8BE5\u6BB5\u5FC5\u5B9A\u66B4\u51FB\u3002\u6BCF\u540D\u654C\u4EBA\u72EC\u7ACB\u8BA1\u7B97\u3002"
  },
  ao_bing: {
    name: "\u9006\u9CDE\u6F6E\u8FD4",
    desc: "\u654C\u65B9\u62DB\u5F0F\u51FB\u7834\u5DF1\u65B9\u62A4\u76FE\u65F6\uFF0C\u6556\u4E19\u4EE5\u653B\u51FB\u529B68%\u7684\u6C34\u4F24\u53CD\u9707\u653B\u51FB\u8005\uFF0C\u5E76\u65BD\u52A0\u6F6E\u6E7F2\u8F6E\u3002\u6BCF\u8F6E\u81F3\u591A\u89E6\u53D12\u6B21\u3002"
  },
  laojun: {
    name: "\u4E5D\u8F6C\u8FD8\u4E39",
    desc: "\u6BCF\u8F6E\u9996\u6B21\u6253\u51FA\u6D88\u8017\u7075\u529B\u7684\u795E\u901A\u6216\u7075\u5B9D\u724C\u65F6\uFF0C\u7ACB\u5373\u8FD4\u8FD81\u70B9\u7075\u529B\u3002\u53EF\u4EE5\u548C\u9996\u724C\u56DE\u7075\u53E0\u52A0\u3002"
  },
  yuanshi: {
    name: "\u4E07\u7081\u5F52\u5B97",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u6BCF\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u5168\u961F\u56DE\u590D8\u70B9\u6012\u6C14\uFF0C\u6BCF\u6B21\u51FA\u62DB\u81F3\u591A24\u70B9\u3002\u82E5\u672A\u9A71\u6563\uFF0C\u7ED9\u4E3B\u76EE\u6807\u65BD\u52A040%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002"
  },
  sun_wukong: {
    name: "\u4F59\u52BF\u8FFD\u5C71",
    desc: "\u7EDD\u6280\u4E09\u68D2\u9014\u4E2D\u51FB\u5012\u654C\u4EBA\uFF0C\u4F59\u68D2\u8F6C\u653B\u4E0B\u4E00\u540D\u654C\u4EBA\u3002\u6253\u51FA\u7B2C\u4E09\u68D2\u540E\uFF0C\u5168\u961F\u83B7\u5F97\u5B59\u609F\u7A7A\u653B\u51FB\u529B90%\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002"
  },
  nezha: {
    name: "\u83B2\u706B\u6E21\u5384",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u547D\u4E2D\u5DF2\u6709\u707C\u70E7\u7684\u654C\u4EBA\u65F6\uFF0C\u51C0\u5316\u5168\u961F1\u4E2A\u51CF\u76CA\uFF0C\u4E3A\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u65BD\u52A0\u5176\u751F\u547D\u4E0A\u965025%\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002\u6BCF\u6B21\u51FA\u62DB\u53EA\u89E6\u53D11\u6B21\u3002"
  },
  yang_jian: {
    name: "\u5929\u773C\u622A\u547D",
    desc: "\u7EDD\u6280\u548C\u4E13\u5C5E\u6280\u4F18\u5148\u9501\u5B9A\u5DF2\u4EAE\u51FA\u7EDD\u6280\u4E14\u4ECD\u80FD\u91CA\u653E\u7684\u654C\u4EBA\uFF0C\u540E\u6392\u4F18\u5148\u3002\u547D\u4E2D\u6B64\u7C7B\u76EE\u6807\u65F6\u524A\u51CF45\u70B9\u6012\u6C14\u5E76\u5C01\u6CD51\u8F6E\u3002\u9996\u9886\u7684\u5C01\u6CD5\u8F6C\u4E3A\u964D\u653B\u7834\u7532\u3002"
  },
  jiang_ziya: {
    name: "\u5C01\u795E\u70B9\u5C06",
    desc: "\u6BCF\u8F6E\u6253\u51FA\u9996\u5F20\u4E13\u5C5E\u724C\u65F6\uFF0C\u5BF9\u5E94\u795E\u5C06\u7ACB\u523B\u56DE\u6EE1\u6012\u6C14\uFF0C\u83B7\u5F972\u8F6E\u4E0D\u5C48\uFF0C\u80FD\u62B5\u63211\u6B21\u81F4\u547D\u4F24\u5E76\u6062\u590D24%\u751F\u547D\u3002\u4E13\u5C5E\u6280\u4E0D\u6D88\u8017\u6012\u6C14\u3002"
  },
  guanyin: {
    name: "\u51C0\u74F6\u56DE\u6625",
    desc: "\u6148\u822A\u6210\u529F\u51C0\u5316\u65F6\uFF0C\u4E3A\u76EE\u6807\u6062\u590D\u5DF2\u635F\u751F\u547D\u768435%\u3002\u540C\u4E00\u6B21\u51C0\u5316\u79FB\u9664\u591A\u4E2A\u51CF\u76CA\u4E5F\u53EA\u89E6\u53D11\u6B21\u3002"
  },
  leizhenzi: {
    name: "\u98CE\u96F7\u6210\u7F51",
    desc: "\u96F7\u51FB\u4F20\u5BFC\u6539\u4E3A\u547D\u4E2D\u539F\u76EE\u6807\u4EE5\u5916\u7684\u5168\u4F53\u654C\u4EBA\uFF0C\u5404\u53D7\u96F7\u9707\u5B50\u653B\u51FB\u529B34%\u7684\u96F7\u4F24\u5E76\u611F\u75352\u8F6E\u3002\u6BCF\u8F6E\u4ECD\u81F3\u591A\u4F20\u5BFC2\u6B21\u3002"
  },
  tongtian: {
    name: "\u8BDB\u4ED9\u4F59\u5251",
    desc: "\u5F15\u7206\u5251\u5370\u65F6\uFF0C\u5251\u6C14\u8D2F\u7A7F\u540C\u5217\u53E6\u4E00\u540D\u654C\u4EBA\uFF0C\u9020\u6210\u4E0E\u672C\u6B21\u5251\u5370\u5F15\u7206\u7B49\u91CF\u7684\u771F\u5B9E\u4F24\u5BB3\u3002"
  },
  yunxiao: {
    name: "\u4E5D\u66F2\u79FB\u661F",
    desc: "\u6BCF\u6B21\u7528\u62DB\u5F0F\u524A\u51CF\u6012\u6C14\u65F6\uFF0C\u5C06\u5B9E\u9645\u524A\u51CF\u91CF\u7684\u4E00\u534A\u8F6C\u7ED9\u9664\u81EA\u5DF1\u5916\u6012\u6C14\u6700\u9AD8\u4E14\u5C1A\u672A\u84C4\u6EE1\u7684\u961F\u53CB\uFF0C\u5411\u4E0B\u53D6\u6574\u3002"
  },
  zhao_gongming: {
    name: "\u7384\u575B\u6563\u8D22",
    desc: "\u8D22\u6C14\u79EF\u81F32\u30014\u30016\u5C42\u65F6\uFF0C\u5168\u961F\u7ACB\u5373\u56DE\u590D15\u70B9\u6012\u6C14\uFF0C\u4E0B\u8F6E\u989D\u5916\u83B7\u5F971\u70B9\u7075\u529B\u3002"
  },
  shen_gongbao: {
    name: "\u5317\u6D77\u7275\u9B42",
    desc: "\u65BD\u653E\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u540E\uFF0C\u82E5\u4E3B\u76EE\u6807\u4ECD\u5728\u9635\uFF0C\u5C06\u5176\u964D\u653B\u3001\u7834\u7532\u548C\u5C01\u6CD5\u6269\u6563\u7ED9\u5176\u4F59\u654C\u4EBA\uFF0C\u4FDD\u7559\u5269\u4F59\u8F6E\u6570\u3002\u9996\u9886\u7684\u5C01\u6CD5\u8F6C\u4E3A\u964D\u653B\u7834\u7532\u3002"
  },
  wen_zhong: {
    name: "\u96F7\u72F1\u95EE\u7F6A",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u6BCF\u547D\u4E2D1\u540D\u51FA\u62DB\u524D\u5DF2\u611F\u7535\u7684\u654C\u4EBA\uFF0C\u95FB\u4EF2\u56DE\u590D12\u70B9\u6012\u6C14\uFF0C\u5C01\u6CD5\u8BE5\u76EE\u68071\u8F6E\u3002\u9996\u9886\u7684\u5C01\u6CD5\u8F6C\u4E3A\u964D\u653B\u7834\u7532\u3002"
  },
  zhu_bajie: {
    name: "\u51C0\u575B\u541E\u5384",
    desc: "\u5728\u524D\u6392\u53CD\u51FB\u540E\uFF0C\u541E\u6389\u81EA\u8EAB\u5168\u90E8\u51CF\u76CA\u3002\u6BCF\u541E\u63891\u4E2A\uFF0C\u6062\u590D\u81EA\u8EAB\u751F\u547D\u4E0A\u9650\u768412%\uFF0C\u989D\u5916\u56DE\u590D15\u70B9\u6012\u6C14\u3002"
  },
  sha_wujing: {
    name: "\u7F57\u6C49\u62A4\u6E21",
    desc: "\u6BCF\u8F6E\u5F00\u59CB\uFF0C\u81EA\u8EAB\u62A4\u76FE\u751F\u6548\u540E\uFF0C\u5C06\u5F53\u524D\u62A4\u76FE\u7B49\u91CF\u590D\u5236\u7ED9\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u53E6\u4E00\u540D\u961F\u53CB\uFF0C\u6301\u7EED2\u8F6E\u3002"
  },
  hong_haier: {
    name: "\u85AA\u706B\u4E0D\u706D",
    desc: "\u65BD\u653E\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u540E\uFF0C\u7ACB\u5373\u989D\u5916\u7ED3\u7B97\u5168\u4F53\u654C\u4EBA\u7684\u707C\u70E7\u4F24\u5BB31\u6B21\u3002\u4E0D\u6D88\u8017\u6301\u7EED\u8F6E\u6570\uFF0C\u4E0D\u89E6\u53D1\u8F6E\u672B\u56DE\u6012\u3002"
  },
  tieshan: {
    name: "\u592A\u9634\u501F\u98CE",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u5C06\u9A71\u6563\u7684\u653B\u51FB\u3001\u9632\u5FA1\u3001\u901F\u5EA6\u548C\u66B4\u51FB\u589E\u76CA\u8F6C\u8D60\u5168\u961F\uFF0C\u6301\u7EED2\u8F6E\u3002\u6BCF\u79CD\u53EA\u53D6\u6700\u9AD8\u503C\u3002"
  },
  niu_mowang: {
    name: "\u9694\u5C71\u9707\u5CB3",
    desc: "\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u6BCF\u547D\u4E2D1\u540D\u524D\u6392\u654C\u4EBA\uFF0C\u5BF9\u5176\u540C\u5217\u540E\u6392\u8FFD\u52A0\u725B\u9B54\u738B\u653B\u51FB\u529B80%\u7684\u771F\u5B9E\u4F24\u5BB3\u3002\u82E5\u65E0\u540E\u6392\uFF0C\u4F59\u9707\u843D\u5728\u524D\u6392\u81EA\u8EAB\u3002"
  },
  tang_sanzang: {
    name: "\u6148\u822A\u6E21\u751F",
    desc: "\u5510\u50E7\u5728\u9635\u65F6\uFF0C\u6BCF\u573A\u53EF\u6551\u56DE1\u540D\u5373\u5C06\u9635\u4EA1\u7684\u5176\u4ED6\u961F\u53CB\uFF0C\u4EE4\u5176\u6062\u590D35%\u751F\u547D\u3001\u51C0\u5316\u5168\u90E8\u51CF\u76CA\u5E76\u56DE\u590D35\u70B9\u6012\u6C14\u3002\u5148\u7ED3\u7B97\u5176\u4ED6\u514D\u6B7B\u6548\u679C\u3002"
  }
};

// src/data/scaledText.ts
function scaledText(template, data, multiplier) {
  return template.replace(/\{(\w+)\}/g, (_, field) => {
    const value = data[field];
    if (typeof value !== "number") throw new Error("Missing skill coefficient: " + field);
    return Math.round(value * multiplier * 1e4) / 100 + "%";
  });
}

// src/data/deities.ts
var RARITY_INFO = {
  0: { name: "\u51E1\u54C1", tag: "N", color: "#9BA9B4", glowHex: "#8A9CA8", shardValue: 12 },
  1: { name: "\u7075\u54C1", tag: "R", color: "#45D0A8", glowHex: "#43D4AA", shardValue: 18 },
  2: { name: "\u4ED9\u54C1", tag: "SR", color: "#B874FF", glowHex: "#BD78FF", shardValue: 28 },
  3: { name: "\u795E\u54C1", tag: "SSR", color: "#FFBC42", glowHex: "#FFC84D", shardValue: 45 },
  4: { name: "\u6D2A\u8352", tag: "UR", color: "#FF5E6C", glowHex: "#FF6B78", shardValue: 65 }
};
var ELEMENT_INFO = {
  metal: { name: "\u91D1", color: "#F3D06B", beats: "wood", desc: "\u514B\u6728(+25%\u4F24)\u3002\u707C\u70E7\u89E6\u53D1\u771F\u706B\u7194\u7532\u3002\u63A5\u529B\u65F6\u82E5\u67092\u5C42\u706B\uFF0C\u4E3A\u81EA\u5DF1\u84C4\u52BF1\u5C42\u3002" },
  wood: { name: "\u6728", color: "#58D68D", beats: "earth", desc: "\u514B\u571F(+25%\u4F24)\u3002\u6F6E\u6E7F\u89E6\u53D1\u7075\u6728\u6ECB\u517B\uFF0C\u63A5\u529B\u65F6\u51C0\u5316\u5E03\u96E8\u80051\u4E2A\u51CF\u76CA\u3002" },
  earth: { name: "\u571F", color: "#D49A5A", beats: "water", desc: "\u514B\u6C34(+25%\u4F24)\u3002\u707C\u70E7\u6216\u611F\u7535\u89E6\u53D1\u9707\u5CB3\u5D29\u5CA9\uFF0C\u63A5\u529B\u65F6\u4E3A\u5F15\u5B50\u65BD\u52A0\u8005\u52A08%\u751F\u547D\u76FE\u3002" },
  water: { name: "\u6C34", color: "#4DB8FF", beats: "fire", desc: "\u514B\u706B(+25%\u4F24)\u3002\u5148\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u518D\u7528\u96F7\u7CFB\u653B\u51FB\u89E6\u53D1\u611F\u7535\u3002" },
  fire: { name: "\u706B", color: "#FF6B4A", beats: "metal", desc: "\u514B\u91D1(+25%\u4F24)\u3002\u5148\u65BD\u52A0\u707C\u70E7\uFF0C\u518D\u7528\u91D1\u7CFB\u653B\u51FB\u89E6\u53D1\u300C\u771F\u706B\u7194\u7532\u300D\u3002" },
  thunder: { name: "\u96F7", color: "#A5C8FF", desc: "\u7834\u76FE+20%\u3002\u6F6E\u6E7F\u89E6\u53D1\u611F\u7535\uFF0C\u6BCF\u5C06\u5BF9\u6BCF\u654C\u6BCF\u8F6E\u4E00\u6B21\uFF0C\u5355\u4F53\u96F7\u51FB\u8FD8\u80FD\u4F20\u5BFC\u3002\u63A5\u529B\u65F6\u4E3A\u5E03\u96E8\u8005\u56DE\u601212\u70B9\u3002" }
};
var FACTION_INFO = {
  primordial: {
    name: "\u6D2A\u8352\u53E4\u795E",
    color: "#F5C453",
    tier1Need: 2,
    tier1Desc: "\u5F00\u573A\u5168\u961F\u83B714%\u6700\u5927\u751F\u547D\u62A4\u76FE",
    tier2Need: 4,
    tier2Desc: "\u6301\u76FE\u65F6\u76F4\u63A5\u4F24\u5BB3+22%\uFF0C\u8F6E\u672B\u6062\u590D6%\u751F\u547D"
  },
  chan: {
    name: "\u9610\u6559\u7389\u865A",
    color: "#63C5FF",
    tier1Need: 2,
    tier1Desc: "\u66B4\u51FB\u7387+14%\uFF0C\u5F00\u573A\u6012\u6C14+22",
    tier2Need: 4,
    tier2Desc: "\u653B\u51FB\u578B\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u547D\u4E2D\u540E\u8FFD\u52A0\u4E00\u6B21\u5929\u96F7(40%\u653B)"
  },
  jie: {
    name: "\u622A\u6559\u78A7\u6E38",
    color: "#C77DFF",
    tier1Need: 2,
    tier1Desc: "\u76EE\u6807\u6BCF\u5E261\u79CD\u51CF\u76CA\uFF0C\u76F4\u63A5\u4F24\u5BB3+8%(\u4E0A\u9650+32%)",
    tier2Need: 4,
    tier2Desc: "\u5E38\u89C4\u653B\u51FB\u9644\u52A016%\u7834\u7532\uFF0C\u589E\u4F24\u5347\u81F3\u6BCF\u79CD\u51CF\u76CA11%(\u4E0A\u965044%)"
  },
  west: {
    name: "\u897F\u6E38\u53D6\u7ECF",
    color: "#FF7043",
    tier1Need: 2,
    tier1Desc: "\u524D\u6392\u53D7\u51FB\u6263\u8840\u65F6\u5168\u961F\u56DE\u590D8\u70B9\u6012\u6C14(\u6BCF\u8F6E\u96502\u6B21)",
    tier2Need: 3,
    tier2Desc: "\u5168\u961F\u7EDD\u6280\u4E0E\u4E13\u5C5E\u6280\u4F24\u5BB3+24%\u5E76\u6BCF\u8F6E\u51C0\u53161\u51CF\u76CA"
  }
};
var REALM_NAMES = ["\u70BC\u6C14", "\u7B51\u57FA", "\u91D1\u4E39", "\u5143\u5A74", "\u5927\u7F57\u91D1\u4ED9"];
function getSkillMultiplier(skillLv = 1) {
  return 1 + (skillLv - 1) * 0.08;
}
var DEITIES = {
  // =========================================================================
  // 武道系 MARTIAL
  // =========================================================================
  pangu: {
    id: "pangu",
    name: "\u76D8\u53E4",
    title: "\u5F00\u5929\u53E4\u795E",
    rarity: 4,
    path: "martial",
    faction: "primordial",
    element: "earth",
    role: "tank",
    playable: true,
    artId: "pangu",
    signatureProp: "prop_pangu_axe",
    lore: "\u6267\u6DF7\u6C8C\u5F00\u5929\u65A7\u5288\u5F00\u9E3F\u8499\uFF0C\u6E05\u6D4A\u65E2\u5206\u800C\u8EAB\u5316\u5C71\u5DDD\u3002\u7ACB\u4E8E\u9635\u524D\u5219\u5982\u4E0D\u5468\u5C71\u5CD9\u3002",
    baseStats: { hp: 2510, atk: 187, def: 184, spd: 90, crit: 0.16, critDmg: 1.65 },
    passive: {
      name: "\u6DF7\u6C8C\u771F\u8EAB",
      desc: "\u5F00\u573A\u83B724%\u751F\u547D\u76FE\u3002\u6301\u76FE\u51CF\u4F2418%\u3001\u6321\u9996\u6B21\u7729\u6655\u6216\u5C01\u6CD5\u3002\u524D\u6392\u6301\u76FE\u65F6\uFF0C\u6BCF\u8F6E\u66FF\u540C\u5217\u540E\u6392\u63211\u6B21\u5355\u4F53\u62DB\u5F0F\uFF0C\u5E76\u4E3A\u5176\u84C4\u52BF1\u5C42\u3002",
      key: "pangu_bastion"
    },
    basic: {
      id: "pangu_basic",
      name: "\u88C2\u77F3\u91CD\u5288",
      desc: "\u91CD\u5288\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\u3002\u81EA\u8EAB\u83B7\u5F97\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 34,
      rageCost: 0,
      power: 1.08,
      selfShieldMaxHpRatio: 0.12,
      vfx: "basic_slash",
      propId: "prop_pangu_axe"
    },
    ultimate: {
      id: "pangu_ult",
      name: "\u5F00\u5929\u8F9F\u5730",
      desc: "\u76D8\u53E4\u65A7\u88C2\u82CD\u7A79\uFF0C\u65E0\u89C6\u62A4\u76FE\u5BF9\u5168\u4F53\u9020\u6210{power}\u571F\u4F24\u3002\u4E3A\u6BCF\u540D\u961F\u53CB\u65BD\u52A0\u76F8\u5F53\u4E8E\u76D8\u53E4\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 2.05,
      ignoreShield: true,
      shieldRatio: 0.9,
      vfx: "pangu_axe",
      propId: "prop_pangu_axe"
    },
    exclusive: {
      cost: 2,
      subtitle: "\u7834\u9635\u5DE8\u65A7\xB7\u62A4\u8EAB\u5632\u8BBD",
      skill: {
        id: "pangu_ex",
        name: "\u9E3F\u8499\u65AD\u754C\u65A7",
        desc: "\u6A2A\u65A9\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD880%\uFF0C\u7834\u9635\u5E76\u4F7F\u76EE\u6807\u9632\u5FA1\u964D\u4F4E25%\u3002\u81EA\u8EAB\u5632\u8BBD\u5E76\u83B7\u5F97\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 2.35,
        shieldBreakerMult: 1.8,
        breakArray: true,
        selfShieldMaxHpRatio: 0.28,
        vfx: "pangu_axe",
        propId: "prop_pangu_axe",
        statuses: [
          { kind: "taunt", turns: 2, value: 1, onSelf: true },
          { kind: "def_down", turns: 2, value: 0.25 }
        ]
      }
    }
  },
  sun_wukong: {
    id: "sun_wukong",
    name: "\u5B59\u609F\u7A7A",
    title: "\u9F50\u5929\u5927\u5723",
    rarity: 3,
    path: "martial",
    faction: "west",
    element: "fire",
    role: "warrior",
    playable: true,
    artId: "sun_wukong",
    signatureProp: "prop_jingu_bang",
    lore: "\u82B1\u679C\u5C71\u77F3\u7334\u5F97\u9053\uFF0C\u6267\u4E00\u4E07\u4E09\u5343\u4E94\u767E\u65A4\u5982\u610F\u91D1\u7B8D\u68D2\uFF0C\u706B\u773C\u91D1\u775B\u7834\u5C3D\u865A\u5984\u3002",
    baseStats: { hp: 1330, atk: 278, def: 87, spd: 124, crit: 0.3, critDmg: 2.01 },
    passive: {
      name: "\u4E03\u5341\u4E8C\u53D8",
      desc: "\u6BCF\u68D2\u7559\u4E0B\u6597\u75D5\uFF0C\u6301\u7EED2\u8F6E\u3002\u6BCF\u5C42\u4F7F\u609F\u7A7A\u5BF9\u8BE5\u654C\u7684\u540E\u7EED\u76F4\u51FB\u589E\u4F2410%\uFF0C\u6700\u591A4\u5C42\u3002\u6BCF\u573A\u9996\u6B21\u81F4\u547D\u4F24\u89E6\u53D1\u6BEB\u6BDB\u66FF\u8EAB\uFF0C\u6062\u590D38%\u751F\u547D\u548C35\u70B9\u6012\u6C14\u3002",
      key: "wukong_72"
    },
    basic: {
      id: "wukong_basic",
      name: "\u91D1\u7B8D\u6A2A\u626B",
      desc: "\u821E\u68CD\u91CD\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u706B\u4F24\u3002\u670950%\u6982\u7387\u4F7F\u81EA\u8EAB\u653B\u51FB\u63D0\u9AD815%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 35,
      rageCost: 0,
      power: 1.18,
      vfx: "basic_slash",
      propId: "prop_jingu_bang",
      statuses: [{ kind: "atk_up", turns: 2, value: 0.15, onSelf: true, chance: 0.5 }]
    },
    ultimate: {
      id: "wukong_ult",
      name: "\u6CD5\u5929\u8C61\u5730\xB7\u64CE\u5929\u4E00\u68D2",
      desc: "\u8FDE\u51FB\u524D\u63923\u6B21\uFF0C\u5171\u9020\u6210{power}\u706B\u4F24\u3002\u751F\u547D\u9AD8\u4E8E10%\u65F6\uFF0C\u6D88\u8017\u4E0A\u965010%\u7684\u751F\u547D\uFF0C\u4E09\u68D2\u589E\u4F2416%\u3002\u7834\u76FE\u4F24\u5BB3+70%\uFF0C75%\u6982\u7387\u66551\u8F6E\u3002",
      kind: "ultimate",
      target: "front_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 2.95,
      hits: 3,
      shieldBreakerMult: 1.7,
      vfx: "wukong_cudgel",
      propId: "prop_jingu_bang",
      statuses: [{ kind: "stun", turns: 1, value: 1, chance: 0.75, primaryOnly: true }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u9F50\u5929\u68D2\u5F71\xB7\u707C\u70E7\u65A9\u6740",
      skill: {
        id: "wukong_ex",
        name: "\u5927\u95F9\u5929\u5BAB\xB7\u8EAB\u5916\u5316\u8EAB",
        desc: "\u5206\u8EAB\u88AD\u4E00\u5217\uFF0C\u66FF\u8EAB\u7528\u8FC7\u540E\u6539\u88AD\u5168\u4F53\u3002\u6BCF\u4EBA\u4E24\u51FB\u5171{power}\u706B\u4F24\uFF0C\u8840\u91CF\u4F4E\u4E8E45%\u589E\u4F2438%\u3002\u707C\u70E7\u654C\u4EBA\u3001\u81EA\u8EAB\u66B4\u51FB\u7387+22%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_col",
        rageGain: 0,
        rageCost: 0,
        power: 2.6,
        hits: 2,
        pierceFront: true,
        executeThreshold: 0.45,
        vfx: "wukong_cudgel",
        propId: "prop_jingu_bang",
        statuses: [
          { kind: "burn", turns: 2, value: 0.25 },
          { kind: "crit_up", turns: 2, value: 0.22, onSelf: true }
        ]
      }
    }
  },
  nezha: {
    id: "nezha",
    name: "\u54EA\u5412",
    title: "\u4E09\u575B\u6D77\u4F1A\u5927\u795E",
    rarity: 3,
    path: "martial",
    faction: "chan",
    element: "fire",
    role: "warrior",
    playable: true,
    artId: "nezha",
    signatureProp: "prop_fire_spear",
    lore: "\u83B2\u82B1\u5316\u8EAB\u4E0D\u67D3\u5C18\u57C3\uFF0C\u811A\u8E0F\u98CE\u706B\u8F6E\u3001\u624B\u6267\u706B\u5C16\u67AA\u3001\u81C2\u7F20\u6DF7\u5929\u7EEB\uFF0C\u70C8\u7130\u7EB5\u6A2A\u7834\u9635\u65E0\u53CC\u3002",
    baseStats: { hp: 1640, atk: 234, def: 102, spd: 132, crit: 0.26, critDmg: 1.75 },
    passive: {
      name: "\u83B2\u82B1\u5316\u8EAB",
      desc: "\u514D\u75AB\u707C\u70E7\u3002\u66B4\u51FB\u540E\u81EA\u8EAB\u901F\u5EA6\u63D0\u9AD818%\uFF0C\u653B\u51FB\u63D0\u9AD812%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      key: "nezha_lotus"
    },
    basic: {
      id: "nezha_basic",
      name: "\u706B\u5C16\u67AA\u7A81\u523A",
      desc: "\u706B\u5C16\u67AA\u7A81\u523A\u524D\u6392\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u9644\u52A01\u5C42\u707C\u70E7\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.14,
      vfx: "basic_slash",
      propId: "prop_fire_spear",
      statuses: [{ kind: "burn", turns: 2, value: 0.22 }]
    },
    ultimate: {
      id: "nezha_ult",
      name: "\u6DF7\u5929\u7EEB\xB7\u4E7E\u5764\u675F\u7F1A",
      desc: "\u6DF7\u5929\u7EEB\u8D2F\u7A7F\u4E00\u5217\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u7729\u6655\u4E3B\u76EE\u68071\u8F6E\uFF0C\u5BF9\u6574\u5217\u65BD\u52A02\u8F6E\u707C\u70E7\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 2.45,
      pierceFront: true,
      vfx: "nezha_silk",
      propId: "prop_huntian_silk",
      statuses: [
        { kind: "stun", turns: 1, value: 1, chance: 1, primaryOnly: true },
        { kind: "burn", turns: 2, value: 0.26 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u98CE\u706B\u8F6E\u67AA\xB7\u4E09\u5934\u516D\u81C2",
      skill: {
        id: "nezha_ex",
        name: "\u4E09\u5934\u516D\u81C2\xB7\u98CE\u706B\u71CE\u539F",
        desc: "\u626B\u707C\u70E7\u5C42\u6570\u66F4\u591A\u7684\u4E00\u6392\uFF0C\u4E24\u51FB\u5171{power}\u706B\u4F24\uFF0C\u6BCF\u5C42\u589E\u4F2418%\u3002\u7834\u76FE\u4F24\u5BB3+60%\uFF0C\u7834\u9635\u3001\u707C\u70E7\uFF0C\u81EA\u8EAB\u63D0\u901F20%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 2.55,
        hits: 2,
        shieldBreakerMult: 1.6,
        breakArray: true,
        bonusPerStatus: { kind: "burn", mult: 0.18 },
        vfx: "nezha_windfire",
        propId: "prop_wind_fire_wheel",
        statuses: [
          { kind: "burn", turns: 2, value: 0.28 },
          { kind: "spd_up", turns: 2, value: 0.2, onSelf: true }
        ]
      }
    }
  },
  yang_jian: {
    id: "yang_jian",
    name: "\u6768\u622C",
    title: "\u6E05\u6E90\u5999\u9053\u771F\u541B",
    rarity: 3,
    path: "martial",
    faction: "chan",
    element: "thunder",
    role: "assassin",
    playable: true,
    artId: "yang_jian",
    signatureProp: "prop_tri_glaive",
    lore: "\u989D\u751F\u5929\u773C\u8FA8\u4F2A\u901A\u7384\uFF0C\u6267\u4E09\u5C16\u4E24\u5203\u5200\u643A\u54EE\u5929\u72AC\u7EB5\u6A2A\u4E09\u754C\uFF0C\u76F4\u53D6\u654C\u9635\u8981\u5BB3\u3002",
    baseStats: { hp: 1560, atk: 252, def: 98, spd: 136, crit: 0.34, critDmg: 1.9 },
    passive: {
      name: "\u6CD5\u5929\u8C61\u773C",
      desc: "\u65E0\u89C6\u76EE\u680725%\u9632\u5FA1\u3002\u653B\u51FB\u5E26\u51CF\u76CA\u6216\u62A4\u76FE\u7684\u654C\u4EBA\u65F6\u66B4\u51FB\u7387\u63D0\u9AD820%\u3002",
      key: "yangjian_pupil"
    },
    basic: {
      id: "yangjian_basic",
      name: "\u4E09\u5C16\u65AD\u5F71\u65A9",
      desc: "\u5BD2\u950B\u5288\u65A9\u524D\u6392\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u6280\u80FD\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD825%\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.16,
      shieldBreakerMult: 1.25,
      vfx: "basic_slash",
      propId: "prop_tri_glaive"
    },
    ultimate: {
      id: "yangjian_ult",
      name: "\u5929\u773C\u5F00\xB7\u91D1\u5149\u7834\u5984",
      desc: "\u5929\u773C\u8D2F\u7A7F\u540E\u6392\uFF0C\u65E0\u89C6\u62A4\u76FE\u9020\u6210{power}\u96F7\u4F24\u3002\u76EE\u6807\u751F\u547D\u4F4E\u4E8E40%\u65F6\u589E\u4F2438%\u3002\u9A71\u65632\u4E2A\u589E\u76CA\u5E76\u65BD\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "back_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 2.95,
      pierceFront: true,
      ignoreShield: true,
      dispelCount: 2,
      executeThreshold: 0.4,
      vfx: "yangjian_eye",
      propId: "prop_third_eye",
      statuses: [{ kind: "shock", turns: 2, value: 0.25 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u5929\u773C\u9501\u9B42\xB7\u54EE\u5929\u6251\u6740",
      skill: {
        id: "yangjian_ex",
        name: "\u54EE\u5929\u9010\u5F71\xB7\u795E\u7738\u88C1\u51B3",
        desc: "\u54EE\u5929\u72AC\u7A81\u88AD\u540E\u6392\uFF0C\u4E24\u51FB\u5171{power}\u96F7\u4F24\u3002\u76EE\u6807\u751F\u547D\u4F4E\u4E8E45%\u65F6\u589E\u4F2438%\u3002\u65BD\u52A028%\u7834\u7EFD\u548C\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002\u51FB\u6740\u65F6\u4E0B\u8F6E\u591A\u5F971\u70B9\u7075\u529B\u3002",
        kind: "exclusive",
        target: "back_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 3.1,
        hits: 2,
        pierceFront: true,
        executeThreshold: 0.45,
        vfx: "yangjian_hound",
        propId: "prop_xiaotian_hound",
        statuses: [
          { kind: "weak_spot", turns: 2, value: 0.28 },
          { kind: "shock", turns: 2, value: 0.28 }
        ]
      }
    }
  },
  xingtian: {
    id: "xingtian",
    name: "\u5211\u5929",
    title: "\u821E\u621A\u6218\u795E",
    rarity: 3,
    path: "martial",
    faction: "primordial",
    element: "earth",
    role: "warrior",
    playable: true,
    artId: "xingtian",
    signatureProp: "prop_xingtian_axe",
    lore: "\u4E0E\u5929\u5E1D\u4E89\u795E\u65AD\u9996\uFF0C\u4E43\u4EE5\u4E73\u4E3A\u76EE\u3001\u4EE5\u8110\u4E3A\u53E3\uFF0C\u64CD\u5E72\u621A\u4EE5\u821E\uFF0C\u731B\u5FD7\u56FA\u5E38\u5728\uFF01",
    baseStats: { hp: 2060, atk: 228, def: 132, spd: 106, crit: 0.22, critDmg: 1.75 },
    passive: {
      name: "\u731B\u5FD7\u5E38\u5728",
      desc: "\u6BCF\u635F\u593110%\u751F\u547D\uFF0C\u653B\u51FB+6%\u3002\u53D7\u51FB\u670945%\u6982\u7387\u4EE552%\u653B\u51FB\u529B\u53CD\u51FB\uFF0C\u534A\u8840\u53CA\u4EE5\u4E0B\u5FC5\u53CD\uFF0C\u6BCF\u8F6E\u96501\u6B21\u3002",
      key: "xingtian_fury"
    },
    basic: {
      id: "xingtian_basic",
      name: "\u5E72\u621A\u91CD\u65A9",
      desc: "\u9614\u65A7\u91CD\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u6309\u5B9E\u9645\u6263\u8840\u91CF\u768420%\u5438\u8840\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 35,
      rageCost: 0,
      power: 1.15,
      lifesteal: 0.2,
      vfx: "basic_slash"
    },
    ultimate: {
      id: "xingtian_ult",
      name: "\u731B\u5FD7\u821E\u5E72\u621A",
      desc: "\u72C2\u65A7\u88C2\u5730\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u6309\u5B9E\u9645\u6263\u8840\u91CF\u768430%\u5438\u8840\u3002\u81EA\u8EAB\u83B7\u5F972\u8F6E\u4E0D\u5C48\uFF0C\u62B5\u63211\u6B21\u81F4\u547D\u4F24\u5E76\u6062\u590D24%\u751F\u547D\u3002",
      kind: "ultimate",
      target: "enemy_row",
      rageGain: 0,
      rageCost: 100,
      power: 2.45,
      lifesteal: 0.3,
      vfx: "xingtian_cleave",
      statuses: [{ kind: "undying", turns: 2, value: 1, onSelf: true }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u4E0D\u5C48\u8840\u6218\xB7\u88C2\u9635\u53CD\u51FB",
      skill: {
        id: "xingtian_ex",
        name: "\u5E38\u7F8A\u88C2\u5929\u65A9",
        desc: "\u6218\u543C\u9707\u88C2\u4E00\u5217\uFF0C\u9020\u6210{power}\u571F\u4F24\u5E76\u7834\u9635\u3002\u81EA\u8EAB\u83B7\u5F97\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u300135%\u8346\u68D8\u53CD\u4F24\u548C22%\u653B\u51FB\u52A0\u6210\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_col",
        rageGain: 0,
        rageCost: 0,
        power: 2.75,
        pierceFront: true,
        breakArray: true,
        selfShieldMaxHpRatio: 0.22,
        vfx: "xingtian_cleave",
        statuses: [
          { kind: "thorns", turns: 2, value: 0.35, onSelf: true },
          { kind: "atk_up", turns: 2, value: 0.22, onSelf: true }
        ]
      }
    }
  },
  hou_yi: {
    id: "hou_yi",
    name: "\u540E\u7FBF",
    title: "\u5C04\u65E5\u795E\u5C06",
    rarity: 2,
    path: "martial",
    faction: "primordial",
    element: "metal",
    role: "assassin",
    playable: true,
    artId: "hou_yi",
    lore: "\u62C9\u843D\u65E5\u5F64\u5F13\u5C04\u843D\u4E5D\u4E4C\uFF0C\u7BAD\u7834\u82CD\u7A79\u767E\u6B65\u7A7F\u6768\uFF0C\u4E13\u730E\u654C\u9635\u540E\u6392\u8106\u76AE\u3002",
    baseStats: { hp: 1390, atk: 238, def: 81, spd: 126, crit: 0.3, critDmg: 1.94 },
    passive: {
      name: "\u843D\u65E5\u51DD\u795E",
      desc: "\u540E\u6392\u66B4\u51FB\u7387\u63D0\u9AD816%\uFF0C\u4F24\u5BB3\u63D0\u9AD814%\u3002\u540E\u6392\u666E\u653B\u6536\u5F13\u65F6\u84C4\u52BF1\u5C42\uFF0C\u4E0B\u6B21\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u6BCF\u5C42\u589E\u4F248%\uFF0C\u6301\u7EED3\u8F6E\uFF0C\u6700\u591A3\u5C42\u3002",
      key: "houyi_focus"
    },
    basic: {
      id: "houyi_basic",
      name: "\u7A7F\u4E91\u5F64\u77E2",
      desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u5C04\u5411\u540E\u6392\u5355\u4F53\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002",
      kind: "basic",
      target: "back_enemy",
      rageGain: 35,
      rageCost: 0,
      power: 1.08,
      pierceFront: true,
      vfx: "houyi_arrows"
    },
    ultimate: {
      id: "houyi_ult",
      name: "\u4E5D\u4E4C\u843D\u65E5\u7BAD",
      desc: "\u4E09\u7BAD\u7A7F\u900F\u4E00\u5217\uFF0C\u5171\u9020\u6210{power}\u91D1\u4F24\u3002\u76EE\u6807\u751F\u547D\u4F4E\u4E8E45%\u65F6\u589E\u4F2438%\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 2.55,
      hits: 3,
      pierceFront: true,
      executeThreshold: 0.45,
      vfx: "houyi_arrows"
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u8F7B\u7075\xB7\u7A7F\u76FE\u72D9\u6740",
      skill: {
        id: "houyi_ex",
        name: "\u9010\u65E5\u8D2F\u661F\u77E2",
        desc: "\u7A7F\u76FE\u72D9\u51FB\u540E\u6392\u8840\u91CF\u5360\u6BD4\u6700\u4F4E\u8005\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002\u76EE\u6807\u9632\u5FA1-24%\uFF0C\u81EA\u8EAB\u66B4\u51FB\u7387+25%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "back_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 2.25,
        pierceFront: true,
        ignoreShield: true,
        vfx: "houyi_arrows",
        statuses: [
          { kind: "def_down", turns: 2, value: 0.24 },
          { kind: "crit_up", turns: 2, value: 0.25, onSelf: true }
        ]
      }
    }
  },
  zhu_bajie: {
    id: "zhu_bajie",
    name: "\u732A\u516B\u6212",
    title: "\u5929\u84EC\u5143\u5E05",
    rarity: 2,
    path: "martial",
    faction: "west",
    element: "earth",
    role: "tank",
    playable: true,
    artId: "zhu_bajie",
    lore: "\u6614\u638C\u5929\u6CB3\u516B\u4E07\u6C34\u5175\uFF0C\u4E5D\u9F7F\u9489\u8019\u6C89\u7A33\u539A\u91CD\uFF0C\u76AE\u7CD9\u8089\u539A\u4E43\u524D\u6392\u6700\u53EF\u9760\u94DC\u5899\u3002",
    baseStats: { hp: 2580, atk: 149, def: 138, spd: 89, crit: 0.12, critDmg: 1.55 },
    passive: {
      name: "\u5929\u84EC\u53CD\u9707",
      desc: "\u5728\u524D\u6392\u53D7\u51FB\u65F6\uFF0C\u4EE535%\u653B\u51FB\u529B\u53CD\u51FB\u653B\u51FB\u8005\u5E76\u56DE\u590D6\u70B9\u6012\u6C14\uFF0C\u6BCF\u8F6E\u81F3\u591A2\u6B21\u3002",
      key: "bajie_counter"
    },
    basic: {
      id: "bajie_basic",
      name: "\u9489\u8019\u62A4\u8EAB",
      desc: "\u592F\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u81EA\u8EAB\u83B7\u5F97\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1,
      selfShieldMaxHpRatio: 0.12,
      vfx: "basic_slash"
    },
    ultimate: {
      id: "bajie_ult",
      name: "\u5929\u6CB3\u7B51\u5824\xB7\u5012\u6253\u4E00\u8019",
      desc: "\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\u3002\u6062\u590D\u81EA\u8EAB\u751F\u547D\u4E0A\u9650\u7684{selfHealMaxHpRatio}\uFF0C\u5E76\u83B7\u5F97\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u548C2\u8F6E\u5632\u8BBD\u3002",
      kind: "ultimate",
      target: "enemy_row",
      rageGain: 0,
      rageCost: 100,
      power: 1.85,
      selfHealMaxHpRatio: 0.22,
      selfShieldMaxHpRatio: 0.22,
      vfx: "bajie_taunt",
      statuses: [{ kind: "taunt", turns: 2, value: 1, onSelf: true }]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u94C1\u58C1\xB7\u5632\u8BBD\u56DE\u8840",
      skill: {
        id: "bajie_ex",
        name: "\u5929\u84EC\u91D1\u8EAB\xB7\u56FA\u82E5\u91D1\u6C64",
        desc: "\u4E3A\u540C\u5217\u961F\u53CB\u51C0\u5316\u81F3\u591A2\u4E2A\u51CF\u76CA\uFF0C\u6BCF\u4E2A\u56DE\u81EA\u8EAB15\u70B9\u6012\u6C14\u3002\u91CD\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\u3001\u964D\u653B20%\u3002\u81EA\u8EAB\u56DE\u8840{selfHealMaxHpRatio}\uFF0C\u83B7\u751F\u547D\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3001\u5632\u8BBD\u548C20%\u51CF\u4F24\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "front_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 1.65,
        selfHealMaxHpRatio: 0.28,
        selfShieldMaxHpRatio: 0.26,
        vfx: "bajie_taunt",
        statuses: [
          { kind: "taunt", turns: 2, value: 1, onSelf: true },
          { kind: "def_up", turns: 2, value: 0.2, onSelf: true },
          { kind: "atk_down", turns: 2, value: 0.2 }
        ]
      }
    }
  },
  // =========================================================================
  // 仙法系 IMMORTAL
  // =========================================================================
  tongtian: {
    id: "tongtian",
    name: "\u901A\u5929\u6559\u4E3B",
    title: "\u78A7\u6E38\u5BAB\u5723\u4EBA",
    rarity: 4,
    path: "immortal",
    faction: "jie",
    element: "metal",
    role: "mage",
    playable: true,
    artId: "tongtian",
    signatureProp: "prop_sword_zhuxian",
    lore: "\u622A\u6559\u6709\u6559\u65E0\u7C7B\u4E4B\u4E3B\uFF0C\u8BDB\u4ED9\u56DB\u5251\u60AC\u4E8E\u592A\u865A\uFF0C\u975E\u56DB\u5723\u4E0D\u53EF\u7834\uFF0C\u5251\u6C14\u6240\u6307\u4E07\u6CD5\u7686\u706D\u3002",
    baseStats: { hp: 1490, atk: 298, def: 89, spd: 118, crit: 0.3, critDmg: 1.9 },
    passive: {
      name: "\u4E07\u5251\u5251\u5370",
      desc: "\u5176\u4ED6\u91D1\u7CFB\u961F\u53CB\u547D\u4E2D\u6709\u5251\u5370\u7684\u654C\u4EBA\u53EF\u7EED1\u5C42\uFF0C\u6BCF\u654C\u6BCF\u8F6E1\u6B21\u3002\u6700\u591A3\u5C42\uFF0C\u7EDD\u6280\u4E0E\u4E13\u5C5E\u5F15\u7206\uFF0C\u6BCF\u5C42\u9020\u621042%\u653B\u51FB\u529B\u7684\u771F\u5B9E\u4F24\u5BB3\u3002",
      key: "tongtian_marks"
    },
    basic: {
      id: "tongtian_basic",
      name: "\u9752\u840D\u5251\u6C14",
      desc: "\u9752\u840D\u5251\u6A2A\u63A0\u524D\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u53E0\u52A01\u5C42\u5251\u5370\uFF0C\u6301\u7EED4\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.16,
      vfx: "tongtian_swords",
      propId: "prop_sword_qingping",
      statuses: [{ kind: "sword_mark", turns: 4, value: 1, stacks: 1 }]
    },
    ultimate: {
      id: "tongtian_ult",
      name: "\u8BDB\u4ED9\u56DB\u5251\xB7\u5251\u9635\u964D\u4E34",
      desc: "\u56DB\u5251\u9F50\u843D\uFF0C\u6A2A\u626B\u5168\u4F53\uFF0C\u4E24\u51FB\u5171\u9020\u6210{power}\u91D1\u4F24\u3002\u5404\u53E0\u52A01\u5C42\u5251\u5370\uFF0C\u968F\u5373\u5F15\u7206\u5168\u90E8\u5251\u5370\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 2.15,
      hits: 2,
      vfx: "tongtian_swords",
      propId: "prop_sword_zhuxian",
      statuses: [{ kind: "sword_mark", turns: 4, value: 1, stacks: 1 }]
    },
    exclusive: {
      cost: 3,
      subtitle: "\u56DB\u5251\u7EDD\u9635\xB7\u7834\u9635\u5F15\u7206",
      skill: {
        id: "tongtian_ex",
        name: "\u975E\u94DC\u975E\u94C1\xB7\u4E07\u5251\u5F52\u5B97",
        desc: "\u56DB\u5251\u7ED3\u9635\u7EDE\u6740\u5168\u4F53\uFF0C\u56DB\u51FB\u5171{power}\u91D1\u4F24\uFF0C\u76EE\u6807\u539F\u6709\u7684\u6BCF\u5C42\u5251\u5370\u589E\u4F2422%\u3002\u7834\u9635\uFF0C\u964D\u4F4E\u76EE\u680722%\u9632\u5FA12\u8F6E\uFF0C\u52A02\u5C42\u5251\u5370\u540E\u7ACB\u5373\u5F15\u7206\u3002",
        kind: "exclusive",
        target: "all_enemies",
        rageGain: 0,
        rageCost: 0,
        power: 2.45,
        hits: 4,
        breakArray: true,
        bonusPerStatus: { kind: "sword_mark", mult: 0.22 },
        vfx: "tongtian_swords",
        propId: "prop_sword_zhuxian",
        statuses: [
          { kind: "sword_mark", turns: 4, value: 1, stacks: 2 },
          { kind: "def_down", turns: 2, value: 0.22 }
        ]
      }
    }
  },
  yuanshi: {
    id: "yuanshi",
    name: "\u5143\u59CB\u5929\u5C0A",
    title: "\u7389\u6E05\u539F\u59CB\u5723\u4EBA",
    rarity: 4,
    path: "immortal",
    faction: "chan",
    element: "thunder",
    role: "mage",
    playable: true,
    artId: "yuanshi",
    lore: "\u7389\u865A\u5BAB\u4E09\u6E05\u4E4B\u9996\uFF0C\u6267\u76D8\u53E4\u5E61\u4E0E\u4E09\u5B9D\u7389\u5982\u610F\uFF0C\u6325\u624B\u95F4\u6DF7\u6C8C\u5251\u6C14\u4E0E\u7389\u6E05\u795E\u96F7\u6DA4\u8361\u4E7E\u5764\u3002",
    baseStats: { hp: 1740, atk: 256, def: 112, spd: 118, crit: 0.26, critDmg: 1.82 },
    passive: {
      name: "\u7389\u865A\u7D2B\u6C14",
      desc: "\u5F00\u573A\u5168\u961F\u56DE20\u70B9\u6012\u6C14\u3002\u6BCF\u6B21\u65BD\u6CD5\u989D\u5916\u9A71\u6563\u6BCF\u540D\u76EE\u68071\u4E2A\u589E\u76CA\u3002",
      key: "yuanshi_qi"
    },
    basic: {
      id: "yuanshi_basic",
      name: "\u4E09\u5B9D\u7389\u6E05\u5149",
      desc: "\u7389\u5982\u610F\u70B9\u5C04\u5355\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u9644\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "any_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.12,
      pierceFront: true,
      vfx: "basic_spell",
      statuses: [{ kind: "shock", turns: 2, value: 0.2 }]
    },
    ultimate: {
      id: "yuanshi_ult",
      name: "\u76D8\u53E4\u5E61\xB7\u6DF7\u6C8C\u795E\u96F7",
      desc: "\u5168\u4F53\u611F\u75352\u8F6E\uFF0C\u6700\u591A\u9A71\u6563\u54043\u4E2A\u589E\u76CA\u3002\u4E3B\u76EE\u6807\u53D7{power}\u96F7\u4F24\uFF0C\u5176\u4F59\u53D7{secondaryPower}\u96F7\u4F24\u3002\u4F18\u5148\u9635\u773C\u3001\u9996\u9886\u3001\u653B\u51FB\u6700\u9AD8\u8005\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 2.1,
      secondaryPower: 1.65,
      dispelCount: 2,
      vfx: "yuanshi_banner",
      statuses: [{ kind: "shock", turns: 2, value: 0.25 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u7389\u6E05\u6555\u4EE4\xB7\u6DA4\u8361\u5145\u80FD",
      skill: {
        id: "yuanshi_ex",
        name: "\u7389\u865A\u6555\u6CD5\xB7\u592A\u6781\u5929\u96F7",
        desc: "\u4E3B\u76EE\u6807\u53D7{power}\u96F7\u4F24\uFF0C\u5176\u4F59\u53D7{secondaryPower}\u96F7\u4F24\u3002\u4F18\u5148\u9635\u773C\u3001\u9996\u9886\u3001\u653B\u51FB\u6700\u9AD8\u8005\u3002\u5168\u4F53\u611F\u75352\u8F6E\uFF0C\u5404\u9A71\u6563\u81F3\u591A3\u4E2A\u589E\u76CA\u3002\u5168\u961F\u56DE25\u70B9\u6012\u6C14\u3001\u589E\u653B15%\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_enemies",
        rageGain: 0,
        rageCost: 0,
        power: 2.05,
        secondaryPower: 1.45,
        dispelCount: 2,
        rageGrant: 25,
        vfx: "yuanshi_banner",
        statuses: [{ kind: "shock", turns: 2, value: 0.26 }],
        allyStatuses: [{ kind: "atk_up", turns: 2, value: 0.15 }]
      }
    }
  },
  hong_haier: {
    id: "hong_haier",
    name: "\u7EA2\u5B69\u513F",
    title: "\u5723\u5A74\u5927\u738B",
    rarity: 3,
    path: "immortal",
    faction: "west",
    element: "fire",
    role: "mage",
    playable: true,
    artId: "hong_haier",
    lore: "\u725B\u9B54\u738B\u4E0E\u94C1\u6247\u516C\u4E3B\u4E4B\u5B50\uFF0C\u67AF\u677E\u6DA7\u4FEE\u6210\u4E09\u6627\u771F\u706B\uFF0C\u51E1\u6C34\u96BE\u7184\uFF0C\u711A\u5C71\u716E\u6D77\u3002",
    baseStats: { hp: 1580, atk: 238, def: 96, spd: 120, crit: 0.24, critDmg: 1.75 },
    passive: {
      name: "\u4E09\u6627\u706B\u79CD",
      desc: "\u5DF1\u65B9\u706B\u7CFB\u62DB\u5F0F\u547D\u4E2D\u540E\uFF0C\u82E5\u654C\u4EBA\u67093\u5C42\u707C\u70E7\uFF0C\u5F15\u71C3\u540C\u5217\u53E6\u4E00\u654C\u4EBA2\u8F6E\uFF0C\u6BCF\u5217\u6BCF\u8F6E1\u6B21\u3002\u8F6E\u672B\u6BCF\u540D\u654C\u4EBA\u53D7\u707C\u70E7\u65F6\u56DE6\u70B9\u6012\u6C14\uFF0C\u96502\u6B21\u3002",
      key: "honghaier_flame"
    },
    basic: {
      id: "honghaier_basic",
      name: "\u706B\u5C16\u706B\u7BAD",
      desc: "\u55B7\u5410\u8D64\u708E\u653B\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u65BD\u52A0\u707C\u70E7\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.08,
      vfx: "crimson_fire",
      statuses: [{ kind: "burn", turns: 2, value: 0.26 }]
    },
    ultimate: {
      id: "honghaier_ult",
      name: "\u4E94\u884C\u706B\u9F99\xB7\u4E09\u6627\u771F\u706B",
      desc: "\u4E09\u6627\u771F\u706B\u5E2D\u5377\u5168\u4F53\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u76EE\u6807\u539F\u6709\u7684\u6BCF\u5C42\u707C\u70E7\u589E\u4F2422%\u3002\u65BD\u52A0\u707C\u70E7\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.95,
      bonusPerStatus: { kind: "burn", mult: 0.22 },
      vfx: "crimson_fire",
      statuses: [{ kind: "burn", turns: 2, value: 0.32 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u771F\u706B\u711A\u5929\xB7\u707C\u70E7\u7834\u7532",
      skill: {
        id: "honghaier_ex",
        name: "\u706B\u4E91\u6D1E\xB7\u4E1A\u706B\u711A\u4E16",
        desc: "\u4E94\u8F86\u706B\u4E91\u8F66\u51B2\u51FB\u4E00\u6392\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u76EE\u6807\u539F\u6709\u7684\u6BCF\u5C42\u707C\u70E7\u589E\u4F2430%\u3002\u65BD\u52A03\u8F6E\u707C\u70E7\uFF0C\u4F7F\u5176\u9632\u5FA1\u964D\u4F4E22%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 2.5,
        bonusPerStatus: { kind: "burn", mult: 0.3 },
        vfx: "crimson_fire",
        statuses: [
          { kind: "burn", turns: 3, value: 0.32 },
          { kind: "def_down", turns: 2, value: 0.22 }
        ]
      }
    }
  },
  tieshan: {
    id: "tieshan",
    name: "\u94C1\u6247\u516C\u4E3B",
    title: "\u7F57\u5239\u5973",
    rarity: 3,
    path: "immortal",
    faction: "west",
    element: "wood",
    role: "mage",
    playable: true,
    artId: "tieshan",
    lore: "\u7FE0\u4E91\u5C71\u82AD\u8549\u6D1E\u4ED9\u5B50\uFF0C\u6301\u5929\u5730\u7075\u6839\u592A\u9634\u82AD\u8549\u6247\uFF0C\u4E00\u6247\u7184\u706B\u3001\u4E8C\u6247\u751F\u98CE\u3001\u4E09\u6247\u843D\u96E8\u516B\u4E07\u91CC\u3002",
    baseStats: { hp: 1640, atk: 218, def: 106, spd: 128, crit: 0.22, critDmg: 1.7 },
    passive: {
      name: "\u82AD\u8549\u9634\u98CE",
      desc: "\u653B\u51FB\u51CF\u901F15%\uFF0C\u6301\u7EED2\u8F6E\uFF0C\u540C\u7C7B\u53D6\u9AD8\u3002\u7EDD\u6280\u4E0E\u4E13\u5C5E\u5148\u7184\u706D\u5168\u961F\u707C\u70E7\uFF0C\u4EE4\u6BCF\u540D\u88AB\u7184\u706B\u8005\u7684\u5BF9\u4F4D\u654C\u4EBA\u707C\u70E72\u8F6E\u3002",
      key: "tieshan_wind"
    },
    basic: {
      id: "tieshan_basic",
      name: "\u9634\u98CE\u62C2\u8896",
      desc: "\u78A7\u98CE\u6253\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\u5E76\u51CF\u901F\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.05,
      dispelCount: 1,
      vfx: "jade_wind",
      statuses: [{ kind: "spd_down", turns: 2, value: 0.15 }]
    },
    ultimate: {
      id: "tieshan_ult",
      name: "\u592A\u9634\u82AD\u8549\xB7\u516B\u4E07\u91CC\u98D3\u98CE",
      desc: "\u5DE8\u6247\u6A2A\u5377\u5168\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\u3002\u9A71\u65632\u4E2A\u589E\u76CA\uFF0C\u524A\u51CF20\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E\u76EE\u680720%\u653B\u51FB\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.85,
      dispelCount: 2,
      rageDrain: 20,
      vfx: "jade_wind",
      statuses: [{ kind: "atk_down", turns: 2, value: 0.2 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u98D3\u98CE\u7834\u9635\xB7\u5439\u6563\u589E\u76CA",
      skill: {
        id: "tieshan_ex",
        name: "\u4E00\u6247\u706D\u7130\xB7\u7834\u9635\u7F61\u98CE",
        desc: "\u7075\u98CE\u5E2D\u5377\u5168\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\u5E76\u7834\u9635\u3002\u9A71\u65633\u4E2A\u589E\u76CA\uFF0C\u524A\u51CF28\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E\u76EE\u680722%\u901F\u5EA6\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_enemies",
        rageGain: 0,
        rageCost: 0,
        power: 1.95,
        breakArray: true,
        dispelCount: 3,
        rageDrain: 28,
        vfx: "jade_wind",
        statuses: [{ kind: "spd_down", turns: 2, value: 0.22 }]
      }
    }
  },
  yunxiao: {
    id: "yunxiao",
    name: "\u4E91\u9704\u4ED9\u5B50",
    title: "\u4E09\u9704\u5927\u59D0",
    rarity: 2,
    path: "immortal",
    faction: "jie",
    element: "water",
    role: "mage",
    playable: true,
    artId: "yunxiao",
    lore: "\u4E09\u4ED9\u5C9B\u6E29\u6DA6\u5927\u4ED9\uFF0C\u6301\u6DF7\u5143\u91D1\u6597\u4E0E\u4E5D\u66F2\u9EC4\u6CB3\u9635\u56FE\uFF0C\u5584\u524A\u4E09\u82B1\u805A\u9876\u3001\u63A7\u654C\u6012\u6C14\u3002",
    baseStats: { hp: 1620, atk: 208, def: 104, spd: 120, crit: 0.2, critDmg: 1.65 },
    passive: {
      name: "\u9EC4\u6CB3\u7075\u8109",
      desc: "\u6BCF\u6B21\u7528\u6280\u80FD\u524A\u51CF\u654C\u65B9\u6012\u6C14\u65F6\uFF0C\u4E3A\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u65BD\u52A0\u5176\u751F\u547D\u4E0A\u96508%\u7684\u62A4\u76FE\u3002",
      key: "yunxiao_array"
    },
    basic: {
      id: "yunxiao_basic",
      name: "\u6CA7\u6D6A\u6F6E\u5370",
      desc: "\u6C34\u6CD5\u51B2\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u6C34\u4F24\u3002\u524A\u51CF12\u70B9\u6012\u6C14\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 36,
      rageCost: 0,
      power: 1.04,
      rageDrain: 12,
      vfx: "yunxiao_dipper",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "yunxiao_ult",
      name: "\u6DF7\u5143\u91D1\u6597\xB7\u524A\u9876\u5C01\u4ED9",
      desc: "\u5168\u4F53\u53D7{power}\u6C34\u4F24\uFF0C\u524A\u51CF32\u70B9\u6012\u6C14\uFF0C\u6F6E\u6E7F2\u8F6E\u3002\u5C01\u6CD5\u51FA\u624B\u524D\u6012\u6C14\u6700\u9AD8\u80051\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.75,
      rageDrain: 32,
      vfx: "yunxiao_dipper",
      statuses: [
        { kind: "wet", turns: 2, value: 1 },
        { kind: "seal", turns: 1, value: 1, primaryOnly: true }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u91D1\u6597\u64D2\u4ED9\xB7\u65AD\u6012\u6F6E\u6C50",
      skill: {
        id: "yunxiao_ex",
        name: "\u4E5D\u66F2\u78A7\u6CE2\xB7\u91D1\u6597\u9547\u6D77",
        desc: "\u5377\u5411\u603B\u6012\u6C14\u6700\u9AD8\u7684\u4E00\u5217\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u524A\u51CF45\u70B9\u6012\u6C14\uFF0C\u6F6E\u6E7F3\u8F6E\u3001\u5C01\u6CD52\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_col",
        rageGain: 0,
        rageCost: 0,
        power: 2.25,
        pierceFront: true,
        rageDrain: 45,
        vfx: "yunxiao_dipper",
        statuses: [
          { kind: "wet", turns: 3, value: 1 },
          { kind: "seal", turns: 2, value: 1 }
        ]
      }
    }
  },
  leizhenzi: {
    id: "leizhenzi",
    name: "\u96F7\u9707\u5B50",
    title: "\u98CE\u96F7\u795E\u5C06",
    rarity: 2,
    path: "immortal",
    faction: "chan",
    element: "thunder",
    role: "mage",
    playable: true,
    artId: "leizhenzi",
    lore: "\u98DF\u4E24\u679A\u7EC8\u5357\u4ED9\u674F\u751F\u51FA\u98CE\u96F7\u53CC\u7FC5\uFF0C\u624B\u6267\u9EC4\u91D1\u68CD\uFF0C\u5FA1\u7535\u75BE\u884C\uFF0C\u4E0E\u6C34\u7CFB\u914D\u5408\u611F\u7535\u8F70\u9E23\u3002",
    baseStats: { hp: 1440, atk: 239, def: 86, spd: 138, crit: 0.25, critDmg: 1.75 },
    passive: {
      name: "\u98CE\u96F7\u53CC\u7FC5",
      desc: "\u547D\u4E2D\u5DF2\u6709\u6F6E\u6E7F\u6216\u611F\u7535\u7684\u654C\u4EBA\u65F6\uFF0C\u5411\u53E6\u4E00\u540D\u654C\u4EBA\u4F20\u5BFC34%\u653B\u51FB\u529B\u7684\u96F7\u4F24\uFF0C\u6BCF\u8F6E\u81F3\u591A2\u6B21\u3002",
      key: "leizhenzi_wings"
    },
    basic: {
      id: "leizhenzi_basic",
      name: "\u96F7\u68CD\u5F15\u7535",
      desc: "\u75BE\u96F7\u5288\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u9644\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.08,
      vfx: "leizhenzi_storm",
      statuses: [{ kind: "shock", turns: 2, value: 0.22 }]
    },
    ultimate: {
      id: "leizhenzi_ult",
      name: "\u4E5D\u9704\u98CE\u96F7\u66B4",
      desc: "\u96F7\u7FFC\u906E\u5929\uFF0C\u8FDE\u5288\u5168\u4F53\uFF0C\u4E24\u51FB\u5171{power}\u96F7\u4F24\u3002\u6280\u80FD\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD840%\uFF0C\u65BD\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.85,
      hits: 2,
      shieldBreakerMult: 1.4,
      vfx: "leizhenzi_storm",
      statuses: [{ kind: "shock", turns: 2, value: 0.25 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u75BE\u96F7\xB7\u611F\u7535\u63D0\u901F",
      skill: {
        id: "leizhenzi_ex",
        name: "\u96F7\u516C\u7535\u6BCD\xB7\u5929\u96F7\u8FDE\u9501",
        desc: "\u75BE\u96F7\u8F70\u51FB\u4E00\u6392\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u5BF9\u5DF2\u6709\u611F\u7535\u7684\u654C\u4EBA\u589E\u4F2430%\u3002\u65BD\u52A0\u611F\u7535\uFF0C\u5168\u961F\u63D0\u901F16%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 2.05,
        bonusPerStatus: { kind: "shock", mult: 0.3 },
        vfx: "leizhenzi_storm",
        statuses: [{ kind: "shock", turns: 2, value: 0.28 }],
        allyStatuses: [{ kind: "spd_up", turns: 2, value: 0.16 }]
      }
    }
  },
  shen_gongbao: {
    id: "shen_gongbao",
    name: "\u7533\u516C\u8C79",
    title: "\u5206\u6C34\u5C06\u519B",
    rarity: 2,
    path: "immortal",
    faction: "jie",
    element: "water",
    role: "mage",
    playable: true,
    artId: "shen_gongbao",
    lore: "\u201C\u9053\u53CB\u8BF7\u7559\u6B65\uFF01\u201D\u5DE7\u820C\u8FDE\u6A2A\u4E09\u754C\u4FEE\u58EB\uFF0C\u5F00\u5929\u73E0\u8BE1\u9053\u83AB\u6D4B\uFF0C\u6700\u64C5\u524A\u5F31\u5F3A\u654C\u3002",
    baseStats: { hp: 1450, atk: 196, def: 88, spd: 143, crit: 0.22, critDmg: 1.7 },
    passive: {
      name: "\u9053\u53CB\u8BF7\u7559\u6B65",
      desc: "\u6BCF\u6B21\u65BD\u6CD5\u670965%\u6982\u7387\u964D\u4F4E\u76EE\u680715%\u653B\u51FB\uFF0C\u6301\u7EED2\u8F6E\u3002\u5BF9\u5DF2\u6709\u7834\u7532\u7684\u654C\u4EBA\u5FC5\u5B9A\u751F\u6548\u3002",
      key: "gongbao_curse"
    },
    basic: {
      id: "gongbao_basic",
      name: "\u8BE1\u6C34\u7384\u73E0",
      desc: "\u5F00\u5929\u73E0\u51FB\u6253\u5355\u4F53\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "any_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.02,
      pierceFront: true,
      vfx: "boss_tidal",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "gongbao_ult",
      name: "\u5F00\u5929\u73E0\xB7\u7978\u6C34\u4E1C\u5F15",
      desc: "\u7384\u6F6E\u6DF9\u6CA1\u4E00\u5217\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u7A83\u53D6\u81F3\u591A28\u70B9\u6012\u6C14\uFF0C\u4F7F\u76EE\u6807\u9632\u5FA1\u964D\u4F4E22%\u3001\u653B\u51FB\u964D\u4F4E20%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 2.15,
      pierceFront: true,
      rageDrain: 28,
      rageSteal: true,
      vfx: "boss_tidal",
      statuses: [
        { kind: "def_down", turns: 2, value: 0.22 },
        { kind: "atk_down", turns: 2, value: 0.2 }
      ]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u7559\u6B65\xB7\u5C01\u6CD5\u7A83\u6012",
      skill: {
        id: "gongbao_ex",
        name: "\u9053\u53CB\u8BF7\u7559\u6B65\uFF01",
        desc: "\u4F18\u5148\u9501\u5B9A\u964D\u653B\u3001\u7834\u7532\u79CD\u7C7B\u66F4\u591A\u7684\u654C\u4EBA\u3002\u9020\u6210{power}\u6C34\u4F24\uFF0C\u7A83\u53D6\u81F3\u591A30\u70B9\u6012\u6C14\uFF0C\u5C01\u6CD51\u8F6E\uFF0C\u6F6E\u6E7F\u4E0E25%\u7834\u7EFD\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "any_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 1.85,
        pierceFront: true,
        rageDrain: 30,
        rageSteal: true,
        vfx: "yunxiao_dipper",
        statuses: [
          { kind: "seal", turns: 1, value: 1 },
          { kind: "wet", turns: 2, value: 1 },
          { kind: "weak_spot", turns: 2, value: 0.25 }
        ]
      }
    }
  },
  // =========================================================================
  // 玄道系 MYSTIC
  // =========================================================================
  nuwa: {
    id: "nuwa",
    name: "\u5973\u5A32",
    title: "\u70BC\u77F3\u8865\u5929\u5723\u6BCD",
    rarity: 4,
    path: "mystic",
    faction: "primordial",
    element: "wood",
    role: "support",
    playable: true,
    artId: "nuwa",
    signatureProp: "prop_five_stones",
    lore: "\u629F\u571F\u9020\u4EBA\u3001\u70BC\u4E94\u8272\u795E\u77F3\u8865\u82CD\u5929\uFF0C\u4EBA\u9996\u86C7\u8EAB\u6148\u60B2\u5E84\u4E25\uFF0C\u638C\u751F\u673A\u9020\u5316\u4E0E\u4E0D\u6B7B\u5E87\u4F51\u3002",
    baseStats: { hp: 2040, atk: 204, def: 128, spd: 116, crit: 0.16, critDmg: 1.55 },
    passive: {
      name: "\u9020\u5316\u751F\u673A",
      desc: "\u8F6E\u521D\u4E3A\u8840\u91CF\u5360\u6BD4\u6700\u4F4E\u8005\u56DE\u884010%\u3001\u51C0\u53161\u3001\u9020\u5316+1\u3002\u9020\u53161\u5C42\u51CF\u76F4\u4F248%\uFF0C3\u5C42\u8F6E\u672B\u56DE\u88406%\uFF0C5\u5C42\u8017\u5C3D\u514D\u6B7B\u56DE30%\u8840\u3002\u53E6\u4E0E\u4E3B\u653B\u7ED3\u5951\uFF0C\u6BCF\u8F6E\u76F4\u4F24+6%\uFF0C\u6700\u591A3\u5C42\u3002\u6EE1\u5951\u53D7\u4F24\u540E\u5B58\u6D3B\u4E14\u8840\u91CF\u4E0D\u9AD8\u4E8E35%\u65F6\uFF0C\u80172\u5C42\u51C0\u53161\u5E76\u56DE\u884018%\u3002\u5973\u5A32\u79BB\u573A\u5219\u65AD\u5951\u3002",
      key: "nuwa_nurture"
    },
    basic: {
      id: "nuwa_basic",
      name: "\u9020\u5316\u7075\u5149",
      desc: "\u8840\u91CF\u5360\u6BD4\u6700\u4F4E\u8005\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u9020\u5316+1\u3002",
      kind: "basic",
      target: "lowest_ally",
      rageGain: 38,
      rageCost: 0,
      power: 0,
      healRatio: 1.35,
      shieldRatio: 0.55,
      vfx: "nuwa_stones",
      propId: "prop_five_stones"
    },
    ultimate: {
      id: "nuwa_ult",
      name: "\u4E94\u8272\u77F3\xB7\u8865\u5929\u5723\u4F51",
      desc: "\u5168\u961F\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u3001\u9020\u5316+1\u30022\u8F6E\u5185\u514D\u6B7B1\u6B21\uFF0C\u6062\u590D24%\u751F\u547D\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      healRatio: 1.75,
      shieldRatio: 1.15,
      cleanseCount: 2,
      vfx: "nuwa_stones",
      propId: "prop_five_stones",
      allyStatuses: [{ kind: "undying", turns: 2, value: 1 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u8865\u5929\u9020\u5316\xB7\u8D77\u6B7B\u56DE\u751F",
      skill: {
        id: "nuwa_ex",
        name: "\u70BC\u77F3\u8865\u5929\xB7\u5A32\u7687\u8D50\u751F",
        desc: "\u590D\u6D3B1\u4EBA\u81F345%\u8840\u5E76\u89E3\u5C01\u4E13\u5C5E\u724C\u3002\u5168\u961F\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u3001\u9020\u5316+1\u3002\u51CF\u4F2418%\u3001\u6BCF\u8F6E\u56DE\u884010%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_allies",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        healRatio: 1.65,
        shieldRatio: 1.25,
        cleanseCount: 2,
        vfx: "nuwa_stones",
        propId: "prop_five_stones",
        allyStatuses: [
          { kind: "regen", turns: 2, value: 0.1 },
          { kind: "def_up", turns: 2, value: 0.18 }
        ]
      }
    }
  },
  laojun: {
    id: "laojun",
    name: "\u592A\u4E0A\u8001\u541B",
    title: "\u592A\u6E05\u9053\u5FB7\u5929\u5C0A",
    rarity: 4,
    path: "mystic",
    faction: "chan",
    element: "metal",
    role: "support",
    playable: true,
    artId: "laojun",
    lore: "\u515C\u7387\u5BAB\u4E39\u9053\u5723\u7956\uFF0C\u6267\u592A\u6781\u56FE\u4E0E\u6241\u62D0\uFF0C\u4E00\u6C14\u5316\u4E09\u6E05\uFF0C\u65E0\u4E3A\u800C\u65E0\u4E0D\u4E3A\u3002",
    baseStats: { hp: 1960, atk: 212, def: 132, spd: 118, crit: 0.18, critDmg: 1.6 },
    passive: {
      name: "\u9053\u6CD5\u81EA\u7136",
      desc: "\u514D\u75AB\u5C01\u6CD5\u3002\u6BCF\u8F6E\u9996\u5F20\u795E\u901A\u6216\u7075\u5B9D\u7684\u76F4\u4F24\u3001\u6CBB\u7597\u3001\u62A4\u76FE\u53CA\u5929\u9F13\u56DE\u6012+15%\u3002\u9996\u5BF9\u795E\u901A\u4E0E\u7075\u5B9D\u70BC\u4E39\uFF0C\u5148\u795E\u901A\u5219\u5168\u961F\u51C0\u53161\uFF0C\u5148\u7075\u5B9D\u5219\u5168\u961F\u56DE\u601212\u3002",
      key: "laojun_dao"
    },
    basic: {
      id: "laojun_basic",
      name: "\u592A\u6E05\u62C2\u5C18",
      desc: "\u592A\u6781\u6E05\u6C14\u626B\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002\u4E3A\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u56DE\u590D10\u70B9\u6012\u6C14\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 0.95,
      cleanseCount: 1,
      rageGrant: 10,
      vfx: "taiji_ink"
    },
    ultimate: {
      id: "laojun_ult",
      name: "\u4E00\u6C14\u5316\u4E09\u6E05",
      desc: "\u592A\u6781\u7B3C\u7F69\u5168\u961F\u3002\u4EE5\u8001\u541B\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u56DE\u590D30\u70B9\u6012\u6C14\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u3002\u653B\u51FB\u63D0\u9AD822%\uFF0C\u51CF\u4F2420%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      healRatio: 1.35,
      rageGrant: 30,
      cleanseCount: 2,
      vfx: "taiji_ink",
      allyStatuses: [
        { kind: "atk_up", turns: 2, value: 0.22 },
        { kind: "def_up", turns: 2, value: 0.2 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u4E5D\u8F6C\u91D1\u4E39\xB7\u9634\u9633\u9006\u8F6C",
      skill: {
        id: "laojun_ex",
        name: "\u515C\u7387\u7D2B\u91D1\u4E39\xB7\u592A\u6781\u5316\u52AB",
        desc: "\u8D50\u5168\u961F\u7D2B\u91D1\u4ED9\u4E39\u3002\u4EE5\u8001\u541B\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u65BD\u52A0{shieldRatio}\u653B\u51FB\u529B\u7684\u62A4\u76FE\u3002\u56DE\u590D25\u70B9\u6012\u6C14\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u589E\u653B20%\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_allies",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        healRatio: 1.5,
        shieldRatio: 1,
        rageGrant: 25,
        cleanseCount: 2,
        vfx: "taiji_ink",
        allyStatuses: [{ kind: "atk_up", turns: 2, value: 0.2 }]
      }
    }
  },
  fuxi: {
    id: "fuxi",
    name: "\u4F0F\u7FB2",
    title: "\u4EBA\u7687\u516B\u5366\u5723\u7956",
    rarity: 4,
    path: "mystic",
    faction: "primordial",
    element: "thunder",
    role: "support",
    playable: true,
    artId: "fuxi",
    lore: "\u4EF0\u89C2\u8C61\u4E8E\u5929\u3001\u4FEF\u89C2\u6CD5\u4E8E\u5730\uFF0C\u59CB\u753B\u5148\u5929\u516B\u5366\u6F14\u4E07\u7269\u6C14\u6570\uFF0C\u629A\u4F0F\u7FB2\u7434\u5B9A\u795E\u5FA1\u9635\u3002",
    baseStats: { hp: 1860, atk: 218, def: 122, spd: 126, crit: 0.22, critDmg: 1.7 },
    passive: {
      name: "\u5148\u5929\u5366\u8C61",
      desc: "\u8F6E\u521D\u7ED9\u4E00\u654C\u65BD\u52A024%\u7834\u7EFD2\u8F6E\uFF0C\u4F18\u5148\u654C\u9635\u773C\u3002\u6709\u4E3B\u9635\u65F6\u5168\u961F\u66B4\u51FB\u7387+12%\uFF0C\u9635\u773C\u51CF\u4F2415%\u3002\u6BCF\u8F6E\u9996\u6B21\u7834\u654C\u9635\u65F6\uFF0C\u5DF1\u9635\u5EF6\u957F1\u8F6E\u3002",
      key: "fuxi_bagua"
    },
    basic: {
      id: "fuxi_basic",
      name: "\u7FB2\u7687\u7434\u97F3",
      desc: "\u516B\u5366\u96F7\u97F3\u51FB\u6253\u5355\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u65BD\u52A025%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "any_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.06,
      pierceFront: true,
      vfx: "fuxi_bagua",
      statuses: [{ kind: "weak_spot", turns: 2, value: 0.25 }]
    },
    ultimate: {
      id: "fuxi_ult",
      name: "\u5148\u5929\u516B\u5366\xB7\u5929\u673A\u63A8\u6F14",
      desc: "\u516B\u5366\u9547\u538B\u5168\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u65BD\u52A028%\u7834\u7EFD\u5E76\u964D\u4F4E20%\u9632\u5FA1\u3002\u5168\u961F\u901F\u5EA6\u548C\u66B4\u51FB\u7387\u63D0\u9AD820%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.8,
      vfx: "fuxi_bagua",
      statuses: [
        { kind: "weak_spot", turns: 2, value: 0.28 },
        { kind: "def_down", turns: 2, value: 0.2 }
      ],
      allyStatuses: [
        { kind: "spd_up", turns: 2, value: 0.2 },
        { kind: "crit_up", turns: 2, value: 0.2 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u516B\u5366\u5B9A\u9635\xB7\u5168\u961F\u6D1E\u5BDF",
      skill: {
        id: "fuxi_ex",
        name: "\u6CB3\u56FE\u6F14\u5366\xB7\u4E7E\u5764\u9006\u7B97",
        desc: "\u661F\u8F68\u6D1E\u7A7F\u5168\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u65BD\u52A03\u8F6E30%\u7834\u7EFD\u548C2\u8F6E\u611F\u7535\u3002\u5DF1\u65B9\u4E3B\u9635\u5EF6\u957F1\u8F6E\uFF0C\u5168\u961F\u56DE\u590D20\u70B9\u6012\u6C14\u3002",
        kind: "exclusive",
        target: "all_enemies",
        rageGain: 0,
        rageCost: 0,
        power: 1.95,
        rageGrant: 20,
        vfx: "fuxi_bagua",
        statuses: [
          { kind: "weak_spot", turns: 3, value: 0.3 },
          { kind: "shock", turns: 2, value: 0.24 }
        ]
      }
    }
  },
  zhao_gongming: {
    id: "zhao_gongming",
    name: "\u8D75\u516C\u660E",
    title: "\u91D1\u9F99\u5982\u610F\u7384\u575B\u771F\u541B",
    rarity: 3,
    path: "mystic",
    faction: "jie",
    element: "water",
    role: "warrior",
    playable: true,
    artId: "zhao_gongming",
    lore: "\u5CE8\u7709\u5C71\u7F57\u6D6E\u6D1E\u5927\u4ED9\uFF0C\u8DE8\u9ED1\u864E\u3001\u6267\u94C1\u97AD\u4E0E\u4E8C\u5341\u56DB\u9897\u5B9A\u6D77\u795E\u73E0\uFF0C\u4EE5\u8D22\u798F\u805A\u7075\u5FA1\u654C\u3002",
    baseStats: { hp: 1840, atk: 216, def: 118, spd: 116, crit: 0.24, critDmg: 1.72 },
    passive: {
      name: "\u805A\u5B9D\u7384\u575B",
      desc: "\u62DB\u5F0F\u547D\u4E2D\u672A\u5012\u4E0B\u7684\u654C\u4EBA\u79EF1\u5C42\u8D22\u6C14\uFF0C\u6BCF\u8F6E1\u5C42\uFF0C\u6700\u591A6\u5C42\u3002\u6BCF2\u5C42\u4F7F\u5168\u961F\u653B\u51FB+6%\u3002",
      key: "zhao_pearls"
    },
    basic: {
      id: "zhao_basic",
      name: "\u94A2\u97AD\u9547\u6D77",
      desc: "\u94C1\u97AD\u51FB\u6253\u524D\u6392\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u7A83\u53D6\u81F3\u591A6\u70B9\u6012\u6C14\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 34,
      rageCost: 0,
      power: 1.1,
      rageDrain: 6,
      rageSteal: true,
      vfx: "zhao_pearls",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "zhao_ult",
      name: "\u4E8C\u5341\u56DB\u9897\u5B9A\u6D77\u795E\u73E0",
      desc: "\u795E\u73E0\u968F\u673A\u8F70\u51FB4\u6B21\uFF0C\u603B\u8BA1{power}\u6C34\u4F24\u3002\u6BCF\u51FB\u7A83\u53D6\u81F3\u591A10\u70B9\u6012\u6C14\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "random_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 2.65,
      hits: 4,
      rageDrain: 10,
      rageSteal: true,
      vfx: "zhao_pearls",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u7F1A\u9F99\u9501\u654C\xB7\u8D22\u795E\u8D50\u798F",
      skill: {
        id: "zhao_ex",
        name: "\u7F1A\u9F99\u7D22\xB7\u56DB\u6D77\u805A\u7075",
        desc: "\u82E5\u67092\u5C42\u8D22\u6C14\uFF0C\u5148\u82B12\u5C42\u62A4\u4F4F\u8840\u91CF\u5360\u6BD4\u6700\u4F4E\u4E14\u672A\u83B7\u4E0D\u5C48\u8005\uFF0C\u8D4B\u4E88\u4E0D\u5C482\u8F6E\u3002\u5355\u4F53{power}\u6C34\u4F24\uFF0C\u66551\u8F6E\uFF0C\u7A83\u53D6\u81F3\u591A35\u70B9\u6012\u6C14\u3002\u5168\u961F\u83B7\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u589E\u653B18%\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "any_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 2.3,
        pierceFront: true,
        rageDrain: 35,
        rageSteal: true,
        shieldRatio: 0.85,
        vfx: "zhao_pearls",
        statuses: [{ kind: "stun", turns: 1, value: 1, chance: 1 }],
        allyStatuses: [{ kind: "atk_up", turns: 2, value: 0.18 }]
      }
    }
  },
  guanyin: {
    id: "guanyin",
    name: "\u6148\u822A\u9053\u4EBA",
    title: "\u666E\u9640\u843D\u4F3D\u5927\u58EB",
    rarity: 3,
    path: "mystic",
    faction: "chan",
    element: "water",
    role: "support",
    playable: true,
    artId: "guanyin",
    lore: "\u9610\u6559\u5341\u4E8C\u91D1\u4ED9\u4E4B\u4E00\uFF0C\u624B\u6301\u7389\u51C0\u74F6\u6768\u67F3\u679D\uFF0C\u4E00\u6EF4\u7518\u9732\u8D77\u67AF\u6728\u3001\u51C0\u9B54\u969C\u3001\u62A4\u82CD\u751F\u3002",
    baseStats: { hp: 1810, atk: 218, def: 115, spd: 118, crit: 0.14, critDmg: 1.5 },
    passive: {
      name: "\u5927\u6148\u7518\u9732",
      desc: "\u81EA\u8EAB\u6CBB\u7597\u6EA2\u51FA\u8D85\u8FC712\u70B9\u65F6\uFF0C\u5C06\u6EA2\u51FA\u91CF\u768465%\u8F6C\u4E3A\u62A4\u76FE\u3002\u6210\u529F\u51C0\u5316\u65F6\u4E3A\u76EE\u6807\u56DE\u590D12\u70B9\u6012\u6C14\u3002",
      key: "guanyin_mercy"
    },
    basic: {
      id: "guanyin_basic",
      name: "\u6768\u67F3\u62C2\u5C18\u9732",
      desc: "\u4F18\u5148\u6CBB\u7597\u53D7\u63A7\u8005\uFF0C\u518D\u6309\u8840\u91CF\u5360\u6BD4\u4ECE\u4F4E\u5230\u9AD8\u90091\u4EBA\u3002\u6309\u653B\u51FB\u529B{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u4F18\u5148\u89E3\u63A7\u3002",
      kind: "basic",
      target: "lowest_ally",
      rageGain: 38,
      rageCost: 0,
      power: 0,
      healRatio: 1.4,
      cleanseCount: 1,
      vfx: "guanyin_dew"
    },
    ultimate: {
      id: "guanyin_ult",
      name: "\u7389\u51C0\u74F6\xB7\u7518\u9732\u666E\u6E21",
      desc: "\u7518\u9732\u904D\u6D12\u5168\u961F\uFF0C\u4EE5\u6148\u822A\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53163\u4E2A\u51CF\u76CA\u3002\u5168\u961F\u51CF\u4F2418%\uFF0C\u6BCF\u8F6E\u518D\u751F10%\u751F\u547D\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      healRatio: 1.85,
      cleanseCount: 3,
      vfx: "guanyin_dew",
      allyStatuses: [
        { kind: "regen", turns: 2, value: 0.1 },
        { kind: "def_up", turns: 2, value: 0.18 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u7518\u9732\u590D\u6D3B\xB7\u51C0\u4E16\u91D1\u5149",
      skill: {
        id: "guanyin_ex",
        name: "\u6768\u679D\u7518\u9732\xB7\u67AF\u6728\u9022\u6625",
        desc: "\u590D\u6D3B1\u540D\u961F\u53CB\u81F350%\u751F\u547D\u5E76\u89E3\u5C01\u5176\u4E13\u5C5E\u724C\u3002\u4EE5\u6148\u822A\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u5168\u961F\uFF0C\u51C0\u53163\u4E2A\u51CF\u76CA\uFF0C\u56DE\u590D18\u70B9\u6012\u6C14\uFF0C\u51CF\u4F2420%\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_allies",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        healRatio: 1.6,
        cleanseCount: 3,
        rageGrant: 18,
        vfx: "guanyin_dew",
        allyStatuses: [{ kind: "def_up", turns: 2, value: 0.2 }]
      }
    }
  },
  jiang_ziya: {
    id: "jiang_ziya",
    name: "\u59DC\u5B50\u7259",
    title: "\u5C01\u795E\u4E1E\u76F8",
    rarity: 2,
    path: "mystic",
    faction: "chan",
    element: "metal",
    role: "support",
    playable: true,
    artId: "jiang_ziya",
    lore: "\u6606\u4ED1\u5B66\u9053\u56DB\u5341\u8F7D\uFF0C\u6267\u6253\u795E\u97AD\u3001\u674F\u9EC4\u65D7\u4E0E\u5C01\u795E\u699C\uFF0C\u8FD0\u7B79\u5E37\u5E44\u4EE4\u8BF8\u795E\u6C14\u52BF\u5982\u8679\u3002",
    baseStats: { hp: 1680, atk: 194, def: 108, spd: 122, crit: 0.18, critDmg: 1.6 },
    passive: {
      name: "\u5C01\u795E\u8FD0\u7B79",
      desc: "\u5168\u961F\u901F\u5EA6\u63D0\u9AD88%\u3002\u6BCF\u6253\u51FA1\u5F20\u4E13\u5C5E\u724C\uFF0C\u4E3A\u8840\u91CF\u5360\u6BD4\u6700\u4F4E\u8005\u56DE\u60128\u70B9\u3002\u6BCF\u8F6E\u9996\u5F20\u4E13\u5C5E\u724C\u8FD8\u4E3A\u51FA\u62DB\u8005\u84C4\u52BF1\u5C42\uFF0C\u63D0\u5347\u672C\u6B21\u51FA\u62DB\u5A01\u529B\u3002",
      key: "ziya_tactics"
    },
    basic: {
      id: "ziya_basic",
      name: "\u6253\u795E\u97AD\u7B56",
      desc: "\u97AD\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u7834\u753218%\u6301\u7EED2\u8F6E\u3002\u4E3A\u5176\u4ED6\u672A\u6EE1\u6012\u7684\u961F\u53CB\u4E2D\u6012\u6C14\u6700\u9AD8\u8005\u56DE\u590D12\u70B9\u6012\u6C14\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.04,
      rageGrant: 12,
      vfx: "ziya_whip",
      statuses: [{ kind: "def_down", turns: 2, value: 0.18 }]
    },
    ultimate: {
      id: "ziya_ult",
      name: "\u5C01\u795E\u699C\xB7\u6555\u5C01\u8BF8\u795E",
      desc: "\u5C55\u5F00\u5C01\u795E\u699C\uFF0C\u5168\u961F\u56DE\u590D32\u70B9\u6012\u6C14\uFF0C\u83B7\u5F97\u76F8\u5F53\u4E8E\u59DC\u5B50\u7259\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\u3002\u653B\u51FB\u63D0\u9AD824%\uFF0C\u901F\u5EA6\u63D0\u9AD818%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      rageGrant: 32,
      shieldRatio: 0.85,
      vfx: "ziya_whip",
      allyStatuses: [
        { kind: "atk_up", turns: 2, value: 0.24 },
        { kind: "spd_up", turns: 2, value: 0.18 }
      ]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u5145\u80FD\xB7\u674F\u9EC4\u62A4\u9635",
      skill: {
        id: "ziya_ex",
        name: "\u620A\u5DF1\u674F\u9EC4\u65D7\xB7\u9635\u524D\u70B9\u5C06",
        desc: "\u620A\u5DF1\u674F\u9EC4\u65D7\u62A4\u4F51\u5168\u961F\u3002\u65BD\u52A0\u76F8\u5F53\u4E8E\u59DC\u5B50\u7259\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u56DE\u590D26\u70B9\u6012\u6C14\u3002\u589E\u653B20%\uFF0C\u51CF\u4F2416%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_allies",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        rageGrant: 26,
        shieldRatio: 1.05,
        vfx: "ziya_whip",
        allyStatuses: [
          { kind: "atk_up", turns: 2, value: 0.2 },
          { kind: "def_up", turns: 2, value: 0.16 }
        ]
      }
    }
  },
  sha_wujing: {
    id: "sha_wujing",
    name: "\u6C99\u609F\u51C0",
    title: "\u5377\u5E18\u5927\u5C06",
    rarity: 2,
    path: "mystic",
    faction: "west",
    element: "water",
    role: "tank",
    playable: true,
    artId: "sha_wujing",
    lore: "\u6614\u4E3A\u7075\u9704\u6BBF\u5377\u5E18\u5927\u5C06\uFF0C\u964D\u5996\u5B9D\u6756\u6C89\u7A33\u6301\u91CD\uFF0C\u6D41\u6C99\u4F5B\u73E0\u9759\u5FC3\u51C0\u969C\u5B88\u62A4\u56E2\u961F\u3002",
    baseStats: { hp: 2010, atk: 162, def: 142, spd: 104, crit: 0.12, critDmg: 1.5 },
    passive: {
      name: "\u7985\u5FC3\u5B9A\u6C34",
      desc: "\u8F6E\u521D\u51C0\u5316\u81EA\u8EAB1\u4E2A\u51CF\u76CA\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u96508%\u7684\u62A4\u76FE\u3002\u6BCF\u8F6E\u9996\u6B21\u6709\u53D7\u4F24\u53CB\u519B\u906D\u62DB\u5F0F\u7834\u76FE\u5E76\u5B58\u6D3B\u65F6\uFF0C\u4E3A\u5176\u6062\u590D\u5DF2\u635F\u751F\u547D\u768422%\u3002",
      key: "wujing_calm"
    },
    basic: {
      id: "wujing_basic",
      name: "\u964D\u5996\u6756\u62A4",
      desc: "\u6325\u6756\u51FB\u6253\u524D\u6392\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u65BD\u52A02\u8F6E\u6F6E\u6E7F\u3002\u4E3A\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u65BD\u52A0\u76F8\u5F53\u4E8E\u6C99\u609F\u51C0\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 0.98,
      shieldRatio: 0.65,
      cleanseCount: 1,
      vfx: "wujing_sand",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "wujing_ult",
      name: "\u4E5D\u9AB7\u4F5B\u73E0\xB7\u6D41\u6C99\u62A4\u754C",
      desc: "\u6D41\u6C99\u51C0\u754C\u5C55\u5F00\uFF0C\u5168\u961F\u83B7\u5F97\u76F8\u5F53\u4E8E\u6C99\u609F\u51C0\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u51CF\u4F2418%\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      shieldRatio: 1.25,
      cleanseCount: 2,
      vfx: "wujing_sand",
      allyStatuses: [{ kind: "def_up", turns: 2, value: 0.18 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u7FA4\u51C0\xB7\u6D41\u6C99\u94C1\u76FE",
      skill: {
        id: "wujing_ex",
        name: "\u5F31\u6C34\u4E09\u5343\xB7\u51C0\u4E16\u76FE\u9635",
        desc: "\u5168\u961F\u83B7\u5F97\u76F8\u5F53\u4E8E\u6C99\u609F\u51C0\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53163\u4E2A\u51CF\u76CA\uFF0C\u56DE\u590D15\u70B9\u6012\u6C14\uFF0C\u51CF\u4F2420%\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_allies",
        rageGain: 0,
        rageCost: 0,
        power: 0,
        shieldRatio: 1.3,
        cleanseCount: 3,
        rageGrant: 15,
        vfx: "wujing_sand",
        allyStatuses: [{ kind: "def_up", turns: 2, value: 0.2 }]
      }
    }
  },
  baize: {
    id: "baize",
    name: "\u767D\u6CFD",
    title: "\u901A\u7384\u745E\u517D",
    rarity: 2,
    path: "mystic",
    faction: "primordial",
    element: "wood",
    role: "support",
    playable: true,
    artId: "baize",
    signatureProp: "prop_celestial_book",
    lore: "\u6606\u4ED1\u5723\u6D01\u745E\u517D\uFF0C\u901A\u4E07\u7269\u4E4B\u60C5\u3001\u6653\u9B3C\u795E\u4E4B\u4E8B\uFF0C\u6D1E\u5BDF\u654C\u65B9\u5F31\u70B9\u5E76\u62A4\u4F51\u82CD\u751F\u3002",
    baseStats: { hp: 1640, atk: 174, def: 106, spd: 120, crit: 0.16, critDmg: 1.55 },
    passive: {
      name: "\u4E07\u7269\u901A\u660E",
      desc: "\u62DB\u5F0F\u63ED\u793A\u7834\u7EFD\uFF0C\u5E38\u89C4\u6280\u4F7F\u76EE\u6807\u6240\u53D7\u76F4\u4F24+26%\uFF0C\u7EDD\u6280\u4E0E\u4E13\u5C5E+28%\u3002\u5DF1\u65B9\u62DB\u5F0F\u547D\u4E2D\u540E\uFF0C\u82E5\u76EE\u6807\u67093\u79CD\u4EE5\u4E0A\u51CF\u76CA\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u6BCF\u654C\u6BCF\u8F6E1\u6B21\u3002",
      key: "baize_wisdom"
    },
    basic: {
      id: "baize_basic",
      name: "\u745E\u5149\u6D1E\u5BDF",
      desc: "\u7075\u5149\u7167\u5C04\u524D\u6392\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u65BD\u52A026%\u7834\u7EFD2\u8F6E\u3002\u4EE5\u767D\u6CFD\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 0.96,
      healRatio: 0.75,
      vfx: "baize_insight",
      statuses: [{ kind: "weak_spot", turns: 2, value: 0.26 }]
    },
    ultimate: {
      id: "baize_ult",
      name: "\u767D\u6CFD\u56FE\xB7\u4E07\u5996\u4F0F\u8BDB",
      desc: "\u745E\u56FE\u7167\u5C04\u5168\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u65BD\u52A028%\u7834\u7EFD\uFF0C\u964D\u4F4E18%\u9632\u5FA1\u3002\u4EE5\u767D\u6CFD\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u5168\u961F\uFF0C\u589E\u653B18%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.35,
      healRatio: 1.25,
      vfx: "baize_insight",
      statuses: [
        { kind: "weak_spot", turns: 2, value: 0.28 },
        { kind: "def_down", turns: 2, value: 0.18 }
      ],
      allyStatuses: [{ kind: "atk_up", turns: 2, value: 0.18 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u7FA4\u7834\u7EFD\xB7\u745E\u517D\u7597\u4F24",
      skill: {
        id: "baize_ex",
        name: "\u901A\u5E7D\u6D1E\u5BDF\xB7\u745E\u6CFD\u516B\u8352",
        desc: "\u7167\u7834\u5168\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u65BD\u52A028%\u7834\u7EFD\u3002\u4EE5\u767D\u6CFD\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u5168\u961F\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u66B4\u51FB\u7387\u63D0\u9AD818%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "all_enemies",
        rageGain: 0,
        rageCost: 0,
        power: 1.25,
        healRatio: 1.35,
        cleanseCount: 1,
        vfx: "baize_insight",
        statuses: [{ kind: "weak_spot", turns: 2, value: 0.28 }],
        allyStatuses: [{ kind: "crit_up", turns: 2, value: 0.18 }]
      }
    }
  },
  // =========================================================================
  // The four campaign companions have different moves from the opposition.
  ...CHAMPIONS,
  // 5 MYTHIC BOSSES
  // =========================================================================
  boss_aobing: {
    id: "boss_aobing",
    name: "\u6556\u4E19",
    title: "\u4E1C\u6D77\u4E09\u592A\u5B50",
    rarity: 3,
    path: "martial",
    faction: "primordial",
    element: "water",
    role: "warrior",
    playable: false,
    artId: "boss_aobing",
    lore: "\u4E1C\u6D77\u9F99\u738B\u4E09\u592A\u5B50\uFF0C\u6267\u753B\u6746\u65B9\u5929\u621F\uFF0C\u8986\u6D77\u6F6E\u6C50\u4E0E\u9F99\u9CDE\u6C34\u76FE\u517C\u5907\u3002",
    baseStats: { hp: 3900, atk: 205, def: 118, spd: 108, crit: 0.18, critDmg: 1.65 },
    passive: {
      name: "\u7384\u9CDE\u6C34\u76FE",
      desc: "\u534A\u8840\u65F6\u8F6C\u5165\u7B2C\u4E8C\u9636\u6BB5\u5E76\u83B7\u5F97\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002\u5B9A\u6D77\u9547\u9B42\u5370\u80FD\u524A\u5F31\u5176\u7EDD\u6280\u5E76\u4F7F\u5176\u7834\u7532\u3002",
      key: "boss_dragon_scale"
    },
    basic: {
      id: "aobing_b",
      name: "\u753B\u621F\u5288\u6D6A",
      desc: "\u65A9\u51FB\u524D\u6392\uFF0C\u9020\u6210112%\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.12,
      vfx: "boss_tidal",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    ultimate: {
      id: "aobing_u",
      name: "\u8986\u6D77\u60CA\u6D9B\u65A9",
      desc: "\u4E1C\u6D77\u72C2\u6D9B\u51B2\u51FB\u5168\u4F53\uFF0C\u9020\u6210175%\u6C34\u4F24\uFF0C\u65BD\u52A02\u8F6E\u6F6E\u6E7F\u3002\u81EA\u8EAB\u83B7\u5F97\u751F\u547D\u4E0A\u965018%\u7684\u62A4\u76FE\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.75,
      selfShieldMaxHpRatio: 0.18,
      vfx: "boss_tidal",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u9F99\u5BAB\u79D8\u6280",
      skill: {
        id: "aobing_ex",
        name: "\u76D8\u9F99\u6C34\u754C",
        desc: "\u51B2\u51FB\u4E00\u6392\uFF0C\u9020\u6210180%\u6C34\u4F24\uFF0C\u81EA\u8EAB\u83B7\u5F97\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 1.8,
        selfShieldMaxHpRatio: 0.16,
        vfx: "boss_tidal"
      }
    }
  },
  boss_niumowang: {
    id: "boss_niumowang",
    name: "\u725B\u9B54\u738B",
    title: "\u5E73\u5929\u5927\u5723",
    rarity: 3,
    path: "martial",
    faction: "west",
    element: "fire",
    role: "warrior",
    playable: false,
    artId: "boss_niumowang",
    lore: "\u7FE0\u4E91\u5C71\u5927\u529B\u725B\u9B54\u738B\uFF0C\u6DF7\u94C1\u68CD\u52BF\u82E5\u5C71\u5D29\uFF0C\u9501\u5B9A\u5355\u5217\u5288\u51FA\u88C2\u5730\u70C8\u7130\uFF01",
    baseStats: { hp: 4600, atk: 222, def: 124, spd: 104, crit: 0.2, critDmg: 1.7 },
    passive: {
      name: "\u5E73\u5929\u86EE\u529B",
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u653B\u51FB\u63D0\u9AD815%\uFF0C\u5E76\u989D\u5916\u83B7\u5F973\u8F6E18%\u653B\u51FB\u52A0\u6210\u3002\u7EDD\u6280\u9501\u5B9A\u4E00\u5217\u3002",
      key: "boss_bull_rage"
    },
    basic: {
      id: "niu_b",
      name: "\u6DF7\u94C1\u91CD\u68CD",
      desc: "\u6A2A\u626B\u524D\u6392\uFF0C\u9020\u6210116%\u706B\u4F24\uFF0C\u65BD\u52A02\u8F6E\u707C\u70E7\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 40,
      rageCost: 0,
      power: 1.16,
      vfx: "boss_cleave",
      statuses: [{ kind: "burn", turns: 2, value: 0.2 }]
    },
    ultimate: {
      id: "niu_u",
      name: "\u6DF7\u5929\u88C2\u5730\u65A9",
      desc: "\u9501\u5B9A\u4E00\u5217\u5288\u4E0B\u7194\u5CA9\u91CD\u65A9\uFF0C\u9020\u6210235%\u706B\u4F24\uFF0C\u65BD\u52A0\u707C\u70E7\u5E76\u964D\u4F4E20%\u9632\u5FA1\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 2.35,
      pierceFront: true,
      vfx: "boss_cleave",
      statuses: [
        { kind: "burn", turns: 2, value: 0.25 },
        { kind: "def_down", turns: 2, value: 0.2 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u5927\u529B\u9B54\u5A01",
      skill: {
        id: "niu_ex",
        name: "\u7130\u5C71\u72C2\u725B\u8E0F",
        desc: "\u9707\u88C2\u4E00\u6392\uFF0C\u9020\u6210210%\u706B\u4F24\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 2.1,
        vfx: "boss_cleave"
      }
    }
  },
  boss_lijing: {
    id: "boss_lijing",
    name: "\u674E\u9756",
    title: "\u6258\u5854\u5929\u738B",
    rarity: 3,
    path: "mystic",
    faction: "chan",
    element: "metal",
    role: "tank",
    playable: false,
    artId: "boss_lijing",
    lore: "\u5357\u5929\u95E8\u7EDF\u519B\u5927\u5143\u5E05\uFF0C\u624B\u6258\u73B2\u73D1\u9EC4\u91D1\u5B9D\u5854\uFF0C\u9547\u5C01\u654C\u5C06\u3001\u62A4\u536B\u5929\u5175\u3002",
    baseStats: { hp: 5e3, atk: 215, def: 140, spd: 108, crit: 0.18, critDmg: 1.65 },
    passive: {
      name: "\u73B2\u73D1\u5854\u5A01",
      desc: "\u534A\u8840\u65F6\u83B7\u5F97\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002\u73B2\u73D1\u5854\u4F18\u5148\u9501\u5B9A\u9762\u677F\u653B\u51FB\u6700\u9AD8\u7684\u795E\u5C06\u3002",
      key: "boss_pagoda_seal"
    },
    basic: {
      id: "lijing_b",
      name: "\u5929\u7F61\u5200\u65A9",
      desc: "\u65A9\u51FB\u524D\u6392\uFF0C\u9020\u6210112%\u91D1\u4F24\uFF0C\u4E3A\u5DF1\u65B9\u5168\u961F\u65BD\u52A0\u76F8\u5F53\u4E8E\u674E\u9756\u653B\u51FB\u529B45%\u7684\u62A4\u76FE\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 40,
      rageCost: 0,
      power: 1.12,
      shieldRatio: 0.45,
      allyTarget: "all",
      vfx: "boss_pagoda"
    },
    ultimate: {
      id: "lijing_u",
      name: "\u73B2\u73D1\u5B9D\u5854\u9547\u538B",
      desc: "\u5B9D\u5854\u9501\u5B9A\u653B\u51FB\u6700\u9AD8\u7684\u76EE\u6807\uFF0C\u9020\u6210240%\u91D1\u4F24\u5E76\u5C01\u6CD51\u8F6E\u3002\u5DF1\u65B9\u5168\u961F\u83B7\u5F97\u76F8\u5F53\u4E8E\u674E\u9756\u653B\u51FB\u529B75%\u7684\u62A4\u76FE\u3002",
      kind: "ultimate",
      target: "any_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 2.4,
      pierceFront: true,
      shieldRatio: 0.75,
      vfx: "boss_pagoda",
      statuses: [{ kind: "seal", turns: 1, value: 1 }]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u5929\u519B\u9635\u4EE4",
      skill: {
        id: "lijing_ex",
        name: "\u5929\u5175\u91D1\u5149\u76FE",
        desc: "\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210195%\u91D1\u4F24\u3002\u5DF1\u65B9\u5168\u961F\u83B7\u5F97\u76F8\u5F53\u4E8E\u674E\u9756\u653B\u51FB\u529B85%\u7684\u62A4\u76FE\u3002",
        kind: "exclusive",
        target: "enemy_row",
        rageGain: 0,
        rageCost: 0,
        power: 1.95,
        shieldRatio: 0.85,
        vfx: "boss_pagoda"
      }
    }
  },
  boss_wenzhong: {
    id: "boss_wenzhong",
    name: "\u95FB\u4EF2",
    title: "\u4E5D\u5929\u5E94\u5143\u96F7\u58F0\u666E\u5316\u5929\u5C0A",
    rarity: 4,
    path: "immortal",
    faction: "jie",
    element: "thunder",
    role: "mage",
    playable: false,
    artId: "boss_wenzhong",
    signatureProp: "prop_thunder_whip",
    lore: "\u5546\u671D\u4E09\u671D\u6258\u5B64\u592A\u5E08\uFF0C\u9A91\u58A8\u9E92\u9E9F\u3001\u6267\u96CC\u96C4\u53CC\u97AD\uFF0C\u989D\u5F00\u5929\u773C\u5F15\u4E5D\u9704\u96F7\u9635\uFF01",
    baseStats: { hp: 5600, atk: 240, def: 132, spd: 118, crit: 0.24, critDmg: 1.75 },
    passive: {
      name: "\u4E5D\u9704\u96F7\u4E3B",
      desc: "\u534A\u8840\u65F6\u96F7\u795E\u964D\u4E16\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002\u82E5\u5DF1\u65B9\u6CA1\u6709\u4E3B\u9635\uFF0C\u5C55\u5F00\u4E5D\u9704\u5929\u96F7\u715E\u9635\u3002",
      key: "boss_thunder_lord"
    },
    basic: {
      id: "wenzhong_b",
      name: "\u96CC\u96C4\u53CC\u97AD\xB7\u96F7\u63A3",
      desc: "\u96F7\u97AD\u626B\u51FB\u524D\u6392\uFF0C\u9020\u6210118%\u96F7\u4F24\uFF0C\u65BD\u52A02\u8F6E\u611F\u7535\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 42,
      rageCost: 0,
      power: 1.18,
      vfx: "boss_thunder_array",
      propId: "prop_thunder_whip",
      statuses: [{ kind: "shock", turns: 2, value: 0.22 }]
    },
    ultimate: {
      id: "wenzhong_u",
      name: "\u4E5D\u5929\u843D\u96F7\u7EDD\u9635",
      desc: "\u58A8\u9E92\u9E9F\u5929\u96F7\u8F70\u51FB\u5168\u4F53\uFF0C\u9020\u6210195%\u96F7\u4F24\uFF0C\u6280\u80FD\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD840%\u3002\u65BD\u52A0\u611F\u7535\u5E76\u964D\u4F4E18%\u9632\u5FA1\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.95,
      shieldBreakerMult: 1.4,
      vfx: "boss_thunder_array",
      propId: "prop_thunder_whip",
      statuses: [
        { kind: "shock", turns: 2, value: 0.25 },
        { kind: "def_down", turns: 2, value: 0.18 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u58A8\u9E9F\u5929\u7F5A",
      skill: {
        id: "wenzhong_ex",
        name: "\u5929\u773C\u96F7\u5211",
        desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u72D9\u51FB\u540E\u6392\u5355\u4F53\uFF0C\u9020\u6210240%\u96F7\u4F24\u3002",
        kind: "exclusive",
        target: "back_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 2.4,
        pierceFront: true,
        vfx: "boss_thunder_array",
        propId: "prop_thunder_whip"
      }
    }
  },
  boss_luohou: {
    id: "boss_luohou",
    name: "\u7F57\u777A",
    title: "\u592A\u53E4\u6DF7\u6C8C\u9B54\u7956",
    rarity: 4,
    path: "immortal",
    faction: "primordial",
    element: "thunder",
    role: "mage",
    playable: false,
    artId: "boss_luohou",
    signatureProp: "prop_chaos_lotus",
    lore: "\u9F99\u6C49\u521D\u52AB\u592A\u53E4\u9B54\u7956\uFF0C\u6267\u5F11\u795E\u67AA\u5750\u5341\u4E8C\u54C1\u706D\u4E16\u9ED1\u83B2\uFF0C\u4EE5\u6740\u8BC1\u9053\u3001\u503E\u8986\u6D2A\u8352\u3002",
    baseStats: { hp: 6500, atk: 252, def: 138, spd: 120, crit: 0.25, critDmg: 1.8 },
    passive: {
      name: "\u706D\u4E16\u9ED1\u83B2",
      desc: "\u534A\u8840\u65F6\u706D\u4E16\u9ED1\u83B2\u7EFD\u653E\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002\u82E5\u5DF1\u65B9\u6CA1\u6709\u4E3B\u9635\uFF0C\u5C55\u5F00\u592A\u53E4\u6DF7\u6C8C\u9B54\u9635\u3002",
      key: "boss_chaos_core"
    },
    basic: {
      id: "luohou_b",
      name: "\u9B54\u83B2\u8680\u9B42",
      desc: "\u9ED1\u83B2\u626B\u51FB\u524D\u6392\uFF0C\u9020\u6210120%\u96F7\u4F24\uFF0C\u524A\u51CF12\u70B9\u6012\u6C14\u5E76\u65BD\u52A02\u8F6E\u707C\u70E7\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 42,
      rageCost: 0,
      power: 1.2,
      rageDrain: 12,
      vfx: "boss_chaos_lotus",
      propId: "prop_chaos_lotus",
      statuses: [{ kind: "burn", turns: 2, value: 0.22 }]
    },
    ultimate: {
      id: "luohou_u",
      name: "\u5341\u4E8C\u54C1\u706D\u4E16\u9ED1\u83B2",
      desc: "\u706D\u4E16\u9ED1\u83B2\u6495\u88C2\u592A\u865A\uFF0C\u5BF9\u5168\u4F53\u9020\u6210205%\u96F7\u4F24\uFF0C\u65BD\u52A0\u707C\u70E7\u5E76\u964D\u4F4E20%\u9632\u5FA1\uFF0C\u6301\u7EED2\u8F6E\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 2.05,
      vfx: "boss_chaos_lotus",
      propId: "prop_chaos_lotus",
      statuses: [
        { kind: "def_down", turns: 2, value: 0.2 },
        { kind: "burn", turns: 2, value: 0.24 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u5F11\u795E\u9B54\u67AA",
      skill: {
        id: "luohou_ex",
        name: "\u5F11\u795E\u8D2F\u7A7A\u523A",
        desc: "\u7A7F\u900F\u4E00\u5217\uFF0C\u9020\u6210240%\u96F7\u4F24\u3002",
        kind: "exclusive",
        target: "enemy_col",
        rageGain: 0,
        rageCost: 0,
        power: 2.4,
        pierceFront: true,
        vfx: "boss_chaos_lotus",
        propId: "prop_godslayer"
      }
    }
  },
  // =========================================================================
  // 6 STANDARD ENEMIES
  // =========================================================================
  enemy_yaksha: {
    id: "enemy_yaksha",
    name: "\u5DE1\u6D77\u591C\u53C9",
    title: "\u4E1C\u6D77\u5148\u950B",
    rarity: 0,
    path: "martial",
    faction: "primordial",
    element: "water",
    role: "warrior",
    playable: false,
    artId: "enemy_yaksha",
    lore: "\u5DE1\u5F0B\u9F99\u5BAB\u6D77\u57DF\u7684\u591C\u53C9\u608D\u5352\uFF0C\u6301\u5206\u6C34\u53C9\u731B\u653B\u524D\u6392\u3002",
    baseStats: { hp: 1180, atk: 146, def: 82, spd: 100, crit: 0.1, critDmg: 1.5 },
    passive: { name: "\u6D77\u5352\u608D\u52C7", desc: "\u5FE0\u8BDA\u5B88\u536B\u9F99\u5BAB\u3002", key: "none" },
    basic: {
      id: "yak_b",
      name: "\u5206\u6C34\u53C9\u523A",
      desc: "\u7A81\u523A\u524D\u6392(100%\u6C34\u4F24)\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1,
      vfx: "basic_slash"
    },
    ultimate: {
      id: "yak_u",
      name: "\u6D77\u6D6A\u7A81\u88AD",
      desc: "\u91CD\u51FB\u524D\u6392(155%\u6C34\u4F24)\u5E76\u6302\u6F6E\u6E7F\u3002",
      kind: "ultimate",
      target: "front_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 1.55,
      vfx: "boss_tidal",
      statuses: [{ kind: "wet", turns: 2, value: 1 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u53C9\u51FB",
      skill: { id: "yak_ex", name: "\u53C9\u523A", desc: "\u524D\u6392\u653B\u51FB\u3002", kind: "exclusive", target: "front_enemy", rageGain: 0, rageCost: 0, power: 1.2, vfx: "basic_slash" }
    }
  },
  enemy_fire_demon: {
    id: "enemy_fire_demon",
    name: "\u8D64\u7130\u5996\u5C06",
    title: "\u711A\u5C71\u5927\u5C06\u519B",
    rarity: 1,
    path: "martial",
    faction: "west",
    element: "fire",
    role: "warrior",
    playable: false,
    artId: "enemy_fire_demon",
    lore: "\u66FE\u4EE5\u4E00\u5200\u5288\u5F00\u7194\u5CA9\u6CB3\uFF0C\u5982\u4ECA\u62AB\u7194\u7532\u9547\u5B88\u706B\u7130\u5C71\u3002\u708E\u5200\u6325\u843D\uFF0C\u654C\u519B\u524D\u6392\u5C3D\u5165\u706B\u6D77\u3002",
    baseStats: { hp: 1320, atk: 164, def: 86, spd: 104, crit: 0.14, critDmg: 1.55 },
    passive: { name: "\u708E\u8EAF", desc: "\u707C\u70ED\u96BE\u8FD1\u3002", key: "none" },
    basic: {
      id: "fd_b",
      name: "\u70BD\u5203\u6A2A\u780D",
      desc: "\u65A9\u51FB\u524D\u6392(104%\u706B\u4F24)\u9644\u707C\u70E7\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.04,
      vfx: "crimson_fire",
      statuses: [{ kind: "burn", turns: 2, value: 0.18 }]
    },
    ultimate: {
      id: "fd_u",
      name: "\u708E\u5C71\u88C2\u5730\u65A9",
      desc: "\u6A2A\u65A9\u524D\u6392\u6574\u884C(165%\u706B\u4F24)\u5E76\u707C\u70E7\u3002",
      kind: "ultimate",
      target: "enemy_row",
      rageGain: 0,
      rageCost: 100,
      power: 1.65,
      vfx: "boss_cleave",
      statuses: [{ kind: "burn", turns: 2, value: 0.22 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u706B\u65A9",
      skill: { id: "fd_ex", name: "\u708E\u65A9", desc: "\u524D\u6392\u706B\u4F24\u3002", kind: "exclusive", target: "front_enemy", rageGain: 0, rageCost: 0, power: 1.3, vfx: "crimson_fire" }
    }
  },
  enemy_sky_guard: {
    id: "enemy_sky_guard",
    name: "\u5357\u5929\u91D1\u7532\u536B",
    title: "\u5929\u5EAD\u91CD\u76FE",
    rarity: 1,
    path: "martial",
    faction: "chan",
    element: "metal",
    role: "tank",
    playable: false,
    artId: "enemy_sky_guard",
    lore: "\u5357\u5929\u95E8\u91CD\u7532\u5929\u5175\uFF0C\u4E3E\u76FE\u5632\u8BBD\u5B88\u62A4\u540E\u6392\u6CD5\u5C06\u3002",
    baseStats: { hp: 1580, atk: 142, def: 118, spd: 94, crit: 0.1, critDmg: 1.5 },
    passive: { name: "\u91D1\u7532\u62A4\u8EAB", desc: "\u575A\u5B9E\u524D\u6392\u3002", key: "none" },
    basic: {
      id: "sg_b",
      name: "\u91D1\u6208\u76FE\u51FB",
      desc: "\u51FB\u6253\u524D\u6392(96%\u91D1\u4F24)\u5E76\u81EA\u83B78%\u62A4\u76FE\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 0.96,
      selfShieldMaxHpRatio: 0.08,
      vfx: "basic_slash"
    },
    ultimate: {
      id: "sg_u",
      name: "\u5929\u5175\u94C1\u58C1",
      desc: "\u81EA\u83B720%\u62A4\u76FE\u5E76\u5632\u8BBD2\u8F6E\uFF0C\u540C\u65F6\u9707\u51FB\u524D\u6392(145%\u91D1\u4F24)\u3002",
      kind: "ultimate",
      target: "front_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 1.45,
      selfShieldMaxHpRatio: 0.2,
      vfx: "golden_bell",
      statuses: [{ kind: "taunt", turns: 2, value: 1, onSelf: true }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u4E3E\u76FE",
      skill: { id: "sg_ex", name: "\u4E3E\u76FE", desc: "\u83B7\u76FE\u3002", kind: "exclusive", target: "self", rageGain: 0, rageCost: 0, power: 0, selfShieldMaxHpRatio: 0.18, vfx: "golden_bell" }
    }
  },
  enemy_fox_spirit: {
    id: "enemy_fox_spirit",
    name: "\u9752\u4E18\u5996\u72D0",
    title: "\u540E\u6392\u9B45\u533B",
    rarity: 1,
    path: "mystic",
    faction: "jie",
    element: "wood",
    role: "support",
    playable: false,
    artId: "enemy_fox_spirit",
    lore: "\u85CF\u8EAB\u654C\u65B9\u540E\u6392\u7684\u5996\u9B45\u533B\u8005\uFF0C\u6301\u7EED\u6CBB\u7597\u961F\u53CB\u5E76\u589E\u653B\uFF0C\u5B9C\u7528\u7A7F\u523A\u6280\u80FD\u4F18\u5148\u89E3\u51B3\uFF01",
    baseStats: { hp: 1120, atk: 156, def: 78, spd: 114, crit: 0.12, critDmg: 1.5 },
    passive: { name: "\u5A9A\u9AA8\u7075\u9999", desc: "\u6301\u7EED\u8F85\u4F50\u5996\u9B54\u3002", key: "none" },
    basic: {
      id: "fox_b",
      name: "\u9752\u4E18\u7075\u7597",
      desc: "\u6CBB\u7597\u6700\u4F4E\u8840\u53CB\u65B9(115%\u653B)\u3002",
      kind: "basic",
      target: "lowest_ally",
      rageGain: 40,
      rageCost: 0,
      power: 0,
      healRatio: 1.15,
      vfx: "nuwa_stones"
    },
    ultimate: {
      id: "fox_u",
      name: "\u9B45\u60D1\u7FA4\u82B3",
      desc: "\u5168\u4F53\u654C\u65B9\u53CB\u519B\u56DE\u590D130%\u653B\u751F\u547D\u5E76\u589E\u653B15%(2\u8F6E)\u3002",
      kind: "ultimate",
      target: "all_allies",
      rageGain: 0,
      rageCost: 100,
      power: 0,
      healRatio: 1.3,
      vfx: "nuwa_stones",
      allyStatuses: [{ kind: "atk_up", turns: 2, value: 0.15 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u7597\u4F24",
      skill: { id: "fox_ex", name: "\u72D0\u7597", desc: "\u56DE\u590D\u751F\u547D\u3002", kind: "exclusive", target: "lowest_ally", rageGain: 0, rageCost: 0, power: 0, healRatio: 1.2, vfx: "nuwa_stones" }
    }
  },
  enemy_thunder_warden: {
    id: "enemy_thunder_warden",
    name: "\u96F7\u90E8\u795E\u536B",
    title: "\u540E\u6392\u96F7\u6CD5",
    rarity: 2,
    path: "immortal",
    faction: "chan",
    element: "thunder",
    role: "mage",
    playable: false,
    artId: "enemy_thunder_warden",
    lore: "\u80CC\u60AC\u4E94\u9762\u96F7\u9F13\u7684\u96F7\u90E8\u6CD5\u5C06\uFF0C\u4E13\u64C5\u5947\u88AD\u540E\u6392\u4E0E\u611F\u7535\u8FDE\u9501\uFF01",
    baseStats: { hp: 1240, atk: 172, def: 86, spd: 116, crit: 0.16, critDmg: 1.6 },
    passive: { name: "\u96F7\u9F13\u8F70\u9E23", desc: "\u96F7\u7535\u7A7F\u523A\u3002", key: "none" },
    basic: {
      id: "tw_b",
      name: "\u96F7\u9525\u7A7F\u88AD",
      desc: "\u7A7F\u900F\u653B\u51FB\u73A9\u5BB6\u540E\u6392(102%\u96F7\u4F24)\u9644\u52A0\u611F\u7535\u3002",
      kind: "basic",
      target: "back_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.02,
      pierceFront: true,
      vfx: "leizhenzi_storm",
      statuses: [{ kind: "shock", turns: 2, value: 0.18 }]
    },
    ultimate: {
      id: "tw_u",
      name: "\u5929\u9F13\u9707\u9704",
      desc: "\u96F7\u9F13\u9F50\u9707\u6253\u51FB\u5168\u4F53(160%\u96F7\u4F24)\u5E76\u611F\u7535\u3002",
      kind: "ultimate",
      target: "all_enemies",
      rageGain: 0,
      rageCost: 100,
      power: 1.6,
      vfx: "boss_thunder_array",
      statuses: [{ kind: "shock", turns: 2, value: 0.2 }]
    },
    exclusive: {
      cost: 1,
      subtitle: "\u96F7\u51FB",
      skill: { id: "tw_ex", name: "\u96F7\u51FB", desc: "\u540E\u6392\u96F7\u4F24\u3002", kind: "exclusive", target: "back_enemy", rageGain: 0, rageCost: 0, power: 1.3, pierceFront: true, vfx: "leizhenzi_storm" }
    }
  },
  enemy_chaos_fiend: {
    id: "enemy_chaos_fiend",
    name: "\u6DF7\u6C8C\u9B54\u7075",
    title: "\u592A\u865A\u7384\u540E",
    rarity: 2,
    path: "immortal",
    faction: "primordial",
    element: "earth",
    role: "mage",
    playable: false,
    artId: "enemy_chaos_fiend",
    lore: "\u7384\u77F3\u5316\u5F62\uFF0C\u6267\u638C\u592A\u865A\u3002\u5979\u5C06\u4E00\u9053\u88C2\u9699\u5C01\u5728\u638C\u4E2D\uFF0C\u62AC\u773C\u7834\u7532\uFF0C\u8986\u624B\u4FBF\u80FD\u51FB\u7A7F\u6574\u5217\u3002",
    baseStats: { hp: 1380, atk: 174, def: 96, spd: 108, crit: 0.16, critDmg: 1.6 },
    passive: { name: "\u6DF7\u6C8C\u5916\u58F3", desc: "\u575A\u97E7\u8BE1\u8C32\u3002", key: "none" },
    basic: {
      id: "cf_b",
      name: "\u865A\u7A7A\u51DD\u89C6",
      desc: "\u5C04\u7EBF\u51FB\u6253\u524D\u6392(105%\u571F\u4F24)\u5E76\u7834\u7532\u3002",
      kind: "basic",
      target: "front_enemy",
      rageGain: 38,
      rageCost: 0,
      power: 1.05,
      vfx: "basic_spell",
      statuses: [{ kind: "def_down", turns: 2, value: 0.18 }]
    },
    ultimate: {
      id: "cf_u",
      name: "\u6DF7\u6C8C\u5D29\u584C",
      desc: "\u51B2\u51FB\u6574\u5217(175%\u571F\u4F24)\u5E76\u524A\u51CF18\u6012\u6C14\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 1.75,
      pierceFront: true,
      rageDrain: 18,
      vfx: "boss_chaos_lotus"
    },
    exclusive: {
      cost: 1,
      subtitle: "\u8680\u7206",
      skill: { id: "cf_ex", name: "\u592A\u865A\u8680\u7206", desc: "\u6574\u5217\u51B2\u51FB\u3002", kind: "exclusive", target: "enemy_col", rageGain: 0, rageCost: 0, power: 1.4, pierceFront: true, vfx: "boss_chaos_lotus" }
    }
  }
};
var PLAYABLE_DEITY_IDS = Object.values(DEITIES).filter((d) => d.playable).map((d) => d.id);
var SUMMON_DEITY_IDS = PLAYABLE_DEITY_IDS.filter((id) => !Object.hasOwn(CHAMPIONS, id));
var skillDescriptions = /* @__PURE__ */ new Map();
function getSkillDescription(skill, skillLv = 1) {
  return scaledText(skillDescriptions.get(skill.id) ?? skill.desc, skill, getSkillMultiplier(skillLv));
}
for (const id of PLAYABLE_DEITY_IDS) {
  const deity = DEITIES[id];
  for (const skill of [deity.basic, deity.ultimate, deity.exclusive.skill]) {
    skillDescriptions.set(skill.id, skill.desc);
    skill.desc = getSkillDescription(skill);
  }
}
function getElementModifier(attacker, defender) {
  if (attacker === "thunder" || defender === "thunder") {
    return { mult: 1, label: "neutral" };
  }
  if (ELEMENT_INFO[attacker].beats === defender) {
    return { mult: 1.25, label: "advantage" };
  }
  if (ELEMENT_INFO[defender].beats === attacker) {
    return { mult: 0.85, label: "resist" };
  }
  return { mult: 1, label: "neutral" };
}

// src/engine/battleLinks.ts
function corePressure(id, atk, crit, critDmg, skillLv) {
  const { basic, ultimate, exclusive } = DEITIES[id];
  const peak = Math.max(ultimate.power, exclusive.skill.power);
  return atk * getSkillMultiplier(skillLv) * (1 + crit * (critDmg - 1)) * (0.45 * basic.power + 0.55 * peak) * (1 + Number(!!ultimate.ignoreShield) * 0.07);
}
var LINK = { bonus: 0.06, max: 3, threshold: 0.35, rescue: 0.18, healthy: 0.8, rage: 18 };
var DUEL = { bonus: 0.1, max: 4, price: 0.1, burst: 0.16 };
var RESERVE = { bonus: 0.08, max: 3 };
function statusFrame(target, events, kind, label = "", applied = false, pulse, hpAfter) {
  events.push({
    type: "status",
    targetUid: target.uid,
    kind,
    label,
    applied,
    pulse,
    hpAfter,
    statusesAfter: target.statuses.map((s) => ({ ...s })),
    creationStacksAfter: target.creationStacks
  });
}
function store(unit, kind, source, turns, limit, value) {
  let st = unit.statuses.find((s) => s.kind === kind);
  if (!st) {
    st = { kind, id: kind + "_" + unit.uid, sourceId: source.uid, stacks: 0, turns, value };
    unit.statuses.push(st);
  }
  st.turns = turns;
  if (st.stacks >= limit) return;
  st.stacks++;
  return st;
}
function nurture(allies, mother, events) {
  let core, best = 0;
  for (const a of allies) {
    if (a === mother) continue;
    if (a.statuses.some((s) => s.kind === "heartlink" && s.sourceId === mother.uid)) {
      core = a;
      break;
    }
    const score = corePressure(a.deityId, a.atk, a.crit, a.critDmg, a.skillLv);
    if (score > best) {
      best = score;
      core = a;
    }
  }
  if (!core) return;
  const mark = store(core, "heartlink", mother, 1, LINK.max, LINK.bonus);
  if (mark) statusFrame(
    core,
    events,
    "heartlink",
    mark.stacks === 1 ? "\u8865\u5929\u7ED3\u5951" : mark.stacks === LINK.max ? "\u7075\u5951\xB7\u5706\u6EE1" : "",
    true,
    { kind: "bind", sourceUid: mother.uid, level: mark.stacks }
  );
  return { core, grew: !!mark };
}
function bank(source, target, events) {
  if (!target.alive || !source.alive || target.team !== source.team) return;
  const st = store(target, "reserve", source, 3, RESERVE.max, RESERVE.bonus);
  if (!st) return;
  st.shares = [...st.shares ?? [], { sourceId: source.uid, amount: 1 }];
  statusFrame(target, events, "reserve", "\u84C4\u52BF\xB7" + st.stacks, true, { kind: "gather", sourceUid: source.uid, level: st.stacks });
}
function commitStroke(actor, kind, events) {
  if (kind === "basic") return;
  const reserve = actor.statuses.find((s) => s.kind === "reserve");
  if (reserve) {
    actor.statuses = actor.statuses.filter((s) => s !== reserve);
    statusFrame(actor, events, "reserve", "\u4E58\u52BF", false, { kind: "release", sourceUid: actor.uid, level: reserve.stacks });
  }
  const price = Math.max(1, Math.round(actor.maxHp * DUEL.price));
  const risk = kind === "ultimate" && actor.deityId === "sun_wukong" && actor.hp > price;
  if (risk) {
    actor.hp -= price;
    statusFrame(actor, events, "duel", "\u71C3\u547D \u2212" + price, false, { kind: "vow", sourceUid: actor.uid, level: 1 }, actor.hp);
  }
  return { reserve, risk };
}
function creditControl(unit, count2 = 1) {
  if (unit && count2 > 0) unit.statsControl = (unit.statsControl ?? 0) + count2;
}
function absorb(state, shield, amount) {
  if (!amount || !shield.shares) return;
  let left = amount;
  const keep = [];
  for (const slice of shield.shares) {
    const spent = Math.min(left, slice.amount);
    if (spent) {
      const giver = state.units.find((u) => u.uid === slice.sourceId);
      if (giver) giver.statsGuarded = (giver.statsGuarded ?? 0) + spent;
      left -= spent;
    }
    if (slice.amount > spent) keep.push({ sourceId: slice.sourceId, amount: slice.amount - spent });
  }
  shield.shares = keep;
}
function creditBoost(state, boosts, raw, hp, shield, breaker, dealt) {
  const mult = boosts.reduce((m, b) => m * b.factor, 1);
  const plain = Math.max(1, Math.round(raw / mult));
  const hit = Math.round(plain * breaker);
  const through = shield === 0 ? plain : shield >= hit ? 0 : Math.max(1, Math.round(plain * (1 - shield / hit)));
  let diff = dealt - Math.min(hp, through) - Math.min(shield, hit);
  let total = boosts.reduce((n, b) => n + b.factor - 1, 0);
  for (const b of boosts) {
    if (diff <= 0 || total <= 0) break;
    const earned = Math.min(diff, Math.round(diff * (b.factor - 1) / total));
    const ally = state.units.find((u) => u.uid === b.sourceId);
    if (ally) ally.statsAssist = (ally.statsAssist ?? 0) + earned;
    diff -= earned;
    total -= b.factor - 1;
  }
}

// src/data/apotheosis.ts
function path(title, gift, ordeal, rank = "prism") {
  return { title, gift, ordeal, rank };
}
var ASCENSIONS = {
  sun_wukong: path("\u6597\u6218\u80DC\u4F5B", "\u71C3\u547D\u53E0\u75D5\uFF0C\u4E09\u68D2\u8FFD\u51FB", "\u8E0F\u788E\u51CC\u9704", "legend"),
  yang_jian: path("\u4E8C\u90CE\u663E\u5723", "\u7A7F\u7532\u730E\u6740\uFF0C\u4E13\u7834\u62A4\u76FE", "\u5929\u773C\u7167\u9B54", "legend"),
  nezha: path("\u83B2\u534E\u6CD5\u8EAB", "\u514D\u75AB\u707C\u70E7\uFF0C\u66B4\u51FB\u52A0\u901F", "\u83B2\u706B\u711A\u6D77", "legend"),
  pangu: path("\u4E07\u8C61\u4E4B\u7956", "\u5F00\u5929\u5DE8\u76FE\uFF0C\u6301\u76FE\u6297\u63A7", "\u6E05\u6D4A\u521D\u5206", "origin"),
  nuwa: path("\u5927\u5730\u4E4B\u6BCD", "\u7075\u5951\u62A4\u4E3B\uFF0C\u9020\u5316\u7EED\u547D", "\u4E94\u8272\u8865\u5929", "origin"),
  fuxi: path("\u592A\u660A\u5929\u7687", "\u516B\u5366\u62A4\u9635\uFF0C\u535C\u7B97\u7834\u7EFD", "\u6CB3\u56FE\u9006\u547D", "origin"),
  laojun: path("\u5927\u9053\u5929\u5C0A", "\u9996\u724C\u589E\u5A01\uFF0C\u514D\u75AB\u5C01\u6CD5", "\u7089\u70BC\u771F\u94C5", "origin"),
  yuanshi: path("\u4E07\u7081\u4E4B\u5B97", "\u5168\u519B\u805A\u6012\uFF0C\u96F7\u8361\u589E\u76CA", "\u7389\u865A\u5288\u6697", "origin"),
  tongtian: path("\u4E07\u4ED9\u4E4B\u4E3B", "\u53E0\u5370\u5F15\u7206\uFF0C\u5251\u4F24\u7A7F\u9632", "\u4E07\u4ED9\u5F52\u9635", "origin"),
  xingtian: path("\u4E0D\u706D\u6218\u9B42", "\u6108\u4F24\u6108\u52C7\uFF0C\u6325\u621A\u8FD8\u51FB", "\u5E38\u7F8A\u65AD\u5CB3"),
  hou_yi: path("\u843D\u65E5\u795E\u541B", "\u540E\u6392\u795E\u5C04\uFF0C\u4E09\u7BAD\u8D2F\u65E5", "\u4E5D\u65E5\u5F53\u7A7A"),
  baize: path("\u4E07\u5996\u56FE\u4E3B", "\u770B\u7834\u547D\u95E8\uFF0C\u5168\u519B\u4E58\u9699", "\u767E\u5996\u591C\u884C"),
  yunxiao: path("\u4E5D\u66F2\u6CB3\u4E3B", "\u524A\u6012\u5C01\u4ED9\uFF0C\u91D1\u6597\u62A4\u5F31", "\u9EC4\u6CB3\u5012\u60AC"),
  hong_haier: path("\u5584\u8D22\u7AE5\u5B50", "\u904D\u5730\u771F\u706B\uFF0C\u4F59\u70EC\u56DE\u6012", "\u5FC3\u706B\u5316\u83B2"),
  tieshan: path("\u592A\u9634\u98CE\u540E", "\u9634\u98CE\u6EDE\u654C\uFF0C\u593A\u53D6\u5148\u673A", "\u82AD\u8549\u6B62\u7130"),
  zhao_gongming: path("\u7384\u575B\u6B66\u795E", "\u8FDE\u6218\u805A\u8D22\uFF0C\u5168\u519B\u589E\u653B", "\u56DB\u6D77\u5B9A\u6CE2"),
  guanyin: path("\u767D\u8863\u5927\u58EB", "\u4F59\u7597\u6210\u76FE\uFF0C\u51C0\u5316\u56DE\u6012", "\u5357\u6D77\u6E21\u5384"),
  niu_mowang: path("\u5927\u529B\u767D\u725B", "\u6DF7\u94C1\u7834\u9635\uFF0C\u6A2A\u626B\u524D\u6392", "\u5E73\u5929\u8986\u5CB3"),
  wen_zhong: path("\u4E5D\u5929\u96F7\u7956", "\u53CC\u97AD\u5F15\u7535\uFF0C\u96F7\u90E8\u9F50\u653B", "\u4E5D\u5929\u5E94\u5143"),
  tang_sanzang: path("\u65C3\u6A80\u529F\u5FB7\u4F5B", "\u6E05\u5FC3\u62A4\u4F17\uFF0C\u7D27\u7B8D\u6B62\u6218", "\u897F\u884C\u95EE\u5FC3"),
  ao_bing: path("\u534E\u76D6\u661F\u541B", "\u9F99\u9CDE\u62A4\u5217\uFF0C\u5BD2\u6F6E\u5E03\u96E8", "\u6D77\u773C\u64CE\u5929", "gold"),
  jiang_ziya: path("\u592A\u516C\u671B", "\u9E23\u65D7\u62A2\u5148\uFF0C\u51FA\u724C\u805A\u6012", "\u5C90\u5C71\u70B9\u5C06", "gold"),
  leizhenzi: path("\u98CE\u96F7\u5929\u7FFC", "\u7535\u5F27\u4F20\u5BFC\uFF0C\u9047\u6C34\u8FDE\u96F7", "\u98CE\u96F7\u7834\u5173", "gold"),
  shen_gongbao: path("\u5317\u6D77\u9547\u6C34", "\u7559\u6B65\u51CF\u653B\uFF0C\u6270\u4E71\u51FA\u624B", "\u5317\u6D77\u6C89\u52AB", "gold"),
  zhu_bajie: path("\u51C0\u575B\u4F7F\u8005", "\u524D\u6392\u53CD\u9707\uFF0C\u84C4\u6012\u7B51\u5824", "\u5929\u6CB3\u5012\u5377", "gold"),
  sha_wujing: path("\u91D1\u8EAB\u7F57\u6C49", "\u9010\u8F6E\u51C0\u8EAB\uFF0C\u51DD\u76FE\u62A4\u9635", "\u6D41\u6C99\u6E21\u9B42", "gold")
};
function deityAspect(id, awakened = false) {
  const d = DEITIES[id];
  const v = awakened && ASCENSIONS[id];
  if (!v) {
    const info = RARITY_INFO[d.rarity];
    return { title: d.title, artId: d.artId, rarity: d.rarity, tier: info.name, color: info.color, finish: "standard" };
  }
  const glow = { title: v.title, artId: d.artId + "_awakened" };
  if (v.rank === "gold") return { ...glow, rarity: 3, tier: "\u795E\u54C1", color: RARITY_INFO[3].color, finish: "gilt" };
  if (v.rank === "origin") return { ...glow, rarity: 4, tier: "\u592A\u521D", color: "#ff8269", finish: "primordial" };
  return { ...glow, rarity: 4, tier: "\u5929\u66DC", color: "#8ef4e6", finish: "iridescent" };
}

// src/data/scrolls.ts
function describeFormation(key, fortify = 0, enemy = false) {
  const pct = (base, cap = Infinity) => Math.round(Math.min(cap, base * (1 + fortify)) * 100) / 100 + "%";
  const duration = fortify > 0 ? 4 : 3;
  switch (key) {
    case "zhuxian_sword_array":
      return {
        duration,
        desc: `\u4ED9\u6CD5\u4F18\u5148\u62C5\u4EFB\u9635\u773C\u3002\u5168\u961F\u589E\u653B${pct(14)}\uFF0C\u9635\u773C\u589E\u653B${pct(24)}\u3001\u66B4\u51FB\u7387\u63D0\u9AD8${pct(20)}${enemy ? "" : "\uFF0C\u66B4\u51FB\u65F6\u8FFD\u52A0\u5251\u6C14"}\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5168\u961F\u653B\u51FB\u63D0\u9AD8${pct(14)}\u3002`,
        anchorBonusDesc: `\u653B\u51FB\u52A0\u6210\u5347\u81F3${pct(24)}\uFF0C\u66B4\u51FB\u7387\u63D0\u9AD8${pct(20)}\u3002${enemy ? "" : "\u66B4\u51FB\u65F6\u8FFD\u52A0\u4E00\u6B2145%\u653B\u51FB\u529B\u7684\u5251\u6C14\u3002"}`,
        backlashDesc: "\u5168\u961F\u707C\u70E7\uFF0C\u9632\u5FA1\u964D\u4F4E22%\uFF0C\u6301\u7EED2\u8F6E\u3002"
      };
    case "bagua_iron_array":
      return {
        duration,
        desc: `\u4F18\u5148\u4EE5\u6B66\u9053\u524D\u6392\u4E3A\u9635\u773C\u3002\u524D\u6392\u51CF\u4F24${pct(16, 35)}\uFF0C\u4F4D\u4E8E\u524D\u6392\u7684\u9635\u773C\u51CF\u4F24${pct(22, 35)}\u3002${enemy ? "" : "\u5E03\u9635\u65F6\u9635\u773C\u83B7\u5F97\u5632\u8BBD\u548C\u8346\u68D8\u3002"}\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u524D\u6392\u51CF\u4F24${pct(16, 35)}\u3002`,
        anchorBonusDesc: `\u4F4D\u4E8E\u524D\u6392\u65F6\u51CF\u4F24\u5347\u81F3${pct(22, 35)}\u3002${enemy ? "" : "\u5E03\u9635\u65F6\u83B7\u5F972\u8F6E\u5632\u8BBD\u548C30%\u8346\u68D8\u53CD\u4F24\u3002"}`,
        backlashDesc: "\u5B58\u6D3B\u7684\u9635\u773C\u7729\u6655\uFF0C\u5168\u961F\u83B7\u5F9724%\u7834\u7EFD\uFF0C\u6301\u7EED1\u8F6E\u3002\u9996\u9886\u7729\u6655\u8F6C\u4E3A\u964D\u653B\u548C\u7834\u7532\u3002"
      };
    case "liangyi_dust_array":
      return {
        duration,
        desc: `\u7384\u9053\u4F18\u5148\u62C5\u4EFB\u9635\u773C\u3002\u5168\u961F\u51CF\u4F24${pct(14, 35)}${enemy ? "" : "\uFF0C\u81EA\u4E0B\u8F6E\u5F00\u59CB\u53E0\u76FE"}\u3002\u9635\u773C\u51CF\u4F24${pct(22, 35)}\uFF0C\u8F6E\u672B\u56DE\u590D12%\u751F\u547D\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5168\u961F\u51CF\u4F24${pct(14, 35)}\u3002` + (enemy ? "" : `\u81EA\u4E0B\u8F6E\u8D77\u6BCF\u8F6E\u5F00\u59CB\u65F6\u83B7\u5F97\u5404\u81EA\u751F\u547D\u4E0A\u9650${pct(10)}\u7684\u62A4\u76FE\u3002`),
        anchorBonusDesc: `\u51CF\u4F24\u5347\u81F3${pct(22, 35)}\uFF0C\u8F6E\u672B\u56DE\u590D12%\u751F\u547D\u3002`,
        backlashDesc: "\u6E05\u7A7A\u672C\u65B9\u62A4\u76FE\uFF0C\u5168\u961F\u653B\u51FB\u964D\u4F4E18%\uFF0C\u6301\u7EED2\u8F6E\u3002"
      };
    case "wuxing_creation_array":
      return {
        duration,
        desc: `\u4EE5\u9762\u677F\u653B\u51FB\u6700\u9AD8\u8005\u4E3A\u9635\u773C\u3002\u5168\u961F\u589E\u653B${pct(8)}\uFF0C\u5143\u7D20\u53CD\u5E94\u589E\u5E45${pct(45)}\uFF0C\u89E6\u53D1\u65F6\u5168\u961F\u56DE\u6012\u3002\u9635\u773C\u52A0\u6210\u7FFB\u500D\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5168\u961F\u653B\u51FB\u63D0\u9AD8${pct(8)}\uFF0C\u5143\u7D20\u53CD\u5E94\u589E\u5E45${pct(45)}\u3002\u6BCF\u6B21\u89E6\u53D1\u65F6\uFF0C\u5168\u961F\u56DE\u590D8\u70B9\u6012\u6C14\u3002`,
        anchorBonusDesc: `\u653B\u51FB\u52A0\u6210\u5347\u81F3${pct(16)}\uFF0C\u5143\u7D20\u53CD\u5E94\u589E\u5E45\u5347\u81F3${pct(90)}\uFF0C\u6BCF\u6B21\u884C\u52A8\u989D\u5916\u56DE\u590D15\u70B9\u6012\u6C14\u3002`,
        backlashDesc: (enemy ? "" : "\u4E0B\u8F6E\u5C11\u5F971\u70B9\u7075\u529B\u3002") + "\u5168\u961F\u901F\u5EA6\u964D\u4F4E20%\uFF0C\u6301\u7EED2\u8F6E\u3002"
      };
    case "jiuqu_yellow_array":
      return {
        duration,
        desc: `\u4ED9\u6CD5\u4F18\u5148\u62C5\u4EFB\u9635\u773C\u3002\u524A\u51CF\u5BF9\u65B9${pct(16, 28)}\u653B\u51FB\u548C${pct(14, 30)}\u901F\u5EA6\uFF0C\u8F6E\u672B\u518D\u524A\u51CF12\u70B9\u6012\u6C14\u3002\u9635\u773C\u547D\u4E2D\u4E3B\u76EE\u6807\u65F6\u989D\u5916\u524A\u6012\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5BF9\u65B9\u5168\u4F53\u653B\u51FB\u964D\u4F4E${pct(16, 28)}\uFF0C\u901F\u5EA6\u964D\u4F4E${pct(14, 30)}\uFF0C\u8F6E\u672B\u5931\u53BB12\u70B9\u6012\u6C14\u3002`,
        anchorBonusDesc: "\u547D\u4E2D\u4E3B\u76EE\u6807\u65F6\u524A\u51CF18\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E\u517616%\u653B\u51FB\u81F3\u8F6E\u672B\uFF0C\u81EA\u8EAB\u56DE\u590D12\u70B9\u6012\u6C14\u3002",
        backlashDesc: "\u672C\u65B9\u5168\u961F\u5404\u5931\u53BB25\u70B9\u6012\u6C14\u3002"
      };
  }
}
function arrayCard(effectKey, preferredPath, propId) {
  const { desc, ...detail } = describeFormation(effectKey);
  return { propId, desc, arraySpec: { propId, preferredPath, effectKey, ...detail } };
}
function describeGuardian(key, boost = 0) {
  const pct = (base, cap = Infinity) => Math.round(Math.min(cap, base * (1 + boost)) * 100) / 100 + "%";
  switch (key) {
    case "jin_guang_shield": {
      const triggerDesc = "\u654C\u65B9\u65BD\u653E\u6574\u6392\u3001\u7EB5\u5217\u6216\u5168\u4F53\u8303\u56F4\u6280\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u5168\u961F\u5404\u83B7\u751F\u547D\u4E0A\u9650${pct(22)}\u7684\u62A4\u76FE\uFF0C\u53CD\u9707\u65BD\u6CD5\u8005\uFF0C\u9020\u6210\u5176\u9762\u677F\u653B\u51FB\u529B${pct(55)}\u7684\u771F\u5B9E\u4F24\u5BB3\u3002` + (boost ? "\u5168\u961F\u5404\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u56DE\u590D10\u70B9\u6012\u6C14\u3002" : "");
      return {
        triggerDesc,
        effectDesc,
        desc: triggerDesc + effectDesc,
        shortTag: "\u654C\u7FA4\u653B\u89E6\u53D1 \xB7 \u91D1\u5149\u62A4\u76FE\u53CD\u9707",
        bossFallbackDesc: "\u5BF9\u9996\u9886\u540C\u6837\u751F\u6548\u3002"
      };
    }
    case "ding_hai_counter": {
      const effectDesc = "\u6253\u65AD\u666E\u901A\u654C\u4EBA\u7684\u672C\u6B21\u7EDD\u6280\uFF0C\u5DF2\u6D88\u8017\u7684\u6012\u6C14\u4E0D\u8FD4\u8FD8\u3002" + (boost ? "\u6253\u65AD\u6210\u529F\u65F6\uFF0C\u5168\u961F\u5404\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u56DE\u590D12\u70B9\u6012\u6C14\u3002" : "");
      const bossFallbackDesc = `\u9996\u9886\u514D\u75AB\u6253\u65AD\uFF0C\u6539\u4E3A\u964D\u4F4E\u672C\u6B21\u7EDD\u6280\u76F4\u63A5\u4F24\u5BB3${pct(38, 55)}\uFF0C\u4F7F\u5176\u9632\u5FA1\u964D\u4F4E25%\uFF0C\u6301\u7EED2\u8F6E\u3002`;
      return {
        triggerDesc: "\u654C\u65B9\u65BD\u653E\u7EDD\u6280\u65F6\u89E6\u53D1\u3002",
        effectDesc,
        bossFallbackDesc,
        desc: effectDesc + bossFallbackDesc,
        shortTag: "\u6253\u65AD\u7EDD\u6280 \xB7 \u524A\u5F31\u9996\u9886"
      };
    }
    case "qimen_intercept": {
      const triggerDesc = "\u654C\u65B9\u5355\u4F53\u653B\u51FB\u7784\u51C6\u540E\u6392\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u5F53\u524D\u751F\u547D\u503C\u6700\u9AD8\u7684\u524D\u6392\u795E\u5C06\u627F\u53D7\u653B\u51FB\uFF0C\u672C\u6B21\u51CF\u4F2425%\uFF0C\u5E76\u4EE5\u81EA\u8EAB${pct(85)}\u653B\u51FB\u529B\u53CD\u51FB\u3002` + (boost ? "\u82E5\u654C\u4EBA\u4ECD\u53EF\u884C\u52A8\uFF0C\u5168\u961F\u5404\u56DE\u590D10\u70B9\u6012\u6C14\u3002" : "");
      const bossFallbackDesc = `\u5BF9\u9996\u9886\u540C\u6837\u751F\u6548\u3002\u524D\u6392\u65E0\u4EBA\u65F6\uFF0C\u540E\u6392\u5404\u83B7\u751F\u547D\u4E0A\u9650${pct(28)}\u7684\u62A4\u76FE\u3002`;
      return {
        triggerDesc,
        effectDesc,
        bossFallbackDesc,
        shortTag: "\u654C\u5207\u540E\u89E6\u53D1 \xB7 \u5F3A\u8F6C\u524D\u6392\u53CD\u51FB",
        desc: triggerDesc + effectDesc + bossFallbackDesc
      };
    }
    case "qingxin_mirror": {
      const effectDesc = `\u62B5\u6321\u654C\u65B9\u5373\u5C06\u65BD\u52A0\u76841\u4E2A\u51CF\u76CA\uFF0C\u6E05\u9664\u5168\u961F\u5DF2\u6709\u7684\u51CF\u76CA\uFF0C\u5168\u961F\u56DE\u590D${Math.round(15 * (1 + boost))}\u70B9\u6012\u6C14\u3002` + (boost ? "\u5168\u961F\u5404\u6062\u590D\u81EA\u8EAB\u751F\u547D\u4E0A\u9650\u76848%\u3002" : "");
      return {
        triggerDesc: "\u654C\u65B9\u5BF9\u5DF1\u65B9\u65BD\u52A0\u51CF\u76CA\u65F6\u89E6\u53D1\u3002",
        effectDesc,
        desc: effectDesc,
        shortTag: "\u62B5\u6321\u51CF\u76CA \xB7 \u51C0\u5316\u56DE\u6012",
        bossFallbackDesc: "\u80FD\u62B5\u6321\u9996\u9886\u6280\u80FD\u65BD\u52A0\u7684\u9996\u4E2A\u51CF\u76CA\u3002\u540E\u7EED\u51CF\u76CA\u4ECD\u4F1A\u751F\u6548\uFF0C\u4E0D\u89E3\u9664\u9635\u6CD5\u538B\u5236\u3002"
      };
    }
    case "tishen_straw_doll": {
      const triggerDesc = "\u4EFB\u4E00\u5DF1\u65B9\u795E\u5C06\u53D7\u5230\u81F4\u547D\u4F24\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u6062\u590D\u81F3${pct(28, 45)}\u751F\u547D\uFF0C\u6E05\u9664\u51CF\u76CA\u5E76\u83B7\u5F97\u751F\u547D\u4E0A\u9650${pct(22)}\u7684\u62A4\u76FE\u3002` + (boost ? "\u83B7\u6551\u8005\u56DE\u590D15\u70B9\u6012\u6C14\u3002" : "");
      return {
        triggerDesc,
        effectDesc,
        desc: triggerDesc + effectDesc,
        shortTag: `\u514D\u6B7B \xB7 \u4FDD\u7559${pct(28, 45)}\u751F\u547D`,
        bossFallbackDesc: "\u80FD\u62B5\u6321\u9996\u9886\u7684\u81F4\u547D\u4E00\u51FB\u3002\u82E5\u4E3A\u8FDE\u51FB\uFF0C\u540E\u7EED\u653B\u51FB\u4ECD\u4F1A\u751F\u6548\u3002"
      };
    }
  }
}
function guardianCard(effectKey, trigger) {
  const { desc, shortTag, ...detail } = describeGuardian(effectKey);
  return { desc, shortTag, guardianSpec: { trigger, effectKey, ...detail } };
}
var SECRET_SCROLLS = {
  // ---------------------------------------------------------------------------
  // 8 张通用神通 (art)
  // ---------------------------------------------------------------------------
  art_spirit_breath: {
    id: "art_spirit_breath",
    name: "\u8C03\u606F\u805A\u7075",
    category: "art",
    cost: 0,
    reusable: false,
    unlockSource: "starter",
    artId: "art_spirit_breath",
    shortTag: "+2\u7075\u529B \xB7 \u62BD1\u724C",
    desc: "\u5410\u7EB3\u7075\u6C14\uFF0C\u7ACB\u5373\u83B7\u5F972\u70B9\u7075\u529B\u5E76\u62BD1\u5F20\u724C\u3002\u672C\u573A\u53EA\u80FD\u4F7F\u75281\u6B21\u3002",
    artEffect: {
      kind: "spirit_draw",
      target: "self",
      value: 2,
      secondaryValue: 1,
      vfx: "guanyin_dew"
    }
  },
  art_shift_formation: {
    id: "art_shift_formation",
    name: "\u79FB\u5F62\u6362\u5F71",
    category: "art",
    cost: 1,
    reusable: true,
    unlockSource: "starter",
    artId: "art_shift_formation",
    shortTag: "\u6362\u4F4D\u62A4\u76FE \xB7 \u53EF\u5FAA\u73AF",
    desc: "\u6839\u636E\u654C\u65B9\u610F\u56FE\u81EA\u52A8\u9009\u4E24\u683C\u6362\u4F4D\u6216\u79FB\u5165\u7A7A\u4F4D\u3002\u79FB\u52A8\u8005\u5404\u83B7\u751F\u547D\u4E0A\u965016%\u7684\u62A4\u76FE\u3002\u9501\u5B9A\u4F4D\u7F6E\u7684\u653B\u51FB\u53EF\u907F\u5F00\uFF0C\u9501\u5B9A\u795E\u5C06\u7684\u653B\u51FB\u4ECD\u4F1A\u8FFD\u8E2A\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
    artEffect: {
      kind: "swap_protect",
      target: "ally_single",
      value: 0.16,
      vfx: "jade_wind"
    }
  },
  art_aegis_bell: {
    id: "art_aegis_bell",
    name: "\u7384\u5149\u62A4\u4F53\u5492",
    category: "art",
    cost: 1,
    reusable: false,
    unlockSource: "stage:1-2",
    artId: "art_aegis_bell",
    shortTag: "\u5168\u961F\u62A4\u76FE \xB7 \u524D\u6392\u51CF\u4F24",
    desc: "\u7384\u5149\u91D1\u949F\u62A4\u4F51\u5168\u961F\uFF0C\u5404\u83B7\u751F\u547D\u4E0A\u965018%\u7684\u62A4\u76FE\uFF0C\u524D\u6392\u989D\u5916\u51CF\u4F2416%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    artEffect: {
      kind: "team_shield",
      target: "all_allies",
      value: 0.18,
      secondaryValue: 0.16,
      vfx: "golden_bell"
    }
  },
  art_golden_elixir: {
    id: "art_golden_elixir",
    name: "\u4E5D\u8F6C\u8FD8\u9B42\u4E39",
    category: "art",
    cost: 2,
    reusable: false,
    unlockSource: "stage:1-3",
    artId: "art_golden_elixir",
    shortTag: "\u9AD8\u989D\u7597\u4F24 \xB7 \u51C02\u51CF\u76CA",
    desc: "\u751F\u547D\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u6062\u590D34%\u751F\u547D\uFF0C\u5176\u4F59\u961F\u53CB\u5404\u6062\u590D16%\u3002\u6BCF\u4EBA\u51C0\u5316\u81F3\u591A2\u4E2A\u51CF\u76CA\u3002",
    artEffect: {
      kind: "heal_cleanse",
      target: "all_allies",
      value: 0.34,
      secondaryValue: 0.16,
      vfx: "guanyin_dew"
    }
  },
  art_break_array: {
    id: "art_break_array",
    name: "\u7834\u9635\u7384\u5149\u9525",
    category: "art",
    cost: 2,
    reusable: false,
    unlockSource: "stage:2-3",
    artId: "art_break_array",
    shortTag: "\u53CC\u500D\u7834\u76FE \xB7 \u5F3A\u7834\u654C\u9635",
    desc: "\u7834\u6CD5\u7384\u5149\u76F4\u51FB\u654C\u65B9\u9635\u773C\u3002\u82E5\u65E0\u9635\u773C\uFF0C\u4F18\u5148\u653B\u51FB\u8F85\u52A9\u6216\u9996\u9886\u3002\u9020\u6210\u5168\u961F\u5E73\u5747\u653B\u51FB\u529B155%\u7684\u91D1\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3\u7FFB\u500D\uFF0C\u7834\u9635\u5E76\u89E6\u53D1\u53CD\u566C\u3002",
    artEffect: {
      kind: "break_array_strike",
      target: "any_enemy",
      value: 1.55,
      secondaryValue: 2,
      vfx: "yangjian_eye"
    }
  },
  art_battle_drum: {
    id: "art_battle_drum",
    name: "\u5929\u9F13\u50AC\u5F81",
    category: "art",
    cost: 2,
    reusable: false,
    unlockSource: "stage:3-2",
    artId: "art_battle_drum",
    shortTag: "\u5168\u961F+25\u6012 \xB7 \u653B+20%",
    desc: "\u64C2\u54CD\u5914\u725B\u6218\u9F13\uFF0C\u5168\u961F\u7ACB\u5373\u56DE\u590D25\u70B9\u6012\u6C14\uFF0C\u653B\u51FB\u63D0\u9AD820%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    artEffect: {
      kind: "rage_surge",
      target: "all_allies",
      value: 25,
      secondaryValue: 0.2,
      vfx: "thunder_judgment"
    }
  },
  art_weak_curse: {
    id: "art_weak_curse",
    name: "\u843D\u9B42\u5492",
    category: "art",
    cost: 1,
    reusable: false,
    unlockSource: "stage:4-2",
    artId: "art_weak_curse",
    shortTag: "\u654C\u5168\u4F53\u964D\u653B \xB7 \u7834\u75322\u8F6E",
    desc: "\u843D\u9B42\u5492\u52A8\u6447\u4E09\u9B42\u4E03\u9B44\uFF0C\u4F7F\u5168\u4F53\u654C\u4EBA\u653B\u51FB\u964D\u4F4E22%\u3001\u9632\u5FA1\u964D\u4F4E20%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    artEffect: {
      kind: "weaken_curse",
      target: "all_enemies",
      value: 0.22,
      secondaryValue: 0.2,
      vfx: "shiji_petrify"
    }
  },
  art_divine_focus: {
    id: "art_divine_focus",
    name: "\u5175\u4E3B\u52A0\u6301",
    category: "art",
    cost: 1,
    reusable: true,
    unlockSource: "stage:5-3",
    artId: "art_divine_focus",
    shortTag: "\u66B4\u51FB+35% \xB7 \u653B\u51FB+25%",
    desc: "\u501F\u5175\u4E3B\u771F\u610F\u52A0\u6301\u9762\u677F\u653B\u51FB\u6700\u9AD8\u7684\u795E\u5C06\uFF0C\u66B4\u51FB\u7387\u63D0\u9AD835%\uFF0C\u653B\u51FB\u63D0\u9AD825%\uFF0C\u6301\u7EED2\u8F6E\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
    artEffect: {
      kind: "focus_buff",
      target: "ally_single",
      value: 0.35,
      secondaryValue: 0.25,
      vfx: "yuanshi_banner"
    }
  },
  // ---------------------------------------------------------------------------
  // 5 张阵法卡 (array)
  // ---------------------------------------------------------------------------
  array_zhuxian: {
    id: "array_zhuxian",
    name: "\u8BDB\u4ED9\u5251\u9635",
    category: "array",
    cost: 2,
    reusable: false,
    unlockSource: "starter",
    artId: "array_zhuxian",
    shortTag: "\u4ED9\u6CD5\u9635\u773C \xB7 \u5251\u6C14\u8FFD\u51FB",
    ...arrayCard("zhuxian_sword_array", "immortal", "prop_array_sword")
  },
  array_bagua: {
    id: "array_bagua",
    name: "\u516B\u5366\u7384\u7532\u9635",
    category: "array",
    cost: 2,
    reusable: false,
    unlockSource: "starter",
    artId: "array_bagua",
    shortTag: "\u6B66\u9053\u524D\u6392\u9635\u773C \xB7 \u683C\u6321\u53CD\u4F24",
    ...arrayCard("bagua_iron_array", "martial", "prop_array_bagua")
  },
  array_liangyi: {
    id: "array_liangyi",
    name: "\u4E24\u4EEA\u5FAE\u5C18\u9635",
    category: "array",
    cost: 2,
    reusable: false,
    unlockSource: "stage:3-1",
    artId: "array_liangyi",
    shortTag: "\u7384\u9053\u9635\u773C \xB7 \u76FE\u5FA1\u56DE\u6625",
    ...arrayCard("liangyi_dust_array", "mystic", "prop_array_liangyi")
  },
  array_wuxing: {
    id: "array_wuxing",
    name: "\u4E94\u884C\u9020\u5316\u9635",
    category: "array",
    cost: 2,
    reusable: false,
    unlockSource: "stage:3-3",
    artId: "array_wuxing",
    shortTag: "\u653B\u51FB\u6700\u9AD8\u8005 \xB7 \u4E94\u884C\u8FDE\u643A",
    ...arrayCard("wuxing_creation_array", "any", "prop_array_five_elem")
  },
  array_jiuqu: {
    id: "array_jiuqu",
    name: "\u4E5D\u66F2\u9EC4\u6CB3\u9635",
    category: "array",
    cost: 3,
    reusable: false,
    unlockSource: "endless:1",
    artId: "array_jiuqu",
    shortTag: "\u4ED9\u6CD5\u9635\u773C \xB7 \u524A\u6012\u538B\u5236",
    ...arrayCard("jiuqu_yellow_array", "immortal", "prop_array_jiuqu")
  },
  // ---------------------------------------------------------------------------
  // 5 张护法卡 (guardian)
  // ---------------------------------------------------------------------------
  guard_jinguang: {
    id: "guard_jinguang",
    name: "\u91D1\u5149\u62A4\u4F53\u7B26",
    category: "guardian",
    cost: 1,
    reusable: false,
    unlockSource: "starter",
    artId: "guard_jinguang",
    ...guardianCard("jin_guang_shield", "on_enemy_aoe")
  },
  guard_dinghai: {
    id: "guard_dinghai",
    name: "\u5B9A\u6D77\u9547\u9B42\u5370",
    category: "guardian",
    cost: 2,
    reusable: false,
    unlockSource: "starter",
    artId: "guard_dinghai",
    ...guardianCard("ding_hai_counter", "on_enemy_ult")
  },
  guard_qimen: {
    id: "guard_qimen",
    name: "\u5947\u95E8\u622A\u5F71\u9635",
    category: "guardian",
    cost: 1,
    reusable: false,
    unlockSource: "stage:2-1",
    artId: "guard_qimen",
    ...guardianCard("qimen_intercept", "on_backline_hit")
  },
  guard_qingxin: {
    id: "guard_qingxin",
    name: "\u6E05\u5FC3\u7389\u955C\u8BC0",
    category: "guardian",
    cost: 1,
    reusable: false,
    unlockSource: "stage:4-1",
    artId: "guard_qingxin",
    ...guardianCard("qingxin_mirror", "on_enemy_debuff")
  },
  guard_tishen: {
    id: "guard_tishen",
    name: "\u66FF\u8EAB\u8349\u4EBA\u8BC0",
    category: "guardian",
    cost: 2,
    reusable: false,
    unlockSource: "stage:4-3",
    artId: "guard_tishen",
    ...guardianCard("tishen_straw_doll", "on_fatal_hit")
  }
};
var ALL_SCROLL_IDS = Object.keys(SECRET_SCROLLS);
var STARTER_SCROLL_IDS = [
  "art_spirit_breath",
  "art_shift_formation",
  "array_zhuxian",
  "array_bagua",
  "guard_jinguang",
  "guard_dinghai"
];

// src/engine/limits.ts
var MAX_HEROES = 6;
var MAX_RELICS = 4;
var MAX_SCROLLS = 4;
var MAX_DECK = MAX_HEROES + MAX_RELICS + MAX_SCROLLS;
var ROUND_LIMIT = 25;

// src/data/packs.ts
function duplicateGrowth(shards, essence = 0) {
  return shards * 5 + essence;
}
var PACK_TIERS = {
  bronze: {
    id: "bronze",
    name: "\u7384\u9E64\u7075\u5377",
    subtitle: "\u5185\u542B 3 \u5F20\u795E\u5C06",
    costJade: 100,
    cardsPerPack: 3,
    artKey: "pack_bronze",
    weights: [0, 0, 82, 17, 1]
  },
  epic: {
    id: "epic",
    name: "\u7D2B\u9704\u4ED9\u5377",
    subtitle: "4 \u5F20 \xB7 \u5FC5\u6709\u795E\u54C1\u4EE5\u4E0A",
    costJade: 200,
    cardsPerPack: 4,
    artKey: "pack_epic",
    weights: [0, 0, 64, 33, 3],
    guaranteeMinRarity: 3
  },
  primordial: {
    id: "primordial",
    name: "\u6D2A\u8352\u5723\u5377",
    subtitle: "5 \u5F20 \xB7 \u5FC5\u6709\u795E\u54C1\u4EE5\u4E0A",
    costJade: 420,
    cardsPerPack: 5,
    artKey: "pack_primordial",
    weights: [0, 0, 46, 48, 6],
    guaranteeMinRarity: 3
  }
};
var POOL_BY_RARITY = { 0: [], 1: [], 2: [], 3: [], 4: [] };
for (const id of SUMMON_DEITY_IDS) {
  POOL_BY_RARITY[DEITIES[id].rarity].push(id);
}
var HERO_PITY = { gold: 5, red: 35 };
function rollPackCards(tierId, pityEpic, pityLegend, ownedIds, rng2 = Math.random) {
  const tier = PACK_TIERS[tierId];
  const pulls = [];
  let pE = pityEpic;
  let pL = pityLegend;
  let maxRarInPack = 0;
  for (let i = 0; i < tier.cardsPerPack; i++) {
    pE += 1;
    pL += 1;
    let roll = rng2() * 100;
    let rar = 4;
    for (let r = 2; r <= 4; r++) {
      roll -= tier.weights[r];
      if (roll < 0) {
        rar = r;
        break;
      }
    }
    if (i === tier.cardsPerPack - 1 && tier.guaranteeMinRarity && maxRarInPack < tier.guaranteeMinRarity)
      rar = Math.max(rar, tier.guaranteeMinRarity);
    if (pL >= HERO_PITY.red) rar = 4;
    else if (pE >= HERO_PITY.gold && rar < 3) rar = 3;
    if (rar >= 3) pE = 0;
    if (rar === 4) pL = 0;
    if (rar > maxRarInPack) maxRarInPack = rar;
    const pool = POOL_BY_RARITY[rar];
    const unowned = pool.filter((id) => !ownedIds.has(id));
    const chosenPool = unowned.length > 0 && rng2() < 0.65 ? unowned : pool;
    const deityId = chosenPool[Math.floor(rng2() * chosenPool.length) % chosenPool.length];
    const isNew = !ownedIds.has(deityId);
    ownedIds.add(deityId);
    pulls.push({
      deityId,
      rarity: rar,
      isNew,
      growthGained: isNew ? 0 : duplicateGrowth(RARITY_INFO[rar].shardValue)
    });
  }
  pulls.sort((a, b) => a.rarity - b.rarity);
  return { pulls, nextPityEpic: pE, nextPityLegend: pL };
}

// src/data/treasures.ts
var TREASURE_TIER_ORDER = [
  "postnatal",
  "innate",
  "supreme",
  "chaos"
];
var TREASURE_TIER_INFO = {
  postnatal: {
    id: "postnatal",
    rank: 0,
    name: "\u540E\u5929\u7075\u5B9D",
    shortName: "\u540E\u5929",
    styleName: "\u9752\u94DC\u53E4\u7389",
    outline: "#1E2E2D",
    primary: "#3E6A65",
    bronze: "#8C7355",
    highlight: "#9ECBC3",
    sheen: "#C4A77D",
    glow: false,
    // Unified UI helper tokens
    bgColor: "#1E2E2D",
    borderColor: "#8C7355",
    accentColor: "#9ECBC3",
    textColor: "#D6ECE8",
    shardValue: 15,
    essenceValue: 20
  },
  innate: {
    id: "innate",
    rank: 1,
    name: "\u5148\u5929\u7075\u5B9D",
    shortName: "\u5148\u5929",
    styleName: "\u7D2B\u9704\u7384\u5149",
    dark: "#27113E",
    mid: "#4A2370",
    main: "#9C5CE8",
    bright: "#E5D1FF",
    peak: "#F3E8FF",
    glow: true,
    // Unified UI helper tokens
    bgColor: "#27113E",
    borderColor: "#9C5CE8",
    accentColor: "#E5D1FF",
    textColor: "#F3E8FF",
    shardValue: 25,
    essenceValue: 45
  },
  supreme: {
    id: "supreme",
    rank: 2,
    name: "\u5148\u5929\u81F3\u5B9D",
    shortName: "\u81F3\u5B9D",
    styleName: "\u6731\u6F06\u66DC\u91D1",
    dark: "#470E0E",
    mid: "#7A1B1B",
    gold: "#D9A02E",
    bright: "#FFD166",
    peak: "#FFF3B0",
    glow: true,
    // Unified UI helper tokens
    bgColor: "#470E0E",
    borderColor: "#D9A02E",
    accentColor: "#FFD166",
    textColor: "#FFF3B0",
    shardValue: 40,
    essenceValue: 90
  },
  chaos: {
    id: "chaos",
    rank: 3,
    name: "\u6DF7\u6C8C\u81F3\u5B9D",
    shortName: "\u6DF7\u6C8C",
    styleName: "\u5F52\u589F\u9E3F\u8499",
    abyss: "#09070E",
    slate: "#0F0D18",
    star: "#F5F7FF",
    prism: ["#7CE8FF", "#D7AEFF", "#FFE394"],
    glow: true,
    // Unified UI helper tokens
    bgColor: "#09070E",
    borderColor: "#D7AEFF",
    accentColor: "#7CE8FF",
    textColor: "#F5F7FF",
    shardValue: 60,
    essenceValue: 160
  }
};
var PATH_INFO = {
  martial: {
    id: "martial",
    name: "\u6B66\u9053\u7CFB",
    shortName: "\u6B66\u9053",
    badgeColor: "#E8684A",
    accentColor: "#FFB085",
    bgTint: "rgba(232, 104, 74, 0.16)",
    emblem: "\u6B66",
    specialty: "\u66B4\u51FB\u6740\u4F10 \xB7 \u7834\u76FE\u65A9\u6740 \xB7 \u524D\u6392\u53CD\u51FB",
    desc: "\u4EE5\u529B\u8BC1\u9053\uFF0C\u64C5\u7834\u76FE\u9547\u538B\u3001\u9AD8\u989D\u66B4\u51FB\u8FFD\u51FB\u4E0E\u6D74\u8840\u53CD\u6740\uFF0C\u6B63\u9762\u5BF9\u51B3\u6781\u5177\u6467\u67AF\u62C9\u673D\u4E4B\u52BF\u3002"
  },
  immortal: {
    id: "immortal",
    name: "\u4ED9\u6CD5\u7CFB",
    shortName: "\u4ED9\u6CD5",
    badgeColor: "#58B9FF",
    accentColor: "#BDE4FF",
    bgTint: "rgba(88, 185, 255, 0.16)",
    emblem: "\u4ED9",
    specialty: "\u5145\u80FD\u7EDD\u6280 \xB7 \u4E94\u884C\u8FDE\u643A \xB7 \u6CD5\u672F\u56DE\u54CD",
    desc: "\u5FA1\u6C14\u901A\u7384\uFF0C\u64C5\u9AD8\u901F\u84C4\u6012\u3001\u5F15\u7206\u6C34\u96F7\u706B\u6728\u5143\u7D20\u53CD\u5E94\u4E0E\u5251\u9635\u7FA4\u4F24\uFF0C\u6CD5\u76F8\u53E0\u52A0\u52BF\u4E0D\u53EF\u6321\u3002"
  },
  mystic: {
    id: "mystic",
    name: "\u7384\u9053\u7CFB",
    shortName: "\u7384\u9053",
    badgeColor: "#62D8A8",
    accentColor: "#B8F5DC",
    bgTint: "rgba(98, 216, 168, 0.16)",
    emblem: "\u7384",
    specialty: "\u9635\u6CD5\u63A8\u6F14 \xB7 \u62A4\u6CD5\u5E87\u4F51 \xB7 \u51C0\u7597\u7EED\u822A",
    desc: "\u987A\u5929\u5E94\u9053\uFF0C\u64C5\u5F3A\u5316\u9635\u773C\u62A4\u76FE\u3001\u51C0\u7597\u514D\u63A7\u4E0E\u62A4\u6CD5\u7FFB\u76D8\uFF0C\u8D8A\u662F\u7EDD\u5883\u8D8A\u663E\u8FD0\u7B79\u5E37\u5E44\u4E4B\u529F\u3002"
  }
};
var TREASURES = {
  // ---------------------------------------------------------------------------
  // 后天灵宝 (POSTNATAL) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  fantian_yin: {
    id: "fantian_yin",
    name: "\u756A\u5929\u5370",
    subtitle: "\u534A\u622A\u4E0D\u5468 \xB7 \u9547\u5CB3\u7834\u9635",
    tier: "postnatal",
    path: "martial",
    artId: "fantian_yin",
    lore: "\u5143\u59CB\u5929\u5C0A\u91C7\u4E0D\u5468\u5C71\u534A\u622A\u795E\u77F3\u70BC\u6210\uFF0C\u8D50\u4E88\u5E7F\u6210\u5B50\u9547\u6D1E\u3002\u796D\u8D77\u65F6\u5C71\u5CB3\u503E\u8986\uFF0C\u4E13\u514B\u62A4\u8EAB\u91D1\u5149\u4E0E\u4E25\u6574\u6218\u9635\u3002",
    passiveName: "\u4E0D\u5468\u5148\u58F0",
    passiveDesc: "\u5F00\u573A\u4E3A\u5168\u961F\u65BD\u52A0\u62A4\u76FE\uFF0C\u6309\u5404\u81EA\u6C14\u8840\u4E0A\u9650\u8BA1\u7B97\uFF0C\u6301\u7EED 2 \u8F6E\u3002",
    passiveKey: "battle_start_shield",
    passiveVal: 0.14,
    activeName: "\u9547\u5CB3\u7FFB\u5929",
    activeDesc: "\u756A\u5929\u5370\u91CD\u7838\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\u5E76\u7834\u9635\u3002\u964D\u4F4E\u76EE\u680720%\u9632\u5FA12\u8F6E\uFF0C\u670975%\u6982\u7387\u7729\u6655\u76EE\u68071\u8F6E\u3002",
    active: {
      cost: 2,
      target: "front_enemy",
      power: 1.55,
      element: "earth",
      breakArray: true,
      statuses: [
        { kind: "stun", turns: 1, value: 1, chance: 0.75, primaryOnly: true },
        { kind: "def_down", turns: 2, value: 0.2 }
      ],
      vfx: "golden_bell",
      summary: "\u91CD\u51FB\u7834\u9635 + \u7834\u75322\u8F6E + 75%\u7729\u6655"
    }
  },
  jin_jiao_scissors: {
    id: "jin_jiao_scissors",
    name: "\u91D1\u86DF\u526A",
    subtitle: "\u53CC\u86DF\u5316\u526A \xB7 \u6B8B\u8840\u6536\u5272",
    tier: "postnatal",
    path: "martial",
    artId: "jin_jiao_scissors",
    lore: "\u592A\u53E4\u9634\u9633\u4E24\u6761\u86DF\u9F99\u91C7\u5929\u5730\u7075\u6C14\u5316\u5F62\u800C\u6210\uFF0C\u9996\u5C3E\u4EA4\u9519\u5982\u7535\u526A\u91D1\u94C1\uFF0C\u6B8B\u654C\u89C1\u4E4B\u96BE\u9003\u4E00\u65AD\u3002",
    passiveName: "\u53CC\u86DF\u7D22\u547D",
    passiveDesc: "\u5BF9\u6C14\u8840\u4F4E\u4E8E 40% \u7684\u654C\u4EBA\u9020\u6210\u989D\u5916\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "execute_reaper",
    passiveVal: 0.2,
    activeName: "\u9634\u9633\u53CC\u526A",
    activeDesc: "\u53CC\u86DF\u7A7F\u900F\u524D\u6392\u7EDE\u6740\u5355\u4F53\uFF0C\u4E24\u51FB\u5171\u9020\u6210{power}\u91D1\u4F24\uFF0C\u964D\u4F4E\u76EE\u680722%\u9632\u5FA1\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "any_enemy",
      power: 1.35,
      element: "metal",
      hits: 2,
      pierceFront: true,
      statuses: [{ kind: "def_down", turns: 2, value: 0.22 }],
      vfx: "xingtian_cleave",
      summary: "\u7A7F\u900F2\u6BB5\u65A9\u51FB + \u7834\u75322\u8F6E"
    }
  },
  feng_huo_banner: {
    id: "feng_huo_banner",
    name: "\u805A\u4ED9\u98CE\u706B\u65D7",
    subtitle: "\u4E09\u6627\u71CE\u539F \xB7 \u501F\u98CE\u52A9\u7130",
    tier: "postnatal",
    path: "immortal",
    artId: "feng_huo_banner",
    lore: "\u4EE5\u5357\u660E\u79BB\u706B\u4E0E\u5DFD\u98CE\u9053\u7EB9\u7EC7\u5C31\u7684\u519B\u9635\u6CD5\u65D7\uFF0C\u6447\u65D7\u5373\u53EC\u98CE\u706B\u8FDE\u5929\uFF0C\u6700\u5584\u50AC\u52A8\u70C8\u7130\u707C\u70E7\u3002",
    passiveName: "\u98CE\u52A9\u706B\u5A01",
    passiveDesc: "\u63D0\u9AD8\u5168\u961F\u7684\u707C\u70E7\u4F24\u5BB3\uFF0C\u4EE5\u53CA\u5BF9\u707C\u70E7\u76EE\u6807\u7684\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "burn_amplify",
    passiveVal: 0.3,
    activeName: "\u98CE\u706B\u5377\u9635",
    activeDesc: "\u98CE\u706B\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u65BD\u52A02\u8F6E\u707C\u70E7\u3002\u5168\u961F\u672C\u8F6E\u901F\u5EA6\u63D0\u9AD815%\u3002",
    active: {
      cost: 1,
      target: "enemy_row",
      power: 0.95,
      element: "fire",
      statuses: [{ kind: "burn", turns: 2, value: 0.35 }],
      allyStatuses: [{ kind: "spd_up", turns: 1, value: 0.15 }],
      vfx: "crimson_fire",
      summary: "\u6574\u6392\u706B\u4F24+\u707C\u70E72\u8F6E + \u5168\u961F\u52A0\u901F"
    }
  },
  zi_jin_gourd: {
    id: "zi_jin_gourd",
    name: "\u7D2B\u91D1\u7EA2\u846B\u82A6",
    subtitle: "\u5524\u540D\u6444\u9B42 \xB7 \u5438\u6012\u5C01\u6CD5",
    tier: "postnatal",
    path: "immortal",
    artId: "zi_jin_gourd",
    lore: "\u6606\u4ED1\u5C71\u4E0B\u592A\u4E0A\u8001\u541B\u6458\u5F97\u7684\u4ED9\u85E4\u5947\u5B9D\uFF0C\u53EB\u4EBA\u4E00\u58F0\u6562\u5E94\u4FBF\u5438\u9B42\u6444\u6C14\uFF0C\u4EE4\u5F3A\u654C\u7075\u529B\u67AF\u7AED\u3002",
    passiveName: "\u58F6\u5929\u805A\u6C14",
    passiveDesc: "\u52A0\u5FEB\u5168\u961F\u56DE\u6012\uFF0C\u5F00\u573A\u6012\u6C14\u548C\u7A83\u53D6\u7684\u6012\u6C14\u9664\u5916\u3002",
    passiveKey: "rage_accel",
    passiveVal: 0.18,
    activeName: "\u5E94\u58F0\u6444\u7075",
    activeDesc: "\u7D2B\u91D1\u846B\u82A6\u9501\u5B9A\u5355\u4F53\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u524A\u51CF35\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E20%\u653B\u51FB2\u8F6E\uFF0C\u670975%\u6982\u7387\u5C01\u6CD51\u8F6E\u3002\u5168\u961F\u56DE\u590D15\u70B9\u6012\u6C14\u3002",
    active: {
      cost: 2,
      target: "any_enemy",
      pierceFront: true,
      power: 1.15,
      element: "fire",
      rageDrain: 35,
      rageGrant: 15,
      statuses: [
        { kind: "seal", turns: 1, value: 1, chance: 0.75 },
        { kind: "atk_down", turns: 2, value: 0.2 }
      ],
      vfx: "zhenyuan_sleeve",
      summary: "\u543835\u6012+\u5168\u961F+15\u6012 + \u964D\u653B\u5C01\u6CD5"
    }
  },
  huang_jin_rope: {
    id: "huang_jin_rope",
    name: "\u6346\u4ED9\u7EF3",
    subtitle: "\u91D1\u7D22\u7F1A\u795E \xB7 \u6E05\u969C\u56FA\u5FC3",
    tier: "postnatal",
    path: "mystic",
    artId: "huang_jin_rope",
    lore: "\u60E7\u7559\u5B59\u4EE5\u7384\u95E8\u91D1\u8695\u795E\u4E1D\u796D\u70BC\u800C\u6210\u7684\u62D8\u795E\u5B9D\u7D22\uFF0C\u629B\u51FA\u5373\u81EA\u52A8\u7ED5\u8EAB\u9501\u8109\uFF0C\u4EA6\u80FD\u62A4\u6301\u9053\u5FC3\u4E0D\u53D7\u90AA\u795F\u4FB5\u6270\u3002",
    passiveName: "\u9053\u5FC3\u8F9F\u90AA",
    passiveDesc: "\u6709\u673A\u4F1A\u62B5\u6321\u654C\u65B9\u51CF\u76CA\u3002\u4ECE\u7B2C 2 \u8F6E\u8D77\uFF0C\u6BCF\u8F6E\u5F00\u59CB\u65F6\u4E3A\u4E00\u540D\u961F\u53CB\u51C0\u5316 1 \u4E2A\u51CF\u76CA\u3002",
    passiveKey: "debuff_cleanse_guard",
    passiveVal: 0.22,
    activeName: "\u91D1\u7D22\u9501\u8109",
    activeDesc: "\u91D1\u7EF3\u675F\u7F1A\u5355\u4F53\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u964D\u4F4E20%\u901F\u5EA62\u8F6E\uFF0C\u670980%\u6982\u7387\u7729\u66551\u8F6E\u3002\u51C0\u5316\u6BCF\u540D\u961F\u53CB1\u4E2A\u51CF\u76CA\u3002",
    active: {
      cost: 1,
      target: "any_enemy",
      pierceFront: true,
      power: 0.7,
      element: "metal",
      cleanseCount: 1,
      statuses: [
        { kind: "stun", turns: 1, value: 1, chance: 0.8 },
        { kind: "spd_down", turns: 2, value: 0.2 }
      ],
      vfx: "nezha_silk",
      summary: "80%\u675F\u7F1A\u7729\u6655 + \u964D\u901F + \u5DF1\u65B9\u51C0\u5316"
    }
  },
  yu_jing_bottle: {
    id: "yu_jing_bottle",
    name: "\u7389\u51C0\u74F6",
    subtitle: "\u6768\u679D\u7518\u9732 \xB7 \u6EA2\u7597\u6210\u76FE",
    tier: "postnatal",
    path: "mystic",
    artId: "yu_jing_bottle",
    lore: "\u7F8A\u8102\u767D\u7389\u7422\u5C31\uFF0C\u5185\u50A8\u4E09\u5149\u795E\u6C34\u4E0E\u67AF\u6728\u9022\u6625\u4E4B\u7518\u9732\uFF0C\u6EF4\u6C34\u53EF\u51C0\u767E\u6BD2\uFF0C\u4F59\u6CFD\u66F4\u5316\u6E05\u5149\u62A4\u4F53\u3002",
    passiveName: "\u7518\u9732\u51DD\u76FE",
    passiveDesc: "\u6CBB\u7597\u6EA2\u51FA\u8D85\u8FC7 12 \u70B9\u65F6\uFF0C\u5C06\u90E8\u5206\u6EA2\u51FA\u91CF\u8F6C\u4E3A 2 \u8F6E\u62A4\u76FE\u3002\u6148\u822A\u9053\u4EBA\u4EB2\u81EA\u6CBB\u7597\u65F6\u7528\u5176\u88AB\u52A8\u6BD4\u4F8B\u3002",
    passiveKey: "heal_to_shield",
    passiveVal: 0.5,
    activeName: "\u6768\u679D\u6D12\u9732",
    activeDesc: "\u6E05\u9732\u904D\u6D12\u5168\u961F\uFF0C\u5404\u6062\u590D{healMaxHpRatio}\u751F\u547D\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002\u6EA2\u51FA\u6CBB\u7597\u53EF\u8F6C\u4E3A\u62A4\u76FE\u3002",
    active: {
      cost: 1,
      target: "all_allies",
      healMaxHpRatio: 0.16,
      cleanseCount: 1,
      vfx: "guanyin_dew",
      summary: "\u5168\u961F\u6CBB\u7597 \xB7 \u51C0\u5316 \xB7 \u6EA2\u7597\u8F6C\u76FE"
    }
  },
  // ---------------------------------------------------------------------------
  // 先天灵宝 (INNATE) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  xuanyuan_sword: {
    id: "xuanyuan_sword",
    name: "\u8F69\u8F95\u590F\u79B9\u5251",
    subtitle: "\u5723\u9053\u4EBA\u7687 \xB7 \u529F\u5FB7\u5251\u6C14",
    tier: "innate",
    path: "martial",
    isMerit: true,
    artId: "xuanyuan_sword",
    lore: "\u91C7\u9996\u5C71\u4E4B\u94DC\u94F8\u6210\uFF0C\u4E00\u9762\u523B\u65E5\u6708\u661F\u8FB0\uFF0C\u4E00\u9762\u523B\u5C71\u5DDD\u8349\u6728\uFF0C\u8574\u85CF\u4EBA\u65CF\u5174\u76DB\u4E4B\u529F\u5FB7\uFF0C\u4E43\u5723\u9053\u65A9\u90AA\u7B2C\u4E00\u5251\u3002",
    passiveName: "\u5723\u9053\u8FFD\u8292",
    passiveDesc: "\u795E\u5C06\u76F4\u63A5\u653B\u51FB\u66B4\u51FB\u540E\uFF0C\u82E5\u76EE\u6807\u4ECD\u5B58\u6D3B\uFF0C\u8FFD\u52A0\u4E00\u9053\u9020\u6210\u771F\u5B9E\u4F24\u5BB3\u7684\u5251\u6C14\u3002",
    passiveKey: "crit_follow_spark",
    passiveVal: 0.42,
    activeName: "\u4EBA\u7687\u65AD\u90AA",
    activeDesc: "\u5723\u9053\u91D1\u8679\u7A7F\u900F\u5355\u4F53\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002\u76EE\u6807\u9632\u5FA1\u964D\u4F4E22%\uFF0C\u5168\u961F\u66B4\u51FB\u7387\u63D0\u9AD820%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "any_enemy",
      power: 1.75,
      element: "metal",
      pierceFront: true,
      statuses: [{ kind: "def_down", turns: 2, value: 0.22 }],
      allyStatuses: [{ kind: "crit_up", turns: 2, value: 0.2 }],
      vfx: "tongtian_swords",
      summary: "\u7A7F\u900F\u7834\u7532 \xB7 \u5168\u961F\u66B4\u51FB+20%"
    }
  },
  jin_gang_zhuo: {
    id: "jin_gang_zhuo",
    name: "\u91D1\u521A\u7422",
    subtitle: "\u6606\u4ED1\u767D\u73AF \xB7 \u6536\u5175\u53CD\u9707",
    tier: "innate",
    path: "martial",
    artId: "jin_gang_zhuo",
    lore: "\u592A\u4E0A\u8001\u541B\u8FC7\u51FD\u8C37\u5173\u5316\u80E1\u4E4B\u5148\u5929\u62A4\u8EAB\u7075\u5B9D\uFF0C\u6C34\u706B\u4E0D\u4FB5\u3001\u5584\u5957\u8BF8\u5929\u5175\u5668\uFF0C\u5B88\u52BF\u4E00\u8F6C\u5373\u4EE4\u5F3A\u654C\u53CD\u53D7\u5176\u632B\u3002",
    passiveName: "\u7389\u73AF\u53CD\u9707",
    passiveDesc: "\u524D\u6392\u53D7\u5230\u7684\u4F24\u5BB3\u964D\u4F4E\uFF0C\u53D7\u51FB\u65F6\u4EE5\u81EA\u8EAB\u653B\u51FB\u529B\u53CD\u51FB\u3002",
    passiveKey: "front_block_counter",
    passiveVal: 0.48,
    activeName: "\u6536\u5175\u5378\u7532",
    activeDesc: "\u91D1\u521A\u7422\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u964D\u4F4E\u76EE\u680726%\u653B\u51FB2\u8F6E\u3002\u5168\u961F\u5404\u83B7\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
    active: {
      cost: 2,
      target: "enemy_row",
      power: 1.25,
      element: "metal",
      dispelCount: 1,
      shieldMaxHpRatio: 0.14,
      statuses: [{ kind: "atk_down", turns: 2, value: 0.26 }],
      vfx: "golden_bell",
      summary: "\u6574\u6392\u9A71\u6563\u964D\u653B \xB7 \u5168\u961F\u62A4\u76FE"
    }
  },
  dinghai_pearls: {
    id: "dinghai_pearls",
    name: "\u4E8C\u5341\u56DB\u9897\u5B9A\u6D77\u795E\u73E0",
    subtitle: "\u4E94\u8272\u6BEB\u5149 \xB7 \u6C34\u96F7\u611F\u7535",
    tier: "innate",
    path: "immortal",
    artId: "dinghai_pearls",
    lore: "\u901A\u5929\u6559\u4E3B\u8D50\u4E88\u8D75\u516C\u660E\u7684\u5148\u5929\u7075\u5B9D\uFF0C\u4E8C\u5341\u56DB\u9897\u5B9D\u73E0\u5185\u8574\u56DB\u6D77\u4F1F\u529B\uFF0C\u796D\u51FA\u65F6\u4E94\u8272\u6BEB\u5149\u7729\u76EE\uFF0C\u6C34\u96F7\u4EA4\u9E23\u5982\u5929\u6CB3\u5012\u60AC\u3002",
    passiveName: "\u56DB\u6D77\u5F15\u96F7",
    passiveDesc: "\u63D0\u9AD8\u5168\u961F\u6C34\u3001\u96F7\u7CFB\u76F4\u63A5\u4F24\u5BB3\u548C\u6C34\u96F7\u611F\u7535\u7684\u53CD\u5E94\u4F24\u5BB3\u3002",
    passiveKey: "water_thunder_boost",
    passiveVal: 0.32,
    activeName: "\u6CA7\u6E9F\u9707\u96F7",
    activeDesc: "\u4E8C\u5341\u56DB\u9897\u5B9A\u6D77\u73E0\u9F50\u843D\uFF0C\u9020\u6210\u5168\u4F53{power}\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F\u4E0E\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002\u5168\u961F\u56DE\u590D20\u70B9\u6012\u6C14\u3002",
    active: {
      cost: 2,
      target: "all_enemies",
      power: 1.28,
      element: "water",
      rageGrant: 20,
      statuses: [
        { kind: "wet", turns: 2, value: 1 },
        { kind: "shock", turns: 2, value: 0.3 }
      ],
      vfx: "zhao_pearls",
      summary: "\u6F6E\u6E7F\u611F\u7535 \xB7 \u5168\u961F+20\u6012"
    }
  },
  ba_jiao_fan: {
    id: "ba_jiao_fan",
    name: "\u592A\u9634\u82AD\u8549\u6247",
    subtitle: "\u6606\u4ED1\u9634\u98CE \xB7 \u5439\u6563\u654C\u9635",
    tier: "innate",
    path: "immortal",
    artId: "ba_jiao_fan",
    lore: "\u6606\u4ED1\u5C71\u540E\u81EA\u6DF7\u6C8C\u5F00\u8F9F\u65F6\u5B55\u80B2\u7684\u5148\u5929\u592A\u9634\u7075\u6839\u6240\u751F\uFF0C\u4E00\u6247\u606F\u706B\uFF0C\u4E8C\u6247\u751F\u98CE\uFF0C\u4E09\u6247\u4FBF\u5439\u6563\u6F2B\u5929\u6CD5\u9635\u4E0E\u62A4\u8EAB\u7075\u5149\u3002",
    passiveName: "\u9634\u98CE\u900F\u9635",
    passiveDesc: "\u63D0\u9AD8\u5BF9\u540E\u6392\u76EE\u6807\u7684\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "backline_pierce_bonus",
    passiveVal: 0.26,
    activeName: "\u5343\u91CC\u592A\u9634\u98CE",
    activeDesc: "\u592A\u9634\u98D3\u98CE\u5E2D\u5377\u5168\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u9A71\u65632\u4E2A\u589E\u76CA\uFF0C\u7834\u9635\u5E76\u964D\u4F4E\u76EE\u680725%\u901F\u5EA6\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_enemies",
      power: 1.1,
      element: "wood",
      pierceFront: true,
      breakArray: true,
      dispelCount: 2,
      statuses: [{ kind: "spd_down", turns: 2, value: 0.25 }],
      vfx: "jade_wind",
      summary: "\u5168\u4F53\u9A71\u65632\u5C42 + \u7834\u9635 + \u964D\u901F25%"
    }
  },
  luo_shu_hetu: {
    id: "luo_shu_hetu",
    name: "\u6CB3\u56FE\u6D1B\u4E66",
    subtitle: "\u661F\u5BBF\u63A8\u6F14 \xB7 \u9635\u6CD5\u500D\u589E",
    tier: "innate",
    path: "mystic",
    artId: "luo_shu_hetu",
    lore: "\u4F0F\u7FB2\u89C2\u9F99\u9A6C\u8D1F\u56FE\u3001\u795E\u9F9F\u732E\u4E66\u800C\u6F14\u5148\u5929\u516B\u5366\uFF0C\u5185\u85CF\u5468\u5929\u661F\u6597\u8FD0\u8F6C\u4E4B\u79D8\uFF0C\u5E03\u9635\u63A8\u6F14\u7686\u6D1E\u6089\u654C\u65B9\u547D\u95E8\u3002",
    passiveName: "\u5468\u5929\u884D\u9635",
    passiveDesc: "\u5EF6\u957F\u5DF1\u65B9\u9635\u6CD5\uFF0C\u589E\u5F3A\u9635\u6CD5\u6301\u7EED\u63D0\u4F9B\u7684\u653B\u9632\u3001\u66B4\u51FB\u3001\u901F\u5EA6\u3001\u8F6E\u521D\u62A4\u76FE\u548C\u53CD\u5E94\u52A0\u6210\u3002",
    passiveKey: "array_fortify",
    passiveVal: 0.3,
    activeName: "\u63A8\u6F14\u5929\u673A",
    activeDesc: "\u770B\u7834\u5355\u4F53\uFF0C\u65BD\u52A028%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002\u62BD1\u5F20\u724C\u5E76\u56DE\u590D1\u70B9\u7075\u529B\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
    active: {
      cost: 1,
      reusable: true,
      target: "any_enemy",
      pierceFront: true,
      drawCards: 1,
      spiritGain: 1,
      statuses: [{ kind: "weak_spot", turns: 2, value: 0.28 }],
      vfx: "fuxi_bagua",
      summary: "\u5F31\u70B9\u6D1E\u5BDF2\u8F6E + \u62BD1\u724C + \u56DE1\u7075\u529B\uFF08\u53EF\u5FAA\u73AF\uFF09"
    }
  },
  ren_shen_branch: {
    id: "ren_shen_branch",
    name: "\u4EBA\u53C2\u679C\u7075\u679D",
    subtitle: "\u4E94\u5E84\u7075\u6839 \xB7 \u8F6E\u521D\u56DE\u6625",
    tier: "innate",
    path: "mystic",
    artId: "ren_shen_branch",
    lore: "\u4E07\u5BFF\u5C71\u4E94\u5E84\u89C2\u5929\u5730\u7075\u6839\u6240\u6298\u7684\u4E00\u7F15\u5148\u5929\u9752\u679D\uFF0C\u4E09\u5343\u5E74\u4E00\u5F00\u82B1\uFF0C\u5E38\u9A7B\u751F\u751F\u4E0D\u606F\u7684\u4E59\u6728\u9020\u5316\u7075\u6C14\u3002",
    passiveName: "\u5148\u5929\u6728\u606F",
    passiveDesc: "\u4ECE\u7B2C 2 \u8F6E\u8D77\uFF0C\u6BCF\u8F6E\u5F00\u59CB\u65F6\u6309\u5404\u81EA\u6C14\u8840\u4E0A\u9650\u6CBB\u7597\u5168\u961F\u3002",
    passiveKey: "round_start_regen",
    passiveVal: 0.06,
    activeName: "\u7075\u6839\u534E\u76D6",
    activeDesc: "\u4E94\u5E84\u89C2\u4E59\u6728\u751F\u673A\u5E87\u4F51\u5168\u961F\uFF0C\u5404\u6062\u590D{healMaxHpRatio}\u751F\u547D\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\u3002\u6BCF\u8F6E\u518D\u751F8%\u751F\u547D\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      healMaxHpRatio: 0.2,
      shieldMaxHpRatio: 0.12,
      allyStatuses: [{ kind: "regen", turns: 2, value: 0.08 }],
      vfx: "nuwa_stones",
      summary: "\u5168\u961F\u6CBB\u7597\u62A4\u76FE \xB7 \u518D\u751F2\u8F6E"
    }
  },
  // ---------------------------------------------------------------------------
  // 先天至宝 (SUPREME) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  shi_shen_spear: {
    id: "shi_shen_spear",
    name: "\u5F11\u795E\u67AA",
    subtitle: "\u6DF7\u6C8C\u83B2\u830E \xB7 \u6740\u4F10\u6EDA\u52BF",
    tier: "supreme",
    path: "martial",
    artId: "shi_shen_spear",
    lore: "\u6DF7\u6C8C\u9752\u83B2\u83B2\u830E\u6240\u5316\u7684\u5148\u5929\u6740\u4F10\u81F3\u5B9D\uFF0C\u67AA\u5C16\u51DD\u805A\u65E0\u5C3D\u51F6\u715E\u7834\u706D\u6CD5\u5219\uFF0C\u4E13\u7834\u5723\u4EBA\u62A4\u4F53\u91D1\u8EAB\uFF0C\u4E00\u6740\u5373\u52BF\u4E0D\u53EF\u6321\u3002",
    passiveName: "\u6740\u9053\u6EDA\u52BF",
    passiveDesc: "\u795E\u5C06\u51FB\u6740\u654C\u4EBA\u540E\uFF0C\u5168\u961F\u56DE\u590D 20 \u70B9\u6012\u6C14\uFF0C\u51FB\u6740\u8005\u53E0\u52A0\u653B\u51FB\u589E\u76CA\u3002",
    passiveKey: "kill_momentum",
    passiveVal: 0.28,
    activeName: "\u7A7F\u9704\u5F11\u795E",
    activeDesc: "\u5F11\u795E\u67AA\u7A7F\u900F\u524D\u6392\uFF0C\u65E0\u89C6\u62A4\u76FE\u5BF9\u5355\u4F53\u9020\u6210{power}\u91D1\u4F24\u3002\u65BD\u52A028%\u7834\u7EFD\uFF0C\u964D\u4F4E28%\u9632\u5FA1\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "any_enemy",
      power: 2.15,
      element: "metal",
      pierceFront: true,
      ignoreShield: true,
      statuses: [
        { kind: "def_down", turns: 2, value: 0.28 },
        { kind: "weak_spot", turns: 2, value: 0.28 }
      ],
      vfx: "luya_dart",
      summary: "\u7A7F\u76FE\u65A9\u51FB \xB7 \u7834\u7532\u7834\u7EFD"
    }
  },
  qian_kun_ding: {
    id: "qian_kun_ding",
    name: "\u4E7E\u5764\u9F0E",
    subtitle: "\u8FD4\u540E\u4E3A\u5148 \xB7 \u68D8\u7532\u8F6C\u653B",
    tier: "supreme",
    path: "martial",
    artId: "qian_kun_ding",
    lore: "\u9E3F\u94A7\u9053\u7956\u5206\u5B9D\u5CA9\u6240\u8D50\u81F3\u5B9D\uFF0C\u80FD\u9006\u8F6C\u4E7E\u5764\u3001\u5316\u540E\u5929\u4E3A\u5148\u5929\uFF0C\u9547\u538B\u6C14\u8FD0\u4E4B\u65F6\u5C06\u4E00\u5207\u6765\u88AD\u653B\u52BF\u5C3D\u6570\u53CD\u70BC\u4E3A\u5DF1\u7528\u3002",
    passiveName: "\u9F0E\u9547\u53CD\u70BC",
    passiveDesc: "\u6301\u76FE\u65F6\u63D0\u9AD8\u653B\u51FB\u3002\u53D7\u51FB\u540E\u82E5\u62A4\u76FE\u4ECD\u5728\uFF0C\u53CD\u5F39\u90E8\u5206\u6240\u53D7\u4F24\u5BB3\u3002",
    passiveKey: "shield_thorns",
    passiveVal: 0.35,
    activeName: "\u4E7E\u5764\u9006\u70BC",
    activeDesc: "\u4E7E\u5764\u9F0E\u62A4\u4F51\u5168\u961F\uFF0C\u5404\u83B7\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002\u83B7\u5F9735%\u8346\u68D8\u53CD\u4F24\u548C18%\u653B\u51FB\u52A0\u6210\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      shieldMaxHpRatio: 0.24,
      cleanseCount: 1,
      allyStatuses: [
        { kind: "thorns", turns: 2, value: 0.35 },
        { kind: "atk_up", turns: 2, value: 0.18 }
      ],
      vfx: "golden_bell",
      summary: "\u5168\u961F\u62A4\u76FE\u8346\u68D8 \xB7 \u653B\u51FB+18%"
    }
  },
  zhuxian_sword_map: {
    id: "zhuxian_sword_map",
    name: "\u8BDB\u4ED9\u5251\u56FE",
    subtitle: "\u975E\u56DB\u5723\u4E0D\u53EF\u7834 \xB7 \u5251\u5370\u53E0\u65A9",
    tier: "supreme",
    path: "immortal",
    artId: "zhuxian_sword_map",
    lore: "\u5929\u9053\u7B2C\u4E00\u6740\u9635\u9635\u56FE\uFF0C\u914D\u8BDB\u4ED9\u3001\u622E\u4ED9\u3001\u9677\u4ED9\u3001\u7EDD\u4ED9\u56DB\u53E3\u5B9D\u5251\uFF0C\u9635\u56FE\u4E00\u5C55\u5251\u6C14\u76C8\u7A7A\uFF0C\u51E1\u5165\u9635\u8005\u5251\u5370\u5C42\u53E0\u96BE\u9003\u7070\u98DE\u70DF\u706D\u3002",
    passiveName: "\u8BDB\u4ED9\u5251\u610F",
    passiveDesc: "\u6253\u51FA\u6218\u6597\u724C\u3001\u65BD\u653E\u653B\u51FB\u578B\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u65F6\uFF0C\u5BF9\u4E00\u540D\u654C\u4EBA\u53E0\u52A0 1 \u5C42\u5251\u5370\uFF0C\u4F7F\u5176\u53D7\u5230\u66F4\u591A\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "sword_intent_stack",
    passiveVal: 0.12,
    activeName: "\u56DB\u5251\u9F50\u60AC",
    activeDesc: "\u5251\u96E8\u6A2A\u626B\u5168\u4F53\uFF0C\u4E24\u51FB\u5171{power}\u91D1\u4F24\u5E76\u7834\u9635\u3002\u53E0\u52A02\u5C42\u5251\u5370\uFF0C\u6301\u7EED3\u8F6E\uFF0C\u964D\u4F4E24%\u9632\u5FA12\u8F6E\u3002",
    active: {
      cost: 3,
      target: "all_enemies",
      power: 1.75,
      element: "metal",
      hits: 2,
      breakArray: true,
      statuses: [
        { kind: "sword_mark", turns: 3, value: 0.12, stacks: 2 },
        { kind: "def_down", turns: 2, value: 0.24 }
      ],
      vfx: "tongtian_swords",
      summary: "\u5168\u4F532\u6BB5\u5251\u96E8 + \u7834\u9635 + 2\u5C42\u5251\u5370\u7834\u7532"
    }
  },
  pangu_banner: {
    id: "pangu_banner",
    name: "\u76D8\u53E4\u5E61",
    subtitle: "\u65A7\u5203\u6240\u5316 \xB7 \u6DF7\u6C8C\u56DE\u54CD",
    tier: "supreme",
    path: "immortal",
    artId: "pangu_banner",
    lore: "\u5F00\u5929\u65A7\u65A7\u5203\u6240\u5316\u5148\u5929\u81F3\u5B9D\uFF0C\u4E43\u9610\u6559\u9547\u6559\u6C14\u8FD0\u4E4B\u57FA\u3002\u4E00\u6447\u53EF\u6495\u88C2\u9E3F\u8499\u7A7A\u95F4\uFF0C\u653E\u51FA\u6BC1\u5929\u706D\u5730\u7684\u6DF7\u6C8C\u5251\u6C14\u3002",
    passiveName: "\u6DF7\u6C8C\u5251\u9E23",
    passiveDesc: "\u795E\u5C06\u65BD\u653E\u653B\u51FB\u578B\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u540E\uFF0C\u5411\u4E00\u540D\u654C\u4EBA\u8FFD\u52A0\u5251\u6C14\u3002",
    passiveKey: "spell_echo",
    passiveVal: 0.4,
    activeName: "\u5E61\u88C2\u592A\u865A",
    activeDesc: "\u76D8\u53E4\u5E61\u6A2A\u8D2F\u4E00\u5217\uFF0C\u65E0\u89C6\u62A4\u76FE\u9020\u6210{power}\u96F7\u4F24\u3002\u76EE\u6807\u9632\u5FA1\u964D\u4F4E30%\uFF0C\u6301\u7EED2\u8F6E\u3002\u5168\u961F\u56DE\u590D18\u70B9\u6012\u6C14\u3002",
    active: {
      cost: 2,
      target: "enemy_col",
      power: 1.95,
      element: "thunder",
      ignoreShield: true,
      rageGrant: 18,
      statuses: [{ kind: "def_down", turns: 2, value: 0.3 }],
      vfx: "yuanshi_banner",
      summary: "\u6574\u5217\u7A7F\u76FE\u7834\u7532 \xB7 \u5168\u961F+18\u6012"
    }
  },
  merit_golden_lotus: {
    id: "merit_golden_lotus",
    name: "\u5341\u4E8C\u54C1\u529F\u5FB7\u91D1\u83B2",
    subtitle: "\u4E07\u6CD5\u4E0D\u4FB5 \xB7 \u9635\u773C\u91D1\u8EAB",
    tier: "supreme",
    path: "mystic",
    isMerit: true,
    artId: "merit_golden_lotus",
    lore: "\u6DF7\u6C8C\u9752\u83B2\u83B2\u5B50\u6240\u5316\u65E0\u4E0A\u9632\u5FA1\u529F\u5FB7\u81F3\u5B9D\uFF0C\u7AEF\u5750\u83B2\u53F0\u4E4B\u4E0A\u5219\u4E07\u52AB\u4E0D\u78E8\u3001\u8BF8\u90AA\u9000\u907F\uFF0C\u62A4\u6301\u9635\u773C\u7A33\u5982\u6CF0\u5C71\u3002",
    passiveName: "\u83B2\u53F0\u9547\u773C",
    passiveDesc: "\u4FDD\u62A4\u9635\u773C\u4E0E\u5F53\u524D\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u795E\u5C06\u3002\u6BCF\u4EBA\u9996\u6B21\u53D7\u4FDD\u62A4\u65F6\u53EF\u62B5\u6321 1 \u6B21\u7729\u6655\u6216\u5C01\u6CD5\u3002",
    passiveKey: "anchor_aegis",
    passiveVal: 0.22,
    activeName: "\u529F\u5FB7\u62A4\u4E16",
    activeDesc: "\u5341\u4E8C\u54C1\u529F\u5FB7\u91D1\u83B2\u7EFD\u653E\uFF0C\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u751F\u547D\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u51CF\u4F2422%\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      shieldMaxHpRatio: 0.26,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      allyStatuses: [{ kind: "def_up", turns: 2, value: 0.22 }],
      vfx: "nuwa_stones",
      summary: "\u91D1\u83B2\u62A4\u76FE \xB7 \u51C0\u5316\u6CBB\u7597 \xB7 \u51CF\u4F24"
    }
  },
  taiji_scroll: {
    id: "taiji_scroll",
    name: "\u592A\u6781\u56FE",
    subtitle: "\u9634\u9633\u5B9A\u5E8F \xB7 \u62A4\u6CD5\u7FFB\u76D8",
    tier: "supreme",
    path: "mystic",
    isMerit: true,
    artId: "taiji_scroll",
    lore: "\u5F00\u5929\u65A7\u65A7\u80CC\u6240\u5316\u65E0\u4E0A\u529F\u5FB7\u81F3\u5B9D\uFF0C\u5C55\u5377\u5316\u4F5C\u767D\u7389\u91D1\u6865\u5E73\u5B9A\u5730\u6C34\u706B\u98CE\uFF0C\u4E00\u9634\u4E00\u9633\u9006\u8F6C\u5371\u673A\u4E8E\u65E0\u5F62\u3002",
    passiveName: "\u9634\u9633\u62A4\u6CD5",
    passiveDesc: "\u589E\u5F3A\u62A4\u6CD5\u7684\u62A4\u76FE\u3001\u53CD\u51FB\u3001\u4FDD\u547D\u548C\u90E8\u5206\u56DE\u6012\u6548\u679C\uFF0C\u4F9D\u62A4\u6CD5\u79CD\u7C7B\u8FFD\u52A0\u51C0\u5316\u3001\u5145\u80FD\u6216\u6CBB\u7597\u3002",
    passiveKey: "guardian_empower",
    passiveVal: 0.35,
    activeName: "\u91D1\u6865\u5B9A\u5730\u6C34",
    activeDesc: "\u592A\u6781\u56FE\u5E73\u5B9A\u6218\u5C40\uFF0C\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u751F\u547D\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u3002\u51CF\u4F2418%\u3001\u63D0\u901F15%\uFF0C\u6301\u7EED2\u8F6E\u3002\u62BD1\u5F20\u724C\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      healMaxHpRatio: 0.18,
      shieldMaxHpRatio: 0.18,
      cleanseCount: 2,
      drawCards: 1,
      allyStatuses: [
        { kind: "def_up", turns: 2, value: 0.18 },
        { kind: "spd_up", turns: 2, value: 0.15 }
      ],
      vfx: "taiji_ink",
      summary: "\u51C0\u5316\u6CBB\u7597 \xB7 \u62A4\u76FE\u63D0\u901F \xB7 \u62BD1\u5F20"
    }
  },
  // ---------------------------------------------------------------------------
  // 混沌至宝 (CHAOS) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  chaos_bell: {
    id: "chaos_bell",
    name: "\u6DF7\u6C8C\u949F",
    subtitle: "\u4E1C\u7687\u9547\u754C \xB7 \u9E3F\u8499\u56DE\u7075",
    tier: "chaos",
    path: "martial",
    artId: "chaos_bell",
    lore: "\u53C8\u540D\u4E1C\u7687\u949F\uFF0C\u5F00\u5929\u65A7\u6240\u5316\u81F3\u9AD8\u795E\u949F\uFF0C\u949F\u4F53\u523B\u65E5\u6708\u661F\u8FB0\u3001\u5730\u6C34\u706B\u98CE\uFF0C\u949F\u58F0\u4E00\u8361\u53EF\u7981\u9522\u65F6\u7A7A\u3001\u9547\u538B\u9E3F\u8499\u6C14\u8FD0\u3002",
    passiveName: "\u9E3F\u8499\u949F\u97F5",
    passiveDesc: "\u6BCF\u8F6E\u9996\u5F20\u6D88\u8017\u81F3\u5C11 2 \u70B9\u7075\u529B\u7684\u724C\u53EF\u8FD4\u7075\u3002\u4E0E\u4E09\u624D\u5171\u9E23\u7684\u9996\u724C\u8FD4\u7075\u5171\u4EAB\u6BCF\u8F6E 1 \u6B21\u4E0A\u9650\u3002",
    passiveKey: "first_card_refund",
    passiveVal: 1,
    activeName: "\u4E1C\u7687\u9547\u9E3F\u8499",
    activeDesc: "\u949F\u58F0\u9547\u538B\u5168\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u9635\u5E76\u524A\u51CF25\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E24%\u653B\u51FB\u548C\u9632\u5FA12\u8F6E\u3002\u670965%\u6982\u7387\u7729\u6655\u4E3B\u76EE\u68071\u8F6E\u3002",
    active: {
      cost: 3,
      target: "all_enemies",
      power: 1.85,
      element: "earth",
      breakArray: true,
      rageDrain: 25,
      statuses: [
        { kind: "stun", turns: 1, value: 1, chance: 0.65, primaryOnly: true },
        { kind: "atk_down", turns: 2, value: 0.24 },
        { kind: "def_down", turns: 2, value: 0.24 }
      ],
      vfx: "golden_bell",
      summary: "\u5168\u4F53\u7834\u9635 \xB7 \u524A25\u6012 \xB7 \u964D\u653B\u7834\u7532"
    }
  },
  kaiti_axe: {
    id: "kaiti_axe",
    name: "\u5F00\u5929\u65A7",
    subtitle: "\u5288\u5206\u6E05\u6D4A \xB7 \u7EDD\u5883\u72C2\u6D8C",
    tier: "chaos",
    path: "martial",
    artId: "kaiti_axe",
    lore: "\u76D8\u53E4\u5927\u795E\u4E8E\u6DF7\u6C8C\u4E2D\u6267\u638C\u7684\u521B\u4E16\u7B2C\u4E00\u795E\u65A7\uFF0C\u4E00\u65A7\u5212\u5F00\u6E05\u6D4A\u9634\u9633\uFF0C\u8840\u6218\u6108\u70C8\u5219\u5F00\u5929\u4F1F\u529B\u6108\u76DB\u3002",
    passiveName: "\u76D8\u53E4\u8840\u52C7",
    passiveDesc: "\u795E\u5C06\u6C14\u8840\u4F4E\u4E8E 55% \u65F6\u63D0\u9AD8\u653B\u51FB\u3002",
    passiveKey: "low_hp_surge",
    passiveVal: 0.45,
    activeName: "\u4E00\u65A7\u5F00\u9E3F\u8499",
    activeDesc: "\u5F00\u5929\u65A7\u7A7F\u900F\u524D\u6392\uFF0C\u65E0\u89C6\u62A4\u76FE\u5BF9\u5355\u4F53\u9020\u6210{power}\u571F\u4F24\u5E76\u7834\u9635\u3002\u5168\u961F\u653B\u51FB\u63D0\u9AD824%\uFF0C\u66B4\u51FB\u7387\u63D0\u9AD818%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 3,
      target: "any_enemy",
      power: 2.55,
      element: "earth",
      pierceFront: true,
      ignoreShield: true,
      breakArray: true,
      allyStatuses: [
        { kind: "atk_up", turns: 2, value: 0.24 },
        { kind: "crit_up", turns: 2, value: 0.18 }
      ],
      vfx: "pangu_axe",
      summary: "\u7A7F\u76FE\u7834\u9635 \xB7 \u5168\u961F\u653B\u66B4\u63D0\u5347"
    }
  },
  chaos_green_lotus: {
    id: "chaos_green_lotus",
    name: "\u4E09\u5341\u516D\u54C1\u6DF7\u6C8C\u9752\u83B2",
    subtitle: "\u521B\u4E16\u83B2\u53F0 \xB7 \u5143\u7D20\u8D28\u53D8",
    tier: "chaos",
    path: "immortal",
    artId: "chaos_green_lotus",
    lore: "\u6DF7\u6C8C\u672A\u5F00\u65F6\u552F\u4E00\u5B55\u80B2\u7684\u521B\u4E16\u9752\u83B2\uFF0C\u4E09\u5341\u516D\u74E3\u83B2\u82B1\u5404\u6F14\u5730\u6C34\u706B\u98CE\u672C\u6E90\uFF0C\u4E00\u5FF5\u82B1\u5F00\u5373\u4EE4\u4E94\u884C\u8FDE\u643A\u53D1\u751F\u8D28\u53D8\u3002",
    passiveName: "\u9752\u83B2\u884D\u6CD5",
    passiveDesc: "\u5F3A\u5316\u5168\u961F\u4E94\u884C\u53CD\u5E94\uFF0C\u4F7F\u89E6\u53D1\u8005\u989D\u5916\u56DE\u6012\u3002",
    passiveKey: "element_reaction_mastery",
    passiveVal: 0.45,
    activeName: "\u521B\u4E16\u7075\u6F6E",
    activeDesc: "\u9752\u83B2\u6380\u8D77\u7075\u6F6E\uFF0C\u9020\u6210\u5168\u4F53{power}\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F\u4E0E\u707C\u70E7\uFF0C\u6301\u7EED2\u8F6E\u3002\u62BD2\u5F20\u724C\u5E76\u56DE\u590D1\u70B9\u7075\u529B\u3002",
    active: {
      cost: 2,
      target: "all_enemies",
      power: 1.45,
      element: "water",
      drawCards: 2,
      spiritGain: 1,
      statuses: [
        { kind: "wet", turns: 2, value: 1 },
        { kind: "burn", turns: 2, value: 0.35 }
      ],
      vfx: "boss_chaos_lotus",
      summary: "\u5168\u4F53\u5143\u7D20\u6F6E\u6C50 + \u62BD2\u724C + \u56DE1\u7075\u529B"
    }
  },
  annihilation_mill: {
    id: "annihilation_mill",
    name: "\u706D\u4E16\u5927\u78E8",
    subtitle: "\u5F52\u589F\u6CD5\u5219 \xB7 \u541E\u76FE\u566C\u6012",
    tier: "chaos",
    path: "immortal",
    artId: "annihilation_mill",
    lore: "\u6DF7\u6C8C\u5F52\u589F\u6DF1\u5904\u7684\u6BC1\u706D\u5947\u5B9D\uFF0C\u78E8\u76D8\u7F13\u8F6C\u4FBF\u5C06\u62A4\u8EAB\u7F61\u6C14\u4E0E\u6CD5\u529B\u5C3D\u6570\u78BE\u4F5C\u865A\u65E0\uFF0C\u4E13\u514B\u9AD8\u76FE\u4E0E\u9AD8\u6012\u5F3A\u654C\u3002",
    passiveName: "\u5F52\u589F\u91CD\u538B",
    passiveDesc: "\u4ECE\u7B2C 2 \u8F6E\u8D77\uFF0C\u8F6E\u521D\u5265\u79BB\u654C\u65B9\u5F53\u524D\u62A4\u76FE\u7684 20%\uFF0C\u524A\u51CF\u672A\u6EE1\u6012\u654C\u4EBA 10 \u70B9\u6012\u6C14\u3002\u5BF9\u65E0\u76FE\u654C\u4EBA\u9020\u6210\u989D\u5916\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "chaos_domination",
    passiveVal: 0.18,
    activeName: "\u4E07\u6CD5\u5F52\u589F\u78BE",
    activeDesc: "\u706D\u4E16\u5927\u78E8\u78BE\u538B\u5168\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u9A71\u65632\u4E2A\u589E\u76CA\uFF0C\u524A\u51CF35\u70B9\u6012\u6C14\u3002\u964D\u4F4E30%\u9632\u5FA12\u8F6E\uFF0C\u670970%\u6982\u7387\u5C01\u6CD51\u8F6E\u3002",
    active: {
      cost: 3,
      target: "all_enemies",
      power: 1.9,
      element: "earth",
      rageDrain: 35,
      dispelCount: 2,
      statuses: [
        { kind: "seal", turns: 1, value: 1, chance: 0.7 },
        { kind: "def_down", turns: 2, value: 0.3 }
      ],
      vfx: "boss_chaos_lotus",
      summary: "\u9A71\u6563\u5C01\u6CD5 \xB7 \u524A35\u6012 \xB7 \u7834\u7532"
    }
  },
  jade_disc_fate: {
    id: "jade_disc_fate",
    name: "\u9020\u5316\u7389\u789F",
    subtitle: "\u4E09\u5343\u5927\u9053 \xB7 \u5929\u9053\u5FAA\u73AF",
    tier: "chaos",
    path: "mystic",
    isMerit: true,
    artId: "jade_disc_fate",
    lore: "\u8BB0\u8F7D\u4E09\u5343\u5927\u9053\u6CD5\u5219\u7684\u6DF7\u6C8C\u7B2C\u4E00\u529F\u5FB7\u81F3\u5B9D\uFF0C\u9E3F\u94A7\u5408\u9053\u4E4B\u6839\u57FA\u3002\u789F\u8F6E\u8FD0\u8F6C\u5219\u6C14\u6570\u91CD\u5851\uFF0C\u724C\u5E93\u4E0E\u7075\u529B\u751F\u751F\u4E0D\u606F\u3002",
    passiveName: "\u4E09\u5343\u5927\u9053\u73AF",
    passiveDesc: "\u63D0\u9AD8\u5168\u961F\u653B\u51FB\u3001\u6C14\u8840\u4E0E\u901F\u5EA6\uFF0C\u51CF\u8F7B\u6240\u53D7\u4F24\u5BB3\u3002\u4ECE\u7B2C 2 \u8F6E\u8D77\uFF0C\u6BCF\u8F6E\u5F00\u59CB\u5168\u961F\u56DE\u590D 8 \u70B9\u6012\u6C14\u3002",
    passiveKey: "primordial_cycle",
    passiveVal: 0.16,
    activeName: "\u5929\u9053\u91CD\u6F14",
    activeDesc: "\u56DE\u590D2\u70B9\u7075\u529B\uFF0C\u62BD2\u5F20\u724C\uFF0C\u5168\u961F\u56DE\u590D15\u70B9\u6012\u6C14\u3002\u672C\u8F6E\u6BCF\u4EBA\u53EF\u62B5\u63211\u6B21\u81F4\u547D\u4F24\uFF0C\u6062\u590D24%\u751F\u547D\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
    active: {
      cost: 2,
      reusable: true,
      target: "all_allies",
      spiritGain: 2,
      drawCards: 2,
      rageGrant: 15,
      allyStatuses: [{ kind: "undying", turns: 1, value: 1 }],
      vfx: "treasure_manifest",
      summary: "\u56DE2\u7075\u529B + \u62BD2\u724C + \u5168\u961F+15\u6012\u4E0E\u4E0D\u5C48\uFF08\u53EF\u5FAA\u73AF\uFF09"
    }
  },
  hongmeng_ruler: {
    id: "hongmeng_ruler",
    name: "\u9E3F\u8499\u91CF\u5929\u5C3A",
    subtitle: "\u9E3F\u8499\u529F\u5FB7\u5C3A \xB7 \u4E08\u91CF\u5929\u5730",
    tier: "chaos",
    path: "mystic",
    isMerit: true,
    artId: "hongmeng_ruler",
    lore: "\u5F00\u5929\u529F\u5FB7\u7384\u9EC4\u4E4B\u6C14\u51DD\u5C31\u7684\u4E08\u5929\u7384\u5C3A\uFF0C\u6740\u4EBA\u4E0D\u6CBE\u56E0\u679C\uFF0C\u62A4\u4E16\u5219\u91D1\u5149\u4E07\u4E08\uFF0C\u4E43\u5929\u5730\u529F\u5FB7\u4E0E\u79E9\u5E8F\u4E4B\u8C61\u5F81\u3002",
    passiveName: "\u7384\u9EC4\u529F\u5FB7\u8D50",
    passiveDesc: "\u5F00\u573A\u4E3A\u5168\u961F\u51CF\u4F24 2 \u8F6E\u3002\u5168\u7A0B\u63D0\u9AD8\u5BF9\u9996\u9886\u7684\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "merit_blessing",
    passiveVal: 0.2,
    activeName: "\u529F\u5FB7\u91CF\u5929",
    activeDesc: "\u9E3F\u8499\u5C3A\u9707\u6151\u5168\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u964D\u4F4E22%\u653B\u51FB\u3002\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u751F\u547D\uFF0C\u83B7\u5F97\u751F\u547D\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u589E\u653B16%\u3001\u51CF\u4F2422%\u3002\u653B\u9632\u53D8\u5316\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_enemies",
      power: 1.35,
      element: "earth",
      dispelCount: 1,
      shieldMaxHpRatio: 0.24,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      statuses: [{ kind: "atk_down", turns: 2, value: 0.22 }],
      allyStatuses: [
        { kind: "def_up", turns: 2, value: 0.22 },
        { kind: "atk_up", turns: 2, value: 0.16 }
      ],
      vfx: "treasure_manifest",
      summary: "\u529F\u5FB7\u9707\u654C\u9A71\u6563 + \u5168\u961F\u8840\u76FE\u51C0\u5316\u4E0E\u653B\u9632\u53CC\u589E"
    }
  }
};
var ALL_TREASURE_IDS = Object.keys(TREASURES);
var activeDescriptions = /* @__PURE__ */ new Map();
function getTreasureActiveDescription(t, level = 1, refine = 1) {
  return scaledText(activeDescriptions.get(t.id) ?? t.activeDesc, t.active, getTreasureActiveMultiplier(level, refine));
}
for (const id of ALL_TREASURE_IDS) {
  const treasure = TREASURES[id];
  activeDescriptions.set(id, treasure.activeDesc);
  treasure.activeDesc = getTreasureActiveDescription(treasure);
}
function getTreasureActiveMultiplier(level = 1, refine = 1) {
  return 1 + (level - 1) * 0.03 + (refine - 1) * 0.08;
}
function getTreasurePassiveValue(treasure, level = 1, refine = 1) {
  if (treasure.passiveKey === "first_card_refund") {
    return treasure.passiveVal;
  }
  const lvScale = 1 + Math.max(0, level - 1) * 0.012;
  const refineScale = 1 + Math.max(0, refine - 1) * 0.08;
  const raw = Math.round(treasure.passiveVal * lvScale * refineScale * 1e4) / 1e4;
  if (treasure.passiveKey === "kill_momentum") return Math.min(0.36, raw);
  if (treasure.passiveKey === "anchor_aegis") return Math.min(0.32, raw);
  return raw;
}
var FULL_RESONANCE_PROFILES = {
  // 武道极境：+22%攻 / +14%暴击 / +15%增伤
  martial: {
    atkPct: 0.22,
    hpPct: 0,
    critBonus: 0.14,
    dmgBonus: 0.15,
    dmgReduce: 0,
    startRage: 0
  },
  // 仙法极境：+20%攻 / 开局+28怒 / 技能增伤+16%
  immortal: {
    atkPct: 0.2,
    hpPct: 0,
    critBonus: 0,
    dmgBonus: 0.16,
    dmgReduce: 0,
    startRage: 28
  },
  // 玄道极境：+22%攻 / +20%血 / 减伤+14% / 增伤+22% / 开局+24怒（厚重护阵兼备天道惩戒收割力）
  mystic: {
    atkPct: 0.22,
    hpPct: 0.2,
    critBonus: 0,
    dmgBonus: 0.22,
    dmgReduce: 0.14,
    startRage: 24
  }
};
function round2(n) {
  return Math.round(n * 100) / 100;
}
function formatPathBonusLabel(path2, b) {
  const parts2 = [];
  if (b.atkPct > 0) parts2.push(`\u653B+${Math.round(b.atkPct * 100)}%`);
  if (b.hpPct > 0) parts2.push(`\u8840+${Math.round(b.hpPct * 100)}%`);
  if (b.critBonus > 0) parts2.push(`\u66B4\u51FB+${Math.round(b.critBonus * 100)}%`);
  if (b.dmgBonus > 0) {
    parts2.push(path2 === "immortal" ? `\u6280\u80FD\u4F24+${Math.round(b.dmgBonus * 100)}%` : `\u589E\u4F24+${Math.round(b.dmgBonus * 100)}%`);
  }
  if (b.dmgReduce > 0) parts2.push(`\u51CF\u4F24+${Math.round(b.dmgReduce * 100)}%`);
  if (b.startRage > 0) parts2.push(`\u5F00\u5C40+${b.startRage}\u6012`);
  return parts2.length > 0 ? `${PATH_INFO[path2].shortName}\uFF1A${parts2.join(" / ")}` : `${PATH_INFO[path2].shortName}\uFF1A\u65E0\u52A0\u6210`;
}
function scalePathBonus(path2, factor) {
  if (factor <= 0) {
    return {
      atkPct: 0,
      hpPct: 0,
      critBonus: 0,
      dmgBonus: 0,
      dmgReduce: 0,
      startRage: 0,
      label: `${PATH_INFO[path2].shortName}\uFF1A\u65E0\u52A0\u6210`
    };
  }
  const base = FULL_RESONANCE_PROFILES[path2];
  const scaled = {
    atkPct: round2(base.atkPct * factor),
    hpPct: round2(base.hpPct * factor),
    critBonus: round2(base.critBonus * factor),
    dmgBonus: round2(base.dmgBonus * factor),
    dmgReduce: round2(base.dmgReduce * factor),
    startRage: Math.round(base.startRage * factor)
  };
  return {
    ...scaled,
    label: formatPathBonusLabel(path2, scaled)
  };
}
function computeResonance(equippedIds) {
  const counts = { martial: 0, immortal: 0, mystic: 0 };
  const validSlots = new Set(equippedIds.slice(0, MAX_RELICS));
  let total = 0;
  for (const id of validSlots) {
    if (!id) continue;
    const def = TREASURES[id];
    if (!def) continue;
    counts[def.path] += 1;
    total += 1;
  }
  const sortedPaths = ["martial", "immortal", "mystic"].sort((a, b) => counts[b] - counts[a]);
  const [p1, p2, p3] = sortedPaths;
  const c1 = counts[p1];
  const c2 = counts[p2];
  const c3 = counts[p3];
  if (total < 3) {
    const factorFor = (c) => c >= 2 ? 0.48 : c === 1 ? 0.22 : 0;
    const perPathBonus2 = {
      martial: scalePathBonus("martial", factorFor(counts.martial)),
      immortal: scalePathBonus("immortal", factorFor(counts.immortal)),
      mystic: scalePathBonus("mystic", factorFor(counts.mystic))
    };
    const need = 3 - total;
    return {
      pattern: "none",
      counts,
      primaryPath: c1 > 0 ? p1 : null,
      secondaryPath: c2 > 0 ? p2 : null,
      title: total === 0 ? "\u672A\u542F\u9053\u7EDF\u5171\u9E23" : `\u9053\u97F5\u521D\u805A\uFF08\u5DEE ${need} \u4EF6\u6210\u9635\uFF09`,
      summary: total === 0 ? "\u88C5\u5907 3 \u4EF6\u7075\u5B9D\u4EE5\u6FC0\u6D3B\u4E09\u7CFB\u5171\u9E23\uFF1A3-0-0 \u6781\u9053\u4E13\u7CBE / 2-1-0 \u53CC\u4FEE\u4E92\u6D4E / 1-1-1 \u4E09\u624D\u6DF7\u5143\u3002" : `\u5DF2\u611F\u5E94\u90E8\u5206\u7075\u5B9D\u9053\u97F5\uFF0C\u518D\u88C5\u5907 ${need} \u4EF6\u7075\u5B9D\u5373\u53EF\u5F7B\u5E95\u6FC0\u6D3B\u4E09\u7CFB\u5B8C\u6574\u5171\u9E23\uFF01`,
      perPathBonus: perPathBonus2
    };
  }
  if (total === MAX_RELICS) {
    const tri = c3 > 0;
    const pattern2 = c1 === 4 ? "4-0-0" : c1 === 3 ? "3-1-0" : c2 === 2 ? "2-2-0" : "2-1-1";
    const [name, summary] = {
      "4-0-0": ["\u6781\u9053\u5706\u6EE1", `${PATH_INFO[p1].name}\u72EC\u4EAB 112% \u5171\u9E23\u3002\u6BCF\u8F6E\u9996\u6B21\u8FDE\u51FA\u4E24\u5F20\u8BE5\u7CFB\u4E13\u5C5E\u724C\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "3-1-0": ["\u4E3B\u8F85\u76F8\u6210", `${PATH_INFO[p1].name}\u83B7\u5F97 100% \u5171\u9E23\uFF0C${PATH_INFO[p2].name}\u83B7\u5F97 38%\u3002\u6BCF\u8F6E\u9996\u6B21\u6309\u6B64\u987A\u5E8F\u8FDE\u51FA\u4E24\u7CFB\u4E13\u5C5E\u724C\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "2-2-0": ["\u53CC\u6781\u5E76\u7ACB", `${PATH_INFO[p1].name}\u4E0E${PATH_INFO[p2].name}\u5404\u83B7 68% \u5171\u9E23\u3002\u6BCF\u8F6E\u9996\u6B21\u8FDE\u51FA\u4E24\u7CFB\u5404\u4E00\u5F20\u4E13\u5C5E\u724C\uFF0C\u987A\u5E8F\u4E0D\u9650\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "2-1-1": ["\u4E09\u624D\u5F52\u5143", `${PATH_INFO[p1].name}\u83B7\u5F97 68% \u5171\u9E23\uFF0C\u5176\u4F59\u4E24\u7CFB\u5404\u83B7 42%\u3002\u9996\u8F6E\u9996\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD8 1 \u7075\u529B\uFF0C\u4E94\u884C\u53CD\u5E94\u6536\u76CA\u63D0\u9AD8 28%\u3002`]
    }[pattern2];
    const bonus = (path2) => scalePathBonus(path2, [0, tri ? 0.42 : 0.38, 0.68, 1, 1.12][counts[path2]]);
    return {
      pattern: pattern2,
      counts,
      primaryPath: p1,
      secondaryPath: tri || !c2 ? null : p2,
      title: `${name} \xB7 ${PATH_INFO[p1].shortName}${c1}${c2 ? PATH_INFO[p2].shortName + c2 : ""}${tri ? PATH_INFO[p3].shortName + c3 : ""} (${pattern2})`,
      summary,
      perPathBonus: { martial: bonus("martial"), immortal: bonus("immortal"), mystic: bonus("mystic") },
      triSynergyBonus: tri ? triSynergy() : void 0
    };
  }
  if (c1 === 3) {
    const perPathBonus2 = {
      martial: scalePathBonus("martial", p1 === "martial" ? 1 : 0),
      immortal: scalePathBonus("immortal", p1 === "immortal" ? 1 : 0),
      mystic: scalePathBonus("mystic", p1 === "mystic" ? 1 : 0)
    };
    const pName = PATH_INFO[p1].name;
    return {
      pattern: "3-0-0",
      counts,
      primaryPath: p1,
      secondaryPath: null,
      title: `\u6781\u9053\u4E13\u7CBE \xB7 \u4E09${PATH_INFO[p1].shortName}\u5171\u9E23 (3-0-0)`,
      summary: `${pName}\u795E\u5C06\u83B7\u5F97\u6EE1\u989D\u6781\u5883\u52A0\u6301\uFF08${perPathBonus2[p1].label}\uFF09\uFF0C\u5176\u4F59\u4E24\u7CFB\u65E0\u5171\u9E23\u52A0\u6210\u3002`,
      perPathBonus: perPathBonus2
    };
  }
  if (c1 === 2 && c2 === 1) {
    const perPathBonus2 = {
      martial: scalePathBonus("martial", p1 === "martial" ? 0.68 : p2 === "martial" ? 0.38 : 0),
      immortal: scalePathBonus("immortal", p1 === "immortal" ? 0.68 : p2 === "immortal" ? 0.38 : 0),
      mystic: scalePathBonus("mystic", p1 === "mystic" ? 0.68 : p2 === "mystic" ? 0.38 : 0)
    };
    return {
      pattern: "2-1-0",
      counts,
      primaryPath: p1,
      secondaryPath: p2,
      title: `\u53CC\u4FEE\u4E92\u6D4E \xB7 ${PATH_INFO[p1].shortName}\u4E3B${PATH_INFO[p2].shortName}\u8F85 (2-1-0)`,
      summary: `\u4E3B\u4FEE${PATH_INFO[p1].shortName}(68%\u5171\u9E23)\u517C\u987E${PATH_INFO[p2].shortName}(38%\u5171\u9E23)\uFF0C\u653B\u5B88\u8854\u63A5\u7075\u52A8\u7A33\u5065\u3002`,
      perPathBonus: perPathBonus2
    };
  }
  const pattern = c1 === 1 && c2 === 1 && c3 === 1 ? "1-1-1" : "none";
  const perPathBonus = {
    martial: scalePathBonus("martial", 0.42),
    immortal: scalePathBonus("immortal", 0.42),
    mystic: scalePathBonus("mystic", 0.42)
  };
  return {
    pattern,
    counts,
    primaryPath: null,
    secondaryPath: null,
    title: "\u4E09\u624D\u6DF7\u5143 \xB7 \u4E07\u6CD5\u5F52\u5B97 (1-1-1)",
    summary: "\u4E09\u7CFB\u5171\u4EAB 42% \u5171\u9E23\u3002\u9996\u8F6E\u7B2C\u4E00\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD8 1 \u7075\u529B\uFF0C\u4E94\u884C\u53CD\u5E94\u6536\u76CA\u63D0\u9AD8 28%\u3002",
    perPathBonus,
    triSynergyBonus: triSynergy()
  };
}
function triSynergy() {
  return {
    firstCardSpiritRefund: true,
    reactionMultBonus: 0.28,
    label: "\u9996\u8F6E\u9996\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD81\u7075\u529B \xB7 \u4E94\u884C\u53CD\u5E94+28%"
  };
}
var TREASURE_PACK_TIERS = {
  postnatal: {
    id: "postnatal",
    name: "\u540E\u5929\u79D8\u5323",
    subtitle: "\u5185\u542B 3 \u4EF6\u7075\u5B9D",
    costJade: 120,
    itemsPerPack: 3,
    weights: { postnatal: 64, innate: 28, supreme: 7, chaos: 1 }
  },
  innate: {
    id: "innate",
    name: "\u5148\u5929\u5B9D\u5323",
    subtitle: "4 \u4EF6 \xB7 \u5FC5\u6709\u5148\u5929\u7075\u5B9D\u4EE5\u4E0A",
    costJade: 240,
    itemsPerPack: 4,
    weights: { postnatal: 24, innate: 50, supreme: 21, chaos: 5 },
    guaranteeMinTier: "innate"
  },
  chaos_vault: {
    id: "chaos_vault",
    name: "\u9E3F\u8499\u6DF7\u6C8C\u5323",
    subtitle: "5 \u4EF6 \xB7 \u5FC5\u6709\u5148\u5929\u81F3\u5B9D\u4EE5\u4E0A",
    costJade: 480,
    itemsPerPack: 5,
    weights: { postnatal: 0, innate: 42, supreme: 40, chaos: 18 },
    guaranteeMinTier: "supreme"
  }
};
var POOL_BY_TIER = {
  postnatal: [],
  innate: [],
  supreme: [],
  chaos: []
};
for (const id of ALL_TREASURE_IDS) {
  POOL_BY_TIER[TREASURES[id].tier].push(id);
}
var TIER_RANK = {
  postnatal: 0,
  innate: 1,
  supreme: 2,
  chaos: 3
};
function rollTreasurePack(tierId, pitySupreme, pityChaos, ownedIds, rng2 = Math.random) {
  const pack = TREASURE_PACK_TIERS[tierId];
  const pulls = [];
  let pSup = pitySupreme;
  let pChaos = pityChaos;
  let maxRankInPack = -1;
  for (let i = 0; i < pack.itemsPerPack; i++) {
    pSup += 1;
    pChaos += 1;
    const isLast = i === pack.itemsPerPack - 1;
    let rolledTier = "postnatal";
    if (pChaos >= 20) {
      rolledTier = "chaos";
      pChaos = 0;
      pSup = 0;
    } else if (isLast && pack.guaranteeMinTier !== void 0 && (pSup < 6 || TIER_RANK[pack.guaranteeMinTier] >= TIER_RANK.supreme) && maxRankInPack < TIER_RANK[pack.guaranteeMinTier]) {
      rolledTier = pack.guaranteeMinTier;
      if (rolledTier === "supreme" && rng2() < 0.28) {
        rolledTier = "chaos";
      } else if (rolledTier === "innate" && rng2() < 0.22) {
        rolledTier = "supreme";
      }
    } else if (pSup >= 6) {
      rolledTier = rng2() < 0.22 ? "chaos" : "supreme";
      pSup = 0;
    } else {
      const totalWeight = pack.weights.postnatal + pack.weights.innate + pack.weights.supreme + pack.weights.chaos;
      let roll = rng2() * totalWeight;
      for (const tier of TREASURE_TIER_ORDER) {
        roll -= pack.weights[tier];
        if (roll < 0) {
          rolledTier = tier;
          break;
        }
      }
    }
    if (TIER_RANK[rolledTier] >= TIER_RANK.supreme) pSup = 0;
    if (rolledTier === "chaos") pChaos = 0;
    if (TIER_RANK[rolledTier] > maxRankInPack) {
      maxRankInPack = TIER_RANK[rolledTier];
    }
    const pool = POOL_BY_TIER[rolledTier];
    const unowned = pool.filter((id) => !ownedIds.has(id));
    const chosenPool = unowned.length > 0 && rng2() < 0.72 ? unowned : pool;
    const treasureId = chosenPool[Math.floor(rng2() * chosenPool.length) % chosenPool.length];
    const def = TREASURES[treasureId];
    const isNew = !ownedIds.has(treasureId);
    ownedIds.add(treasureId);
    const tierMeta = TREASURE_TIER_INFO[rolledTier];
    pulls.push({
      treasureId,
      tier: rolledTier,
      path: def.path,
      isMerit: Boolean(def.isMerit),
      isNew,
      growthGained: isNew ? 0 : duplicateGrowth(tierMeta.shardValue, tierMeta.essenceValue)
    });
  }
  pulls.sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);
  return {
    pulls,
    nextPitySupreme: pSup,
    nextPityChaos: pChaos
  };
}

// src/engine/progression.ts
function growthCap(kind) {
  return kind === "deity" ? 50 : 20;
}
function growthRank(kind, level) {
  if (!Number.isFinite(level)) return 1;
  return 1 + Math.min(4, Math.max(0, Math.floor(level / (kind === "deity" ? 10 : 5))));
}
function growthCost(kind, level) {
  if (!Number.isInteger(level) || level < 1 || level >= growthCap(kind)) return 0;
  return kind === "deity" ? 35 + 5 * level : kind === "treasure" ? 70 + 15 * level : 0;
}
function applyGrowthRank(owned) {
  if ("refine" in owned) {
    owned.refine = Math.max(owned.refine, growthRank("treasure", owned.level));
  } else {
    const rank = growthRank("deity", owned.level);
    owned.realm = Math.max(owned.realm, rank - 1);
    owned.stars = Math.max(owned.stars, rank);
    owned.skillLv = Math.max(owned.skillLv, rank);
  }
}
function advanceGrowth(save, kind, id, count2) {
  if (!Number.isSafeInteger(count2) || count2 <= 0 || !Number.isSafeInteger(save.gold) || save.gold < 0) return false;
  if (kind !== "deity" && kind !== "treasure") return false;
  const inventory = kind === "deity" ? save.roster : save.treasures;
  if (!Object.hasOwn(inventory, id) || (kind === "deity" ? !DEITIES[id]?.playable : !Object.hasOwn(TREASURES, id))) return false;
  const item = inventory[id];
  if (!item || item.id !== id || !Number.isInteger(item.level) || item.level < 1 || count2 > growthCap(kind) - item.level || "refine" in item !== (kind === "treasure")) return false;
  const ranks = "refine" in item ? [item.refine] : [item.stars, item.skillLv, item.realm + 1];
  if (ranks.some((rank) => !Number.isInteger(rank) || rank < 1 || rank > 5)) return false;
  let cost = 0;
  for (let i = 0; i < count2; i++) cost += growthCost(kind, item.level + i);
  if (cost > save.gold) return false;
  save.gold -= cost;
  item.level += count2;
  applyGrowthRank(item);
  return true;
}
function computeDeityStats(owned) {
  const def = DEITIES[owned.id];
  if (!def) {
    return { hp: 1e3, atk: 120, def: 80, spd: 100, crit: 0.15, critDmg: 1.5 };
  }
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const path2 = owned.awakened && ASCENSIONS[owned.id];
  const ascent = path2 ? { gold: 1.27, prism: 1.32, legend: 1.39, origin: 1.29 }[path2.rank] : 1;
  const mult = lvScale * starScale * realmScale * ascent;
  const hp = Math.round(def.baseStats.hp * mult);
  const atk = Math.round(def.baseStats.atk * mult);
  const armor = Math.round(def.baseStats.def * (1 + (owned.level - 1) * 0.068) * starScale * realmScale * ascent);
  const spd = Math.round(def.baseStats.spd + owned.realm * 3 + (owned.stars - 1) * 2);
  const crit = Math.min(0.85, def.baseStats.crit + (owned.stars - 1) * 0.025 + owned.realm * 0.015);
  const critDmg = def.baseStats.critDmg + (owned.stars - 1) * 0.06 + (owned.skillLv - 1) * 0.04;
  return { hp, atk, def: armor, spd, crit, critDmg };
}

// src/engine/autoPlanner.ts
var forecast = Symbol("public combat projection");
function isForecast(state) {
  return forecast in state;
}
function isAdverse(state) {
  return state[forecast] === "adverse";
}
function forecastCrit(state, chance, enemy) {
  if (!isAdverse(state)) return chance;
  return enemy ? Math.min(0.95, chance + 0.12) : chance * 0.84;
}
function publicPosition(state, adverse = false) {
  return {
    [forecast]: adverse ? "adverse" : "mean",
    stageId: state.stageId,
    scene: state.scene,
    round: state.round,
    phase: state.phase,
    seed: 0,
    rngState: 0,
    winner: null,
    units: state.units.map((u) => ({
      uid: u.uid,
      deityId: u.deityId,
      team: u.team,
      slot: u.slot,
      level: u.level,
      stars: u.stars,
      realm: u.realm,
      skillLv: u.skillLv,
      awakened: u.team === "player" && u.awakened === true,
      path: u.path,
      element: u.element,
      isBoss: u.isBoss,
      bossPhase: u.bossPhase,
      bossMaxPhases: u.bossMaxPhases,
      maxHp: u.maxHp,
      hp: u.hp,
      atk: u.atk,
      def: u.def,
      spd: u.spd,
      crit: u.crit,
      critDmg: u.critDmg,
      rage: u.rage,
      alive: u.alive,
      statuses: u.statuses.map((s) => ({ ...s })),
      passiveUsed: u.passiveUsed,
      passiveStacks: u.passiveStacks,
      intent: u.intent,
      creationStacks: u.creationStacks,
      exclusiveOverride: u.team === "player" ? u.exclusiveOverride : null,
      plannedAction: u.team === "player" ? u.plannedAction : "basic",
      statsDealt: 0,
      statsTaken: 0,
      statsHealed: 0,
      statsShielded: 0,
      exclusiveCasts: 0
    })),
    // Definitions and intents are immutable during card play and execution.
    playerSynergies: state.playerSynergies,
    enemySynergies: state.enemySynergies,
    equippedTreasureIds: state.equippedTreasureIds,
    equippedTreasureLevels: state.equippedTreasureLevels,
    resonance: state.resonance,
    spirit: state.spirit,
    maxSpirit: state.maxSpirit,
    hand: state.hand.map((c) => ({ ...c })),
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    tuckUsedThisRound: state.tuckUsedThisRound,
    cardsPlayedThisRound: state.cardsPlayedThisRound,
    previousExclusivePath: state.previousExclusivePath,
    reusablePlayedUidsThisRound: [...state.reusablePlayedUidsThisRound],
    nextRoundSpiritPenalty: state.nextRoundSpiritPenalty,
    nextSpiritBonus: state.nextSpiritBonus,
    roundProcs: { ...state.roundProcs },
    ccImmunityUsedUids: [...state.ccImmunityUsedUids],
    zhaoWealthStacks: state.zhaoWealthStacks,
    enemyWealthStacks: state.enemyWealthStacks,
    playerArray: state.playerArray && { ...state.playerArray },
    enemyArray: state.enemyArray && { ...state.enemyArray },
    playerGuardian: state.playerGuardian && { ...state.playerGuardian },
    enemyGuardian: null,
    roundTriggerCounts: { ...state.roundTriggerCounts },
    totalCardsPlayed: 0,
    totalExclusivesPlayed: 0,
    totalTreasuresActivated: 0,
    totalArraysDeployed: 0,
    totalGuardiansTriggered: 0,
    totalReactionsTriggered: 0,
    log: []
  };
}
function unitValue(u, urgency, press) {
  if (!u.alive) return 0;
  const hp = u.hp / u.maxHp;
  const boss = u.isBoss;
  const player = u.team === "player";
  const support = DEITIES[u.deityId]?.role === "support";
  let value = player ? 1.02 : 0.68;
  const safe = player ? Math.min(1, Math.max(0, (hp - 0.55) / 0.35)) : 0;
  const protection = 1 - safe * 0.84 * urgency;
  value += hp * (boss ? press ? 6.7 : 3.7 : player ? 1 : press ? 2.18 : 1.18);
  if (player) value -= Math.max(0, hp - 0.72) * 0.8 * urgency;
  value += Math.min(0.18, hp) * 0.8;
  if (support) value += 0.2;
  if (u.creationStacks) {
    value += (u.creationStacks * 0.018 + (u.creationStacks >= 3 ? 0.05 : 0)) * protection;
    if (u.creationStacks >= CREATION_MAX) value += hp < 0.45 ? 0.36 : 0.15;
  }
  value += u.rage / 100 * 0.22 + (u.rage >= 100 ? boss ? 0.45 : 0.14 : 0);
  for (const s of u.statuses) {
    if (!s.turns) continue;
    switch (s.kind) {
      case "shield":
        value += s.value / u.maxHp * (boss ? 2.5 : 0.42 * protection);
        break;
      case "undying":
        value += hp < 0.45 ? 0.35 : 0.09 * protection;
        break;
      case "regen":
        value += Math.min(1 - hp, s.value) * 0.75;
        break;
      case "stun":
        value -= 0.4;
        break;
      case "seal":
        value -= u.rage >= 95 ? 0.22 : 0.025;
        break;
      case "burn": {
        const fraction = s.burnLayers?.reduce((damage, layer) => damage + Math.min(0.055, layer.cap / u.maxHp), 0) ?? 0.055 * s.stacks;
        value -= Math.min(hp, fraction) * (boss ? 3 : 1);
        break;
      }
      case "def_up":
        value += s.value * 0.32 * protection;
        break;
      case "atk_up":
      case "crit_up":
        value += s.value * 0.32;
        break;
      case "weak_spot":
      case "atk_down":
      case "def_down":
        value -= s.value * (boss ? 0.72 : 0.32);
        break;
      case "sword_mark":
        value -= s.stacks * 0.055;
        break;
      case "duel":
        value -= s.stacks * (boss ? 0.047 : 0.023);
        break;
      case "heartlink":
        value += s.stacks * 0.039 + Number(s.stacks === 3 && hp < 0.55) * 0.11;
        break;
      case "reserve":
        value += s.stacks * (u.rage >= 65 ? 0.045 : 0.023);
        break;
      case "wet":
      case "shock":
        value -= 0.022;
        break;
    }
  }
  return value;
}
function boardValue(state, press) {
  if (state.winner === "player") return 1e3;
  let value = state.winner === "enemy" ? -1e3 : 0;
  const urgency = press ? Math.min(1, Math.max(0, (state.round - 9) / 14)) : 0;
  for (const u of state.units) value += unitValue(u, urgency, press) * (u.team === "player" ? 1 : -1);
  for (const arr of [state.playerArray, state.enemyArray]) {
    if (!arr) continue;
    const anchor = state.units.find((u) => u.uid === arr.anchorUid);
    if (!anchor?.alive) continue;
    const risk = anchor.hp / anchor.maxHp < 0.24 ? 0.35 : 0;
    value += (0.19 * arr.turnsLeft - risk) * (arr.team === "player" ? 1 : -1);
  }
  return value + state.zhaoWealthStacks * 0.04 + ((state.nextSpiritBonus ?? 0) - state.nextRoundSpiritPenalty) * 0.11;
}
function reserveCost(state, card) {
  if (card.reusable) return 8e-3;
  let cost = 0.062 + 0.036 * card.cost;
  const skill = card.category === "deity" ? DEITIES[card.sourceId].exclusive.skill : null;
  if (skill) {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
    if (owner?.plannedAction === "ultimate") cost += 0.22;
    if (owner?.statuses.some((s) => s.kind === "stun" || s.kind === "seal")) cost += 0.8;
    if ((skill.id === "nuwa_ex" || skill.id === "guanyin_ex") && !state.units.some((u) => u.team === "player" && !u.alive)) cost += 0.55;
  }
  const breaksArray = card.sourceId === "art_break_array" || skill?.breakArray || TREASURES[card.sourceId]?.active.breakArray;
  if (breaksArray && state.units.some((u) => u.alive && u.isBoss && u.bossPhase < u.bossMaxPhases)) {
    const future = card.sourceId === "art_break_array" ? 0.55 : 0.16;
    if (!state.enemyArray) cost += future;
    else if (state.enemyArray.turnsLeft === 1) cost += future * 0.5;
  }
  return cost;
}
var MAX_PLIES = 5;
var BEAM_WIDTH = 4;
var MAX_VISITS = 48;
function* searchTurn(state, play, resolve) {
  const empty2 = { sequence: [], explored: 0, passValue: 0, value: 0 };
  if (state.phase !== "player_planning" || !state.hand.some((c) => c.cost <= state.spirit && !c.sealed)) return empty2;
  const available = state.drawPile.length + state.discardPile.length;
  const ifHeld = Math.min(3, available, 7 - state.hand.length);
  const risk = state.units.some((u) => u.alive && (u.team === "player" ? u.hp < u.maxHp * 0.35 : u.intent?.actionKind === "ultimate"));
  const initial = publicPosition(state, risk);
  const press = state.units.every((u) => u.team !== "player" || u.alive && u.hp >= 0.8 * u.maxHp && u.hp + (u.statuses.find((st) => st.kind === "shield")?.value ?? 0) >= 1.08 * u.maxHp);
  const evaluate = (s) => {
    if (s.winner) return boardValue(s, press);
    const arena = publicPosition(s, risk);
    if (!arena.winner && arena.phase !== "finished") resolve(arena);
    return boardValue(arena, press);
  };
  const passValue = evaluate(initial);
  const plan = { ...empty2, value: passValue, passValue };
  if (passValue >= 1e3) return plan;
  yield;
  let frontier = [{ state: initial, sequence: [], mask: 0, cost: 0, draw: 0, value: passValue }];
  const maxDepth = Math.min(initial.hand.length, MAX_PLIES, 8 - state.cardsPlayedThisRound);
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const next = /* @__PURE__ */ new Map();
    for (const branch of frontier) {
      for (const [i, card] of initial.hand.entries()) {
        if (branch.mask & 1 << i || card.cost > branch.state.spirit || card.sealed) continue;
        const position = publicPosition(branch.state, risk);
        if (!play(position, card.uid).ok) continue;
        const sequence = [...branch.sequence, card.uid];
        const mask = branch.mask | 1 << i;
        const cost = branch.cost + reserveCost(branch.state, card) * Math.min(1, Math.max(0, ROUND_LIMIT - state.round) / 5);
        const art = SECRET_SCROLLS[card.sourceId]?.artEffect;
        const requested = art?.kind === "spirit_draw" ? art.secondaryValue ?? 1 : TREASURES[card.sourceId]?.active.drawCards ?? 0;
        const draw = Math.min(available, 7 - position.hand.length, branch.draw + requested);
        const board = evaluate(position);
        const nextDraw = Math.min(3, available - draw, 7 - position.hand.length - draw);
        const drawBonus = draw * (position.spirit ? 0.085 : 0.02) + (nextDraw - ifHeld) * 0.055;
        const paired = position.roundProcs?.duoRefund && !initial.roundProcs?.duoRefund;
        const value = board - cost + (board < 1e3 ? drawBonus + (paired ? 0.055 : 0) : 0);
        if (value > plan.value + 1e-6) {
          plan.value = value;
          plan.sequence = sequence;
        }
        if (!position.winner && value > (next.get(mask)?.value ?? -Infinity)) {
          next.set(mask, { state: position, sequence, mask, cost, draw, value });
        }
        plan.explored++;
        if (plan.explored >= MAX_VISITS) return plan;
        yield;
      }
    }
    if (plan.value > 900) break;
    frontier = [...next.values()].sort(
      (a, b) => b.value + b.state.spirit * 0.055 - (a.value + a.state.spirit * 0.055) || a.mask - b.mask
    ).slice(0, BEAM_WIDTH);
  }
  return plan;
}

// src/engine/battleEngine.ts
function nextRand(state) {
  if (isForecast(state)) return 0.5;
  let t = state.rngState += 1831565813;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function shuffleDeterministic(state, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(state) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function isFrontRow(unit) {
  return unit.team === "player" ? unit.slot <= 2 : unit.slot >= 3;
}
function getRowIndex(unit) {
  return unit.slot <= 2 ? 0 : 1;
}
function getColIndex(unit) {
  return unit.slot % 3;
}
function getStatus(unit, kind) {
  return unit.statuses.find((s) => s.kind === kind && s.turns > 0);
}
function getShieldTotal(unit) {
  return getStatus(unit, "shield")?.value ?? 0;
}
function hasGift(unit, id) {
  return unit.team === "player" && unit.awakened === true && unit.deityId === id;
}
function opposite(side) {
  return side === "player" ? "enemy" : "player";
}
function livingHero(state, id, awakened = false, side = "player") {
  return state.units.find((u) => u.team === side && u.deityId === id && u.alive && u.hp > 0 && (!awakened || u.awakened));
}
function teamProc(state, team, key, cap = 1) {
  return takeProc(state, team === "enemy" ? "enemy:" + key : key, cap);
}
function wealth(state, team) {
  return team === "player" ? state.zhaoWealthStacks : state.enemyWealthStacks ?? 0;
}
function markGift(cast) {
  cast.awakening = AWAKENING_GIFTS[cast.deityId].name;
}
function takeProc(state, key, limit = 1) {
  const used = state.roundProcs ??= {};
  const count2 = used[key] ?? 0;
  if (count2 >= limit) return false;
  used[key] = count2 + 1;
  return true;
}
function isDebuff(kind) {
  return kind === "burn" || kind === "shock" || kind === "wet" || kind === "stun" || kind === "seal" || kind === "atk_down" || kind === "def_down" || kind === "spd_down" || kind === "weak_spot" || kind === "sword_mark" || kind === "duel";
}
function isBuff(kind) {
  return kind === "shield" || kind === "atk_up" || kind === "def_up" || kind === "spd_up" || kind === "crit_up" || kind === "undying" || kind === "thorns" || kind === "taunt" || kind === "regen" || kind === "reserve";
}
var STATUS_CN = {
  heartlink: "\u8865\u5929\u5951",
  duel: "\u6597\u75D5",
  reserve: "\u84C4\u52BF",
  shield: "\u62A4\u76FE",
  burn: "\u707C\u70E7",
  shock: "\u611F\u7535",
  wet: "\u6F6E\u6E7F",
  stun: "\u7729\u6655",
  seal: "\u5C01\u6CD5",
  taunt: "\u5632\u8BBD",
  atk_up: "\u653B+",
  atk_down: "\u653B-",
  def_up: "\u62A4\u4F53",
  def_down: "\u7834\u7532",
  spd_up: "\u901F+",
  spd_down: "\u7F13\u901F",
  crit_up: "\u66B4+",
  sword_mark: "\u5251\u5370",
  weak_spot: "\u7834\u7EFD",
  undying: "\u514D\u6B7B",
  thorns: "\u8346\u68D8",
  regen: "\u518D\u751F"
};
function computeSynergies(deityIds) {
  const counts = { primordial: 0, chan: 0, jie: 0, west: 0 };
  for (const id of deityIds) {
    const def = DEITIES[id];
    if (def) counts[def.faction] += 1;
  }
  const res = [];
  Object.keys(FACTION_INFO).forEach((fid) => {
    const info = FACTION_INFO[fid];
    const count2 = counts[fid];
    if (count2 > 0) {
      const tier = count2 >= info.tier2Need ? 2 : count2 >= info.tier1Need ? 1 : 0;
      res.push({
        faction: fid,
        count: count2,
        tier,
        name: info.name,
        bonusText: tier === 2 ? info.tier2Desc : tier === 1 ? info.tier1Desc : `\u9700${info.tier1Need}\u4EBA\u6FC0\u6D3B`
      });
    }
  });
  return res.sort((a, b) => b.tier - a.tier || b.count - a.count);
}
function getSynergyTier(syns, faction) {
  return syns.find((s) => s.faction === faction)?.tier ?? 0;
}
function getTeamTreasurePassive(state, key) {
  for (const tid of state.equippedTreasureIds) {
    const tdef = TREASURES[tid];
    if (tdef && tdef.passiveKey === key) {
      const lv = state.equippedTreasureLevels[tid] || { level: 1, refine: 1 };
      return {
        treasureId: tid,
        name: tdef.name,
        val: getTreasurePassiveValue(tdef, lv.level, lv.refine)
      };
    }
  }
  return null;
}
function getFormationDetails(state, scrollId, team = "player") {
  const spec = SECRET_SCROLLS[scrollId]?.arraySpec;
  if (!spec) return null;
  const fortify = team === "player" ? getTeamTreasurePassive(state, "array_fortify")?.val ?? 0 : 0;
  return describeFormation(spec.effectKey, fortify, team === "enemy");
}
function activeFormation(state, scrollId, anchor, name) {
  const def = SECRET_SCROLLS[scrollId];
  const { effectKey, propId } = def.arraySpec;
  const spec = getFormationDetails(state, scrollId, anchor.team);
  return {
    scrollId,
    name: name ?? def.name,
    team: anchor.team,
    anchorUid: anchor.uid,
    effectKey,
    turnsLeft: spec.duration,
    propId,
    backlashDesc: spec.backlashDesc,
    teamBonusDesc: spec.teamBonusDesc,
    anchorBonusDesc: spec.anchorBonusDesc
  };
}
function deployPlayerArray(state, scrollId, anchor, events, caster) {
  const replaced = state.playerArray?.name;
  const array = activeFormation(state, scrollId, anchor);
  if (caster) array.turnsLeft = 2;
  state.playerArray = array;
  state.totalArraysDeployed += 1;
  events.push({ type: "array_deployed", array: { ...array }, replaced });
  addStatus(state, anchor, caster?.uid ?? "array", { kind: "shield", turns: 2, value: Math.round(anchor.maxHp * 0.14) }, events);
  if (array.effectKey === "bagua_iron_array") {
    addStatus(state, anchor, "array", { kind: "taunt", turns: 2, value: 1 }, events);
    addStatus(state, anchor, "array", { kind: "thorns", turns: 2, value: 0.3 }, events);
  }
}
function getGuardianDetails(state, scrollId) {
  const spec = SECRET_SCROLLS[scrollId]?.guardianSpec;
  if (!spec) return null;
  const boost = getTeamTreasurePassive(state, "guardian_empower")?.val ?? 0;
  return describeGuardian(spec.effectKey, boost);
}
function getTeamArray(state, team) {
  return team === "player" ? state.playerArray : state.enemyArray;
}
function setTeamArray(state, team, arr) {
  if (team === "player") state.playerArray = arr;
  else state.enemyArray = arr;
}
function getTeamGuardian(state, team) {
  return team === "player" ? state.playerGuardian : state.enemyGuardian;
}
function setTeamGuardian(state, team, g) {
  if (team === "player") state.playerGuardian = g;
  else state.enemyGuardian = g;
}
function getEffectiveSpd(state, unit) {
  let spd = unit.spd;
  const up = getStatus(unit, "spd_up");
  const dn = getStatus(unit, "spd_down");
  if (up) spd *= 1 + up.value;
  if (dn) spd *= Math.max(0.55, 1 - dn.value);
  if (unit.team === "player") {
    const cycleT = getTeamTreasurePassive(state, "primordial_cycle");
    if (cycleT) spd *= 1 + cycleT.val * 0.6;
  }
  const oppArr = getTeamArray(state, unit.team === "player" ? "enemy" : "player");
  if (oppArr?.effectKey === "jiuqu_yellow_array") {
    const fort = oppArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1;
    spd *= Math.max(0.7, 1 - 0.14 * fort);
  }
  if (state.units.some((u) => u.alive && u.team === unit.team && u.deityId === "jiang_ziya")) {
    spd *= 1.08;
  }
  return Math.max(40, Math.round(spd));
}
function getEffectiveAtk(state, unit) {
  let atk = unit.atk;
  const up = getStatus(unit, "atk_up");
  const dn = getStatus(unit, "atk_down");
  if (up) atk *= 1 + up.value;
  if (dn) atk *= Math.max(0.6, 1 - dn.value);
  if (unit.team === "player") {
    const rb = state.resonance.perPathBonus[unit.path];
    if (rb && rb.atkPct > 0) atk *= 1 + rb.atkPct;
    const cycleT = getTeamTreasurePassive(state, "primordial_cycle");
    if (cycleT) atk *= 1 + cycleT.val;
    const thornsT = getTeamTreasurePassive(state, "shield_thorns");
    if (thornsT && getShieldTotal(unit) > 0) atk *= 1 + thornsT.val * 0.45;
  }
  const coins = wealth(state, unit.team);
  if (coins >= 2 && livingHero(state, "zhao_gongming", false, unit.team))
    atk *= 1 + Math.min(0.18, Math.floor(coins / 2) * 0.06);
  const myArr = getTeamArray(state, unit.team);
  if (myArr) {
    const fort = myArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1;
    if (myArr.effectKey === "zhuxian_sword_array") atk *= 1 + (myArr.anchorUid === unit.uid ? 0.24 : 0.14) * fort;
    else if (myArr.effectKey === "wuxing_creation_array") atk *= 1 + (myArr.anchorUid === unit.uid ? 0.16 : 0.08) * fort;
  }
  const oppArr = getTeamArray(state, unit.team === "player" ? "enemy" : "player");
  if (oppArr?.effectKey === "jiuqu_yellow_array") {
    const fort = oppArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1;
    atk *= Math.max(0.72, 1 - 0.16 * fort);
  }
  const def = DEITIES[unit.deityId];
  if (def?.passive.key === "xingtian_fury") {
    const lostPct = Math.max(0, 1 - unit.hp / Math.max(1, unit.maxHp));
    atk *= 1 + lostPct * 0.6;
  }
  if (unit.team === "player") {
    const lowSurge = getTeamTreasurePassive(state, "low_hp_surge");
    if (lowSurge && unit.hp / Math.max(1, unit.maxHp) < 0.55) {
      atk *= 1 + lowSurge.val;
    }
    const killMom = getTeamTreasurePassive(state, "kill_momentum");
    if (killMom && unit.passiveStacks > 0) {
      atk *= 1 + Math.min(0.36, unit.passiveStacks * killMom.val);
    }
  }
  if (unit.isBoss && unit.bossPhase >= 2) {
    atk *= 1.15;
  }
  return Math.max(10, Math.round(atk));
}
function addRage(unit, delta, events, state) {
  if (!unit.alive || delta === 0) return;
  let adj = delta;
  if (adj > 0 && state && unit.team === "player") {
    const rageT = getTeamTreasurePassive(state, "rage_accel");
    if (rageT) adj = Math.max(1, Math.round(adj * (1 + rageT.val)));
  }
  const before = unit.rage;
  unit.rage = Math.max(0, Math.min(100, Math.round(unit.rage + adj)));
  if (unit.rage !== before) {
    events.push({ type: "rage", targetUid: unit.uid, delta: unit.rage - before, value: unit.rage });
  }
}
function suppress(state, target, amount, events, caster) {
  const before = target.rage;
  const key = "drain:" + target.uid;
  const used = state.roundProcs ??= {};
  const cap = target.isBoss ? Math.max(0, BOSS_DRAIN_LIMIT - (used[key] ?? 0)) : amount;
  addRage(target, -Math.min(cap, amount), events);
  const paid = before - target.rage;
  if (target.isBoss && paid > 0) used[key] = (used[key] ?? 0) + paid;
  if (paid > 0 && caster) creditControl(caster);
  if (cap < amount && before > paid && takeProc(state, "braced:" + target.uid))
    statusFrame(target, events, "seal", "\u9738\u4F53\xB7\u5B9A\u6C14");
  return paid;
}
function isCardSource(id) {
  return id === "treasure" || id === "art" || id === "array" || id === "guardian" || id === "array_backlash";
}
function addBurn(state, target, sourceId, turns, value) {
  let burn = getStatus(target, "burn");
  if (!burn) {
    burn = { id: `burn_${target.uid}_${state.round}`, kind: "burn", turns, stacks: 1, value, sourceId };
    target.statuses.push(burn);
  }
  const caster = state.units.find((u) => u.uid === sourceId);
  const sources = caster ? [caster] : state.units.filter((u) => u.alive && u.team !== target.team);
  const atk = sources.reduce((sum, u) => sum + getEffectiveAtk(state, u), 0) / Math.max(1, sources.length);
  const cap = Math.max(1, Math.round(atk * (1 + value * 2)));
  burn.burnLayers = [...burn.burnLayers ?? [], { sourceId, turns, cap }].slice(-3);
  burn.stacks = burn.burnLayers.length;
  burn.turns = Math.max(...burn.burnLayers.map((layer) => layer.turns));
  burn.sourceId = sourceId;
  burn.value = value;
}
function addStatus(state, target, sourceUid, spec, events) {
  if (!target.alive) return false;
  const def = DEITIES[target.deityId];
  if (spec.kind === "burn" && def?.passive.key === "nezha_lotus") return false;
  if (spec.kind === "seal" && def?.passive.key === "laojun_dao") return false;
  if ((spec.kind === "stun" || spec.kind === "seal") && def?.passive.key === "pangu_bastion" && !target.passiveUsed && getShieldTotal(target) > 0) {
    target.passiveUsed = true;
    statusFrame(target, events, spec.kind, "\u6DF7\u6C8C\u514D\u63A7");
    return false;
  }
  if (target.isBoss && (spec.kind === "stun" || spec.kind === "seal")) {
    const attack = getStatus(target, "atk_down"), armor = getStatus(target, "def_down");
    if (!attack || attack.value < 0.2 || attack.turns < 2 || !armor || armor.value < 0.15 || armor.turns < 2)
      creditControl(state.units.find((u) => u.uid === sourceUid));
    statusFrame(target, events, spec.kind, "\u9738\u4F53\xB7\u8F6C\u964D\u653B\u7834\u7532");
    addStatus(state, target, sourceUid, { kind: "atk_down", turns: 2, value: 0.2 }, events);
    addStatus(state, target, sourceUid, { kind: "def_down", turns: 2, value: 0.15 }, events);
    return false;
  }
  if ((spec.kind === "stun" || spec.kind === "seal") && target.team === "player") {
    const anchorT = getTeamTreasurePassive(state, "anchor_aegis");
    if (anchorT && !state.ccImmunityUsedUids.includes(target.uid)) {
      const pAlive = state.units.filter((u) => u.alive && u.team === "player");
      const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      const isProtected = state.playerArray?.anchorUid === target.uid || lowest?.uid === target.uid;
      if (isProtected) {
        state.ccImmunityUsedUids.push(target.uid);
        statusFrame(target, events, spec.kind, "\u529F\u5FB7\u83B2\u53F0\xB7\u514D\u63A7");
        return false;
      }
    }
  }
  if (isDebuff(spec.kind) && target.team === "player") {
    const srcUnit = state.units.find((u) => u.uid === sourceUid);
    if (srcUnit && srcUnit.team !== target.team) {
      const ropeT = getTeamTreasurePassive(state, "debuff_cleanse_guard");
      if (ropeT && nextRand(state) < ropeT.val) {
        statusFrame(target, events, spec.kind, "\u9053\u5FC3\u8F9F\u90AA\xB7\u62B5\u6297");
        return false;
      }
    }
  }
  if (isDebuff(spec.kind)) {
    const srcUnit = state.units.find((u) => u.uid === sourceUid);
    if (srcUnit && srcUnit.team !== target.team) {
      const g = getTeamGuardian(state, target.team);
      if (g && !g.triggered && g.trigger === "on_enemy_debuff") {
        g.triggered = true;
        setTeamGuardian(state, target.team, null);
        state.totalGuardiansTriggered += 1;
        const taijiT = target.team === "player" ? getTeamTreasurePassive(state, "guardian_empower") : null;
        const gMult = taijiT ? 1 + taijiT.val : 1;
        events.push({
          type: "guardian_triggered",
          guardian: { ...g },
          triggerSourceUid: sourceUid,
          cancelledAction: false,
          bossFallback: false,
          effectText: `\u6E05\u5FC3\u7389\u955C\u514D\u75AB\u51CF\u76CA \xB7 \u5168\u961F+${Math.round(15 * gMult)}\u6012\uFF01`
        });
        for (const ally of state.units.filter((u) => u.alive && u.team === target.team)) {
          cleanseDebuffs(state, ally, Infinity, null, events);
          addRage(ally, Math.round(15 * gMult), events, state);
          if (taijiT) healUnit(state, null, ally, Math.round(ally.maxHp * 0.08), events, "guardian");
        }
        return false;
      }
    }
  }
  if (spec.kind === "shield") {
    const src = state.units.find((u) => u.uid === sourceUid);
    const amt = Math.max(1, Math.round(spec.value * trialRecovery(state, src)));
    const existing2 = target.statuses.find((s) => s.kind === "shield");
    const maxShieldCap = Math.round(target.maxHp * 0.48);
    const before = existing2?.value ?? 0;
    const shieldAfter = Math.min(maxShieldCap, before + amt);
    const gained = shieldAfter - before;
    if (existing2) {
      if (gained > 0) existing2.shares = [
        ...existing2.shares ?? [{ sourceId: existing2.sourceId, amount: before }],
        { sourceId: sourceUid, amount: gained }
      ];
      existing2.value = shieldAfter;
      existing2.turns = Math.max(existing2.turns, spec.turns);
    } else {
      target.statuses.push({
        id: `sh_${target.uid}_${state.round}`,
        kind: "shield",
        turns: spec.turns,
        stacks: 1,
        value: shieldAfter,
        shares: [{ sourceId: sourceUid, amount: gained }],
        sourceId: sourceUid
      });
    }
    if (src) src.statsShielded += gained;
    else if (target.team === "player" && isCardSource(sourceUid)) state.cardShielding = (state.cardShielding ?? 0) + gained;
    if (gained > 0) events.push({ type: "shield", sourceUid, targetUid: target.uid, amount: gained, shieldAfter });
    return true;
  }
  if (spec.kind === "burn") {
    addBurn(state, target, sourceUid, spec.turns, spec.value);
    statusFrame(target, events, "burn", STATUS_CN.burn, true);
    return true;
  }
  const turns = spec.turns + Number(target.team === "player" && (spec.kind === "seal" || spec.kind === "stun") && state.units.some((u) => u.uid === sourceUid && u.team === "enemy"));
  const existing = target.statuses.find((s) => s.kind === spec.kind);
  const capped = spec.kind === "duel" && existing?.stacks === DUEL.max;
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    if (spec.kind === "duel") {
      existing.stacks = Math.min(DUEL.max, existing.stacks + 1);
    } else if (spec.kind === "sword_mark") {
      existing.stacks = Math.min(3, existing.stacks + (spec.stacks ?? 1));
    } else {
      if (spec.value >= existing.value) existing.sourceId = sourceUid;
      existing.value = Math.max(existing.value, spec.value);
    }
  } else {
    target.statuses.push({
      id: `${spec.kind}_${target.uid}_${state.round}`,
      kind: spec.kind,
      turns,
      stacks: spec.stacks ?? 1,
      value: spec.value,
      sourceId: sourceUid
    });
  }
  if (spec.kind === "duel") {
    const level = getStatus(target, "duel").stacks;
    statusFrame(target, events, "duel", !capped && level === DUEL.max ? "\u6597\u75D5\xB7\u6EE1" : "", true, capped ? void 0 : { kind: "pursuit", sourceUid, level });
  } else statusFrame(target, events, spec.kind, STATUS_CN[spec.kind], true);
  if (spec.kind === "stun" || spec.kind === "seal") {
    if (!existing) creditControl(state.units.find((u) => u.uid === sourceUid));
  }
  return true;
}
function trialRecovery(state, source) {
  return state.round > 5 && source?.team === "enemy" && !source.isBoss && state.stageId.startsWith("endless-") ? Math.max(0.34, 1 - (state.round - 5) * 0.11) : 1;
}
function mend(source, amount) {
  return source?.team === "enemy" && DEITIES[source.deityId].playable ? Math.min(amount, source.atk * 0.78) : amount;
}
function healUnit(state, source, target, rawAmt, events, origin = "passive") {
  if (!target.alive || rawAmt <= 0) return 0;
  const recovery = trialRecovery(state, source);
  const amt = Math.max(1, Math.round(rawAmt * recovery));
  const missing = Math.max(0, target.maxHp - target.hp);
  const actual = Math.min(missing, amt);
  const overflow = amt - actual;
  target.hp += actual;
  if (source) source.statsHealed += actual;
  else if (target.team === "player" && isCardSource(origin)) state.cardHealing = (state.cardHealing ?? 0) + actual;
  if (actual > 0) {
    events.push({ type: "heal", sourceUid: source?.uid ?? origin, targetUid: target.uid, amount: actual });
  }
  if (overflow > 12) {
    const hasGuanyin = source?.deityId === "guanyin";
    const healShieldT = target.team === "player" ? getTeamTreasurePassive(state, "heal_to_shield") : null;
    if (hasGuanyin || healShieldT) {
      const ratio = hasGuanyin ? 0.65 : healShieldT?.val ?? 0.45;
      addStatus(state, target, hasGuanyin ? source.uid : "treasure", { kind: "shield", turns: 2, value: overflow * ratio / recovery }, events);
    }
  }
  return actual;
}
function cleanseDebuffs(state, target, count2, source, events) {
  let removed = 0;
  if (source?.deityId === "guanyin" && source.team === target.team) {
    for (const kind of ["stun", "seal"]) {
      const i = target.statuses.findIndex((s) => s.kind === kind);
      if (i >= 0 && removed < count2) {
        target.statuses.splice(i, 1);
        removed++;
      }
    }
  }
  for (let i = target.statuses.length - 1; i >= 0 && removed < count2; i--) {
    if (isDebuff(target.statuses[i].kind)) {
      target.statuses.splice(i, 1);
      removed += 1;
    }
  }
  if (removed > 0) {
    creditControl(source ?? void 0, removed);
    statusFrame(target, events, "regen", `\u51C0\u5316\xD7${removed}`);
    if (source?.deityId === "guanyin") {
      addRage(target, 12, events, state);
      if (hasGift(source, "guanyin")) healUnit(state, source, target, (target.maxHp - target.hp) * 0.35, events);
    }
  }
  return removed;
}
function dispelBuffs(target, count2, events, wind) {
  let removed = 0;
  for (let i = target.statuses.length - 1; i >= 0 && removed < count2; i--) {
    const { kind, value } = target.statuses[i];
    if (isBuff(kind)) {
      if (wind && (kind === "atk_up" || kind === "def_up" || kind === "spd_up" || kind === "crit_up")) {
        wind[kind] = Math.max(value, wind[kind] ?? 0);
      }
      target.statuses.splice(i, 1);
      removed += 1;
    }
  }
  if (removed > 0) {
    statusFrame(target, events, "def_down", `\u9A71\u6563\xD7${removed}`);
  }
  return removed;
}
function grantBorrowedWind(state, actor, wind, events) {
  let granted = false;
  for (const kind of ["atk_up", "def_up", "spd_up", "crit_up"]) {
    const value = wind[kind];
    if (!value) continue;
    for (const ally of state.units) if (ally.alive && ally.team === actor.team) {
      addStatus(state, ally, actor.uid, { kind, turns: 2, value }, events);
      granted = true;
    }
  }
  return granted;
}
function shareCurse(state, actor, primary, events) {
  let shared = false;
  for (const st of primary.statuses) {
    if (st.turns <= 0 || st.kind !== "atk_down" && st.kind !== "def_down" && st.kind !== "seal") continue;
    for (const foe of state.units) if (foe !== primary && foe.alive && foe.team === primary.team) {
      addStatus(state, foe, actor.uid, st, events);
      shared = true;
    }
  }
  return shared;
}
function grantTeamRage(state, amount, events, team = "player") {
  for (const ally of state.units) if (ally.alive && ally.team === team) addRage(ally, amount, events, state);
}
function otherInColumn(state, target) {
  return state.units.find((u) => u.alive && u.hp > 0 && u.team === target.team && u !== target && getColIndex(u) === getColIndex(target));
}
function grantCreation(ally, amount, events) {
  const before = ally.creationStacks ?? 0;
  if (!ally.alive || before >= CREATION_MAX) return;
  const next = ally.creationStacks = Math.min(CREATION_MAX, before + amount);
  const label = next === CREATION_MAX ? "\u9020\u5316\xB7\u8865\u5929" : before < 3 && next >= 3 ? "\u9020\u5316\xB7\u56DE\u6625" : before === 0 ? "\u9020\u5316\xB7\u62A4\u8EAB" : "\u9020\u5316\xB7" + next + "\u5C42";
  statusFrame(ally, events, "regen", label);
}
function spendCreation(state, ally, events) {
  if ((ally.creationStacks ?? 0) < CREATION_MAX) return false;
  ally.creationStacks = 0;
  const healAmount = ally.hp = Math.max(1, Math.round(ally.maxHp * 0.3));
  const nuwa = state.units.find((u) => u.team === ally.team && u.deityId === "nuwa");
  if (nuwa) nuwa.statsHealed += healAmount;
  events.push({ type: "death_intercept", targetUid: ally.uid, label: "\u9020\u5316\xB7\u8865\u5929\u7EED\u547D", healAmount });
  statusFrame(ally, events, "regen");
  const other = nuwa?.awakened && otherInColumn(state, ally);
  if (other) grantCreation(other, 2, events);
  return true;
}
function wealthRecipient(state, receivingInvestiture) {
  if (state.zhaoWealthStacks < 2) return;
  return state.units.filter((u) => u.team === "player" && u.alive && u !== receivingInvestiture && !getStatus(u, "undying")).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
}
function linkAllies(state, actor, target, events) {
  if (actor.team === target.team || !target.alive) return;
  const mark = actor.element === "metal" && actor.deityId !== "tongtian" && getStatus(target, "sword_mark");
  if (mark && mark.stacks < 3) {
    const master = livingHero(state, "tongtian", false, actor.team);
    if (master && takeProc(state, "sword:" + target.uid)) {
      statusFrame(master, events, "sword_mark", "\u91D1\u9E23\xB7\u7EED\u5370");
      addStatus(state, target, master.uid, { kind: "sword_mark", turns: 4, value: 1 }, events);
    }
  }
  if (target.statuses.length >= 4 && target.statuses.some((s) => isBuff(s.kind)) && target.statuses.filter((s) => isDebuff(s.kind)).length >= 3) {
    const sage = livingHero(state, "baize", false, actor.team);
    if (sage && takeProc(state, "baize_dispel:" + target.uid)) {
      statusFrame(sage, events, "weak_spot", "\u4E07\u5996\u56FE\xB7\u7834\u6CD5");
      creditControl(sage, dispelBuffs(target, 1, events));
    }
  }
  if (actor.element === "fire" && getStatus(target, "burn")?.stacks === 3) {
    const child = livingHero(state, "hong_haier", false, actor.team);
    const other = child && otherInColumn(state, target);
    if (child && other && teamProc(state, actor.team, "fire:" + getColIndex(target))) {
      statusFrame(child, events, "burn", "\u4E09\u6627\xB7\u5F15\u706B");
      addStatus(state, other, child.uid, { kind: "burn", turns: 2, value: 0.055 }, events);
    }
  }
}
function returnFire(state, actor, events) {
  for (const ally of state.units) {
    if (!ally.alive || ally.team !== actor.team || !getStatus(ally, "burn")) continue;
    ally.statuses = ally.statuses.filter((s) => s.kind !== "burn");
    statusFrame(ally, events, "burn", "\u82AD\u8549\xB7\u7184\u706B");
    const foe = state.units.find((u) => u.team !== actor.team && u.alive && getColIndex(u) === getColIndex(ally) && isFrontRow(u) === isFrontRow(ally));
    if (foe) addStatus(state, foe, actor.uid, { kind: "burn", turns: 2, value: 0.055 }, events);
  }
}
function pickPrimaryEnemyTarget(state, actor, pattern, pierceFront) {
  const enemies = state.units.filter((u) => u.alive && u.team !== actor.team);
  if (enemies.length === 0) return null;
  const taunter = enemies.find((e) => getStatus(e, "taunt"));
  if (taunter && !pierceFront && pattern !== "back_enemy") return taunter;
  const front = enemies.filter((e) => isFrontRow(e));
  const back = enemies.filter((e) => !isFrontRow(e));
  const myCol = getColIndex(actor);
  if (pattern === "back_enemy") {
    const pool2 = back.length > 0 ? back : front;
    return [...pool2].sort((a, b) => {
      const roleScore = (u) => DEITIES[u.deityId]?.role === "support" ? -2 : DEITIES[u.deityId]?.role === "mage" ? -1 : 0;
      return roleScore(a) - roleScore(b) || a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot;
    })[0];
  }
  if (pattern === "any_enemy" && pierceFront) {
    return [...enemies].sort((a, b) => {
      const aPrio = DEITIES[a.deityId]?.role === "support" ? 0 : a.isBoss ? 1 : !isFrontRow(a) ? 2 : 3;
      const bPrio = DEITIES[b.deityId]?.role === "support" ? 0 : b.isBoss ? 1 : !isFrontRow(b) ? 2 : 3;
      return aPrio - bPrio || a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot;
    })[0];
  }
  const pool = front.length > 0 ? front : enemies;
  return [...pool].sort((a, b) => {
    const da = Math.abs(getColIndex(a) - myCol);
    const db = Math.abs(getColIndex(b) - myCol);
    return da - db || a.slot - b.slot;
  })[0];
}
function resolveSkillTargets(state, actor, skill) {
  const allies = state.units.filter((u) => u.alive && u.team === actor.team);
  const enemies = state.units.filter((u) => u.alive && u.team !== actor.team);
  const heroSkill = skill.id;
  if (heroSkill === "wukong_ex" && actor.passiveUsed) return enemies;
  if (heroSkill === "guanyin_basic") {
    const controlled = allies.filter((u) => getStatus(u, "stun") || getStatus(u, "seal"));
    if (controlled.length) return controlled.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot).slice(0, 1);
  }
  if (heroSkill === "houyi_ex") {
    const back = enemies.filter((u) => !isFrontRow(u));
    return (back.length ? back : enemies).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot).slice(0, 1);
  }
  if (heroSkill === "gongbao_ex") {
    const curses = (u) => Number(!!getStatus(u, "atk_down")) + Number(!!getStatus(u, "def_down"));
    const cursed = enemies.filter(curses).sort((a, b) => curses(b) - curses(a) || b.rage - a.rage || a.slot - b.slot);
    if (cursed.length) return [cursed[0]];
  }
  if (skill.kind && skill.kind !== "basic" && hasGift(actor, "yang_jian")) {
    const ready = enemies.filter((u) => u.intent?.actionKind === "ultimate" && u.rage >= 100 && !getStatus(u, "seal") && !getStatus(u, "stun"));
    if (ready.length) {
      ready.sort((a, b) => Number(isFrontRow(a)) - Number(isFrontRow(b)) || b.atk - a.atk || a.slot - b.slot);
      return [ready[0]];
    }
  }
  switch (skill.target) {
    case "self":
      return [actor];
    case "all_allies":
      return allies;
    case "lowest_ally":
      return allies.length ? [[...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : [];
    case "ally_single": {
      return allies.length ? [[...allies].sort((a, b) => b.atk - a.atk)[0]] : [];
    }
    case "all_enemies": {
      if (heroSkill === "yunxiao_ult") {
        enemies.sort((a, b) => b.rage - a.rage || a.slot - b.slot);
      } else if (skill.secondaryPower !== void 0) {
        const enemyArray = getTeamArray(state, actor.team === "player" ? "enemy" : "player");
        enemies.sort((a, b) => Number(b.uid === enemyArray?.anchorUid) - Number(a.uid === enemyArray?.anchorUid) || Number(b.isBoss) - Number(a.isBoss) || b.atk - a.atk || a.slot - b.slot);
      }
      return enemies;
    }
    case "random_enemies": {
      if (enemies.length === 0) return [];
      const hits = skill.hits ?? 3;
      const picked = [];
      for (let i = 0; i < hits; i++) {
        picked.push(enemies[isForecast(state) ? i % enemies.length : Math.floor(nextRand(state) * enemies.length)]);
      }
      return picked;
    }
    case "enemy_row": {
      if (heroSkill === "nezha_ex") {
        const fire2 = (front) => enemies.reduce((n, u) => n + (isFrontRow(u) === front ? getStatus(u, "burn")?.stacks ?? 0 : 0), 0);
        if (fire2(false) > fire2(true)) return enemies.filter((u) => !isFrontRow(u));
      }
      const p = pickPrimaryEnemyTarget(state, actor, "front_enemy", !!skill.pierceFront);
      if (!p) return [];
      const row = getRowIndex(p);
      return [p, ...enemies.filter((e) => e !== p && getRowIndex(e) === row)];
    }
    case "enemy_col": {
      if (enemies.length === 0) return [];
      const colCounts = [0, 1, 2].map((col) => {
        const units = enemies.filter((e) => getColIndex(e) === col);
        const priority = units.reduce((sum, u) => sum + (heroSkill === "niu_mowang_ex" ? getShieldTotal(u) : heroSkill === "yunxiao_ex" ? u.rage : 0), 0);
        return { col, units, priority };
      });
      colCounts.sort((a, b) => b.priority - a.priority || b.units.length - a.units.length || Math.abs(a.col - getColIndex(actor)) - Math.abs(b.col - getColIndex(actor)));
      return colCounts[0].units.sort((a, b) => Number(isFrontRow(b)) - Number(isFrontRow(a)));
    }
    default: {
      const p = pickPrimaryEnemyTarget(state, actor, skill.target, !!skill.pierceFront);
      return p ? [p] : [];
    }
  }
}
function pickBestArrayAnchor(state, team, preferredPath) {
  const allies = state.units.filter((u) => u.alive && u.team === team);
  if (allies.length === 0) return null;
  if (preferredPath === "any") return allies.sort((a, b) => b.atk - a.atk || a.slot - b.slot)[0];
  const matching = allies.filter((u) => u.path === preferredPath);
  const pool = matching.length > 0 ? matching : allies;
  return [...pool].sort((a, b) => {
    if (preferredPath === "martial" && isFrontRow(a) !== isFrontRow(b)) return isFrontRow(a) ? -1 : 1;
    const scoreA = a.maxHp + a.atk * 8;
    const scoreB = b.maxHp + b.atk * 8;
    return scoreB - scoreA || a.slot - b.slot;
  })[0];
}
function triggerArrayBacklash(state, arr, reason, events) {
  const breakIndex = events.length;
  setTeamArray(state, arr.team, null);
  const teamUnits = state.units.filter((u) => u.alive && u.team === arr.team);
  let backlashText = arr.backlashDesc;
  switch (arr.effectKey) {
    case "zhuxian_sword_array":
      backlashText = "\u5251\u9635\u53CD\u566C\uFF1A\u5168\u961F\u7834\u7532\u5E76\u707C\u4F24\uFF01";
      for (const u of teamUnits) {
        addStatus(state, u, "array_backlash", { kind: "def_down", turns: 2, value: 0.22 }, events);
        addStatus(state, u, "array_backlash", { kind: "burn", turns: 2, value: 0.2 }, events);
      }
      break;
    case "liangyi_dust_array":
      backlashText = "\u4E24\u4EEA\u53CD\u566C\uFF1A\u62A4\u76FE\u788E\u88C2\u5E76\u964D\u653B\uFF01";
      for (const u of teamUnits) {
        u.statuses = u.statuses.filter((s) => s.kind !== "shield");
        addStatus(state, u, "array_backlash", { kind: "atk_down", turns: 2, value: 0.18 }, events);
      }
      break;
    case "wuxing_creation_array":
      backlashText = arr.team === "player" ? "\u4E94\u884C\u53CD\u566C \xB7 \u4E0B\u8F6E\u7075\u529B-1\uFF0C\u5168\u961F\u51CF\u901F" : "\u4E94\u884C\u53CD\u566C \xB7 \u5168\u961F\u51CF\u901F";
      if (arr.team === "player") state.nextRoundSpiritPenalty = Math.min(2, state.nextRoundSpiritPenalty + 1);
      for (const u of teamUnits) {
        addStatus(state, u, "array_backlash", { kind: "spd_down", turns: 2, value: 0.2 }, events);
      }
      break;
    case "bagua_iron_array": {
      const anchor = teamUnits.find((u) => u.uid === arr.anchorUid);
      backlashText = anchor && !anchor.isBoss ? "\u7384\u7532\u53CD\u566C \xB7 \u9635\u773C\u7729\u6655\uFF0C\u5168\u961F\u9677\u5165\u7834\u7EFD" : "\u7384\u7532\u53CD\u566C \xB7 \u5168\u961F\u9677\u5165\u7834\u7EFD";
      if (anchor) addStatus(state, anchor, "array_backlash", { kind: "stun", turns: 1, value: 1 }, events);
      for (const u of teamUnits) {
        addStatus(state, u, "array_backlash", { kind: "weak_spot", turns: 1, value: 0.24 }, events);
      }
      break;
    }
    case "jiuqu_yellow_array":
      backlashText = "\u9EC4\u6CB3\u53CD\u566C\uFF1A\u5168\u961F\u6D41\u593125\u6012\u6C14\uFF01";
      for (const u of teamUnits) {
        suppress(state, u, 25, events);
      }
      break;
  }
  events.splice(breakIndex, 0, { type: "array_broken", array: { ...arr }, reason, backlashText });
  const rival = opposite(arr.team);
  const formation = getTeamArray(state, rival);
  const diviner = formation && livingHero(state, "fuxi", false, rival);
  if (diviner && formation && teamProc(state, rival, "fuxi_break")) {
    formation.turnsLeft++;
    statusFrame(diviner, events, "regen", "\u6CB3\u56FE\xB7\u7EED\u96351\u8F6E");
  }
}
function setDeityCardsSealed(state, deityUid, sealed, events) {
  const allPiles = [state.hand, state.drawPile, state.discardPile];
  for (const pile of allPiles) {
    for (const card of pile) {
      if (card.category === "deity" && card.ownerDeityUid === deityUid && !!card.sealed !== sealed) {
        card.sealed = sealed;
        events.push({ type: "card_sealed", cardUid: card.uid, deityUid, sealed });
      }
    }
  }
}
function applyDamage(state, source, target, rawDmg, opts, events) {
  if (!target.alive || target.hp <= 0) return 0;
  let dmg = Math.max(1, rawDmg);
  const direct = !!source && !opts.isCounter && !opts.isReaction && !opts.isDot && !opts.isTrue;
  let boosts;
  const share = (sourceId, factor) => {
    if (!direct || !sourceId || factor <= 1 || sourceId === source?.uid || isForecast(state)) return;
    if (state.units.some((u) => u.uid === sourceId && u.team === source?.team)) (boosts ??= []).push({ sourceId, factor });
  };
  let crit = false;
  let critFollowWeight = 0;
  let critEvents;
  let elementMod = "neutral";
  if (!opts.isTrue && !opts.isDot) {
    const atkElem = opts.element || source?.element || "earth";
    const mod = getElementModifier(atkElem, target.element);
    elementMod = mod.label;
    dmg *= mod.mult;
    let defVal = target.def;
    if (source && DEITIES[source.deityId]?.passive.key === "yangjian_pupil") defVal *= 0.75;
    const defDown = getStatus(target, "def_down");
    if (defDown) defVal *= Math.max(0.45, 1 - defDown.value);
    if (direct && source) {
      const up = getStatus(source, "atk_up");
      if (up) share(up.sourceId, 1 + up.value);
      const coins = wealth(state, source.team);
      if (coins >= 2)
        share(livingHero(state, "zhao_gongming", false, source.team)?.uid, 1 + Math.min(0.18, Math.floor(coins / 2) * 0.06));
      if (defDown) share(defDown.sourceId, (260 + target.def * (source.deityId === "yang_jian" ? 0.75 : 1)) / (260 + defVal));
      const bond2 = getStatus(source, "heartlink");
      if (bond2 && livingHero(state, "nuwa", false, source.team)?.uid === bond2.sourceId) {
        dmg *= 1 + bond2.stacks * LINK.bonus;
        share(bond2.sourceId, 1 + bond2.stacks * LINK.bonus);
      }
      if (opts.reserve) {
        let prior = 1;
        for (const layer of opts.reserve.shares ?? []) {
          share(layer.sourceId, (prior + RESERVE.bonus) / prior);
          prior += RESERVE.bonus;
        }
      }
    }
    const mitigation = 260 / (260 + Math.max(0, defVal));
    dmg *= mitigation;
    if (source) {
      let critRate = source.crit + (opts.critBonus ?? 0);
      const critUp = getStatus(source, "crit_up");
      if (critUp) critRate += critUp.value;
      if (source.team === "player") {
        critRate += state.resonance.perPathBonus[source.path]?.critBonus ?? 0;
        if (getSynergyTier(state.playerSynergies, "chan") >= 1) critRate += 0.14;
      }
      if (DEITIES[source.deityId]?.passive.key === "yangjian_pupil" && (target.statuses.some((s) => isDebuff(s.kind)) || getShieldTotal(target) > 0)) {
        critRate += 0.2;
      }
      if (DEITIES[source.deityId]?.passive.key === "houyi_focus" && !isFrontRow(source)) {
        critRate += 0.16;
        dmg *= 1.14;
      }
      const myArr = getTeamArray(state, source.team);
      if (myArr && myArr.effectKey === "zhuxian_sword_array" && myArr.anchorUid === source.uid) {
        const fort = myArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1;
        critRate += 0.2 * fort;
      }
      if (myArr && state.units.some((u) => u.alive && u.team === source.team && u.deityId === "fuxi")) {
        critRate += 0.12;
      }
      const exposed = source.team === "player" && !opts.isCounter && !opts.isReaction && getStatus(target, "weak_spot") && livingHero(state, "baize", true) && takeProc(state, "baize:" + target.uid);
      const chance = exposed ? 1 : Math.min(0.95, critRate);
      const predicting = isForecast(state);
      const roll = nextRand(state);
      crit = roll < chance;
      if (exposed && roll >= Math.min(0.95, critRate)) share(livingHero(state, "baize", true)?.uid, source.critDmg);
      else if (crit && critUp && roll >= Math.min(0.95, critRate - critUp.value)) share(critUp.sourceId, source.critDmg);
      critFollowWeight = predicting && !exposed ? forecastCrit(state, chance, source.team === "enemy") : Number(crit);
      if (crit || predicting) {
        dmg *= 1 + (source.critDmg - 1) * critFollowWeight;
        if (exposed) {
          critEvents = [];
          statusFrame(target, critEvents, "weak_spot", AWAKENING_GIFTS.baize.name);
        }
        if (crit && DEITIES[source.deityId]?.passive.key === "nezha_lotus") {
          critEvents ??= [];
          addStatus(state, source, source.uid, { kind: "spd_up", turns: 2, value: 0.18 }, critEvents);
          addStatus(state, source, source.uid, { kind: "atk_up", turns: 2, value: 0.12 }, critEvents);
        }
      }
    }
    if (opts.card?.crit) {
      crit = nextRand(state) < opts.card.crit;
      dmg *= 1 + ((opts.card.critDmg ?? 1.5) - 1) * (isForecast(state) ? forecastCrit(state, opts.card.crit, false) : Number(crit));
    }
    if (source?.team === "player" || opts.card) {
      const path2 = source?.path ?? opts.card?.path;
      if (path2) dmg *= 1 + state.resonance.perPathBonus[path2].dmgBonus;
      if (source && getSynergyTier(state.playerSynergies, "primordial") >= 2 && getShieldTotal(source) > 0) dmg *= 1.22;
      const jieTier = getSynergyTier(state.playerSynergies, "jie");
      if (jieTier >= 1) {
        const debuffCnt = Math.min(4, target.statuses.filter((s) => isDebuff(s.kind)).length);
        dmg *= 1 + debuffCnt * (jieTier >= 2 ? 0.11 : 0.08);
      }
      const pierceT = getTeamTreasurePassive(state, "backline_pierce_bonus");
      if (pierceT && !isFrontRow(target)) dmg *= 1 + pierceT.val;
      const execT = getTeamTreasurePassive(state, "execute_reaper");
      if (execT && target.hp / target.maxHp < 0.4) dmg *= 1 + execT.val;
      const wtT = getTeamTreasurePassive(state, "water_thunder_boost");
      if (wtT && (atkElem === "water" || atkElem === "thunder")) dmg *= 1 + wtT.val;
      const burnAmpT = getTeamTreasurePassive(state, "burn_amplify");
      if (burnAmpT && getStatus(target, "burn")) dmg *= 1 + burnAmpT.val;
      const millT = getTeamTreasurePassive(state, "chaos_domination");
      if (millT && getShieldTotal(target) <= 0) dmg *= 1 + millT.val;
      const meritT = getTeamTreasurePassive(state, "merit_blessing");
      if (meritT && target.isBoss) dmg *= 1 + meritT.val;
      const swordMapT = getTeamTreasurePassive(state, "sword_intent_stack");
      if (swordMapT) {
        const sm = getStatus(target, "sword_mark");
        if (sm && sm.stacks > 0) dmg *= 1 + sm.stacks * swordMapT.val;
      }
    }
    const ws = getStatus(target, "weak_spot");
    if (ws) {
      dmg *= 1 + ws.value;
      share(ws.sourceId, 1 + ws.value);
    }
    if (opts.executeThreshold && target.hp / target.maxHp < opts.executeThreshold) dmg *= 1.38;
    if (opts.columnBonus) dmg *= 1.12;
    const defUp = getStatus(target, "def_up");
    if (defUp) dmg *= Math.max(0.55, 1 - defUp.value);
    if (target.creationStacks && !opts.isReaction && !opts.isCounter) dmg *= 0.92;
    if (target.team === "player") {
      dmg *= Math.max(0.6, 1 - (state.resonance.perPathBonus[target.path]?.dmgReduce ?? 0));
      const cycleT = getTeamTreasurePassive(state, "primordial_cycle");
      if (cycleT) dmg *= Math.max(0.75, 1 - cycleT.val * 0.45);
      const frontBlockT = getTeamTreasurePassive(state, "front_block_counter");
      if (frontBlockT && isFrontRow(target)) dmg *= Math.max(0.75, 1 - frontBlockT.val * 0.35);
      const anchorT = getTeamTreasurePassive(state, "anchor_aegis");
      if (anchorT) {
        const pAlive = state.units.filter((u) => u.alive && u.team === "player");
        const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (state.playerArray?.anchorUid === target.uid || lowest?.uid === target.uid) {
          dmg *= Math.max(0.68, 1 - anchorT.val);
        }
      }
    }
    const targetArr = getTeamArray(state, target.team);
    if (targetArr) {
      const fort = targetArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1;
      if (targetArr.effectKey === "liangyi_dust_array") dmg *= Math.max(0.65, 1 - (targetArr.anchorUid === target.uid ? 0.22 : 0.14) * fort);
      else if (targetArr.effectKey === "bagua_iron_array" && isFrontRow(target)) dmg *= Math.max(0.65, 1 - (targetArr.anchorUid === target.uid ? 0.22 : 0.16) * fort);
      if (targetArr.anchorUid === target.uid && state.units.some((u) => u.alive && u.team === target.team && u.deityId === "fuxi")) {
        dmg *= 0.85;
      }
    }
    if (DEITIES[target.deityId]?.passive.key === "pangu_bastion" && getShieldTotal(target) > 0) dmg *= 0.82;
    const tRole = DEITIES[target.deityId]?.role;
    if (isFrontRow(target)) {
      if (tRole === "tank") dmg *= 0.72;
      else if (tRole === "warrior") dmg *= 0.88;
      else dmg *= 1.55;
    } else if (opts.isAoE) {
      dmg *= 0.75;
    }
    if (target.team === "enemy" && state.round === 1) {
      dmg *= target.isBoss ? 0.74 : 0.82;
    }
  }
  let shieldAbsorbed = 0;
  let hpDmg = Math.max(1, Math.round(dmg));
  const shieldStatus = target.statuses.find((s) => s.kind === "shield" && s.value > 0);
  const shieldBefore = opts.ignoreShield ? 0 : shieldStatus?.value ?? 0;
  const breakMult = (opts.shieldBreakerMult ?? 1) * (opts.element === "thunder" ? 1.2 : 1);
  if (shieldStatus && !opts.ignoreShield) {
    const shieldHit = Math.round(hpDmg * breakMult);
    if (shieldStatus.value >= shieldHit) {
      shieldStatus.value -= shieldHit;
      shieldAbsorbed = shieldHit;
      hpDmg = 0;
    } else {
      shieldAbsorbed = shieldStatus.value;
      const remRatio = 1 - shieldStatus.value / Math.max(1, shieldHit);
      shieldStatus.value = 0;
      hpDmg = Math.max(1, Math.round(hpDmg * remRatio));
    }
    if (!isForecast(state)) absorb(state, shieldStatus, shieldAbsorbed);
    if (shieldStatus.value <= 0) {
      target.statuses = target.statuses.filter((s) => s !== shieldStatus);
    }
  }
  const effective = Math.min(hpDmg, target.hp);
  if (boosts) creditBoost(state, boosts, dmg, target.hp, shieldBefore, breakMult, effective + shieldAbsorbed);
  target.hp -= effective;
  if (opts.burnShares) {
    let left = effective + shieldAbsorbed;
    let weight = opts.burnShares.reduce((sum, layer) => sum + layer.amount, 0);
    for (const layer of opts.burnShares) {
      const share2 = Math.min(left, Math.round(left * layer.amount / Math.max(1, weight)));
      const owner = state.units.find((u) => u.uid === layer.sourceId);
      if (owner) owner.statsDealt += share2;
      else if (target.team === "enemy" && isCardSource(layer.sourceId)) state.cardDamage = (state.cardDamage ?? 0) + share2;
      left -= share2;
      weight -= layer.amount;
    }
  } else if (source) source.statsDealt += effective + shieldAbsorbed;
  else if (target.team === "enemy" && opts.card) state.cardDamage = (state.cardDamage ?? 0) + effective + shieldAbsorbed;
  target.statsTaken += effective + shieldAbsorbed;
  events.push({
    type: "damage",
    sourceUid: source?.uid ?? opts.card?.origin ?? "env",
    targetUid: target.uid,
    amount: hpDmg,
    effective,
    hpAfter: target.hp,
    shieldAfter: getShieldTotal(target),
    shieldAbsorbed,
    crit,
    elementMod,
    isTrue: opts.isTrue,
    isCounter: opts.isCounter,
    isDot: opts.isDot,
    isReaction: opts.isReaction,
    columnBonus: opts.columnBonus,
    bonusLabel: opts.bonusLabel
  });
  if (critEvents) events.push(...critEvents);
  if (target.hp === 0) {
    const g = getTeamGuardian(state, target.team);
    if (!opts.skipGuardianIntercept && g && !g.triggered && g.trigger === "on_fatal_hit") {
      g.triggered = true;
      setTeamGuardian(state, target.team, null);
      state.totalGuardiansTriggered += 1;
      const taijiT = target.team === "player" ? getTeamTreasurePassive(state, "guardian_empower") : null;
      const gMult = taijiT ? 1 + taijiT.val : 1;
      const keepHp = Math.max(1, Math.round(target.maxHp * Math.min(0.45, 0.28 * gMult)));
      target.hp = keepHp;
      target.statuses = target.statuses.filter((s) => !isDebuff(s.kind));
      events.push({
        type: "guardian_triggered",
        guardian: { ...g },
        savedUid: target.uid,
        savedHp: keepHp,
        triggerSourceUid: source?.uid || target.uid,
        cancelledAction: false,
        bossFallback: false,
        effectText: `\u66FF\u8EAB\u8349\u4EBA\u66FF\u6B7B\u51C0\u5316\uFF01${DEITIES[target.deityId]?.name}\u4FDD\u7559\u751F\u547D\u5E76\u83B7\u62A4\u76FE\uFF01`
      });
      statusFrame(target, events, "regen");
      addStatus(state, target, "guardian", { kind: "shield", turns: 2, value: Math.round(target.maxHp * 0.22 * gMult) }, events);
      if (taijiT) addRage(target, 15, events, state);
      return hpDmg;
    }
    if (DEITIES[target.deityId]?.passive.key === "wukong_72" && !target.passiveUsed) {
      target.passiveUsed = true;
      const healAmt = Math.round(target.maxHp * 0.38);
      target.hp = healAmt;
      events.push({ type: "death_intercept", targetUid: target.uid, label: "\u4E03\u5341\u4E8C\u53D8\xB7\u6BEB\u6BDB\u66FF\u8EAB", healAmount: healAmt });
      addRage(target, 35, events, state);
      return hpDmg;
    }
    const undying = getStatus(target, "undying");
    if (undying) {
      target.statuses = target.statuses.filter((s) => s !== undying);
      const healAmt = Math.round(target.maxHp * 0.24);
      target.hp = healAmt;
      events.push({ type: "death_intercept", targetUid: target.uid, label: "\u8865\u5929\u4E0D\u5C48", healAmount: healAmt });
      statusFrame(target, events, "undying");
      return hpDmg;
    }
    if (spendCreation(state, target, events)) return hpDmg;
    const monk = target.team === "player" && livingHero(state, "tang_sanzang", true);
    if (monk && monk !== target && !monk.passiveUsed) {
      monk.passiveUsed = true;
      const healAmount = Math.max(1, Math.round(target.maxHp * 0.35));
      target.hp = healAmount;
      monk.statsHealed += healAmount;
      events.push({ type: "death_intercept", targetUid: target.uid, label: AWAKENING_GIFTS.tang_sanzang.name, healAmount });
      cleanseDebuffs(state, target, Infinity, monk, events);
      addRage(target, 35, events, state);
      return hpDmg;
    }
  } else if (effective > 0 && target.hp <= target.maxHp * 0.5 && !target.passiveUsed && hasGift(target, "xingtian")) {
    target.passiveUsed = true;
    statusFrame(target, events, "undying", AWAKENING_GIFTS.xingtian.name);
    cleanseDebuffs(state, target, Infinity, target, events);
    addRage(target, 100, events, state);
    addStatus(state, target, target.uid, { kind: "undying", turns: 2, value: 1 }, events);
  }
  const bond = target.hp > 0 && effective > 0 && target.hp <= target.maxHp * LINK.threshold && getStatus(target, "heartlink");
  if (bond && bond.stacks === LINK.max) {
    const mother = livingHero(state, "nuwa", false, target.team);
    if (mother && mother.uid === bond.sourceId) {
      bond.stacks = 1;
      statusFrame(target, events, "heartlink", "\u7075\u5951\xB7\u56DE\u751F", false, { kind: "rescue", sourceUid: mother.uid, level: LINK.max });
      cleanseDebuffs(state, target, 1, mother, events);
      healUnit(state, mother, target, target.maxHp * LINK.rescue, events);
    }
  }
  if (opts.lifesteal && source && source.alive && effective > 0) {
    healUnit(state, source, source, Math.round(effective * opts.lifesteal), events);
  }
  if (target.hp > 0 && hpDmg > 0 && !opts.isDot) {
    const tRole = DEITIES[target.deityId]?.role;
    const hitRage = isFrontRow(target) && (tRole === "tank" || tRole === "warrior") ? 12 : 6;
    addRage(target, hitRage, events, state);
    if (target.team === "player" && isFrontRow(target) && getSynergyTier(state.playerSynergies, "west") >= 1 && takeProc(state, "west", 2)) {
      for (const ally of state.units.filter((u) => u.alive && u.team === "player")) addRage(ally, 8, events, state);
    }
  }
  if (critFollowWeight > 0 && source && source.alive && target.hp > 0 && !opts.isCounter && !opts.isDot && !opts.isReaction && state.roundTriggerCounts.treasureProcs < 6) {
    if (source.team === "player") {
      const xuanyuanT = getTeamTreasurePassive(state, "crit_follow_spark");
      if (xuanyuanT) {
        state.roundTriggerCounts.treasureProcs += 1;
        events.push({ type: "treasure_passive", treasureId: xuanyuanT.treasureId, treasureName: xuanyuanT.name, targetUid: target.uid, label: "\u8F69\u8F95\u529F\u5FB7\u5251\u6C14" });
        applyDamage(state, source, target, Math.round(getEffectiveAtk(state, source) * xuanyuanT.val * critFollowWeight), { isReaction: true, isTrue: true }, events);
      }
      const myArr = getTeamArray(state, "player");
      if (target.alive && myArr?.effectKey === "zhuxian_sword_array" && myArr.anchorUid === source.uid && state.roundTriggerCounts.treasureProcs < 6) {
        state.roundTriggerCounts.treasureProcs += 1;
        applyDamage(state, source, target, Math.round(getEffectiveAtk(state, source) * 0.45 * critFollowWeight), { isReaction: true, element: source.element }, events);
      }
    }
  }
  if (source && source.alive && target.hp > 0 && !opts.isCounter && !opts.isDot && !opts.isReaction && state.roundTriggerCounts.counters < 4) {
    const tDef = DEITIES[target.deityId];
    if (tDef?.passive.key === "bajie_counter" && isFrontRow(target) && takeProc(state, target.uid + ":counter", 2)) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * 0.35), { isCounter: true, element: target.element }, events);
      addRage(target, 6, events, state);
      if (hasGift(target, "zhu_bajie")) {
        const removed = cleanseDebuffs(state, target, Infinity, target, events);
        if (removed) {
          statusFrame(target, events, "regen", AWAKENING_GIFTS.zhu_bajie.name);
          healUnit(state, target, target, target.maxHp * 0.12 * removed, events);
          addRage(target, 15 * removed, events, state);
        }
      }
    } else if (tDef?.passive.key === "xingtian_fury" && (target.hp <= target.maxHp * 0.5 || nextRand(state) < 0.45) && takeProc(state, target.uid + ":counter")) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * 0.52), { isCounter: true, element: target.element }, events);
    }
    if (source.alive && target.team === "player" && isFrontRow(target) && state.roundTriggerCounts.counters < 4) {
      const counterT = getTeamTreasurePassive(state, "front_block_counter");
      if (counterT) {
        state.roundTriggerCounts.counters += 1;
        applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * counterT.val), { isCounter: true, element: target.element }, events);
      }
    }
    const thorns = getStatus(target, "thorns");
    if (source.alive && thorns && hpDmg > 0 && state.roundTriggerCounts.counters < 4) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.max(15, Math.round(hpDmg * thorns.value)), { isCounter: true, isTrue: true }, events);
    }
    if (source.alive && target.team === "player" && getShieldTotal(target) > 0 && state.roundTriggerCounts.counters < 4) {
      const qkT = getTeamTreasurePassive(state, "shield_thorns");
      if (qkT && hpDmg + shieldAbsorbed > 0) {
        state.roundTriggerCounts.counters += 1;
        applyDamage(state, target, source, Math.max(18, Math.round((hpDmg + shieldAbsorbed) * qkT.val)), { isCounter: true, isTrue: true }, events);
      }
    }
  }
  const comboKey = source && source.uid + ":combo:" + target.uid;
  if (source?.alive && target.hp > 0 && comboKey && !state.roundProcs?.[comboKey] && !opts.isDot && !opts.isCounter && !opts.isReaction && state.roundTriggerCounts.reactions < 6) {
    const atkElem = opts.element || source.element;
    let reaction = null;
    const myArr = getTeamArray(state, source.team);
    const wuxingBonus = myArr?.effectKey === "wuxing_creation_array" ? (myArr.anchorUid === source.uid ? 0.9 : 0.45) * (myArr.team === "player" ? 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0) : 1) : 0;
    const wtElectroBonus = source.team === "player" ? getTeamTreasurePassive(state, "water_thunder_boost")?.val ?? 0 : 0;
    const reactMult = 1 + (source.team === "player" ? state.resonance.triSynergyBonus?.reactionMultBonus ?? 0 : 0) + (source.team === "player" ? getTeamTreasurePassive(state, "element_reaction_mastery")?.val ?? 0 : 0) + wuxingBonus;
    if (atkElem === "thunder" && getStatus(target, "wet")) {
      reaction = { kind: "electro_charge", label: "\u6C34\u96F7\u611F\u7535", bonus: Math.round(getEffectiveAtk(state, source) * 0.36 * (reactMult + wtElectroBonus)) };
    } else if (atkElem === "metal" && getStatus(target, "burn")) {
      reaction = { kind: "melt_armor", label: "\u771F\u706B\u7194\u7532", bonus: Math.round(getEffectiveAtk(state, source) * 0.34 * reactMult) };
    } else if (atkElem === "wood" && getStatus(target, "wet")) {
      reaction = { kind: "verdant_bloom", label: "\u7075\u6728\u6ECB\u517B", bonus: Math.round(getEffectiveAtk(state, source) * 0.26 * reactMult) };
    } else if (atkElem === "earth" && (getStatus(target, "burn") || getStatus(target, "shock"))) {
      reaction = { kind: "earth_shatter", label: "\u9707\u5CB3\u5D29\u5CA9", bonus: Math.round(getEffectiveAtk(state, source) * 0.34 * reactMult) };
    }
    if (reaction) {
      takeProc(state, comboKey);
      state.roundTriggerCounts.reactions += 1;
      state.totalReactionsTriggered += 1;
      events.push({ type: "element_reaction", kind: reaction.kind, label: reaction.label, sourceUid: source.uid, targetUid: target.uid, bonusValue: reaction.bonus });
      if (reaction.kind === "melt_armor") {
        addStatus(state, target, source.uid, { kind: "def_down", turns: 2, value: 0.22 }, events);
      } else if (reaction.kind === "verdant_bloom") {
        const lowest = state.units.filter((u) => u.alive && u.team === source.team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowest) healUnit(state, source, lowest, Math.round(lowest.maxHp * 0.1 * reactMult), events);
      }
      if (DEITIES[source.deityId]?.playable) {
        const primer = atkElem === "metal" ? getStatus(target, "burn") : atkElem === "earth" ? getStatus(target, "shock") ?? getStatus(target, "burn") : getStatus(target, "wet");
        const setter = primer && state.units.find((u) => u.uid === primer.sourceId && u.alive && u !== source && u.team === source.team);
        if (setter && takeProc(state, "relay:" + setter.uid)) {
          let label = "";
          if (atkElem === "thunder" && setter.rage < 100) {
            addRage(setter, 12, events, state);
            label = "\u5F15\u96F7\xB7\u56DE\u6012";
          } else if (atkElem === "metal" && primer.stacks >= 2) {
            bank(setter, source, events);
          } else if (atkElem === "wood" && cleanseDebuffs(state, setter, 1, source, events)) {
            label = "\u7518\u9716\xB7\u6DA4\u5C18";
          } else if (atkElem === "earth" && getShieldTotal(setter) < Math.round(setter.maxHp * 0.48)) {
            addStatus(state, setter, source.uid, { kind: "shield", turns: 2, value: setter.maxHp * 0.08 }, events);
            label = "\u5CA9\u7532\xB7\u62A4\u6301";
          }
          if (label) statusFrame(
            setter,
            events,
            atkElem === "earth" ? "shield" : "regen",
            label,
            false,
            { kind: "relay", sourceUid: source.uid, level: 1 }
          );
        }
      }
      applyDamage(state, source, target, reaction.bonus, { isTrue: true, isReaction: true, shieldBreakerMult: reaction.kind === "earth_shatter" ? 2 : 1 }, events);
      if (reaction.kind === "electro_charge") {
        const marshal = livingHero(state, "wen_zhong", false, source.team);
        if (marshal && teamProc(state, source.team, "wen_zhong")) {
          statusFrame(marshal, events, "shock", DEITIES.wen_zhong.passive.name);
          grantTeamRage(state, 12, events, source.team);
        }
      }
      if (source.team === "player" && getTeamTreasurePassive(state, "element_reaction_mastery")) {
        addRage(source, 8, events, state);
      }
      if (myArr?.effectKey === "wuxing_creation_array") {
        for (const ally of state.units.filter((u) => u.alive && u.team === source.team)) addRage(ally, 8, events, state);
      }
      if (reaction.kind === "electro_charge" && !opts.isAoE) {
        const adj = state.units.find((u) => u.alive && u.team === target.team && u.uid !== target.uid);
        if (adj) {
          applyDamage(state, source, adj, Math.round(reaction.bonus * 0.65), { isTrue: true, isReaction: true }, events);
        }
      }
    }
  }
  if (target.hp > 0 && target.isBoss && target.bossPhase < target.bossMaxPhases && target.hp <= target.maxHp * 0.5) {
    target.bossPhase += 1;
    const phaseNames = {
      boss_luohou: "\u9B54\u7956\u771F\u8EAB\xB7\u706D\u4E16\u9ED1\u83B2\u7EFD\u653E",
      boss_wenzhong: "\u96F7\u795E\u964D\u4E16\xB7\u4E5D\u9704\u96F7\u9635\u5F00",
      boss_aobing: "\u6D77\u773C\u6D1E\u5F00\xB7\u4E07\u9877\u9006\u6F6E",
      boss_niumowang: "\u5E73\u5929\u6012\u76F8\xB7\u7130\u5C71\u5D29",
      boss_lijing: "\u4E03\u5B9D\u73B2\u73D1\xB7\u91D1\u9619\u9547\u5996"
    };
    const label = phaseNames[target.deityId] ?? "\u9996\u9886\u72C2\u66B4\xB7\u4E8C\u9636\u89C9\u9192";
    events.push({ type: "phase_transition", uid: target.uid, deityId: target.deityId, phase: target.bossPhase, label });
    addStatus(state, target, target.uid, { kind: "shield", turns: 2, value: Math.round(target.maxHp * 0.16) }, events);
    addStatus(state, target, target.uid, { kind: "atk_up", turns: 3, value: 0.18 }, events);
    if (!state.enemyArray && (target.deityId === "boss_wenzhong" || target.deityId === "boss_luohou")) {
      const scrollId = target.deityId === "boss_wenzhong" ? "array_zhuxian" : "array_jiuqu";
      const sdef = SECRET_SCROLLS[scrollId];
      if (sdef?.arraySpec) {
        const name = target.deityId === "boss_luohou" ? "\u592A\u53E4\u6DF7\u6C8C\u9B54\u9635" : "\u4E5D\u9704\u5929\u96F7\u715E\u9635";
        state.enemyArray = activeFormation(state, scrollId, target, name);
        events.push({ type: "array_deployed", array: { ...state.enemyArray } });
      }
    }
  }
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.hp = 0;
    target.exclusiveOverride = null;
    events.push({ type: "death", targetUid: target.uid, killerUid: source?.uid || "env" });
    if (target.deityId === "nuwa") {
      for (const ally of state.units) {
        if (getStatus(ally, "heartlink")?.sourceId !== target.uid) continue;
        ally.statuses = ally.statuses.filter((st) => st.kind !== "heartlink");
        statusFrame(ally, events, "heartlink", "\u7075\u5951\u4E2D\u65AD");
      }
    }
    if (source && source.alive) {
      source.passiveStacks += 1;
      if (source.team === "player") {
        const killMom = getTeamTreasurePassive(state, "kill_momentum");
        if (killMom && state.roundTriggerCounts.treasureProcs < 6) {
          state.roundTriggerCounts.treasureProcs += 1;
          for (const ally of state.units.filter((u) => u.alive && u.team === "player")) addRage(ally, 20, events, state);
          events.push({ type: "treasure_passive", treasureId: killMom.treasureId, treasureName: killMom.name, targetUid: source.uid, label: "\u5F11\u795E\u52BF\u8D77\xB7\u5168\u961F+20\u6012" });
        }
      }
    }
    if (target.team === "player") {
      setDeityCardsSealed(state, target.uid, true, events);
    }
    const teamArr = getTeamArray(state, target.team);
    if (teamArr && teamArr.anchorUid === target.uid) {
      triggerArrayBacklash(state, teamArr, `\u9635\u773C\u3010${DEITIES[target.deityId]?.name}\u3011\u9668\u843D`, events);
    }
  }
  return hpDmg;
}
function declareEnemyIntents(state, events) {
  const intents = [];
  const playerAlive = state.units.filter((u) => u.alive && u.team === "player");
  for (const enemy of state.units.filter((u) => u.alive && u.team === "enemy")) {
    const def = DEITIES[enemy.deityId];
    if (!def) continue;
    const sealed = !!getStatus(enemy, "seal");
    const willUlt = enemy.rage >= 100 && !sealed;
    const skill = willUlt ? def.ultimate : def.basic;
    let lockType = "lock_unit";
    let targetUids = [];
    let targetSlots = [];
    let fallbackRule = "\u82E5\u4E3B\u76EE\u6807\u9635\u4EA1\uFF0C\u6309\u540C\u5217\u524D\u6392\u2192\u6700\u8FD1\u5408\u6CD5\u524D\u6392\u987A\u5EF6";
    if (skill.target === "random_enemies") {
      lockType = "scatter";
      targetSlots = playerAlive.map((u) => u.slot);
      fallbackRule = "\u51FA\u624B\u65F6\u9010\u51FB\u968F\u673A\u9009\u53D6\u76EE\u6807\uFF0C\u53EF\u91CD\u590D\u547D\u4E2D";
    } else if (skill.target === "all_enemies") {
      lockType = "all_allies";
      targetUids = playerAlive.map((u) => u.uid);
      targetSlots = [0, 1, 2, 3, 4, 5];
      fallbackRule = "\u9501\u5B9A\u5DF1\u65B9\u5168\u4F53\u5B58\u6D3B\u795E\u5C06";
    } else if (skill.target === "enemy_col") {
      const cols = [0, 1, 2].map((col) => ({
        col,
        units: playerAlive.filter((u) => getColIndex(u) === col)
      }));
      cols.sort((a, b) => b.units.length - a.units.length || a.col - b.col);
      const chosenCol = cols[0].col;
      lockType = "lock_col";
      targetSlots = [chosenCol, chosenCol + 3];
      targetUids = cols[0].units.map((u) => u.uid);
      fallbackRule = `\u9501\u5217(\u7B2C${chosenCol + 1}\u5217)\uFF1A\u82E5\u8BE5\u5217\u5168\u7A7A\u5219\u987A\u5EF6\u81F3\u4EBA\u6570\u6700\u591A\u5217`;
    } else if (skill.target === "enemy_row") {
      lockType = "lock_row";
      targetSlots = [0, 1, 2];
      targetUids = playerAlive.filter((u) => isFrontRow(u)).map((u) => u.uid);
      fallbackRule = "\u9501\u5B9A\u524D\u6392\u6574\u884C\uFF1B\u524D\u6392\u5168\u706D\u5219\u8F6C\u653B\u540E\u6392";
    } else if (skill.target === "back_enemy") {
      const t = pickPrimaryEnemyTarget(state, enemy, "back_enemy", true);
      lockType = "lock_slot";
      targetSlots = t ? [t.slot] : [3];
      targetUids = t ? [t.uid] : [];
      fallbackRule = `\u9501\u683C(\u540E\u6392${targetSlots[0] % 3 + 1}\u53F7)\uFF1A\u79FB\u5F62\u6362\u5F71\u53EF\u89C4\u907F\u6216\u4EE5\u62A4\u6CD5\u622A\u5F71\uFF01`;
    } else if (skill.target === "all_allies" || skill.target === "lowest_ally" || skill.target === "self" || skill.target === "ally_single") {
      lockType = "lock_unit";
      targetUids = [];
      targetSlots = [];
      fallbackRule = "\u654C\u65B9\u81EA\u6211\u56DE\u590D\u6216\u8F85\u52A9\u589E\u76CA";
    } else {
      const t = skill.id === "lijing_u" ? [...playerAlive].sort((a, b) => b.atk - a.atk || a.slot - b.slot)[0] : pickPrimaryEnemyTarget(state, enemy, skill.target, !!skill.pierceFront);
      lockType = "lock_unit";
      targetUids = t ? [t.uid] : [];
      targetSlots = t ? [t.slot] : [];
    }
    const intent = {
      uid: enemy.uid,
      actionKind: willUlt ? "ultimate" : "basic",
      skillName: skill.name,
      desc: skill.desc,
      vfx: skill.vfx,
      lockType,
      targetUids,
      targetSlots,
      fallbackRule,
      isDanger: willUlt || enemy.isBoss && skill.target !== "front_enemy",
      bossCounterNote: enemy.isBoss ? "\u9996\u9886\u9738\u4F53\uFF0C\u7729\u6655\u548C\u5C01\u6CD5\u8F6C\u4E3A\u964D\u653B20%\u3001\u7834\u753215%\u4E24\u8F6E\u3002\u89E6\u53D1\u5B9A\u6D77\u9547\u9B42\u5370\u65F6\uFF0C" + getGuardianDetails(state, "guard_dinghai").bossFallbackDesc : void 0
    };
    enemy.intent = intent;
    intents.push(intent);
  }
  events.push({ type: "enemy_intents_declared", intents });
}
function makeEnemyUnit(spawn, idx) {
  const def = DEITIES[spawn.deityId] || DEITIES.enemy_yaksha;
  const lvScale = 1 + (spawn.level - 1) * 0.12;
  const atkLvScale = 1 + (spawn.level - 1) * 0.145;
  const maxHp = Math.round(def.baseStats.hp * lvScale * 1.18 * (spawn.hpMult ?? 1));
  const atk = Math.round(def.baseStats.atk * atkLvScale * 1.24 * (spawn.atkMult ?? 1));
  const armor = Math.round(def.baseStats.def * (1 + (spawn.level - 1) * 0.085));
  const isBoss = !!spawn.isBoss;
  return {
    uid: `e_${idx}_${spawn.deityId}`,
    deityId: def.id,
    team: "enemy",
    slot: spawn.slot,
    level: spawn.level,
    stars: isBoss ? 3 : 1,
    realm: Math.min(4, Math.floor(spawn.level / 10)),
    skillLv: 1,
    path: def.path,
    element: def.element,
    isBoss,
    bossPhase: 1,
    bossMaxPhases: spawn.bossPhases ?? (isBoss ? 2 : 1),
    maxHp,
    hp: maxHp,
    atk,
    def: armor,
    spd: def.baseStats.spd,
    crit: def.baseStats.crit,
    critDmg: def.baseStats.critDmg,
    rage: isBoss ? 40 : def.playable ? 22 : 10,
    alive: true,
    statuses: [],
    passiveUsed: false,
    passiveStacks: 0,
    exclusiveOverride: null,
    plannedAction: "basic",
    intent: null,
    statsDealt: 0,
    statsTaken: 0,
    statsHealed: 0,
    statsShielded: 0,
    exclusiveCasts: 0
  };
}
function createBattleState(stage, save, seed = 1337) {
  const units = [];
  const playerDeityIds = [];
  const equippedTreasureIds = [...new Set((save.equippedTreasures || []).slice(0, MAX_RELICS).filter((id) => !!id && !!TREASURES[id]?.active))];
  const resonance = computeResonance(equippedTreasureIds);
  const equippedTreasureLevels = {};
  for (const tid of equippedTreasureIds) {
    const ownedT = save.treasures?.[tid];
    equippedTreasureLevels[tid] = { level: ownedT?.level ?? 1, refine: ownedT?.refine ?? 1 };
  }
  const cycleMult = (() => {
    for (const tid of equippedTreasureIds) {
      const td = TREASURES[tid];
      if (td?.passiveKey === "primordial_cycle") {
        const lv = equippedTreasureLevels[tid] || { level: 1, refine: 1 };
        return 1 + getTreasurePassiveValue(td, lv.level, lv.refine);
      }
    }
    return 1;
  })();
  for (let slot = 0; slot < MAX_HEROES; slot++) {
    const did = save.formation[slot];
    if (!did || playerDeityIds.includes(did)) continue;
    const def = DEITIES[did];
    const owned = save.roster[did] || { id: did, level: 1, stars: 1, realm: 0, skillLv: 1 };
    if (!def?.playable) continue;
    const st = computeDeityStats(owned);
    const resHpMult = 1 + (resonance.perPathBonus[def.path]?.hpPct ?? 0);
    const maxHp = Math.round(st.hp * resHpMult * cycleMult);
    const startRage = Math.min(80, resonance.perPathBonus[def.path]?.startRage ?? 0);
    playerDeityIds.push(did);
    units.push({
      uid: `p_${slot}_${did}`,
      deityId: did,
      team: "player",
      awakened: owned.awakened === true,
      slot,
      level: owned.level,
      stars: owned.stars,
      realm: owned.realm,
      skillLv: owned.skillLv,
      path: def.path,
      element: def.element,
      isBoss: false,
      bossPhase: 1,
      bossMaxPhases: 1,
      maxHp,
      hp: maxHp,
      atk: st.atk,
      def: st.def,
      spd: st.spd,
      crit: st.crit,
      critDmg: st.critDmg,
      rage: startRage,
      alive: true,
      statuses: [],
      passiveUsed: false,
      passiveStacks: 0,
      exclusiveOverride: null,
      plannedAction: "basic",
      intent: null,
      statsDealt: 0,
      statsTaken: 0,
      statsHealed: 0,
      statsShielded: 0,
      exclusiveCasts: 0
    });
  }
  stage.enemies.forEach((sp, i) => units.push(makeEnemyUnit(sp, i)));
  const playerSynergies = computeSynergies(playerDeityIds);
  const enemySynergies = computeSynergies(stage.enemies.map((e) => e.deityId));
  const deck = [];
  let cardSeq = 1;
  for (const u of units.filter((x) => x.team === "player")) {
    const def = DEITIES[u.deityId];
    if (!def) continue;
    const gift = u.awakened && AWAKENING_GIFTS[u.deityId];
    const text = getSkillDescription(def.exclusive.skill, u.skillLv);
    deck.push({
      uid: `c_${cardSeq++}_deity_${u.deityId}`,
      category: "deity",
      sourceId: u.deityId,
      name: `${def.name}\xB7${def.exclusive.skill.name.split("\xB7")[0]}`,
      cost: def.exclusive.cost,
      reusable: !!def.exclusive.reusable,
      desc: gift ? `${text}\u3010${gift.name}\u3011${gift.desc}` : text,
      shortTag: def.exclusive.subtitle,
      artId: deityAspect(u.deityId, u.awakened).artId,
      awakened: u.awakened,
      ownerDeityUid: u.uid,
      ownerDeityId: u.deityId,
      path: def.path,
      sealed: false
    });
  }
  for (const tid of equippedTreasureIds) {
    const tdef = TREASURES[tid];
    if (!tdef) continue;
    deck.push({
      uid: `c_${cardSeq++}_treasure_${tid}`,
      category: "treasure",
      sourceId: tid,
      name: tdef.activeName,
      cost: tdef.active.cost,
      reusable: !!tdef.active.reusable,
      desc: getTreasureActiveDescription(tdef, equippedTreasureLevels[tid].level, equippedTreasureLevels[tid].refine),
      shortTag: tdef.active.summary,
      artId: tdef.artId,
      treasureTier: tdef.tier,
      path: tdef.path,
      isMerit: tdef.isMerit
    });
  }
  const chosenScrolls = new Set((save.deckScrolls || []).slice(0, MAX_SCROLLS));
  const loadout = { equippedTreasureIds, equippedTreasureLevels };
  for (const sid of chosenScrolls) {
    const sdef = SECRET_SCROLLS[sid];
    if (!sdef) continue;
    const guardian = getGuardianDetails(loadout, sid);
    deck.push({
      uid: `c_${cardSeq++}_scroll_${sid}`,
      category: sdef.category,
      sourceId: sid,
      name: sdef.name,
      cost: sdef.cost,
      reusable: !!sdef.reusable,
      desc: getFormationDetails(loadout, sid)?.desc ?? guardian?.desc ?? sdef.desc,
      shortTag: guardian?.shortTag ?? sdef.shortTag,
      artId: sdef.artId
    });
  }
  const state = {
    stageId: stage.id,
    scene: stage.scene,
    seed,
    rngState: seed >>> 0,
    round: 0,
    phase: "player_planning",
    winner: null,
    units,
    playerSynergies,
    enemySynergies,
    equippedTreasureIds,
    equippedTreasureLevels,
    resonance,
    spirit: 4,
    maxSpirit: 4,
    drawPile: deck,
    hand: [],
    exhaustPile: [],
    discardPile: [],
    tuckUsedThisRound: false,
    cardsPlayedThisRound: 0,
    reusablePlayedUidsThisRound: [],
    nextRoundSpiritPenalty: 0,
    nextSpiritBonus: 0,
    roundProcs: {},
    ccImmunityUsedUids: [],
    zhaoWealthStacks: 0,
    playerArray: null,
    enemyArray: null,
    playerGuardian: null,
    enemyGuardian: null,
    roundTriggerCounts: { counters: 0, reactions: 0, treasureProcs: 0, spiritRefunded: 0 },
    totalCardsPlayed: 0,
    totalExclusivesPlayed: 0,
    totalTreasuresActivated: 0,
    totalArraysDeployed: 0,
    totalGuardiansTriggered: 0,
    totalReactionsTriggered: 0,
    log: []
  };
  shuffleDeterministic(state, state.drawPile);
  const events = [];
  const pUnits = state.units.filter((u) => u.team === "player");
  if (getSynergyTier(playerSynergies, "primordial") >= 1) {
    for (const u of pUnits) addStatus(state, u, "synergy", { kind: "shield", turns: 3, value: Math.round(u.maxHp * 0.14) }, events);
  }
  if (getSynergyTier(playerSynergies, "chan") >= 1) {
    for (const u of pUnits) addRage(u, 22, events);
  }
  for (const team of ["player", "enemy"]) {
    if (livingHero(state, "yuanshi", false, team)) {
      for (const u of units) if (u.team === team) addRage(u, 20, events);
    }
  }
  for (const u of units) {
    const def = DEITIES[u.deityId];
    if (def?.passive.key === "pangu_bastion") {
      addStatus(state, u, u.uid, { kind: "shield", turns: 3, value: Math.round(u.maxHp * 0.24) }, events);
    }
  }
  const startShieldT = getTeamTreasurePassive(state, "battle_start_shield");
  if (startShieldT) {
    for (const u of pUnits) addStatus(state, u, "treasure", { kind: "shield", turns: 2, value: Math.round(u.maxHp * startShieldT.val) }, events);
    events.push({ type: "treasure_passive", treasureId: startShieldT.treasureId, treasureName: startShieldT.name, label: `${startShieldT.name}\u5F00\u5C40\u62A4\u76FE` });
  }
  const meritBlessT = getTeamTreasurePassive(state, "merit_blessing");
  if (meritBlessT) {
    for (const u of pUnits) addStatus(state, u, "treasure", { kind: "def_up", turns: 2, value: meritBlessT.val }, events);
  }
  if (stage.enemyArrayId && SECRET_SCROLLS[stage.enemyArrayId]?.arraySpec) {
    const sdef = SECRET_SCROLLS[stage.enemyArrayId];
    const anchor = pickBestArrayAnchor(state, "enemy", sdef.arraySpec.preferredPath);
    if (anchor) {
      state.enemyArray = activeFormation(state, sdef.id, anchor);
      events.push({ type: "array_deployed", array: { ...state.enemyArray } });
    }
  }
  beginRound(state, events);
  return { state, events };
}
function openingHandSize(deckSize) {
  return deckSize >= 13 ? 5 : 4;
}
function drawCards(state, count2, events) {
  if (isForecast(state)) return [];
  const drawn = [];
  const HAND_LIMIT = 7;
  for (let i = 0; i < count2; i++) {
    if (state.hand.length >= HAND_LIMIT) break;
    if (state.drawPile.length === 0 && state.discardPile.length > 0) {
      state.drawPile.push(...state.discardPile.splice(0));
      shuffleDeterministic(state, state.drawPile);
    }
    if (state.drawPile.length === 0) break;
    const card = state.drawPile.pop();
    state.hand.push(card);
    drawn.push(card);
  }
  if (drawn.length > 0) events.push({ type: "card_drawn", cards: drawn });
  return drawn;
}
function refreshPlannedActions(state) {
  for (const u of state.units.filter((x) => x.alive && x.team === "player")) {
    if (u.exclusiveOverride) {
      u.plannedAction = "exclusive";
    } else if (u.rage >= 100 && !getStatus(u, "seal")) {
      u.plannedAction = "ultimate";
    } else {
      u.plannedAction = "basic";
    }
  }
}
function beginRound(state, events) {
  state.round += 1;
  state.phase = "player_planning";
  const spiritPen = state.nextRoundSpiritPenalty || 0;
  state.nextRoundSpiritPenalty = 0;
  state.spirit = Math.max(1, state.maxSpirit - spiritPen + (state.nextSpiritBonus ?? 0));
  state.nextSpiritBonus = 0;
  state.roundProcs = {};
  state.tuckUsedThisRound = false;
  state.cardsPlayedThisRound = 0;
  state.previousExclusivePath = void 0;
  state.reusablePlayedUidsThisRound = [];
  state.roundTriggerCounts = { counters: 0, reactions: 0, treasureProcs: 0, spiritRefunded: 0 };
  for (const u of state.units) {
    u.exclusiveOverride = null;
  }
  const pAlive = state.units.filter((u) => u.alive && u.team === "player");
  const eAlive = state.units.filter((u) => u.alive && u.team === "enemy");
  for (const u of state.units) {
    if (!u.alive) continue;
    const friendly = u.team === "player" ? pAlive : eAlive;
    const opponents = u.team === "player" ? eAlive : pAlive;
    const pkey = DEITIES[u.deityId]?.passive.key;
    if (pkey === "nuwa_nurture") {
      const contract = nurture(friendly, u, events);
      const core = contract?.core;
      if (core && u.awakened && getStatus(core, "heartlink")?.stacks === LINK.max && core.hp >= LINK.healthy * core.maxHp && core.rage < 100) {
        addRage(core, LINK.rage, events, state);
        if (!contract.grew)
          statusFrame(core, events, "heartlink", "\u7075\u5951\xB7\u5F52\u5143", true, { kind: "relay", sourceUid: u.uid, level: LINK.max });
      }
      const lowest = [...friendly].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) {
        healUnit(state, u, lowest, mend(u, lowest.maxHp * 0.1), events);
        cleanseDebuffs(state, lowest, 1, u, events);
        grantCreation(lowest, 1, events);
      }
    } else if (pkey === "ao_bing_scales") {
      const ally = friendly.find((a) => a !== u && getColIndex(a) === getColIndex(u)) ?? u;
      addStatus(state, ally, u.uid, { kind: "shield", turns: 2, value: Math.round(u.maxHp * 0.12) }, events);
    } else if (pkey === "wujing_calm") {
      cleanseDebuffs(state, u, 1, u, events);
      addStatus(state, u, u.uid, { kind: "shield", turns: 2, value: Math.round(u.maxHp * 0.08) }, events);
      if (hasGift(u, "sha_wujing")) {
        const lowest = friendly.filter((ally) => ally !== u).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
        if (lowest) {
          statusFrame(u, events, "shield", AWAKENING_GIFTS.sha_wujing.name);
          addStatus(state, lowest, u.uid, { kind: "shield", turns: 2, value: getShieldTotal(u) }, events);
        }
      }
    } else if (pkey === "fuxi_bagua") {
      const anchor = getTeamArray(state, opposite(u.team))?.anchorUid;
      const foe = opponents.find((enemy) => enemy.uid === anchor) ?? opponents[0];
      if (foe) addStatus(state, foe, u.uid, { kind: "weak_spot", turns: 2, value: 0.24 }, events);
    }
  }
  if (state.playerArray?.effectKey === "liangyi_dust_array") {
    const fort = 1 + (getTeamTreasurePassive(state, "array_fortify")?.val ?? 0);
    for (const u of pAlive) addStatus(state, u, "array", { kind: "shield", turns: 2, value: Math.round(u.maxHp * 0.1 * fort) }, events);
  }
  const regenT = getTeamTreasurePassive(state, "round_start_regen");
  if (regenT && state.round > 1) {
    for (const u of pAlive) healUnit(state, null, u, Math.round(u.maxHp * regenT.val), events, "treasure");
  }
  const ropeT = getTeamTreasurePassive(state, "debuff_cleanse_guard");
  if (ropeT && state.round > 1) {
    const afflicted = pAlive.find((u) => u.statuses.some((s) => isDebuff(s.kind)));
    if (afflicted) cleanseDebuffs(state, afflicted, 1, null, events);
  }
  const millT = getTeamTreasurePassive(state, "chaos_domination");
  if (millT && state.round > 1) {
    for (const e of eAlive) {
      const sh = e.statuses.find((s) => s.kind === "shield");
      if (sh && sh.value > 0) {
        sh.value = Math.max(0, Math.round(sh.value * 0.8));
        if (sh.value <= 0) e.statuses = e.statuses.filter((s) => s !== sh);
        statusFrame(e, events, "shield");
      }
      if (e.rage < 100) suppress(state, e, 10, events);
    }
  }
  const cycleT = getTeamTreasurePassive(state, "primordial_cycle");
  if (cycleT && state.round > 1) {
    for (const u of pAlive) addRage(u, 8, events, state);
  }
  events.push({ type: "round_start", round: state.round, spirit: state.spirit, maxSpirit: state.maxSpirit });
  declareEnemyIntents(state, events);
  drawCards(state, state.round === 1 ? openingHandSize(state.drawPile.length) : 3, events);
  refreshPlannedActions(state);
}
function pickAutoSwapPair(state) {
  const allies = state.units.filter((u) => u.alive && u.team === "player");
  const foes = state.units.filter((u) => u.alive && u.team === "enemy" && u.intent);
  if (!allies.length) return null;
  const exposure = (u, slot, protectedByCard) => {
    const role = DEITIES[u.deityId].role;
    const frontline = role === "tank" || role === "warrior";
    let incoming = 0;
    for (const e of foes) {
      const intent = e.intent;
      const follows = intent.lockType === "lock_unit";
      if (!(follows ? intent.targetUids.includes(u.uid) : intent.targetSlots.includes(slot))) continue;
      const skill = intent.actionKind === "ultimate" ? DEITIES[e.deityId].ultimate : DEITIES[e.deityId].basic;
      const area = intent.lockType === "lock_col" || intent.lockType === "lock_row" || intent.lockType === "all_allies";
      const row = slot >= 3 ? area ? 0.75 : 1 : role === "tank" ? 0.72 : frontline ? 0.88 : 1.55;
      incoming += e.atk * skill.power * row * 260 / (260 + u.def) / (intent.lockType === "scatter" ? allies.length : 1);
    }
    const shield = Math.min(0.48 * u.maxHp, getShieldTotal(u) + (protectedByCard ? 0.16 * u.maxHp : 0));
    const risk = Math.max(0, incoming - shield) / Math.max(1, u.hp);
    return risk + (risk >= 1 ? 1 : 0) + (slot < 3 && !frontline ? 0.32 : slot >= 3 && frontline ? 0.1 : 0);
  };
  let best = -Infinity;
  let pair = null;
  for (const a of allies) {
    const before = exposure(a, a.slot, false);
    for (let slot = 0; slot < 6; slot++) {
      if (slot === a.slot) continue;
      const b = allies.find((u) => u.slot === slot);
      if (b && b.slot < a.slot) continue;
      let safety = before - exposure(a, slot, true);
      if (b) safety += exposure(b, slot, false) - exposure(b, a.slot, true) + 0.025;
      if (a.slot % 3 === slot % 3) safety += 0.01;
      if (safety > best) {
        best = safety;
        pair = [a.slot, slot];
      }
    }
  }
  return pair;
}
function alchemyRefund(state, card) {
  return card.cost > 0 && (card.category === "art" || card.category === "treasure") && !state.roundProcs?.alchemy && livingHero(state, "laojun", true);
}
function alchemyPair(state, card) {
  if (card.category !== "art" && card.category !== "treasure" || state.roundProcs?.elixir || !livingHero(state, "laojun")) return;
  if (card.category === "treasure" && state.roundProcs?.brew_art) return "\u4E39\u6210\xB7\u5168\u961F\u51C0\u53161";
  if (card.category === "art" && state.roundProcs?.brew_treasure) return "\u4E39\u6210\xB7\u5168\u961F\u56DE\u601212";
}
function investiture(state) {
  return !state.roundProcs?.investiture && livingHero(state, "jiang_ziya", true);
}
function earnsDuoRefund(state, card) {
  const first = state.previousExclusivePath;
  if (!first || card.category !== "deity" || state.roundProcs?.duoRefund) return false;
  const { pattern, primaryPath, secondaryPath } = state.resonance;
  switch (pattern) {
    case "4-0-0":
      return first === primaryPath && card.path === primaryPath;
    case "3-1-0":
      return first === primaryPath && card.path === secondaryPath;
    case "2-2-0":
      return first === primaryPath && card.path === secondaryPath || first === secondaryPath && card.path === primaryPath;
    default:
      return false;
  }
}
function previewCardPlay(state, cardUid) {
  const card = state.hand.find((c) => c.uid === cardUid);
  if (!card) {
    return { playable: false, reason: "\u624B\u724C\u4E0D\u5B58\u5728", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "" };
  }
  if (state.phase !== "player_planning") {
    return { playable: false, reason: "\u6F14\u6B66\u8FDB\u884C\u4E2D", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "" };
  }
  if (card.cost > state.spirit) {
    return { playable: false, reason: `\u7075\u529B\u4E0D\u8DB3\uFF08\u9700${card.cost}\uFF0C\u5F53\u524D${state.spirit}\uFF09`, cardUid, beneficiaryUids: [], targetUids: [], summaryText: card.desc };
  }
  if (card.reusable && state.reusablePlayedUidsThisRound.includes(card.uid)) {
    return { playable: false, reason: "\u53EF\u5FAA\u73AF\u724C\u6BCF\u8F6E\u9650\u51FA1\u6B21", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "\u9632\u6B62\u65E0\u9650\u5FAA\u73AF\uFF1A\u4E0B\u8F6E\u53EF\u518D\u65BD\u653E" };
  }
  const pAlive = state.units.filter((u) => u.alive && u.team === "player");
  const eAlive = state.units.filter((u) => u.alive && u.team === "enemy");
  if (card.category === "deity") {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
    if (!owner || !owner.alive || card.sealed) {
      return { playable: false, reason: "\u795E\u5C06\u5DF2\u9668\u843D\uFF08\u4E13\u5C5E\u724C\u5DF2\u5C01\u5B58\uFF09", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "\u590D\u6D3B\u540E\u89E3\u5C01" };
    }
    if (owner.exclusiveOverride) {
      return { playable: false, reason: "\u8BE5\u795E\u5C06\u672C\u8F6E\u5DF2\u66FF\u6362\u4E13\u5C5E\u5F3A\u6280", cardUid, beneficiaryUids: [owner.uid], targetUids: [], summaryText: "\u6BCF\u540D\u795E\u5C06\u6BCF\u8F6E\u4EC51\u4E2A\u4E3B\u52A8\u69FD" };
    }
    const def = DEITIES[owner.deityId];
    const fromKind = owner.plannedAction === "ultimate" ? "ultimate" : "basic";
    const fromName = fromKind === "ultimate" ? def.ultimate.name : def.basic.name;
    const targets = def.exclusive.skill.target === "random_enemies" ? eAlive : resolveSkillTargets(state, owner, def.exclusive.skill);
    const isAllySkill = def.exclusive.skill.target === "all_allies" || def.exclusive.skill.target === "lowest_ally" || def.exclusive.skill.target === "ally_single" || def.exclusive.skill.target === "self";
    const control = getStatus(owner, "stun") ? "\u7729\u6655" : getStatus(owner, "seal") ? "\u5C01\u6CD5" : "";
    const blessed = investiture(state);
    const rescue = owner.deityId === "zhao_gongming" && wealthRecipient(state, blessed ? owner : void 0);
    const returning = owner.deityId === "nuwa" || owner.deityId === "guanyin" ? state.units.filter((u) => u.team === "player" && !u.alive).slice(0, hasGift(owner, "nuwa") ? Infinity : 1) : [];
    const hint = rescue ? ` \xB7 \u80172\u8D22\u6C14\u62A4${DEITIES[rescue.deityId].name}` : returning.length ? ` \xB7 \u590D\u6D3B${returning.length}\u4EBA` : owner.deityId === "sun_wukong" && owner.passiveUsed ? " \xB7 \u5206\u8EAB\u88AD\u5168\u573A" : owner.deityId === "nuwa" ? " \xB7 \u5168\u961F\u9020\u5316+1" : "";
    const ccWarn = !control ? "" : livingHero(state, "tang_sanzang") ? ` \xB7 ${control}\u4E2D\uFF0C\u5510\u50E7\u6BCF\u8F6E\u53EF\u89E3\u63A71\u4EBA` : ` \xB7 ${control}\u4E2D\uFF0C\u672A\u89E3\u63A7\u5C06\u53D6\u6D88\u672C\u8F6E\u4E13\u5C5E`;
    return {
      playable: true,
      cardUid,
      beneficiaryUids: isAllySkill ? [...targets, ...returning].map((u) => u.uid) : rescue && owner !== rescue ? [owner.uid, rescue.uid] : [owner.uid],
      targetUids: isAllySkill ? [] : targets.map((u) => u.uid),
      overrideInfo: {
        uid: owner.uid,
        deityName: def.name,
        fromKind,
        fromName,
        toName: def.exclusive.skill.name,
        keepsRage: blessed ? 100 : owner.rage
      },
      summaryText: `\u8986\u76D6${def.name}\u672C\u8F6E\u3010${fromKind === "ultimate" ? "\u7EDD\u6280" : "\u5E38\u89C4\u6280"}\xB7${fromName}\u3011\u2192\u3010${def.exclusive.skill.name}\u3011` + (blessed ? "\uFF08\u70B9\u5C06\xB7\u56DE\u6EE1\u6012\u6C14\uFF0C\u83B7\u5F97\u4E0D\u5C48\uFF09" : `\uFF08\u4FDD\u7559${owner.rage}\u6012\uFF09`) + (earnsDuoRefund(state, card) ? " \xB7 \u5171\u9E23\u56DE\u70751\u70B9" : "") + hint + ccWarn
    };
  }
  const pair = alchemyPair(state, card);
  const rebate = (alchemyRefund(state, card) ? " \xB7 \u4E5D\u8F6C\u8FD8\u4E39\u56DE\u70751\u70B9" : "") + (pair ? " \xB7 " + pair : "");
  if (card.category === "treasure") {
    const tdef = TREASURES[card.sourceId];
    if (!tdef) return { playable: false, reason: "\u7075\u5B9D\u6570\u636E\u7F3A\u5931", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "" };
    const isAlly = tdef.active.target === "all_allies" || tdef.active.target === "lowest_ally" || tdef.active.target === "self" || tdef.active.target === "ally_single";
    const dummyActor = pAlive[0] || state.units[0];
    const tList = isAlly ? tdef.active.target === "lowest_ally" && pAlive.length ? [[...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : pAlive : dummyActor && tdef.active.target !== "random_enemies" ? resolveSkillTargets(state, dummyActor, tdef.active) : eAlive;
    return {
      playable: true,
      cardUid,
      beneficiaryUids: isAlly ? tList.map((u) => u.uid) : [],
      targetUids: isAlly ? [] : tList.map((u) => u.uid),
      summaryText: `\u663E\u5F62\u3010${tdef.name}\u3011\u4E3B\u52A8\u724C\uFF08\u6D88\u8017\u540E\u88AB\u52A8\u4ECD\u6574\u573A\u6709\u6548\uFF09` + rebate
    };
  }
  const sdef = SECRET_SCROLLS[card.sourceId];
  if (!sdef) return { playable: false, reason: "\u79D8\u5377\u6570\u636E\u7F3A\u5931", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "" };
  if (card.category === "array" && sdef.arraySpec) {
    const anchor = pickBestArrayAnchor(state, "player", sdef.arraySpec.preferredPath);
    if (!anchor) return { playable: false, reason: "\u65E0\u5B58\u6D3B\u9635\u773C", cardUid, beneficiaryUids: [], targetUids: [], summaryText: "" };
    const replaceHint = state.playerArray ? `\uFF08\u548C\u5E73\u66FF\u6362\u3010${state.playerArray.name}\u3011\uFF0C\u65E0\u53CD\u566C\uFF09` : "";
    return {
      playable: true,
      cardUid,
      beneficiaryUids: pAlive.map((u) => u.uid),
      targetUids: [],
      anchorUid: anchor.uid,
      summaryText: `\u7ED1\u5B9A\u9635\u773C\u3010${DEITIES[anchor.deityId]?.name}\u3011\u5C55\u5F00${sdef.name}${replaceHint}`
    };
  }
  if (card.category === "guardian" && sdef.guardianSpec) {
    if (state.playerGuardian && !state.playerGuardian.triggered) {
      return {
        playable: false,
        reason: `\u62A4\u6CD5\u53F0\u5DF2\u4F0F\u7F6E\u3010${state.playerGuardian.name}\u3011\uFF08\u6BCF\u65B9\u6700\u591A1\u5F20\uFF09`,
        cardUid,
        beneficiaryUids: [],
        targetUids: [],
        summaryText: sdef.guardianSpec.triggerDesc
      };
    }
    return {
      playable: true,
      cardUid,
      beneficiaryUids: pAlive.map((u) => u.uid),
      targetUids: [],
      summaryText: `\u4F0F\u7F6E\u62A4\u6CD5\uFF1A${sdef.guardianSpec.triggerDesc}`
    };
  }
  const eff = sdef.artEffect;
  if (eff?.kind === "swap_protect") {
    const pair2 = pickAutoSwapPair(state);
    const affected = pair2 ? pAlive.filter((u) => u.slot === pair2[0] || u.slot === pair2[1]).map((u) => u.uid) : [];
    return {
      playable: true,
      cardUid,
      beneficiaryUids: affected,
      targetUids: [],
      swapPair: pair2 || void 0,
      summaryText: (pair2 ? `\u81EA\u52A8\u6362\u4F4D\u5E76\u62A4\u76FE\uFF1A\u683C${pair2[0] + 1} \u21C4 \u683C${pair2[1] + 1}` : "\u81EA\u52A8\u62A4\u76FE\u8C03\u6574\u7AD9\u4F4D") + rebate
    };
  }
  if (eff?.kind === "break_array_strike" || eff?.kind === "weaken_curse") {
    const primaryTarget = pAlive[0] ? pickPrimaryEnemyTarget(state, pAlive[0], "any_enemy", true) : eAlive[0];
    const targets = eff.kind === "weaken_curse" ? eAlive : state.enemyArray ? [state.units.find((u) => u.uid === state.enemyArray.anchorUid) || primaryTarget].filter((u) => !!u) : primaryTarget ? [primaryTarget] : [];
    return {
      playable: true,
      cardUid,
      beneficiaryUids: [],
      targetUids: targets.map((u) => u.uid),
      summaryText: (eff.kind === "break_array_strike" && state.enemyArray ? `\u7834\u9664\u654C\u9635\u3010${state.enemyArray.name}\u3011\u5E76\u89E6\u53D1\u53CD\u566C\uFF01` : sdef.shortTag) + rebate
    };
  }
  if (eff?.kind === "focus_buff") {
    const topDps = [...pAlive].sort((a, b) => b.atk - a.atk)[0];
    return { playable: true, cardUid, beneficiaryUids: topDps ? [topDps.uid] : [], targetUids: [], summaryText: (topDps ? `\u52A0\u6301\u3010${DEITIES[topDps.deityId]?.name}\u3011\u9AD8\u66B4\u589E\u653B` : sdef.shortTag) + rebate };
  }
  return { playable: true, cardUid, beneficiaryUids: pAlive.map((u) => u.uid), targetUids: [], summaryText: sdef.shortTag + rebate };
}
function tuckCard(state, cardUid) {
  const events = [];
  if (state.phase !== "player_planning") return { ok: false, reason: "\u975E\u51FA\u724C\u9636\u6BB5", events };
  if (state.tuckUsedThisRound) return { ok: false, reason: "\u672C\u8F6E\u7F6E\u5E95\u6362\u724C\u5DF2\u4F7F\u7528\uFF08\u6BCF\u8F6E\u96501\u6B21\uFF09", events };
  const idx = state.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return { ok: false, reason: "\u624B\u724C\u4E0D\u5B58\u5728", events };
  if (state.drawPile.length === 0 && state.discardPile.length === 0) {
    return { ok: false, reason: "\u724C\u5E93\u5DF2\u7A7A\uFF0C\u65E0\u6CD5\u6362\u724C", events };
  }
  const [card] = state.hand.splice(idx, 1);
  if (state.drawPile.length === 0 && state.discardPile.length > 0) {
    state.drawPile.push(...state.discardPile.splice(0));
    shuffleDeterministic(state, state.drawPile);
  }
  state.drawPile.unshift(card);
  state.tuckUsedThisRound = true;
  drawCards(state, 1, events);
  return { ok: true, events };
}
function meanStat(units, key) {
  return units.reduce((sum, u) => sum + u[key], 0) / Math.max(1, units.length);
}
function playCard(state, cardUid) {
  const events = [];
  const preview = previewCardPlay(state, cardUid);
  if (!preview.playable) {
    return { ok: false, reason: preview.reason || "\u5F53\u524D\u65E0\u6CD5\u6253\u51FA", events };
  }
  const idx = state.hand.findIndex((c) => c.uid === cardUid);
  const [card] = state.hand.splice(idx, 1);
  state.spirit -= card.cost;
  if (earnsDuoRefund(state, card) && takeProc(state, "duoRefund")) state.spirit++;
  state.previousExclusivePath = card.category === "deity" ? card.path : void 0;
  state.cardsPlayedThisRound += 1;
  state.totalCardsPlayed += 1;
  const consumed = !card.reusable;
  if (consumed) {
    state.exhaustPile.push(card);
  } else {
    state.reusablePlayedUidsThisRound.push(card.uid);
  }
  const finalizeReusableDiscard = () => {
    if (!consumed) state.discardPile.push(card);
  };
  if (state.roundTriggerCounts.spiritRefunded < 1) {
    const triRefund = state.round === 1 && card.cost > 0 && !!state.resonance.triSynergyBonus?.firstCardSpiritRefund;
    const bellT = card.cost >= 2 ? getTeamTreasurePassive(state, "first_card_refund") : null;
    if (triRefund || bellT) {
      state.spirit += 1;
      state.roundTriggerCounts.spiritRefunded += 1;
      if (bellT) {
        events.push({ type: "treasure_passive", treasureId: bellT.treasureId, treasureName: bellT.name, label: "\u9996\u724C\u56DE\u7075+1" });
      }
    }
  }
  const played = {
    type: "card_played",
    card,
    spiritLeft: state.spirit,
    consumed,
    summary: preview.summaryText
  };
  if (card.category === "art") played.artTargets = [...preview.targetUids, ...preview.beneficiaryUids];
  events.push(played);
  const pAlive = state.units.filter((u) => u.alive && u.team === "player");
  const eAlive = state.units.filter((u) => u.alive && u.team === "enemy");
  const teamAvgAtk = pAlive.length ? Math.round(pAlive.reduce((s, u) => s + getEffectiveAtk(state, u), 0) / pAlive.length) : 200;
  const laojunBoost = (card.category === "art" || card.category === "treasure") && pAlive.some((u) => u.deityId === "laojun") && takeProc(state, "laojun") ? 1.15 : 1;
  const alchemist = alchemyRefund(state, card);
  if (alchemist && takeProc(state, "alchemy")) {
    state.spirit += 1;
    played.spiritLeft = state.spirit;
    statusFrame(alchemist, events, "regen", AWAKENING_GIFTS.laojun.name + "\xB7\u56DE\u70751\u70B9");
  }
  if (card.category === "art" || card.category === "treasure") {
    const brewer = livingHero(state, "laojun");
    if (brewer) {
      const pair = alchemyPair(state, card);
      takeProc(state, "brew_" + card.category);
      if (pair && takeProc(state, "elixir")) {
        statusFrame(brewer, events, "regen", pair);
        if (card.category === "art") grantTeamRage(state, 12, events);
        else for (const ally of pAlive) cleanseDebuffs(state, ally, 1, brewer, events);
      }
    }
  }
  const cardStrike = {
    origin: card.category,
    path: card.path,
    crit: meanStat(pAlive, "crit"),
    critDmg: meanStat(pAlive, "critDmg")
  };
  const swordMapT = getTeamTreasurePassive(state, "sword_intent_stack");
  if (swordMapT && eAlive.length > 0 && state.roundTriggerCounts.treasureProcs < 6) {
    const primaryFoe = pAlive[0] ? pickPrimaryEnemyTarget(state, pAlive[0], "any_enemy", true) : eAlive[0];
    if (primaryFoe) {
      state.roundTriggerCounts.treasureProcs += 1;
      addStatus(state, primaryFoe, "treasure", { kind: "sword_mark", turns: 3, value: 1, stacks: 1 }, events);
    }
  }
  if (card.category === "deity") {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
    const def = DEITIES[owner.deityId];
    const overrodeKind = owner.plannedAction === "ultimate" ? "ultimate" : "basic";
    owner.exclusiveOverride = def.exclusive;
    owner.plannedAction = "exclusive";
    state.totalExclusivesPlayed += 1;
    const blessed = investiture(state);
    events.push({
      type: "exclusive_armed",
      uid: owner.uid,
      deityId: owner.deityId,
      cardName: def.exclusive.skill.name,
      overrodeKind,
      keepsRage: blessed ? 100 : owner.rage
    });
    if (blessed && takeProc(state, "investiture")) {
      statusFrame(owner, events, "undying", AWAKENING_GIFTS.jiang_ziya.name);
      addRage(owner, 100, events, state);
      addStatus(state, owner, blessed.uid, { kind: "undying", turns: 2, value: 1 }, events);
    }
    const marshal = livingHero(state, "jiang_ziya");
    if (marshal) {
      if (takeProc(state, "banner")) bank(marshal, owner, events);
      const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) addRage(lowest, 8, events, state);
    }
    refreshPlannedActions(state);
    finalizeReusableDiscard();
    return { ok: true, events };
  }
  if (card.category === "treasure") {
    const tdef = TREASURES[card.sourceId];
    const eff2 = tdef.active;
    state.totalTreasuresActivated += 1;
    const isAlly = eff2.target === "all_allies" || eff2.target === "lowest_ally" || eff2.target === "self" || eff2.target === "ally_single";
    const targetUids = isAlly ? preview.beneficiaryUids : preview.targetUids;
    const targets = targetUids.map((uid) => state.units.find((u) => u.uid === uid && u.alive)).filter((u) => !!u);
    events.push({
      type: "treasure_cast",
      treasureId: tdef.id,
      treasureName: tdef.name,
      tier: tdef.tier,
      path: tdef.path,
      isMerit: tdef.isMerit,
      targetUids,
      vfx: eff2.vfx,
      summary: eff2.summary
    });
    if (eff2.spiritGain) state.spirit = Math.min(state.maxSpirit + 3, state.spirit + eff2.spiritGain);
    played.spiritLeft = state.spirit;
    if (eff2.drawCards) drawCards(state, eff2.drawCards, events);
    const lvInfo = state.equippedTreasureLevels[tdef.id] || { level: 1, refine: 1 };
    const lvMult = getTreasureActiveMultiplier(lvInfo.level, lvInfo.refine) * laojunBoost;
    if (!isAlly) {
      for (let ti = 0; ti < targets.length; ti++) {
        const tg = targets[ti];
        if (eff2.power && eff2.power > 0) {
          const hits = eff2.hits ?? 1;
          const dmgPerHit = Math.round(teamAvgAtk * eff2.power * lvMult / hits);
          for (let h = 0; h < hits; h++) {
            if (!tg.alive) break;
            applyDamage(state, null, tg, dmgPerHit, {
              card: cardStrike,
              element: eff2.element,
              isAoE: eff2.target === "all_enemies" || eff2.target === "enemy_col" || eff2.target === "enemy_row",
              ignoreShield: eff2.ignoreShield,
              shieldBreakerMult: eff2.breakArray ? 1.7 : 1.1
            }, events);
          }
        }
        if (tg.alive) {
          if (eff2.dispelCount) dispelBuffs(tg, eff2.dispelCount, events);
          if (eff2.rageDrain) suppress(state, tg, eff2.rageDrain, events);
          if (eff2.statuses) {
            for (const st of eff2.statuses) {
              if (st.onSelf) continue;
              if (st.primaryOnly && ti > 0) continue;
              if (nextRand(state) <= (st.chance ?? 1)) addStatus(state, tg, "treasure", st, events);
            }
          }
        }
      }
      if (eff2.breakArray && state.enemyArray) {
        triggerArrayBacklash(state, state.enemyArray, `\u7075\u5B9D\u3010${tdef.name}\u3011\u7834\u9635`, events);
      }
    }
    if (eff2.healMaxHpRatio || eff2.shieldMaxHpRatio || eff2.cleanseCount || eff2.rageGrant || eff2.allyStatuses) {
      const allyTargets = isAlly && targets.length ? targets : pAlive;
      for (const ally of allyTargets) {
        if (eff2.healMaxHpRatio) healUnit(state, null, ally, Math.round(ally.maxHp * eff2.healMaxHpRatio * lvMult), events, "treasure");
        if (eff2.shieldMaxHpRatio) addStatus(state, ally, "treasure", { kind: "shield", turns: 2, value: Math.round(ally.maxHp * eff2.shieldMaxHpRatio * lvMult) }, events);
        if (eff2.cleanseCount) cleanseDebuffs(state, ally, eff2.cleanseCount, null, events);
        if (eff2.rageGrant) addRage(ally, eff2.rageGrant, events, state);
        if (eff2.allyStatuses) {
          for (const st of eff2.allyStatuses) addStatus(state, ally, "treasure", st, events);
        }
      }
    }
    finalizeReusableDiscard();
    checkWinner(state, events);
    refreshPlannedActions(state);
    return { ok: true, events };
  }
  const sdef = SECRET_SCROLLS[card.sourceId];
  if (card.category === "array" && sdef.arraySpec) {
    const anchor = state.units.find((u) => u.uid === preview.anchorUid && u.alive) || pickBestArrayAnchor(state, "player", sdef.arraySpec.preferredPath);
    if (anchor) deployPlayerArray(state, sdef.id, anchor, events);
    finalizeReusableDiscard();
    return { ok: true, events };
  }
  if (card.category === "guardian" && sdef.guardianSpec) {
    const info = getGuardianDetails(state, sdef.id);
    const g = {
      scrollId: sdef.id,
      name: sdef.name,
      team: "player",
      trigger: sdef.guardianSpec.trigger,
      effectKey: sdef.guardianSpec.effectKey,
      triggerDesc: info.triggerDesc,
      effectDesc: info.effectDesc,
      bossFallbackDesc: info.bossFallbackDesc,
      triggered: false
    };
    state.playerGuardian = g;
    events.push({ type: "guardian_set", guardian: { ...g } });
    finalizeReusableDiscard();
    return { ok: true, events };
  }
  const eff = sdef.artEffect;
  if (eff) {
    switch (eff.kind) {
      case "spirit_draw":
        state.spirit = Math.min(state.maxSpirit + 3, state.spirit + eff.value);
        played.spiritGain = state.spirit - played.spiritLeft;
        played.spiritLeft = state.spirit;
        drawCards(state, eff.secondaryValue ?? 1, events);
        break;
      case "swap_protect": {
        const pair = preview.swapPair || pickAutoSwapPair(state);
        if (pair) {
          const [sA, sB] = pair;
          const uA = pAlive.find((u) => u.slot === sA);
          const uB = pAlive.find((u) => u.slot === sB);
          if (uA) {
            uA.slot = sB;
            if (uB) uB.slot = sA;
            events.push({ type: "reposition", uidA: uA.uid, slotA: sB, uidB: uB?.uid, slotB: sA, reason: "\u79FB\u5F62\u6362\u5F71" });
            addStatus(state, uA, "art", { kind: "shield", turns: 2, value: Math.round(uA.maxHp * eff.value * laojunBoost) }, events);
            if (uB) addStatus(state, uB, "art", { kind: "shield", turns: 2, value: Math.round(uB.maxHp * eff.value * laojunBoost) }, events);
          }
        }
        break;
      }
      case "team_shield":
        for (const u of pAlive) {
          addStatus(state, u, "art", { kind: "shield", turns: 2, value: Math.round(u.maxHp * eff.value * laojunBoost) }, events);
          if (isFrontRow(u) && eff.secondaryValue) addStatus(state, u, "art", { kind: "def_up", turns: 2, value: eff.secondaryValue }, events);
        }
        break;
      case "heal_cleanse": {
        const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        for (const u of pAlive) {
          const ratio = u === lowest ? eff.value : eff.secondaryValue ?? 0.16;
          healUnit(state, null, u, Math.round(u.maxHp * ratio * laojunBoost), events, "art");
          cleanseDebuffs(state, u, 2, null, events);
        }
        break;
      }
      case "break_array_strike": {
        const primaryTarget = pAlive[0] ? pickPrimaryEnemyTarget(state, pAlive[0], "any_enemy", true) : eAlive[0];
        const tg = (state.enemyArray ? eAlive.find((e) => e.uid === state.enemyArray.anchorUid) : null) || primaryTarget;
        played.artTargets = tg ? [tg.uid] : [];
        if (tg) {
          applyDamage(state, null, tg, Math.round(teamAvgAtk * eff.value * laojunBoost), {
            card: cardStrike,
            element: "metal",
            shieldBreakerMult: eff.secondaryValue ?? 2
          }, events);
        }
        if (state.enemyArray) {
          triggerArrayBacklash(state, state.enemyArray, "\u3010\u7834\u9635\u7384\u5149\u9525\u3011\u51FB\u788E\u9635\u773C", events);
        }
        break;
      }
      case "rage_surge":
        for (const u of pAlive) {
          addRage(u, Math.round(eff.value * laojunBoost), events, state);
          addStatus(state, u, "art", { kind: "atk_up", turns: 2, value: eff.secondaryValue ?? 0.15 }, events);
        }
        break;
      case "weaken_curse":
        for (const e of eAlive) {
          addStatus(state, e, "art", { kind: "atk_down", turns: 2, value: eff.value }, events);
          addStatus(state, e, "art", { kind: "def_down", turns: 2, value: eff.secondaryValue ?? 0.2 }, events);
        }
        break;
      case "focus_buff": {
        const top = [...pAlive].sort((a, b) => b.atk - a.atk)[0];
        if (top) {
          addStatus(state, top, "art", { kind: "crit_up", turns: 2, value: eff.value }, events);
          addStatus(state, top, "art", { kind: "atk_up", turns: 2, value: eff.secondaryValue ?? 0.25 }, events);
        }
        break;
      }
    }
  }
  finalizeReusableDiscard();
  checkWinner(state, events);
  refreshPlannedActions(state);
  return { ok: true, events };
}
function executeUnitAction(state, actor, events) {
  if (!actor.alive || state.winner) return;
  const def = DEITIES[actor.deityId];
  if (!def) return;
  const needsRescue = getStatus(actor, "stun") || getStatus(actor, "seal") && (actor.exclusiveOverride || actor.rage >= 100 && (actor.team === "player" || actor.intent?.actionKind === "ultimate"));
  const monk = needsRescue && livingHero(state, "tang_sanzang", false, actor.team);
  if (monk && teamProc(state, actor.team, "tang_sanzang")) {
    actor.statuses = actor.statuses.filter((s) => s.kind !== "stun" && s.kind !== "seal");
    creditControl(monk);
    statusFrame(actor, events, "regen", DEITIES.tang_sanzang.passive.name + "\xB7\u89E3\u63A7");
    bank(monk, actor, events);
  }
  if (getStatus(actor, "stun")) {
    events.push({ type: "action_cancelled", uid: actor.uid, reason: "\u7729\u6655\u675F\u7F1A", wasExclusive: !!actor.exclusiveOverride });
    actor.exclusiveOverride = null;
    return;
  }
  let skill;
  let skillKind;
  if (actor.team === "player") {
    if (actor.exclusiveOverride) {
      if (getStatus(actor, "seal")) {
        events.push({ type: "action_cancelled", uid: actor.uid, reason: "\u5C01\u6CD5\u6253\u65AD", wasExclusive: true });
        actor.exclusiveOverride = null;
        return;
      }
      skill = actor.exclusiveOverride.skill;
      skillKind = "exclusive";
      actor.exclusiveCasts += 1;
      actor.exclusiveOverride = null;
    } else if (actor.rage >= 100 && !getStatus(actor, "seal")) {
      skill = def.ultimate;
      skillKind = "ultimate";
      addRage(actor, -100, events);
    } else {
      skill = def.basic;
      skillKind = "basic";
    }
  } else {
    const wantsUlt = actor.intent?.actionKind === "ultimate";
    if (wantsUlt && actor.rage >= 100 && !getStatus(actor, "seal")) {
      skill = def.ultimate;
      skillKind = "ultimate";
      addRage(actor, -100, events);
    } else {
      if (wantsUlt && actor.rage < 100)
        statusFrame(actor, events, "seal", "\u7EDD\u6280\u53D7\u963B", false, { kind: "interrupt", sourceUid: actor.uid, level: 1 });
      skill = def.basic;
      skillKind = "basic";
    }
  }
  let targets;
  if (actor.team === "enemy" && actor.intent && skillKind === actor.intent.actionKind && skill.target !== "all_allies" && skill.target !== "lowest_ally" && skill.target !== "ally_single" && skill.target !== "self") {
    const pAlive = state.units.filter((u) => u.alive && u.team === "player");
    const pFrontAlive = pAlive.filter((u) => isFrontRow(u));
    if (actor.intent.lockType === "lock_col") {
      const col = actor.intent.targetSlots[0] % 3;
      const inCol = pAlive.filter((u) => getColIndex(u) === col);
      targets = inCol.length > 0 ? inCol : resolveSkillTargets(state, actor, skill);
    } else if (actor.intent.lockType === "lock_row") {
      targets = pFrontAlive.length ? pFrontAlive : pAlive;
    } else if (actor.intent.lockType === "lock_slot") {
      const slot = actor.intent.targetSlots[0];
      const atSlot = pAlive.find((u) => u.slot === slot);
      targets = atSlot ? [atSlot] : resolveSkillTargets(state, actor, skill);
    } else if (actor.intent.lockType === "lock_unit" && actor.intent.targetUids.length > 0) {
      const locked = pAlive.find((u) => u.uid === actor.intent.targetUids[0]);
      const taunter = !skill.pierceFront ? pAlive.find((u) => getStatus(u, "taunt")) : null;
      const frontBlocked = !skill.pierceFront && skill.target === "front_enemy" && locked && !isFrontRow(locked) && pFrontAlive.length > 0;
      targets = taunter ? [taunter] : locked && !frontBlocked ? [locked] : resolveSkillTargets(state, actor, skill);
    } else {
      targets = resolveSkillTargets(state, actor, skill);
    }
  } else {
    targets = resolveSkillTargets(state, actor, skill);
  }
  let bossDamageNerf = 1;
  if (actor.team === "enemy") {
    const g = getTeamGuardian(state, "player");
    if (g && !g.triggered) {
      const taijiT = getTeamTreasurePassive(state, "guardian_empower");
      const gMult = taijiT ? 1 + taijiT.val : 1;
      const isAoE = skill.target === "all_enemies" || skill.target === "enemy_row" || skill.target === "enemy_col";
      const hitsBackline = targets.some((t) => t.team === "player" && !isFrontRow(t)) && !isAoE;
      if (g.trigger === "on_enemy_ult" && skillKind === "ultimate") {
        g.triggered = true;
        setTeamGuardian(state, "player", null);
        state.totalGuardiansTriggered += 1;
        if (actor.isBoss) {
          bossDamageNerf = Math.max(0.45, 1 - 0.38 * gMult);
          events.push({
            type: "guardian_triggered",
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: true,
            effectText: `\u5B9A\u6D77\u9547\u9B42\xB7\u9996\u9886\u7EDD\u6280\u51CF\u4F24${Math.round((1 - bossDamageNerf) * 1e4) / 100}%\u5E76\u7834\u7532\uFF01`
          });
          addStatus(state, actor, "guardian", { kind: "def_down", turns: 2, value: 0.25 }, events);
        } else {
          events.push({
            type: "guardian_triggered",
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: true,
            bossFallback: false,
            effectText: `\u5B9A\u6D77\u9547\u9B42\u6253\u65AD\u3010${def.name}\u3011\u7EDD\u6280\uFF01`
          });
          if (taijiT) {
            for (const ally of state.units.filter((u) => u.alive && u.team === "player")) {
              cleanseDebuffs(state, ally, 1, null, events);
              addRage(ally, 12, events, state);
            }
          }
          return;
        }
      } else if (g.trigger === "on_enemy_aoe" && isAoE) {
        g.triggered = true;
        setTeamGuardian(state, "player", null);
        state.totalGuardiansTriggered += 1;
        events.push({
          type: "guardian_triggered",
          guardian: { ...g },
          triggerSourceUid: actor.uid,
          cancelledAction: false,
          bossFallback: false,
          effectText: `\u91D1\u5149\u62A4\u4F53\xB7\u5168\u961F\u5C55\u5F00${Math.round(2200 * gMult) / 100}%\u62A4\u76FE\u5E76\u53CD\u9707\uFF01`
        });
        for (const ally of state.units.filter((u) => u.alive && u.team === "player")) {
          addStatus(state, ally, "guardian", { kind: "shield", turns: 2, value: Math.round(ally.maxHp * 0.22 * gMult) }, events);
          if (taijiT) {
            cleanseDebuffs(state, ally, 1, null, events);
            addRage(ally, 10, events, state);
          }
        }
        applyDamage(
          state,
          null,
          actor,
          Math.round(actor.atk * 0.55 * gMult),
          { card: { origin: "guardian" }, isCounter: true, isTrue: true },
          events
        );
        if (!actor.alive) {
          checkWinner(state, events);
          return;
        }
      } else if (g.trigger === "on_backline_hit" && hitsBackline) {
        g.triggered = true;
        setTeamGuardian(state, "player", null);
        state.totalGuardiansTriggered += 1;
        const tank = state.units.filter((u) => u.alive && u.team === "player" && isFrontRow(u)).sort((a, b) => b.hp - a.hp)[0];
        if (tank) {
          targets = [tank];
          bossDamageNerf = 0.75;
          events.push({
            type: "guardian_triggered",
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: false,
            effectText: `\u5947\u95E8\u622A\u5F71\uFF1A\u3010${DEITIES[tank.deityId]?.name}\u3011\u62E6\u622A\u63F4\u62A4\u5E76\u53CD\u51FB\uFF01`
          });
          applyDamage(state, tank, actor, Math.round(getEffectiveAtk(state, tank) * 0.85 * gMult), { isCounter: true, element: tank.element }, events);
          if (!actor.alive) {
            checkWinner(state, events);
            return;
          }
        } else {
          events.push({
            type: "guardian_triggered",
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: false,
            effectText: `\u5947\u95E8\u622A\u5F71\xB7\u540E\u6392\u83B7\u5F97${Math.round(2800 * gMult) / 100}%\u62A4\u76FE\uFF01`
          });
          for (const ally of state.units.filter((u) => u.alive && u.team === "player" && !isFrontRow(u))) {
            addStatus(state, ally, "guardian", { kind: "shield", turns: 2, value: Math.round(ally.maxHp * 0.28 * gMult) }, events);
          }
        }
        if (taijiT) {
          for (const ally of state.units.filter((u) => u.alive && u.team === "player")) addRage(ally, 10, events, state);
        }
      }
    }
  }
  if (skill.power > 0 && targets.length === 1 && ["front_enemy", "back_enemy", "any_enemy"].includes(skill.target) && !isFrontRow(targets[0])) {
    const guard = otherInColumn(state, targets[0]);
    if (guard?.deityId === "pangu" && getShieldTotal(guard) && teamProc(state, guard.team, "pangu_guard")) {
      bank(guard, targets[0], events);
      targets = [guard];
      statusFrame(guard, events, "shield", "\u76D8\u53E4\xB7\u64CE\u5929\u4EE3\u53D7");
    }
  }
  const cast = {
    type: "cast",
    ...actor.isBoss ? { bossPhase: actor.bossPhase } : {},
    casterUid: actor.uid,
    deityId: actor.deityId,
    skillKind,
    skillName: skill.name,
    vfx: skill.vfx,
    propId: skill.propId || def.signatureProp,
    targetUids: targets.map((t) => t.uid)
  };
  events.push(cast);
  if (actor.team === "player") {
    if (skill.id === "zhao_ex") {
      const recipient = wealthRecipient(state);
      if (recipient) {
        state.zhaoWealthStacks -= 2;
        statusFrame(actor, events, "regen", "\u6563\u8D22\xB7\u4F59" + state.zhaoWealthStacks + "\u5C42");
        addStatus(state, recipient, actor.uid, { kind: "undying", turns: 2, value: 1 }, events);
      }
    }
    if (skill.id === "bajie_ex") {
      const other = otherInColumn(state, actor);
      if (other) {
        const eaten = cleanseDebuffs(state, other, 2, actor, events);
        if (eaten) {
          statusFrame(actor, events, "regen", "\u4EE3\u541E\xB7" + eaten + "\u5384");
          addRage(actor, 15 * eaten, events, state);
        }
      }
    }
  }
  if (actor.deityId === "tieshan" && skillKind !== "basic") returnFire(state, actor, events);
  if (skillKind === "basic" && skill.rageGain > 0) {
    addRage(actor, skill.rageGain, events, state);
  }
  const myArrNow = getTeamArray(state, actor.team);
  if (myArrNow?.effectKey === "wuxing_creation_array" && myArrNow.anchorUid === actor.uid) {
    addRage(actor, 15, events, state);
  }
  const hpBefore = actor.hp;
  const stroke = commitStroke(actor, skillKind, events);
  if (stroke?.risk) cast.fuel = hpBefore - actor.hp;
  if (actor.deityId === "nuwa")
    cast.wardUid = state.units.find((u) => u.alive && getStatus(u, "heartlink")?.sourceId === actor.uid)?.uid;
  const skillScale = getSkillMultiplier(actor.skillLv);
  const enhanced = skillScale * (1 + (stroke?.reserve?.stacks ?? 0) * RESERVE.bonus);
  const effAtk = getEffectiveAtk(state, actor);
  const westUltMult = actor.team === "player" && skillKind !== "basic" && getSynergyTier(state.playerSynergies, "west") >= 2 ? 1.24 : 1;
  const reviveUlt = skillKind === "ultimate" && hasGift(actor, "nuwa");
  const reviveAll = skillKind === "exclusive" && hasGift(actor, "nuwa");
  if ((skill.id === "nuwa_ex" || skill.id === "guanyin_ex" || reviveUlt) && actor.team === "player") {
    const ratio = reviveUlt ? 0.3 : skill.id === "guanyin_ex" ? 0.5 : 0.45;
    for (const fallen of state.units) {
      if (fallen.alive || fallen.team !== "player") continue;
      if (reviveUlt || reviveAll) markGift(cast);
      fallen.alive = true;
      fallen.hp = Math.max(1, Math.round(fallen.maxHp * ratio));
      fallen.statuses = [];
      targets.push(fallen);
      cast.targetUids.push(fallen.uid);
      actor.statsHealed += fallen.hp;
      statusFrame(fallen, events, "regen", "\u590D\u6D3B\u5F52\u9635", true);
      events.push({ type: "heal", sourceUid: actor.uid, targetUid: fallen.uid, amount: fallen.hp, revive: true });
      setDeityCardsSealed(state, fallen.uid, false, events);
      if (!reviveAll) break;
    }
  }
  if (skill.power > 0) {
    const isMultiRandom = skill.target === "random_enemies";
    const hits = isMultiRandom ? 1 : skill.hits ?? 1;
    const strong = skillKind !== "basic";
    const awakened = strong && actor.awakened && actor.team === "player" ? actor.deityId : void 0;
    const pursue = skillKind === "ultimate" && awakened === "sun_wukong";
    const wind = awakened === "tieshan" ? {} : void 0;
    const axe = awakened === "pangu" ? Math.round(getShieldTotal(actor) * 0.45) : 0;
    const conductors = def.passive.key === "leizhenzi_wings" ? targets.filter((foe) => getStatus(foe, "wet") || getStatus(foe, "shock")) : void 0;
    const hitList = pursue ? [...targets] : targets;
    let remaining = hits;
    let lotusBloom = false;
    let dispelled = 0;
    for (let ti = 0; ti < hitList.length; ti++) {
      const tg = hitList[ti];
      if (!actor.alive) break;
      if (!tg.alive) continue;
      if (awakened === "nezha" && getStatus(tg, "burn")) lotusBloom = true;
      const thunderTrial = awakened === "wen_zhong" && getStatus(tg, "shock");
      const announced = awakened === "yang_jian" && tg.intent?.actionKind === "ultimate" && tg.rage >= 100 && !getStatus(tg, "seal") && !getStatus(tg, "stun");
      let statusMult = 1;
      const preparedCurse = def.passive.key === "gongbao_curse" && !!getStatus(tg, "def_down");
      if (skill.bonusPerStatus) {
        const st = getStatus(tg, skill.bonusPerStatus.kind);
        if (st) statusMult += skill.bonusPerStatus.mult * Math.max(1, st.stacks);
      }
      const power = ti === 0 ? skill.power : skill.secondaryPower ?? skill.power;
      const perHitRaw = effAtk * power * enhanced * (stroke?.risk ? 1 + DUEL.burst : 1) * westUltMult * statusMult * bossDamageNerf / (isMultiRandom ? Math.max(1, hitList.length) : hits);
      const colBonus = !isMultiRandom && skill.target === "front_enemy" && getColIndex(actor) === getColIndex(tg);
      const isAoESkill = skill.target === "all_enemies" || skill.target === "enemy_row" || skill.target === "enemy_col";
      const strikes = pursue ? remaining : hits;
      for (let h = 0; h < strikes; h++) {
        if (!actor.alive || !tg.alive) break;
        const shielded = getStatus(tg, "shield");
        const sunArrow = awakened === "hou_yi" && (h === 2 || skillKind === "exclusive");
        if (pursue) remaining--;
        const pressing = actor.deityId === "sun_wukong";
        const step = pressing ? getStatus(tg, "duel")?.stacks ?? 0 : 0;
        applyDamage(state, actor, tg, perHitRaw * (1 + step * DUEL.bonus), {
          reserve: stroke?.reserve,
          element: actor.element,
          ignoreShield: skill.ignoreShield || sunArrow,
          shieldBreakerMult: skill.shieldBreakerMult,
          lifesteal: skill.lifesteal,
          executeThreshold: skill.executeThreshold,
          columnBonus: colBonus,
          isAoE: isAoESkill
        }, events);
        if (pressing && actor.alive && tg.alive) {
          addStatus(state, tg, actor.uid, { kind: "duel", turns: 2, value: DUEL.bonus }, events);
        }
        if (sunArrow && actor.alive) {
          markGift(cast);
          if (tg.alive && tg.hp < tg.maxHp) {
            const bonus = Math.min((tg.maxHp - tg.hp) * 0.2, effAtk * 1.2);
            applyDamage(state, actor, tg, Math.round(bonus), { isTrue: true, isReaction: true, ignoreShield: true, bonusLabel: "\u7A7F\u5FC3" }, events);
          }
        }
        if (shielded && shielded.value === 0 && actor.alive) {
          if (def.passive.key === "niu_mowang_shatter" && teamProc(state, actor.team, "shatter")) {
            statusFrame(actor, events, "shield", def.passive.name);
            addRage(actor, 20, events, state);
            if (tg.alive) applyDamage(state, actor, tg, Math.round(effAtk * 0.8), { isReaction: true, isTrue: true, bonusLabel: "\u7834\u76FE" }, events);
          } else {
            const ferryman = livingHero(state, "sha_wujing", false, tg.team);
            if (ferryman && tg.alive && tg.hp < tg.maxHp && teamProc(state, tg.team, "crossing")) {
              statusFrame(tg, events, "regen", "\u6D41\u6C99\u6E21\u5384", false, { kind: "relay", sourceUid: ferryman.uid, level: 1 });
              healUnit(state, ferryman, tg, mend(ferryman, (tg.maxHp - tg.hp) * 0.22), events);
            }
            const prince = livingHero(state, "ao_bing", true, tg.team);
            if (prince && takeProc(state, "reverse_tide", 2)) {
              statusFrame(prince, events, "wet", AWAKENING_GIFTS.ao_bing.name);
              applyDamage(
                state,
                prince,
                actor,
                Math.round(getEffectiveAtk(state, prince) * 0.68),
                { isReaction: true, element: "water", bonusLabel: "\u6F6E\u8FD4" },
                events
              );
              if (actor.alive) addStatus(state, actor, prince.uid, { kind: "wet", turns: 2, value: 1 }, events);
            }
          }
        }
      }
      if (!actor.alive) break;
      if (pursue && !tg.alive && remaining > 0) {
        const next = resolveSkillTargets(state, actor, skill)[0];
        if (next) {
          hitList.push(next);
          cast.targetUids.push(next.uid);
          markGift(cast);
        }
      }
      if (!tg.alive && skill.id === "yangjian_ex" && actor.team === "player" && takeProc(state, "yangjian")) {
        state.nextSpiritBonus = (state.nextSpiritBonus ?? 0) + 1;
        statusFrame(actor, events, "regen", "\u4E0B\u8F6E\u7075\u529B+1");
      }
      if (axe && tg.alive) {
        markGift(cast);
        applyDamage(state, actor, tg, axe, { isTrue: true, isReaction: true, bonusLabel: "\u65A7\u7F61" }, events);
      }
      if (awakened === "niu_mowang" && isFrontRow(tg)) {
        const aftershock = otherInColumn(state, tg) ?? tg;
        if (aftershock.alive) {
          markGift(cast);
          applyDamage(state, actor, aftershock, Math.round(effAtk * 0.8), { isTrue: true, isReaction: true, bonusLabel: "\u4F59\u9707" }, events);
        }
      }
      if (thunderTrial) {
        markGift(cast);
        addRage(actor, 12, events, state);
        if (tg.alive) addStatus(state, tg, actor.uid, { kind: "seal", turns: 1, value: 1 }, events);
      }
      if (tg.alive) {
        if (announced) {
          markGift(cast);
          suppress(state, tg, 45, events, actor);
          addStatus(state, tg, actor.uid, { kind: "seal", turns: 1, value: 1 }, events);
        }
        const dispel = (skill.dispelCount ?? 0) + Number(def.passive.key === "yuanshi_qi");
        if (dispel) {
          const stripped = dispelBuffs(tg, dispel, events, wind);
          dispelled += stripped;
          creditControl(actor, stripped);
        }
        if (skill.rageDrain) {
          const drained = suppress(state, tg, skill.rageDrain, events, actor);
          if (skill.rageSteal && drained > 0) addRage(actor, drained, events);
          if (def.passive.key === "yunxiao_array" && drained > 0) {
            const allies = state.units.filter((u) => u.alive && u.team === actor.team);
            const lowest = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (lowest) addStatus(state, lowest, actor.uid, { kind: "shield", turns: 2, value: Math.round(lowest.maxHp * 0.08) }, events);
            if (hasGift(actor, "yunxiao") && drained >= 2) {
              const beneficiary = allies.filter((u) => u !== actor && u.rage < 100).sort((a, b) => b.rage - a.rage || a.slot - b.slot)[0];
              if (beneficiary) {
                markGift(cast);
                addRage(beneficiary, Math.floor(drained / 2), events, state);
              }
            }
          }
        }
        if (skill.statuses) {
          for (const st of skill.statuses) {
            if (st.onSelf) continue;
            if (st.primaryOnly && ti > 0) continue;
            if (nextRand(state) <= (st.chance ?? 1)) addStatus(state, tg, actor.uid, st, events);
          }
        }
        linkAllies(state, actor, tg, events);
        if (skillKind === "basic" && actor.team === "player" && getSynergyTier(state.playerSynergies, "jie") >= 2) {
          addStatus(state, tg, actor.uid, { kind: "def_down", turns: 2, value: 0.16 }, events);
        }
        if (def.passive.key === "tieshan_wind") {
          addStatus(state, tg, actor.uid, { kind: "spd_down", turns: 2, value: 0.15 }, events);
        }
        if (def.passive.key === "gongbao_curse" && (nextRand(state) < 0.65 || preparedCurse)) {
          addStatus(state, tg, actor.uid, { kind: "atk_down", turns: 2, value: 0.15 }, events);
        }
        if (def.passive.key === "zhao_pearls" && wealth(state, actor.team) < 6 && takeProc(state, actor.uid + ":wealth")) {
          const stacks = wealth(state, actor.team) + 1;
          if (actor.team === "player") state.zhaoWealthStacks = stacks;
          else state.enemyWealthStacks = stacks;
          statusFrame(actor, events, "regen", "\u8D22\u6C14\xB7" + stacks + "\u5C42");
          if (hasGift(actor, "zhao_gongming") && stacks % 2 === 0) {
            markGift(cast);
            grantTeamRage(state, 15, events);
            state.nextSpiritBonus = (state.nextSpiritBonus ?? 0) + 1;
            statusFrame(actor, events, "regen", "\u4E0B\u8F6E\u7075\u529B+1");
          }
        } else if (conductors?.includes(tg) && takeProc(state, actor.uid + ":chain", 2)) {
          const network = hasGift(actor, "leizhenzi");
          for (const chainFoe of state.units) {
            if (!chainFoe.alive || chainFoe.team !== tg.team || chainFoe === tg) continue;
            applyDamage(state, actor, chainFoe, Math.round(effAtk * 0.34), { element: "thunder", isReaction: true, bonusLabel: "\u4F20\u5BFC" }, events);
            if (!network) break;
            markGift(cast);
            if (chainFoe.alive) addStatus(state, chainFoe, actor.uid, { kind: "shock", turns: 2, value: 0.22 }, events);
          }
        }
        if (myArrNow?.effectKey === "jiuqu_yellow_array" && myArrNow.anchorUid === actor.uid && ti === 0) {
          suppress(state, tg, 18, events, actor);
          addRage(actor, 12, events, state);
          addStatus(state, tg, actor.uid, { kind: "atk_down", turns: 1, value: 0.16 }, events);
        }
        if (def.passive.key === "tongtian_marks" && skillKind !== "basic") {
          const sm = getStatus(tg, "sword_mark");
          if (sm && sm.stacks > 0) {
            const detDmg = Math.round(effAtk * 0.42 * sm.stacks);
            tg.statuses = tg.statuses.filter((s) => s !== sm);
            statusFrame(tg, events, "sword_mark");
            applyDamage(state, actor, tg, detDmg, { isTrue: true, isReaction: true, bonusLabel: "\u5251\u5370" }, events);
            const echo = awakened === "tongtian" && otherInColumn(state, tg);
            if (echo) {
              markGift(cast);
              applyDamage(state, actor, echo, detDmg, { isTrue: true, isReaction: true, bonusLabel: "\u4F59\u5251" }, events);
            }
          }
        }
      }
    }
    if (!actor.alive) {
      checkWinner(state, events);
      return;
    }
    if (pursue && remaining === 0) {
      markGift(cast);
      for (const ally of state.units) if (ally.alive && ally.team === "player") {
        addStatus(state, ally, actor.uid, { kind: "shield", turns: 2, value: Math.round(effAtk * 0.9) }, events);
      }
    }
    if (lotusBloom) {
      markGift(cast);
      const allies = state.units.filter((u) => u.alive && u.team === "player");
      for (const ally of allies) cleanseDebuffs(state, ally, 1, actor, events);
      const weakest = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
      addStatus(state, weakest, actor.uid, { kind: "shield", turns: 2, value: Math.round(weakest.maxHp * 0.25) }, events);
    }
    if (wind && grantBorrowedWind(state, actor, wind, events)) markGift(cast);
    if (awakened === "yuanshi") {
      if (dispelled) {
        markGift(cast);
        grantTeamRage(state, Math.min(3, dispelled) * 8, events);
      } else if (targets[0]?.alive) {
        markGift(cast);
        addStatus(state, targets[0], actor.uid, { kind: "weak_spot", turns: 2, value: 0.4 }, events);
      }
    }
    if (awakened === "shen_gongbao" && targets[0]?.alive && shareCurse(state, actor, targets[0], events)) markGift(cast);
    if (awakened === "hong_haier") {
      for (const foe of state.units) if (foe.alive && foe.team === "enemy" && tickBurn(state, foe, events)) markGift(cast);
    }
    if (skillKind !== "basic" && actor.team === "player" && state.roundTriggerCounts.treasureProcs < 6) {
      const echoT = getTeamTreasurePassive(state, "spell_echo");
      const echoFoe = state.units.find((e) => e.alive && e.team === "enemy");
      if (echoT && echoFoe) {
        state.roundTriggerCounts.treasureProcs += 1;
        events.push({ type: "treasure_passive", treasureId: echoT.treasureId, treasureName: echoT.name, targetUid: echoFoe.uid, label: "\u76D8\u53E4\u5E61\xB7\u6DF7\u6C8C\u56DE\u54CD" });
        applyDamage(state, actor, echoFoe, Math.round(effAtk * echoT.val), { isReaction: true, element: actor.element }, events);
      }
      const smT = getTeamTreasurePassive(state, "sword_intent_stack");
      if (smT && echoFoe && echoFoe.alive && state.roundTriggerCounts.treasureProcs < 6) {
        state.roundTriggerCounts.treasureProcs += 1;
        addStatus(state, echoFoe, actor.uid, { kind: "sword_mark", turns: 3, value: 1, stacks: 1 }, events);
      }
    }
    if (skill.breakArray) {
      const oppTeam = actor.team === "player" ? "enemy" : "player";
      const oppArr = getTeamArray(state, oppTeam);
      if (oppArr) {
        triggerArrayBacklash(state, oppArr, `\u3010${def.name}\xB7${skill.name}\u3011\u5F3A\u7834\u5927\u9635`, events);
      }
    }
    if (skillKind !== "basic" && actor.team === "player" && getSynergyTier(state.playerSynergies, "chan") >= 2) {
      const splashTarget = state.units.find((e) => e.alive && e.team === "enemy");
      if (splashTarget) {
        applyDamage(state, actor, splashTarget, Math.round(effAtk * 0.4), { element: "thunder", isReaction: true }, events);
      }
    }
  }
  if (skill.selfHealMaxHpRatio && actor.alive) {
    healUnit(state, actor, actor, Math.round(actor.maxHp * skill.selfHealMaxHpRatio * skillScale), events);
  }
  if (skill.selfShieldMaxHpRatio && actor.alive) {
    addStatus(state, actor, actor.uid, { kind: "shield", turns: 2, value: Math.round(actor.maxHp * skill.selfShieldMaxHpRatio * skillScale) }, events);
  }
  if (skill.statuses) {
    for (const st of skill.statuses.filter((s) => s.onSelf)) {
      if (nextRand(state) <= (st.chance ?? 1)) addStatus(state, actor, actor.uid, st, events);
    }
  }
  const isAllyTargeted = skill.target === "all_allies" || skill.target === "lowest_ally" || skill.target === "ally_single" || skill.target === "self";
  const allyList = isAllyTargeted ? targets : state.units.filter((u) => u.alive && u.team === actor.team);
  if (skill.healRatio || skill.shieldRatio || skill.cleanseCount || skill.rageGrant || skill.allyStatuses) {
    const destAllies = skill.id === "ziya_basic" ? allyList.filter((u) => u !== actor && u.rage < 100).sort((a, b) => b.rage - a.rage || a.slot - b.slot).slice(0, 1) : isAllyTargeted ? allyList : skill.allyTarget === "all" ? allyList : skill.allyTarget === "lowest" || skill.target === "front_enemy" && (skill.healRatio || skill.shieldRatio || skill.cleanseCount || skill.rageGrant) ? allyList.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1) : allyList;
    for (const ally of destAllies) {
      if (!ally.alive) continue;
      if (actor.deityId === "nuwa") grantCreation(ally, 1, events);
      if (skill.healRatio) healUnit(state, actor, ally, Math.round(effAtk * skill.healRatio * enhanced), events);
      if (skill.shieldRatio) addStatus(state, ally, actor.uid, { kind: "shield", turns: 2, value: Math.round(effAtk * skill.shieldRatio * enhanced) }, events);
      if (skill.cleanseCount) {
        const injured = ally.hp < ally.maxHp;
        const removed = cleanseDebuffs(state, ally, skill.cleanseCount, actor, events);
        if (injured && removed && hasGift(actor, "guanyin")) markGift(cast);
      }
      if (skill.rageGrant) addRage(ally, skill.rageGrant, events, state);
      if (skill.allyStatuses) {
        for (const st of skill.allyStatuses) addStatus(state, ally, actor.uid, st, events);
      }
    }
  }
  if (actor.alive && actor.deityId === "hou_yi" && !isFrontRow(actor) && skillKind === "basic")
    bank(actor, actor, events);
  if (skill.id === "fuxi_ex" && state.playerArray) {
    state.playerArray.turnsLeft += 1;
  }
  if (skillKind !== "basic" && hasGift(actor, "fuxi")) {
    const anchor = state.units.find((u) => u.alive && u.uid === state.playerArray?.anchorUid);
    markGift(cast);
    if (anchor) {
      addRage(anchor, 35, events, state);
      addStatus(state, anchor, actor.uid, { kind: "shield", turns: 2, value: Math.round(anchor.maxHp * 0.2) }, events);
    } else {
      const replacement = pickBestArrayAnchor(state, "player", SECRET_SCROLLS.array_bagua.arraySpec.preferredPath);
      deployPlayerArray(state, "array_bagua", replacement ?? actor, events, actor);
    }
  }
  checkWinner(state, events);
}
function tickBurn(state, u, events) {
  const burn = getStatus(u, "burn");
  if (!u.alive || !burn) return false;
  const burnAmp = u.team === "enemy" ? 1 + (getTeamTreasurePassive(state, "burn_amplify")?.val ?? 0) : 1;
  const burnShares = burn.burnLayers?.map((layer) => ({
    sourceId: layer.sourceId,
    amount: Math.round(Math.min(u.maxHp * 0.055, layer.cap) * burnAmp)
  }));
  const dot = burnShares?.reduce((sum, layer) => sum + layer.amount, 0) ?? Math.round(u.maxHp * 0.055 * Math.max(1, burn.stacks) * burnAmp);
  const owner = state.units.find((caster) => caster.uid === burn.sourceId) ?? null;
  applyDamage(state, owner, u, dot, {
    isDot: true,
    isTrue: true,
    burnShares,
    card: isCardSource(burn.sourceId) ? { origin: burn.sourceId } : void 0
  }, events);
  return true;
}
function executeArenaRound(state) {
  const events = [];
  if (state.phase === "finished") return events;
  const playerOrder = state.units.filter((u) => u.alive && u.team === "player").sort((a, b) => getEffectiveSpd(state, b) - getEffectiveSpd(state, a) || a.slot - b.slot);
  for (const unit of playerOrder) {
    if (state.winner) break;
    executeUnitAction(state, unit, events);
  }
  if (!state.winner) {
    const enemyOrder = state.units.filter((u) => u.alive && u.team === "enemy").sort((a, b) => getEffectiveSpd(state, b) - getEffectiveSpd(state, a) || a.slot - b.slot);
    for (const unit of enemyOrder) {
      if (state.winner) break;
      executeUnitAction(state, unit, events);
    }
  }
  if (!state.winner) {
    for (const u of state.units.filter((x) => x.alive)) {
      if (tickBurn(state, u, events)) {
        const hh = livingHero(state, "hong_haier", false, opposite(u.team));
        if (hh && teamProc(state, hh.team, "honghaier", 2)) addRage(hh, 6, events, state);
      }
      if (!u.alive) continue;
      const regen = getStatus(u, "regen");
      if (regen) {
        const healer = state.units.find((caster) => caster.uid === regen.sourceId);
        healUnit(state, healer ?? null, u, mend(healer, u.maxHp * regen.value), events, regen.sourceId);
      }
      if ((u.creationStacks ?? 0) >= 3) {
        const nuwa = state.units.find((ally) => ally.team === u.team && ally.deityId === "nuwa");
        healUnit(state, nuwa ?? null, u, mend(nuwa, u.maxHp * 0.06), events);
      }
      if (u.team === "player" && getSynergyTier(state.playerSynergies, "primordial") >= 2) {
        healUnit(state, null, u, Math.round(u.maxHp * 0.06), events);
      }
      if (u.team === "player" && getSynergyTier(state.playerSynergies, "west") >= 2) {
        cleanseDebuffs(state, u, 1, null, events);
      }
      if (u.statuses.length) {
        for (const st of u.statuses) {
          if (st.kind !== "heartlink") st.turns -= 1;
          if (st.burnLayers) {
            st.burnLayers = st.burnLayers.filter((layer) => layer.turns > 1).map((layer) => ({ ...layer, turns: layer.turns - 1 }));
            st.stacks = st.burnLayers.length;
            st.sourceId = st.burnLayers.at(-1)?.sourceId ?? st.sourceId;
          }
        }
        u.statuses = u.statuses.filter((s) => s.turns > 0 && (s.kind !== "shield" || s.value > 0));
        statusFrame(u, events, "regen");
      }
    }
    for (const team of ["player", "enemy"]) {
      const arr = getTeamArray(state, team);
      if (!arr) continue;
      if (arr.effectKey === "liangyi_dust_array") {
        const anc = state.units.find((u) => u.alive && u.uid === arr.anchorUid);
        if (anc) healUnit(state, null, anc, Math.round(anc.maxHp * 0.12), events, "array");
      } else if (arr.effectKey === "jiuqu_yellow_array") {
        for (const opp of state.units.filter((u) => u.alive && u.team !== team)) suppress(state, opp, 12, events);
      }
    }
    for (const team of ["player", "enemy"]) {
      const arr = getTeamArray(state, team);
      if (arr) {
        arr.turnsLeft -= 1;
        if (arr.turnsLeft <= 0) {
          setTeamArray(state, team, null);
          events.push({ type: "array_expired", array: { ...arr } });
        }
      }
    }
    checkWinner(state, events);
    if (!state.winner) {
      if (state.round >= ROUND_LIMIT) {
        finishBattle(state, "enemy", events);
      } else if (!isForecast(state)) {
        beginRound(state, events);
      }
    }
  }
  return events;
}
function buildReport(state, winner) {
  return {
    winner,
    rounds: state.round,
    cardsPlayed: state.totalCardsPlayed,
    exclusivesPlayed: state.totalExclusivesPlayed,
    treasuresActivated: state.totalTreasuresActivated,
    arraysDeployed: state.totalArraysDeployed,
    guardiansTriggered: state.totalGuardiansTriggered,
    reactionsTriggered: state.totalReactionsTriggered,
    cardDamage: state.cardDamage ?? 0,
    cardHealing: state.cardHealing ?? 0,
    cardShielding: state.cardShielding ?? 0,
    unitReports: state.units.filter((u) => u.team === "player").map((u) => ({
      uid: u.uid,
      deityId: u.deityId,
      name: DEITIES[u.deityId]?.name || u.deityId,
      path: u.path,
      alive: u.alive,
      hpPct: Math.round(u.hp / Math.max(1, u.maxHp) * 100),
      dealt: u.statsDealt,
      taken: u.statsTaken,
      healed: u.statsHealed,
      shielded: u.statsShielded,
      guarded: u.statsGuarded ?? 0,
      assist: u.statsAssist ?? 0,
      control: u.statsControl ?? 0,
      exclusiveCasts: u.exclusiveCasts
    }))
  };
}
function finishBattle(state, winner, events) {
  if (state.phase === "finished") return;
  state.phase = "finished";
  state.winner = winner;
  events.push({ type: "battle_end", winner, rounds: state.round, report: buildReport(state, winner) });
}
function checkWinner(state, events) {
  if (state.phase === "finished") return;
  const pAlive = state.units.some((u) => u.alive && u.team === "player");
  const eAlive = state.units.some((u) => u.alive && u.team === "enemy");
  if (!eAlive) finishBattle(state, "player", events);
  else if (!pAlive) finishBattle(state, "enemy", events);
}
function autoPlanSteps(state) {
  return searchTurn(state, playCard, executeArenaRound);
}
function planAutoTurn(state) {
  const search = autoPlanSteps(state);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}

// src/data/endless.ts
var companies = [
  [
    "\u6CA7\u6D77\u5F15\u96F7",
    "\u5148\u51C0\u5316\u6F6E\u6E7F\uFF0C\u9632\u6B62\u95FB\u4EF2\u501F\u611F\u7535\u4E3A\u5168\u519B\u56DE\u6012\u3002",
    ["enemy_yaksha", "wen_zhong"],
    ["sha_wujing", "leizhenzi"],
    "yunxiao",
    ["ao_bing", "zhao_gongming"]
  ],
  [
    "\u4E09\u6627\u8FDE\u8425",
    "\u707C\u70E7\u4F1A\u8513\u5EF6\u5230\u540C\u5217\u3002\u5206\u6563\u4E3B\u529B\uFF0C\u4F18\u5148\u538B\u5236\u7EA2\u5B69\u513F\u3002",
    ["nezha", "hong_haier"],
    ["enemy_fire_demon", "tieshan"],
    "sun_wukong",
    ["xingtian", "enemy_fox_spirit"]
  ],
  [
    "\u4E24\u4EEA\u7384\u7532",
    "\u5148\u7834\u76FE\uFF0C\u518D\u6253\u6556\u4E19\u8EAB\u540E\u7684\u540C\u5217\u76EE\u6807\u3002",
    ["ao_bing", "shen_gongbao"],
    ["zhu_bajie", "laojun"],
    "jiang_ziya",
    ["enemy_sky_guard", "hou_yi"]
  ],
  [
    "\u7A7F\u4E91\u730E\u9635",
    "\u6768\u622C\u548C\u540E\u7FBF\u76F4\u6307\u540E\u6392\u3002\u6362\u4F4D\u907F\u5F00\u9501\u5217\uFF0C\u7ED9\u6CBB\u7597\u8005\u7559\u76FE\u3002",
    ["xingtian", "hou_yi"],
    ["sun_wukong", "yang_jian"],
    "baize",
    ["enemy_chaos_fiend", "fuxi"]
  ],
  [
    "\u9006\u6D41\u65AD\u6CD5",
    "\u4E91\u9704\u4E0E\u8D75\u516C\u660E\u8FDE\u7EED\u524A\u6012\u3002\u7528\u4E13\u5C5E\u724C\u62A2\u5148\u51FA\u624B\u3002",
    ["niu_mowang", "yunxiao"],
    ["enemy_yaksha", "zhao_gongming"],
    "yuanshi",
    ["sha_wujing", "enemy_thunder_warden"]
  ],
  [
    "\u8865\u5929\u7075\u5951",
    "\u5973\u5A32\u4F1A\u4E0E\u4E3B\u653B\u7ED3\u5951\u3002\u5148\u5207\u540E\u6392\uFF0C\u963B\u6B62\u9020\u5316\u53E0\u6EE1\u3002",
    ["pangu", "nuwa"],
    ["nezha", "leizhenzi"],
    "enemy_sky_guard",
    ["zhu_bajie", "shen_gongbao"]
  ],
  [
    "\u91D1\u9E23\u5251\u96E8",
    "\u91D1\u7CFB\u4F1A\u7EED\u63A5\u5251\u5370\u3002\u4F18\u5148\u6E05\u9664\u5251\u5370\uFF0C\u538B\u4F4F\u901A\u5929\u7684\u6012\u6C14\u3002",
    ["enemy_sky_guard", "tongtian"],
    ["sun_wukong", "hou_yi"],
    "jiang_ziya",
    ["enemy_fire_demon", "laojun"]
  ],
  [
    "\u4E07\u5996\u8680\u9AA8",
    "\u7533\u516C\u8C79\u53E0\u51CF\u76CA\uFF0C\u767D\u6CFD\u4E58\u52BF\u7834\u6CD5\u3002\u4FDD\u7559\u7FA4\u4F53\u51C0\u5316\u3002",
    ["sha_wujing", "shen_gongbao"],
    ["xingtian", "baize"],
    "tieshan",
    ["enemy_chaos_fiend", "fuxi"]
  ],
  [
    "\u6467\u57CE\u7834\u9635",
    "\u725B\u9B54\u738B\u7834\u76FE\u8FFD\u51FB\u3002\u4F18\u5148\u4FDD\u62A4\u6B8B\u8840\u524D\u6392\uFF0C\u522B\u53EA\u4F9D\u9760\u8584\u76FE\u3002",
    ["niu_mowang", "yuanshi"],
    ["nezha", "zhao_gongming"],
    "hong_haier",
    ["sun_wukong", "yang_jian"]
  ],
  [
    "\u6148\u822A\u6E21\u5384",
    "\u89C2\u97F3\u4F1A\u5C06\u6EA2\u51FA\u6CBB\u7597\u8F6C\u4E3A\u62A4\u76FE\u3002\u96C6\u4E2D\u653B\u51FB\uFF0C\u907F\u514D\u5E73\u644A\u4F24\u5BB3\u3002",
    ["zhu_bajie", "guanyin"],
    ["enemy_sky_guard", "hou_yi"],
    "yunxiao",
    ["sha_wujing", "enemy_thunder_warden"]
  ],
  [
    "\u516B\u5366\u5929\u7F5A",
    "\u4F0F\u7FB2\u5F3A\u5316\u9635\u773C\uFF0C\u5143\u59CB\u9A71\u6563\u589E\u76CA\u3002\u5148\u7834\u9635\uFF0C\u518D\u4E0A\u62A4\u6CD5\u3002",
    ["enemy_chaos_fiend", "fuxi"],
    ["sun_wukong", "yuanshi"],
    "wen_zhong",
    ["pangu", "leizhenzi"]
  ],
  [
    "\u9F99\u9CDE\u60CA\u6D9B",
    "\u6556\u4E19\u62A4\u5217\uFF0C\u96F7\u9707\u5B50\u5F15\u96F7\u4F20\u5BFC\u3002\u5C3D\u5FEB\u6253\u65AD\u6C34\u96F7\u8FDE\u51FB\u3002",
    ["ao_bing", "leizhenzi"],
    ["enemy_yaksha", "yunxiao"],
    "yang_jian",
    ["xingtian", "shen_gongbao"]
  ],
  [
    "\u897F\u884C\u62A4\u6CD5",
    "\u5510\u50E7\u6BCF\u8F6E\u89E3\u63A7\u4E00\u6B21\u3002\u9519\u5F00\u7729\u6655\u4E0E\u5C01\u6CD5\uFF0C\u538B\u4F4F\u609F\u7A7A\u7684\u7B2C\u4E09\u68D2\u3002",
    ["sun_wukong", "tang_sanzang"],
    ["zhu_bajie", "jiang_ziya"],
    "sha_wujing",
    ["sha_wujing", "hong_haier"]
  ],
  [
    "\u711A\u91D1\u88C2\u7532",
    "\u5148\u706B\u540E\u91D1\u89E6\u53D1\u7194\u7532\u3002\u9632\u4F4F\u7B2C\u4E00\u8F6E\u707C\u70E7\uFF0C\u518D\u622A\u51FB\u5251\u9635\u3002",
    ["enemy_fire_demon", "hong_haier"],
    ["nezha", "tongtian"],
    "hou_yi",
    ["enemy_sky_guard", "tieshan"]
  ],
  [
    "\u64CE\u5929\u53CD\u6208",
    "\u6301\u76FE\u76D8\u53E4\u4F1A\u4EE3\u53D7\uFF0C\u534A\u8840\u5211\u5929\u5FC5\u53CD\u51FB\u3002\u5148\u9A71\u6563\uFF0C\u518D\u7206\u53D1\u3002",
    ["pangu", "baize"],
    ["xingtian", "laojun"],
    "shen_gongbao",
    ["zhu_bajie", "zhao_gongming"]
  ],
  [
    "\u98CE\u96F7\u593A\u65D7",
    "\u94C1\u6247\u4F1A\u53CD\u9001\u707C\u70E7\u3002\u907F\u5F00\u706B\u653B\uFF0C\u9632\u6B62\u96F7\u4E0E\u6C34\u8FDE\u9501\u3002",
    ["sha_wujing", "tieshan"],
    ["enemy_thunder_warden", "wen_zhong"],
    "fuxi",
    ["ao_bing", "yuanshi"]
  ]
];
var incarnations = {
  boss_aobing: "ao_bing",
  boss_niumowang: "niu_mowang",
  boss_wenzhong: "wen_zhong"
};
var substitutes = { ao_bing: "enemy_yaksha", niu_mowang: "xingtian", wen_zhong: "leizhenzi" };
function endlessCompany(floor, boss, lv, mult) {
  const n = floor - 1;
  const cycle = Math.floor(n / companies.length);
  const [name, tip, a, b, reserve, relief] = companies[n % companies.length];
  const full = floor >= 19 || (floor >= 15 ? floor % 2 === 1 : floor >= 9 && floor % 3 === 0);
  const wings = [...a, ...b];
  const replace = cycle % 3;
  const rotateFront = [2, 2, 2, 0, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, -1, 0];
  const rotateRear = [3, 3, 1, -1, -1, 3, 3, -1, 3, 3, 3, 3, 3, 1, 3, -1];
  const alternate = replace === 1 ? rotateFront[n % companies.length] : replace === 2 ? rotateRear[n % companies.length] : -1;
  if (alternate >= 0) {
    const choice = relief[alternate % 2];
    if (!wings.includes(choice) && (!full || choice !== reserve)) wings[alternate] = choice;
  }
  if (full) wings.push(reserve);
  const mirror = (cycle + n) % 2;
  const slots2 = mirror ? [5, 2, 3, 0, 1] : [3, 0, 5, 2, 1];
  let note = tip;
  const followers = wings.map((initial, i) => {
    let id = initial;
    if (id === incarnations[boss]) {
      const replacement = substitutes[id];
      id = [replacement, "enemy_chaos_fiend", "enemy_thunder_warden", "enemy_sky_guard"].find((v) => !wings.includes(v));
      if (note.includes(DEITIES[initial].name)) note = "\u9996\u9886\u4EB2\u81EA\u9886\u9635\u3002\u7559\u610F\u540C\u5217\u8FFD\u51FB\uFF0C\u5148\u7834\u9635\u518D\u96C6\u706B\u540E\u6392\u3002";
    }
    const def = DEITIES[id], slot = slots2[i];
    const { hp, atk } = def.baseStats;
    const front = slot >= 3;
    const restorer = ["guanyin", "tang_sanzang", "nuwa"].includes(id);
    const health = (front ? 0.83 : restorer ? 0.68 : 0.769) * (0.48 + 0.52 * (front ? 1480 : 1220) / hp);
    const attack = (def.playable ? 0.304 : 0.58) * (0.51 + 0.49 * 168 / atk);
    return { deityId: id, slot, level: lv, hpMult: mult * health, atkMult: mult * attack };
  });
  const commander = { deityId: boss, slot: 4, level: lv + 1, hpMult: mult * 0.921, atkMult: mult * 0.946, isBoss: true, bossPhases: 2 };
  const enemies = [followers[0], commander, ...followers.slice(1)];
  return { name, note, enemies };
}

// src/data/campaign.ts
var CAMPAIGN_STAGES = [
  // ================= CHAPTER 1: 东海龙宫 =================
  {
    id: "1-1",
    chapter: 1,
    stageNum: 1,
    name: "\u4E1C\u6D77\u54E8\u5361",
    scene: "east_sea",
    recommendedLv: 1,
    tacticalTip: "\u524D\u6392\u4FDD\u62A4\u540E\u6392\uFF0C\u8FD1\u6218\u4F18\u5148\u653B\u51FB\u540C\u5217\u3002\u5E03\u9635\u540E\u81EA\u52A8\u6F14\u6B66\uFF0C\u4E5F\u53EF\u5207\u6362\u624B\u52A8\u51FA\u724C\uFF0C\u5411\u4E0A\u62D6\u52A8\u624B\u724C\u65BD\u653E\u3002",
    bossMechanicSummary: "\u4E1C\u6D77\u591C\u53C9\u4E13\u6CE8\u653B\u51FB\u524D\u6392\u540C\u5217\u76EE\u6807\uFF0C\u9002\u5408\u6F14\u7EC3\u524D\u6392\u4FDD\u62A4\u4E0E\u6C34\u96F7\u611F\u7535\u8FDE\u643A\u3002",
    enemies: [
      { deityId: "enemy_yaksha", slot: 3, level: 1, hpMult: 0.78, atkMult: 0.72 },
      { deityId: "enemy_yaksha", slot: 5, level: 1, hpMult: 0.78, atkMult: 0.72 }
    ],
    rewards: { gold: 440, jade: 70, firstClearJade: 120, firstClearPack: "bronze" }
  },
  {
    id: "1-2",
    chapter: 1,
    stageNum: 2,
    name: "\u73CA\u745A\u8FF7\u9635",
    scene: "east_sea",
    recommendedLv: 3,
    tacticalTip: "\u9752\u4E18\u5996\u72D0\u4F1A\u4E3A\u654C\u519B\u7597\u4F24\u3002\u6768\u622C\u548C\u540E\u7FBF\u7684\u4E13\u5C5E\u6280\u53EF\u4EE5\u7A7F\u8FC7\u524D\u6392\uFF0C\u4F18\u5148\u72D9\u51FB\u540E\u6392\u8F85\u52A9\u3002",
    bossMechanicSummary: "\u9996\u901A\u89E3\u9501\u901A\u7528\u795E\u901A\u3010\u7384\u5149\u62A4\u4F53\u5492\u3011\uFF01\u540E\u6392\u9752\u4E18\u5996\u72D0\u62E5\u6709\u9AD8\u9891\u7FA4\u7597\u3002",
    enemies: [
      { deityId: "enemy_yaksha", slot: 3, level: 3, hpMult: 0.88, atkMult: 0.78 },
      { deityId: "enemy_yaksha", slot: 4, level: 3, hpMult: 0.88, atkMult: 0.78 },
      { deityId: "enemy_fox_spirit", slot: 1, level: 3, hpMult: 0.82, atkMult: 0.76 }
    ],
    rewards: { gold: 580, jade: 80, firstClearJade: 140, firstClearTreasurePack: "postnatal" }
  },
  {
    id: "1-3",
    chapter: 1,
    stageNum: 3,
    name: "\u9F99\u5BAB\u6B63\u6BBF \xB7 \u6556\u4E19",
    scene: "east_sea",
    recommendedLv: 5,
    tacticalTip: "\u6556\u4E19\u534A\u8840\u65F6\u83B7\u5F97\u6C34\u76FE\uFF0C\u7EDD\u6280\u300C\u8986\u6D77\u60CA\u6D9B\u65A9\u300D\u5E2D\u5377\u5168\u961F\u3002\u7528\u96F7\u7CFB\u6216\u7834\u76FE\u6280\u80FD\u524A\u76FE\uFF0C\u91D1\u5149\u62A4\u4F53\u7B26\u80FD\u62B5\u5FA1\u7FA4\u653B\u3002",
    bossMechanicSummary: "\u6556\u4E19\u534A\u8840\u65F6\u83B7\u5F97\u6C34\u76FE\u5E76\u63D0\u9AD8\u653B\u51FB\u3002\u5B9A\u6D77\u9547\u9B42\u5370\u53EF\u524A\u5F31\u5176\u7EDD\u6280\u5E76\u65BD\u52A0\u7834\u7532\u3002\u9996\u901A\u89E3\u9501\u4E5D\u8F6C\u8FD8\u9B42\u4E39\u3002",
    enemies: [
      { deityId: "enemy_yaksha", slot: 3, level: 4, hpMult: 0.85, atkMult: 0.76 },
      { deityId: "boss_aobing", slot: 4, level: 5, hpMult: 0.92, atkMult: 0.8, isBoss: true, bossPhases: 2 },
      { deityId: "enemy_fox_spirit", slot: 2, level: 4, hpMult: 0.78, atkMult: 0.74 }
    ],
    rewards: { gold: 910, jade: 130, firstClearJade: 260, firstClearPack: "epic", firstClearTreasurePack: "postnatal" }
  },
  // ================= CHAPTER 2: 火焰妖山 =================
  {
    id: "2-1",
    chapter: 2,
    stageNum: 1,
    name: "\u8D64\u7130\u5C71\u53E3",
    scene: "flame_mountain",
    recommendedLv: 7,
    tacticalTip: "\u6C34\u514B\u706B\uFF0C\u4F24\u5BB3\u63D0\u9AD825%\u3002\u5148\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u518D\u7528\u96F7\u7CFB\u653B\u51FB\u89E6\u53D1\u6C34\u96F7\u611F\u7535\u3002",
    bossMechanicSummary: "\u8D64\u7130\u5996\u5C06\u9644\u5E26\u707C\u70E7\u6301\u7EED\u4F24\uFF0C\u9996\u901A\u89E3\u9501\u62A4\u6CD5\u3010\u5947\u95E8\u622A\u5F71\u9635\u3011\u3002",
    enemies: [
      { deityId: "enemy_fire_demon", slot: 3, level: 7, hpMult: 0.94, atkMult: 0.84 },
      { deityId: "enemy_fire_demon", slot: 5, level: 7, hpMult: 0.94, atkMult: 0.84 },
      { deityId: "enemy_fox_spirit", slot: 0, level: 7, hpMult: 0.86, atkMult: 0.8 }
    ],
    rewards: { gold: 790, jade: 90, firstClearJade: 160 }
  },
  {
    id: "2-2",
    chapter: 2,
    stageNum: 2,
    name: "\u82AD\u8549\u7194\u6D1E",
    scene: "flame_mountain",
    recommendedLv: 9,
    tacticalTip: "\u96F7\u90E8\u795E\u536B\u4F1A\u9501\u5B9A\u540E\u6392\u4F4D\u7F6E\u3002\u7528\u5947\u95E8\u622A\u5F71\u9635\u8F6C\u79FB\u5355\u4F53\u653B\u51FB\uFF0C\u6216\u7528\u79FB\u5F62\u6362\u5F71\u8C03\u6574\u627F\u4F24\u8005\u3002",
    bossMechanicSummary: "\u654C\u540E\u6392\u96F7\u90E8\u795E\u536B\u9501\u5B9A\u73A9\u5BB6\u540E\u6392\u683C\u4F4D\uFF0C\u5584\u7528\u524D\u6392\u62A4\u76FE\u4E0E\u6362\u4F4D\u62A4\u822A\u3002",
    enemies: [
      { deityId: "enemy_fire_demon", slot: 3, level: 9, hpMult: 0.96, atkMult: 0.86 },
      { deityId: "enemy_fire_demon", slot: 4, level: 9, hpMult: 1, atkMult: 0.88 },
      { deityId: "enemy_thunder_warden", slot: 1, level: 9, hpMult: 0.88, atkMult: 0.84 },
      { deityId: "enemy_fox_spirit", slot: 2, level: 9, hpMult: 0.88, atkMult: 0.82 }
    ],
    rewards: { gold: 935, jade: 100, firstClearJade: 180 }
  },
  {
    id: "2-3",
    chapter: 2,
    stageNum: 3,
    name: "\u9B54\u5C71\u7EDD\u9876 \xB7 \u725B\u9B54\u738B",
    scene: "flame_mountain",
    recommendedLv: 11,
    tacticalTip: "\u725B\u9B54\u738B\u7684\u300C\u6DF7\u5929\u88C2\u5730\u65A9\u300D\u9501\u5B9A\u4E00\u5217\u3002\u5206\u6563\u7AD9\u4F4D\uFF0C\u7528\u79FB\u5F62\u6362\u5F71\u907F\u5F00\u9501\u5217\uFF0C\u6216\u63D0\u524D\u653E\u597D\u62A4\u6CD5\u3002",
    bossMechanicSummary: "\u725B\u9B54\u738B\u7EDD\u6280\u9501\u5B9A\u4EBA\u6570\u6700\u591A\u7684\u4E00\u5217\uFF0C\u534A\u8840\u65F6\u72C2\u66B4\u52A0\u76FE\u3002\u9996\u901A\u89E3\u9501\u7834\u9635\u7384\u5149\u9525\u5E76\u8D60\u9001\u5148\u5929\u5B9D\u5323\u3002",
    enemies: [
      { deityId: "enemy_fire_demon", slot: 3, level: 11, hpMult: 1.68, atkMult: 1.56 },
      { deityId: "boss_niumowang", slot: 4, level: 12, hpMult: 2.18, atkMult: 1.82, isBoss: true, bossPhases: 2 },
      { deityId: "enemy_fire_demon", slot: 5, level: 11, hpMult: 1.68, atkMult: 1.56 },
      { deityId: "enemy_fox_spirit", slot: 0, level: 11, hpMult: 1.48, atkMult: 1.4 }
    ],
    rewards: { gold: 1360, jade: 170, firstClearJade: 320, firstClearPack: "epic", firstClearTreasurePack: "innate" }
  },
  // ================= CHAPTER 3: 南天金阙 =================
  {
    id: "3-1",
    chapter: 3,
    stageNum: 1,
    name: "\u5357\u5929\u77F3\u9636",
    scene: "heaven_gate",
    recommendedLv: 13,
    tacticalTip: "\u91D1\u7532\u536B\u6709\u62A4\u76FE\u548C\u5632\u8BBD\u3002\u5148\u65BD\u52A0\u707C\u70E7\uFF0C\u518D\u7528\u91D1\u7CFB\u653B\u51FB\u89E6\u53D1\u771F\u706B\u7194\u7532\u3002\u7A7F\u900F\u653B\u51FB\u53EF\u7ED5\u8FC7\u5632\u8BBD\u3002",
    bossMechanicSummary: "\u53CC\u91D1\u7532\u536B\u524D\u6392\u5632\u8BBD\u62A4\u76FE\uFF0C\u9996\u901A\u89E3\u9501\u9635\u6CD5\u3010\u4E24\u4EEA\u5FAE\u5C18\u9635\u3011\u3002",
    enemies: [
      { deityId: "enemy_sky_guard", slot: 3, level: 13, hpMult: 0.98, atkMult: 0.9 },
      { deityId: "enemy_sky_guard", slot: 5, level: 13, hpMult: 0.98, atkMult: 0.9 },
      { deityId: "enemy_thunder_warden", slot: 1, level: 13, hpMult: 0.94, atkMult: 0.9 }
    ],
    rewards: { gold: 1145, jade: 115, firstClearJade: 190 }
  },
  {
    id: "3-2",
    chapter: 3,
    stageNum: 2,
    name: "\u51CC\u9704\u504F\u6BBF",
    scene: "heaven_gate",
    recommendedLv: 15,
    tacticalTip: "\u540C\u4E00\u9053\u9014\u76843\u4EF6\u7075\u5B9D\u80FD\u5F3A\u5316\u8BE5\u9053\u9014\u795E\u5C06\u3002\u5404\u5E261\u4EF6\u53EF\u89E6\u53D1\u4E09\u624D\u5171\u9E23\uFF0C\u9996\u8F6E\u9996\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD81\u70B9\u7075\u529B\u3002",
    bossMechanicSummary: "\u53CC\u96F7\u536B\u540E\u6392\u9F50\u5C04\uFF0C\u9996\u901A\u89E3\u9501\u3010\u5929\u9F13\u50AC\u5F81\u3011\u3002",
    enemies: [
      { deityId: "enemy_sky_guard", slot: 4, level: 15, hpMult: 1.02, atkMult: 0.92 },
      { deityId: "enemy_thunder_warden", slot: 0, level: 15, hpMult: 0.96, atkMult: 0.92 },
      { deityId: "enemy_thunder_warden", slot: 2, level: 15, hpMult: 0.96, atkMult: 0.92 },
      { deityId: "enemy_fox_spirit", slot: 1, level: 15, hpMult: 0.92, atkMult: 0.88 }
    ],
    rewards: { gold: 1320, jade: 125, firstClearJade: 210 }
  },
  {
    id: "3-3",
    chapter: 3,
    stageNum: 3,
    name: "\u5357\u5929\u91D1\u9619 \xB7 \u6258\u5854\u5929\u738B",
    scene: "heaven_gate",
    recommendedLv: 18,
    tacticalTip: "\u53CC\u96F7\u536B\u7A7F\u88AD\u540E\u6392\uFF0C\u674E\u9756\u9501\u5B9A\u9762\u677F\u653B\u51FB\u6700\u9AD8\u8005\u5E76\u5C01\u6CD5\u3002\u5148\u7834\u516B\u5366\u7384\u7532\u9635\uFF0C\u518D\u7528\u51C0\u5316\u4FDD\u62A4\u4E3B\u529B\u3002",
    bossMechanicSummary: "\u674E\u9756\u5F00\u573A\u5E03\u4E0B\u516B\u5366\u7384\u7532\u9635\uFF0C\u534A\u8840\u65F6\u83B7\u5F97\u62A4\u76FE\u3002\u9996\u901A\u89E3\u9501\u4E94\u884C\u9020\u5316\u9635\u5E76\u8D60\u9001\u6D2A\u8352\u5723\u5377\u3002",
    enemyArrayId: "array_bagua",
    enemies: [
      { deityId: "enemy_sky_guard", slot: 3, level: 17, hpMult: 0.9, atkMult: 1.2 },
      { deityId: "boss_lijing", slot: 4, level: 18, hpMult: 1.12, atkMult: 1.05, isBoss: true, bossPhases: 2 },
      { deityId: "enemy_thunder_warden", slot: 2, level: 17, hpMult: 1, atkMult: 1.52 },
      { deityId: "enemy_thunder_warden", slot: 1, level: 17, hpMult: 1, atkMult: 1.52 }
    ],
    rewards: { gold: 1825, jade: 210, firstClearJade: 400, firstClearPack: "primordial", firstClearTreasurePack: "innate" }
  },
  // ================= CHAPTER 4: 诛仙古阵 =================
  {
    id: "4-1",
    chapter: 4,
    stageNum: 1,
    name: "\u5251\u9635\u5916\u56F4",
    scene: "sword_array",
    recommendedLv: 20,
    tacticalTip: "\u6DF7\u6C8C\u9B54\u7075\u653B\u51FB\u6574\u5217\uFF0C\u96F7\u90E8\u795E\u536B\u7A7F\u900F\u540E\u6392\u3002\u524D\u6392\u505A\u597D\u62A4\u536B\uFF0C\u540E\u6392\u5E26\u4E0A\u51C0\u5316\u4E0E\u6CBB\u7597\u3002",
    bossMechanicSummary: "\u6DF7\u6C8C\u9B54\u7075\u914D\u53CC\u96F7\u536B\u9AD8\u9891\u611F\u7535\uFF0C\u9996\u901A\u89E3\u9501\u62A4\u6CD5\u3010\u6E05\u5FC3\u7389\u955C\u8BC0\u3011\u3002",
    enemies: [
      { deityId: "enemy_sky_guard", slot: 3, level: 20, hpMult: 1.02, atkMult: 0.94 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 20, hpMult: 1, atkMult: 0.94 },
      { deityId: "enemy_thunder_warden", slot: 0, level: 20, hpMult: 0.98, atkMult: 0.94 },
      { deityId: "enemy_thunder_warden", slot: 2, level: 20, hpMult: 0.98, atkMult: 0.94 }
    ],
    rewards: { gold: 1640, jade: 140, firstClearJade: 230 }
  },
  {
    id: "4-2",
    chapter: 4,
    stageNum: 2,
    name: "\u622E\u4ED9\u96F7\u53F0",
    scene: "sword_array",
    recommendedLv: 22,
    tacticalTip: "\u96F7\u90E8\u795E\u536B\u85CF\u5728\u4E24\u53EA\u9752\u4E18\u5996\u72D0\u4E4B\u95F4\u3002\u7528\u540E\u6392\u72D9\u51FB\u538B\u5236\u6CBB\u7597\uFF0C\u51C6\u5907\u62A4\u76FE\u5316\u89E3\u96F7\u51FB\u3002",
    bossMechanicSummary: "\u53CC\u9752\u4E18\u5996\u72D0\u9AD8\u9891\u7EED\u822A\uFF0C\u9996\u901A\u89E3\u9501\u51CF\u76CA\u795E\u901A\u3010\u843D\u9B42\u5492\u3011\uFF01",
    enemies: [
      { deityId: "enemy_chaos_fiend", slot: 3, level: 22, hpMult: 1.04, atkMult: 1.04 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 22, hpMult: 1.04, atkMult: 1.04 },
      { deityId: "enemy_fox_spirit", slot: 0, level: 22, hpMult: 0.96, atkMult: 0.92 },
      { deityId: "enemy_fox_spirit", slot: 2, level: 22, hpMult: 0.96, atkMult: 0.92 },
      { deityId: "enemy_thunder_warden", slot: 1, level: 22, hpMult: 1, atkMult: 1.6 }
    ],
    rewards: { gold: 1850, jade: 155, firstClearJade: 260 }
  },
  {
    id: "4-3",
    chapter: 4,
    stageNum: 3,
    name: "\u8BDB\u4ED9\u53E4\u9635 \xB7 \u95FB\u4EF2\u592A\u5E08",
    scene: "sword_array",
    recommendedLv: 25,
    tacticalTip: "\u95FB\u4EF2\u534A\u8840\u65F6\u4F1A\u5C55\u5F00\u4E5D\u9704\u5929\u96F7\u715E\u9635\u3002\u7559\u4F4F\u54EA\u5412\u3001\u901A\u5929\u3001\u76D8\u53E4\u7684\u4E13\u5C5E\u724C\u6216\u7834\u9635\u7384\u5149\u9525\uFF0C\u5F85\u9635\u6210\u540E\u51FB\u7834\u3002",
    bossMechanicSummary: "\u95FB\u4EF2\u534A\u8840\u65F6\u5C55\u5F00\u5929\u96F7\u715E\u9635\u3002\u7528\u91D1\u5149\u62A4\u4F53\u6216\u5B9A\u6D77\u9547\u9B42\u53CD\u5236\u5168\u5C4F\u843D\u96F7\u3002\u9996\u901A\u89E3\u9501\u66FF\u8EAB\u8349\u4EBA\u8BC0\u5E76\u8D60\u9001\u9E3F\u8499\u6DF7\u6C8C\u5323\u3002",
    enemies: [
      { deityId: "enemy_sky_guard", slot: 3, level: 24, hpMult: 1.42, atkMult: 1.32 },
      { deityId: "boss_wenzhong", slot: 4, level: 25, hpMult: 1.85, atkMult: 1.52, isBoss: true, bossPhases: 2 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 24, hpMult: 1.42, atkMult: 1.32 },
      { deityId: "enemy_thunder_warden", slot: 0, level: 24, hpMult: 1.26, atkMult: 1.24 },
      { deityId: "enemy_fox_spirit", slot: 2, level: 24, hpMult: 1.24, atkMult: 1.2 }
    ],
    rewards: { gold: 2510, jade: 250, firstClearJade: 480, firstClearPack: "primordial", firstClearTreasurePack: "chaos_vault" }
  },
  // ================= CHAPTER 5: 混沌太虚 =================
  {
    id: "5-1",
    chapter: 5,
    stageNum: 1,
    name: "\u592A\u865A\u88C2\u9699",
    scene: "primordial_chaos",
    recommendedLv: 28,
    tacticalTip: "\u4E09\u540D\u9B54\u7075\u7684\u5217\u653B\u4F1A\u524A\u51CF\u6012\u6C14\u3002\u5206\u6563\u7AD9\u4F4D\uFF0C\u7528\u5929\u9F13\u50AC\u5F81\u6216\u5B9A\u6D77\u73E0\u8865\u5145\u6012\u6C14\u3002",
    bossMechanicSummary: "\u4E09\u9B54\u7075\u7EB5\u5217\u524A\u6012\u7834\u7532\uFF0C\u6F14\u7EC3\u7384\u9053\u51C0\u5316\u4E0E\u53CD\u5236\u9635\u578B\u3002",
    enemies: [
      { deityId: "enemy_chaos_fiend", slot: 3, level: 28, hpMult: 1.06, atkMult: 0.98 },
      { deityId: "enemy_chaos_fiend", slot: 4, level: 28, hpMult: 1.1, atkMult: 1 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 28, hpMult: 1.06, atkMult: 0.98 },
      { deityId: "enemy_thunder_warden", slot: 1, level: 28, hpMult: 1.02, atkMult: 0.96 }
    ],
    rewards: { gold: 2370, jade: 190, firstClearJade: 300 }
  },
  {
    id: "5-2",
    chapter: 5,
    stageNum: 2,
    name: "\u9ED1\u83B2\u9B54\u6BBF",
    scene: "primordial_chaos",
    recommendedLv: 30,
    tacticalTip: "\u9B54\u7956\u524D\u54E8\u4E94\u519B\u9F50\u53D1\u3002\u51FA\u9635\u524D\u68C0\u67E5\u7AD9\u4F4D\u3001\u7075\u5B9D\u5171\u9E23\u3001\u79D8\u5377\u4E0E\u795E\u5C06\u6280\u80FD\u7B49\u7EA7\u3002",
    bossMechanicSummary: "\u9B54\u7956\u4E94\u519B\u524D\u54E8\u9F50\u53D1\uFF0C\u901A\u5173 5-3 \u53EF\u89E3\u9501\u3010\u5175\u4E3B\u52A0\u6301\u3011\u4E0E\u65E0\u5C3D\u8BD5\u70BC\uFF01",
    enemies: [
      { deityId: "enemy_fire_demon", slot: 3, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: "enemy_sky_guard", slot: 4, level: 30, hpMult: 1.12, atkMult: 0.98 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: "enemy_fox_spirit", slot: 0, level: 30, hpMult: 1.02, atkMult: 0.96 },
      { deityId: "enemy_thunder_warden", slot: 2, level: 30, hpMult: 1.04, atkMult: 0.96 }
    ],
    rewards: { gold: 2750, jade: 210, firstClearJade: 340 }
  },
  {
    id: "5-3",
    chapter: 5,
    stageNum: 3,
    name: "\u6DF7\u6C8C\u7EC8\u6218 \xB7 \u7F57\u777A\u9B54\u7956",
    scene: "primordial_chaos",
    recommendedLv: 33,
    tacticalTip: "\u7F57\u777A\u534A\u8840\u65F6\u5C55\u5F00\u592A\u53E4\u6DF7\u6C8C\u9B54\u9635\u3002\u51C6\u5907\u7834\u9635\u724C\uFF0C\u7528\u91D1\u5149\u62A4\u4F53\u7B26\u6216\u5B9A\u6D77\u9547\u9B42\u5370\u62B5\u5FA1\u300C\u5341\u4E8C\u54C1\u706D\u4E16\u9ED1\u83B2\u300D\u3002",
    bossMechanicSummary: "\u7F57\u777A\u534A\u8840\u65F6\u5C55\u5F00\u6DF7\u6C8C\u9B54\u9635\u5E76\u83B7\u5F97\u706D\u4E16\u76FE\uFF0C\u7EDD\u6280\u65BD\u52A0\u5168\u4F53\u7834\u7532\u4E0E\u707C\u70E7\u3002\u9996\u901A\u89E3\u9501\u5175\u4E3B\u52A0\u6301\u4E0E\u6DF7\u6C8C\u65E0\u5C3D\u8BD5\u70BC\u3002",
    enemies: [
      { deityId: "enemy_chaos_fiend", slot: 3, level: 32, hpMult: 1.36, atkMult: 1.28 },
      { deityId: "boss_luohou", slot: 4, level: 33, hpMult: 1.82, atkMult: 1.46, isBoss: true, bossPhases: 2 },
      { deityId: "enemy_chaos_fiend", slot: 5, level: 32, hpMult: 1.36, atkMult: 1.28 },
      { deityId: "enemy_fox_spirit", slot: 0, level: 32, hpMult: 1.22, atkMult: 1.18 },
      { deityId: "enemy_thunder_warden", slot: 2, level: 32, hpMult: 1.22, atkMult: 1.18 }
    ],
    rewards: { gold: 4160, jade: 420, firstClearJade: 800, firstClearPack: "primordial", firstClearTreasurePack: "chaos_vault" }
  }
];
function buildEndlessStage(floor) {
  const scenes = ["east_sea", "flame_mountain", "heaven_gate", "sword_array", "primordial_chaos"];
  const bosses = ["boss_aobing", "boss_niumowang", "boss_lijing", "boss_wenzhong", "boss_luohou"];
  const arrays = ["array_bagua", "array_zhuxian", "array_liangyi", "array_wuxing", "array_jiuqu"];
  const idx = (floor - 1) % 5;
  const lv = 34 + floor * 2;
  const mult = 1.05 + floor * 0.085;
  const band = endlessCompany(floor, bosses[idx], lv, mult);
  return {
    id: `endless-${floor}`,
    chapter: 6,
    stageNum: floor,
    name: `\u6DF7\u6C8C\u65E0\u5C3D\u8BD5\u70BC \xB7 \u7B2C${floor}\u91CD\u5929`,
    scene: scenes[idx],
    recommendedLv: lv,
    tacticalTip: `${band.name} \xB7 ${band.note}`,
    bossMechanicSummary: `${band.enemies.length}\u4EBA\u643A\u9635\u51FA\u6218\uFF0C\u9996\u9886\u534A\u8840\u53D8\u62DB\u3002\u7B2C6\u8F6E\u8D77\uFF0C\u968F\u4ECE\u6CBB\u7597\u548C\u62A4\u76FE\u6BCF\u8F6E\u8870\u51CF11%\uFF0C\u6700\u4F4E\u4FDD\u755934%\u3002`,
    enemyArrayId: arrays[idx],
    enemies: band.enemies,
    rewards: {
      gold: 2855 + floor * 395,
      jade: 240 + floor * 35,
      firstClearJade: 320 + floor * 50,
      firstClearPack: floor % 2 === 0 ? "primordial" : "epic",
      firstClearTreasurePack: floor % 2 === 1 ? "chaos_vault" : "innate"
    }
  };
}

// src/engine/loadout.ts
function slotsOf(s, kind) {
  const list = kind === "deity" ? s.formation : kind === "treasure" ? s.equippedTreasures : s.deckScrolls;
  const length = kind === "deity" ? MAX_HEROES : kind === "treasure" ? MAX_RELICS : MAX_SCROLLS;
  return list.length === length ? list : Array.from({ length }, (_, i) => list[i] ?? null);
}
function hasCard(s, kind, id) {
  if (kind === "deity") return !!DEITIES[id]?.playable && Object.hasOwn(s.roster, id);
  if (kind === "treasure") return Object.hasOwn(TREASURES, id) && Object.hasOwn(s.treasures, id);
  return Object.hasOwn(SECRET_SCROLLS, id) && s.unlockedScrolls.includes(id);
}
function propose(s, kind, slot, id) {
  const list = slotsOf(s, kind).slice();
  if (!Number.isInteger(slot) || slot < 0 || slot >= list.length) return { ok: false, reason: "\u8BF7\u9009\u62E9\u4F4D\u7F6E" };
  if (id !== null && !hasCard(s, kind, id)) return { ok: false, reason: "\u5C1A\u672A\u89E3\u9501" };
  const old = list[slot];
  if (old === id) return { ok: false, reason: id === null ? "\u6B64\u5904\u5DF2\u7A7A" : "\u5F53\u524D\u5DF2\u9009\u7528" };
  const source = id === null ? -1 : list.indexOf(id);
  if (source >= 0) list[source] = old;
  list[slot] = id;
  const draft = { ...s };
  if (kind === "deity") draft.formation = list;
  else if (kind === "treasure") draft.equippedTreasures = list;
  else draft.deckScrolls = list.filter((v) => !!v);
  const destination = id === null ? slot : slotsOf(draft, kind).indexOf(id);
  if (source >= 0 && destination === source) return { ok: false, reason: "\u5DF2\u5728\u724C\u5E93\u4E2D" };
  return {
    ok: true,
    draft,
    source,
    destination,
    action: !id ? "remove" : source >= 0 ? old ? "swap" : "move" : old ? "replace" : "add"
  };
}
var lineupHistory = /* @__PURE__ */ new WeakMap();
function applyLineup(save, next) {
  const stack = lineupHistory.get(save) ?? [];
  const { formation, equippedTreasures, deckScrolls } = save;
  if (formation === next.formation && equippedTreasures === next.equippedTreasures && deckScrolls === next.deckScrolls) return;
  stack.push({ formation: [...formation], equippedTreasures: [...equippedTreasures], deckScrolls: [...deckScrolls] });
  if (stack.length > 12) stack.shift();
  lineupHistory.set(save, stack);
  save.formation = next.formation;
  save.equippedTreasures = next.equippedTreasures;
  save.deckScrolls = next.deckScrolls;
}
function canUndoLineup(save) {
  return !!lineupHistory.get(save)?.length;
}
function undoLineup(save) {
  const previous = lineupHistory.get(save)?.pop();
  if (!previous) return false;
  Object.assign(save, previous);
  return true;
}

// src/engine/skillValue.ts
var AXES = ["strike", "guard", "aid", "control", "cycle"];
var empty = () => ({ strike: 0, guard: 0, aid: 0, control: 0, cycle: 0 });
function effect(s, crit, hpPerAtk) {
  const v = empty();
  const targets = s.target === "all_enemies" ? 2.2 : s.target === "enemy_row" ? 1.68 : s.target === "enemy_col" ? 1.46 : 1;
  const friends = s.target === "all_allies" || s.allyTarget === "all" ? 2.55 : 1;
  const reach2 = s.power + (targets - 1) * (s.secondaryPower ?? s.power);
  v.strike = reach2 * crit * (1 + Number(!!s.ignoreShield) * 0.15 + Math.max(0, (s.shieldBreakerMult ?? 1) - 1) * 0.08 + Number(!!s.pierceFront) * 0.06 + (s.executeThreshold ?? 0) * 0.23 + (s.bonusPerStatus?.mult ?? 0) * 0.83);
  v.guard = hpPerAtk * ((s.selfHealMaxHpRatio ?? 0) * 0.54 + (s.selfShieldMaxHpRatio ?? 0) * 0.68) + reach2 * (s.lifesteal ?? 0) * 0.58;
  v.aid = friends * ((s.healRatio ?? 0) * 0.74 + (s.shieldRatio ?? 0) * 0.8);
  v.aid += Math.min(2, s.cleanseCount ?? 0) * 0.26 * friends;
  v.control += Math.min(2, s.dispelCount ?? 0) * 0.22 * targets + Number(!!s.breakArray) * 0.52;
  const drain = (s.rageDrain ?? 0) * (s.target === "random_enemies" ? s.hits ?? 1 : targets);
  v.control += drain / 54;
  v.cycle += ((s.rageGrant ?? 0) * friends + (s.rageSteal ? drain * 0.64 : 0)) / 50;
  const count2 = (a, allied) => {
    const limit = a.onSelf || a.primaryOnly ? 1 : allied ? friends : targets;
    const q = limit * (a.chance ?? 1) * (1 + 0.26 * (Math.min(3, a.turns) - 1));
    const amount = q * a.value;
    switch (a.kind) {
      case "stun":
        v.control += q * 1.12;
        break;
      case "seal":
        v.control += q * 0.58;
        break;
      case "taunt":
        v.guard += q * 0.51;
        break;
      case "burn":
        v.strike += q * 0.38;
        break;
      case "wet":
      case "shock":
        v.cycle += q * 0.25;
        break;
      case "atk_down":
      case "def_down":
      case "weak_spot":
        v.control += amount * 2.3;
        break;
      case "spd_down":
        v.control += amount * 1.6;
        break;
      case "undying":
        v[a.onSelf ? "guard" : "aid"] += q * 0.89;
        break;
      case "atk_up":
      case "crit_up":
        v[a.onSelf ? "strike" : "aid"] += amount * 2.5;
        break;
      case "spd_up":
        v.cycle += amount * 1.45;
        break;
      case "def_up":
      case "regen":
        v[a.onSelf ? "guard" : "aid"] += amount * 2.8;
        break;
      case "thorns":
        v.strike += amount * 1.25;
        break;
    }
  };
  s.statuses?.forEach((a) => count2(a, false));
  s.allyStatuses?.forEach((a) => count2(a, true));
  return v;
}
function traits(id, awakened, crit, hpPerAtk) {
  const w = Number(awakened), v = empty();
  switch (id) {
    case "pangu":
      v.guard = hpPerAtk * 0.24 * 0.65 + 0.72;
      v.aid = 0.68;
      v.strike = w * hpPerAtk * 0.45 * 0.25 * 1.8;
      break;
    case "nuwa":
      v.aid = hpPerAtk * (0.1 * 2.2 + 0.06 * 1.6 + 0.18 * 0.45 + 0.3 * 0.32 + 0.45 * 0.46 + w * (0.3 * 0.58 + 0.45 * 0.35)) + 0.9;
      v.cycle = w * 18 * 1.4 / 50;
      v.aid += 0.06 * 2 * 4 * 1.6;
      break;
    case "fuxi":
      v.control = 0.24 * 3.3;
      v.aid = 0.12 * 4 + 0.15 * 2 + w * 1.15;
      v.cycle = 0.62 + w * 0.7;
      break;
    case "laojun":
      v.guard = 0.32;
      v.cycle = 4 * 0.15 + 1.15 + w * 1.55;
      v.aid = 0.75;
      break;
    case "yuanshi":
      v.cycle = 20 * 5 / 65 + w * 16 * 4 / 70;
      v.control = 0.22 * 4 + w * 0.4;
      break;
    case "tongtian":
      v.strike = 0.42 * (3.3 + w * 1.8);
      v.control = 0.36;
      break;
    case "sun_wukong":
      v.guard = hpPerAtk * (0.38 * 0.64 - 0.1);
      v.strike = crit * (0.1 * 1.7 * 4 + 0.16 + w * 0.44);
      v.cycle = 0.35 * 0.64;
      v.aid = w * 0.9 * 1.9;
      break;
    case "nezha":
      v.guard = 0.48;
      v.strike = 0.12 * 4 * crit;
      v.cycle = 0.18 * 3;
      v.aid = w * (0.25 * hpPerAtk * 0.62 + 0.7);
      break;
    case "yang_jian":
      v.strike = crit * (0.25 * 3.8 + 0.2 * 3);
      v.control = w * (0.45 + 0.58);
      break;
    case "xingtian":
      v.strike = crit * (0.52 * 2 + 0.6 * 0.33 * 4);
      v.guard = w * 1.2;
      v.cycle = w * 0.84;
      break;
    case "hou_yi":
      v.strike = crit * (0.14 + 0.16 + 0.08) * 4 + w * 0.2;
      break;
    case "baize":
      v.control = 0.22 * 3;
      break;
    case "yunxiao":
      v.aid = 0.08 * hpPerAtk * 3.6;
      v.cycle = w * 0.5 * 115 / 50;
      v.control = 0.58;
      break;
    case "hong_haier":
      v.strike = 0.55;
      v.cycle = 6 * 5 / 50;
      break;
    case "tieshan":
      v.control = 0.15 * 4 + 0.7;
      v.aid = 0.55 + w * 1.5;
      break;
    case "zhao_gongming":
      v.aid = 0.06 * 4 * 2 + 0.86;
      v.cycle = w * (1 + 15 * 5 / 55);
      break;
    case "guanyin":
      v.aid = 0.65 * 2.2 + 0.5 * hpPerAtk * 0.44 + w * 0.35 * hpPerAtk * 0.65;
      v.cycle = 12 * 3 / 50;
      break;
    case "niu_mowang":
      v.cycle = 20 * 1.4 / 50;
      v.strike = 0.8 * 1.4 + w * 0.8 * 1.95;
      break;
    case "wen_zhong":
      v.cycle = 12 * 5 * 1.6 / 55 + w * 12 * 2 / 50;
      v.control = w * 0.58 * 2;
      break;
    case "tang_sanzang":
      v.control = 1.2;
      v.aid = 0.85 + w * 0.35 * hpPerAtk * 0.84;
      v.cycle = w * 35 / 50;
      break;
    case "ao_bing":
      v.aid = 0.12 * hpPerAtk * 2.2;
      v.strike = w * 0.68 * 2;
      break;
    case "jiang_ziya":
      v.cycle = 0.08 * 5 + 8 * 4 / 50 + w * 1.7;
      v.aid = 0.32 + w * 0.89;
      break;
    case "leizhenzi":
      v.strike = 0.34 * 2.5 * (1 + 1.65 * w);
      break;
    case "shen_gongbao":
      v.control = 0.65 * 0.15 * 5 + w * 1.55;
      break;
    case "zhu_bajie":
      v.strike = 0.35 * 3;
      v.cycle = 0.36 + 0.3 * w;
      v.guard = w * 0.12 * hpPerAtk + 0.6;
      break;
    case "sha_wujing":
      v.guard = 0.08 * hpPerAtk * 2 + 0.58;
      v.aid = 0.22 * hpPerAtk * 0.68 + w * 0.12 * hpPerAtk * 2;
      break;
  }
  return v;
}
function assess(o) {
  const d = DEITIES[o.id], a = computeDeityStats(o);
  const crit = 1 + a.crit * (a.critDmg - 1);
  const hpPerAtk = a.hp / a.atk;
  const basic = effect(d.basic, crit, hpPerAtk), ultimate = effect(d.ultimate, crit, hpPerAtk);
  const card = effect(d.exclusive.skill, crit, hpPerAtk);
  const gift = traits(o.id, !!o.awakened, crit, hpPerAtk);
  const active = empty(), native = empty();
  const access = (d.exclusive.reusable ? 1.06 : 0.92) * (1 - 0.086 * (d.exclusive.cost - 1));
  const ult = Math.min(1.26, 3.1 * d.basic.rageGain / 100);
  let use = 0, order = 0;
  for (const k of AXES) {
    native[k] = basic[k] * (3 - ult) + ultimate[k] * ult + gift[k];
    active[k] = card[k] * access;
    use += native[k];
    order += active[k];
  }
  const peer = a.atk / d.baseStats.atk * 220;
  const armour = a.def / d.baseStats.def * 100;
  const scale = getSkillMultiplier(o.skillLv) * (1 + 19e-4 * a.spd);
  const worth = {
    strike: a.atk,
    guard: a.hp / 9,
    aid: 0.34 * a.atk + 0.66 * peer,
    control: peer,
    cycle: peer
  };
  const value = (capacity, n, weight) => {
    let budget = 0;
    for (const k of AXES) {
      capacity[k] = scale * worth[k] * weight * (capacity[k] / (n + 9) + 0.245 * capacity[k] / (capacity[k] + 5));
      budget += capacity[k];
    }
    return budget;
  };
  let sustained = value(native, use, 5.38);
  const tactic = Math.round(value(active, order, 2.32));
  const w = Number(!!o.awakened);
  const savedTurns = {
    nuwa: 0.42 + 0.36 + 0.13 + w * 0.36,
    // team undying, revival, creation, multiple returns
    guanyin: 0.44 + w * 0.13,
    // delayed revival with overflow protection
    tang_sanzang: 0.42 + w * 0.74,
    // prevent lost action, then immediate death intercept
    zhao_gongming: w * 0.32
  }[o.id] ?? 0;
  const peerCrit = 0.18 + (o.stars - 1) * 0.025 + o.realm * 0.015;
  const peerCritDmg = 1.55 + (o.stars - 1) * 0.06 + (o.skillLv - 1) * 0.04;
  const exposed = o.id === "baize" && w ? 4 * 0.82 * (1 - peerCrit) * (peerCritDmg - 1) : 0;
  const tempo = peer * scale * (0.88 * savedTurns + 0.58 * exposed);
  native.aid += tempo;
  sustained += tempo;
  const pierce = 1 + 1.45 * armour / (armour + 520);
  const trueHits = {
    hou_yi: w * 1.2 * 1.45 * pierce,
    // wound cap, normally a last arrow and one snipe
    hong_haier: w * 0.55 * 3.2 * pierce,
    tongtian: 0.42 * (3.3 + w * 1.8) * (pierce - 1),
    niu_mowang: 0.8 * (0.8 + w * 1.5) * (pierce - 1),
    pangu: w * hpPerAtk * 0.45 * 0.18 * 1.8 * (pierce - 1)
  }[o.id] ?? 0;
  const penetrating = a.atk * scale * 0.42 * trueHits;
  native.strike += penetrating;
  sustained += penetrating;
  const guard = a.hp * 0.395 + a.def * 2.2;
  const body = Math.round(guard + sustained);
  const profile = empty();
  let assigned = 0;
  for (const k of AXES) {
    profile[k] = Math.round(native[k] + active[k] + (k === "guard" ? guard : 0));
    assigned += profile[k];
  }
  profile.guard += body + tactic - assigned;
  return { body, tactic, total: body + tactic, profile };
}

// src/engine/power.ts
var parts = (body, tactic) => {
  body = Math.round(body);
  tactic = Math.round(tactic);
  return { body, tactic, total: body + tactic };
};
function deityPower(o) {
  return DEITIES[o.id]?.playable ? assess(o) : parts(0, 0);
}
function reach(target) {
  if (target === "all_enemies" || target === "all_allies") return 1.65;
  if (target === "enemy_row" || target === "enemy_col") return 1.32;
  return 1;
}
function treasurePower(o) {
  const def = TREASURES[o.id];
  if (!def?.active) return parts(0, 0);
  const grade = [300, 460, 680, 960][TREASURE_TIER_INFO[def.tier].rank];
  const active = def.active;
  const scale = getTreasureActiveMultiplier(o.level, o.refine);
  const passive = getTreasurePassiveValue(def, o.level, o.refine) / def.passiveVal;
  const effect2 = (active.power ?? 0) + 6 * ((active.shieldMaxHpRatio ?? 0) + (active.healMaxHpRatio ?? 0));
  const utility = (active.statuses?.length ?? 0) + (active.allyStatuses?.length ?? 0) + Number(!!(active.spiritGain || active.drawCards || active.rageGrant || active.cleanseCount));
  const action = 0.29 + 0.09 * effect2 * reach(active.target) + utility * 0.065 + (active.reusable ? 0.08 : 0) - 0.024 * active.cost;
  return parts(grade * 0.56 * passive, grade * action * (effect2 ? scale : 1));
}
var scrollValue = {
  art_spirit_breath: 328,
  art_shift_formation: 235,
  art_aegis_bell: 270,
  art_golden_elixir: 344,
  art_break_array: 296,
  art_battle_drum: 364,
  art_weak_curse: 252,
  art_divine_focus: 312,
  array_zhuxian: 420,
  array_bagua: 376,
  array_liangyi: 414,
  array_wuxing: 408,
  array_jiuqu: 432,
  guard_jinguang: 282,
  guard_dinghai: 326,
  guard_qimen: 244,
  guard_qingxin: 264,
  guard_tishen: 338
};
function cardPower(s, kind, id) {
  if (kind === "deity") return deityPower(s.roster[id] ?? { id, level: 1, realm: 0, stars: 1, skillLv: 1 });
  if (kind === "treasure") return treasurePower(s.treasures[id] ?? { id, level: 1, refine: 1 });
  return parts(0, Object.hasOwn(scrollValue, id) ? scrollValue[id] : 0);
}
function partnerships(s, heroes, bodies) {
  const links = [];
  const members = heroes.map((id) => {
    const d = DEITIES[id], o = s.roster[id], a = computeDeityStats(o);
    const skills = [d.basic, d.ultimate, d.exclusive.skill];
    const slot = s.formation.indexOf(id);
    return {
      id,
      name: d.name,
      slot,
      role: d.role,
      spd: a.spd,
      body: bodies.get(id),
      critRoom: (1 - a.crit) * (a.critDmg - 1),
      pressure: corePressure(id, a.atk, a.crit, a.critDmg, o.skillLv),
      seeds: skills.map((sk) => sk.statuses?.filter((st) => !st.onSelf).map((st) => st.kind) ?? []),
      element: skills.some((sk) => sk.power > 0) ? d.element : null
    };
  });
  const add = (name, value) => {
    if (value >= 0.5) links.push({ name, score: Math.round(value) });
  };
  const mother = members.find((m) => m.id === "nuwa");
  const core = members.filter((m) => m !== mother && m.pressure > 0).sort((a, b) => b.pressure - a.pressure)[0];
  if (mother && core) {
    const fit = Math.min(1, core.pressure / core.body * 3);
    add("\u8865\u5929\u5951 \xB7 " + core.name, Math.min(mother.body, core.body) * LINK.bonus * 2 * fit);
  }
  const sage = members.find((m) => m.id === "baize" && s.roster[m.id].awakened);
  if (sage) {
    let best = 0;
    for (const m of members) if (m !== sage && m.pressure > 0)
      best = Math.max(best, Math.min(m.body, sage.body, m.pressure * 2) * m.critRoom);
    add("\u767D\u6CFD \xB7 \u7834\u7EFD\u5FC5\u66B4", best * 0.092);
  }
  let cover = 0;
  for (const a of members) {
    const other = members.find((b) => b.slot === a.slot + (a.slot < 3 ? 3 : -3));
    if (other) {
      const pair = Math.min(a.body, other.body);
      if (a.id === "pangu" && a.slot < 3) add("\u64CE\u5929\u4EE3\u53D7 \xB7 " + other.name, pair * (other.role === "tank" ? 0.028 : 0.073));
      if (a.id === "ao_bing") add("\u9F99\u9CDE \xB7 " + other.name, pair * 0.045);
      if (a.id === "zhu_bajie") add("\u4EE3\u541E \xB7 " + other.name, pair * 0.023);
    }
    if (a.slot >= 3 && a.id === "hou_yi") add("\u540E\u6392 \xB7 \u795E\u5C04", a.body * 0.085);
    if (a.slot < 3 && members.length > 1)
      cover += a.body * (a.role === "tank" ? 0.052 : a.role === "warrior" ? 0.024 : 0);
    let peak = 0, description = "";
    for (const b of members) {
      if (a === b || !b.element) continue;
      const match = {
        thunder: ["wet", "\u611F\u7535"],
        metal: ["burn", "\u7194\u7532"],
        wood: ["wet", "\u6ECB\u517B"],
        earth: ["burn", "\u5D29\u5CA9"],
        water: null,
        fire: null
      }[b.element];
      if (!match) continue;
      const [prime, name] = match;
      const index = a.seeds.findIndex((list) => list.includes(prime) || b.element === "earth" && list.includes("shock"));
      if (index < 0) continue;
      const chance = (index === 0 ? 1 : 0.58) * (a.spd >= b.spd ? 1 : 0.82);
      const score = Math.min(a.body, b.body) * 0.049 * chance;
      if (score > peak) {
        peak = score;
        description = name + " \xB7 " + a.name + "\u4E0E" + b.name;
      }
    }
    add(description, peak);
  }
  add("\u524D\u6392\u575A\u5B88", cover);
  return links;
}
function formationPower(s) {
  const valid = (kind, n) => Array.from(new Set(slotsOf(s, kind).slice(0, n).filter((id) => !!id && hasCard(s, kind, id))));
  const heroes = valid("deity", MAX_HEROES);
  const relics = valid("treasure", MAX_RELICS);
  const scrolls = valid("scroll", MAX_SCROLLS);
  const paths = computeResonance(relics);
  let deities = 0, treasures = 0, exclusives = 0, actives = 0, manuscripts = 0, attunement = 0;
  const bodies = /* @__PURE__ */ new Map();
  for (const id of heroes) {
    const p = deityPower(s.roster[id]);
    bodies.set(id, p.body);
    deities += p.body;
    exclusives += p.tactic;
    const b = paths.perPathBonus[DEITIES[id].path];
    attunement += p.body * (0.4 * b.atkPct + 0.33 * b.hpPct + 0.22 * b.critBonus + 0.4 * b.dmgBonus + 0.45 * b.dmgReduce + 1e-3 * b.startRage);
  }
  for (const id of relics) {
    const p = treasurePower(s.treasures[id]);
    const passive = TREASURES[id].passiveKey;
    const needs = passive === "guardian_empower" ? "guardian" : passive === "array_fortify" ? "array" : null;
    if (!needs || scrolls.some((k) => SECRET_SCROLLS[k].category === needs)) treasures += p.body;
    actives += p.tactic;
  }
  for (const id of scrolls) manuscripts += cardPower(s, "scroll", id).tactic;
  if (paths.triSynergyBonus) attunement += deities * 0.032;
  const resonance = Math.round(attunement);
  const faction = Math.round(deities * computeSynergies(heroes).reduce((sum, b) => sum + [0, 0.052, 0.119][b.tier], 0));
  const links = partnerships(s, heroes, bodies);
  const bonds = links.reduce((sum, b) => sum + b.score, faction);
  const deck = exclusives + actives + manuscripts;
  const total = deities + treasures + deck + resonance + bonds;
  return { total, deities, treasures, deck, exclusives, actives, manuscripts, resonance, bonds, links, faction };
}

// src/engine/campaignPlan.ts
function suggestFormation(s, st) {
  const pool = Object.values(s.roster).map((o) => ({
    id: o.id,
    power: deityPower(o).total,
    stats: computeDeityStats(o),
    role: DEITIES[o.id].role
  })).sort((a, b) => b.power - a.power);
  const formation = Array(MAX_HEROES).fill(null);
  const tankScore = (v) => v.stats.hp + v.stats.def * 6 + (v.role === "tank" ? v.stats.hp * 0.36 : 0);
  const front = pool.filter((v) => v.role === "tank" || v.role === "warrior").sort((a, b) => tankScore(b) - tankScore(a)).slice(0, 2);
  const support = pool.find((v) => v.role === "support");
  const back = support ? [support] : [];
  for (const u of pool) {
    if (front.length + back.length === MAX_HEROES) break;
    if (!front.includes(u) && !back.includes(u)) back.push(u);
  }
  while (back.length > 3 || front.length === 0 && back.length > 0) {
    const pick = back.slice().sort((a, b) => tankScore(b) - tankScore(a))[0];
    front.push(pick);
    back.splice(back.indexOf(pick), 1);
  }
  const pressure = [0, 0, 0];
  for (const e of st.enemies) {
    pressure[e.slot % 3] += (e.isBoss ? 2 : 1) * DEITIES[e.deityId].baseStats.atk * (e.atkMult ?? 1);
  }
  const lanes = [1, 0, 2].sort((a, b) => pressure[b] - pressure[a]);
  front.forEach((u, i) => formation[lanes[i]] = u.id);
  back.forEach((u, i) => formation[lanes[i] + 3] = u.id);
  return formation;
}

// src/engine/saveManager.ts
var SAVE_PREFIX = "mythborne_save_v1_slot_";
var SAVE_VERSION = 5;
var SUPPORTED_VERSIONS = [1, 2, 3, 4, SAVE_VERSION];
function makeOwned(id, level = 1) {
  const owned = { id, level, stars: 1, realm: 0, skillLv: 1 };
  applyGrowthRank(owned);
  return owned;
}
function makeOwnedTreasure(id, level = 1) {
  const owned = { id, level, refine: 1 };
  applyGrowthRank(owned);
  return owned;
}
function createFreshSave(slotIndex) {
  return {
    version: SAVE_VERSION,
    slotIndex,
    updatedAt: Date.now(),
    playerName: `\u6D2A\u8352\u4ED9\u4E3B\xB7${slotIndex + 1}`,
    gold: 1800,
    daoSource: 0,
    jade: 620,
    freePacks: {
      bronze: 2,
      epic: 1,
      primordial: 1
    },
    freeTreasurePacks: {
      postnatal: 2,
      innate: 1,
      chaos_vault: 1
    },
    pityEpic: 0,
    pityLegend: 0,
    treasurePitySupreme: 0,
    treasurePityChaos: 0,
    roster: {
      zhu_bajie: makeOwned("zhu_bajie", 2),
      nezha: makeOwned("nezha", 2),
      yang_jian: makeOwned("yang_jian", 2),
      baize: makeOwned("baize", 2),
      yunxiao: makeOwned("yunxiao", 2)
    },
    // Front Row [0,1,2]: Nezha(0), Bajie(1) | Back Row [3,4,5]: Yang Jian(3), Yunxiao(4), Baize(5)
    formation: ["nezha", "zhu_bajie", null, "yang_jian", "yunxiao", "baize"],
    treasures: {
      fantian_yin: makeOwnedTreasure("fantian_yin", 1),
      // 后天·武道
      dinghai_pearls: makeOwnedTreasure("dinghai_pearls", 1),
      // 先天·仙法
      merit_golden_lotus: makeOwnedTreasure("merit_golden_lotus", 1)
      // 先天至宝·玄道·功德
    },
    equippedTreasures: ["fantian_yin", "dinghai_pearls", "merit_golden_lotus", null],
    unlockedScrolls: [...STARTER_SCROLL_IDS],
    deckScrolls: ["art_spirit_breath", "art_shift_formation", "array_bagua", "guard_dinghai"],
    presets: [
      {
        id: "preset_1",
        name: "\u4E09\u624D\u6DF7\u5143\u9635",
        formation: ["nezha", "zhu_bajie", null, "yang_jian", "yunxiao", "baize"],
        treasures: ["fantian_yin", "dinghai_pearls", "merit_golden_lotus", null],
        deckScrolls: ["art_spirit_breath", "art_shift_formation", "array_bagua", "guard_dinghai"]
      }
    ],
    clearedStages: [],
    claimedRewards: [],
    endlessFloor: 1,
    totalPulls: 0,
    totalTreasurePulls: 0,
    totalBattles: 0,
    totalWins: 0,
    starterGranted: true
  };
}
var conversions = /* @__PURE__ */ new WeakMap();
function firstSource(id) {
  if (id === "4-3") return 1;
  if (id === "5-3") return 2;
  const floor = /^endless-([1-9]\d*)$/.exec(id);
  return floor && Number(floor[1]) % 3 === 0 ? 1 : 0;
}
function count(value, fallback = 0, max = Number.MAX_SAFE_INTEGER) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : fallback;
}
function ids(value) {
  return Array.isArray(value) ? [...new Set(value.filter((id) => typeof id === "string"))] : [];
}
function slots(input, length, inventory) {
  const seen = /* @__PURE__ */ new Set();
  return Array.from({ length }, (_, i) => {
    const id = Array.isArray(input) && input[i];
    if (typeof id !== "string" || !Object.hasOwn(inventory, id) || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
}
function migrateSaveSlot(raw) {
  const version = raw.version ?? 1;
  if (!SUPPORTED_VERSIONS.includes(version)) throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u6B64\u7248\u672C\u7684\u5B58\u6863");
  const slotIdx = typeof raw.slotIndex === "number" ? raw.slotIndex : 0;
  const fresh = createFreshSave(slotIdx);
  const { elixir, spiritStone, scroll, essence, ...base } = raw;
  const migrated = {
    ...fresh,
    ...base,
    version: SAVE_VERSION,
    slotIndex: slotIdx
  };
  migrated.playerName = typeof raw.playerName === "string" ? raw.playerName.slice(0, 48) : fresh.playerName;
  for (const k of [
    "gold",
    "jade",
    "totalPulls",
    "totalTreasurePulls",
    "pityEpic",
    "pityLegend",
    "treasurePitySupreme",
    "treasurePityChaos",
    "totalWins",
    "totalBattles",
    "updatedAt"
  ]) {
    migrated[k] = count(migrated[k], fresh[k]);
  }
  migrated.endlessFloor = Math.max(1, count(migrated.endlessFloor, 1));
  migrated.freePacks = {
    bronze: count(migrated.freePacks?.bronze),
    epic: count(migrated.freePacks?.epic),
    primordial: count(migrated.freePacks?.primordial)
  };
  migrated.freeTreasurePacks = {
    postnatal: count(migrated.freeTreasurePacks?.postnatal),
    innate: count(migrated.freeTreasurePacks?.innate),
    chaos_vault: count(migrated.freeTreasurePacks?.chaos_vault)
  };
  let converted = count(elixir) + count(spiritStone) * 20 + count(scroll) * 15 + count(essence);
  migrated.roster = {};
  for (const [id, v] of Object.entries(raw.roster ?? fresh.roster)) {
    if (!v || typeof v !== "object" || !DEITIES[id]?.playable) continue;
    converted += count(v.xp) + duplicateGrowth(count(v.shards));
    migrated.roster[id] = {
      id,
      level: Math.max(1, count(v.level, 1, 50)),
      realm: count(v.realm, 0, 4),
      stars: Math.max(1, count(v.stars, 1, 5)),
      skillLv: Math.max(1, count(v.skillLv, 1, 5)),
      ...v.awakened === true ? { awakened: true } : {}
    };
    applyGrowthRank(migrated.roster[id]);
  }
  migrated.treasures = {};
  for (const [id, v] of Object.entries(raw.treasures ?? fresh.treasures)) {
    if (!v || typeof v !== "object" || !Object.hasOwn(TREASURES, id)) continue;
    converted += duplicateGrowth(count(v.shards));
    migrated.treasures[id] = {
      id,
      level: Math.max(1, count(v.level, 1, 20)),
      refine: Math.max(1, count(v.refine, 1, 5))
    };
    applyGrowthRank(migrated.treasures[id]);
  }
  if (version < 3) {
    const total = migrated.gold + converted;
    if (!Number.isSafeInteger(total)) throw new Error("\u5B58\u6863\u8D44\u6E90\u6570\u91CF\u5F02\u5E38");
    migrated.gold = total;
    conversions.set(migrated, { fromVersion: version === 2 ? 2 : 1, converted, total });
  }
  migrated.formation = slots(migrated.formation, MAX_HEROES, migrated.roster);
  migrated.equippedTreasures = slots(migrated.equippedTreasures, MAX_RELICS, migrated.treasures);
  migrated.claimedRewards = ids(raw.claimedRewards);
  migrated.clearedStages = ids(raw.clearedStages);
  migrated.daoSource = version < 5 ? [...new Set(migrated.clearedStages)].reduce((n, id) => n + firstSource(id), 0) : count(raw.daoSource);
  migrated.unlockedScrolls = ids(migrated.unlockedScrolls).filter((id) => Object.hasOwn(SECRET_SCROLLS, id));
  const isLegacyMigration = version < 3 || !Array.isArray(raw.unlockedScrolls);
  if (migrated.unlockedScrolls.length === 0) {
    migrated.unlockedScrolls = [...STARTER_SCROLL_IDS];
  }
  if (isLegacyMigration) {
    for (const sid of Object.keys(SECRET_SCROLLS)) {
      const src = SECRET_SCROLLS[sid].unlockSource;
      if (src.startsWith("stage:") && migrated.clearedStages?.includes(src.slice(6))) {
        if (!migrated.unlockedScrolls.includes(sid)) migrated.unlockedScrolls.push(sid);
      } else if (src.startsWith("endless:") && (migrated.endlessFloor || 1) > Number(src.slice(8))) {
        if (!migrated.unlockedScrolls.includes(sid)) migrated.unlockedScrolls.push(sid);
      }
    }
  }
  const deck = (v) => ids(v).filter((id) => migrated.unlockedScrolls.includes(id)).slice(0, MAX_SCROLLS);
  migrated.deckScrolls = deck(raw.deckScrolls ?? fresh.deckScrolls);
  if (Array.isArray(raw.presets)) {
    const used = /* @__PURE__ */ new Set();
    migrated.presets = raw.presets.flatMap((p, i) => {
      if (!p || typeof p.name !== "string" || !Array.isArray(p.formation)) return [];
      let id = typeof p.id === "string" && /^[a-z0-9_-]+$/i.test(p.id) ? p.id : `preset_${i}`;
      while (used.has(id)) id += "_";
      used.add(id);
      return [{
        id,
        name: p.name.slice(0, 32),
        formation: slots(p.formation, MAX_HEROES, migrated.roster),
        treasures: slots(p.treasures, MAX_RELICS, migrated.treasures),
        deckScrolls: deck(p.deckScrolls)
      }];
    });
  } else {
    migrated.presets = [
      {
        id: "preset_1",
        name: "\u4E3B\u529B\u9635\u5BB9",
        formation: [...migrated.formation],
        treasures: [...migrated.equippedTreasures],
        deckScrolls: [...migrated.deckScrolls]
      }
    ];
  }
  return migrated;
}
var revisions = /* @__PURE__ */ new WeakMap();
var issues = /* @__PURE__ */ new Map();
function replaceProfile(key, before, write) {
  const backup = key + "_previous";
  const prior = localStorage.getItem(backup);
  localStorage.setItem(backup, before);
  if (localStorage.getItem(backup) !== before) throw new Error("\u65E0\u6CD5\u5907\u4EFD");
  try {
    if (localStorage.getItem(key) !== before) throw new Error("\u5B58\u6863\u5DF2\u53D8\u5316");
    write();
  } catch (err) {
    if (localStorage.getItem(backup) === before) {
      if (prior == null) localStorage.removeItem(backup);
      else localStorage.setItem(backup, prior);
    }
    throw err;
  }
}
function deleteSlot(slotIndex, expected) {
  try {
    if (expected && (expected.slotIndex !== slotIndex || localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`) !== revisions.get(expected))) {
      issues.set(slotIndex, "changed");
      return false;
    }
    const key = SAVE_PREFIX + slotIndex;
    const raw = expected && revisions.get(expected);
    if (raw) replaceProfile(key, raw, () => localStorage.removeItem(key));
    else localStorage.removeItem(key);
    issues.delete(slotIndex);
    return true;
  } catch {
    issues.set(slotIndex, "unavailable");
    return false;
  }
}

// src/engine/trials.ts
var dragon = "boss_aobing";
var ox = "boss_niumowang";
var king = "boss_lijing";
var duke = "boss_wenzhong";
var devil = "boss_luohou";
var wave = "enemy_yaksha";
var fire = "enemy_fire_demon";
var gate = "enemy_sky_guard";
var fox = "enemy_fox_spirit";
var bolt = "enemy_thunder_warden";
var dark = "enemy_chaos_fiend";
var sea = "east_sea";
var volcano = "flame_mountain";
var sky = "heaven_gate";
var sword = "sword_array";
var chaos = "primordial_chaos";
var trials = {
  sun_wukong: [sky, "liangyi", [fire, king, dark], [bolt, duke, bolt], "\u91D1\u9619\u53CC\u5C06\u6321\u9053\u3002\u5148\u7834\u674E\u9756\u7684\u91CD\u76FE\uFF0C\u518D\u65AD\u95FB\u4EF2\u843D\u96F7\u3002"],
  yang_jian: [chaos, "jiuqu", [dark, ox, fire], [fox, devil, fox], "\u53CC\u72D0\u85CF\u4E8E\u9B54\u7956\u8EAB\u4FA7\u3002\u8D8A\u8FC7\u524D\u9635\uFF0C\u5148\u65AD\u540E\u65B9\u751F\u673A\u3002"],
  nezha: [sea, "wuxing", [wave, dragon, wave], [bolt, king, bolt], "\u9F99\u67AA\u5E03\u96E8\uFF0C\u53CC\u96F7\u76F8\u5E94\u3002\u5148\u6D88\u53BB\u6F6E\u6E7F\uFF0C\u83AB\u8BA9\u96F7\u706B\u501F\u52BF\u3002"],
  pangu: [chaos, "zhuxian", [dark, devil, dark], [fire, ox, bolt], "\u9ED1\u83B2\u672A\u843D\uFF0C\u5730\u706B\u5148\u81F3\u3002\u4EE5\u5DE8\u76FE\u63A5\u4E0B\u6B63\u9762\u7684\u4E24\u8F6E\u5DE8\u6D6A\u3002"],
  nuwa: [chaos, "jiuqu", [fire, ox, dark], [bolt, devil, fire], "\u5929\u67F1\u503E\u9893\uFF0C\u7FA4\u9B54\u7EB5\u706B\u3002\u7559\u597D\u51C0\u5316\uFF0C\u518D\u4E3A\u6B8B\u9635\u8865\u5929\u3002"],
  fuxi: [sword, "bagua", [gate, king, dark], [fox, duke, bolt], "\u516B\u5366\u5C01\u95E8\u3002\u62E9\u9635\u773C\u3001\u7834\u654C\u9635\uFF0C\u62A2\u5728\u96F7\u90E8\u4E4B\u524D\u51FA\u624B\u3002"],
  laojun: [volcano, "wuxing", [fire, ox, fire], [fox, devil, fire], "\u4E39\u7089\u8D77\u706B\u3002\u4EE5\u6C34\u5236\u7130\uFF0C\u83AB\u8BA9\u707C\u706B\u7559\u5230\u9B54\u7956\u51FA\u624B\u3002"],
  yuanshi: [sword, "zhuxian", [gate, king, dark], [bolt, duke, bolt], "\u96F7\u53F0\u524D\u5217\u6709\u91D1\u5854\u62A4\u6301\u3002\u805A\u6012\u9A71\u6563\uFF0C\u518D\u4EE5\u795E\u96F7\u538B\u5236\u540E\u5217\u3002"],
  tongtian: [sword, "liangyi", [dark, ox, dark], [bolt, king, fox], "\u4E24\u4EEA\u56F0\u4F4F\u4E07\u4ED9\u3002\u5148\u53E0\u5251\u5370\uFF0C\u518D\u65A9\u91D1\u5854\u4E0B\u7684\u5B88\u519B\u3002"],
  xingtian: [sword, "zhuxian", [gate, ox, gate], [fire, bolt, fire], "\u91CD\u5175\u5939\u9053\u3002\u5C06\u5211\u5929\u7F6E\u4E8E\u9635\u524D\uFF0C\u62A4\u4F4F\u6B8B\u8840\u65F6\u7684\u53CD\u51FB\u3002"],
  hou_yi: [volcano, "wuxing", [fire, ox, fire], [fire, fox, fire], "\u70C8\u7130\u906E\u65E5\u3002\u7559\u51FA\u7A33\u56FA\u540E\u6392\uFF0C\u8BA9\u540E\u7FBF\u5C04\u7A7F\u4E09\u5C42\u706B\u5E55\u3002"],
  baize: [chaos, "bagua", [dark, devil, fire], [fox, bolt, fox], "\u5996\u72D0\u5DE6\u53F3\u76F8\u62A4\u3002\u6807\u51FA\u7834\u7EFD\uFF0C\u8BA9\u7A7F\u9635\u5947\u88AD\u843D\u5728\u8981\u5BB3\u3002"],
  yunxiao: [sea, "jiuqu", [wave, dragon, gate], [bolt, bolt, fox], "\u6F6E\u5F15\u96F7\u52A8\u3002\u63A7\u4F4F\u4E24\u7FFC\u6012\u6C14\uFF0C\u4E3A\u6700\u5F31\u7684\u540C\u4F34\u7EED\u76FE\u3002"],
  hong_haier: [volcano, "liangyi", [gate, ox, fire], [dark, fox, fire], "\u65A9\u4E0D\u65AD\u7684\u7130\u5C71\u7CBE\u602A\u3002\u8BA9\u6BCF\u4E00\u7F15\u771F\u706B\u90FD\u4E3A\u4F60\u7EED\u6012\u3002"],
  tieshan: [volcano, "zhuxian", [fire, ox, dark], [bolt, fire, bolt], "\u98CE\u52A9\u706B\u52BF\u3002\u593A\u8D70\u96F7\u90E8\u7684\u5148\u624B\uFF0C\u8BA9\u6C34\u519B\u538B\u4F4F\u706B\u7EBF\u3002"],
  zhao_gongming: [sea, "bagua", [gate, dragon, gate], [fox, fox, bolt], "\u6F6E\u5934\u53CC\u76FE\uFF0C\u6F6E\u5C3E\u53CC\u72D0\u3002\u5B88\u4F4F\u7384\u575B\uFF0C\u4EE5\u6218\u517B\u6218\u3002"],
  guanyin: [sea, "liangyi", [wave, dark, wave], [bolt, duke, bolt], "\u6D77\u4E0A\u96F7\u66B4\u5C06\u81F3\u3002\u5148\u5C06\u7518\u9732\u5316\u76FE\uFF0C\u96F7\u843D\u540E\u518D\u65BD\u51C0\u5316\u3002"],
  niu_mowang: [sky, "bagua", [gate, king, gate], [fire, fox, bolt], "\u5929\u5175\u4EE5\u5854\u9547\u5C71\u3002\u8BA9\u6DF7\u94C1\u68CD\u51FB\u788E\u6574\u6392\u91D1\u7532\u3002"],
  wen_zhong: [sword, "wuxing", [wave, dragon, gate], [bolt, dark, bolt], "\u53CC\u86DF\u7F20\u4E0A\u9F99\u67AA\u3002\u5F15\u6F6E\u5165\u9635\uFF0C\u518D\u4EE5\u96F7\u9706\u63A5\u529B\u3002"],
  tang_sanzang: [chaos, "jiuqu", [fire, devil, dark], [fox, fire, fox], "\u5FC3\u9B54\u501F\u706B\u800C\u6765\u3002\u7559\u4E00\u624B\u51C0\u5316\uFF0C\u6551\u56DE\u71C3\u5C3D\u7684\u540C\u4F34\u3002"],
  ao_bing: [sea, "wuxing", [wave, dragon, wave], [bolt, "", bolt], "\u53CC\u96F7\u622A\u6D41\u3002\u8BA9\u6700\u6015\u843D\u96F7\u7684\u540C\u4F34\u7AD9\u5728\u9F99\u9CDE\u4E4B\u540E\u3002"],
  jiang_ziya: [sword, "liangyi", [gate, fire, gate], [fox, duke, ""], "\u96F7\u90E8\u5217\u9635\u3002\u5148\u53D1\u53F7\u4EE4\uFF0C\u8BA9\u4E13\u5C5E\u724C\u4E3A\u5371\u6025\u961F\u53CB\u7EED\u6012\u3002"],
  leizhenzi: [sea, "jiuqu", [wave, dragon, wave], ["", dark, bolt], "\u6F6E\u751F\u6D77\u95E8\u3002\u4EE5\u6C34\u6E7F\u654C\uFF0C\u8FDE\u96F7\u53EF\u53CA\u540E\u5217\u3002"],
  shen_gongbao: [sea, "bagua", [gate, dragon, dark], [fox, "", bolt], "\u7978\u6C34\u4E34\u95E8\u3002\u62A2\u5148\u538B\u4F4E\u654C\u65B9\u653B\u52BF\uFF0C\u518D\u524A\u9F99\u9CDE\u3002"],
  zhu_bajie: [sky, "liangyi", [gate, king, fire], [bolt, "", fire], "\u91D1\u9619\u91CD\u5F00\u3002\u524D\u6392\u53D7\u51FB\u84C4\u6012\uFF0C\u7528\u7834\u7532\u62C6\u6389\u9AD8\u5854\u3002"],
  sha_wujing: [sea, "zhuxian", [dark, ox, wave], [fox, fire, ""], "\u6D41\u6C99\u5377\u8D77\u3002\u62A4\u4F4F\u540C\u5217\uFF0C\u9632\u5907\u86EE\u725B\u7684\u8D2F\u7A7F\u4E00\u51FB\u3002"]
};
var thresholds = {
  gold: { level: 30, hp: 1.62, atk: 1.24 },
  prism: { level: 40, hp: 2.1, atk: 1.6 },
  origin: { level: 45, hp: 2.46, atk: 1.72 },
  legend: { level: 50, hp: 2.82, atk: 1.9 }
};
function trialStage(id) {
  const p = ASCENSIONS[id], t = thresholds[p.rank];
  const [scene, array, front, back, tacticalTip] = trials[id];
  const enemies = [...back, ...front].flatMap((deityId, slot) => {
    if (!deityId) return [];
    const isBoss = deityId.startsWith("boss_");
    return [{ deityId, slot, level: t.level, isBoss, hpMult: t.hp * (isBoss ? 1.24 : 1) * (id === "sun_wukong" ? 0.76 : 1), atkMult: t.atk * (isBoss ? 1 : 0.92) }];
  });
  return {
    id: "trial-" + id,
    trialHero: id,
    chapter: 7,
    stageNum: 1,
    scene,
    name: "\u8BC1\u9053 \xB7 " + p.ordeal,
    recommendedLv: t.level,
    tacticalTip,
    enemies,
    enemyArrayId: "array_" + array,
    rewards: { jade: 0, gold: 0, firstClearJade: 0 }
  };
}

// src/engine/growth.ts
function growthPath(kind) {
  return kind === "deity" ? [10, 20, 30, 40, 50] : [5, 10, 15, 20];
}
function range(s, kind, level) {
  let reachable = level, remaining = s.gold;
  const cap = growthCap(kind);
  while (reachable < cap) {
    const cost = growthCost(kind, reachable);
    if (cost <= 0 || cost > remaining) break;
    remaining -= cost;
    reachable++;
  }
  const milestone = growthPath(kind).find((n) => n > level) ?? cap;
  return { reachable, cap, milestone };
}
function deityGains(a, b) {
  const old = { power: deityPower(a).total, ...computeDeityStats(a) }, next = { power: deityPower(b).total, ...computeDeityStats(b) };
  const labels = { power: "\u6218\u529B", hp: "\u6C14\u8840", atk: "\u653B\u51FB", def: "\u9632\u5FA1", spd: "\u901F\u5EA6", crit: "\u66B4\u51FB", critDmg: "\u66B4\u4F24" };
  const gains = Object.keys(labels).map((k) => ({
    label: labels[k],
    before: old[k],
    after: next[k],
    percent: k === "crit" || k === "critDmg"
  }));
  gains.push({ label: "\u9053\u6CD5\u500D\u7387", before: getSkillMultiplier(a.skillLv), after: getSkillMultiplier(b.skillLv), percent: true });
  return gains;
}
function treasureGains(a, b) {
  const def = TREASURES[a.id];
  const gains = [
    { label: "\u6218\u529B", before: treasurePower(a).total, after: treasurePower(b).total },
    {
      label: "\u88AB\u52A8",
      before: getTreasurePassiveValue(def, a.level, a.refine),
      after: getTreasurePassiveValue(def, b.level, b.refine),
      percent: true
    }
  ];
  if (def.active.power || def.active.healMaxHpRatio || def.active.shieldMaxHpRatio) {
    gains.push({
      label: "\u4E3B\u52A8\u500D\u7387",
      before: getTreasureActiveMultiplier(a.level, a.refine),
      after: getTreasureActiveMultiplier(b.level, b.refine),
      percent: true
    });
  }
  return gains;
}
function forecastGrowth(s, kind, id, chosen = 0) {
  if (kind === "scroll") return null;
  const original = (kind === "deity" ? s.roster : s.treasures)[id];
  if (!original) return null;
  const { level } = original;
  const { reachable, cap, milestone } = range(s, kind, level);
  const target = Math.max(Math.min(cap, level + 1), Math.min(cap, Number.isSafeInteger(chosen) ? chosen : level + 1));
  let cost = 0;
  for (let i = level; i < target; i++) cost += growthCost(kind, i);
  const base = { kind, id, level, target, cap, reachable, milestone, cost, shortfall: Math.max(0, cost - s.gold) };
  const before = formationPower(s).total;
  if (level >= cap) return { ...base, party: { before, after: before }, title: "\u5706\u6EE1", major: false, rewards: [], gains: [] };
  const draft = { ...s, gold: cost };
  if (kind === "deity") draft.roster = { ...s.roster, [id]: { ...s.roster[id] } };
  else draft.treasures = { ...s.treasures, [id]: { ...s.treasures[id] } };
  if (!advanceGrowth(draft, kind, id, target - level)) return null;
  const rewards = [];
  if (kind === "deity") {
    const a = s.roster[id], b = draft.roster[id];
    if (b.realm > a.realm) rewards.push(REALM_NAMES[b.realm]);
    if (b.stars > a.stars) rewards.push(`${b.stars} \u661F`);
    if (b.skillLv > a.skillLv) rewards.push(`\u9053\u6CD5 ${b.skillLv} \u7EA7`);
  } else if (draft.treasures[id].refine > s.treasures[id].refine) {
    rewards.push(`${draft.treasures[id].refine} \u9636`);
  }
  if (target === cap) rewards.push("\u5706\u6EE1");
  const major = target >= milestone;
  const title = kind === "deity" ? major ? "\u7A81\u7834" : "\u4FEE\u884C" : major ? "\u8FDB\u9636" : "\u5F3A\u5316";
  const gains = (kind === "deity" ? deityGains(s.roster[id], draft.roster[id]) : treasureGains(s.treasures[id], draft.treasures[id])).filter((g) => g.before !== g.after);
  return { ...base, title, rewards, major, gains, party: { before, after: formationPower(draft).total } };
}

// scripts/v61_audit/fuzz_engine.ts
var FuzzRng = class {
  s;
  constructor(seed) {
    this.s = seed >>> 0;
  }
  next() {
    let t = this.s += 1831565813;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
  sample(arr, count2) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count2);
  }
};
var violations = [];
var violationCounts = /* @__PURE__ */ new Map();
function recordViolation(category, scenario, detail) {
  const key = `${category}::${detail.replace(/\d+/g, "#").slice(0, 120)}`;
  const n = (violationCounts.get(key) ?? 0) + 1;
  violationCounts.set(key, n);
  if (n <= 3) {
    violations.push({ category, scenario, detail });
  }
}
function makeOwnedHero(id, level, awakened) {
  const o = { id, level, stars: 1, realm: 0, skillLv: 1, ...awakened ? { awakened: true } : {} };
  applyGrowthRank(o);
  return o;
}
function makeOwnedRelic(id, level) {
  const t = { id, level, refine: 1 };
  applyGrowthRank(t);
  return t;
}
function makeSave(formation, treasures, scrolls, level, awakened, relicLevel = 1) {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of formation) {
    if (id && DEITIES[id]?.playable) s.roster[id] = makeOwnedHero(id, level, awakened);
  }
  s.formation = formation.slice(0, MAX_HEROES);
  while (s.formation.length < MAX_HEROES) s.formation.push(null);
  s.treasures = {};
  for (const tid of treasures) {
    if (tid && TREASURES[tid]) s.treasures[tid] = makeOwnedRelic(tid, relicLevel);
  }
  s.equippedTreasures = [
    treasures[0] ?? null,
    treasures[1] ?? null,
    treasures[2] ?? null,
    treasures[3] ?? null
  ];
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.deckScrolls = scrolls.slice(0, MAX_SCROLLS);
  return s;
}
function checkBattleInvariants(state, initialDeckSize, scenario, events) {
  const checkFinite = (val, label) => {
    if (typeof val !== "number" || !Number.isFinite(val)) {
      recordViolation("non_finite", scenario, `${label} = ${String(val)}`);
    }
  };
  checkFinite(state.round, "state.round");
  checkFinite(state.spirit, "state.spirit");
  checkFinite(state.maxSpirit, "state.maxSpirit");
  checkFinite(state.zhaoWealthStacks, "state.zhaoWealthStacks");
  if (state.enemyWealthStacks !== void 0) checkFinite(state.enemyWealthStacks, "state.enemyWealthStacks");
  if (state.cardDamage !== void 0) checkFinite(state.cardDamage, "state.cardDamage");
  if (state.cardHealing !== void 0) checkFinite(state.cardHealing, "state.cardHealing");
  if (state.cardShielding !== void 0) checkFinite(state.cardShielding, "state.cardShielding");
  if (state.round > ROUND_LIMIT) {
    recordViolation("round_limit", scenario, `round ${state.round} > ROUND_LIMIT ${ROUND_LIMIT}`);
  }
  if (state.spirit < 0) {
    recordViolation("negative_spirit", scenario, `spirit ${state.spirit} < 0`);
  }
  if (state.hand.length > 7) {
    recordViolation("hand_overflow", scenario, `hand.length ${state.hand.length} > 7`);
  }
  const allCards = [...state.hand, ...state.drawPile, ...state.discardPile, ...state.exhaustPile];
  if (allCards.length !== initialDeckSize) {
    recordViolation("deck_conservation", scenario, `card count ${allCards.length} !== initial ${initialDeckSize}`);
  }
  const uidSet = new Set(allCards.map((c) => c.uid));
  if (uidSet.size !== allCards.length) {
    recordViolation("duplicate_card_uid", scenario, `duplicate card uid in piles`);
  }
  for (const u of state.units) {
    checkFinite(u.hp, `${u.uid}.hp`);
    checkFinite(u.maxHp, `${u.uid}.maxHp`);
    checkFinite(u.atk, `${u.uid}.atk`);
    checkFinite(u.def, `${u.uid}.def`);
    checkFinite(u.spd, `${u.uid}.spd`);
    checkFinite(u.crit, `${u.uid}.crit`);
    checkFinite(u.critDmg, `${u.uid}.critDmg`);
    checkFinite(u.rage, `${u.uid}.rage`);
    checkFinite(u.statsDealt, `${u.uid}.statsDealt`);
    checkFinite(u.statsTaken, `${u.uid}.statsTaken`);
    checkFinite(u.statsHealed, `${u.uid}.statsHealed`);
    checkFinite(u.statsShielded, `${u.uid}.statsShielded`);
    if (u.statsGuarded !== void 0) checkFinite(u.statsGuarded, `${u.uid}.statsGuarded`);
    if (u.statsAssist !== void 0) checkFinite(u.statsAssist, `${u.uid}.statsAssist`);
    if (u.statsControl !== void 0) checkFinite(u.statsControl, `${u.uid}.statsControl`);
    if (u.hp < 0 || u.hp > u.maxHp) {
      recordViolation("hp_bounds", scenario, `${u.uid} hp=${u.hp} maxHp=${u.maxHp}`);
    }
    if (!Number.isInteger(u.hp)) {
      recordViolation("hp_non_integer", scenario, `${u.uid} hp=${u.hp}`);
    }
    if (u.rage < 0 || u.rage > 100) {
      recordViolation("rage_bounds", scenario, `${u.uid} rage=${u.rage}`);
    }
    if (u.alive && u.hp <= 0) {
      recordViolation("alive_zero_hp", scenario, `${u.uid} alive=true hp=${u.hp}`);
    }
    if (!u.alive && u.hp > 0) {
      recordViolation("dead_positive_hp", scenario, `${u.uid} alive=false hp=${u.hp}`);
    }
    if (!u.alive && u.exclusiveOverride !== null) {
      recordViolation("dead_exclusive_override", scenario, `${u.uid} dead with exclusiveOverride`);
    }
    if ((u.creationStacks ?? 0) < 0 || (u.creationStacks ?? 0) > CREATION_MAX) {
      recordViolation("creation_bounds", scenario, `${u.uid} creationStacks=${u.creationStacks}`);
    }
    const kindSeen = /* @__PURE__ */ new Set();
    for (const st of u.statuses) {
      checkFinite(st.turns, `${u.uid}.${st.kind}.turns`);
      checkFinite(st.stacks, `${u.uid}.${st.kind}.stacks`);
      checkFinite(st.value, `${u.uid}.${st.kind}.value`);
      if (kindSeen.has(st.kind)) {
        recordViolation("duplicate_status_kind", scenario, `${u.uid} duplicate status ${st.kind}`);
      }
      kindSeen.add(st.kind);
      if (st.turns < 0) {
        recordViolation("negative_status_turns", scenario, `${u.uid} ${st.kind} turns=${st.turns}`);
      }
      if (st.kind === "shield") {
        if (st.value < 0) recordViolation("negative_shield", scenario, `${u.uid} shield=${st.value}`);
        const cap = Math.round(u.maxHp * 0.48);
        if (st.value > cap) {
          recordViolation("shield_over_cap", scenario, `${u.uid} shield=${st.value} > cap=${cap}`);
        }
        if (st.shares) {
          const shareSum = st.shares.reduce((a, b) => a + b.amount, 0);
          if (shareSum !== st.value) {
            recordViolation("shield_shares_mismatch", scenario, `${u.uid} shield.value=${st.value} !== sharesSum=${shareSum} (shares=${JSON.stringify(st.shares)})`);
          }
          for (const sh of st.shares) {
            if (sh.amount < 0) recordViolation("negative_shield_share", scenario, `${u.uid} share=${sh.amount}`);
          }
        }
      }
      if (st.kind === "burn") {
        if (st.stacks > 3 || st.stacks < 1) {
          recordViolation("burn_stacks", scenario, `${u.uid} burn stacks=${st.stacks}`);
        }
        if (st.burnLayers && st.burnLayers.length !== st.stacks) {
          recordViolation("burn_layers_mismatch", scenario, `${u.uid} burn stacks=${st.stacks} !== layers=${st.burnLayers.length}`);
        }
      }
      if (st.kind === "sword_mark" && st.stacks > 3) {
        recordViolation("sword_mark_cap", scenario, `${u.uid} sword_mark stacks=${st.stacks}`);
      }
      if (st.kind === "duel" && st.stacks > 4) {
        recordViolation("duel_cap", scenario, `${u.uid} duel stacks=${st.stacks}`);
      }
      if (st.kind === "reserve" && st.stacks > 3) {
        recordViolation("reserve_cap", scenario, `${u.uid} reserve stacks=${st.stacks}`);
      }
      if (st.kind === "heartlink" && st.stacks > 3) {
        recordViolation("heartlink_cap", scenario, `${u.uid} heartlink stacks=${st.stacks}`);
      }
    }
  }
  for (const ev of events) {
    if (ev.type === "damage") {
      if (!Number.isFinite(ev.amount) || ev.amount < 0 || !Number.isFinite(ev.shieldAbsorbed) || ev.shieldAbsorbed < 0) {
        recordViolation("event_damage_invalid", scenario, `damage event invalid: ${JSON.stringify(ev)}`);
      }
      if (ev.hpAfter !== void 0 && ev.hpAfter < 0) {
        recordViolation("event_hpAfter_neg", scenario, `hpAfter=${ev.hpAfter}`);
      }
      if (ev.shieldAfter !== void 0 && ev.shieldAfter < 0) {
        recordViolation("event_shieldAfter_neg", scenario, `shieldAfter=${ev.shieldAfter}`);
      }
      if (ev.effective !== void 0 && (ev.effective < 0 || ev.effective > ev.amount)) {
        recordViolation("event_effective_invalid", scenario, `effective=${ev.effective} amount=${ev.amount}`);
      }
    } else if (ev.type === "heal" || ev.type === "shield") {
      if (!Number.isFinite(ev.amount) || ev.amount < 0) {
        recordViolation("event_heal_shield_invalid", scenario, `${ev.type} amount=${ev.amount}`);
      }
    }
  }
}
function runBattleWithInvariants(stage, save, seed, policy, scenario, checkPlannerMutation, rng2) {
  const { state, events: initEvents } = createBattleState(stage, save, seed);
  const initialDeckSize = state.hand.length + state.drawPile.length + state.discardPile.length + state.exhaustPile.length;
  const allEvents = [...initEvents];
  checkBattleInvariants(state, initialDeckSize, scenario + ":init", initEvents);
  let guard = 0;
  while (state.phase !== "finished" && guard < 35) {
    guard++;
    if (policy === "tactical") {
      let cardGuard = 0;
      while (cardGuard < 8 && state.phase === "player_planning") {
        let beforeJson = "";
        if (checkPlannerMutation) {
          beforeJson = JSON.stringify(state);
        }
        const plan = planAutoTurn(state);
        if (checkPlannerMutation) {
          const afterJson = JSON.stringify(state);
          if (beforeJson !== afterJson) {
            recordViolation("planner_mutated_state", scenario, `planAutoTurn mutated live state on round ${state.round}`);
          }
        }
        const uid = plan.sequence[0] ?? null;
        if (!uid) break;
        const prev = previewCardPlay(state, uid);
        const res = playCard(state, uid);
        if (prev.playable !== res.ok) {
          recordViolation("preview_play_mismatch", scenario, `preview.playable=${prev.playable} but playCard.ok=${res.ok} reason=${res.reason}`);
        }
        allEvents.push(...res.events);
        checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:c${cardGuard}`, res.events);
        cardGuard++;
      }
    } else if (policy === "aggressive") {
      if (!state.tuckUsedThisRound && state.hand.length > 0 && rng2.next() < 0.35) {
        const card = rng2.pick(state.hand);
        const tRes = tuckCard(state, card.uid);
        allEvents.push(...tRes.events);
        checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:tuck`, tRes.events);
      }
      let cardGuard = 0;
      while (cardGuard < 10 && state.phase === "player_planning") {
        let playedAny = false;
        for (const c of [...state.hand]) {
          const prev = previewCardPlay(state, c.uid);
          if (prev.playable) {
            const res = playCard(state, c.uid);
            if (!res.ok) {
              recordViolation("preview_play_mismatch", scenario, `aggressive preview.playable=true but playCard failed: ${res.reason}`);
            }
            allEvents.push(...res.events);
            checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:ag${cardGuard}`, res.events);
            playedAny = true;
            break;
          } else {
            const snap = JSON.stringify({ spirit: state.spirit, hand: state.hand.length });
            const res = playCard(state, c.uid);
            if (res.ok) {
              recordViolation("preview_play_mismatch", scenario, `preview.playable=false (${prev.reason}) but playCard succeeded!`);
            }
            if (JSON.stringify({ spirit: state.spirit, hand: state.hand.length }) !== snap) {
              recordViolation("failed_play_mutated", scenario, `failed playCard mutated state`);
            }
          }
        }
        if (!playedAny) break;
        cardGuard++;
      }
    }
    if (state.phase === "player_planning") {
      const roundEvents = executeArenaRound(state);
      allEvents.push(...roundEvents);
      checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:exec`, roundEvents);
    }
  }
  if (state.phase !== "finished" || !state.winner) {
    recordViolation("non_termination", scenario, `battle did not finish after ${guard} rounds, round=${state.round}`);
  }
  return {
    winner: state.winner || "enemy",
    rounds: state.round,
    eventsCount: allEvents.length,
    eventDigest: JSON.stringify(allEvents)
  };
}
var t0 = Date.now();
var rng = new FuzzRng(539362817);
var totalBattles = 0;
var determinismChecks = 0;
var plannerChecks = 0;
console.log("=== SUITE 1: EXTREME & RANDOMIZED COMBAT FUZZING ===");
{
  const emptySave = makeSave([null, null, null, null, null, null], [], [], 1, false);
  const r = runBattleWithInvariants(CAMPAIGN_STAGES[0], emptySave, 42, "tactical", "empty_formation_tactical", true, rng);
  totalBattles++;
  plannerChecks++;
  const r2 = runBattleWithInvariants(CAMPAIGN_STAGES[0], emptySave, 43, "aggressive", "empty_formation_aggressive", false, rng);
  totalBattles++;
  console.log(`Empty formation: tactical=${r.winner}(r${r.rounds}), aggressive=${r2.winner}(r${r2.rounds})`);
}
for (let i = 0; i < PLAYABLE_DEITY_IDS.length; i++) {
  const hero = PLAYABLE_DEITY_IDS[i];
  for (const [slot, lv, aw] of [[0, 1, false], [4, 50, true], [1, 30, true]]) {
    const form = [null, null, null, null, null, null];
    form[slot] = hero;
    const relics = rng.sample(ALL_TREASURE_IDS, rng.int(0, 4));
    const scrolls = rng.sample(ALL_SCROLL_IDS, rng.int(0, 4));
    const save = makeSave(form, relics, scrolls, lv, aw, rng.int(1, 20));
    const stage = i % 2 === 0 ? CAMPAIGN_STAGES[rng.int(0, CAMPAIGN_STAGES.length - 1)] : buildEndlessStage(rng.int(1, 40));
    runBattleWithInvariants(stage, save, 1e3 + totalBattles, i % 3 === 0 ? "tactical" : "aggressive", `solo_${hero}_s${slot}_lv${lv}_aw${aw}`, totalBattles < 100, rng);
    totalBattles++;
    if (totalBattles <= 100) plannerChecks++;
  }
}
for (let m = 0; m < 120; m++) {
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, 6);
  const lv = rng.int(1, 50);
  const aw = m % 2 === 0;
  const relics = rng.sample(ALL_TREASURE_IDS, rng.int(0, 4));
  const scrolls = rng.sample(ALL_SCROLL_IDS, rng.int(0, 4));
  const save = makeSave(heroes, relics, scrolls, lv, aw, rng.int(1, 20));
  const mirrorStage = {
    id: `endless-${rng.int(1, 60)}`,
    chapter: 6,
    stageNum: m + 1,
    name: `Mirror ${m}`,
    scene: "primordial_chaos",
    recommendedLv: lv,
    tacticalTip: "",
    enemyArrayId: m % 3 === 0 ? rng.pick(["array_bagua", "array_zhuxian", "array_liangyi", "array_wuxing", "array_jiuqu"]) : void 0,
    enemies: heroes.map((id, idx) => ({
      deityId: id,
      slot: idx,
      level: lv,
      isBoss: idx === 4 && m % 2 === 0,
      bossPhases: idx === 4 && m % 2 === 0 ? 2 : 1
    })),
    rewards: { gold: 100, jade: 10, firstClearJade: 10 }
  };
  runBattleWithInvariants(mirrorStage, save, 5e3 + m, m % 2 === 0 ? "tactical" : "aggressive", `mirror_${m}`, m < 40, rng);
  totalBattles++;
  if (m < 40) plannerChecks++;
}
for (const hero of PLAYABLE_DEITY_IDS) {
  const team = [hero, ...rng.sample(PLAYABLE_DEITY_IDS.filter((h) => h !== hero), 5)];
  const save = makeSave(team, rng.sample(ALL_TREASURE_IDS, 4), rng.sample(ALL_SCROLL_IDS, 4), 50, true, 20);
  runBattleWithInvariants(trialStage(hero), save, 7e3 + totalBattles, "tactical", `trial_${hero}`, true, rng);
  totalBattles++;
  plannerChecks++;
}
for (let floor = 1; floor <= 120; floor++) {
  const size = rng.int(1, 6);
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, size);
  const form = [null, null, null, null, null, null];
  const slots2 = rng.sample([0, 1, 2, 3, 4, 5], size);
  heroes.forEach((h, i) => form[slots2[i]] = h);
  const save = makeSave(form, rng.sample(ALL_TREASURE_IDS, rng.int(0, 4)), rng.sample(ALL_SCROLL_IDS, rng.int(0, 4)), rng.int(25, 50), rng.next() < 0.7, rng.int(1, 20));
  runBattleWithInvariants(buildEndlessStage(floor), save, 8e3 + floor, floor % 3 === 0 ? "tactical" : "aggressive", `endless_f${floor}`, floor <= 60, rng);
  totalBattles++;
  if (floor <= 60) plannerChecks++;
}
var RANDOM_BATTLES = 2850;
for (let i = 0; i < RANDOM_BATTLES; i++) {
  const size = rng.int(1, 6);
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, size);
  const form = [null, null, null, null, null, null];
  const slots2 = rng.sample([0, 1, 2, 3, 4, 5], size);
  heroes.forEach((h, idx) => form[slots2[idx]] = h);
  const relicCount = rng.int(0, 4);
  const relics = rng.sample(ALL_TREASURE_IDS, relicCount);
  const scrollCount = rng.int(0, 4);
  const scrolls = rng.sample(ALL_SCROLL_IDS, scrollCount);
  const lv = rng.int(1, 50);
  const aw = rng.next() < 0.5;
  const rLv = rng.int(1, 20);
  const save = makeSave(form, relics, scrolls, lv, aw, rLv);
  for (const h of heroes) {
    save.roster[h] = makeOwnedHero(h, rng.int(1, 50), rng.next() < 0.5);
  }
  const stage = i % 3 === 0 ? CAMPAIGN_STAGES[rng.int(0, CAMPAIGN_STAGES.length - 1)] : buildEndlessStage(rng.int(1, 120));
  const seed = 2e4 + i;
  const policy = i % 5 === 0 ? "tactical" : i % 5 === 4 ? "naive" : "aggressive";
  const checkMut = policy === "tactical" && plannerChecks < 500;
  if (checkMut) plannerChecks++;
  const res1 = runBattleWithInvariants(stage, save, seed, policy, `rand_${i}_${stage.id}_${policy}`, checkMut, rng);
  totalBattles++;
  if (determinismChecks < 200 && policy !== "aggressive") {
    const res2 = runBattleWithInvariants(stage, save, seed, policy, `rand_${i}_det`, false, rng);
    determinismChecks++;
    if (res1.eventDigest !== res2.eventDigest || res1.winner !== res2.winner || res1.rounds !== res2.rounds) {
      recordViolation("non_determinism", `rand_${i}`, `same seed ${seed} produced different event log!`);
    }
  }
}
console.log(`Suite 1 complete: ${totalBattles} battles, ${determinismChecks} determinism checks, ${plannerChecks} planner-immutability checks.`);
console.log("=== SUITE 2: SAVE / GROWTH / LOADOUT / POWER FUZZING ===");
var suite2Checks = 0;
var edgeSaves = [
  ["empty_obj", {}],
  ["v1_huge_resources", { version: 1, gold: 1e12, elixir: 5e3, spiritStone: 300, scroll: 100, essence: 999 }],
  ["v2_nan_fields", { version: 2, gold: NaN, jade: Infinity, endlessFloor: -5, pityEpic: -10, totalPulls: 1.7 }],
  ["v5_empty_slots_preserved", { version: 5, roster: { nezha: { id: "nezha", level: 5, stars: 1, realm: 0, skillLv: 1 } }, formation: [null, null, null, null, null, null], equippedTreasures: [null, null, null, null], deckScrolls: [], daoSource: 3 }],
  ["v5_boss_in_roster", { version: 5, roster: { boss_luohou: { id: "boss_luohou", level: 50, stars: 5, realm: 4, skillLv: 5 }, nezha: { id: "nezha", level: 999, stars: 99, realm: 99, skillLv: 99 } }, formation: ["boss_luohou", "nezha", "nezha", "unknown", null, null], daoSource: 0 }],
  ["v5_unknown_treasures_scrolls", { version: 5, treasures: { fake_relic: { id: "fake_relic", level: 5, refine: 2 }, fantian_yin: { id: "fantian_yin", level: -3, refine: 0 } }, equippedTreasures: ["fake_relic", "fantian_yin", "fantian_yin", null], unlockedScrolls: ["fake_scroll"], deckScrolls: ["fake_scroll", "art_spirit_breath"], daoSource: 0 }],
  ["v5_slotIndex_oob", { version: 5, slotIndex: 99, daoSource: 0 }],
  ["v5_slotIndex_nan", { version: 5, slotIndex: NaN, daoSource: 0 }],
  ["v4_retro_dao_source", { version: 4, clearedStages: ["4-3", "5-3", "endless-3", "endless-6", "endless-6"] }],
  ["v5_presets_malformed", { version: 5, daoSource: 0, presets: [null, {}, { id: "a b", name: "x".repeat(100), formation: ["nezha", "nezha"], treasures: ["fantian_yin"], deckScrolls: ["art_spirit_breath", "art_spirit_breath"] }, { id: "preset_2", name: "dup", formation: [] }, { id: "preset_2", name: "dup2", formation: [] }] }]
];
for (const [name, raw] of edgeSaves) {
  try {
    const m = migrateSaveSlot(raw);
    suite2Checks++;
    if (!Number.isFinite(m.gold) || m.gold < 0) recordViolation("save_migrate", name, `invalid gold=${m.gold}`);
    if (!Number.isFinite(m.jade) || m.jade < 0) recordViolation("save_migrate", name, `invalid jade=${m.jade}`);
    if (m.formation.length !== MAX_HEROES) recordViolation("save_migrate", name, `formation.length=${m.formation.length}`);
    if (m.equippedTreasures.length !== MAX_RELICS) recordViolation("save_migrate", name, `equippedTreasures.length=${m.equippedTreasures.length}`);
    if (![0, 1, 2].includes(m.slotIndex)) {
      recordViolation("save_slotIndex_unsanitized", name, `migrateSaveSlot preserved invalid slotIndex=${m.slotIndex}`);
    }
    if (name === "v5_empty_slots_preserved") {
      if (m.formation.some((x) => x !== null)) recordViolation("save_empty_formation_filled", name, `empty formation overwritten: ${m.formation}`);
      if (m.deckScrolls.length !== 0) recordViolation("save_empty_scrolls_filled", name, `empty deckScrolls overwritten: ${m.deckScrolls}`);
    }
    if (name === "v4_retro_dao_source" && m.daoSource !== 5) {
      recordViolation("save_dao_migration", name, `expected daoSource=5 got ${m.daoSource}`);
    }
    const fp = formationPower(m);
    if (!Number.isFinite(fp.total)) recordViolation("power_non_finite", name, `formationPower=${JSON.stringify(fp)}`);
    suggestFormation(m, CAMPAIGN_STAGES[0]);
  } catch (e) {
    recordViolation("save_migrate_throw", name, `threw: ${e?.message}`);
  }
}
{
  const s = createFreshSave(0);
  s.gold = 999999;
  for (const id of PLAYABLE_DEITY_IDS) s.roster[id] = makeOwnedHero(id, 1, false);
  for (const tid of ALL_TREASURE_IDS) s.treasures[tid] = makeOwnedRelic(tid, 1);
  for (const badCount of [0, -1, 1.5, NaN, Infinity, 51, 999999]) {
    if (advanceGrowth(s, "deity", "nezha", badCount)) {
      recordViolation("growth_bad_count", "advanceGrowth", `accepted badCount=${badCount}`);
    }
    suite2Checks++;
  }
  if (advanceGrowth(s, "deity", "boss_luohou", 1)) recordViolation("growth_boss", "advanceGrowth", "allowed growing boss");
  if (advanceGrowth(s, "deity", "__proto__", 1)) recordViolation("growth_proto", "advanceGrowth", "proto pollution");
  if (advanceGrowth(s, "treasure", "constructor", 1)) recordViolation("growth_proto", "advanceGrowth", "constructor pollution");
  const nanGoldSave = createFreshSave(0);
  nanGoldSave.gold = NaN;
  const nanQuote = forecastGrowth(nanGoldSave, "deity", "nezha", 10);
  if (nanQuote && (!Number.isFinite(nanQuote.shortfall) || nanQuote.reachable > nanQuote.level)) {
    recordViolation("growth_nan_gold", "forecastGrowth", `NaN gold produced reachable=${nanQuote.reachable}, shortfall=${nanQuote.shortfall}`);
  }
  suite2Checks++;
  for (const id of PLAYABLE_DEITY_IDS) {
    for (const aw of [false, true]) {
      let prevP = -1;
      for (let lv = 1; lv <= 50; lv++) {
        const o = makeOwnedHero(id, lv, aw);
        const p = deityPower(o);
        if (!Number.isFinite(p.total) || p.total < prevP) {
          recordViolation("power_non_monotonic", `deity_${id}_aw${aw}`, `lv${lv} power ${p.total} < prev ${prevP}`);
        }
        prevP = p.total;
        suite2Checks++;
      }
      const pUn = deityPower(makeOwnedHero(id, 50, false)).total;
      const pAw = deityPower(makeOwnedHero(id, 50, true)).total;
      if (pAw <= pUn) {
        recordViolation("awakened_power_not_higher", `deity_${id}`, `awakened ${pAw} <= unawakened ${pUn}`);
      }
    }
  }
  for (const tid of ALL_TREASURE_IDS) {
    let prevP = -1;
    for (let lv = 1; lv <= 20; lv++) {
      const t = makeOwnedRelic(tid, lv);
      const p = treasurePower(t);
      if (!Number.isFinite(p.total) || p.total < prevP) {
        recordViolation("power_non_monotonic", `treasure_${tid}`, `lv${lv} power ${p.total} < prev ${prevP}`);
      }
      prevP = p.total;
      suite2Checks++;
    }
  }
}
{
  const s = createFreshSave(0);
  for (const id of PLAYABLE_DEITY_IDS) s.roster[id] = makeOwnedHero(id, 10, false);
  for (const tid of ALL_TREASURE_IDS) s.treasures[tid] = makeOwnedRelic(tid, 5);
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  for (let i = 0; i < 200; i++) {
    const kind = rng.pick(["deity", "treasure", "scroll"]);
    const slot = rng.int(-1, 7);
    const pool = kind === "deity" ? PLAYABLE_DEITY_IDS : kind === "treasure" ? ALL_TREASURE_IDS : ALL_SCROLL_IDS;
    const id = rng.next() < 0.2 ? null : rng.pick(pool);
    const prop = propose(s, kind, slot, id);
    if (prop.ok) {
      applyLineup(s, prop.draft);
      const checkNoDup = (arr, label) => {
        const nonNull = arr.filter((x) => !!x);
        if (new Set(nonNull).size !== nonNull.length) {
          recordViolation("loadout_duplicate", label, `duplicates in ${JSON.stringify(arr)}`);
        }
      };
      checkNoDup(s.formation, "formation");
      checkNoDup(s.equippedTreasures, "equippedTreasures");
      checkNoDup(s.deckScrolls, "deckScrolls");
    }
    if (i % 15 === 0 && canUndoLineup(s)) undoLineup(s);
    suite2Checks++;
  }
}
{
  for (const rVal of [0, 0.99999999, 0.5]) {
    for (const tier of ["bronze", "epic", "primordial"]) {
      const res = rollPackCards(tier, 0, 0, /* @__PURE__ */ new Set(), () => rVal);
      if (res.pulls.some((p) => !DEITIES[p.deityId]?.playable)) {
        recordViolation("gacha_invalid_deity", `pack_${tier}_rng${rVal}`, JSON.stringify(res.pulls));
      }
      suite2Checks++;
    }
    for (const tier of ["postnatal", "innate", "chaos_vault"]) {
      const res = rollTreasurePack(tier, 0, 0, /* @__PURE__ */ new Set(), () => rVal);
      if (res.pulls.some((p) => !TREASURES[p.treasureId])) {
        recordViolation("gacha_invalid_treasure", `tpack_${tier}_rng${rVal}`, JSON.stringify(res.pulls));
      }
      suite2Checks++;
    }
  }
}
console.log(`Suite 2 complete: ${suite2Checks} checks.`);
console.log("=== SUITE 3: TARGETED BUG REPRO VERIFICATION ===");
{
  const save = makeSave(["zhu_bajie", "ao_bing", null, "sha_wujing", null, null], [], [], 20, true);
  const stage = {
    id: "endless-5",
    chapter: 6,
    stageNum: 5,
    name: "repro_shatter_else",
    scene: "east_sea",
    recommendedLv: 20,
    tacticalTip: "",
    enemies: [{ deityId: "niu_mowang", slot: 3, level: 25, atkMult: 2, hpMult: 3 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 101);
  const bajie = state.units.find((u) => u.deityId === "zhu_bajie");
  const aobing = state.units.find((u) => u.deityId === "ao_bing");
  const wujing = state.units.find((u) => u.deityId === "sha_wujing");
  const ox2 = state.units.find((u) => u.deityId === "niu_mowang");
  bajie.hp = Math.round(bajie.maxHp * 0.7);
  bajie.statuses = [{ id: "s1", kind: "shield", turns: 2, stacks: 1, value: 100, sourceId: wujing.uid, shares: [{ sourceId: wujing.uid, amount: 100 }] }];
  for (const u of [bajie, aobing, wujing]) u.statuses.push({ id: "st", kind: "stun", turns: 1, stacks: 1, value: 1, sourceId: ox2.uid });
  const evs = executeArenaRound(state);
  const oxShattered = evs.some((e) => e.type === "status" && e.targetUid === ox2.uid && e.label === "\u649E\u9635\u86EE\u529B");
  const wujingHealed = evs.some((e) => e.type === "status" && e.label === "\u6D41\u6C99\u6E21\u5384");
  const aobingCountered = evs.some((e) => e.type === "status" && e.targetUid === aobing.uid && e.label === AWAKENING_GIFTS.ao_bing.name);
  console.log(`REPRO 1 (niu_mowang shatter else-branch): oxShattered=${oxShattered}, wujingHealed=${wujingHealed}, aobingCountered=${aobingCountered}`);
}
{
  const save = makeSave(["pangu", "zhu_bajie", null, "baize", null, null], [], ["array_bagua"], 30, false);
  const stage = {
    id: "endless-5",
    chapter: 6,
    stageNum: 5,
    name: "repro_bagua_backlash",
    scene: "east_sea",
    recommendedLv: 30,
    tacticalTip: "",
    enemies: [{ deityId: "niu_mowang", slot: 3, level: 25, hpMult: 5, atkMult: 0.6 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 202);
  const baguaCard = state.hand.find((c) => c.sourceId === "array_bagua") ?? state.drawPile.find((c) => c.sourceId === "array_bagua");
  if (!state.hand.includes(baguaCard)) {
    state.drawPile = state.drawPile.filter((c) => c !== baguaCard);
    state.hand.push(baguaCard);
  }
  playCard(state, baguaCard.uid);
  const anchorUid = state.playerArray.anchorUid;
  const ox2 = state.units.find((u) => u.deityId === "niu_mowang");
  ox2.rage = 100;
  ox2.intent = {
    uid: ox2.uid,
    actionKind: "ultimate",
    skillName: DEITIES.niu_mowang.ultimate.name,
    desc: "",
    vfx: "xingtian_cleave",
    lockType: "lock_row",
    targetUids: [],
    targetSlots: [0, 1, 2],
    fallbackRule: "",
    isDanger: true
  };
  const evs = executeArenaRound(state);
  const brokenEv = evs.find((e) => e.type === "array_broken");
  const anchorAfterRound = state.units.find((u) => u.uid === anchorUid);
  const anchorStillStunnedInNextRound = !!getStatus(anchorAfterRound, "stun");
  const anyPlayerWeakSpotInNextRound = state.units.some((u) => u.team === "player" && !!getStatus(u, "weak_spot"));
  console.log(`REPRO 2 (enemy breaks player array_bagua): broken=${!!brokenEv}, anchorStillStunnedNextRound=${anchorStillStunnedInNextRound}, anyWeakSpotNextRound=${anyPlayerWeakSpotInNextRound}`);
}
{
  const save = makeSave(["yang_jian", "sun_wukong", null, "hou_yi", null, null], [], [], 40, false);
  const stage = buildEndlessStage(6);
  const { state } = createBattleState(stage, save, 303);
  const boss = state.units.find((u) => u.isBoss);
  const enemyNuwa = state.units.find((u) => u.team === "enemy" && u.deityId === "nuwa");
  const hl = getStatus(boss, "heartlink");
  if (hl) hl.stacks = 3;
  else boss.statuses.push({ id: "hl", kind: "heartlink", turns: 1, stacks: 3, value: 0.06, sourceId: enemyNuwa.uid });
  boss.hp = Math.round(boss.maxHp * 0.36);
  const evs = executeArenaRound(state);
  const nuwaRescueHeal = evs.find((e) => e.type === "heal" && e.sourceUid === enemyNuwa.uid && e.targetUid === boss.uid);
  const mendCap = Math.round(enemyNuwa.atk * 0.78);
  console.log(`REPRO 3 (enemy Nuwa heartlink rescue uncapped on Boss): bossMaxHp=${boss.maxHp}, enemyNuwaAtk=${enemyNuwa.atk}, mendCap=${mendCap}, actualRescueHeal=${nuwaRescueHeal?.amount ?? 0}`);
}
{
  const save = makeSave(["zhu_bajie", null, null, "baize", "yunxiao", null], [], ["guard_qimen"], 25, false);
  const stage = {
    id: "endless-5",
    chapter: 6,
    stageNum: 5,
    name: "repro_qimen_random",
    scene: "east_sea",
    recommendedLv: 25,
    tacticalTip: "",
    enemies: [{ deityId: "zhao_gongming", slot: 3, level: 25, hpMult: 5, atkMult: 1 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 404);
  const qimenCard = state.hand.find((c) => c.sourceId === "guard_qimen") ?? state.drawPile.find((c) => c.sourceId === "guard_qimen");
  if (!state.hand.includes(qimenCard)) {
    state.drawPile = state.drawPile.filter((c) => c !== qimenCard);
    state.hand.push(qimenCard);
  }
  playCard(state, qimenCard.uid);
  const zhao = state.units.find((u) => u.deityId === "zhao_gongming");
  zhao.rage = 100;
  zhao.intent = {
    uid: zhao.uid,
    actionKind: "ultimate",
    skillName: DEITIES.zhao_gongming.ultimate.name,
    desc: "",
    vfx: "zhao_pearls",
    lockType: "scatter",
    targetUids: [],
    targetSlots: [0, 3, 4],
    fallbackRule: "",
    isDanger: true
  };
  const evs = executeArenaRound(state);
  const gTrig = evs.find((e) => e.type === "guardian_triggered");
  const zhaoDmgHits = evs.filter((e) => e.type === "damage" && e.sourceUid === zhao.uid && !e.isCounter && !e.isReaction);
  console.log(`REPRO 4 (guard_qimen on random_enemies zhao_ult): triggered=${!!gTrig}, zhaoHitCount=${zhaoDmgHits.length} (expected 4 if not intercepted), amounts=${zhaoDmgHits.map((e) => e.amount)}`);
}
{
  const save = makeSave(["xingtian", null, null, null, null, null], [], ["guard_tishen"], 50, true);
  const stage = {
    id: "1-1",
    chapter: 1,
    stageNum: 1,
    name: "repro_xingtian_intercept",
    scene: "east_sea",
    recommendedLv: 50,
    tacticalTip: "",
    enemies: [{ deityId: "boss_luohou", slot: 4, level: 50, hpMult: 5, atkMult: 8, isBoss: true }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 505);
  const xt = state.units.find((u) => u.deityId === "xingtian");
  xt.statuses.push({ id: "u1", kind: "undying", turns: 2, stacks: 1, value: 1, sourceId: xt.uid });
  xt.statuses.push({ id: "s1", kind: "stun", turns: 1, stacks: 1, value: 1, sourceId: "e_0_boss_luohou" });
  const evs = executeArenaRound(state);
  const saved = evs.some((e) => e.type === "death_intercept" && e.targetUid === xt.uid);
  const xtGiftTriggered = evs.some((e) => e.type === "status" && e.targetUid === xt.uid && e.label === AWAKENING_GIFTS.xingtian.name);
  console.log(`REPRO 5 (awakened xingtian saved by undying to 24% HP): saved=${saved}, hpAfter=${xt.hp}/${xt.maxHp} (${Math.round(xt.hp * 100 / xt.maxHp)}%), giftTriggered=${xtGiftTriggered}, passiveUsed=${xt.passiveUsed}`);
}
{
  const save = makeSave(["leizhenzi", null, null, null, null, null], [], [], 50, true);
  const stage = {
    id: "1-1",
    chapter: 1,
    stageNum: 1,
    name: "repro_leizhenzi_kill",
    scene: "east_sea",
    recommendedLv: 50,
    tacticalTip: "",
    enemies: [
      { deityId: "enemy_yaksha", slot: 3, level: 1, hpMult: 0.1, atkMult: 0.1 },
      { deityId: "enemy_yaksha", slot: 5, level: 50, hpMult: 5, atkMult: 0.1 }
    ],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 606);
  const e0 = state.units.find((u) => u.uid === "e_0_enemy_yaksha");
  const e1 = state.units.find((u) => u.uid === "e_1_enemy_yaksha");
  e0.statuses.push({ id: "sh", kind: "shock", turns: 2, stacks: 1, value: 0.2, sourceId: "p_0_leizhenzi" });
  const evs = executeArenaRound(state);
  const e0Died = !e0.alive;
  const chainedToE1 = evs.some((e) => e.type === "damage" && e.targetUid === e1.uid && e.bonusLabel === "\u4F20\u5BFC");
  console.log(`REPRO 6 (leizhenzi kills shocked enemy): e0Died=${e0Died}, chainedToE1=${chainedToE1}`);
}
{
  const save = makeSave([null, null, null, "baize", "yunxiao", "hou_yi"], [], [], 20, false);
  const stage = {
    id: "2-1",
    chapter: 2,
    stageNum: 1,
    name: "repro_enemy_row_empty_front",
    scene: "flame_mountain",
    recommendedLv: 20,
    tacticalTip: "",
    enemies: [{ deityId: "enemy_fire_demon", slot: 3, level: 20 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 }
  };
  const { state } = createBattleState(stage, save, 707);
  const fd = state.units.find((u) => u.deityId === "enemy_fire_demon");
  fd.rage = 100;
  executeArenaRound(state);
  console.log(`REPRO 7 (enemy_row with empty player front row): round=${state.round}, intent=${JSON.stringify(fd.intent ? { actionKind: fd.intent.actionKind, lockType: fd.intent.lockType, targetSlots: fd.intent.targetSlots, targetUids: fd.intent.targetUids } : null)}`);
}
{
  const store2 = /* @__PURE__ */ new Map();
  globalThis.localStorage = {
    getItem: (k) => store2.get(k) ?? null,
    setItem: (k, v) => {
      store2.set(k, v);
    },
    removeItem: (k) => {
      store2.delete(k);
    }
  };
  const unsaved = createFreshSave(2);
  const ok = deleteSlot(2, unsaved);
  console.log(`REPRO 8 (deleteSlot on unsaved fresh save): ok=${ok} (expected true if null===null, fails because null!==undefined)`);
}
{
  for (const id of PLAYABLE_DEITY_IDS) {
    if (!ASCENSIONS[id]) recordViolation("missing_ascension", id, "missing ASCENSIONS entry");
    if (!AWAKENING_GIFTS[id]) recordViolation("missing_gift", id, "missing AWAKENING_GIFTS entry");
    const d = DEITIES[id];
    for (const sk of [d.basic, d.ultimate, d.exclusive.skill]) {
      for (let slv = 1; slv <= 5; slv++) {
        const desc = getSkillDescription(sk, slv);
        if (/\{\w+\}/.test(desc)) recordViolation("unexpanded_template", `${id}.${sk.id}`, desc);
      }
    }
  }
}
console.log("\n=== SUMMARY ===");
console.log(`Elapsed: ${Date.now() - t0}ms`);
console.log(`Total battles fuzzed: ${totalBattles}`);
console.log(`Total distinct violation classes: ${violationCounts.size}`);
if (violations.length > 0) {
  console.log("VIOLATIONS FOUND:");
  for (const v of violations) {
    console.log(`  [${v.category}] (${v.scenario}): ${v.detail}`);
  }
  console.log("Counts by class:");
  for (const [k, c] of violationCounts.entries()) {
    console.log(`  ${c}x  ${k}`);
  }
} else {
  console.log("ZERO INVARIANT VIOLATIONS!");
}
