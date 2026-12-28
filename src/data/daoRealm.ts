export const DAO_REALMS = [
  {name:'初悟天道', attack:0, damage:0, detail:'基础战斗能力'},
  {name:'道法自然', attack:10, damage:0, detail:'攻击 +10% · 治疗 +10%'},
  {name:'万法归宗', attack:25, damage:10, detail:'攻击 +25% · 伤害 +10%'},
  {name:'天道无极', attack:40, damage:20, detail:'攻击 +40% · 伤害 +20% · 无视一半防御'},
  {name:'身合天道', attack:50, damage:25, detail:'攻击 +50% · 伤害 +25% · 必中穿盾真伤'},
] as const;
export const DAO_LIMIT = DAO_REALMS.length;
