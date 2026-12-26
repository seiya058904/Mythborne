// src/data/ascendantSkills.ts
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
      desc: "\u6BCF\u8F6E\u5F00\u59CB\uFF0C\u7ED9\u540C\u5217\u7684\u53E6\u4E00\u540D\u961F\u53CB\u65BD\u52A0\u6556\u4E19\u6C14\u8840\u4E0A\u965012%\u7684\u62A4\u76FE\uFF082\u8F6E\uFF09\u5E76\u53E0\u52A01\u5C42\u84C4\u52BF\uFF08\u4E0B\u6B21\u7EDD\u6280/\u4E13\u5C5E\u5A01\u529B+8%\uFF09\u3002\u540C\u5217\u65E0\u4EBA\u5219\u62A4\u4F4F\u81EA\u5DF1\u3002"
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
      desc: "\u5510\u50E7\u5728\u9635\u65F6\uFF0C\u6BCF\u8F6E\u81EA\u52A8\u4E3A\u9996\u540D\u56E0\u7729\u6655\u6216\u5C01\u6CD5\u53D7\u963B\u7684\u961F\u53CB\u89E3\u9664\u63A7\u5236\uFF0C\u5E76\u53E0\u52A01\u5C42\u84C4\u52BF\uFF08\u4E0B\u6B21\u7EDD\u6280/\u4E13\u5C5E\u5A01\u529B+8%\uFF0C\u53EF\u5BF9\u81EA\u5DF1\u751F\u6548\uFF09\u3002"
    },
    basic: {
      id: "tang_sanzang_basic",
      name: "\u7D2B\u91D1\u94B5\xB7\u7518\u9732",
      kind: "basic",
      target: "lowest_ally",
      desc: "\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u6062\u590D\u5510\u50E7\u653B\u51FB\u529B{healRatio}\u7684\u6C14\u8840\uFF0C\u56DE\u590D12\u70B9\u6012\u6C14\uFF0C\u5E76\u4F7F\u5176\u66B4\u51FB\u7387\u63D0\u9AD812%\uFF0C\u6301\u7EED2\u8F6E\u3002",
      rageGain: 38,
      rageCost: 0,
      power: 0,
      vfx: "guanyin_dew",
      propId: "prop_golden_bowl",
      healRatio: 1.24,
      rageGrant: 12,
      allyStatuses: [{ kind: "crit_up", turns: 2, value: 0.12 }]
    },
    ultimate: {
      id: "tang_sanzang_ult",
      name: "\u5927\u4E58\u5FC3\u7ECF\xB7\u6E21\u5384",
      kind: "ultimate",
      target: "all_allies",
      desc: "\u7ECF\u6587\u62A4\u4F51\u5168\u961F\uFF0C\u4EE5\u5510\u50E7\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u5E76\u4E3A\u5168\u961F\u5404\u53E0\u52A01\u5C42\u84C4\u52BF\u3002\u6B64\u540E2\u8F6E\uFF0C\u6BCF\u8F6E\u672B\u6062\u590D\u5404\u81EA\u6C14\u8840\u4E0A\u9650\u768412%\u3002",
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
      subtitle: "\u7D27\u7B8D\u5492 \xB7 \u5C01\u6CD5\u7834\u7EFD",
      skill: {
        id: "tang_sanzang_ex",
        name: "\u7D27\u7B8D\u5492\xB7\u5B9A\u5FC3",
        kind: "exclusive",
        target: "any_enemy",
        desc: "\u7D27\u7B8D\u6536\u675F\u5355\u4F53\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u524A\u51CF35\u70B9\u6012\u6C14\u3002\u5C01\u6CD5\u3001\u964D\u4F4E\u76EE\u680718%\u653B\u51FB\u5E76\u65BD\u52A022%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002",
        rageGain: 0,
        rageCost: 0,
        power: 1.86,
        vfx: "golden_bell",
        propId: "prop_golden_bowl",
        rageDrain: 35,
        statuses: [
          { kind: "seal", value: 1, turns: 2 },
          { kind: "atk_down", value: 0.18, turns: 2 },
          { kind: "weak_spot", value: 0.22, turns: 2 }
        ]
      }
    }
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
var DEITY_PATH_INFO = {
  martial: { name: "\u6B66\u9053\u7CFB", short: "\u6B66", color: "#F59E42", desc: "\u8089\u8EAB\u5175\u5668\u3001\u8FD1\u6218\u7834\u9635\u3001\u66B4\u51FB\u683C\u6321\u4E0E\u8FDE\u73AF\u8FFD\u51FB" },
  immortal: { name: "\u4ED9\u6CD5\u7CFB", short: "\u4ED9", color: "#8A6CFF", desc: "\u795E\u901A\u672F\u6CD5\u3001\u5143\u7D20\u8FDE\u643A\u3001\u80FD\u91CF\u7206\u53D1\u4E0E\u7FA4\u4F53\u6CD5\u653B" },
  mystic: { name: "\u7384\u9053\u7CFB", short: "\u7384", color: "#45D0A8", desc: "\u9020\u5316\u5B88\u62A4\u3001\u6CBB\u7597\u51C0\u5316\u3001\u9635\u6CD5\u63A8\u6F14\u4E0E\u56E2\u961F\u8C03\u5EA6" }
};
var FACTION_INFO = {
  primordial: {
    name: "\u6D2A\u8352\u53E4\u795E",
    color: "#F5C453",
    tier1Need: 2,
    tier1Desc: "\u5F00\u573A\u5168\u961F\u83B714%\u6700\u5927\u6C14\u8840\u62A4\u76FE",
    tier2Need: 4,
    tier2Desc: "\u6301\u76FE\u65F6\u76F4\u63A5\u4F24\u5BB3+22%\uFF0C\u8F6E\u672B\u6062\u590D6%\u6C14\u8840"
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
    tier2Desc: "\u666E\u653B\u9644\u52A016%\u7834\u7532\uFF082\u8F6E\uFF09\uFF0C\u76EE\u6807\u6BCF\u79CD\u51CF\u76CA\u589E\u4F24\u5347\u81F311%\uFF08\u4E0A\u965044%\uFF09"
  },
  west: {
    name: "\u897F\u6E38\u53D6\u7ECF",
    color: "#FF7043",
    tier1Need: 2,
    tier1Desc: "\u524D\u6392\u53D7\u51FB\u6263\u8840\u65F6\u5168\u961F\u56DE\u590D8\u70B9\u6012\u6C14(\u6BCF\u8F6E\u96502\u6B21)",
    tier2Need: 3,
    tier2Desc: "\u5168\u961F\u7EDD\u6280\u4E0E\u4E13\u5C5E\u6280\u4F24\u5BB3+24%\uFF0C\u6BCF\u8F6E\u672B\u5168\u961F\u5404\u51C0\u53161\u4E2A\u51CF\u76CA"
  }
};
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
      desc: "\u5F00\u573A\u83B7\u5F97\u6C14\u8840\u4E0A\u965024%\u62A4\u76FE\u3002\u6301\u76FE\u671F\u95F4\u51CF\u4F2418%\uFF0C\u5E76\u62B5\u6321\u9996\u6B21\u7729\u6655\u6216\u5C01\u6CD5\u3002\u4F4D\u4E8E\u524D\u6392\u4E14\u6301\u76FE\u65F6\uFF0C\u6BCF\u8F6E\u66FF\u540C\u5217\u540E\u6392\u627F\u53D71\u6B21\u5355\u4F53\u62DB\u5F0F\uFF0C\u5E76\u4E3A\u5176\u53E0\u52A01\u5C42\u84C4\u52BF\uFF08\u4E0B\u6B21\u7EDD\u6280/\u4E13\u5C5E\u5A01\u529B+8%\uFF09\u3002",
      key: "pangu_bastion"
    },
    basic: {
      id: "pangu_basic",
      name: "\u88C2\u77F3\u91CD\u5288",
      desc: "\u91CD\u5288\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\u3002\u81EA\u8EAB\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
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
        desc: "\u6A2A\u65A9\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3\u63D0\u9AD880%\uFF0C\u7834\u9635\u5E76\u4F7F\u76EE\u6807\u9632\u5FA1\u964D\u4F4E25%\u3002\u81EA\u8EAB\u5632\u8BBD\u5E76\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
    baseStats: { hp: 1330, atk: 294, def: 87, spd: 124, crit: 0.3, critDmg: 2.01 },
    passive: {
      name: "\u4E03\u5341\u4E8C\u53D8",
      desc: "\u6BCF\u68D2\u7559\u4E0B\u6597\u75D5\uFF0C\u6301\u7EED2\u8F6E\u3002\u6BCF\u5C42\u4F7F\u609F\u7A7A\u5BF9\u8BE5\u654C\u7684\u540E\u7EED\u76F4\u51FB\u589E\u4F2410%\u5E76\u65E0\u89C65%\u9632\u5FA1\uFF0C\u6700\u591A4\u5C42\u3002\u6BCF\u573A\u9996\u6B21\u81F4\u547D\u4F24\u89E6\u53D1\u6BEB\u6BDB\u66FF\u8EAB\uFF0C\u6062\u590D38%\u6C14\u8840\u548C35\u70B9\u6012\u6C14\u3002",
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
      desc: "\u8FDE\u51FB\u524D\u63923\u6B21\uFF0C\u5171\u9020\u6210{power}\u706B\u4F24\uFF0C\u7834\u76FE\u4F24\u5BB3+70%\uFF0C75%\u6982\u7387\u7729\u66551\u8F6E\u3002\u82E5\u5F53\u524D\u6C14\u8840\u9AD8\u4E8E\u4E0A\u965010%\uFF0C\u5219\u71C3\u801710%\u6C14\u8840\u4E0A\u9650\u4F7F\u4E09\u68D2\u589E\u4F2416%\u3002",
      kind: "ultimate",
      target: "front_enemy",
      rageGain: 0,
      rageCost: 100,
      power: 3.15,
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
        desc: "\u5206\u8EAB\u6A2A\u626B\u4E00\u5217\uFF08\u89E6\u53D1\u8FC7\u6BEB\u6BDB\u66FF\u8EAB\u540E\u6539\u88AD\u5168\u4F53\uFF09\uFF0C\u6BCF\u540D\u76EE\u6807\u53D7\u4E24\u51FB\u5171{power}\u706B\u4F24\uFF1B\u5BF9\u6C14\u8840\u4F4E\u4E8E45%\u7684\u76EE\u6807\u589E\u4F2438%\u3002\u65BD\u52A0\u707C\u70E7\uFF0C\u81EA\u8EAB\u66B4\u51FB\u7387+22%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
        desc: "\u4F18\u5148\u6A2A\u626B\u707C\u70E7\u5C42\u6570\u66F4\u591A\u7684\u4E00\u6392\uFF0C\u4E24\u51FB\u5171\u9020\u6210{power}\u706B\u4F24\uFF0C\u76EE\u6807\u6BCF\u5C42\u707C\u70E7\u989D\u5916\u589E\u4F2418%\uFF0C\u7834\u76FE\u4F24\u5BB3+60%\u5E76\u7834\u9635\u3002\u65BD\u52A0\u707C\u70E7\u3001\u81EA\u8EAB\u52A0\u901F20%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u5929\u773C\u8D2F\u7A7F\u540E\u6392\uFF0C\u65E0\u89C6\u62A4\u76FE\u9020\u6210{power}\u96F7\u4F24\u3002\u76EE\u6807\u6C14\u8840\u4F4E\u4E8E40%\u65F6\u589E\u4F2438%\u3002\u9A71\u65632\u4E2A\u589E\u76CA\u5E76\u65BD\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
        desc: "\u54EE\u5929\u72AC\u7A81\u88AD\u540E\u6392\uFF0C\u4E24\u51FB\u5171{power}\u96F7\u4F24\u3002\u76EE\u6807\u6C14\u8840\u4F4E\u4E8E45%\u65F6\u589E\u4F2438%\u3002\u65BD\u52A028%\u7834\u7EFD\u548C\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002\u51FB\u6740\u65F6\u4E0B\u8F6E\u591A\u5F971\u70B9\u7075\u529B\u3002",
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
      desc: "\u6BCF\u635F\u593110%\u6C14\u8840\uFF0C\u653B\u51FB+6%\u3002\u53D7\u51FB\u670945%\u6982\u7387\u4EE578%\u653B\u51FB\u529B\u53CD\u51FB\u5E76\u7834\u753218%\uFF082\u8F6E\uFF09\uFF0C\u534A\u8840\u53CA\u4EE5\u4E0B\u5FC5\u53CD\uFF0C\u6BCF\u8F6E\u96501\u6B21\u3002",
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
      desc: "\u72C2\u65A7\u88C2\u5730\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u6309\u5B9E\u9645\u6263\u8840\u91CF\u768430%\u5438\u8840\u3002\u81EA\u8EAB\u83B7\u5F972\u8F6E\u4E0D\u5C48\uFF0C\u62B5\u63211\u6B21\u81F4\u547D\u4F24\u5E76\u6062\u590D24%\u6C14\u8840\u3002",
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
        desc: "\u6218\u543C\u9707\u88C2\u4E00\u5217\uFF0C\u9020\u6210{power}\u571F\u4F24\u5E76\u7834\u9635\u3002\u81EA\u8EAB\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u300135%\u8346\u68D8\u53CD\u4F24\u548C22%\u653B\u51FB\u52A0\u6210\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
    baseStats: { hp: 1580, atk: 238, def: 81, spd: 126, crit: 0.3, critDmg: 1.94 },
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
      desc: "\u4E09\u7BAD\u7A7F\u900F\u4E00\u5217\uFF0C\u5171\u9020\u6210{power}\u91D1\u4F24\u3002\u76EE\u6807\u6C14\u8840\u4F4E\u4E8E45%\u65F6\u589E\u4F2438%\u3002",
      kind: "ultimate",
      target: "enemy_col",
      rageGain: 0,
      rageCost: 100,
      power: 2.8,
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
        desc: "\u7A7F\u76FE\u72D9\u51FB\u540E\u6392\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u8005\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002\u76EE\u6807\u7834\u753224%\uFF0C\u81EA\u8EAB\u66B4\u51FB\u7387+25%\uFF0C\u6301\u7EED2\u8F6E\u3002",
        kind: "exclusive",
        target: "back_enemy",
        rageGain: 0,
        rageCost: 0,
        power: 2.48,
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
      desc: "\u5728\u524D\u6392\u53D7\u51FB\u65F6\uFF0C\u4EE535%\u653B\u51FB\u529B\u53CD\u51FB\u653B\u51FB\u8005\uFF0C\u65BD\u52A018%\u7834\u7532\uFF082\u8F6E\uFF09\u5E76\u56DE\u590D6\u70B9\u6012\u6C14\uFF0C\u6BCF\u8F6E\u81F3\u591A2\u6B21\u3002",
      key: "bajie_counter"
    },
    basic: {
      id: "bajie_basic",
      name: "\u9489\u8019\u62A4\u8EAB",
      desc: "\u592F\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u81EA\u8EAB\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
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
      desc: "\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u571F\u4F24\u5E76\u7834\u753220%\uFF082\u8F6E\uFF09\uFF0C\u4E3A\u540C\u5217\u540E\u6392\u961F\u53CB\u53E0\u52A01\u5C42\u84C4\u52BF\u3002\u6062\u590D\u81EA\u8EAB\u6C14\u8840\u4E0A\u9650\u7684{selfHealMaxHpRatio}\uFF0C\u5E76\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u548C2\u8F6E\u5632\u8BBD\u3002",
      kind: "ultimate",
      target: "enemy_row",
      rageGain: 0,
      rageCost: 100,
      power: 1.85,
      selfHealMaxHpRatio: 0.22,
      selfShieldMaxHpRatio: 0.22,
      vfx: "bajie_taunt",
      statuses: [
        { kind: "taunt", turns: 2, value: 1, onSelf: true },
        { kind: "def_down", turns: 2, value: 0.2 }
      ]
    },
    exclusive: {
      cost: 1,
      subtitle: "1\u8D39\u94C1\u58C1\xB7\u5632\u8BBD\u56DE\u8840",
      skill: {
        id: "bajie_ex",
        name: "\u5929\u84EC\u91D1\u8EAB\xB7\u56FA\u82E5\u91D1\u6C64",
        desc: "\u5148\u4E3A\u540C\u5217\u961F\u53CB\u51C0\u5316\u81F3\u591A2\u4E2A\u51CF\u76CA\uFF08\u6BCF\u51C0\u53161\u4E2A\uFF0C\u81EA\u8EAB\u56DE\u601215\u70B9\uFF09\u3002\u518D\u91CD\u51FB\u524D\u6392\u9020\u6210{power}\u571F\u4F24\u5E76\u964D\u653B20%\uFF0C\u81EA\u8EAB\u6062\u590D\u6C14\u8840\u4E0A\u9650{selfHealMaxHpRatio}\u3001\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{selfShieldMaxHpRatio}\u7684\u62A4\u76FE\u3001\u5632\u8BBD\u4E0E20%\u51CF\u4F24\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u7389\u5982\u610F\u70B9\u5C04\u5355\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u9644\u52A0\u611F\u7535\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u4E3B\u76EE\u6807\u53D7{power}\u96F7\u4F24\u3001\u5176\u4F59\u654C\u4EBA\u53D7{secondaryPower}\u96F7\u4F24\uFF08\u4F18\u5148\u9501\u5B9A\u9635\u773C\u3001\u9996\u9886\u6216\u653B\u51FB\u6700\u9AD8\u8005\uFF09\u3002\u5168\u4F53\u65BD\u52A0\u611F\u75352\u8F6E\uFF0C\u5404\u9A71\u6563\u81F3\u591A3\u4E2A\u589E\u76CA\u3002",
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
      desc: "\u5DF1\u65B9\u706B\u7CFB\u62DB\u5F0F\u547D\u4E2D\u5DF2\u67093\u5C42\u707C\u70E7\u7684\u654C\u4EBA\u65F6\uFF0C\u5F15\u71C3\u540C\u5217\u53E6\u4E00\u654C\u4EBA2\u8F6E\uFF08\u6BCF\u5217\u6BCF\u8F6E\u96501\u6B21\uFF09\u3002\u6BCF\u8F6E\u672B\u6709\u654C\u4EBA\u53D7\u5230\u707C\u70E7\u4F24\u5BB3\u65F6\uFF0C\u7EA2\u5B69\u513F\u81EA\u8EAB\u56DE\u590D6\u70B9\u6012\u6C14\uFF08\u6BCF\u8F6E\u81F3\u591A2\u6B21\uFF09\u3002",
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
      desc: "\u6BCF\u6B21\u653B\u51FB\u4F7F\u76EE\u6807\u51CF\u901F15%\uFF0C\u6301\u7EED2\u8F6E\u3002\u65BD\u653E\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u524D\uFF0C\u5148\u7184\u706D\u5168\u961F\u707C\u70E7\uFF0C\u6BCF\u7184\u706D1\u540D\u961F\u53CB\u4FBF\u4EE4\u5176\u5BF9\u4F4D\u654C\u4EBA\u707C\u70E72\u8F6E\u3002",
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
      desc: "\u6BCF\u6B21\u7528\u6280\u80FD\u524A\u51CF\u654C\u65B9\u6012\u6C14\u65F6\uFF0C\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u65BD\u52A0\u5176\u6C14\u8840\u4E0A\u96508%\u7684\u62A4\u76FE\u3002",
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
        desc: "\u75BE\u96F7\u8F70\u51FB\u4E00\u6392\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u5BF9\u5DF2\u6709\u611F\u7535\u7684\u654C\u4EBA\u589E\u4F2430%\u3002\u65BD\u52A0\u611F\u7535\uFF0C\u5168\u961F\u52A0\u901F16%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u5F00\u5929\u73E0\u51FB\u6253\u5355\u4F53\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u65BD\u52A0\u6F6E\u6E7F\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u3010\u9020\u5316\u3011\u6BCF\u8F6E\u521D\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u6062\u590D10%\u6C14\u8840\u3001\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u53E0\u52A01\u5C42\u9020\u5316\uFF08\u6700\u591A5\u5C42\uFF09\uFF1A\u6301\u6709\u5373\u51CF\u76F4\u4F248%\uFF0C\u6EE13\u5C42\u8F6E\u672B\u56DE\u88406%\uFF0C\u6EE15\u5C42\u53EF\u8017\u5C3D\u5168\u90E8\u5C42\u6570\u514D\u6B7B\u5E76\u56DE30%\u6C14\u8840\u3002\n\u3010\u8865\u5929\u5951\u3011\u81EA\u52A8\u4E0E\u5DF1\u65B9\u6838\u5FC3\u8F93\u51FA\u7ED3\u5951\uFF0C\u6BCF\u8F6E\u53E0\u52A01\u5C42\uFF08\u6700\u591A3\u5C42\uFF0C\u6BCF\u5C42\u76F4\u4F24+9%\uFF09\uFF1B\u6EE1\u5C42\u53D7\u51FB\u5B58\u6D3B\u4E14\u6C14\u8840\u226435%\u65F6\uFF0C\u6D88\u80172\u5C42\u4E3A\u5176\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u6062\u590D18%\u6C14\u8840\u3002\u5973\u5A32\u79BB\u573A\u5219\u65AD\u5951\u3002",
      key: "nuwa_nurture"
    },
    basic: {
      id: "nuwa_basic",
      name: "\u9020\u5316\u7075\u5149",
      desc: "\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u9020\u5316+1\u3002",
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
      desc: "\u5168\u961F\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u3001\u9020\u5316+1\uFF0C\u5E76\u589E\u653B15%\uFF082\u8F6E\uFF09\u30022\u8F6E\u5185\u83B7\u5F97\u4E0D\u5C48\uFF0C\u62B5\u63211\u6B21\u81F4\u547D\u4F24\u5E76\u6062\u590D24%\u6C14\u8840\u3002",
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
      allyStatuses: [
        { kind: "undying", turns: 2, value: 1 },
        { kind: "atk_up", turns: 2, value: 0.15 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u8865\u5929\u9020\u5316\xB7\u8D77\u6B7B\u56DE\u751F",
      skill: {
        id: "nuwa_ex",
        name: "\u70BC\u77F3\u8865\u5929\xB7\u5A32\u7687\u8D50\u751F",
        desc: "\u590D\u6D3B1\u540D\u961F\u53CB\u81F345%\u6C14\u8840\u5E76\u89E3\u5C01\u5176\u4E13\u5C5E\u724C\u3002\u5168\u961F\u83B7\u653B\u51FB\u529B{healRatio}\u7684\u6CBB\u7597\u3001\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\u3001\u9020\u5316+1\uFF0C\u51CF\u4F2418%\u4E14\u6BCF\u8F6E\u518D\u751F10%\u6C14\u8840\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u514D\u75AB\u5C01\u6CD5\u3002\u6BCF\u8F6E\u9996\u5F20\u6253\u51FA\u7684\u795E\u901A\u724C\u6216\u7075\u5B9D\u724C\uFF0C\u5176\u76F4\u63A5\u4F24\u5BB3\u3001\u6CBB\u7597\u3001\u62A4\u76FE\u53CA\u795E\u901A\u56DE\u6012\u6548\u679C\u63D0\u9AD815%\u3002\u6BCF\u8F6E\u9996\u6B21\u4F9D\u6B21\u6253\u51FA\u795E\u901A\u4E0E\u7075\u5B9D\u54041\u5F20\u65F6\u89E6\u53D1\u70BC\u4E39\uFF1A\u5148\u795E\u901A\u540E\u7075\u5B9D\u5219\u5168\u961F\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u5148\u7075\u5B9D\u540E\u795E\u901A\u5219\u5168\u961F\u56DE\u590D12\u70B9\u6012\u6C14\uFF1B\u6210\u4E39\u65F6\u5168\u961F\u989D\u5916\u589E\u653B12%\uFF082\u8F6E\uFF09\u3002",
      key: "laojun_dao"
    },
    basic: {
      id: "laojun_basic",
      name: "\u592A\u6E05\u62C2\u5C18",
      desc: "\u592A\u6781\u6E05\u6C14\u626B\u51FB\u524D\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\u3002\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u56DE\u590D10\u70B9\u6012\u6C14\u3002",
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
      desc: "\u6BCF\u8F6E\u521D\u4E3A1\u540D\u654C\u4EBA\u65BD\u52A024%\u7834\u7EFD2\u8F6E\uFF08\u4F18\u5148\u654C\u65B9\u9635\u773C\uFF09\u3002\u5DF1\u65B9\u5B58\u5728\u4E3B\u9635\u65F6\uFF0C\u5168\u961F\u66B4\u51FB\u7387+12%\uFF0C\u9635\u773C\u51CF\u4F2415%\uFF1B\u6BCF\u8F6E\u9996\u6B21\u51FB\u7834\u654C\u9635\u65F6\uFF0C\u5DF1\u65B9\u4E3B\u9635\u6301\u7EED+1\u8F6E\u3002",
      key: "fuxi_bagua"
    },
    basic: {
      id: "fuxi_basic",
      name: "\u7FB2\u7687\u7434\u97F3",
      desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u516B\u5366\u96F7\u97F3\u51FB\u6253\u5355\u4F53\uFF0C\u9020\u6210{power}\u96F7\u4F24\uFF0C\u65BD\u52A025%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
        desc: "\u82E5\u6709\u81F3\u5C112\u5C42\u8D22\u6C14\uFF0C\u5148\u6D88\u80172\u5C42\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u4E14\u65E0\u4E0D\u5C48\u7684\u961F\u53CB\u8D4B\u4E882\u8F6E\u4E0D\u5C48\u3002\u7A7F\u900F\u524D\u6392\u6253\u51FB\u5355\u4F53\uFF0C\u9020\u6210{power}\u6C34\u4F24\u3001\u7729\u66551\u8F6E\u5E76\u7A83\u53D6\u81F3\u591A35\u70B9\u6012\u6C14\uFF1B\u5168\u961F\u83B7\u5F97\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\u5E76\u589E\u653B18%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u81EA\u8EAB\u6CBB\u7597\u6EA2\u51FA\u8D85\u8FC712\u70B9\u65F6\uFF0C\u5C06\u6EA2\u51FA\u91CF\u768465%\u8F6C\u4E3A\u62A4\u76FE\u5E76\u4E3A\u8BE5\u961F\u53CB\u53E0\u52A01\u5C42\u84C4\u52BF\uFF08\u6BCF\u5C06\u6BCF\u65BD\u653E\u96501\u6B21\uFF09\u3002\u6210\u529F\u51C0\u5316\u65F6\u4E3A\u76EE\u6807\u56DE\u590D12\u70B9\u6012\u6C14\u3002",
      key: "guanyin_mercy"
    },
    basic: {
      id: "guanyin_basic",
      name: "\u6768\u67F3\u62C2\u5C18\u9732",
      desc: "\u4F18\u5148\u6CBB\u7597\u53D7\u63A7\u8005\uFF0C\u518D\u6309\u6C14\u8840\u6BD4\u4F8B\u4ECE\u4F4E\u5230\u9AD8\u90091\u4EBA\u3002\u6309\u653B\u51FB\u529B{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\uFF0C\u4F18\u5148\u89E3\u63A7\u3002",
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
      desc: "\u7518\u9732\u904D\u6D12\u5168\u961F\uFF0C\u4EE5\u6148\u822A\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\uFF0C\u51C0\u53163\u4E2A\u51CF\u76CA\u3002\u5168\u961F\u589E\u653B15%\u3001\u51CF\u4F2418%\uFF0C\u6BCF\u8F6E\u518D\u751F10%\u6C14\u8840\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
        { kind: "def_up", turns: 2, value: 0.18 },
        { kind: "atk_up", turns: 2, value: 0.15 }
      ]
    },
    exclusive: {
      cost: 2,
      subtitle: "\u7518\u9732\u590D\u6D3B\xB7\u51C0\u4E16\u91D1\u5149",
      skill: {
        id: "guanyin_ex",
        name: "\u6768\u679D\u7518\u9732\xB7\u67AF\u6728\u9022\u6625",
        desc: "\u590D\u6D3B1\u540D\u961F\u53CB\u81F350%\u6C14\u8840\u5E76\u89E3\u5C01\u5176\u4E13\u5C5E\u724C\u3002\u4EE5\u6148\u822A\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u5168\u961F\uFF0C\u51C0\u53163\u4E2A\u51CF\u76CA\uFF0C\u56DE\u590D18\u70B9\u6012\u6C14\uFF0C\u51CF\u4F2420%\u6301\u7EED2\u8F6E\u3002",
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
      desc: "\u5168\u961F\u901F\u5EA6+8%\u3002\u6BCF\u6253\u51FA1\u5F20\u4E13\u5C5E\u724C\uFF0C\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u56DE\u590D8\u70B9\u6012\u6C14\uFF1B\u6BCF\u8F6E\u9996\u5F20\u4E13\u5C5E\u724C\u989D\u5916\u4E3A\u51FA\u62DB\u8005\u53E0\u52A01\u5C42\u84C4\u52BF\uFF08\u672C\u6B21\u4E13\u5C5E\u5A01\u529B+8%\uFF09\u3002",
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
      desc: "\u8F6E\u521D\u51C0\u5316\u81EA\u8EAB1\u4E2A\u51CF\u76CA\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u96508%\u7684\u62A4\u76FE\u3002\u6BCF\u8F6E\u9996\u6B21\u6709\u53D7\u4F24\u53CB\u519B\u906D\u62DB\u5F0F\u7834\u76FE\u5E76\u5B58\u6D3B\u65F6\uFF0C\u4E3A\u5176\u6062\u590D\u5DF2\u635F\u6C14\u8840\u768422%\uFF0C\u53E0\u52A01\u5C42\u84C4\u52BF\u5E76\u589E\u653B15%\uFF082\u8F6E\uFF09\u3002",
      key: "wujing_calm"
    },
    basic: {
      id: "wujing_basic",
      name: "\u964D\u5996\u6756\u62A4",
      desc: "\u6325\u6756\u51FB\u6253\u524D\u6392\uFF0C\u9020\u6210{power}\u6C34\u4F24\uFF0C\u65BD\u52A02\u8F6E\u6F6E\u6E7F\u3002\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u65BD\u52A0\u76F8\u5F53\u4E8E\u6C99\u609F\u51C0\u653B\u51FB\u529B{shieldRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002",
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
      desc: "\u62DB\u5F0F\u63ED\u793A\u7834\u7EFD\uFF0C\u666E\u653B\u4F7F\u76EE\u6807\u6240\u53D7\u76F4\u4F24+26%\uFF0C\u7EDD\u6280\u4E0E\u4E13\u5C5E\u6280+28%\u3002\u5DF1\u65B9\u62DB\u5F0F\u547D\u4E2D\u540E\uFF0C\u82E5\u76EE\u6807\u67093\u79CD\u4EE5\u4E0A\u51CF\u76CA\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u6BCF\u654C\u6BCF\u8F6E1\u6B21\u3002",
      key: "baize_wisdom"
    },
    basic: {
      id: "baize_basic",
      name: "\u745E\u5149\u6D1E\u5BDF",
      desc: "\u7075\u5149\u7167\u5C04\u524D\u6392\uFF0C\u9020\u6210{power}\u6728\u4F24\uFF0C\u65BD\u52A026%\u7834\u7EFD2\u8F6E\u3002\u4EE5\u767D\u6CFD\u653B\u51FB\u529B\u7684{healRatio}\u6CBB\u7597\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u3002",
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
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3001\u6C38\u4E45\u589E\u653B15%\u53CA3\u8F6E18%\u589E\u653B\u3002\u5B9A\u6D77\u9547\u9B42\u5370\u53EF\u524A\u5F31\u5176\u7EDD\u6280\u5E76\u65BD\u52A0\u7834\u7532\u3002",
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
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3001\u6C38\u4E45\u589E\u653B15%\u53CA3\u8F6E18%\u589E\u653B\u3002\u7EDD\u6280\u9501\u5B9A\u4E00\u5217\u3002",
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
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3001\u6C38\u4E45\u589E\u653B15%\u53CA3\u8F6E18%\u589E\u653B\u3002\u73B2\u73D1\u5854\u4F18\u5148\u9501\u5B9A\u9762\u677F\u653B\u51FB\u6700\u9AD8\u7684\u795E\u5C06\u3002",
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
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3001\u6C38\u4E45\u589E\u653B15%\u53CA3\u8F6E18%\u589E\u653B\uFF1B\u82E5\u5DF1\u65B9\u65E0\u4E3B\u9635\uFF0C\u5C55\u5F00\u4E5D\u9704\u5929\u96F7\u715E\u9635\uFF08\u540C\u8BDB\u4ED9\u5251\u9635\u89C4\u5219\uFF09\u3002",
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
      desc: "\u534A\u8840\u8FDB\u5165\u7B2C\u4E8C\u9636\u6BB5\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3001\u6C38\u4E45\u589E\u653B15%\u53CA3\u8F6E18%\u589E\u653B\uFF1B\u82E5\u5DF1\u65B9\u65E0\u4E3B\u9635\uFF0C\u5C55\u5F00\u592A\u53E4\u6DF7\u6C8C\u9B54\u9635\uFF08\u540C\u4E5D\u66F2\u9EC4\u6CB3\u9635\u89C4\u5219\uFF09\u3002",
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
    passive: { name: "\u6D77\u5352\u608D\u52C7", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "yak_b",
      name: "\u5206\u6C34\u53C9\u523A",
      desc: "\u7A81\u523A\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210100%\u6C34\u4F24\u3002",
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
      desc: "\u91CD\u51FB\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210155%\u6C34\u4F24\u5E76\u65BD\u52A0\u6F6E\u6E7F2\u8F6E\u3002",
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
    passive: { name: "\u708E\u8EAF", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "fd_b",
      name: "\u70BD\u5203\u6A2A\u780D",
      desc: "\u65A9\u51FB\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210104%\u706B\u4F24\u5E76\u65BD\u52A0\u707C\u70E72\u8F6E\u3002",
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
      desc: "\u6A2A\u65A9\u524D\u6392\u6574\u884C\uFF0C\u9020\u6210165%\u706B\u4F24\u5E76\u65BD\u52A0\u707C\u70E72\u8F6E\u3002",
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
    passive: { name: "\u91D1\u7532\u62A4\u8EAB", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "sg_b",
      name: "\u91D1\u6208\u76FE\u51FB",
      desc: "\u51FB\u6253\u524D\u6392\u5355\u4F53\uFF0C\u9020\u621096%\u91D1\u4F24\uFF0C\u81EA\u8EAB\u83B7\u5F97\u6C14\u8840\u4E0A\u96508%\u7684\u62A4\u76FE\uFF082\u8F6E\uFF09\u3002",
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
      desc: "\u9707\u51FB\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210145%\u91D1\u4F24\uFF0C\u81EA\u8EAB\u83B7\u5F97\u6C14\u8840\u4E0A\u965020%\u7684\u62A4\u76FE\u5E76\u5632\u8BBD2\u8F6E\u3002",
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
    passive: { name: "\u5A9A\u9AA8\u7075\u9999", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "fox_b",
      name: "\u9752\u4E18\u7075\u7597",
      desc: "\u4E3A\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u53CB\u65B9\u6062\u590D\u81EA\u8EAB\u653B\u51FB\u529B115%\u7684\u6C14\u8840\u3002",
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
      desc: "\u4E3A\u5DF1\u65B9\u5168\u4F53\u6062\u590D\u81EA\u8EAB\u653B\u51FB\u529B130%\u7684\u6C14\u8840\uFF0C\u5E76\u589E\u653B15%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
      skill: { id: "fox_ex", name: "\u72D0\u7597", desc: "\u56DE\u590D\u6C14\u8840\u3002", kind: "exclusive", target: "lowest_ally", rageGain: 0, rageCost: 0, power: 0, healRatio: 1.2, vfx: "nuwa_stones" }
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
    passive: { name: "\u96F7\u9F13\u8F70\u9E23", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "tw_b",
      name: "\u96F7\u9525\u7A7F\u88AD",
      desc: "\u7A7F\u900F\u524D\u6392\uFF0C\u653B\u51FB\u654C\u65B9\u540E\u6392\u5355\u4F53\uFF0C\u9020\u6210102%\u96F7\u4F24\u5E76\u65BD\u52A0\u611F\u75352\u8F6E\u3002",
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
      desc: "\u96F7\u9F13\u9F50\u9707\u6253\u51FB\u5168\u4F53\uFF0C\u9020\u6210160%\u96F7\u4F24\u5E76\u65BD\u52A0\u611F\u75352\u8F6E\u3002",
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
    passive: { name: "\u6DF7\u6C8C\u5916\u58F3", desc: "\u5E38\u89C4\u5B88\u519B\uFF0C\u65E0\u989D\u5916\u88AB\u52A8\u6548\u679C\u3002", key: "none" },
    basic: {
      id: "cf_b",
      name: "\u865A\u7A7A\u51DD\u89C6",
      desc: "\u5C04\u7EBF\u51FB\u6253\u524D\u6392\u5355\u4F53\uFF0C\u9020\u6210105%\u571F\u4F24\u5E76\u65BD\u52A018%\u7834\u75322\u8F6E\u3002",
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
      desc: "\u7A7F\u900F\u524D\u6392\u51B2\u51FB\u6574\u5217\uFF0C\u9020\u6210175%\u571F\u4F24\u5E76\u524A\u51CF18\u70B9\u6012\u6C14\u3002",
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
var STAGE_COMPANIONS = {
  "1-1": "sun_wukong",
  "1-3": "ao_bing",
  "2-3": "niu_mowang",
  "3-3": "tang_sanzang",
  "4-3": "wen_zhong"
};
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
    "\u6148\u822A\u9053\u4EBA\u4F1A\u5C06\u6EA2\u51FA\u6CBB\u7597\u8F6C\u4E3A\u62A4\u76FE\u3002\u96C6\u4E2D\u706B\u529B\u9010\u4E2A\u51FB\u7834\uFF0C\u907F\u514D\u5E73\u644A\u4F24\u5BB3\u3002",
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
  const slots = mirror ? [5, 2, 3, 0, 1] : [3, 0, 5, 2, 1];
  let note = tip;
  const followers = wings.map((initial, i) => {
    let id = initial;
    if (id === incarnations[boss]) {
      const replacement = substitutes[id];
      id = [replacement, "enemy_chaos_fiend", "enemy_thunder_warden", "enemy_sky_guard"].find((v) => !wings.includes(v));
      if (note.includes(DEITIES[initial].name)) note = "\u9996\u9886\u4EB2\u81EA\u9886\u9635\u3002\u7559\u610F\u540C\u5217\u8FFD\u51FB\uFF0C\u5148\u7834\u9635\u518D\u96C6\u706B\u540E\u6392\u3002";
    }
    const def = DEITIES[id], slot = slots[i];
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
    tacticalTip: "\u524D\u6392\u62A4\u4F4F\u540E\u6392\uFF0C\u8FD1\u6218\u4F18\u5148\u6253\u540C\u5217\u3002\u53EF\u70B9\u53F3\u4FA7\u654C\u519B\u9884\u770B\u62DB\u5F0F\uFF1B\u5F00\u6218\u9ED8\u8BA4\u667A\u80FD\u51FA\u724C\uFF0C\u5207\u4E3A\u624B\u52A8\u540E\u5411\u4E0A\u62D6\u724C\u65BD\u653E\u3002",
    bossMechanicSummary: "\u4E1C\u6D77\u591C\u53C9\u4E13\u6CE8\u653B\u51FB\u524D\u6392\u540C\u5217\u76EE\u6807\uFF0C\u9002\u5408\u6F14\u7EC3\u524D\u6392\u4FDD\u62A4\u4E0E\u6C34\u96F7\u611F\u7535\u53CD\u5E94\u3002",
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
    bossMechanicSummary: "\u540E\u6392\u9752\u4E18\u5996\u72D0\u62E5\u6709\u9AD8\u9891\u7FA4\u7597\uFF0C\u4F18\u5148\u4EE5\u7A7F\u6392\u62DB\u5F0F\u51FB\u7834\u540E\u6392\u3002",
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
    bossMechanicSummary: "\u6556\u4E19\u534A\u8840\u65F6\u83B7\u5F97\u6C34\u76FE\u5E76\u63D0\u9AD8\u653B\u51FB\uFF0C\u7EDD\u6280\u5E2D\u5377\u5168\u961F\u3002\u5B9A\u6D77\u9547\u9B42\u5370\u53EF\u524A\u5F31\u5176\u7EDD\u6280\u5E76\u65BD\u52A0\u7834\u7532\u3002",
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
    bossMechanicSummary: "\u8D64\u7130\u5996\u5C06\u653B\u51FB\u9644\u5E26\u707C\u70E7\u6301\u7EED\u4F24\uFF0C\u540E\u6392\u5996\u72D0\u6301\u7EED\u56DE\u590D\u3002\u5584\u7528\u6C34\u7CFB\u514B\u706B\u4E0E\u51C0\u5316\u5E94\u5BF9\u3002",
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
    bossMechanicSummary: "\u654C\u540E\u6392\u96F7\u90E8\u795E\u536B\u7A7F\u900F\u524D\u6392\u9501\u5B9A\u540E\u6392\u683C\u4F4D\uFF0C\u5584\u7528\u524D\u6392\u62A4\u76FE\u4E0E\u6362\u4F4D\u62A4\u822A\u3002",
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
    bossMechanicSummary: "\u725B\u9B54\u738B\u7EDD\u6280\u9501\u5B9A\u4EBA\u6570\u6700\u591A\u7684\u4E00\u5217\uFF0C\u534A\u8840\u65F6\u72C2\u66B4\u52A0\u76FE\u3002\u5206\u6563\u7AD9\u4F4D\u5E76\u5584\u7528\u6362\u4F4D\u4E0E\u62A4\u6CD5\u5316\u89E3\u3002",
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
    bossMechanicSummary: "\u53CC\u91D1\u7532\u536B\u524D\u6392\u5632\u8BBD\u62A4\u76FE\uFF0C\u96F7\u90E8\u795E\u536B\u7A7F\u88AD\u540E\u6392\u3002\u4EE5\u771F\u706B\u7194\u7532\u6216\u7A7F\u6392\u6280\u80FD\u7834\u9632\u3002",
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
    tacticalTip: "\u540C\u9053\u9014\u7075\u5B9D\u53EF\u5927\u5E45\u5F3A\u5316\u5BF9\u5E94\u795E\u5C06\uFF0C\u88C5\u6EE14\u4EF6\u6210\u9635\u8FD8\u80FD\u5728\u8FDE\u51FA\u4E13\u5C5E\u724C\u65F6\u8FD4\u8FD8\u7075\u529B\uFF1B\u4E09\u7CFB\u9F50\u5907\uFF081-1-1 / 2-1-1\uFF09\u53EF\u89E6\u53D1\u4E09\u624D\u5171\u9E23\uFF0C\u9996\u8F6E\u9996\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD81\u70B9\u7075\u529B\u3002",
    bossMechanicSummary: "\u53CC\u96F7\u536B\u540E\u6392\u7A7F\u88AD\u53E0\u52A0\u611F\u7535\uFF0C\u914D\u9752\u4E18\u5996\u72D0\u7EED\u822A\uFF0C\u5B9C\u4F18\u5148\u901F\u7834\u540E\u6392\u3002",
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
    bossMechanicSummary: "\u674E\u9756\u5F00\u573A\u5E03\u4E0B\u516B\u5366\u7384\u7532\u9635\uFF0C\u534A\u8840\u65F6\u83B7\u76FE\u589E\u653B\uFF0C\u7EDD\u6280\u9501\u5B9A\u9AD8\u653B\u5C01\u6CD5\u3002\u5148\u7834\u654C\u9635\u518D\u96C6\u4E2D\u7A81\u7834\u3002",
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
    bossMechanicSummary: "\u6DF7\u6C8C\u9B54\u7075\u7EB5\u5217\u524A\u6012\u7834\u7532\uFF0C\u914D\u53CC\u96F7\u536B\u9AD8\u9891\u611F\u7535\u3002\u6CE8\u610F\u524D\u6392\u627F\u4F24\u4E0E\u5168\u961F\u51C0\u5316\u3002",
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
    bossMechanicSummary: "\u53CC\u9752\u4E18\u5996\u72D0\u9AD8\u9891\u7EED\u822A\u62A4\u6301\u96F7\u90E8\u795E\u536B\uFF0C\u4F18\u5148\u7A7F\u6392\u96C6\u706B\u65AD\u7597\u3002",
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
    tacticalTip: "\u95FB\u4EF2\u534A\u8840\u65F6\u4F1A\u5C55\u5F00\u4E5D\u9704\u5929\u96F7\u715E\u9635\u3002\u7559\u4F4F\u54EA\u5412\u3001\u901A\u5929\u3001\u76D8\u53E4\u7B49\u7834\u9635\u4E13\u5C5E\u724C\uFF0C\u6216\u7834\u9635\u7384\u5149\u9525\u3001\u756A\u5929\u5370\uFF0C\u5F85\u9635\u6210\u540E\u4E00\u4E3E\u51FB\u7834\u3002",
    bossMechanicSummary: "\u95FB\u4EF2\u534A\u8840\u65F6\u83B7\u76FE\u589E\u653B\u5E76\u5C55\u5F00\u5929\u96F7\u715E\u9635\u3002\u7528\u91D1\u5149\u62A4\u4F53\u7B26\u6216\u5B9A\u6D77\u9547\u9B42\u5370\u53CD\u5236\u5168\u5C4F\u843D\u96F7\u3002",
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
    tacticalTip: "\u9B54\u7956\u524D\u54E8\u4E94\u519B\u9F50\u53D1\u3002\u51FA\u9635\u524D\u68C0\u67E5\u524D\u540E\u6392\u7AD9\u4F4D\u3001\u7075\u5B9D\u5171\u9E23\u3001\u79D8\u5377\u642D\u914D\u4E0E\u795E\u5C06\u4FEE\u884C\u7B49\u7EA7\u3002",
    bossMechanicSummary: "\u9B54\u7956\u4E94\u519B\u524D\u54E8\u9F50\u53D1\uFF0C\u517C\u5177\u524D\u6392\u76FE\u5632\u3001\u7EB5\u5217\u524A\u6012\u4E0E\u540E\u6392\u7FA4\u7597\u7A7F\u88AD\u3002",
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
    bossMechanicSummary: "\u7F57\u777A\u534A\u8840\u65F6\u83B7\u76FE\u589E\u653B\u5E76\u5C55\u5F00\u592A\u53E4\u6DF7\u6C8C\u9B54\u9635\uFF0C\u7EDD\u6280\u65BD\u52A0\u5168\u4F53\u7834\u7532\u4E0E\u707C\u70E7\u3002",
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

// src/data/packs.ts
function duplicateGrowth(shards, essence = 0) {
  return shards * 5 + essence;
}
var POOL_BY_RARITY = { 0: [], 1: [], 2: [], 3: [], 4: [] };
for (const id of SUMMON_DEITY_IDS) {
  POOL_BY_RARITY[DEITIES[id].rarity].push(id);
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
        desc: `\u7384\u9053\u4F18\u5148\u62C5\u4EFB\u9635\u773C\u3002\u5168\u961F\u51CF\u4F24${pct(14, 35)}${enemy ? "" : "\uFF0C\u81EA\u4E0B\u8F6E\u5F00\u59CB\u53E0\u76FE"}\u3002\u9635\u773C\u51CF\u4F24${pct(22, 35)}\uFF0C\u8F6E\u672B\u56DE\u590D12%\u6C14\u8840\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5168\u961F\u51CF\u4F24${pct(14, 35)}\u3002` + (enemy ? "" : `\u81EA\u4E0B\u8F6E\u8D77\u6BCF\u8F6E\u5F00\u59CB\u65F6\u83B7\u5F97\u5404\u81EA\u6C14\u8840\u4E0A\u9650${pct(10)}\u7684\u62A4\u76FE\u3002`),
        anchorBonusDesc: `\u51CF\u4F24\u5347\u81F3${pct(22, 35)}\uFF0C\u8F6E\u672B\u56DE\u590D12%\u6C14\u8840\u3002`,
        backlashDesc: "\u6E05\u7A7A\u672C\u65B9\u62A4\u76FE\uFF0C\u5168\u961F\u653B\u51FB\u964D\u4F4E18%\uFF0C\u6301\u7EED2\u8F6E\u3002"
      };
    case "wuxing_creation_array":
      return {
        duration,
        desc: `\u4EE5\u9762\u677F\u653B\u51FB\u6700\u9AD8\u8005\u4E3A\u9635\u773C\u3002\u5168\u961F\u589E\u653B${pct(8)}\uFF0C\u4E94\u884C\u53CD\u5E94\u589E\u5E45${pct(45)}\uFF0C\u89E6\u53D1\u65F6\u5168\u961F\u56DE\u6012\u3002\u9635\u773C\u52A0\u6210\u7FFB\u500D\u3002\u6301\u7EED${duration}\u8F6E\u3002`,
        teamBonusDesc: `\u5168\u961F\u653B\u51FB\u63D0\u9AD8${pct(8)}\uFF0C\u4E94\u884C\u53CD\u5E94\u589E\u5E45${pct(45)}\u3002\u6BCF\u6B21\u89E6\u53D1\u65F6\uFF0C\u5168\u961F\u56DE\u590D8\u70B9\u6012\u6C14\u3002`,
        anchorBonusDesc: `\u653B\u51FB\u52A0\u6210\u5347\u81F3${pct(16)}\uFF0C\u4E94\u884C\u53CD\u5E94\u589E\u5E45\u5347\u81F3${pct(90)}\uFF0C\u6BCF\u6B21\u884C\u52A8\u989D\u5916\u56DE\u590D15\u70B9\u6012\u6C14\u3002`,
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
      const effectDesc = `\u5168\u961F\u5404\u83B7\u6C14\u8840\u4E0A\u9650${pct(22)}\u7684\u62A4\u76FE\uFF0C\u53CD\u9707\u65BD\u6CD5\u8005\uFF0C\u9020\u6210\u5176\u9762\u677F\u653B\u51FB\u529B${pct(55)}\u7684\u771F\u5B9E\u4F24\u5BB3\u3002` + (boost ? "\u5168\u961F\u5404\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u56DE\u590D10\u70B9\u6012\u6C14\u3002" : "");
      return {
        triggerDesc,
        effectDesc,
        desc: triggerDesc + effectDesc,
        shortTag: "\u654C\u7FA4\u653B\u89E6\u53D1 \xB7 \u91D1\u5149\u62A4\u76FE\u53CD\u9707",
        bossFallbackDesc: "\u5BF9\u9996\u9886\u540C\u6837\u751F\u6548\u3002"
      };
    }
    case "ding_hai_counter": {
      const triggerDesc = "\u654C\u65B9\u65BD\u653E\u7EDD\u6280\u65F6\u89E6\u53D1\u3002";
      const effectDesc = "\u6253\u65AD\u666E\u901A\u654C\u4EBA\u7684\u672C\u6B21\u7EDD\u6280\uFF0C\u5DF2\u6D88\u8017\u7684\u6012\u6C14\u4E0D\u8FD4\u8FD8\u3002" + (boost ? "\u6253\u65AD\u6210\u529F\u65F6\uFF0C\u5168\u961F\u5404\u51C0\u53161\u4E2A\u51CF\u76CA\u5E76\u56DE\u590D12\u70B9\u6012\u6C14\u3002" : "");
      const bossFallbackDesc = `\u9996\u9886\u514D\u75AB\u6253\u65AD\uFF0C\u6539\u4E3A\u964D\u4F4E\u672C\u6B21\u7EDD\u6280\u76F4\u63A5\u4F24\u5BB3${pct(38, 55)}\uFF0C\u4F7F\u5176\u9632\u5FA1\u964D\u4F4E25%\uFF0C\u6301\u7EED2\u8F6E\u3002`;
      return {
        triggerDesc,
        effectDesc,
        bossFallbackDesc,
        desc: triggerDesc + effectDesc + bossFallbackDesc,
        shortTag: "\u6253\u65AD\u7EDD\u6280 \xB7 \u524A\u5F31\u9996\u9886"
      };
    }
    case "qimen_intercept": {
      const triggerDesc = "\u654C\u65B9\u5355\u4F53\u653B\u51FB\u7784\u51C6\u540E\u6392\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u5F53\u524D\u6C14\u8840\u6700\u9AD8\u7684\u524D\u6392\u795E\u5C06\u627F\u53D7\u653B\u51FB\uFF0C\u672C\u6B21\u51CF\u4F2425%\uFF0C\u5E76\u4EE5\u81EA\u8EAB${pct(85)}\u653B\u51FB\u529B\u53CD\u51FB\u3002` + (boost ? "\u82E5\u654C\u4EBA\u4ECD\u53EF\u884C\u52A8\uFF0C\u5168\u961F\u5404\u56DE\u590D10\u70B9\u6012\u6C14\u3002" : "");
      const bossFallbackDesc = `\u5BF9\u9996\u9886\u540C\u6837\u751F\u6548\u3002\u524D\u6392\u65E0\u4EBA\u65F6\uFF0C\u540E\u6392\u5404\u83B7\u6C14\u8840\u4E0A\u9650${pct(28)}\u7684\u62A4\u76FE\u3002`;
      return {
        triggerDesc,
        effectDesc,
        bossFallbackDesc,
        shortTag: "\u654C\u5207\u540E\u89E6\u53D1 \xB7 \u5F3A\u8F6C\u524D\u6392\u53CD\u51FB",
        desc: triggerDesc + effectDesc + bossFallbackDesc
      };
    }
    case "qingxin_mirror": {
      const triggerDesc = "\u654C\u65B9\u5BF9\u5DF1\u65B9\u65BD\u52A0\u51CF\u76CA\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u62B5\u6321\u654C\u65B9\u5373\u5C06\u65BD\u52A0\u76841\u4E2A\u51CF\u76CA\uFF0C\u6E05\u9664\u5168\u961F\u5DF2\u6709\u7684\u51CF\u76CA\uFF0C\u5168\u961F\u56DE\u590D${Math.round(15 * (1 + boost))}\u70B9\u6012\u6C14\u3002` + (boost ? "\u5168\u961F\u5404\u6062\u590D\u81EA\u8EAB\u6C14\u8840\u4E0A\u9650\u76848%\u3002" : "");
      return {
        triggerDesc,
        effectDesc,
        desc: triggerDesc + effectDesc,
        shortTag: "\u62B5\u6321\u51CF\u76CA \xB7 \u51C0\u5316\u56DE\u6012",
        bossFallbackDesc: "\u80FD\u62B5\u6321\u9996\u9886\u6280\u80FD\u65BD\u52A0\u7684\u9996\u4E2A\u51CF\u76CA\u3002\u540E\u7EED\u51CF\u76CA\u4ECD\u4F1A\u751F\u6548\uFF0C\u4E0D\u89E3\u9664\u9635\u6CD5\u538B\u5236\u3002"
      };
    }
    case "tishen_straw_doll": {
      const triggerDesc = "\u4EFB\u4E00\u5DF1\u65B9\u795E\u5C06\u53D7\u5230\u81F4\u547D\u4F24\u65F6\u89E6\u53D1\u3002";
      const effectDesc = `\u6062\u590D\u81F3${pct(28, 45)}\u6C14\u8840\uFF0C\u6E05\u9664\u51CF\u76CA\u5E76\u83B7\u5F97\u6C14\u8840\u4E0A\u9650${pct(22)}\u7684\u62A4\u76FE\u3002` + (boost ? "\u83B7\u6551\u8005\u56DE\u590D15\u70B9\u6012\u6C14\u3002" : "");
      return {
        triggerDesc,
        effectDesc,
        desc: triggerDesc + effectDesc,
        shortTag: `\u514D\u6B7B \xB7 \u4FDD\u7559${pct(28, 45)}\u6C14\u8840`,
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
    desc: "\u4F9D\u654C\u65B9\u610F\u56FE\u81EA\u52A8\u6362\u4F4D\u6216\u79FB\u5165\u7A7A\u4F4D\uFF0C\u79FB\u52A8\u8005\u5404\u83B7\u6C14\u8840\u4E0A\u965016%\u62A4\u76FE\u3002\u53EF\u907F\u5F00\u9501\u683C/\u9501\u5217\u653B\u51FB\uFF0C\u9501\u5C06\u653B\u51FB\u4ECD\u4F1A\u8FFD\u8E2A\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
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
    desc: "\u7384\u5149\u91D1\u949F\u62A4\u4F51\u5168\u961F\uFF0C\u5404\u83B7\u6C14\u8840\u4E0A\u965018%\u7684\u62A4\u76FE\uFF0C\u524D\u6392\u989D\u5916\u51CF\u4F2416%\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
    desc: "\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u961F\u53CB\u6062\u590D34%\u6C14\u8840\uFF0C\u5176\u4F59\u961F\u53CB\u5404\u6062\u590D16%\u6C14\u8840\u3002\u6BCF\u4EBA\u51C0\u5316\u81F3\u591A2\u4E2A\u51CF\u76CA\u3002",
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
    shortTag: "\u653B\u51FB\u6700\u9AD8\u8005 \xB7 \u4E94\u884C\u53CD\u5E94",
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
function formatScrollUnlockSource(source) {
  if (source === "starter") return "\u521D\u59CB\u8D60\u4E88";
  if (source.startsWith("stage:")) {
    const stageId = source.slice("stage:".length);
    return `\u901A\u5173\u6218\u5F79 ${stageId} \u89E3\u9501`;
  }
  if (source.startsWith("endless:")) {
    const floor = source.slice("endless:".length);
    return `\u65E0\u5C3D\u8BD5\u70BC\u7B2C ${floor} \u91CD\u9996\u901A\u89E3\u9501`;
  }
  return source;
}

// src/engine/limits.ts
var MAX_HEROES = 6;
var MAX_RELICS = 4;
var MAX_SCROLLS = 4;
var MAX_DECK = MAX_HEROES + MAX_RELICS + MAX_SCROLLS;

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

// src/data/treasures.ts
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
      summary: "\u91CD\u51FB\u7834\u9635 \xB7 \u7834\u75322\u8F6E \xB7 75%\u7729\u6655"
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
      summary: "\u7A7F\u900F2\u6BB5\u65A9\u51FB \xB7 \u7834\u75322\u8F6E"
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
    passiveDesc: "\u63D0\u9AD8\u5168\u961F\u7684\u707C\u70E7\u4F24\u5BB3\uFF0C\u4EE5\u53CA\u706B\u7CFB\u62DB\u5F0F\u5BF9\u707C\u70E7\u76EE\u6807\u7684\u76F4\u63A5\u4F24\u5BB3\u3002",
    passiveKey: "burn_amplify",
    passiveVal: 0.16,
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
      summary: "\u6574\u6392\u706B\u4F24 \xB7 \u707C\u70E72\u8F6E \xB7 \u5168\u961F\u52A0\u901F"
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
    activeDesc: "\u7D2B\u91D1\u846B\u82A6\u7A7F\u900F\u524D\u6392\u9501\u5B9A\u5355\u4F53\uFF0C\u9020\u6210{power}\u706B\u4F24\uFF0C\u524A\u51CF35\u70B9\u6012\u6C14\uFF0C\u964D\u4F4E20%\u653B\u51FB2\u8F6E\uFF0C\u670975%\u6982\u7387\u5C01\u6CD51\u8F6E\u3002\u5168\u961F\u56DE\u590D15\u70B9\u6012\u6C14\u3002",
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
      summary: "\u7A7F\u900F\u524A35\u6012 \xB7 \u5168\u961F+15\u6012 \xB7 \u964D\u653B\u5C01\u6CD5"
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
    activeDesc: "\u91D1\u7EF3\u7A7F\u900F\u524D\u6392\u675F\u7F1A\u5355\u4F53\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u964D\u4F4E20%\u901F\u5EA62\u8F6E\uFF0C\u670980%\u6982\u7387\u7729\u66551\u8F6E\u3002\u51C0\u5316\u6BCF\u540D\u961F\u53CB1\u4E2A\u51CF\u76CA\u3002",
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
      summary: "\u7A7F\u900F80%\u7729\u6655 \xB7 \u51CF\u901F \xB7 \u5168\u961F\u51C0\u5316"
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
    activeDesc: "\u6E05\u9732\u904D\u6D12\u5168\u961F\uFF0C\u5404\u6062\u590D{healMaxHpRatio}\u6C14\u8840\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002\u6EA2\u51FA\u6CBB\u7597\u53EF\u8F6C\u4E3A\u62A4\u76FE\u3002",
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
    activeDesc: "\u91D1\u521A\u7422\u6A2A\u626B\u4E00\u6392\uFF0C\u9020\u6210{power}\u91D1\u4F24\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u964D\u4F4E\u76EE\u680726%\u653B\u51FB2\u8F6E\u3002\u5168\u961F\u5404\u83B7\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\u3002",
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
      summary: "\u5168\u4F53\u9A71\u65632\u5C42 \xB7 \u7834\u9635 \xB7 \u51CF\u901F25%"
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
      summary: "\u7834\u7EFD2\u8F6E \xB7 \u62BD1\u724C \xB7 \u56DE1\u7075 \xB7 \u53EF\u5FAA\u73AF"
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
    activeDesc: "\u4E94\u5E84\u89C2\u4E59\u6728\u751F\u673A\u5E87\u4F51\u5168\u961F\uFF0C\u5404\u6062\u590D{healMaxHpRatio}\u6C14\u8840\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\u3002\u6BCF\u8F6E\u518D\u751F8%\u6C14\u8840\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
    passiveDesc: "\u6301\u76FE\u65F6\u63D0\u9AD8\u653B\u51FB\u3002\u53D7\u51FB\u540E\u82E5\u62A4\u76FE\u4ECD\u5728\uFF0C\u53CD\u5F39\u90E8\u5206\u6240\u53D7\u4F24\u5BB3\uFF08\u5355\u6B21\u53CD\u9707\u4EE5\u81EA\u8EAB\u6C14\u8840\u4E3A\u4E0A\u9650\uFF09\u3002",
    passiveKey: "shield_thorns",
    passiveVal: 0.35,
    activeName: "\u4E7E\u5764\u9006\u70BC",
    activeDesc: "\u4E7E\u5764\u9F0E\u62A4\u4F51\u5168\u961F\uFF0C\u5404\u83B7\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53161\u4E2A\u51CF\u76CA\u3002\u83B7\u5F9735%\u8346\u68D8\u53CD\u4F24\u548C18%\u653B\u51FB\u52A0\u6210\uFF0C\u6301\u7EED2\u8F6E\u3002",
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
    passiveDesc: "\u6253\u51FA\u6218\u6597\u724C\u3001\u65BD\u653E\u653B\u51FB\u578B\u7EDD\u6280\u6216\u4E13\u5C5E\u6280\u65F6\uFF0C\u5BF9\u4E00\u540D\u654C\u4EBA\u53E0\u52A0 1 \u5C42\u5251\u5370\uFF0C\u4F7F\u5176\u53D7\u5230\u66F4\u591A\u76F4\u63A5\u4F24\u5BB3\uFF08\u6700\u591A\u8BA1 3 \u5C42\uFF09\u3002",
    passiveKey: "sword_intent_stack",
    passiveVal: 0.075,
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
      summary: "\u5168\u4F532\u6BB5\u5251\u96E8 \xB7 \u7834\u9635 \xB7 2\u5C42\u5251\u5370\u7834\u7532"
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
    passiveDesc: "\u964D\u4F4E\u9635\u773C\u4E0E\u5F53\u524D\u6C14\u8840\u6BD4\u4F8B\u6700\u4F4E\u7684\u795E\u5C06\u6240\u53D7\u76F4\u63A5\u4F24\u5BB3\u3002\u6BCF\u4EBA\u9996\u6B21\u53D7\u6B64\u5E87\u4F51\u65F6\uFF0C\u8FD8\u53EF\u62B5\u6321 1 \u6B21\u7729\u6655\u6216\u5C01\u6CD5\u3002",
    passiveKey: "anchor_aegis",
    passiveVal: 0.22,
    activeName: "\u529F\u5FB7\u62A4\u4E16",
    activeDesc: "\u5341\u4E8C\u54C1\u529F\u5FB7\u91D1\u83B2\u7EFD\u653E\uFF0C\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u6C14\u8840\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u589E\u653B14%\u3001\u51CF\u4F2422%\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      shieldMaxHpRatio: 0.26,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      allyStatuses: [
        { kind: "def_up", turns: 2, value: 0.22 },
        { kind: "atk_up", turns: 2, value: 0.14 }
      ],
      vfx: "nuwa_stones",
      summary: "\u91D1\u83B2\u62A4\u76FE \xB7 \u51C0\u5316\u6CBB\u7597 \xB7 \u589E\u653B\u51CF\u4F24"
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
    passiveDesc: "\u5168\u9762\u589E\u5E45\u62A4\u6CD5\u7684\u62A4\u76FE\u3001\u53CD\u51FB\u3001\u51CF\u4F24\u4E0E\u4FDD\u547D\u6BD4\u4F8B\uFF0C\u5E76\u4F9D\u62A4\u6CD5\u79CD\u7C7B\u989D\u5916\u8FFD\u52A0\u5168\u961F\u51C0\u5316\u3001\u56DE\u6012\u6216\u7597\u4F24\u3002",
    passiveKey: "guardian_empower",
    passiveVal: 0.35,
    activeName: "\u91D1\u6865\u5B9A\u5730\u6C34",
    activeDesc: "\u592A\u6781\u56FE\u5E73\u5B9A\u6218\u5C40\uFF0C\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u6C14\u8840\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u51CF\u4F2418%\u3001\u52A0\u901F15%\uFF082\u8F6E\uFF09\u5E76\u62BD1\u5F20\u724C\uFF1B\u540C\u65F6\u5BF9\u5168\u4F53\u654C\u4EBA\u65BD\u52A018%\u7834\u7EFD\uFF0C\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_allies",
      healMaxHpRatio: 0.18,
      shieldMaxHpRatio: 0.18,
      cleanseCount: 2,
      drawCards: 1,
      statuses: [{ kind: "weak_spot", turns: 2, value: 0.18 }],
      allyStatuses: [
        { kind: "def_up", turns: 2, value: 0.18 },
        { kind: "spd_up", turns: 2, value: 0.15 }
      ],
      vfx: "taiji_ink",
      summary: "\u51C0\u7597\u62A4\u76FE \xB7 \u52A0\u901F\u62BD\u724C \xB7 \u654C\u5168\u4F53\u7834\u7EFD"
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
    passiveDesc: "\u6BCF\u8F6E\u9996\u5F20\u6D88\u8017\u81F3\u5C11 2 \u70B9\u7075\u529B\u7684\u724C\u8FD4\u8FD8 1 \u70B9\u7075\u529B\uFF08\u9996\u8F6E\u82E5\u5DF2\u89E6\u53D1\u4E09\u624D\u5171\u9E23\u8FD4\u7075\uFF0C\u5219\u4E0D\u91CD\u590D\u8FD4\u8FD8\uFF09\u3002",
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
      summary: "\u5168\u4F53\u4E94\u884C\u6F6E\u6C50 \xB7 \u62BD2\u724C \xB7 \u56DE1\u7075"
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
    passiveDesc: "\u63D0\u9AD8\u5168\u961F\u653B\u51FB\u3001\u6C14\u8840\u4E0E\u901F\u5EA6\uFF0C\u51CF\u8F7B\u6240\u53D7\u4F24\u5BB3\u3002\u4ECE\u7B2C 2 \u8F6E\u8D77\uFF0C\u6BCF\u8F6E\u5F00\u59CB\u5168\u961F\u56DE\u590D 5 \u70B9\u6012\u6C14\u3002",
    passiveKey: "primordial_cycle",
    passiveVal: 0.115,
    activeName: "\u5929\u9053\u91CD\u6F14",
    activeDesc: "\u56DE\u590D1\u70B9\u7075\u529B\uFF0C\u62BD1\u5F20\u724C\uFF0C\u5168\u961F\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\u5E76\u51CF\u4F2415%\uFF0C\u6301\u7EED1\u8F6E\u3002\u6BCF\u8F6E\u53EF\u75281\u6B21\u3002",
    active: {
      cost: 2,
      reusable: true,
      target: "all_allies",
      spiritGain: 1,
      drawCards: 1,
      shieldMaxHpRatio: 0.14,
      allyStatuses: [{ kind: "def_up", turns: 1, value: 0.15 }],
      vfx: "treasure_manifest",
      summary: "\u56DE1\u7075 \xB7 \u62BD1\u724C \xB7 \u5168\u961F\u62A4\u76FE\u51CF\u4F24 \xB7 \u53EF\u5FAA\u73AF"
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
    passiveDesc: "\u5F00\u573A\u4E3A\u5168\u961F\u51CF\u4F24 2 \u8F6E\u3002\u5168\u7A0B\u63D0\u9AD8\u5BF9\u9996\u9886\u7684\u76F4\u63A5\u4F24\u5BB3\uFF0C\u5BF9\u666E\u901A\u654C\u4EBA\u4EA6\u4EAB\u90E8\u5206\u589E\u4F24\u3002",
    passiveKey: "merit_blessing",
    passiveVal: 0.2,
    activeName: "\u529F\u5FB7\u91CF\u5929",
    activeDesc: "\u9E3F\u8499\u5C3A\u9707\u6151\u5168\u4F53\uFF0C\u9020\u6210{power}\u571F\u4F24\uFF0C\u9A71\u65631\u4E2A\u589E\u76CA\uFF0C\u65BD\u52A028%\u7834\u7EFD\u3001\u964D\u653B22%\u4E0E\u7834\u753222%\u3002\u5168\u961F\u5404\u6062\u590D{healMaxHpRatio}\u6C14\u8840\uFF0C\u83B7\u5F97\u6C14\u8840\u4E0A\u9650{shieldMaxHpRatio}\u7684\u62A4\u76FE\uFF0C\u51C0\u53162\u4E2A\u51CF\u76CA\uFF0C\u589E\u653B16%\u3001\u51CF\u4F2422%\u3002\u653B\u9632\u4E0E\u7834\u7EFD\u53D8\u5316\u6301\u7EED2\u8F6E\u3002",
    active: {
      cost: 2,
      target: "all_enemies",
      power: 1.35,
      element: "earth",
      dispelCount: 1,
      shieldMaxHpRatio: 0.24,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      statuses: [
        { kind: "atk_down", turns: 2, value: 0.22 },
        { kind: "weak_spot", turns: 2, value: 0.28 },
        { kind: "def_down", turns: 2, value: 0.22 }
      ],
      allyStatuses: [
        { kind: "def_up", turns: 2, value: 0.22 },
        { kind: "atk_up", turns: 2, value: 0.16 }
      ],
      vfx: "treasure_manifest",
      summary: "\u529F\u5FB7\u9707\u654C\u7834\u7EFD\u7834\u7532 \xB7 \u5168\u961F\u8840\u76FE\u51C0\u7597\u653B\u9632\u53CC\u589E"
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
  const parts = [];
  if (b.atkPct > 0) parts.push(`\u653B+${Math.round(b.atkPct * 100)}%`);
  if (b.hpPct > 0) parts.push(`\u8840+${Math.round(b.hpPct * 100)}%`);
  if (b.critBonus > 0) parts.push(`\u66B4\u51FB+${Math.round(b.critBonus * 100)}%`);
  if (b.dmgBonus > 0) {
    parts.push(path2 === "immortal" ? `\u6280\u80FD\u4F24+${Math.round(b.dmgBonus * 100)}%` : `\u589E\u4F24+${Math.round(b.dmgBonus * 100)}%`);
  }
  if (b.dmgReduce > 0) parts.push(`\u51CF\u4F24+${Math.round(b.dmgReduce * 100)}%`);
  if (b.startRage > 0) parts.push(`\u5F00\u5C40+${b.startRage}\u6012`);
  return parts.length > 0 ? `${PATH_INFO[path2].shortName}\uFF1A${parts.join(" / ")}` : `${PATH_INFO[path2].shortName}\uFF1A\u65E0\u52A0\u6210`;
}
function scalePathBonus(path2, factor, extraDmg = 0, extraReduce = 0) {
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
    dmgBonus: round2(base.dmgBonus * factor + extraDmg),
    dmgReduce: round2(base.dmgReduce * factor + extraReduce),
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
      summary: total === 0 ? "\u88C5\u5907 3 \u4EF6\u7075\u5B9D\u5373\u53EF\u6210\u9635\u5171\u9E23\uFF08\u6781\u9053/\u53CC\u4FEE/\u4E09\u624D\uFF09\uFF1B\u88C5\u6EE1 4 \u4EF6\u66F4\u53EF\u89E3\u9501\u9AD8\u9636\u5171\u9E23\uFF084-0-0 / 3-1-0 / 2-2-0 / 2-1-1\uFF09\u4E0E\u989D\u5916\u8FD4\u7075\u3002" : `\u5DF2\u611F\u5E94\u90E8\u5206\u7075\u5B9D\u9053\u97F5\uFF0C\u518D\u88C5\u5907 ${need} \u4EF6\u7075\u5B9D\u5373\u53EF\u5F7B\u5E95\u6FC0\u6D3B\u4E09\u7CFB\u5B8C\u6574\u5171\u9E23\uFF01`,
      perPathBonus: perPathBonus2
    };
  }
  if (total === MAX_RELICS) {
    const tri = c3 > 0;
    const pattern2 = c1 === 4 ? "4-0-0" : c1 === 3 ? "3-1-0" : c2 === 2 ? "2-2-0" : "2-1-1";
    const [name, summary] = {
      "4-0-0": ["\u6781\u9053\u5706\u6EE1", `${PATH_INFO[p1].name}\u72EC\u4EAB 132% \u6781\u9053\u5171\u9E23\uFF08\u989D\u5916\u589E\u4F24+10%\u3001\u51CF\u4F24+6%\uFF09\uFF0C\u9996\u8F6E\u5F00\u573A\u7075\u529B+1\uFF1B\u6BCF\u8F6E\u9996\u6B21\u8FDE\u51FA\u4E24\u5F20\u8BE5\u7CFB\u4E13\u5C5E\u724C\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "3-1-0": ["\u4E3B\u8F85\u76F8\u6210", `${PATH_INFO[p1].name}\u83B7\u5F97 100% \u5171\u9E23\uFF0C${PATH_INFO[p2].name}\u83B7\u5F97 38%\u3002\u6BCF\u8F6E\u9996\u6B21\u6309\u6B64\u987A\u5E8F\u8FDE\u51FA\u4E24\u7CFB\u4E13\u5C5E\u724C\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "2-2-0": ["\u53CC\u6781\u5E76\u7ACB", `${PATH_INFO[p1].name}\u4E0E${PATH_INFO[p2].name}\u5404\u83B7 68% \u5171\u9E23\u3002\u6BCF\u8F6E\u9996\u6B21\u8FDE\u51FA\u4E24\u7CFB\u5404\u4E00\u5F20\u4E13\u5C5E\u724C\uFF0C\u987A\u5E8F\u4E0D\u9650\uFF0C\u8FD4\u8FD8 1 \u7075\u529B\u3002`],
      "2-1-1": ["\u4E09\u624D\u5F52\u5143", `${PATH_INFO[p1].name}\u83B7\u5F97 68% \u5171\u9E23\uFF0C\u5176\u4F59\u4E24\u7CFB\u5404\u83B7 42%\u3002\u9996\u8F6E\u9996\u5F20\u4ED8\u8D39\u724C\u8FD4\u8FD8 1 \u7075\u529B\uFF0C\u4E94\u884C\u53CD\u5E94\u6536\u76CA\u63D0\u9AD8 28%\u3002`]
    }[pattern2];
    const bonus = (path2) => counts[path2] === 4 ? scalePathBonus(path2, 1.32, 0.1, 0.06) : scalePathBonus(path2, [0, tri ? 0.42 : 0.38, 0.68, 1, 1.32][counts[path2]]);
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
var POOL_BY_TIER = {
  postnatal: [],
  innate: [],
  supreme: [],
  chaos: []
};
for (const id of ALL_TREASURE_IDS) {
  POOL_BY_TIER[TREASURES[id].tier].push(id);
}

// src/engine/battleLinks.ts
function targetReachWeight(target) {
  if (target === "all_enemies") return 1.42;
  if (target === "enemy_row") return 1.24;
  if (target === "enemy_col") return 1.14;
  return 1;
}
function corePressure(id, atk, crit, critDmg, skillLv) {
  const { basic, ultimate, exclusive } = DEITIES[id];
  const peak = Math.max(ultimate.power, exclusive.skill.power);
  const reach = 0.55 * targetReachWeight(ultimate.target) + 0.45 * targetReachWeight(exclusive.skill.target);
  return atk * getSkillMultiplier(skillLv) * (1 + crit * (critDmg - 1)) * (0.45 * basic.power + 0.55 * peak) * reach * (1 + Number(!!ultimate.ignoreShield) * 0.07);
}

// src/engine/battleSummaryHelpers.ts
function computeSynergies(deityIds) {
  const counts = { primordial: 0, chan: 0, jie: 0, west: 0 };
  for (const id of deityIds) {
    const def = DEITIES[id];
    if (def) counts[def.faction] += 1;
  }
  const res = [];
  Object.keys(FACTION_INFO).forEach((fid) => {
    const info = FACTION_INFO[fid];
    const count = counts[fid];
    if (count > 0) {
      const tier = count >= info.tier2Need ? 2 : count >= info.tier1Need ? 1 : 0;
      res.push({
        faction: fid,
        count,
        tier,
        name: info.name,
        bonusText: tier === 2 ? info.tier2Desc : tier === 1 ? info.tier1Desc : `\u9700${info.tier1Need}\u4EBA\u6FC0\u6D3B`
      });
    }
  });
  return res.sort((a, b) => b.tier - a.tier || b.count - a.count);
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

// src/engine/progression.ts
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

// src/data/recommendedLineups.ts
var HERO_EMPIRICAL = {
  hong_haier: {
    id: "hong_haier",
    preferredRow: "back",
    scores: { overall: 88.3, highEndless: 100, survival: 25, midgame: 66.6, burst: 84.9, sustain: 11.3, control: 0.5, counter: 0.4 },
    tags: ["burn", "carry"]
  },
  tongtian: {
    id: "tongtian",
    preferredRow: "back",
    scores: { overall: 69.9, highEndless: 54.7, survival: 8.9, midgame: 79.9, burst: 70.4, sustain: 4, control: 1.6, counter: 0 },
    tags: ["sword_mark", "array_break", "carry"]
  },
  fuxi: {
    id: "fuxi",
    preferredRow: "back",
    scores: { overall: 59.3, highEndless: 43.7, survival: 22.3, midgame: 79.9, burst: 33.5, sustain: 12.3, control: 0, counter: 8.8 },
    tags: ["shock", "rage_battery"]
  },
  wen_zhong: {
    id: "wen_zhong",
    preferredRow: "back",
    scores: { overall: 54.7, highEndless: 48.7, survival: 25, midgame: 40, burst: 42.1, sustain: 11.3, control: 83.9, counter: 1.7 },
    tags: ["shock", "rage_drain", "rage_battery", "carry"]
  },
  nezha: {
    id: "nezha",
    preferredRow: "front",
    scores: { overall: 48, highEndless: 24.7, survival: 7.1, midgame: 0, burst: 47.4, sustain: 5.4, control: 26.5, counter: 11.1 },
    tags: ["burn", "shield_break", "array_break", "carry"]
  },
  zhao_gongming: {
    id: "zhao_gongming",
    preferredRow: "front",
    scores: { overall: 58.5, highEndless: 42.5, survival: 25, midgame: 50, burst: 17, sustain: 13.1, control: 56.9, counter: 15.5 },
    tags: ["wet", "rage_drain", "protect"]
  },
  yuanshi: {
    id: "yuanshi",
    preferredRow: "back",
    scores: { overall: 52.8, highEndless: 32.1, survival: 21.4, midgame: 79.9, burst: 40.2, sustain: 9.6, control: 32.3, counter: 4.1 },
    tags: ["shock", "rage_battery", "carry"]
  },
  pangu: {
    id: "pangu",
    preferredRow: "front",
    scores: { overall: 54.4, highEndless: 43.8, survival: 21.4, midgame: 40, burst: 46.1, sustain: 22, control: 1, counter: 44.3 },
    tags: ["protect", "shield_break", "array_break", "carry"]
  },
  tieshan: {
    id: "tieshan",
    preferredRow: "back",
    scores: { overall: 45.7, highEndless: 21.3, survival: 25, midgame: 60, burst: 31.1, sustain: 15.2, control: 100, counter: 0.8 },
    tags: ["array_break", "rage_drain"]
  },
  yunxiao: {
    id: "yunxiao",
    preferredRow: "back",
    scores: { overall: 49.2, highEndless: 33.7, survival: 33, midgame: 70, burst: 19.7, sustain: 19.8, control: 68.2, counter: 6 },
    tags: ["wet", "rage_drain"]
  },
  baize: {
    id: "baize",
    preferredRow: "back",
    scores: { overall: 46.5, highEndless: 20.1, survival: 27.7, midgame: 60, burst: 18.7, sustain: 27.4, control: 35.8, counter: 10.6 },
    tags: ["cleanse"]
  },
  nuwa: {
    id: "nuwa",
    preferredRow: "back",
    scores: { overall: 41.6, highEndless: 31.4, survival: 100, midgame: 100, burst: 0, sustain: 100, control: 68.2, counter: 47.6 },
    tags: ["cleanse", "protect", "cc_save"]
  },
  jiang_ziya: {
    id: "jiang_ziya",
    preferredRow: "back",
    scores: { overall: 38.4, highEndless: 24.6, survival: 27.7, midgame: 66.6, burst: 6, sustain: 24.5, control: 0, counter: 25.6 },
    tags: ["rage_battery", "protect"]
  },
  niu_mowang: {
    id: "niu_mowang",
    preferredRow: "front",
    scores: { overall: 35.9, highEndless: 24.2, survival: 14.3, midgame: 26.7, burst: 37, sustain: 7.2, control: 1, counter: 25 },
    tags: ["shield_break", "array_break"]
  },
  laojun: {
    id: "laojun",
    preferredRow: "back",
    scores: { overall: 41.5, highEndless: 29.9, survival: 46.4, midgame: 70, burst: 3.9, sustain: 33.8, control: 64.4, counter: 14.6 },
    tags: ["cleanse", "rage_battery", "protect"]
  },
  sun_wukong: {
    id: "sun_wukong",
    preferredRow: "front",
    scores: { overall: 35.7, highEndless: 11.4, survival: 25, midgame: 79.9, burst: 43.5, sustain: 22.5, control: 4.8, counter: 30.9 },
    tags: ["burn", "shield_break", "carry"]
  },
  yang_jian: {
    id: "yang_jian",
    preferredRow: "back",
    scores: { overall: 31.2, highEndless: 13.9, survival: 0, midgame: 60, burst: 32.6, sustain: 0, control: 15.7, counter: 3.6 },
    tags: ["shock", "backline_snipe", "shield_break"]
  },
  xingtian: {
    id: "xingtian",
    preferredRow: "front",
    scores: { overall: 20.8, highEndless: 1.2, survival: 19.6, midgame: 20, burst: 28.9, sustain: 12, control: 3.9, counter: 28.4 },
    tags: ["array_break", "protect"]
  },
  shen_gongbao: {
    id: "shen_gongbao",
    preferredRow: "back",
    scores: { overall: 24.9, highEndless: 1.2, survival: 17, midgame: 53.4, burst: 12.4, sustain: 7.7, control: 25.4, counter: 0.8 },
    tags: ["wet", "rage_drain"]
  },
  hou_yi: {
    id: "hou_yi",
    preferredRow: "back",
    scores: { overall: 24.3, highEndless: 0.4, survival: 19.6, midgame: 0, burst: 30.3, sustain: 8.8, control: 0, counter: 5.5 },
    tags: ["backline_snipe", "shield_break", "carry"]
  },
  leizhenzi: {
    id: "leizhenzi",
    preferredRow: "back",
    scores: { overall: 24.4, highEndless: 2.4, survival: 3.6, midgame: 100, burst: 37.4, sustain: 1.6, control: 0.2, counter: 3 },
    tags: ["shock", "shield_break", "carry"]
  },
  guanyin: {
    id: "guanyin",
    preferredRow: "back",
    scores: { overall: 25.1, highEndless: 11.7, survival: 78.6, midgame: 93.3, burst: 0, sustain: 82.2, control: 68.5, counter: 49.9 },
    tags: ["cleanse", "cc_save", "protect"]
  },
  zhu_bajie: {
    id: "zhu_bajie",
    preferredRow: "front",
    scores: { overall: 16.6, highEndless: 0, survival: 21.4, midgame: 100, burst: 15.5, sustain: 33, control: 62.1, counter: 100 },
    tags: ["protect", "cleanse"]
  },
  sha_wujing: {
    id: "sha_wujing",
    preferredRow: "front",
    scores: { overall: 13, highEndless: 3.9, survival: 33, midgame: 79.9, burst: 2.8, sustain: 54.1, control: 59, counter: 70.9 },
    tags: ["wet", "cleanse", "protect"]
  },
  ao_bing: {
    id: "ao_bing",
    preferredRow: "front",
    scores: { overall: 7.3, highEndless: 2.7, survival: 6.2, midgame: 40, burst: 10.7, sustain: 11, control: 3.5, counter: 49.5 },
    tags: ["wet", "protect", "cleanse"]
  },
  tang_sanzang: {
    id: "tang_sanzang",
    preferredRow: "back",
    scores: { overall: 19.5, highEndless: 6.2, survival: 62.5, midgame: 79.9, burst: 0.8, sustain: 53.2, control: 33.8, counter: 16.9 },
    tags: ["cleanse", "cc_save", "rage_battery", "rage_drain"]
  }
};
var HERO_PAIR_SYNERGY = {
  // 34 statistically significant positive synergy lifts (52,000-battle V6.1 Final matrix)
  positive: [
    { a: "hong_haier", b: "nuwa", lift: 0.0737, z: 7.25 },
    { a: "zhao_gongming", b: "wen_zhong", lift: 0.0562, z: 5.48 },
    { a: "yunxiao", b: "wen_zhong", lift: 0.0475, z: 4.67 },
    { a: "hong_haier", b: "tang_sanzang", lift: 0.0411, z: 4.05 },
    { a: "tongtian", b: "nuwa", lift: 0.041, z: 4 },
    { a: "hong_haier", b: "guanyin", lift: 0.0346, z: 3.38 },
    { a: "hong_haier", b: "sha_wujing", lift: 0.0343, z: 3.36 },
    { a: "shen_gongbao", b: "wen_zhong", lift: 0.034, z: 3.37 },
    { a: "pangu", b: "jiang_ziya", lift: 0.0319, z: 3.14 },
    { a: "zhu_bajie", b: "hong_haier", lift: 0.0317, z: 3.09 },
    { a: "tongtian", b: "sha_wujing", lift: 0.0305, z: 2.99 },
    { a: "tongtian", b: "jiang_ziya", lift: 0.0299, z: 2.97 },
    { a: "tongtian", b: "guanyin", lift: 0.0298, z: 2.95 },
    { a: "niu_mowang", b: "tang_sanzang", lift: 0.0287, z: 2.83 },
    { a: "tongtian", b: "tang_sanzang", lift: 0.0267, z: 2.66 },
    { a: "tongtian", b: "yunxiao", lift: 0.0264, z: 2.6 },
    { a: "yuanshi", b: "nuwa", lift: 0.0258, z: 2.56 },
    { a: "hong_haier", b: "ao_bing", lift: 0.0247, z: 2.45 },
    { a: "leizhenzi", b: "laojun", lift: 0.0231, z: 2.3 },
    { a: "yang_jian", b: "yunxiao", lift: 0.0224, z: 2.21 },
    { a: "sha_wujing", b: "wen_zhong", lift: 0.0224, z: 2.22 },
    { a: "guanyin", b: "niu_mowang", lift: 0.0221, z: 2.2 },
    { a: "ao_bing", b: "wen_zhong", lift: 0.022, z: 2.16 },
    { a: "zhao_gongming", b: "baize", lift: 0.0217, z: 2.1 },
    { a: "yang_jian", b: "sha_wujing", lift: 0.0213, z: 2.17 },
    { a: "hou_yi", b: "tieshan", lift: 0.0204, z: 1.99 },
    { a: "hong_haier", b: "jiang_ziya", lift: 0.0203, z: 2.01 },
    { a: "yunxiao", b: "fuxi", lift: 0.0202, z: 1.96 },
    { a: "sun_wukong", b: "nuwa", lift: 0.0201, z: 1.98 },
    { a: "pangu", b: "yuanshi", lift: 0.0196, z: 1.92 },
    { a: "shen_gongbao", b: "baize", lift: 0.0195, z: 1.93 },
    { a: "leizhenzi", b: "nuwa", lift: 0.0192, z: 1.94 },
    { a: "sun_wukong", b: "sha_wujing", lift: 0.0188, z: 1.84 },
    { a: "yuanshi", b: "ao_bing", lift: 0.0183, z: 1.8 }
  ],
  // 25 statistically significant negative exclusion penalties
  negative: [
    { a: "nuwa", b: "guanyin", lift: -0.0569, z: -5.71 },
    { a: "nuwa", b: "sha_wujing", lift: -0.0548, z: -5.47 },
    { a: "nuwa", b: "tang_sanzang", lift: -0.052, z: -5.19 },
    { a: "guanyin", b: "sha_wujing", lift: -0.0463, z: -4.62 },
    { a: "yuanshi", b: "leizhenzi", lift: -0.0429, z: -4.31 },
    { a: "hong_haier", b: "wen_zhong", lift: -0.0417, z: -4.22 },
    { a: "guanyin", b: "tang_sanzang", lift: -0.0357, z: -3.63 },
    { a: "sun_wukong", b: "wen_zhong", lift: -0.0356, z: -3.46 },
    { a: "yunxiao", b: "ao_bing", lift: -0.0353, z: -3.58 },
    { a: "zhu_bajie", b: "ao_bing", lift: -0.035, z: -3.59 },
    { a: "yuanshi", b: "hong_haier", lift: -0.0328, z: -3.28 },
    { a: "hong_haier", b: "leizhenzi", lift: -0.0313, z: -3.05 },
    { a: "xingtian", b: "zhu_bajie", lift: -0.03, z: -3.02 },
    { a: "hou_yi", b: "hong_haier", lift: -0.0297, z: -2.9 },
    { a: "pangu", b: "tongtian", lift: -0.0291, z: -2.88 },
    { a: "yang_jian", b: "hong_haier", lift: -0.0282, z: -2.74 },
    { a: "laojun", b: "jiang_ziya", lift: -0.0281, z: -2.81 },
    { a: "tieshan", b: "wen_zhong", lift: -0.0272, z: -2.65 },
    { a: "laojun", b: "guanyin", lift: -0.0268, z: -2.65 },
    { a: "xingtian", b: "niu_mowang", lift: -0.0263, z: -2.63 },
    { a: "nezha", b: "niu_mowang", lift: -0.0247, z: -2.44 },
    { a: "tongtian", b: "niu_mowang", lift: -0.0245, z: -2.41 },
    { a: "zhu_bajie", b: "shen_gongbao", lift: -0.0244, z: -2.48 },
    { a: "sun_wukong", b: "tongtian", lift: -0.0237, z: -2.32 },
    { a: "laojun", b: "tang_sanzang", lift: -0.0224, z: -2.24 }
  ]
};
var pairLiftMapCache = null;
function getPairLift(a, b) {
  if (!pairLiftMapCache) {
    pairLiftMapCache = /* @__PURE__ */ new Map();
    for (const e of HERO_PAIR_SYNERGY.positive) {
      pairLiftMapCache.set(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`, e.lift);
    }
    for (const e of HERO_PAIR_SYNERGY.negative) {
      pairLiftMapCache.set(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`, e.lift);
    }
  }
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  return pairLiftMapCache.get(key) ?? 0;
}
var TREASURE_EMPIRICAL = {
  jade_disc_fate: { id: "jade_disc_fate", path: "mystic", utilityScore: 99, standaloneWr: 0.2396, mcLift: 0.0597, tags: ["sustain", "cycle", "universal"] },
  annihilation_mill: { id: "annihilation_mill", path: "immortal", utilityScore: 97.5, standaloneWr: 0.2292, mcLift: 0.0625, tags: ["control", "burst", "universal", "shield_break"] },
  chaos_green_lotus: { id: "chaos_green_lotus", path: "immortal", utilityScore: 75.5, standaloneWr: 0.1458, mcLift: 0.0569, tags: ["reaction", "water_thunder", "burn", "universal"] },
  kaiti_axe: { id: "kaiti_axe", path: "martial", utilityScore: 67.6, standaloneWr: 0.1354, mcLift: 0.0412, tags: ["burst", "martial", "universal", "array_break"] },
  zhuxian_sword_map: { id: "zhuxian_sword_map", path: "immortal", utilityScore: 63.6, standaloneWr: 0.1875, mcLift: -59e-4, tags: ["sword_mark", "burst", "universal", "array_break"] },
  qian_kun_ding: { id: "qian_kun_ding", path: "martial", utilityScore: 63, standaloneWr: 0.2292, mcLift: -0.0366, tags: ["counter", "shield", "frontline"] },
  hongmeng_ruler: { id: "hongmeng_ruler", path: "mystic", utilityScore: 59, standaloneWr: 0.1146, mcLift: 0.0311, tags: ["sustain", "boss", "universal", "cleanse"] },
  xuanyuan_sword: { id: "xuanyuan_sword", path: "martial", utilityScore: 57, standaloneWr: 0.1771, mcLift: -0.0179, tags: ["burst", "crit", "martial"] },
  zi_jin_gourd: { id: "zi_jin_gourd", path: "immortal", utilityScore: 48.8, standaloneWr: 0.1667, mcLift: -0.034, tags: ["rage", "control", "universal"] },
  chaos_bell: { id: "chaos_bell", path: "martial", utilityScore: 48.6, standaloneWr: 0.125, mcLift: -6e-3, tags: ["spirit", "martial", "universal", "array_break"] },
  shi_shen_spear: { id: "shi_shen_spear", path: "martial", utilityScore: 48, standaloneWr: 0.1667, mcLift: -0.0363, tags: ["burst", "execute", "martial"] },
  dinghai_pearls: { id: "dinghai_pearls", path: "immortal", utilityScore: 46.2, standaloneWr: 0.125, mcLift: -0.013, tags: ["water_thunder", "rage"] },
  pangu_banner: { id: "pangu_banner", path: "immortal", utilityScore: 33.4, standaloneWr: 0.0833, mcLift: -0.0207, tags: ["burst", "immortal", "shield_break"] },
  ba_jiao_fan: { id: "ba_jiao_fan", path: "immortal", utilityScore: 32.2, standaloneWr: 0.1042, mcLift: -0.0388, tags: ["backline", "burst", "array_break"] },
  jin_jiao_scissors: { id: "jin_jiao_scissors", path: "martial", utilityScore: 26.4, standaloneWr: 0.125, mcLift: -0.0698, tags: ["execute", "early"] },
  taiji_scroll: { id: "taiji_scroll", path: "mystic", utilityScore: 22.6, standaloneWr: 0.0521, mcLift: -0.0304, tags: ["guardian", "sustain", "cleanse"] },
  fantian_yin: { id: "fantian_yin", path: "martial", utilityScore: 21, standaloneWr: 0.1042, mcLift: -0.0708, tags: ["shield", "early", "array_break"] },
  luo_shu_hetu: { id: "luo_shu_hetu", path: "mystic", utilityScore: 20.6, standaloneWr: 0.1042, mcLift: -0.072, tags: ["array", "cycle"] },
  feng_huo_banner: { id: "feng_huo_banner", path: "immortal", utilityScore: 16.4, standaloneWr: 0.1042, mcLift: -0.0841, tags: ["burn", "fire", "speed"] },
  merit_golden_lotus: { id: "merit_golden_lotus", path: "mystic", utilityScore: 13, standaloneWr: 0.0625, mcLift: -0.0649, tags: ["array", "sustain", "cleanse"] },
  jin_gang_zhuo: { id: "jin_gang_zhuo", path: "martial", utilityScore: 12.9, standaloneWr: 0.0625, mcLift: -0.0653, tags: ["counter", "frontline"] },
  ren_shen_branch: { id: "ren_shen_branch", path: "mystic", utilityScore: 12.7, standaloneWr: 0.0521, mcLift: -0.0589, tags: ["sustain"] },
  huang_jin_rope: { id: "huang_jin_rope", path: "mystic", utilityScore: 11, standaloneWr: 0.0729, mcLift: -0.0779, tags: ["cleanse", "control"] },
  yu_jing_bottle: { id: "yu_jing_bottle", path: "mystic", utilityScore: 0, standaloneWr: 0.0521, mcLift: -0.0952, tags: ["sustain"] }
};
var SCROLL_EMPIRICAL = {
  art_divine_focus: { id: "art_divine_focus", category: "art", utilityScore: 85, deckDeltaWr: 0.1056, soloDeltaWr: 0.1167, tags: ["art", "reusable", "burst"] },
  array_wuxing: { id: "array_wuxing", category: "array", utilityScore: 82.9, deckDeltaWr: 0.1444, soloDeltaWr: 0.0667, tags: ["array", "reaction"] },
  array_jiuqu: { id: "array_jiuqu", category: "array", utilityScore: 55.7, deckDeltaWr: 0.0889, soloDeltaWr: 0.05, tags: ["array", "control", "rage_drain"] },
  guard_tishen: { id: "guard_tishen", category: "guardian", utilityScore: 48.6, deckDeltaWr: 0.1, soloDeltaWr: 0.0167, tags: ["guardian", "save"] },
  array_zhuxian: { id: "array_zhuxian", category: "array", utilityScore: 47.1, deckDeltaWr: 0.0444, soloDeltaWr: 0.075, tags: ["array", "burst", "immortal"] },
  guard_qingxin: { id: "guard_qingxin", category: "guardian", utilityScore: 37.2, deckDeltaWr: 0.0778, soloDeltaWr: 83e-4, tags: ["guardian", "cleanse"] },
  guard_dinghai: { id: "guard_dinghai", category: "guardian", utilityScore: 37.1, deckDeltaWr: 0.0556, soloDeltaWr: 0.0333, tags: ["guardian", "boss_ult"] },
  art_break_array: { id: "art_break_array", category: "art", utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ["art", "array_break", "shield_break"] },
  array_bagua: { id: "array_bagua", category: "array", utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ["array", "counter", "martial"] },
  guard_jinguang: { id: "guard_jinguang", category: "guardian", utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ["guardian", "aoe_guard"] },
  guard_qimen: { id: "guard_qimen", category: "guardian", utilityScore: 31.5, deckDeltaWr: 0.0556, soloDeltaWr: 0.0167, tags: ["guardian", "backline_guard"] },
  array_liangyi: { id: "array_liangyi", category: "array", utilityScore: 28.6, deckDeltaWr: 0.0556, soloDeltaWr: 83e-4, tags: ["array", "sustain", "mystic"] },
  art_golden_elixir: { id: "art_golden_elixir", category: "art", utilityScore: 18.6, deckDeltaWr: 0.0222, soloDeltaWr: 0.0167, tags: ["art", "heal", "cleanse"] },
  art_shift_formation: { id: "art_shift_formation", category: "art", utilityScore: 17.1, deckDeltaWr: 0.0111, soloDeltaWr: 0.025, tags: ["art", "reusable", "reposition"] },
  art_aegis_bell: { id: "art_aegis_bell", category: "art", utilityScore: 15, deckDeltaWr: 0.0278, soloDeltaWr: 0, tags: ["art", "shield"] },
  art_spirit_breath: { id: "art_spirit_breath", category: "art", utilityScore: 12.8, deckDeltaWr: 0.0222, soloDeltaWr: 0, tags: ["art", "tempo"] },
  art_battle_drum: { id: "art_battle_drum", category: "art", utilityScore: 8.6, deckDeltaWr: -0.0111, soloDeltaWr: 0.025, tags: ["art", "rage"] },
  art_weak_curse: { id: "art_weak_curse", category: "art", utilityScore: 7.1, deckDeltaWr: 0, soloDeltaWr: 83e-4, tags: ["art", "debuff"] }
};
var EMPIRICAL_META_LINEUPS = [
  {
    id: "sword_metal",
    name: "\u8BDB\u4ED9\u5251\u9635\u738B\u724C\u6D41",
    shortName: "\u8BDB\u4ED9\u5251\u9635",
    archetype: "sword_metal",
    tier: "T0",
    formation: ["fuxi", "zhao_gongming", "tieshan", "hong_haier", "tongtian", "laojun"],
    treasures: ["annihilation_mill", "jade_disc_fate", "zhuxian_sword_map", "zi_jin_gourd"],
    scrolls: ["array_wuxing", "art_divine_focus", "array_jiuqu", "art_weak_curse"],
    heldOutWr: 0.9183,
    f80_95Wr: 0.8819,
    maxFloorGe50Wr: 112,
    avgRounds: 8.61,
    applicableScenarios: ["\u65E0\u5C3D\u9AD8\u5C42\u6781\u9650\u51B2\u5C42\uFF08F60\u2013F112\uFF09", "\u9AD8\u9632\u9996\u9886\u771F\u4F24\u7834\u9632\u653B\u575A"],
    coreStrategy: "\u4ED9\u6CD53\u7384\u90531\u5171\u9E23\uFF0C\u7EA2\u5B69\u513F\u94FA\u707C\u70E7\u914D\u5408\u901A\u5929\u771F\u706B\u7194\u7532\u4E0E\u5251\u5370\u7206\u53D1\uFF0C\u8D75\u516C\u660E\u4E0E\u94C1\u6247\u53CC\u63A7\u6012\uFF0C\u8001\u541B\u7A33\u8840\u51C0\u5316\u3002",
    strengths: ["\u5168\u7248\u672C\u5B9E\u8BC1\u80DC\u7387\u7B2C\u4E00\uFF0891.8%\uFF09", "\u6781\u5883\u51B2\u5C42\u81F3 112 \u91CD\u5929", "\u6C34\u96F7\u4E0E\u706B\u91D1\u53CC\u53CD\u5E94\u9AD8\u9891\u89E6\u53D1"],
    caution: "\u9AD8\u5C42\u9762\u5BF9\u6258\u5854\u674E\u9756\u4E0E\u897F\u884C\u62A4\u6CD5\u65F6\uFF0C\u6CE8\u610F\u9884\u7559\u901A\u5929\u6216\u94C1\u6247\u4E13\u5C5E\u724C\u7834\u9635\u4E0E\u63A7\u6012\u3002",
    hardestCounters: ["\u897F\u884C\u62A4\u6CD5", "\u64CE\u5929\u53CD\u6208", "\u711A\u91D1\u88C2\u7532"],
    substitutes: {
      0: [
        { id: "nuwa", role: "support", fitScore: 52.15, avgPairLift: 0.0201 },
        { id: "baize", role: "support", fitScore: 47.49, avgPairLift: -2e-4 },
        { id: "jiang_ziya", role: "support", fitScore: 44.94, avgPairLift: 77e-4 }
      ],
      1: [
        { id: "nezha", role: "warrior", fitScore: 49.58, avgPairLift: 24e-4 },
        { id: "pangu", role: "tank", fitScore: 45.25, avgPairLift: -21e-4 },
        { id: "niu_mowang", role: "warrior", fitScore: 41.3, avgPairLift: 29e-4 }
      ],
      2: [
        { id: "wen_zhong", role: "mage", fitScore: 53.44, avgPairLift: 4e-4 },
        { id: "yunxiao", role: "mage", fitScore: 52.06, avgPairLift: 65e-4 },
        { id: "yuanshi", role: "mage", fitScore: 49.44, avgPairLift: -63e-4 }
      ],
      3: [
        { id: "wen_zhong", role: "mage", fitScore: 54.6, avgPairLift: 33e-4 },
        { id: "yunxiao", role: "mage", fitScore: 51.4, avgPairLift: 49e-4 },
        { id: "yuanshi", role: "mage", fitScore: 50.79, avgPairLift: -29e-4 }
      ],
      4: [
        { id: "wen_zhong", role: "mage", fitScore: 52.15, avgPairLift: -29e-4 },
        { id: "yunxiao", role: "mage", fitScore: 49.92, avgPairLift: 12e-4 },
        { id: "yuanshi", role: "mage", fitScore: 49.01, avgPairLift: -74e-4 }
      ],
      5: [
        { id: "nuwa", role: "support", fitScore: 54.06, avgPairLift: 0.0248 },
        { id: "baize", role: "support", fitScore: 46.7, avgPairLift: -21e-4 },
        { id: "jiang_ziya", role: "support", fitScore: 46.42, avgPairLift: 0.0113 }
      ]
    }
  },
  {
    id: "control_drain",
    name: "\u63A7\u573A\u65AD\u6012\u538B\u5236\u6D41",
    shortName: "\u63A7\u573A\u65AD\u6012",
    archetype: "control_drain",
    tier: "T0",
    formation: ["yuanshi", "laojun", "wen_zhong", "fuxi", "zhao_gongming", "baize"],
    treasures: ["annihilation_mill", "zhuxian_sword_map", "jade_disc_fate", "dinghai_pearls"],
    scrolls: ["art_spirit_breath", "art_divine_focus", "art_shift_formation", "array_zhuxian"],
    heldOutWr: 0.9033,
    f80_95Wr: 0.8889,
    maxFloorGe50Wr: 110,
    avgRounds: 8.49,
    applicableScenarios: ["\u538B\u5236\u9996\u9886\u7EDD\u6280\u8282\u594F", "\u4E0D\u4F9D\u8D56\u707C\u70E7\u7684\u6CDB\u7528\u63A7\u573A\u4F53\u7CFB"],
    coreStrategy: "\u8D75\u516C\u660E\u6F6E\u6E7F\u63A5\u95FB\u4EF2\u4E0E\u5143\u59CB\u96F7\u51FB\u611F\u7535\u56DE\u6012\uFF0C\u767D\u6CFD\u4F0F\u7FB2\u53CC\u7834\u7EFD\u62C9\u6EE1\u66B4\u51FB\u7206\u53D1\uFF0C\u5168\u7A0B\u5C01\u9501\u654C\u65B9\u7EDD\u6280\u3002",
    strengths: ["F80\u201395 \u9AD8\u5C42\u80DC\u7387\u6700\u9AD8\uFF0888.9%\uFF09", "\u4E09\u9635\u8425\u7F81\u7ECA\u9F50\u53D1\u3001\u63A8\u56FE\u8282\u594F\u6781\u5FEB", "\u4E0D\u4F9D\u8D56\u707C\u70E7\uFF0C\u6CDB\u7528\u6027\u6781\u4F73"],
    caution: "\u9762\u5BF9\u897F\u884C\u62A4\u6CD5\u89E3\u63A7\u6216\u64CE\u5929\u53CD\u6208\u53CD\u4F24\u65F6\uFF0C\u4F18\u5148\u7528\u706D\u4E16\u5927\u78E8\u4E0E\u5175\u4E3B\u52A0\u6301\u96C6\u706B\u70B9\u7834\u6838\u5FC3\u3002",
    hardestCounters: ["\u897F\u884C\u62A4\u6CD5", "\u64CE\u5929\u53CD\u6208", "\u6148\u822A\u6E21\u5384"],
    substitutes: {
      0: [
        { id: "hong_haier", role: "mage", fitScore: 73.55, avgPairLift: -82e-4 },
        { id: "tongtian", role: "mage", fitScore: 64.92, avgPairLift: 25e-4 },
        { id: "yunxiao", role: "mage", fitScore: 54.16, avgPairLift: 0.0118 }
      ],
      1: [
        { id: "hong_haier", role: "mage", fitScore: 62.63, avgPairLift: -0.018 },
        { id: "tongtian", role: "mage", fitScore: 55.7, avgPairLift: -31e-4 },
        { id: "yunxiao", role: "mage", fitScore: 49.07, avgPairLift: 0.0166 }
      ],
      2: [
        { id: "hong_haier", role: "mage", fitScore: 74.26, avgPairLift: -64e-4 },
        { id: "tongtian", role: "mage", fitScore: 64.96, avgPairLift: 26e-4 },
        { id: "yunxiao", role: "mage", fitScore: 51.75, avgPairLift: 58e-4 }
      ],
      3: [
        { id: "hong_haier", role: "mage", fitScore: 65.07, avgPairLift: -0.0119 },
        { id: "tongtian", role: "mage", fitScore: 57.23, avgPairLift: 8e-4 },
        { id: "yunxiao", role: "mage", fitScore: 46.94, avgPairLift: 0.0112 }
      ],
      4: [
        { id: "pangu", role: "tank", fitScore: 49.18, avgPairLift: 77e-4 },
        { id: "nezha", role: "warrior", fitScore: 48.62, avgPairLift: 1e-4 },
        { id: "hong_haier", role: "mage", fitScore: 44.9, avgPairLift: -0.0173 }
      ],
      5: [
        { id: "hong_haier", role: "mage", fitScore: 65.03, avgPairLift: -0.012 },
        { id: "tongtian", role: "mage", fitScore: 56.52, avgPairLift: -1e-3 },
        { id: "yunxiao", role: "mage", fitScore: 47.5, avgPairLift: 0.0127 }
      ]
    }
  },
  {
    id: "budget_non_origin",
    name: "\u65E0\u592A\u521D\u5E73\u6C11\u6218\u795E\u9635",
    shortName: "\u65E0\u592A\u521D\u6218\u795E",
    archetype: "budget_non_origin",
    tier: "T0",
    formation: ["zhao_gongming", "nezha", "wen_zhong", "hong_haier", "baize", "jiang_ziya"],
    treasures: ["qian_kun_ding", "annihilation_mill", "zi_jin_gourd", "jade_disc_fate"],
    scrolls: ["array_wuxing", "art_golden_elixir", "art_break_array", "array_liangyi"],
    heldOutWr: 0.8917,
    f80_95Wr: 0.8264,
    maxFloorGe50Wr: 112,
    avgRounds: 9.92,
    applicableScenarios: ["\u96F6\u592A\u521D\u5F00\u8352\u4E0E\u4E2D\u540E\u671F\u8FC7\u6E21", "\u5929\u66DC\u4E0E\u795E\u54C1\u4F4E\u6210\u672C\u9AD8\u4E0A\u9650"],
    coreStrategy: "\u96F6\u592A\u521D\u5374\u62E5\u6709\u4E09\u624D\u5F52\u5143 2-1-1 \u5171\u9E23\uFF0C\u6C34\u96F7\u611F\u7535\u4E0E\u706B\u91D1\u7194\u7532\u9F50\u9E23\uFF0C\u54EA\u5412+\u7834\u9635\u7384\u5149\u9525\u53CC\u4FDD\u9669\u7834\u9635\u3002",
    strengths: ["\u65E0\u9700\u4EFB\u4F55\u592A\u521D\u795E\u5C06\uFF08\u80DC\u7387 89.2%\uFF09", "\u51B2\u5C42\u4E0A\u9650\u540C\u6837\u76F4\u8FBE 112 \u91CD\u5929", "\u81EA\u5E26\u7834\u9635\u4E0E\u53CC\u4F53\u7CFB\u4E94\u884C\u8054\u52A8"],
    caution: "\u9047\u5230\u6148\u822A\u6E21\u5384\u4E0E\u897F\u884C\u62A4\u6CD5\u7B49\u9AD8\u56DE\u590D\u654C\u519B\u65F6\uFF0C\u5B9C\u96C6\u4E2D\u7EA2\u5B69\u513F\u4E0E\u54EA\u5412\u7206\u53D1\u901F\u7834\u540E\u6392\u3002",
    hardestCounters: ["\u6148\u822A\u6E21\u5384", "\u897F\u884C\u62A4\u6CD5", "\u4E24\u4EEA\u7384\u7532"],
    substitutes: {
      0: [
        { id: "pangu", role: "tank", fitScore: 50.03, avgPairLift: 99e-4 },
        { id: "tongtian", role: "mage", fitScore: 40.52, avgPairLift: 4e-3 },
        { id: "niu_mowang", role: "warrior", fitScore: 39.27, avgPairLift: -22e-4 }
      ],
      1: [
        { id: "pangu", role: "tank", fitScore: 48.64, avgPairLift: 64e-4 },
        { id: "tongtian", role: "mage", fitScore: 41.33, avgPairLift: 6e-3 },
        { id: "niu_mowang", role: "warrior", fitScore: 41.07, avgPairLift: 23e-4 }
      ],
      2: [
        { id: "tongtian", role: "mage", fitScore: 66.48, avgPairLift: 64e-4 },
        { id: "yunxiao", role: "mage", fitScore: 51.26, avgPairLift: 46e-4 },
        { id: "yuanshi", role: "mage", fitScore: 50.9, avgPairLift: -26e-4 }
      ],
      3: [
        { id: "tongtian", role: "mage", fitScore: 65.35, avgPairLift: 36e-4 },
        { id: "yunxiao", role: "mage", fitScore: 54.43, avgPairLift: 0.0125 },
        { id: "yuanshi", role: "mage", fitScore: 53.74, avgPairLift: 45e-4 }
      ],
      4: [
        { id: "tongtian", role: "mage", fitScore: 58.04, avgPairLift: 28e-4 },
        { id: "fuxi", role: "support", fitScore: 56.12, avgPairLift: -1e-3 },
        { id: "nuwa", role: "support", fitScore: 50.34, avgPairLift: 0.0155 }
      ],
      5: [
        { id: "tongtian", role: "mage", fitScore: 56.21, avgPairLift: -18e-4 },
        { id: "fuxi", role: "support", fitScore: 55.16, avgPairLift: -34e-4 },
        { id: "nuwa", role: "support", fitScore: 51.5, avgPairLift: 0.0185 }
      ]
    }
  },
  {
    id: "burn_melt",
    name: "\u4E09\u6627\u711A\u5929\u8FDE\u643A\u6D41",
    shortName: "\u4E09\u6627\u711A\u5929",
    archetype: "burn_melt",
    tier: "T0",
    formation: ["hong_haier", "nezha", "niu_mowang", "wen_zhong", "yunxiao", "laojun"],
    treasures: ["annihilation_mill", "jade_disc_fate", "qian_kun_ding", "feng_huo_banner"],
    scrolls: ["art_shift_formation", "art_divine_focus", "array_bagua", "array_wuxing"],
    heldOutWr: 0.8917,
    f80_95Wr: 0.8264,
    maxFloorGe50Wr: 112,
    avgRounds: 10.25,
    applicableScenarios: ["\u9AD8\u8840\u9996\u9886\u707C\u70E7\u878D\u89E3", "\u5FEB\u901F\u7834\u76FE\u538B\u8840\u63A8\u8FDB"],
    coreStrategy: "\u7EA2\u5B69\u513F\u4E0E\u54EA\u5412\u53CC\u706B\u53E0\u70E7\uFF0C\u725B\u9B54\u738B\u91CD\u51FB\u89E6\u53D1\u9707\u5CB3\u5D29\u5CA9\u53CC\u500D\u7834\u76FE\uFF0C\u4E91\u9704\u95FB\u4EF2\u6C34\u96F7\u63A7\u6012\uFF0C\u4E09\u9635\u8425\u5171\u9E23\u9F50\u5F00\u3002",
    strengths: ["\u9AD8\u76FE\u9996\u9886\u514B\u661F\uFF08\u53CC\u500D\u7834\u76FE+\u771F\u4F24\uFF09", "\u9610/\u622A/\u897F\u4E09\u9635\u8425\u7F81\u7ECA+\u4E09\u624D\u5F52\u5143", "F40\u201375 \u80DC\u7387\u9AD8\u8FBE 100%"],
    caution: "\u9AD8\u5C42\u9762\u5BF9\u6258\u5854\u674E\u9756\u6216\u9AD8\u51C0\u5316\u9635\u5BB9\u65F6\u6709\u8D85\u65F6\u538B\u529B\uFF0C\u6CE8\u610F\u7559\u725B\u9B54\u738B\u4E0E\u54EA\u5412\u7EDD\u6280\u7834\u76FE\u3002",
    hardestCounters: ["\u897F\u884C\u62A4\u6CD5", "\u4E07\u5996\u8680\u9AA8", "\u4E24\u4EEA\u7384\u7532"],
    substitutes: {
      0: [
        { id: "tongtian", role: "mage", fitScore: 63.86, avgPairLift: -2e-4 },
        { id: "yuanshi", role: "mage", fitScore: 56.06, avgPairLift: 0.0102 },
        { id: "fuxi", role: "support", fitScore: 53.87, avgPairLift: 0.0109 }
      ],
      1: [
        { id: "zhao_gongming", role: "warrior", fitScore: 58.57, avgPairLift: 65e-4 },
        { id: "pangu", role: "tank", fitScore: 47.25, avgPairLift: 29e-4 },
        { id: "tongtian", role: "mage", fitScore: 39.83, avgPairLift: 23e-4 }
      ],
      2: [
        { id: "zhao_gongming", role: "warrior", fitScore: 58.54, avgPairLift: 65e-4 },
        { id: "pangu", role: "tank", fitScore: 47.75, avgPairLift: 42e-4 },
        { id: "tongtian", role: "mage", fitScore: 41.07, avgPairLift: 53e-4 }
      ],
      3: [
        { id: "tongtian", role: "mage", fitScore: 64.99, avgPairLift: 26e-4 },
        { id: "yuanshi", role: "mage", fitScore: 53.22, avgPairLift: 31e-4 },
        { id: "fuxi", role: "support", fitScore: 52.74, avgPairLift: 81e-4 }
      ],
      4: [
        { id: "tongtian", role: "mage", fitScore: 61.99, avgPairLift: -48e-4 },
        { id: "yuanshi", role: "mage", fitScore: 52.04, avgPairLift: 2e-4 },
        { id: "fuxi", role: "support", fitScore: 51.11, avgPairLift: 4e-3 }
      ],
      5: [
        { id: "fuxi", role: "support", fitScore: 58.86, avgPairLift: 59e-4 },
        { id: "tongtian", role: "mage", fitScore: 55.72, avgPairLift: -3e-3 },
        { id: "nuwa", role: "support", fitScore: 51.14, avgPairLift: 0.0175 }
      ]
    }
  },
  {
    id: "water_thunder",
    name: "\u6C34\u96F7\u611F\u7535\u56DE\u6012\u6D41",
    shortName: "\u6C34\u96F7\u611F\u7535",
    archetype: "water_thunder",
    tier: "T0",
    formation: ["yunxiao", "zhao_gongming", "wen_zhong", "fuxi", "yuanshi", "laojun"],
    treasures: ["dinghai_pearls", "jade_disc_fate", "annihilation_mill", "zhuxian_sword_map"],
    scrolls: ["art_weak_curse", "art_divine_focus", "array_wuxing", "art_aegis_bell"],
    heldOutWr: 0.8883,
    f80_95Wr: 0.8472,
    maxFloorGe50Wr: 112,
    avgRounds: 9.09,
    applicableScenarios: ["\u4E2D\u9AD8\u5C42\u7FA4\u653B\u6E05\u573A\u4E0E\u5168\u961F\u9AD8\u901F\u56DE\u6012", "\u514B\u5236\u654C\u65B9\u591A\u5355\u4F4D\u94FA\u573A"],
    coreStrategy: "\u4E91\u9704\u4E0E\u8D75\u516C\u660E\u53CC\u6F6E\u6E7F\u63A7\u6012\uFF0C\u95FB\u4EF2\u3001\u5143\u59CB\u3001\u4F0F\u7FB2\u4E09\u96F7\u8F70\u51FB\u9AD8\u9891\u89E6\u53D1\u6C34\u96F7\u611F\u7535\uFF0C\u5B9A\u6D77\u795E\u73E0\u653E\u5927\u8FDE\u9501\u56DE\u6012\u3002",
    strengths: ["\u5168\u961F\u6012\u6C14\u5FAA\u73AF\u6700\u5FEB\uFF08F40\u201355 \u5747 4 \u8F6E\uFF09", "\u622A\u6559 3 \u4EBA + \u9610\u6559 2 \u4EBA\u53CC\u7F81\u7ECA", "\u7FA4\u4F53\u6E05\u573A\u6548\u7387\u9876\u5C16"],
    caution: "\u9762\u5BF9\u674E\u9756\u9AD8\u6297\u6216\u5F3A\u89E3\u63A7\u654C\u519B\u65F6\uFF0C\u53EF\u7528\u5175\u4E3B\u52A0\u6301\u96C6\u4E2D\u538B\u4F4E\u4E3B\u76EE\u6807\u9632\u7EBF\u3002",
    hardestCounters: ["\u897F\u884C\u62A4\u6CD5", "\u4E07\u5996\u8680\u9AA8", "\u4E24\u4EEA\u7384\u7532"],
    substitutes: {
      0: [
        { id: "hong_haier", role: "mage", fitScore: 72.03, avgPairLift: -0.012 },
        { id: "tongtian", role: "mage", fitScore: 63.52, avgPairLift: -1e-3 },
        { id: "tieshan", role: "mage", fitScore: 44.58, avgPairLift: -6e-3 }
      ],
      1: [
        { id: "nezha", role: "warrior", fitScore: 49.45, avgPairLift: 21e-4 },
        { id: "pangu", role: "tank", fitScore: 48.85, avgPairLift: 69e-4 },
        { id: "hong_haier", role: "mage", fitScore: 46.63, avgPairLift: -0.0129 }
      ],
      2: [
        { id: "hong_haier", role: "mage", fitScore: 75.99, avgPairLift: -2e-3 },
        { id: "tongtian", role: "mage", fitScore: 66.51, avgPairLift: 65e-4 },
        { id: "tieshan", role: "mage", fitScore: 46.73, avgPairLift: -6e-4 }
      ],
      3: [
        { id: "hong_haier", role: "mage", fitScore: 66.8, avgPairLift: -75e-4 },
        { id: "tongtian", role: "mage", fitScore: 58.79, avgPairLift: 46e-4 },
        { id: "baize", role: "support", fitScore: 50.18, avgPairLift: 66e-4 }
      ],
      4: [
        { id: "hong_haier", role: "mage", fitScore: 75.28, avgPairLift: -38e-4 },
        { id: "tongtian", role: "mage", fitScore: 66.47, avgPairLift: 64e-4 },
        { id: "tieshan", role: "mage", fitScore: 45.83, avgPairLift: -29e-4 }
      ],
      5: [
        { id: "hong_haier", role: "mage", fitScore: 64.36, avgPairLift: -0.0136 },
        { id: "tongtian", role: "mage", fitScore: 57.25, avgPairLift: 8e-4 },
        { id: "baize", role: "support", fitScore: 49.4, avgPairLift: 46e-4 }
      ]
    }
  },
  {
    id: "nuwa_protect",
    name: "\u5973\u5A32\u7075\u5951\u62A4\u9635\u6D41",
    shortName: "\u5973\u5A32\u7075\u5951",
    archetype: "nuwa_protect",
    tier: "T0",
    formation: ["yuanshi", "zhao_gongming", "wen_zhong", "nuwa", "fuxi", "tongtian"],
    treasures: ["annihilation_mill", "zhuxian_sword_map", "jade_disc_fate", "dinghai_pearls"],
    scrolls: ["guard_jinguang", "art_battle_drum", "array_wuxing", "array_zhuxian"],
    heldOutWr: 0.8733,
    f80_95Wr: 0.7917,
    maxFloorGe50Wr: 110,
    avgRounds: 9.36,
    applicableScenarios: ["\u5973\u5A32\u901A\u5929\u8865\u5929\u7075\u5951\u4FDD\u6838", "\u9AD8\u538B\u751F\u5B58\u4E0E\u9632\u66B4\u6BD9\u7A33\u63A8"],
    coreStrategy: "\u5973\u5A32\u7CBE\u51C6\u7ED1\u5B9A\u901A\u5929\u6559\u4E3B\u7ED3\u6210\u8865\u5929\u5951\uFF0C\u63D0\u4F9B\u6301\u7EED\u6025\u6551\u4E0E\u589E\u4F24\uFF0C\u8D75\u516C\u660E\u95FB\u4EF2\u611F\u7535\u63A7\u6012\u62A4\u822A\u7206\u53D1\u3002",
    strengths: ["\u9632\u66B4\u6BD9\u5BB9\u9519\u6781\u9AD8\uFF08\u5973\u5A32\u8865\u5929\u6551\u573A\uFF09", "\u622A\u6559 3 \u4EBA + \u6D2A\u8352\u53E4\u795E 2 \u4EBA\u7F81\u7ECA", "\u63A8\u56FE\u7A33\u5065\uFF0C\u4E2D\u9AD8\u5C42\u901A\u5403"],
    caution: "\u5207\u5FCC\u518D\u914D\u7B2C\u4E8C\u540D\u7EAF\u5976\u5988\uFF0C\u786E\u4FDD\u901A\u5929\u7B49\u6838\u5FC3\u8F93\u51FA\u5145\u8DB3\u4EE5\u514D\u9677\u5165\u9AD8\u5C42\u56DE\u5408\u8D85\u65F6\u3002",
    hardestCounters: ["\u897F\u884C\u62A4\u6CD5", "\u4E07\u5996\u8680\u9AA8", "\u4E24\u4EEA\u7384\u7532"],
    substitutes: {
      0: [
        { id: "hong_haier", role: "mage", fitScore: 79.5, avgPairLift: 67e-4 },
        { id: "yunxiao", role: "mage", fitScore: 54.02, avgPairLift: 0.0114 },
        { id: "tieshan", role: "mage", fitScore: 46.5, avgPairLift: -12e-4 }
      ],
      1: [
        { id: "hong_haier", role: "mage", fitScore: 50.85, avgPairLift: -24e-4 },
        { id: "nezha", role: "warrior", fitScore: 48.3, avgPairLift: -7e-4 },
        { id: "pangu", role: "tank", fitScore: 45.16, avgPairLift: -23e-4 }
      ],
      2: [
        { id: "hong_haier", role: "mage", fitScore: 80.21, avgPairLift: 85e-4 },
        { id: "yunxiao", role: "mage", fitScore: 51.61, avgPairLift: 54e-4 },
        { id: "tieshan", role: "mage", fitScore: 47.41, avgPairLift: 1e-3 }
      ],
      3: [
        { id: "hong_haier", role: "mage", fitScore: 63.98, avgPairLift: -0.0146 },
        { id: "yunxiao", role: "mage", fitScore: 50.14, avgPairLift: 0.0192 },
        { id: "baize", role: "support", fitScore: 48.91, avgPairLift: 34e-4 }
      ],
      4: [
        { id: "hong_haier", role: "mage", fitScore: 71.02, avgPairLift: 3e-3 },
        { id: "baize", role: "support", fitScore: 50.8, avgPairLift: 81e-4 },
        { id: "yunxiao", role: "mage", fitScore: 46.79, avgPairLift: 0.0109 }
      ],
      5: [
        { id: "hong_haier", role: "mage", fitScore: 76.63, avgPairLift: -5e-4 },
        { id: "yunxiao", role: "mage", fitScore: 53.3, avgPairLift: 96e-4 },
        { id: "tieshan", role: "mage", fitScore: 44.2, avgPairLift: -7e-3 }
      ]
    }
  }
];
var TAG_ARRAY_BREAK = 1;
var TAG_SHIELD_BREAK = 2;
var TAG_CLEANSE = 4;
var TAG_BACKLINE_SNIPE = 8;
var TAG_RAGE_DRAIN = 16;
var TAG_RAGE_BATTERY = 32;
var ELEM_INDEX = { metal: 0, wood: 1, water: 2, fire: 3, earth: 4, thunder: 5 };
var FACTION_INDEX = { primordial: 0, chan: 1, jie: 2, west: 3 };
var ASCENT_MULT = { gold: 1.27, prism: 1.32, legend: 1.39, origin: 1.29 };
var MAX_LV50_SCALE = (1 + 49 * 0.088) * (1 + 4 * 0.14) * (1 + 4 * 0.16) * 1.32;
var PURE_HEALERS = { nuwa: 1, guanyin: 1, tang_sanzang: 1 };
var PURE_DEFENDERS = { sha_wujing: 1, zhu_bajie: 1, ao_bing: 1 };
var HEAVY_SHIELD_ENEMIES = {
  boss_aobing: 1,
  boss_lijing: 1,
  boss_niumowang: 1,
  enemy_sky_guard: 1,
  ao_bing: 1,
  pangu: 1,
  sha_wujing: 1,
  guanyin: 1
};
var BACKLINE_SNIPER_ENEMIES = { enemy_thunder_warden: 1, yang_jian: 1, hou_yi: 1 };
var HEAVY_DEBUFF_ENEMIES = {
  boss_lijing: 1,
  boss_wenzhong: 1,
  boss_luohou: 1,
  wen_zhong: 1,
  shen_gongbao: 1,
  hong_haier: 1,
  yunxiao: 1,
  tieshan: 1,
  enemy_chaos_fiend: 1,
  enemy_thunder_warden: 1,
  baize: 1,
  yuanshi: 1
};
var HEALER_ENEMIES = {
  enemy_fox_spirit: 1,
  guanyin: 1,
  nuwa: 1,
  tang_sanzang: 1,
  laojun: 1,
  baize: 1
};
var COLUMN_LOCK_ENEMIES = { boss_niumowang: 1, enemy_chaos_fiend: 1, ao_bing: 1, niu_mowang: 1 };
var AOE_ULT_BOSSES = {
  boss_aobing: 1,
  boss_niumowang: 1,
  boss_lijing: 1,
  boss_wenzhong: 1,
  boss_luohou: 1
};
var PHASE2_ARRAY_BOSSES = { boss_wenzhong: 1, boss_luohou: 1, boss_lijing: 1 };
var ELEMENT_COUNTER_MAP = {
  fire: "water",
  metal: "fire",
  wood: "metal",
  earth: "wood",
  water: "earth"
};
var ENDLESS_COMPANY_HINTS = {
  \u6CA7\u6D77\u5F15\u96F7: {
    focus: "\u9632\u95FB\u4EF2\u501F\u6C34\u96F7\u611F\u7535\u56DE\u6012\uFF0C\u4F18\u5148\u51C0\u5316\u6F6E\u6E7F\u5E76\u538B\u5236\u654C\u65B9\u96F7\u7CFB",
    caution: "\u7559\u597D\u6E05\u5FC3\u7389\u955C\u8BC0\u6216\u51C0\u5316\u624B\u724C\uFF0C\u907F\u514D\u88AB\u654C\u65B9\u6C34\u96F7\u8FDE\u7EED\u5237\u6EE1\u6012\u6C14\u3002",
    preferScrolls: ["guard_qingxin", "art_break_array", "array_jiuqu"],
    preferTags: ["cleanse", "rage_drain"]
  },
  \u4E09\u6627\u8FDE\u8425: {
    focus: "\u5206\u6563\u540C\u5217\u6297\u70E7\u5E76\u5FEB\u901F\u538B\u4F4E\u7EA2\u5B69\u513F\u4E0E\u94C1\u6247\u8F93\u51FA",
    caution: "\u654C\u65B9\u707C\u70E7\u4F1A\u8513\u5EF6\u540C\u5217\uFF0C\u4F18\u5148\u63A7\u6012\u6216\u6E05\u51CF\u76CA\u907F\u514D\u6301\u7EED\u6389\u8840\u3002",
    preferScrolls: ["guard_qingxin", "guard_dinghai", "art_break_array"],
    preferTags: ["cleanse", "rage_drain", "carry"]
  },
  \u4E24\u4EEA\u7384\u7532: {
    focus: "\u9AD8\u76FE\u9635\u5730\u6218\uFF0C\u91CD\u7834\u76FE\u4E0E\u706D\u4E16\u5927\u78E8\u524A\u76FE\u518D\u96C6\u706B\u6556\u4E19\u540E\u6392",
    caution: "\u4E24\u4EEA\u7384\u7532\u53E0\u76FE\u6781\u539A\uFF0C\u52A1\u5FC5\u5148\u7834\u654C\u9635\u4E0E\u62A4\u76FE\u518D\u503E\u6CFB\u4E3B\u529B\u7EDD\u6280\u3002",
    preferScrolls: ["art_break_array", "array_wuxing", "art_divine_focus"],
    preferTags: ["shield_break", "array_break", "carry"]
  },
  \u7A7F\u4E91\u730E\u9635: {
    focus: "\u6768\u622C\u540E\u7FBF\u4E13\u5207\u540E\u6392\uFF0C\u7528\u5947\u95E8\u622A\u5F71\u4E0E\u524D\u6392\u627F\u4F24\u62A4\u4F4F\u6838\u5FC3",
    caution: "\u5947\u95E8\u622A\u5F71\u9635\u4E0E\u524D\u6392\u76D8\u53E4/\u62A4\u76FE\u53EF\u6709\u6548\u5316\u89E3\u654C\u65B9\u7A7F\u6392\u70B9\u6740\u3002",
    preferScrolls: ["guard_qimen", "guard_tishen", "art_break_array"],
    preferTags: ["protect", "carry"]
  },
  \u9006\u6D41\u65AD\u6CD5: {
    focus: "\u4E91\u9704\u4E0E\u8D75\u516C\u660E\u9AD8\u9891\u524A\u6012\uFF0C\u9700\u914D\u56DE\u6012\u8F85\u52A9\u6216\u9AD8\u5FAA\u73AF\u4E13\u5C5E\u724C\u62A2\u8282\u594F",
    caution: "\u4FDD\u7559\u56DE\u6012\u6216\u9AD8\u7206\u53D1\u4E13\u5C5E\u724C\u62A2\u5148\u51FA\u624B\uFF0C\u9632\u6B62\u4E3B\u529B\u88AB\u8FDE\u7EED\u65AD\u6012\u3002",
    preferScrolls: ["art_spirit_breath", "art_divine_focus", "array_wuxing"],
    preferTags: ["rage_battery", "carry"]
  },
  \u8865\u5929\u7075\u5951: {
    focus: "\u5973\u5A32\u9AD8\u56DE\u590D\u62D6\u56DE\u5408\uFF0C\u9700\u9AD8\u7206\u53D1\u4E0E\u63A7\u6012\u538B\u5236\u907F\u514D\u9677\u5165\u8D85\u65F6",
    caution: "\u5207\u5FCC\u5806\u53E0\u8FC7\u591A\u7EAF\u5B88\u5FA1\u8F85\u52A9\uFF0C\u4FDD\u6301\u9AD8\u8F93\u51FA\u4E0E\u63A7\u6012\u901F\u7834\u540E\u6392\u5973\u5A32\u3002",
    preferScrolls: ["art_divine_focus", "array_jiuqu", "art_break_array"],
    preferTags: ["carry", "backline_snipe", "rage_drain"]
  },
  \u91D1\u9E23\u5251\u96E8: {
    focus: "\u901A\u5929\u7EED\u5251\u5370\u53E0\u52A0\u7206\u53D1\uFF0C\u4F18\u5148\u63A7\u6012\u51C0\u5316\u5E76\u4F0F\u7F6E\u62A4\u6CD5\u9632\u66B4\u6BD9",
    caution: "\u5B9A\u6D77\u9547\u9B42\u5370\u4E0E\u6E05\u5FC3\u7389\u955C\u8BC0\u53EF\u6253\u65AD\u91D1\u7CFB\u7206\u53D1\u94FE\uFF0C\u9632\u5251\u5370\u53E0\u5C42\u79D2\u6740\u3002",
    preferScrolls: ["guard_dinghai", "guard_qingxin", "array_jiuqu"],
    preferTags: ["rage_drain", "cleanse"]
  },
  \u4E07\u5996\u8680\u9AA8: {
    focus: "\u7533\u516C\u8C79\u4E0E\u767D\u6CFD\u591A\u51CF\u76CA\u53E0\u52A0\u7834\u6CD5\uFF0C\u5FC5\u5E26\u51C0\u5316\u4E0E\u9AD8\u9891\u7206\u53D1\u901F\u6218",
    caution: "\u53CA\u65F6\u89E6\u53D1\u6E05\u5FC3\u7389\u955C\u8BC0\u6216\u8001\u541B/\u5973\u5A32\u51C0\u5316\uFF0C\u9632\u6B62\u654C\u65B9\u53E0\u52A0\u7834\u7EFD\u7834\u9632\u3002",
    preferScrolls: ["guard_qingxin", "art_divine_focus", "array_wuxing"],
    preferTags: ["cleanse", "carry"]
  },
  \u6467\u57CE\u7834\u9635: {
    focus: "\u725B\u9B54\u738B\u7834\u76FE\u8FFD\u51FB\u6781\u75DB\uFF0C\u9760\u63A7\u6012\u4E0E\u66FF\u8EAB\u4FDD\u547D\u7A33\u4F4F\u524D\u6392\u9632\u7EBF",
    caution: "\u725B\u9B54\u738B\u7834\u76FE\u4F1A\u56DE\u6012\u8FFD\u771F\u4F24\uFF0C\u524D\u6392\u8840\u7EBF\u5371\u6025\u65F6\u9760\u62A4\u6CD5\u4E0E\u63A7\u6012\u515C\u5E95\u3002",
    preferScrolls: ["guard_tishen", "guard_dinghai", "array_jiuqu"],
    preferTags: ["rage_drain", "carry"]
  },
  \u6148\u822A\u6E21\u5384: {
    focus: "\u6148\u822A\u6EA2\u51FA\u7597\u8F6C\u76FE\u6781\u6613\u62D6\u8D85\u65F6\uFF0C\u5FC5\u987B\u62C9\u6EE1\u7834\u76FE\u7206\u53D1\u4E0E\u524A\u6012",
    caution: "\u4F18\u5148\u96C6\u4E2D\u706B\u529B\u70B9\u7834\u6838\u5FC3\uFF0C\u907F\u514D\u5E73\u644A\u4F24\u5BB3\u8BA9\u6148\u822A\u8FDE\u7EED\u62AC\u76FE\u62D6\u6EE1 20 \u8F6E\u3002",
    preferScrolls: ["art_divine_focus", "array_wuxing", "array_jiuqu"],
    preferTags: ["carry", "shield_break", "rage_drain"]
  },
  \u516B\u5366\u5929\u7F5A: {
    focus: "\u4F0F\u7FB2\u62A4\u9635\u52A0\u5143\u59CB\u9A71\u6563\uFF0C\u5148\u7834\u654C\u9635\u89E6\u53D1\u53CD\u566C\u518D\u6253\u7206\u53D1",
    caution: "\u5F00\u5C40\u4F18\u5148\u4EA4\u7834\u9635\u7384\u5149\u9525\u6216\u7834\u9635\u4E13\u5C5E\u724C\u74E6\u89E3\u654C\u65B9\u5F3A\u5316\u9635\u773C\u3002",
    preferScrolls: ["art_break_array", "guard_dinghai", "array_wuxing"],
    preferTags: ["array_break", "carry"]
  },
  \u9F99\u9CDE\u60CA\u6D9B: {
    focus: "\u6556\u4E19\u62A4\u5217\u914D\u96F7\u9707\u5B50\u5F15\u96F7\u4F20\u5BFC\uFF0C\u51C0\u5316\u6F6E\u6E7F\u5E76\u96C6\u706B\u65AD\u94FE",
    caution: "\u5C3D\u65E9\u51C0\u5316\u6F6E\u6E7F\u6216\u63A7\u4F4F\u96F7\u9707\u5B50\u6012\u6C14\uFF0C\u6253\u65AD\u654C\u65B9\u6C34\u96F7\u8FDE\u9501\u6E85\u5C04\u3002",
    preferScrolls: ["guard_qingxin", "art_break_array", "array_wuxing"],
    preferTags: ["cleanse", "rage_drain"]
  },
  \u897F\u884C\u62A4\u6CD5: {
    focus: "\u5510\u50E7\u6BCF\u8F6E\u89E3\u63A7\u4E14\u9AD8\u7EED\u822A\uFF0C\u91CD\u786C\u7206\u53D1\u4E0E\u591A\u6BB5\u524A\u6012\u9632\u8D85\u65F6",
    caution: "\u5510\u50E7\u4F1A\u62B5\u6D88\u5355\u6B21\u786C\u63A7\uFF0C\u4EE5\u9AD8\u4F24\u771F\u4F24\u3001\u524A\u6012\u4E0E\u7834\u9635\u5F3A\u538B\u5176\u9632\u7EBF\u3002",
    preferScrolls: ["art_divine_focus", "array_wuxing", "array_jiuqu"],
    preferTags: ["carry", "rage_drain", "shield_break"]
  },
  \u711A\u91D1\u88C2\u7532: {
    focus: "\u7EA2\u5B69\u513F\u914D\u901A\u5929\u5148\u706B\u540E\u91D1\u7194\u7532\uFF0C\u5E26\u6E05\u5FC3\u4E0E\u62A4\u6CD5\u9632\u9996\u8F6E\u66B4\u51FB\u5D29\u76D8",
    caution: "\u4F18\u5148\u538B\u5236\u654C\u65B9\u707C\u70E7\u4E0E\u5251\u5370\u8282\u594F\uFF0C\u5584\u7528\u6E05\u5FC3\u7389\u955C\u8BC0\u6216\u66FF\u8EAB\u8349\u4EBA\u8BC0\u515C\u5E95\u3002",
    preferScrolls: ["guard_qingxin", "guard_tishen", "array_jiuqu"],
    preferTags: ["cleanse", "rage_drain"]
  },
  \u64CE\u5929\u53CD\u6208: {
    focus: "\u76D8\u53E4\u4EE3\u53D7\u4E0E\u5211\u5929\u53CD\u51FB\u538B\u529B\u5927\uFF0C\u91CD\u771F\u4F24\u7206\u53D1\u3001\u7834\u76FE\u4E0E\u7A33\u8840",
    caution: "\u907F\u514D\u76F2\u76EE\u5E73\u644A\u5C0F\u4F24\u5BB3\u89E6\u53D1\u5211\u5929\u8FDE\u53CD\uFF0C\u7528\u9AD8\u7206\u53D1\u4E0E\u7834\u76FE\u76F4\u51FB\u4E3B\u6838\u3002",
    preferScrolls: ["art_divine_focus", "array_wuxing", "guard_tishen"],
    preferTags: ["carry", "shield_break", "cleanse"]
  },
  \u98CE\u96F7\u593A\u65D7: {
    focus: "\u94C1\u6247\u63A7\u6012\u53CD\u70E7\u914D\u95FB\u4EF2\u611F\u7535\uFF0C\u5E26\u51C0\u5316\u4E0E\u63A7\u6012\u62A2\u5360\u51FA\u624B\u6743",
    caution: "\u6CE8\u610F\u51C0\u5316\u611F\u7535\u4E0E\u51CF\u76CA\uFF0C\u5229\u7528\u9AD8\u7206\u53D1\u548C\u5175\u4E3B\u52A0\u6301\u5FEB\u901F\u51FB\u6E83\u96F7\u7CFB\u6838\u5FC3\u3002",
    preferScrolls: ["guard_qingxin", "art_divine_focus", "array_wuxing"],
    preferTags: ["cleanse", "rage_drain", "carry"]
  }
};
function analyzeStage(st) {
  const endlessFloor = st.chapter === 6 ? st.stageNum : 0;
  const tier = endlessFloor >= 40 ? "high_endless" : endlessFloor > 0 ? "mid_endless" : st.recommendedLv >= 22 ? "late_campaign" : "early_campaign";
  const boss = st.enemies.find((e) => e.isBoss);
  const bossId = boss?.deityId ?? null;
  const enemyIds = st.enemies.map((e) => e.deityId);
  const lanePressure = [0, 0, 0];
  const enemyElements = {};
  for (const e of st.enemies) {
    const def = DEITIES[e.deityId];
    if (!def) continue;
    const w = (e.isBoss ? 2.1 : 1) * def.baseStats.atk * (e.atkMult ?? 1);
    lanePressure[e.slot % 3] += w;
    enemyElements[def.element] = (enemyElements[def.element] ?? 0) + (e.isBoss ? 2 : 1);
  }
  const companyName = st.chapter === 6 ? st.tacticalTip.split(" \xB7 ")[0] || null : null;
  return {
    tier,
    endlessFloor,
    hasBoss: !!boss,
    bossId,
    hasEnemyArray: !!st.enemyArrayId || !!bossId && !!PHASE2_ARRAY_BOSSES[bossId],
    hasHeavyShields: enemyIds.some((id) => !!HEAVY_SHIELD_ENEMIES[id]) || st.enemyArrayId === "array_liangyi" || st.enemyArrayId === "array_bagua",
    hasBacklineSnipers: enemyIds.some((id) => !!BACKLINE_SNIPER_ENEMIES[id]),
    hasHeavyDebuff: enemyIds.some((id) => !!HEAVY_DEBUFF_ENEMIES[id]),
    hasEnemyHealers: enemyIds.some((id) => !!HEALER_ENEMIES[id]),
    hasColumnLock: enemyIds.some((id) => !!COLUMN_LOCK_ENEMIES[id]),
    hasAoEBossUlt: !!bossId && !!AOE_ULT_BOSSES[bossId],
    companyName,
    lanePressure,
    enemyElements
  };
}
function heroGrowthRatio(owned) {
  const rank = ASCENSIONS[owned.id]?.rank ?? "prism";
  const ascent = ASCENT_MULT[rank] ?? 1.3;
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const skillScale = getSkillMultiplier(owned.skillLv);
  const awakenFactor = owned.awakened ? 1 : 1 / (ascent * 1.07);
  return Math.max(0.05, lvScale * starScale * realmScale * skillScale / MAX_LV50_SCALE * awakenFactor);
}
function treasureReadiness(o) {
  const def = TREASURES[o.id];
  if (!def) return 0.5;
  const activeRatio = getTreasureActiveMultiplier(o.level, o.refine) / getTreasureActiveMultiplier(20, 5);
  const maxPassive = Math.max(1e-4, getTreasurePassiveValue(def, 20, 5));
  const passiveRatio = getTreasurePassiveValue(def, o.level, o.refine) / maxPassive;
  return 0.62 + 0.38 * (activeRatio * 0.5 + passiveRatio * 0.5);
}
var heroSeedsCache = null;
function heroSeeds(id) {
  if (!heroSeedsCache) heroSeedsCache = /* @__PURE__ */ new Map();
  let s = heroSeedsCache.get(id);
  if (!s) {
    s = /* @__PURE__ */ new Set();
    const def = DEITIES[id];
    if (def) {
      for (const sk of [def.basic, def.ultimate, def.exclusive.skill]) {
        for (const st of sk.statuses ?? []) {
          if (!st.onSelf) s.add(st.kind);
        }
      }
    }
    heroSeedsCache.set(id, s);
  }
  return s;
}
function detectTeamReactions(heroes) {
  const hasWet = heroes.some((id) => heroSeeds(id).has("wet"));
  const hasBurn = heroes.some((id) => heroSeeds(id).has("burn"));
  const hasShock = heroes.some((id) => heroSeeds(id).has("shock"));
  const hasThunder = heroes.some((id) => DEITIES[id]?.element === "thunder");
  const hasMetal = heroes.some((id) => DEITIES[id]?.element === "metal" && DEITIES[id].basic.power > 0);
  const hasWood = heroes.some((id) => DEITIES[id]?.element === "wood" && DEITIES[id].basic.power > 0);
  const hasEarth = heroes.some((id) => DEITIES[id]?.element === "earth" && DEITIES[id].basic.power > 0);
  const out = [];
  if (hasWet && hasThunder) out.push({ kind: "electro", label: "\u6C34\u96F7\u611F\u7535" });
  if (hasBurn && hasMetal) out.push({ kind: "melt", label: "\u771F\u706B\u7194\u7532" });
  if ((hasBurn || hasShock) && hasEarth) out.push({ kind: "shatter", label: "\u9707\u5CB3\u5D29\u5CA9" });
  if (hasWet && hasWood) out.push({ kind: "bloom", label: "\u7075\u6728\u6ECB\u517B" });
  return out;
}
function buildHeroCache(s, profile) {
  const map = /* @__PURE__ */ new Map();
  const ownedList = Object.values(s.roster).filter((o) => DEITIES[o.id]?.playable);
  if (ownedList.length === 0) return map;
  const rawGrowths = ownedList.map((o) => heroGrowthRatio(o)).sort((a, b) => b - a);
  const topN = Math.min(6, rawGrowths.length);
  const refGrowth = rawGrowths.slice(0, topN).reduce((sum, v) => sum + v, 0) / topN;
  const avgTopLv = ownedList.map((o) => o.level).sort((a, b) => b - a).slice(0, topN).reduce((a, b) => a + b, 0) / topN;
  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : void 0;
  for (const owned of ownedList) {
    const id = owned.id;
    const def = DEITIES[id];
    const emp = HERO_EMPIRICAL[id];
    const stats = computeDeityStats(owned);
    const pressure = corePressure(id, stats.atk, stats.crit, stats.critDmg, owned.skillLv);
    const relGrowth = heroGrowthRatio(owned) / Math.max(0.05, refGrowth);
    const sc = emp?.scores ?? { overall: 30, highEndless: 20, survival: 20, midgame: 40, burst: 25, sustain: 15, control: 10, counter: 10 };
    let envScore;
    if (profile.tier === "high_endless") {
      envScore = sc.overall * 0.45 + sc.highEndless * 0.48 + sc.survival * 0.07;
    } else if (profile.tier === "mid_endless") {
      envScore = sc.overall * 0.52 + sc.highEndless * 0.28 + sc.midgame * 0.12 + sc.survival * 0.08;
    } else if (profile.tier === "late_campaign" || avgTopLv >= 24) {
      envScore = sc.overall * 0.48 + sc.midgame * 0.3 + sc.highEndless * 0.12 + sc.survival * 0.1;
    } else {
      envScore = sc.midgame * 0.5 + sc.overall * 0.35 + sc.survival * 0.15;
    }
    const baseQuality = (38 + envScore) * Math.pow(Math.min(1.38, Math.max(0.18, relGrowth)), 1.35);
    const tagSet = new Set(emp?.tags ?? []);
    let counterAffinity = 0;
    for (const [enemyEl, weight] of Object.entries(profile.enemyElements)) {
      if (ELEMENT_COUNTER_MAP[enemyEl] === def.element) {
        counterAffinity += 1.4 * weight;
      }
    }
    if (companyHint?.preferTags) {
      for (const t of companyHint.preferTags) {
        if (tagSet.has(t)) counterAffinity += 3.8;
      }
    }
    const seeds = heroSeeds(id);
    const seedMask = (seeds.has("wet") ? 1 : 0) | (seeds.has("burn") ? 2 : 0) | (seeds.has("shock") ? 4 : 0);
    const tagMask = (tagSet.has("array_break") ? TAG_ARRAY_BREAK : 0) | (tagSet.has("shield_break") ? TAG_SHIELD_BREAK : 0) | (tagSet.has("cleanse") || tagSet.has("cc_save") ? TAG_CLEANSE : 0) | (tagSet.has("backline_snipe") ? TAG_BACKLINE_SNIPE : 0) | (tagSet.has("rage_drain") ? TAG_RAGE_DRAIN : 0) | (tagSet.has("rage_battery") ? TAG_RAGE_BATTERY : 0);
    const tankiness = stats.hp + stats.def * 6 + (def.role === "tank" ? stats.hp * 0.36 : def.role === "warrior" ? stats.hp * 0.14 : 0);
    let frontSuitability = def.role === "tank" ? 115 : def.role === "warrior" ? 68 : -15;
    if (id === "pangu") frontSuitability += 38;
    else if (id === "ao_bing") frontSuitability += 26;
    else if (id === "zhu_bajie" || id === "sha_wujing") frontSuitability += 32;
    else if (id === "zhao_gongming" || id === "niu_mowang" || id === "xingtian") frontSuitability += 22;
    else if (id === "nezha" || id === "sun_wukong") frontSuitability += 16;
    else if (id === "hou_yi") frontSuitability -= 130;
    else if (PURE_HEALERS[id]) frontSuitability -= 75;
    else if (id === "hong_haier" || id === "tongtian" || id === "yang_jian") frontSuitability -= 35;
    else if (id === "baize" || id === "jiang_ziya" || id === "shen_gongbao") frontSuitability -= 24;
    map.set(id, {
      id,
      owned,
      stats,
      pressure,
      growthRatio: relGrowth,
      baseQuality,
      counterAffinity,
      frontSuitability,
      tankiness,
      tags: tagSet,
      factionIdx: FACTION_INDEX[def.faction] ?? 0,
      seedMask,
      elemIdx: ELEM_INDEX[def.element],
      hasBasicAtk: def.basic.power > 0,
      isFrontRole: def.role === "tank" || def.role === "warrior",
      isSustainAnchor: def.role === "support" || tagSet.has("protect") || sc.sustain >= 22,
      isPureHealer: !!PURE_HEALERS[id],
      isPureDefender: !!PURE_DEFENDERS[id],
      isLowBurst: sc.burst < 16,
      isHighBurst: sc.burst >= 35 || sc.highEndless >= 42,
      burst: sc.burst,
      control: sc.control,
      survival: sc.survival,
      sustain: sc.sustain,
      highEndless: sc.highEndless,
      tagMask
    });
  }
  return map;
}
function scoreHeroSetFast(team, pairMatrix, idxMap, stride, profile, emphasis) {
  const len = team.length;
  if (len === 0) return -1e9;
  let score = 0;
  let frontCount = 0;
  let supportOrSustain = 0;
  let pureHealerCount = 0;
  let pureDefenderCount = 0;
  let lowBurstCount = 0;
  let highBurstCount = 0;
  let totalBurst = 0;
  let totalControl = 0;
  let arrayBreakers = 0;
  let shieldBreakers = 0;
  let cleansers = 0;
  let backlineSnipers = 0;
  let rageDrainers = 0;
  let rageBatteries = 0;
  let f0 = 0, f1 = 0, f2 = 0, f3 = 0;
  let seedMask = 0;
  let hasThunder = false, hasMetal = false, hasWood = false, hasEarth = false;
  let hasWenZhong = false, hasTongtian = false, hasHongHaier = false, hasNuwa = false;
  let hasBaizeAwakened = false, hasFuxi = false, hasFuxiAwakened = false, hasLaojun = false;
  let hasPangu = false, hasAoBing = false;
  const isHighEndless = profile.endlessFloor >= 45;
  const hasSealBoss = profile.bossId === "boss_lijing" || profile.companyName === "\u4E24\u4EEA\u7384\u7532";
  const counterScale = emphasis === "stage_counter" ? isHighEndless ? 1.4 : 1.75 : 0.65;
  for (let i = 0; i < len; i++) {
    const h = team[i];
    score += h.baseQuality + h.counterAffinity * counterScale;
    if (emphasis === "sustain_control") {
      score += (h.survival * 0.24 + h.control * 0.18 + h.sustain * 0.16) * h.growthRatio;
    } else if (emphasis === "burst_tempo") {
      score += (h.burst * 0.24 + h.highEndless * 0.16) * h.growthRatio;
    }
    if (h.factionIdx === 0) f0++;
    else if (h.factionIdx === 1) f1++;
    else if (h.factionIdx === 2) f2++;
    else f3++;
    seedMask |= h.seedMask;
    if (h.elemIdx === 5) hasThunder = true;
    else if (h.hasBasicAtk) {
      if (h.elemIdx === 0) hasMetal = true;
      else if (h.elemIdx === 1) hasWood = true;
      else if (h.elemIdx === 4) hasEarth = true;
    }
    const id = h.id;
    if (id === "wen_zhong") hasWenZhong = true;
    else if (id === "tongtian") hasTongtian = true;
    else if (id === "hong_haier") hasHongHaier = true;
    else if (id === "nuwa") hasNuwa = true;
    else if (id === "baize" && h.owned.awakened) hasBaizeAwakened = true;
    else if (id === "fuxi") {
      hasFuxi = true;
      if (h.owned.awakened) hasFuxiAwakened = true;
    } else if (id === "laojun") hasLaojun = true;
    else if (id === "pangu") hasPangu = true;
    else if (id === "ao_bing") hasAoBing = true;
    if (h.isFrontRole) frontCount++;
    if (h.isSustainAnchor) supportOrSustain++;
    if (h.isPureHealer) pureHealerCount++;
    if (h.isPureDefender) pureDefenderCount++;
    if (h.isLowBurst) lowBurstCount++;
    if (h.isHighBurst) highBurstCount++;
    totalBurst += h.burst;
    totalControl += h.control;
    const tm = h.tagMask;
    if (tm & TAG_ARRAY_BREAK) arrayBreakers++;
    if (tm & TAG_SHIELD_BREAK) shieldBreakers++;
    if (tm & TAG_CLEANSE) cleansers++;
    if (tm & TAG_BACKLINE_SNIPE) backlineSnipers++;
    if (tm & TAG_RAGE_DRAIN) rageDrainers++;
    if (tm & TAG_RAGE_BATTERY) rageBatteries++;
  }
  for (let i = 0; i < len; i++) {
    const r = idxMap.get(team[i].id) * stride;
    for (let j = i + 1; j < len; j++) {
      score += pairMatrix[r + idxMap.get(team[j].id)];
    }
  }
  if (len >= 5) {
    const healerOverlap = pureHealerCount + (hasLaojun ? 1 : 0);
    if (pureHealerCount >= 2) score -= (pureHealerCount - 1) * 62;
    else if (healerOverlap >= 2) score -= 46;
    if (pureDefenderCount >= 2) score -= (pureDefenderCount - 1) * 48;
    if (lowBurstCount >= 3) score -= (lowBurstCount - 2) * (profile.endlessFloor >= 30 ? 50 : 30);
    if (highBurstCount < 2) score -= (2 - highBurstCount) * (profile.endlessFloor >= 30 ? 46 : 24);
    if (totalBurst < 135) score -= (135 - totalBurst) * (isHighEndless ? 0.55 : 0.42);
    if (frontCount === 0) score -= profile.tier === "early_campaign" ? 32 : 18;
    else if (frontCount <= 2) score += 10;
    else if (frontCount >= 4) score -= (frontCount - 3) * 18;
    if (supportOrSustain === 0) score -= 28;
    else score += Math.min(2, supportOrSustain) * 9;
    if (totalControl >= 55) score += Math.min(22, totalControl * 0.14);
  }
  score += (f0 >= 4 ? 22 : f0 >= 2 ? 11 : 0) + (f1 >= 4 ? 22 : f1 >= 2 ? 11 : 0) + (f2 >= 4 ? 22 : f2 >= 2 ? 11 : 0) + (f3 >= 4 ? 22 : f3 >= 2 ? 11 : 0);
  if (seedMask & 1 && hasThunder) score += hasWenZhong ? 26 : 16;
  if (seedMask & 2 && hasMetal) score += hasTongtian || hasHongHaier ? 24 : 13;
  if (seedMask & 6 && hasEarth) score += profile.hasHeavyShields ? 12 : 9;
  if (seedMask & 1 && hasWood) score += 10;
  if (hasFuxi && highBurstCount >= 2) {
    score += hasFuxiAwakened ? 34 : 16;
  }
  if (hasLaojun && highBurstCount >= 2) {
    score += 18 + (hasSealBoss ? 28 * counterScale : 0);
  }
  if (hasNuwa) {
    let bestCore = null;
    let bestPressure = 0;
    for (let i = 0; i < len; i++) {
      const h = team[i];
      if (h.id === "nuwa") continue;
      if (h.pressure > bestPressure) {
        bestPressure = h.pressure;
        bestCore = h;
      }
    }
    if (bestCore && bestCore.burst >= 40) score += hasSealBoss && isHighEndless ? -6 : 18;
    else if (bestCore && bestCore.burst < 20) score -= 14;
  }
  if (hasBaizeAwakened && highBurstCount >= 2) {
    score += 11;
  }
  if (profile.hasEnemyArray) {
    if (arrayBreakers >= 1) score += (isHighEndless ? 5 : 9) * counterScale;
    if (arrayBreakers >= 2) score += (isHighEndless ? 2 : 4) * counterScale;
  }
  if (profile.hasHeavyShields) {
    score += Math.min(2, shieldBreakers) * (isHighEndless ? 4 : 8) * counterScale;
  }
  if (profile.hasHeavyDebuff) {
    score += Math.min(2, cleansers) * (isHighEndless ? 5 : 9) * counterScale;
    if (emphasis === "stage_counter" && !isHighEndless && cleansers === 0) score -= 10;
  }
  if (profile.hasEnemyHealers) {
    score += Math.min(2, backlineSnipers) * (isHighEndless ? 2 : 7) * counterScale;
    score += Math.min(2, rageDrainers) * 6 * counterScale;
    if (highBurstCount >= 3) score += 9 * counterScale;
  }
  if (profile.hasBacklineSnipers) {
    if (hasPangu) score += (isHighEndless ? 3 : 11) * counterScale;
    if (hasAoBing && !isHighEndless) score += 6 * counterScale;
  }
  if (profile.hasAoEBossUlt) {
    score += Math.min(2, rageDrainers) * 5 * counterScale;
  }
  if (rageBatteries >= 1) score += 6;
  return score;
}
var resonanceByCountsCache = null;
function cachedResonanceByCounts(m, i, y) {
  if (!resonanceByCountsCache) resonanceByCountsCache = /* @__PURE__ */ new Map();
  const key = m << 6 | i << 3 | y;
  let res = resonanceByCountsCache.get(key);
  if (!res) {
    const sample = [];
    const mIds = ["fantian_yin", "xuanyuan_sword", "qian_kun_ding", "kaiti_axe"];
    const iIds = ["zi_jin_gourd", "dinghai_pearls", "zhuxian_sword_map", "annihilation_mill"];
    const yIds = ["yu_jing_bottle", "luo_shu_hetu", "taiji_scroll", "jade_disc_fate"];
    for (let k = 0; k < m; k++) sample.push(mIds[k]);
    for (let k = 0; k < i; k++) sample.push(iIds[k]);
    for (let k = 0; k < y; k++) sample.push(yIds[k]);
    res = computeResonance(sample);
    resonanceByCountsCache.set(key, res);
  }
  return res;
}
function alignTreasureOrder(chosen, currentSlots) {
  const out = [null, null, null, null];
  const remaining = new Set(chosen);
  for (let i = 0; i < MAX_RELICS; i++) {
    const cur = currentSlots[i];
    if (cur && remaining.has(cur)) {
      out[i] = cur;
      remaining.delete(cur);
    }
  }
  const rest = chosen.filter((id) => remaining.has(id));
  let idx = 0;
  for (let i = 0; i < MAX_RELICS && idx < rest.length; i++) {
    if (out[i] === null) out[i] = rest[idx++];
  }
  return out;
}
function optimizeTreasures(s, heroes, profile, emphasis) {
  const ownedIds = Object.keys(s.treasures).filter((id) => Object.hasOwn(TREASURES, id));
  if (ownedIds.length === 0) return [null, null, null, null];
  if (ownedIds.length <= MAX_RELICS) {
    return alignTreasureOrder(ownedIds, slotsOf(s, "treasure"));
  }
  const counterScale = emphasis === "stage_counter" ? 1.65 : 0.8;
  const reactions = detectTeamReactions(heroes);
  const hasBurn = heroes.some((id) => heroSeeds(id).has("burn"));
  const hasWaterThunder = reactions.some((r) => r.kind === "electro");
  const hasShielder = heroes.some(
    (id) => ["pangu", "zhao_gongming", "jiang_ziya", "nuwa", "sha_wujing", "ao_bing", "laojun"].includes(id)
  );
  const hasTongtianOrMetal = heroes.includes("tongtian") || heroes.filter((id) => DEITIES[id]?.element === "metal").length >= 2;
  const hasAwakenedFuxi = heroes.includes("fuxi") && !!s.roster.fuxi?.awakened;
  const hasUnlockedArray = s.unlockedScrolls.some((id) => SECRET_SCROLLS[id]?.category === "array");
  const hasUnlockedGuard = s.unlockedScrolls.some((id) => SECRET_SCROLLS[id]?.category === "guardian");
  let wM = 0, wI = 0, wY = 0;
  for (const hid of heroes) {
    const def = DEITIES[hid];
    const emp = HERO_EMPIRICAL[hid];
    if (!def) continue;
    const w = emp && emp.scores.burst >= 35 ? 1.45 : emp && emp.scores.burst < 15 ? 0.65 : 1;
    if (def.path === "martial") wM += w;
    else if (def.path === "immortal") wI += w;
    else wY += w;
  }
  const indivScore = /* @__PURE__ */ new Map();
  const pathIdxMap = /* @__PURE__ */ new Map();
  for (const tid of ownedIds) {
    const emp = TREASURE_EMPIRICAL[tid];
    const def = TREASURES[tid];
    const ready = treasureReadiness(s.treasures[tid]);
    let sc = (18 + (emp?.utilityScore ?? 20)) * ready;
    if (tid === "chaos_green_lotus" && reactions.length > 0) sc += 18 + reactions.length * 5;
    if (tid === "dinghai_pearls" && hasWaterThunder) sc += 18;
    if (tid === "feng_huo_banner") sc += hasBurn ? 14 : -14;
    if (tid === "zhuxian_sword_map" && hasTongtianOrMetal) sc += 14;
    if (tid === "qian_kun_ding" && hasShielder) sc += 11;
    if (tid === "hongmeng_ruler" && profile.hasBoss) sc += 14 * counterScale;
    if (tid === "annihilation_mill" && (profile.hasHeavyShields || profile.hasBoss)) sc += 16 * counterScale;
    if (tid === "luo_shu_hetu") sc += hasAwakenedFuxi || hasUnlockedArray ? 8 : -20;
    if (tid === "taiji_scroll") sc += hasUnlockedGuard ? 4 : -22;
    if (tid === "huang_jin_rope" && profile.hasHeavyDebuff) sc += 10 * counterScale;
    if (tid === "ba_jiao_fan" && profile.hasEnemyHealers) sc += 8 * counterScale;
    if (def.active.breakArray && profile.hasEnemyArray) sc += 10 * counterScale;
    indivScore.set(tid, sc);
    pathIdxMap.set(tid, def.path === "martial" ? 0 : def.path === "immortal" ? 1 : 2);
  }
  const ranked = [...ownedIds].sort((a, b) => indivScore.get(b) - indivScore.get(a));
  const poolSet = new Set(ranked.slice(0, 6));
  for (let p = 0; p < 3; p++) {
    let added = 0;
    for (const id of ranked) {
      if (pathIdxMap.get(id) === p) {
        poolSet.add(id);
        if (++added >= 3) break;
      }
    }
  }
  const pool = [...poolSet];
  const reactionBonusTri = 18 + reactions.length * 6;
  const scoreSetFast = (relics) => {
    let sc = 0;
    let cm = 0, ci = 0, cy = 0;
    for (let k = 0; k < relics.length; k++) {
      const id = relics[k];
      sc += indivScore.get(id);
      const p = pathIdxMap.get(id);
      if (p === 0) cm++;
      else if (p === 1) ci++;
      else cy++;
    }
    const res = cachedResonanceByCounts(cm, ci, cy);
    const bm = res.perPathBonus.martial;
    const bi = res.perPathBonus.immortal;
    const by = res.perPathBonus.mystic;
    sc += wM * (bm.atkPct * 95 + bm.hpPct * 50 + bm.critBonus * 70 + bm.dmgBonus * 105 + bm.dmgReduce * 75 + bm.startRage * 0.45);
    sc += wI * (bi.atkPct * 95 + bi.hpPct * 50 + bi.critBonus * 70 + bi.dmgBonus * 105 + bi.dmgReduce * 75 + bi.startRage * 0.45);
    sc += wY * (by.atkPct * 95 + by.hpPct * 50 + by.critBonus * 70 + by.dmgBonus * 105 + by.dmgReduce * 75 + by.startRage * 0.45);
    if (res.triSynergyBonus) sc += reactionBonusTri;
    if (relics.length === MAX_RELICS) sc += 8;
    return sc;
  };
  const bestSeeds = [pool.slice(0, MAX_RELICS)];
  const byPath0 = pool.filter((id) => pathIdxMap.get(id) === 0);
  const byPath1 = pool.filter((id) => pathIdxMap.get(id) === 1);
  const byPath2 = pool.filter((id) => pathIdxMap.get(id) === 2);
  if (byPath0.length && byPath1.length && byPath2.length) {
    const tri = [byPath0[0], byPath1[0], byPath2[0]];
    const fourth = pool.find((id) => !tri.includes(id));
    if (fourth) bestSeeds.push([...tri, fourth]);
  }
  if (byPath1.length >= 3 && byPath2.length >= 1) {
    bestSeeds.push([byPath1[0], byPath1[1], byPath1[2], byPath2[0]]);
  }
  let bestSet = bestSeeds[0];
  let bestVal = scoreSetFast(bestSet);
  for (const seed of bestSeeds) {
    const cur = [...seed];
    let curVal = scoreSetFast(cur);
    for (let pass = 0; pass < 2; pass++) {
      let improved = false;
      for (let slot = 0; slot < cur.length; slot++) {
        for (const cand of pool) {
          if (cur.includes(cand)) continue;
          const prev = cur[slot];
          cur[slot] = cand;
          const val = scoreSetFast(cur);
          if (val > curVal + 0.01) {
            curVal = val;
            improved = true;
          } else {
            cur[slot] = prev;
          }
        }
      }
      if (!improved) break;
    }
    if (curVal > bestVal) {
      bestVal = curVal;
      bestSet = cur;
    }
  }
  return alignTreasureOrder(bestSet, slotsOf(s, "treasure"));
}
function alignScrollOrder(chosen, currentDeck) {
  const chosenSet = new Set(chosen);
  const kept = currentDeck.filter((id) => chosenSet.has(id));
  const keptSet = new Set(kept);
  const added = chosen.filter((id) => !keptSet.has(id));
  return [...kept, ...added].slice(0, MAX_SCROLLS);
}
function optimizeScrolls(s, heroes, treasures, profile, emphasis) {
  const unlocked = s.unlockedScrolls.filter((id) => Object.hasOwn(SECRET_SCROLLS, id));
  if (unlocked.length === 0) return [];
  if (unlocked.length <= MAX_SCROLLS) {
    return alignScrollOrder(unlocked, s.deckScrolls);
  }
  const counterScale = emphasis === "stage_counter" ? 1.9 : 0.85;
  const reactions = detectTeamReactions(heroes);
  const pathCounts = { martial: 0, immortal: 0, mystic: 0 };
  let teamArrayBreakers = 0;
  let teamHealers = 0;
  let teamCleansers = 0;
  for (const hid of heroes) {
    const def = DEITIES[hid];
    const emp = HERO_EMPIRICAL[hid];
    if (!def) continue;
    pathCounts[def.path]++;
    if (emp?.tags.includes("array_break")) teamArrayBreakers++;
    if (PURE_HEALERS[hid] || hid === "laojun" || hid === "baize") teamHealers++;
    if (emp?.tags.includes("cleanse") || emp?.tags.includes("cc_save")) teamCleansers++;
  }
  for (const tid of treasures) {
    if (tid && TREASURES[tid]?.active.breakArray) teamArrayBreakers++;
  }
  const hasTaiji = treasures.includes("taiji_scroll");
  const hasLuoshu = treasures.includes("luo_shu_hetu");
  const hasAwakenedFuxi = heroes.includes("fuxi") && !!s.roster.fuxi?.awakened;
  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : void 0;
  const isHighEndless = profile.endlessFloor >= 45;
  const isStallFloor = profile.hasEnemyHealers || profile.hasHeavyShields;
  const baseScrollScore = (id) => {
    const emp = SCROLL_EMPIRICAL[id];
    const def = SECRET_SCROLLS[id];
    if (!emp || !def) return 0;
    let sc = emp.utilityScore;
    if (id === "array_wuxing") sc += reactions.length > 0 ? 28 + reactions.length * 6 : -14;
    if (id === "array_zhuxian") sc += pathCounts.immortal >= 2 ? 20 : pathCounts.immortal === 1 ? 6 : -8;
    if (id === "array_bagua") sc += pathCounts.martial >= 2 ? 16 : -10;
    if (id === "array_liangyi") sc += pathCounts.mystic >= 2 ? 14 : 0;
    if (id === "array_jiuqu") sc += (pathCounts.immortal >= 1 ? 16 : 4) + (profile.hasBoss ? 14 : 0);
    if (id === "art_divine_focus") sc += isHighEndless ? 26 : 16;
    if (id === "art_spirit_breath") sc += 10;
    if (id === "art_golden_elixir") sc += teamHealers === 0 ? 18 : 2;
    if (id === "art_aegis_bell") sc += profile.tier === "early_campaign" ? 12 : 0;
    if (hasTaiji && def.category === "guardian") sc += 18;
    if (hasLuoshu && !hasAwakenedFuxi && def.category === "array") sc += 16;
    if (id === "art_break_array" && profile.hasEnemyArray) {
      const needBreak = teamArrayBreakers === 0 ? 48 : teamArrayBreakers === 1 ? isHighEndless ? 16 : 30 : isHighEndless ? 6 : 14;
      sc += needBreak * counterScale;
    }
    if (id === "guard_qimen" && profile.hasBacklineSnipers) {
      sc += (isHighEndless && isStallFloor ? 12 : 34) * counterScale;
    }
    if (id === "guard_qingxin" && profile.hasHeavyDebuff) {
      sc += (teamCleansers === 0 ? 36 : isHighEndless ? 18 : 24) * counterScale;
    }
    if (id === "guard_dinghai" && profile.hasAoEBossUlt) {
      sc += (isHighEndless && isStallFloor ? 10 : 24) * counterScale;
    }
    if (id === "guard_jinguang" && profile.hasAoEBossUlt) {
      sc += (isHighEndless ? 10 : 20) * counterScale;
    }
    if (id === "guard_tishen" && (profile.hasBoss || profile.endlessFloor >= 20)) {
      sc += 16 * counterScale;
    }
    if (id === "art_shift_formation" && profile.hasColumnLock) {
      sc += (isHighEndless ? 6 : 16) * counterScale;
    }
    if (companyHint?.preferScrolls?.includes(id)) {
      sc += (isHighEndless ? 16 : 24) * counterScale;
    }
    return sc;
  };
  const singleScores = /* @__PURE__ */ new Map();
  for (const id of unlocked) singleScores.set(id, baseScrollScore(id));
  const scoreDeck = (deck) => {
    let sum = 0;
    let arrays = 0;
    let guardians = 0;
    let totalCost = 0;
    for (const id of deck) {
      const def = SECRET_SCROLLS[id];
      sum += singleScores.get(id) ?? 0;
      totalCost += def.cost;
      if (def.category === "array") arrays++;
      else if (def.category === "guardian") guardians++;
    }
    if (arrays === 1) sum += 14;
    else if (arrays === 2) sum += 4;
    else if (arrays > 2) sum -= (arrays - 2) * 42;
    if (guardians === 1) sum += 14;
    else if (guardians > 1) sum -= (guardians - 1) * 46;
    if (hasTaiji && guardians === 0) sum -= 24;
    if (hasLuoshu && !hasAwakenedFuxi && arrays === 0) sum -= 22;
    if (totalCost > 8) sum -= (totalCost - 8) * 10;
    return sum;
  };
  const sorted = [...unlocked].sort((a, b) => (singleScores.get(b) ?? 0) - (singleScores.get(a) ?? 0));
  const cur = sorted.slice(0, MAX_SCROLLS);
  let curVal = scoreDeck(cur);
  for (let pass = 0; pass < 2; pass++) {
    let improved = false;
    for (let slot = 0; slot < cur.length; slot++) {
      for (const cand of sorted) {
        if (cur.includes(cand)) continue;
        const prev = cur[slot];
        cur[slot] = cand;
        const val = scoreDeck(cur);
        if (val > curVal + 0.01) {
          curVal = val;
          improved = true;
        } else {
          cur[slot] = prev;
        }
      }
    }
    if (!improved) break;
  }
  return alignScrollOrder(cur, s.deckScrolls);
}
var PERMS3 = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0]
];
function optimizePlacement(heroes, cache, profile) {
  const formation = Array(MAX_HEROES).fill(null);
  const unique = Array.from(new Set(heroes)).slice(0, MAX_HEROES);
  if (unique.length === 0) return formation;
  const rankedForFront = [...unique].sort((a, b) => {
    const ha = cache.get(a);
    const hb = cache.get(b);
    const sa = (ha?.frontSuitability ?? 0) + (ha?.tankiness ?? 0) * 2e-3;
    const sb = (hb?.frontSuitability ?? 0) + (hb?.tankiness ?? 0) * 2e-3;
    return sb - sa;
  });
  const targetFront = unique.length === 6 ? 3 : unique.length === 5 ? Math.min(3, Math.max(2, unique.filter((id) => (cache.get(id)?.frontSuitability ?? 0) > 20).length)) : unique.length === 4 ? 2 : Math.min(unique.length, Math.max(1, unique.filter((id) => (cache.get(id)?.frontSuitability ?? 0) > 20).length));
  const front = rankedForFront.slice(0, targetFront);
  const back = rankedForFront.slice(targetFront);
  if (front.includes("hou_yi") && back.length < 3) {
    front.splice(front.indexOf("hou_yi"), 1);
    back.push("hou_yi");
  } else if (front.includes("hou_yi") && back.length === 3) {
    const swapIdx = back.reduce(
      (best, id, i) => (cache.get(id)?.frontSuitability ?? -999) > (cache.get(back[best])?.frontSuitability ?? -999) ? i : best,
      0
    );
    const hyIdx = front.indexOf("hou_yi");
    const swapped = back[swapIdx];
    back[swapIdx] = "hou_yi";
    front[hyIdx] = swapped;
  }
  const fPad = [front[0] ?? null, front[1] ?? null, front[2] ?? null];
  const bPad = [back[0] ?? null, back[1] ?? null, back[2] ?? null];
  const pressure = profile.lanePressure;
  const maxP = Math.max(1, ...pressure);
  const normP = [pressure[0] / maxP, pressure[1] / maxP, pressure[2] / maxP];
  let bestScore = -1e9;
  let bestF = fPad;
  let bestB = bPad;
  for (const pf of PERMS3) {
    const fRow = [fPad[pf[0]], fPad[pf[1]], fPad[pf[2]]];
    for (const pb of PERMS3) {
      const bRow = [bPad[pb[0]], bPad[pb[1]], bPad[pb[2]]];
      let sc = 0;
      for (let col = 0; col < 3; col++) {
        const fid = fRow[col];
        const bid = bRow[col];
        const fh = fid ? cache.get(fid) : void 0;
        const bh = bid ? cache.get(bid) : void 0;
        const laneP = normP[col];
        if (fh) {
          sc += fh.tankiness / 1e3 * (1.2 + laneP * 1.8);
          if (fh.frontSuitability < 0) sc -= laneP * 14;
        } else if (bid) {
          sc -= 26 * (1 + laneP);
        }
        if (fid === "pangu" && bh) {
          const backVal = bh.pressure / 1e3 + (DEITIES[bid]?.role === "tank" ? 0 : 14);
          sc += 28 + backVal * 1.4 + laneP * 12;
        }
        if (fid === "ao_bing" && bh) {
          sc += 18 + bh.pressure / 1e3 * 1.1;
        }
        if (fid === "zhu_bajie" && bh) {
          sc += 12 + (PURE_HEALERS[bid] || bh.pressure > 0 ? 8 : 0);
        }
        if (bh && fid !== "pangu") {
          const carryFragility = (bh.pressure / 1200 + (PURE_HEALERS[bid] ? 10 : 0)) / Math.max(1, bh.tankiness / 1500);
          sc -= carryFragility * laneP * (profile.hasColumnLock ? 3.2 : 1.4);
        }
        if (col === 1 && fid && fh && (DEITIES[fid]?.role === "tank" || DEITIES[fid]?.role === "warrior")) {
          sc += 0.4;
        }
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestF = fRow;
        bestB = bRow;
      }
    }
  }
  for (let c = 0; c < 3; c++) {
    formation[c] = bestF[c];
    formation[c + 3] = bestB[c];
  }
  return formation;
}
function searchBestHeroTeam(cache, profile, emphasis, excludeTeam) {
  const allEntries = [...cache.values()];
  if (allEntries.length <= MAX_HEROES) return allEntries.map((h) => h.id);
  const cScale = emphasis === "stage_counter" ? 1.5 : 0.5;
  const ranked = [...allEntries].sort(
    (a, b) => b.baseQuality + b.counterAffinity * cScale - (a.baseQuality + a.counterAffinity * cScale)
  );
  const candPool = ranked.slice(0, Math.min(15, ranked.length));
  const idxMap = /* @__PURE__ */ new Map();
  for (let i = 0; i < allEntries.length; i++) idxMap.set(allEntries[i].id, i);
  const stride = allEntries.length;
  const pairMatrix = new Float64Array(stride * stride);
  for (let i = 0; i < stride; i++) {
    const ha = allEntries[i];
    for (let j = i + 1; j < stride; j++) {
      const hb = allEntries[j];
      const lift = getPairLift(ha.id, hb.id);
      if (!lift) continue;
      let weighted;
      if (lift > 0) {
        weighted = lift * 340;
      } else {
        const severeTrap = ha.isPureHealer && (hb.isPureHealer || hb.isPureDefender) || hb.isPureHealer && ha.isPureDefender || ha.isPureDefender && hb.isPureDefender;
        weighted = lift * (severeTrap ? 780 : 300);
      }
      pairMatrix[i * stride + j] = weighted;
      pairMatrix[j * stride + i] = weighted;
    }
  }
  const diversityPenalty = (team) => {
    if (!excludeTeam) return 0;
    let overlap = 0;
    for (let i = 0; i < team.length; i++) if (excludeTeam.has(team[i].id)) overlap++;
    return overlap >= 5 ? 95 : overlap === 4 ? 26 : 0;
  };
  const seeds = [];
  const greedy = [];
  for (let k = 0; k < MAX_HEROES; k++) {
    let bestH = null;
    let bestSc = -1e9;
    for (let c = 0; c < candPool.length; c++) {
      const cand = candPool[c];
      if (greedy.includes(cand)) continue;
      greedy.push(cand);
      const sc = scoreHeroSetFast(greedy, pairMatrix, idxMap, stride, profile, emphasis) - (excludeTeam?.has(cand.id) ? 18 : 0);
      greedy.pop();
      if (sc > bestSc) {
        bestSc = sc;
        bestH = cand;
      }
    }
    if (bestH) greedy.push(bestH);
  }
  seeds.push(greedy);
  for (const meta of EMPIRICAL_META_LINEUPS) {
    const team = [];
    const used = /* @__PURE__ */ new Set();
    for (let slot = 0; slot < MAX_HEROES; slot++) {
      const idealId = meta.formation[slot];
      const ownedIdeal = cache.get(idealId);
      if (ownedIdeal && !used.has(idealId)) {
        team.push(ownedIdeal);
        used.add(idealId);
      } else {
        const sub = meta.substitutes[slot]?.find((opt) => cache.has(opt.id) && !used.has(opt.id));
        if (sub) {
          team.push(cache.get(sub.id));
          used.add(sub.id);
        }
      }
    }
    for (let c = 0; c < candPool.length && team.length < MAX_HEROES; c++) {
      const cand = candPool[c];
      if (!used.has(cand.id)) {
        team.push(cand);
        used.add(cand.id);
      }
    }
    if (team.length === MAX_HEROES) seeds.push(team);
  }
  const scoredSeeds = seeds.map((team) => ({
    team,
    score: scoreHeroSetFast(team, pairMatrix, idxMap, stride, profile, emphasis) - diversityPenalty(team)
  })).sort((a, b) => b.score - a.score);
  const uniqueTop = [];
  const seenKeys = /* @__PURE__ */ new Set();
  for (const item of scoredSeeds) {
    const key = item.team.map((h) => h.id).sort().join("|");
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueTop.push(item.team);
    if (uniqueTop.length >= 2) break;
  }
  let bestTeam = uniqueTop[0] ?? greedy;
  let bestVal = -1e9;
  for (let sIdx = 0; sIdx < uniqueTop.length; sIdx++) {
    const cur = [...uniqueTop[sIdx]];
    let curVal = scoreHeroSetFast(cur, pairMatrix, idxMap, stride, profile, emphasis) - diversityPenalty(cur);
    const maxPasses = sIdx === 0 ? 2 : 1;
    for (let pass = 0; pass < maxPasses; pass++) {
      let improved = false;
      for (let i = 0; i < cur.length; i++) {
        for (let c = 0; c < candPool.length; c++) {
          const cand = candPool[c];
          if (cur.includes(cand)) continue;
          const prev = cur[i];
          cur[i] = cand;
          const val = scoreHeroSetFast(cur, pairMatrix, idxMap, stride, profile, emphasis) - diversityPenalty(cur);
          if (val > curVal + 0.05) {
            curVal = val;
            improved = true;
          } else {
            cur[i] = prev;
          }
        }
      }
      if (!improved) break;
    }
    if (curVal > bestVal) {
      bestVal = curVal;
      bestTeam = cur;
    }
  }
  return bestTeam.map((h) => h.id);
}
function getHeroPressureForBadges(s, id) {
  const owned = s.roster[id] ?? { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
  const stats = computeDeityStats(owned);
  return corePressure(id, stats.atk, stats.crit, stats.critDmg, owned.skillLv);
}
function extractSynergyBadges(s, loadout, profile) {
  const badges = [];
  const heroes = loadout.formation.filter((id) => !!id && !!DEITIES[id]);
  const res = computeResonance(loadout.equippedTreasures);
  if (res.pattern !== "none") {
    const shortRes = res.title.split(" \xB7 ")[0];
    badges.push({ kind: "resonance", label: `${shortRes} ${res.pattern}`, tone: "gold" });
  }
  const factions = computeSynergies(heroes).filter((f) => f.tier >= 1);
  for (const f of factions.slice(0, 2)) {
    badges.push({ kind: "faction", label: `${f.name} ${f.count}\u4EBA`, tone: f.tier === 2 ? "gold" : "jade" });
  }
  if (heroes.includes("nuwa")) {
    let coreId = "";
    let bestP = 0;
    for (const id of heroes) {
      if (id === "nuwa") continue;
      const p = getHeroPressureForBadges(s, id);
      if (p > bestP) {
        bestP = p;
        coreId = id;
      }
    }
    if (coreId) {
      badges.push({ kind: "heartlink", label: `\u8865\u5929\u5951\xB7${DEITIES[coreId].name}`, tone: "jade" });
    }
  }
  const panguSlot = loadout.formation.indexOf("pangu");
  if (panguSlot >= 0 && panguSlot < 3) {
    const mate = loadout.formation[panguSlot + 3];
    if (mate && DEITIES[mate]) {
      badges.push({ kind: "pangu_cover", label: `\u64CE\u5929\u4EE3\u53D7\xB7${DEITIES[mate].name}`, tone: "gold" });
    }
  }
  const aobingSlot = loadout.formation.indexOf("ao_bing");
  if (aobingSlot >= 0) {
    const mate = loadout.formation[aobingSlot < 3 ? aobingSlot + 3 : aobingSlot - 3];
    if (mate && DEITIES[mate]) {
      badges.push({ kind: "aobing_scales", label: `\u9F99\u9CDE\u62A4\u5217\xB7${DEITIES[mate].name}`, tone: "ice" });
    }
  }
  const reactions = detectTeamReactions(heroes);
  for (const r of reactions.slice(0, 2)) {
    badges.push({
      kind: "reaction",
      label: r.label,
      tone: r.kind === "electro" ? "ice" : r.kind === "melt" ? "ember" : r.kind === "bloom" ? "jade" : "gold"
    });
  }
  const counterBadges = [];
  const hasArrayBreak = loadout.deckScrolls.includes("art_break_array") || heroes.some((id) => HERO_EMPIRICAL[id]?.tags.includes("array_break")) || loadout.equippedTreasures.some((tid) => !!tid && !!TREASURES[tid]?.active.breakArray);
  if (profile.hasEnemyArray && hasArrayBreak) {
    counterBadges.push({ kind: "counter", label: "\u7834\u9635\u53CD\u5236", tone: "violet" });
  }
  if (profile.hasBacklineSnipers && (loadout.deckScrolls.includes("guard_qimen") || panguSlot >= 0 && panguSlot < 3)) {
    counterBadges.push({ kind: "counter", label: "\u62A4\u540E\u9632\u5207", tone: "ice" });
  }
  if (profile.hasHeavyDebuff && (loadout.deckScrolls.includes("guard_qingxin") || heroes.some((id) => HERO_EMPIRICAL[id]?.tags.includes("cleanse") || HERO_EMPIRICAL[id]?.tags.includes("cc_save")))) {
    counterBadges.push({ kind: "counter", label: "\u51C0\u5384\u89E3\u63A7", tone: "jade" });
  }
  if (profile.hasAoEBossUlt && (loadout.deckScrolls.includes("guard_dinghai") || loadout.deckScrolls.includes("guard_jinguang") || loadout.deckScrolls.includes("guard_tishen"))) {
    counterBadges.push({ kind: "counter", label: "\u62A4\u6CD5\u9632\u7206", tone: "violet" });
  }
  const maxTotal = 7;
  const keepCounters = counterBadges.slice(0, 3);
  const keepBase = badges.slice(0, Math.max(2, maxTotal - keepCounters.length));
  return [...keepBase, ...keepCounters];
}
function computeLineupDiff(s, playable) {
  const curForm = slotsOf(s, "deity");
  const curRelics = slotsOf(s, "treasure");
  let heroesChanged = 0;
  for (let i = 0; i < MAX_HEROES; i++) {
    if ((curForm[i] ?? null) !== (playable.formation[i] ?? null)) heroesChanged++;
  }
  let treasuresChanged = 0;
  for (let i = 0; i < MAX_RELICS; i++) {
    if ((curRelics[i] ?? null) !== (playable.equippedTreasures[i] ?? null)) treasuresChanged++;
  }
  const curScrollSet = new Set(s.deckScrolls);
  const nextScrollSet = new Set(playable.deckScrolls);
  const scrollsChanged = Math.max(
    playable.deckScrolls.filter((id) => !curScrollSet.has(id)).length,
    s.deckScrolls.filter((id) => !nextScrollSet.has(id)).length
  );
  return {
    heroesChanged,
    treasuresChanged,
    scrollsChanged,
    identical: heroesChanged === 0 && treasuresChanged === 0 && scrollsChanged === 0
  };
}
function describeArchetypeLabel(heroes, reactions) {
  if (heroes.includes("nuwa")) return "\u5973\u5A32\u7075\u5951\u9635";
  if (reactions.some((r) => r.kind === "electro") && reactions.some((r) => r.kind === "melt")) return "\u96F7\u706B\u53CC\u9E23\u9635";
  if (heroes.includes("tongtian") && heroes.includes("hong_haier")) return "\u711A\u5929\u5251\u9635";
  if (reactions.some((r) => r.kind === "electro")) return "\u6C34\u96F7\u611F\u7535\u9635";
  if (reactions.some((r) => r.kind === "melt") || reactions.some((r) => r.kind === "shatter")) return "\u4E09\u6627\u7834\u7532\u9635";
  if (heroes.includes("pangu")) return "\u64CE\u5929\u62A4\u6838\u9635";
  return "\u5747\u8861\u5F3A\u653B\u9635";
}
function buildOwnedRationale(s, st, loadout, profile, mode, badges) {
  const heroes = loadout.formation.filter((id) => !!id);
  const carries = heroes.filter((id) => (HERO_EMPIRICAL[id]?.scores.burst ?? 0) >= 35).sort((a, b) => (HERO_EMPIRICAL[b]?.scores.burst ?? 0) - (HERO_EMPIRICAL[a]?.scores.burst ?? 0)).slice(0, 2).map((id) => DEITIES[id].name);
  const frontNames = loadout.formation.slice(0, 3).filter((id) => !!id).slice(0, 2).map((id) => DEITIES[id].name);
  const reactions = detectTeamReactions(heroes);
  const res = computeResonance(loadout.equippedTreasures);
  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : void 0;
  let core;
  if (mode === "stage_counter" && companyHint) {
    core = `\u9488\u5BF9\u300C${profile.companyName}\u300D\uFF1A${companyHint.focus}\u3002`;
  } else if (mode === "stage_counter" && profile.hasBoss && profile.bossId && DEITIES[profile.bossId]) {
    const bossName = DEITIES[profile.bossId].name;
    const keyCounter = loadout.deckScrolls.includes("art_break_array") ? "\u7834\u9635\u7384\u5149\u9525\u76F4\u51FB\u654C\u9635" : loadout.deckScrolls.includes("guard_qingxin") ? "\u6E05\u5FC3\u7389\u955C\u8BC0\u5316\u89E3\u51CF\u76CA" : loadout.deckScrolls.includes("guard_qimen") ? "\u5947\u95E8\u622A\u5F71\u9635\u62E6\u622A\u5207\u540E" : loadout.deckScrolls.includes("guard_dinghai") ? "\u5B9A\u6D77\u9547\u9B42\u5370\u538B\u5236\u7EDD\u6280" : `${carries.join("\u4E0E") || "\u4E3B\u529B"}\u96C6\u706B\u901F\u7834`;
    core = `\u9488\u5BF9${bossName}\u6218\u5C40\uFF0C${frontNames.join("\u3001") || "\u524D\u6392"}\u627F\u538B\uFF0C\u4EE5${keyCounter}\u7A33\u6B65\u7A81\u7834\u3002`;
  } else {
    const bondText = badges.find((b) => b.kind === "heartlink" || b.kind === "pangu_cover")?.label ?? reactions[0]?.label ?? (res.pattern !== "none" ? `${res.title.split(" \xB7 ")[0]}` : "\u653B\u5B88\u5747\u8861");
    core = `${frontNames.join("\u3001") || "\u524D\u6392"}\u7A33\u56FA\u9632\u7EBF\uFF0C${carries.join("\u4E0E") || "\u6838\u5FC3\u8F93\u51FA"}\u4E3B\u653B\uFF0C\u4F9D\u6258${bondText}\u6253\u51FA\u8FDE\u8D2F\u8282\u594F\u3002`;
  }
  const strengths = [];
  if (reactions.length > 0) strengths.push(`${reactions.map((r) => r.label).join("+")}`);
  if (res.pattern !== "none") strengths.push(`${res.title.split(" \xB7 ")[0]}\uFF08${res.pattern}\uFF09`);
  for (const b of badges) {
    if (strengths.length >= 3) break;
    if (b.kind === "counter" || b.kind === "heartlink" || b.kind === "pangu_cover" || b.kind === "faction") {
      if (!strengths.includes(b.label)) strengths.push(b.label);
    }
  }
  if (strengths.length < 2) {
    strengths.push(heroes.length >= 6 ? "\u5168\u5957\u5DF2\u62E5\u6709\u5373\u523B\u4E0A\u9635" : "\u8D34\u5408\u5F53\u524D\u57F9\u517B\u8FDB\u5EA6");
  }
  let caution;
  if (heroes.length < MAX_HEROES) {
    caution = `\u5F53\u524D\u4EC5\u62E5 ${heroes.length} \u540D\u795E\u5C06\uFF0C\u9996\u901A 1-1 \u53EF\u8FCE\u5B59\u609F\u7A7A\u5165\u518C\u8865\u9F50\u516D\u5C06\u6EE1\u9635\u3002`;
  } else if (profile.hasEnemyArray && !s.unlockedScrolls.includes("art_break_array")) {
    const unlockTxt = formatScrollUnlockSource(SECRET_SCROLLS.art_break_array.unlockSource);
    caution = `\u5C1A\u672A\u89E3\u9501\u3010\u7834\u9635\u7384\u5149\u9525\u3011\uFF08${unlockTxt}\uFF09\uFF0C\u5DF2\u6682\u7528\u7834\u9635\u795E\u5C06/\u7075\u5B9D\u66FF\u4EE3\u3002`;
  } else if (mode === "stage_counter" && companyHint) {
    caution = companyHint.caution;
  } else if (profile.hasEnemyArray) {
    caution = st.enemyArrayId ? `\u654C\u65B9\u5F00\u573A\u7ACB\u300C${SECRET_SCROLLS[st.enemyArrayId].name}\u300D\uFF0C\u4F18\u5148\u7834\u9635\u89E6\u53D1\u53CD\u566C\u518D\u503E\u6CFB\u7EDD\u6280\u3002` : "\u9996\u9886\u534A\u8840\u5C06\u5C55\u5F00\u5927\u9635\uFF0C\u6CE8\u610F\u4FDD\u7559\u7834\u9635\u724C\u6216\u7834\u9635\u4E13\u5C5E\u6280\u5F85\u9635\u6210\u540E\u4E00\u4E3E\u51FB\u7834\u3002";
  } else if (profile.hasBacklineSnipers && !s.unlockedScrolls.includes("guard_qimen")) {
    caution = `\u654C\u65B9\u6709\u540E\u6392\u7A7F\u88AD\u5355\u4F4D\uFF0C\u901A\u5173 2-1 \u89E3\u9501\u3010\u5947\u95E8\u622A\u5F71\u9635\u3011\u540E\u53EF\u8FDB\u4E00\u6B65\u62A4\u4F4F\u540E\u6392\u3002`;
  } else if (profile.hasHeavyDebuff) {
    caution = "\u654C\u65B9\u51CF\u76CA\u6216\u63A7\u573A\u5BC6\u96C6\uFF0C\u6CE8\u610F\u7559\u4F4F\u51C0\u5316\u724C\u6216\u6E05\u5FC3\u7389\u955C\u8BC0\u62A4\u4F4F\u4E3B\u653B\u624B\u3002";
  } else {
    caution = "\u5DF2\u7ED3\u5408\u5F53\u524D\u771F\u5B9E\u7B49\u7EA7\u4E0E\u7075\u5B9D\u70BC\u9636\u62E9\u4F18\u914D\u9635\uFF0C\u5B9E\u6218\u4E2D\u53EF\u6309\u654C\u65B9\u610F\u56FE\u7075\u6D3B\u7559\u724C\u3002";
  }
  return { core, strengths: strengths.slice(0, 3), caution };
}
function buildOwnedRecommendation(s, st, cache, profile, mode, emphasis, idSuffix, excludeTeam) {
  const heroes = searchBestHeroTeam(cache, profile, emphasis, excludeTeam);
  const formation = optimizePlacement(heroes, cache, profile);
  const equippedTreasures = optimizeTreasures(s, heroes, profile, emphasis);
  const deckScrolls = optimizeScrolls(s, heroes, equippedTreasures, profile, emphasis);
  const loadout = { formation, equippedTreasures, deckScrolls };
  const badges = extractSynergyBadges(s, loadout, profile);
  const reactions = detectTeamReactions(heroes);
  const archLabel = describeArchetypeLabel(heroes, reactions);
  const stageTag = st.chapter === 6 ? profile.companyName ?? `\u65E0\u5C3D${st.stageNum}\u91CD` : st.id;
  const title = mode === "stage_counter" ? idSuffix === "alt" ? `${stageTag} \u7A33\u5B88\u5907\u9009 \xB7 ${archLabel}` : `${stageTag} \u9488\u5BF9\u4E13\u6848 \xB7 ${archLabel}` : idSuffix === "alt" ? `\u66FF\u9009\u6D41\u6D3E \xB7 ${archLabel}` : `\u5F53\u524D\u6700\u4F18 \xB7 ${archLabel}`;
  const shortTitle = mode === "stage_counter" ? idSuffix === "alt" ? `\u7A33\u5B88\u5907\u9009` : `${stageTag} \u9488\u5BF9` : idSuffix === "alt" ? archLabel : `\u6700\u5F3A\xB7${archLabel}`;
  const tierTag = mode === "stage_counter" ? profile.companyName ? `\u9488\u5BF9\u300C${profile.companyName}\u300D` : `\u9488\u5BF9 ${st.id} \u5173\u5361\u673A\u5236` : idSuffix === "alt" ? "\u5DEE\u5F02\u5316\u5907\u9009\u4F53\u7CFB" : "100% \u5DF2\u62E5\u6709 \xB7 \u5B9E\u8BC1\u6700\u4F18";
  return {
    id: `${mode}_${idSuffix}`,
    mode,
    title,
    shortTitle,
    tierTag,
    ownershipNote: heroes.length < MAX_HEROES ? `\u73B0\u6709 ${heroes.length} \u5C06\u53EF\u4E0A\u9635` : "\u5168\u5957\u5DF2\u62E5\u6709",
    ideal: {
      formation: [...loadout.formation],
      equippedTreasures: [...loadout.equippedTreasures],
      deckScrolls: [...loadout.deckScrolls]
    },
    playable: loadout,
    substitutions: [],
    badges,
    rationale: buildOwnedRationale(s, st, loadout, profile, mode, badges),
    diff: computeLineupDiff(s, loadout)
  };
}
function pickHeroSubstitute(s, cache, meta, slot, idealId, usedHeroes) {
  const idealDef = DEITIES[idealId];
  const slotSubs = meta.substitutes[slot] ?? [];
  for (const opt of slotSubs) {
    if (hasCard(s, "deity", opt.id) && !usedHeroes.has(opt.id)) {
      const subDef = DEITIES[opt.id];
      const sameRole = subDef.role === idealDef.role;
      const sameElem = subDef.element === idealDef.element;
      const reason2 = sameRole ? `V6.1 \u5B9E\u8BC1\u540C\u5B9A\u4F4D\u9AD8\u5951\u5408\u5E73\u66FF` : sameElem ? `\u4FDD\u7559${idealDef.name}\u5143\u7D20\u8054\u52A8\u4E0E\u7206\u53D1` : `V6.1 \u5B9E\u8BC1\u4F4D\u6B21\u6700\u4F18\u5E73\u66FF`;
      return { id: opt.id, reason: reason2 };
    }
  }
  const candidates = [...cache.keys()].filter((id) => !usedHeroes.has(id));
  if (candidates.length === 0) {
    return { id: null, reason: "\u4ED3\u5E93\u6682\u65E0\u7A7A\u4F59\u795E\u5C06\uFF0C\u53EF\u5148\u7A7A\u7F6E\u5F85\u62DB\u52DF" };
  }
  let bestId = candidates[0];
  let bestScore = -1e9;
  for (const cid of candidates) {
    const h = cache.get(cid);
    const def = DEITIES[cid];
    let sc = h.baseQuality;
    if (def.role === idealDef.role) sc += 26;
    else if (idealDef.role === "tank" && def.role === "warrior" || idealDef.role === "warrior" && def.role === "tank" || idealDef.role === "mage" && def.role === "assassin") {
      sc += 12;
    }
    if (def.path === idealDef.path) sc += 14;
    if (def.element === idealDef.element) sc += 12;
    if (def.faction === idealDef.faction) sc += 8;
    for (const mate of usedHeroes) {
      const lift = getPairLift(cid, mate);
      sc += lift * (lift < 0 ? 520 : 320);
    }
    if (sc > bestScore) {
      bestScore = sc;
      bestId = cid;
    }
  }
  const pickedDef = DEITIES[bestId];
  const reason = pickedDef.role === idealDef.role ? `\u4FDD\u7559${idealDef.role === "support" ? "\u8F85\u52A9\u7EED\u822A" : idealDef.role === "tank" || idealDef.role === "warrior" ? "\u524D\u6392\u627F\u4F24" : "\u4E3B\u529B\u8F93\u51FA"}\u804C\u80FD` : pickedDef.path === idealDef.path ? `\u7EF4\u6301${DEITY_PATH_INFO[pickedDef.path].name}\u5171\u9E23\u6536\u76CA` : "\u5F53\u524D\u4ED3\u5E93\u9AD8\u6218\u529B\u987A\u4F4D\u8865\u5F3A";
  return { id: bestId, reason };
}
function pickTreasureSubstitute(s, idealId, usedTreasures) {
  const idealDef = TREASURES[idealId];
  const candidates = Object.keys(s.treasures).filter((id) => Object.hasOwn(TREASURES, id) && !usedTreasures.has(id));
  if (candidates.length === 0) {
    return { id: null, reason: "\u7075\u5B9D\u5323\u6682\u65E0\u53EF\u66FF\u8865\u7075\u5B9D" };
  }
  let bestId = candidates[0];
  let bestScore = -1e9;
  for (const cid of candidates) {
    const def = TREASURES[cid];
    const emp = TREASURE_EMPIRICAL[cid]?.utilityScore ?? 20;
    let sc = (18 + emp) * treasureReadiness(s.treasures[cid]);
    if (def.path === idealDef.path) sc += 32;
    if (def.active.breakArray && idealDef.active.breakArray) sc += 12;
    if (sc > bestScore) {
      bestScore = sc;
      bestId = cid;
    }
  }
  const picked = TREASURES[bestId];
  const reason = picked.path === idealDef.path ? `\u7EF4\u6301${DEITY_PATH_INFO[picked.path].name}\u5171\u9E23\u7ED3\u6784` : "\u4EE5\u5F53\u524D\u6700\u9AD8\u5B9E\u8BC1\u6548\u7528\u7075\u5B9D\u5E73\u66FF";
  return { id: bestId, reason };
}
function pickScrollSubstitute(s, idealId, usedScrolls) {
  const idealDef = SECRET_SCROLLS[idealId];
  const candidates = s.unlockedScrolls.filter((id) => Object.hasOwn(SECRET_SCROLLS, id) && !usedScrolls.has(id));
  if (candidates.length === 0) {
    return { id: null, reason: "\u6682\u672A\u89E3\u9501\u66F4\u591A\u53EF\u66FF\u8865\u79D8\u5377" };
  }
  let bestId = candidates[0];
  let bestScore = -1e9;
  for (const cid of candidates) {
    const def = SECRET_SCROLLS[cid];
    const emp = SCROLL_EMPIRICAL[cid]?.utilityScore ?? 15;
    let sc = emp + (def.category === idealDef.category ? 35 : 0);
    if (sc > bestScore) {
      bestScore = sc;
      bestId = cid;
    }
  }
  const picked = SECRET_SCROLLS[bestId];
  const reason = picked.category === idealDef.category ? picked.category === "array" ? "\u540C\u4E3A\u9635\u6CD5\u79D8\u5377\u5E73\u66FF" : picked.category === "guardian" ? "\u540C\u4E3A\u62A4\u6CD5\u4FDD\u547D\u5E73\u66FF" : "\u540C\u4E3A\u6218\u672F\u795E\u901A\u5E73\u66FF" : "\u4EE5\u5DF2\u89E3\u9501\u9AD8\u80DC\u7387\u79D8\u5377\u8865\u4F4D";
  return { id: bestId, reason };
}
function buildMetaRecommendation(s, cache, meta, profile) {
  const ideal = {
    formation: [...meta.formation],
    equippedTreasures: [...meta.treasures],
    deckScrolls: [...meta.scrolls]
  };
  const substitutions = [];
  const playableForm = Array(MAX_HEROES).fill(null);
  const usedHeroes = /* @__PURE__ */ new Set();
  const missingHeroSlots = [];
  for (let i = 0; i < MAX_HEROES; i++) {
    const hid = ideal.formation[i];
    if (hasCard(s, "deity", hid) && !usedHeroes.has(hid)) {
      playableForm[i] = hid;
      usedHeroes.add(hid);
    } else {
      missingHeroSlots.push(i);
    }
  }
  for (const slot of missingHeroSlots) {
    const idealId = ideal.formation[slot];
    const sub = pickHeroSubstitute(s, cache, meta, slot, idealId, usedHeroes);
    playableForm[slot] = sub.id;
    if (sub.id) usedHeroes.add(sub.id);
    substitutions.push({ kind: "deity", slot, idealId, substituteId: sub.id, reason: sub.reason });
  }
  const playableRelics = [null, null, null, null];
  const usedRelics = /* @__PURE__ */ new Set();
  const missingRelicSlots = [];
  for (let i = 0; i < MAX_RELICS; i++) {
    const tid = ideal.equippedTreasures[i];
    if (hasCard(s, "treasure", tid) && !usedRelics.has(tid)) {
      playableRelics[i] = tid;
      usedRelics.add(tid);
    } else {
      missingRelicSlots.push(i);
    }
  }
  for (const slot of missingRelicSlots) {
    const idealId = ideal.equippedTreasures[slot];
    const sub = pickTreasureSubstitute(s, idealId, usedRelics);
    playableRelics[slot] = sub.id;
    if (sub.id) usedRelics.add(sub.id);
    substitutions.push({ kind: "treasure", slot, idealId, substituteId: sub.id, reason: sub.reason });
  }
  const resolvedScrollSlots = Array(MAX_SCROLLS).fill(null);
  const usedScrolls = /* @__PURE__ */ new Set();
  const missingScrollSlots = [];
  for (let i = 0; i < ideal.deckScrolls.length; i++) {
    const sid = ideal.deckScrolls[i];
    if (hasCard(s, "scroll", sid) && !usedScrolls.has(sid)) {
      resolvedScrollSlots[i] = sid;
      usedScrolls.add(sid);
    } else {
      missingScrollSlots.push(i);
    }
  }
  for (const slot of missingScrollSlots) {
    const idealId = ideal.deckScrolls[slot];
    const sub = pickScrollSubstitute(s, idealId, usedScrolls);
    resolvedScrollSlots[slot] = sub.id;
    if (sub.id) usedScrolls.add(sub.id);
    substitutions.push({ kind: "scroll", slot, idealId, substituteId: sub.id, reason: sub.reason });
  }
  const playableScrolls = resolvedScrollSlots.filter((id) => !!id);
  const playable = {
    formation: playableForm,
    equippedTreasures: playableRelics,
    deckScrolls: playableScrolls
  };
  const missingDeities = substitutions.filter((x) => x.kind === "deity").length;
  const missingRelics = substitutions.filter((x) => x.kind === "treasure").length;
  const missingScrolls = substitutions.filter((x) => x.kind === "scroll").length;
  const totalMissing = substitutions.length;
  const ownershipNote = totalMissing === 0 ? "\u5DF2\u9F50\u5957 \xB7 \u53EF\u76F4\u63A5\u6EE1\u914D\u4E0A\u9635" : [
    missingDeities ? `\u7F3A ${missingDeities} \u5C06` : "",
    missingRelics ? `\u7F3A ${missingRelics} \u5B9D` : "",
    missingScrolls ? `\u7F3A ${missingScrolls} \u5377` : ""
  ].filter(Boolean).join(" \xB7 ") + "\uFF08\u5DF2\u914D\u5E73\u66FF\uFF09";
  const caution = missingDeities >= 4 ? `\u8DDD\u79BB\u6B64\u5DC5\u5CF0\u4F53\u7CFB\u5C1A\u7F3A ${missingDeities} \u540D\u795E\u5C06\uFF0C\u5DF2\u4E3A\u60A8\u751F\u6210\u540C\u601D\u8DEF\u8FC7\u6E21\u7248\uFF1B\u70B9\u51FB\u865A\u7EBF\u5361\u53EF\u67E5\u770B\u83B7\u53D6\u9014\u5F84\u3002` : meta.caution;
  return {
    id: `meta_${meta.id}`,
    mode: "meta_top",
    title: `${meta.name} \xB7 ${meta.tier}`,
    shortTitle: `${meta.shortName} ${Math.round(meta.heldOutWr * 1e3) / 10}%`,
    tierTag: `${meta.tier} \xB7 \u5B9E\u8BC1\u80DC\u7387 ${(meta.heldOutWr * 100).toFixed(1)}% \xB7 \u51B2\u5C42 F${meta.maxFloorGe50Wr}`,
    ownershipNote,
    ideal,
    playable,
    substitutions,
    badges: extractSynergyBadges(s, playable, profile),
    rationale: { core: meta.coreStrategy, strengths: [...meta.strengths], caution },
    diff: computeLineupDiff(s, playable)
  };
}
function recommendLineups(s, st, mode) {
  const profile = analyzeStage(st);
  const cache = buildHeroCache(s, profile);
  if (mode === "meta_top") {
    return EMPIRICAL_META_LINEUPS.map((meta) => buildMetaRecommendation(s, cache, meta, profile));
  }
  const ownedCount = cache.size;
  if (mode === "stage_counter") {
    const primary2 = buildOwnedRecommendation(s, st, cache, profile, "stage_counter", "stage_counter", "primary");
    if (ownedCount < 8) return [primary2];
    const primarySet2 = new Set(primary2.playable.formation.filter((id) => !!id));
    const alt2 = buildOwnedRecommendation(s, st, cache, profile, "stage_counter", "sustain_control", "alt", primarySet2);
    const diffCount2 = alt2.playable.formation.filter((id) => id && !primarySet2.has(id)).length;
    return diffCount2 >= 2 ? [primary2, alt2] : [primary2];
  }
  const primary = buildOwnedRecommendation(s, st, cache, profile, "best_owned", "balanced", "primary");
  if (ownedCount < 8) return [primary];
  const primarySet = new Set(primary.playable.formation.filter((id) => !!id));
  const altEmphasis = primary.playable.formation.includes("nuwa") ? "burst_tempo" : "sustain_control";
  const alt = buildOwnedRecommendation(s, st, cache, profile, "best_owned", altEmphasis, "alt", primarySet);
  const diffCount = alt.playable.formation.filter((id) => id && !primarySet.has(id)).length;
  return diffCount >= 2 ? [primary, alt] : [primary];
}
function suggestFormation(s, st) {
  const best = recommendLineups(s, st, "best_owned")[0];
  return best ? [...best.playable.formation] : Array(MAX_HEROES).fill(null);
}

// src/engine/campaignPlan.ts
function accessibleStages(save) {
  if (!save.clearedStages.includes("5-3")) return CAMPAIGN_STAGES;
  const floor = Math.max(1, save.endlessFloor);
  return [...CAMPAIGN_STAGES, ...floor > 1 ? [buildEndlessStage(floor - 1)] : [], buildEndlessStage(floor)];
}
function nextStage(save) {
  const stages = accessibleStages(save);
  return stages.find((st) => !save.clearedStages.includes(st.id)) || stages[stages.length - 1];
}
function stagePrizes(save, stage) {
  const firstClear = !save.clearedStages.includes(stage.id);
  const r = stage.rewards;
  const unlocks = Object.values(SECRET_SCROLLS).filter(
    (sc) => !save.unlockedScrolls.includes(sc.id) && (sc.unlockSource === `stage:${stage.id}` || stage.chapter === 6 && sc.unlockSource.startsWith("endless:") && stage.stageNum >= Number(sc.unlockSource.slice(8)) || firstClear && r.firstClearScrollId === sc.id)
  );
  const companion = firstClear ? STAGE_COMPANIONS[stage.id] : void 0;
  const duplicate = companion && save.roster[companion] ? duplicateGrowth(RARITY_INFO[DEITIES[companion].rarity].shardValue) : 0;
  return {
    companion,
    duplicate,
    gold: r.gold + duplicate,
    jade: r.jade + (firstClear ? r.firstClearJade : 0),
    firstClear,
    bonusPack: firstClear ? r.firstClearPack : void 0,
    bonusTreasurePack: firstClear ? r.firstClearTreasurePack : void 0,
    unlocks
  };
}
export {
  accessibleStages,
  analyzeStage,
  extractSynergyBadges,
  nextStage,
  recommendLineups,
  stagePrizes,
  suggestFormation
};
