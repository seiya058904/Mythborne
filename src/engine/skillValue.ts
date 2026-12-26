import { DEITIES, getSkillMultiplier } from '../data/deities';
import type { OwnedDeity, SkillSpec, StatusGrantSpec } from '../types';
import { computeDeityStats } from './progression';

export const AXES=['strike','guard','aid','control','cycle'] as const;
export type Axis=typeof AXES[number];
export type Profile=Record<Axis,number>;
const empty=():Profile=>({strike:0,guard:0,aid:0,control:0,cycle:0});

// Four actions against a mixed formation. A point of capacity is one useful
// attack, heal, avoided hit or turn. These are opportunities (not proc counts).
// Secondary targets, wasted recovery and tempo already spent have lower value.
// Self-max-HP guard ratios already scale with `worth.guard`, so use a bounded
// reference factor (`REF_GUARD_HP`) instead of `a.hp / a.atk` to avoid quadratic hp²/atk inflation.
const REF_GUARD_HP = 3.0;

function effect(s:SkillSpec,crit:number) {
  const v=empty();
  const targets=(s.target==='all_enemies' || (s.target==='all_allies' && s.power===0))?2.2:s.target==='enemy_row'?1.68:s.target==='enemy_col'?1.46:1;
  const friends=s.target==='all_allies'||s.allyTarget==='all'?2.55:1;
  const reach=s.power+(targets-1)*(s.secondaryPower??s.power);
  v.strike=reach*crit*(1+Number(!!s.ignoreShield)*.15+Math.max(0,(s.shieldBreakerMult??1)-1)*.08+
    Number(!!s.pierceFront)*.06+(s.executeThreshold??0)*.23+(s.bonusPerStatus?.mult??0)*.83);
  v.guard=REF_GUARD_HP*((s.selfHealMaxHpRatio??0)*.54+(s.selfShieldMaxHpRatio??0)*.68)+reach*(s.lifesteal??0)*.58;
  v.aid=friends*((s.healRatio??0)*.74+(s.shieldRatio??0)*.8);
  v.aid+=Math.min(2,s.cleanseCount??0)*.26*friends;
  v.control+=Math.min(2,s.dispelCount??0)*.22*targets+Number(!!s.breakArray)*.52;
  const drain=(s.rageDrain??0)*(s.target==='random_enemies'?(s.hits??1):targets);
  v.control+=drain/54;
  v.cycle+=((s.rageGrant??0)*friends+(s.rageSteal?drain*.64:0))/50;
  const count=(a:StatusGrantSpec,allied:boolean)=>{
    const limit=a.onSelf||a.primaryOnly?1:allied?friends:targets;
    const q=limit*(a.chance??1)*(1+.26*(Math.min(3,a.turns)-1));
    const amount=q*a.value;
    switch(a.kind) {
      case 'stun':v.control+=q*1.12;break;
      case 'seal':v.control+=q*.58;break;
      case 'taunt':v.guard+=q*.51;break;
      case 'burn':v.strike+=q*.38;break;
      case 'sutra':v.control+=q*.32;break;
      case 'wet':case 'shock':v.cycle+=q*.25;break;
      case 'atk_down':case 'def_down':case 'weak_spot':v.control+=amount*2.3;break;
      case 'spd_down':v.control+=amount*1.6;break;
      case 'undying':v[a.onSelf?'guard':'aid']+=q*.89;break;
      case 'atk_up':case 'crit_up':v[a.onSelf?'strike':'aid']+=amount*2.5;break;
      case 'spd_up':v.cycle+=amount*1.45;break;
      case 'def_up':case 'regen':v[a.onSelf?'guard':'aid']+=amount*2.8;break;
      case 'thorns':v.strike+=amount*1.25;break;
    }
  };
  s.statuses?.forEach(a=>count(a,false));
  s.allyStatuses?.forEach(a=>count(a,true));
  return v;
}

// Effects which have no numeric field on SkillSpec. Each estimate names
// its actual channel. Keep conditional payoffs separate from reliable ones.
function traits(id:string,awakened:boolean,crit:number,hpPerAtk:number):Profile {
  const w=Number(awakened), v=empty();
  switch(id) {
    case 'pangu': // starting shield, mitigation, cover, then shield-scaled axe
      v.guard=REF_GUARD_HP*.30*2.2+1.55; v.aid=1.15; v.strike=w*hpPerAtk*.50*.34*1.85;break;
    case 'nuwa': // five stones, maintaining a carry, timely returns
      v.aid=hpPerAtk*(.1*2.2+.06*1.6+.18*.45+.3*.32+.55*.46+w*(.45*.58+.60*.35))+.95;
      v.cycle=w*(22*1.45+35*.45)/50+(.35*.45+w*.35*.7);v.aid+=.12*2*4*1.6+w*.28;break;
    case 'fuxi':v.control=.24*3.3;v.aid=.12*4+.15*2+w*1.15;v.cycle=.62+w*.7;break;
    case 'laojun':v.guard=.32;v.cycle=4*.20+1.25+w*1.55;v.aid=1.05+.55;break;
    case 'yuanshi':v.cycle=20*5/65+w*(16*4/70+12*5/130);v.control=.22*4+w*.42;break;
    case 'tongtian':v.strike=.42*(3.3+w*1.8);v.control=.36;break;
    case 'sun_wukong':v.guard=REF_GUARD_HP*(.38*.64-.10);v.strike=crit*(.10*1.2*4+.12+w*.32);
      v.cycle=.35*.64;v.aid=w*.90*1.9;break;
    case 'nezha':v.guard=.48;v.strike=.12*4*crit;v.cycle=.18*3;v.aid=w*(.25*hpPerAtk*.62+.7);break;
    case 'yang_jian':v.strike=crit*(.25*3.8+.20*3)+w*.65*1.2;v.control=w*(.45+.58+.3);break;
    case 'xingtian':v.strike=crit*(.78*(1.8+.75*w)+.6*.33*4);v.control=.18*2*(1+.3*w);v.guard=w*1.1;v.cycle=w*.84;break;
    case 'hou_yi':v.strike=crit*(.14+.16+.08)*3.6+w*.2;break;
    case 'baize':v.control=.22*3;break;
    case 'yunxiao':v.aid=.08*hpPerAtk*3.6;v.cycle=w*.5*115/50;v.control=.58;break;
    case 'hong_haier':v.strike=.48;v.cycle=6*5/50;break;
    case 'tieshan':v.control=.15*4+.7;v.aid=.55+w*1.5+.38*2.4;break;
    case 'zhao_gongming':v.aid=.06*4*2+.86;v.cycle=w*(1+15*5/55);break;
    case 'guanyin':v.aid=.65*2.2+.5*hpPerAtk*.44+.32+w*(.35*hpPerAtk*.65+.22);v.cycle=12*3/50;break;
    case 'niu_mowang':v.cycle=20*1.4/50;v.strike=.8*1.4+w*.8*1.95;break;
    case 'wen_zhong':v.cycle=12*5*1.6/55+w*12*2/50;v.control=w*.58*2;break;
    case 'tang_sanzang':v.control=1.2;v.aid=.85+.45+w*.35*hpPerAtk*.84;v.cycle=w*35/50;break;
    case 'ao_bing':v.aid=.12*hpPerAtk*2.2+.36;v.strike=w*.95*2.4;v.control=w*.15*2.4;break;
    case 'jiang_ziya':v.cycle=.08*5+8*4/50+w*1.7;v.aid=.32+w*.89;break;
    case 'leizhenzi':v.strike=.34*2.5*(1+1.9*w);break;
    case 'shen_gongbao':v.control=.65*.15*5+w*1.55;break;
    case 'zhu_bajie':v.strike=.35*3;v.control=.18*2.2;v.aid=.22;v.cycle=.36+.3*w;v.guard=w*.12*REF_GUARD_HP+.6;break;
    case 'sha_wujing':v.guard=.08*REF_GUARD_HP*2+.58;v.aid=.22*hpPerAtk*.68+.38+w*(.12*hpPerAtk*2+.24);
      v.control=.32*1.65;break;
  }
  return v;
}

export function assess(o:OwnedDeity) {
  const d=DEITIES[o.id],a=computeDeityStats(o);
  const crit=1+a.crit*(a.critDmg-1);
  const hpPerAtk=a.hp/a.atk;
  const basic=effect(d.basic,crit), ultimate=effect(d.ultimate,crit);
  const card=effect(d.exclusive.skill,crit);
  const gift=traits(o.id,!!o.awakened,crit,hpPerAtk);
  const active=empty(),native=empty();
  const access=(d.exclusive.reusable?1.06:.92)*(1-.086*(d.exclusive.cost-1));
  const ult=Math.min(1.26,3.1*d.basic.rageGain/100);
  let use=0,order=0;
  for(const k of AXES) {
    native[k]=basic[k]*(3-ult)+ultimate[k]*ult+gift[k];
    active[k]=card[k]*access;
    use+=native[k];order+=active[k];
  }
  // A turn of control, a % save or a borrowed crit derives value from the
  // unit it affects. Use a peer at the same growth, not the caster's ATK.
  const peer=a.atk/d.baseStats.atk*220;
  const armour=a.def/d.baseStats.def*100;
  const scale=getSkillMultiplier(o.skillLv)*(1+.0019*a.spd);
  const worth:Profile={
    strike:a.atk,guard:a.hp/10.6,aid:.34*a.atk+.66*peer,
    control:peer,cycle:peer,
  };
  // Consecutive opportunities compete for the same enemy and lost HP.
  // Keep a separate term for distinct channels which can resolve together.
  const value=(capacity:Profile,n:number,weight:number) => {
    let budget=0;
    for (const k of AXES) {
      capacity[k]=scale*worth[k]*weight*(capacity[k]/(n+9)+.245*capacity[k]/(capacity[k]+5));
      budget+=capacity[k];
    }
    return budget;
  };
  let sustained=value(native,use,5.38);
  const tactic=Math.round(value(active,order,2.32));
  // A saved action cannot be replaced by more healing. Credit the fraction of
  // a teammate turn preserved, separately from recovered HP (already in aid).
  const w=Number(!!o.awakened);
  const savedTurns = ({
    nuwa:.42+.36+.13+w*.36, // team undying, revival, creation, multiple returns
    guanyin:.44+w*.13,      // delayed revival with overflow protection
    tang_sanzang:.42+w*.74, // prevent lost action, then immediate death intercept
    zhao_gongming:.22+w*.14, // base exclusive investiture + awakened wealth cadence
  } as Record<string,number>)[o.id]??0;
  // The first exposed hit per opponent is a guaranteed critical hit. Its
  // benefit is the ally's extra damage above their ordinary critical chance.
  const peerCrit=.18+(o.stars-1)*.025+o.realm*.015;
  const peerCritDmg=1.55+(o.stars-1)*.06+(o.skillLv-1)*.04;
  const exposed=o.id==='baize'&&w ? 4*.82*(1-peerCrit)*(peerCritDmg-1):0;
  const tempo=peer*scale*(.88*savedTurns+.58*exposed);
  native.aid+=tempo;
  sustained+=tempo;
  // The armour bypass is worth more against high DEF. Discount the theoretical
  // advantage for exposed targets, wasted last hits and missed conditions.
  const pierce=1+1.45*armour/(armour+520);
  const trueHits=({
    hou_yi:w*1.3*1.25*pierce, // wound cap raised to 175% ATK (discounted for single/col target cap)
    hong_haier:w*.36*3.2*pierce, // 55% extra detonation + tightened burn cap
    tongtian:.42*(3.3+w*1.8)*(pierce-1),
    niu_mowang:.8*(.8+w*1.5)*(pierce-1),
    yang_jian:w*.65*1.3*(pierce-1),
    pangu:w*hpPerAtk*.50*.18*1.8*(pierce-1),
  } as Record<string,number>)[o.id]??0;
  const penetrating=a.atk*scale*.42*trueHits;
  native.strike+=penetrating;
  sustained+=penetrating;
  const guard=a.hp*.395+a.def*2.2;
  const body=Math.round(guard+sustained);
  const profile=empty();
  let assigned=0;
  for(const k of AXES) {
    profile[k]=Math.round(native[k]+active[k]+(k==='guard'?guard:0));
    assigned+=profile[k];
  }
  profile.guard+=body+tactic-assigned;
  return {body,tactic,total:body+tactic,profile};
}
