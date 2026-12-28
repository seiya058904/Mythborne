import { joinGrowth, type GrowthRun } from './growthRun';
import { PowerDigits } from './powerDigits';
import { FIELD_NOTES } from '../data/fieldNotes';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { computeSynergies } from '../engine/battleSummaryHelpers';
import type { GlEngine } from '../render/glEngine';
import { computeResonance, TREASURES } from '../data/treasures';
import type { GrowthOption } from '../engine/growth';
import { formationImpact, formationPower } from '../engine/power';
import { assess } from '../engine/skillValue';
import type { SaveSlotData } from '../types';
import { fmt } from './insignia';
import { astrolabe, escapeHtml } from './ornament';
import { formatSkillText } from './richText';
import './powerDisplay.css';

export const POWER_AXES = [
  { key: 'strike', label: '攻势', color: '#ffa679', note: '直接伤害、暴击、灼烧与破盾' },
  { key: 'guard', label: '生存', color: '#f2c779', note: '气血、防御、自疗、自盾与嘲讽' },
  { key: 'aid', label: '援护', color: '#79eed2', note: '治疗、护盾、净化、复活与增益' },
  { key: 'control', label: '控场', color: '#dabaff', note: '眩晕、封法、破甲、驱散与削怒' },
  { key: 'cycle', label: '周转', color: '#84cfff', note: '回怒、提速与五行衔接' },
] as const;

// One line in the existing five-axis readout. Keep the hint true for the
// current form, even when the player has only the starter deck.
const playHints:Record<string,[string,string?]>={
  hongjun:['每轮叠天道，扣血掉层，五重必中穿盾真伤','起手三重，全队25怒，五重必中穿盾真伤'],
  luohou:['全队增攻，自身逐轮增伤，队友受疗减弱','首次倒下满血复生，回满怒并增伤'],
  xifang:['轮初护住两人并回怒，半血及以下再净化','绝技与专属给全队净衣并回复20怒'],
  donghuang:['站前排，受击反震，绝技封法削怒','前排首次反震破甲，给身后队友加盾蓄势'],
  yuhuang:['压低敌方攻势，给队友增攻回怒','绝技与专属给全队蓄势，为下招增威'],
  kunpeng:['快过对手就能穿防，闪避后反击','闪避后连击两次，第二击为首击的2.1倍'],
  pangu:['扛住直伤回怒，前排持盾能替身后挡招','开场两层开天劲，带开天斧能耗盾增伤'],
  nuwa:['守住主攻，造化满五层能救命','绝技救全队，满契配蓄势可穿盾'],
  laojun:['神通接灵宝能净化，反过来回怒'],
  tongtian:['每轮布印，引爆真伤削怒','每轮布印，真伤削怒并贯穿同列'],
  yuanshi:['开局全队回怒，出招拆敌方增益','开场全队回50怒，驱散增益再回怒'],
  fuxi:['先立阵，保阵眼，破敌阵可续阵','绝技自动立阵，有阵就保护阵眼'],
  sun_wukong:['绝技燃血，残血猛攻，3层斗痕穿防80%','三棒能转火，第三棒震击其余敌人并护队'],
  yang_jian:['后排有盾也挡不住天眼绝技','拦截绝技，天眼贯列穿盾、削怒降攻'],
  nezha:['先点火，专属横扫灼烧最多的一排','先叠灼烧，再用莲火追击穿盾'],
  xingtian:['站前排，半血及以下受击必反','半血必反，每轮至多两次，反击回23怒'],
  hou_yi:['站后排打敌方后排，穿防又削怒','后排射后排能削怒，专属技收残血'],
  zhu_bajie:['站前排反击破甲，专属帮同列净化'],
  ao_bing:['站在主攻同列，轮初给盾和蓄势','同列护主攻，还能给另一名残血队友加盾'],
  sha_wujing:['先净化再披净衣，挡下次减益'],
  zhao_gongming:['攒财气全队增攻，花两层保护队友'],
  hong_haier:['给敌人挂火引，队友再打就多烧一次'],
  tieshan:['借风给火系队友，一招点燃一列'],
  yunxiao:['绝技削怒铺水，再让雷系接手','先立阵，削怒时可向队友转怒并蓄势'],
  wen_zhong:['水系先挂潮湿，引雷给全队回怒'],
  leizhenzi:['先挂潮湿或感电，雷击就能传导'],
  shen_gongbao:['队友先破甲，再出招更容易降攻','扩散诅咒时给残血队友加盾回怒'],
  baize:['先打出破绽，让队友接力重击','每轮首击破绽目标必暴，额外增伤35%'],
  guanyin:['优先解控，治疗溢出还能加盾'],
  jiang_ziya:['每轮先出主攻的专属，让他蓄势','每轮首张专属，让出招者满怒保命'],
  niu_mowang:['专属直冲盾最厚的一列，破盾回怒','站前排挨打反击破甲，给身后队友加盾'],
  tang_sanzang:['治疗送净衣，挡减益再打戒印夺怒'],
};

export function deityPowerAxes(s: SaveSlotData, id: string) {
  const { profile, total } = assess(s.roster[id] ?? { id, level: 1, stars: 1, skillLv: 1, realm: 0 });
  const axes=POWER_AXES.map(axis=>{
    const value=profile[axis.key], pct=100*value/(total||1);
    const share=value && pct<1?'不足 1%':`占 ${Math.round(pct)}%`;
    let note:string=axis.note;
    if(axis.key==='strike'&&!value) note=id==='nuwa'
      ?'女娲不直接攻击，攻击力增强治疗与护盾。'
      :'招式不造成伤害，治疗与护盾计入援护。';
    if(axis.key==='aid'&&id==='nuwa')note='治疗、护盾、造化、补天契与复活';
    if(axis.key==='aid'&&id==='hongjun')note='天道增攻增血、治疗、护盾与净化';
    if(axis.key==='aid'&&id==='luohou')note='在场时全队增攻，其他队友受疗与护体减弱';
    if(axis.key==='strike'&&id==='luohou')note='穿甲、暴击、逐轮增伤与魔威';
    if(axis.key==='guard'&&id==='luohou')note=s.roster[id]?.awakened?'气血、防御、吸血与首次满血复生':'气血、防御与招式吸血';
    if(axis.key==='guard'&&id==='kunpeng')note='气血、防御与速度带来的闪避';
    if(axis.key==='strike'&&id==='kunpeng')note='直击后排与闪避后的反击';
    if(axis.key==='strike'&&id==='donghuang')note='直接伤害与受击后的反震';
    if(axis.key==='control'&&id==='yuhuang')note='削怒与压低敌方攻击';
    if(axis.key==='aid'&&id==='xifang')note=s.roster[id]?.awakened?'全队护盾、减伤、净化与净衣':'全队护盾、减伤与净化';
    return {...axis,note,value,pct,share};
  });
  const [base,gift]=playHints[id]??[DEITIES[id].passive.name];
  const hint=s.roster[id]?.awakened&&gift?gift:base;
  return `<div class="contributions" role="group" aria-label="神将技能倾向">
    <header>技能倾向<small>点按查看</small></header>
    <div aria-hidden="true">${axes.map(a=>`<i style="width:${a.pct}%;--pigment:${a.color}"></i>`).join('')}</div>
    ${axes.map(a=>`<button data-axis="${a.key}" aria-pressed="false" style="--pigment:${a.color}">${a.label}<b>${Math.round(a.pct)}%</b></button>`).join('')}
    <div class="axis-notes" aria-live="polite">
      <p class="axis-note" data-explain="play"><strong>打法</strong>${hint}</p>
      ${axes.map(a=>`<p class="axis-note" data-explain="${a.key}" style="--pigment:${a.color}" hidden><strong>${a.label}${a.share}</strong>${a.note}</p>`).join('')}
    </div>
  </div>`;
}

const signed=(v:number)=>v===0?'持平':(v>0?'+':'−')+fmt(Math.abs(v));

export function powerMark(value:number,label='战力') {
  return `<span class="rating"><i class="dragon-gem" aria-hidden="true"></i><span class="sr-label">${label} </span>${fmt(value)}</span>`;
}

export function squadSeal(s:SaveSlotData) {
  const v=fmt(formationPower(s).total);
  return `<button class="squad-seal" data-open-modal="power" aria-label="全阵战力 ${v}，查看明细">
    <i class="dragon-gem" aria-hidden="true"></i><span>全阵战力</span><strong data-squad-total>${v}</strong></button>`;
}

export function powerCompare(before:number,after:number,unchanged='持平',changeLabel='',scope='全阵') {
  const delta=after-before;
  return `<div class="power-compare">
    ${changeLabel?`<span>预计全阵战力</span><small>${changeLabel}</small>`:`<span>${scope}</span>`}
    <div class="power-pair"><del>${fmt(before)}</del><i>→</i><b>${fmt(after)}</b></div>
    <em class="${delta===0?'':delta>0?'positive':'negative'}">${delta?signed(delta):unchanged}</em>
  </div>`;
}

export function partyPreview(current:SaveSlotData,draft:SaveSlotData,scope='全阵') {
  const before=computeSynergies(current.formation), after=computeSynergies(draft.formation);
  const lost=before.filter(b=>!after.some(a=>a.id===b.id));
  const gained=after.filter(a=>!before.some(b=>b.id===a.id));
  return powerCompare(formationPower(current).total,formationPower(draft).total,'持平','',scope) +
    lost.map(b=>`<p class="negative">换下${b.members.filter(id=>!draft.formation.includes(id)).map(id=>DEITIES[id].name).join('、')}，${b.name}失效</p>`).join('') +
    gained.map(b=>`<p class="positive">激活${b.name} · ${b.bonusText}</p>`).join('');
}

function secretLedger() {
  const names=(ids:readonly string[], entries:Record<string,{name:string}>)=>ids.map(id=>entries[id].name).join('、');
  return `<details class="field-notes">
    <summary><b>藏</b> 卷底有字 · 天机阵谱</summary>
    <div>
      <h3>天机阵谱</h3>
      <p>在「布阵」里打开「推荐阵容」，选「巅峰与经典」即可套用。缺卡时会尽量补位。没有双祖可试三清净土，缺老君可试紫霄莲台。</p>
      ${FIELD_NOTES.map((t,i)=>`<details>
        <summary><strong>${'壹贰叁肆伍陆柒捌玖'[i]??i+1}　${t.name}</strong></summary>
        <p>每排从左到右。</p>
        <dl>${[
          ['前排',names(t.formation.slice(0,3),DEITIES)],['后排',names(t.formation.slice(3),DEITIES)],
          ['灵宝',names(t.treasures,TREASURES)],['秘卷',names(t.scrolls,SECRET_SCROLLS)],
        ].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        <p>${t.tip}</p>
      </details>`).join('')}
      <h4>五席点将</h4>
      <p>想稳住全队，先练太上老君。鸿钧道祖擅长长战，罗睺魔祖带队强攻，通天教主引爆剑印压制敌方绝技。怕敌人叠增益就用元始天尊。</p>
      <h4>选宝留牌</h4>
      <p>换宝试阵中，混沌钟、造化玉碟、鸿蒙量天尺表现靠前。缺灵力可带混沌钟，每轮第一张花费至少2点灵力的牌会返还1点。首轮和三才共鸣合计只返1点。</p>
      <p>遇到锁格或锁列的重招，留好移形换影。锁将的招式会追人。</p>
      <h4>炉中有先后</h4>
      <p>老君在场，每轮能成丹一次。急着放绝技，先灵宝后神通，全队回12点怒气。怕减益拖住队友，就倒过来打，全队各清1个减益。阵法和护法都不能代替神通。</p>
      <h4>初入无尽</h4>
      <p>先练主攻和治疗。让悟空盯住一个前排打，斗痕叠到3层后更容易打穿。过无尽第1重后试试九曲黄河阵。多人只差30点怒气就能放绝技时，再用天鼓催征。</p>
    </div>
  </details>`;
}

export function powerLedger(s:SaveSlotData,gl:GlEngine) {
  const {total,items,bonds,breakdown}=formationImpact(s);
  const resonance=computeResonance(s.equippedTreasures);
  const labels={deity:'神将',treasure:'灵宝',scroll:'秘卷'} as const;
  return `<div class="power-ledger">
    <section class="power-source">
      <div class="power-overview">
        <i class="dragon-gem" aria-hidden="true"></i>
        <div><small>全阵战力</small><strong>${fmt(total)}</strong></div>
      </div>
      <p>神将战力已含专属牌，灵宝已含宝术。站位、羁绊与构筑联动另计。</p>
      <details class="link-ledger"><summary>战力构成</summary>
        ${[['上阵神将',breakdown.deities+breakdown.exclusives],['灵宝',breakdown.treasures+breakdown.actives],
          ['秘卷',breakdown.manuscripts],['道统共鸣',breakdown.resonance],['羁绊与联动',breakdown.bonds]]
          .map(([label,n])=>`<div><span>${label}</span><b>${fmt(Number(n))}</b></div>`).join('')}
        ${breakdown.links.map(l=>`<small>${escapeHtml(l.name)} ${signed(l.score)}</small>`).join('')}
      </details>
      ${bonds.length?`<details class="link-ledger" open><summary>羁绊效果</summary>
        ${bonds.map(b=>`<div><span>${escapeHtml(b.name)}</span><b>${signed(b.delta)}</b></div><small>${escapeHtml(b.description)}</small>`).join('')}
        <p>每项显示单独关闭该羁绊时的预计战力差。</p></details>`:''}
      <details class="link-ledger"><summary>道统共鸣 · ${resonance.title.split(' · ')[0]}</summary>
        <p>${formatSkillText(resonance.summary, { scaled: false })}</p></details>
    </section>
    <details class="tactics-account link-ledger" ${gl.width>850?'open':''}>
      <summary>当前构筑 · ${items.length} 项</summary>
      <p>每项都从当前全阵单独移除一次。正值表示保留有利，负值表示移除后预计更强。</p>

      ${items.map(item=>`<div><span>${escapeHtml(item.name)} <small>${labels[item.kind]}</small></span><b>${signed(item.delta)}</b></div>`).join('')}
    </details>
    ${secretLedger()}
  </div>`;
}

type Track={key:string;at:number;value:number;target:number;origin:number;end:number};
interface Context {
  save:SaveSlotData;
  settings:{reducedMotion:boolean};
  sound:{playPower(up:boolean,major:boolean,milestone:boolean):void};
  showToast(message:string):void;
}

/** A burst always belongs to an accepted edit. No effects for previews, page
 * mounts or loading a save. A second buy retargets the live counter, so the
 * number never snaps forward, scrolls back or queues blocking reveals. */
export class PowerDisplay {
  private totals=new WeakMap<SaveSlotData,number>();
  private last?:Track;
  private card?:Track;
  private pulse?:HTMLElement;
  private receipt?:GrowthRun;
  private badge=0;
  private frame=0;
  private timeout=0;
  private land?:()=>void;

  /** A local view change keeps the masthead. Land its live counter before
   * dismissing the previous transaction, even when animation frames paused. */
  settle() {
    if(!this.pulse)return;
    this.land?.();
    this.clear();
  }

  clear(){
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timeout);
    this.pulse?.remove();
    this.last=this.card=this.pulse=undefined;
    this.receipt=undefined;
    this.land=undefined;
    this.badge=0;
  }

  private next(key:string,a:number,b:number,time:number,duration:number,old?:Track):Track {
    const contiguous=old && old.key===key && old.target===a && time<old.end+130 &&
      Math.sign(b-a)===Math.sign(old.target-old.origin);
    return {key,at:time,value:contiguous?old.value:a,origin:contiguous?old.origin:a,target:b,end:time+duration};
  }

  change(host:Context,before:number,after:number,reason:string,quote?:GrowthOption) {
    const single=before===after;
    const card=quote?.gains.find(g=>g.label==='战力');
    if(single&&!card){
      this.clear();
      host.showToast(reason+' · 全阵战力持平');
      return;
    }
    const a=single?card!.before:before,b=single?card!.after:after;
    const key=quote?quote.kind+'/'+quote.id:'party';
    const previousBest=Math.max(this.totals.get(host.save)??0,before);
    this.totals.set(host.save,Math.max(previousBest,after));
    const threshold=Math.floor(after/10000)*10000;
    const now=performance.now();
    const prior=this.card&&now<this.card.end+130?this.receipt:undefined;
    const run=quote?joinGrowth(quote,prior):undefined;
    const combined=!!run && run.count>1;
    const reached=threshold>previousBest;
    const badge=reached?threshold:combined?this.badge:0;
    const milestone=!!badge;
    const major=!!run?.major||milestone||Math.abs(b-a)>.15*Math.max(a,1);
    const up=b>a;
    const quiet=host.settings.reducedMotion||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const landing=major?810:450;
    const track=this.next(single?key:'party/'+key,a,b,now,landing,!quote||combined?this.last:undefined);
    const detail=card?this.next(key,card.before,card.after,now,landing,combined?this.card:undefined):undefined;
    this.clear();
    this.last=track;
    this.card=detail;
    this.receipt=run;
    this.badge=badge;
    const delta=b-track.origin;
    const caption=milestone?`全阵突破 ${badge/10000} 万`:single?(quote?.kind==='treasure'?'战术指数':'单将战力'):'全阵战力';
    const title=single?reason+' · 全阵不变':
      run?.major&&quote&&!quote.major?reason.replace(quote.title,run.title):reason;
    const el=document.createElement('aside');
    el.className=`power-rise ${up?'up':'down'}${major?' high':''}${milestone?' summit':''}${quiet?' still':''}${quote?' training-pulse':''}${combined&&!reached&&!quote?.major?' continuous':''}`;
    el.style.setProperty('--land',landing+'ms');
    el.setAttribute('role','status');
    el.innerHTML=`<span class="sr-label">${escapeHtml(title)} · ${caption} ${fmt(b)}，${signed(delta)}</span>
      <div class="power-veil" aria-hidden="true">
        <div class="power-emblem">${major&&!quiet?astrolabe:''}<i class="dragon-gem"></i></div>
        <div class="power-ink">
          <header>${milestone?`全阵突破 <span>${badge/10000} 万</span>`:caption}<small>${escapeHtml(title)}</small></header>
          <div class="power-digits"><strong></strong><em>${signed(delta)}</em></div>
        </div>
      </div>
      ${quiet?'':`<i class="power-lens"></i><div class="power-dust">${Array.from({length:major?24:10},(_,i)=>
        `<i style="--x:${((i%2?1:-1)*(.25+i%11*.065)).toFixed(2)};--y:${((i*179%121)-60)/100};--d:${i%6*24}ms"></i>`).join('')}</div>`}`;
    const parent=document.querySelector(quote?'.collection .display-stage':'#ui-layer');
    if(!parent)return;
    this.pulse=el;
    parent.append(el);
    if (!quiet) host.sound.playPower(up,!!quote?.major||reached||(!quote&&major),reached);
    const counter=el.querySelector('strong')!;
    const all=Array.from(document.querySelectorAll<HTMLElement>('[data-squad-total]'));
    const personal=Array.from(document.querySelectorAll<HTMLElement>('[data-power]'));
    const start=track.value;
    const local=detail?.value??0;
    const drums=quiet?null:new PowerDigits(counter,start,b);
    const roll=(t:number)=>{
      if(this.pulse!==el)return;
      if(!el.isConnected){this.land=undefined; return;}
      const progress=quiet?1:Math.max(0,Math.min(1,(t-now)/(track.end-track.at)));
      const f=1-(1-progress)**3*(1+2.3*progress);
      const n=Math.round(start+(b-start)*f);
      const label=drums?.at(f)??fmt(n);
      if(!drums)counter.textContent=label;
      if(n!==track.value||progress===0||quiet){
        if(!single)for(const h of all)h.textContent=label;
        track.value=n;
      }
      if(detail) {
        const next=Math.round(local+(detail.target-local)*f);
        if(detail.value!==next||!progress)for(const h of personal)h.textContent=fmt(next);
        detail.value=next;
      }
      if(progress<1)this.frame=requestAnimationFrame(roll);
      else this.land=undefined;
    };
    this.land=()=>roll(track.end);
    roll(now);
    this.timeout=window.setTimeout(()=>this.settle(),quiet?1430:major?2240:1510);
    return run;
  }
}
