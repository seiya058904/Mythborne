import { ASCENSIONS, deityAspect } from '../data/apotheosis';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { awakeningGift, DEITIES, ELEMENT_INFO } from '../data/deities';
import { ORIGIN_TARGETS } from '../data/packs';
import { growthTotalCost } from '../engine/progression';
import { saveSlot } from '../engine/saveManager';
import { trialPreview, ascend, trialStatus } from '../engine/trials';
import type { GlEngine, CardRenderItem } from '../render/glEngine';
import type { SaveSlotData } from '../types';
import type { MythborneApp } from './app';
import { companionStage, portrait } from './catalogue';
import { fmt, icon, seal } from './insignia';
import { cloud } from './ornament';
import { riteMantle } from '../render/riteMantle';
import { PowerDigits } from './powerDigits';
import { formatSkillText } from './richText';
import './ascension.css';

type Scene = 'preview'|'earned'|'replay';
const verse: Record<string,[string,string]>={
  sun_wukong:['五行山下客','一念斗战佛'],
  yang_jian:['纵目开千嶂','金锋照九幽'],
  nezha:['烈火烧枯骨','青莲更此身'],
  pangu:['一斧开天地','万壑是吾身'],
  nuwa:['炼取五色石','来补九重天'],
  fuxi:['河中龙马出','一画判阴阳'],
  laojun:['炉中生紫气','一炁化三清'],
  yuanshi:['混沌初开日','天光入玉虚'],
  tongtian:['碧游悬四剑','一阵聚万仙'],
  hongjun:['紫霄传一炁','万道合吾身'],
  luohou:['黑莲生劫火','无相统群魔'],
  xifang:['莲开双圣座','一念渡恒沙'],
  donghuang:['金乌巡九野','一钟定洪荒'],
  yuhuang:['玉阙朝群圣','一敕动三界'],
  kunpeng:['北冥鱼化羽','扶摇九万里'],
  xingtian:['身首隔山岳','干戚舞不休'],
  hou_yi:['长弓逐九日','大地复清凉'],
  baize:['披图知百怪','万里夜无惊'],
  yunxiao:['金斗翻天水','黄河绕九重'],
  hong_haier:['焰里识真性','莲前一盏灯'],
  tieshan:['一扇收山火','九万里清风'],
  zhao_gongming:['玄坛开海市','珠光照四方'],
  guanyin:['一枝杨柳露','随处起慈航'],
  niu_mowang:['踏破千峰雪','昂首与天平'],
  wen_zhong:['双鞭驱墨雨','天眼御雷霆'],
  tang_sanzang:['锡杖鸣西土','心归一卷经'],
  ao_bing:['昨夜冰封海','今朝星作冠'],
  jiang_ziya:['渭水垂空钓','岐山敕众神'],
  leizhenzi:['振翼出西岐','风雷随我行'],
  shen_gongbao:['一语留仙步','千潮镇北溟'],
  zhu_bajie:['天河收战鼓','净坛享人间'],
  sha_wujing:['九珠沉弱水','一杖渡迷津'],
};

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const fade=(t:number,a:number,b:number)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n)};
const rgb=(hex:string):[number,number,number]=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255) as [number,number,number];

export function destinyLink(s:SaveSlotData,gl:GlEngine,id:string){
  const v=trialStatus(s,id), tier=deityAspect(id,true);
  const label=v.state==='complete'?'已证道':v.state==='ready'?'可证道':'证道预览';
  return `<button data-destiny="${id}" class="destiny-link ${tier.finish} ${label==='可证道'?'attainable':''}" style="--tint:${tier.color}">
    <span class="future-face">${portrait(gl,'deity',id,'card',true)}</span>
    <span><b>${tier.title}</b><small>${ASCENSIONS[id].gift}</small></span><strong>${label} <em>›</em></strong>
  </button>`;
}

/** Both the in-book preview and the award render the real two portraits.
 * Neither writes an unlock. Playback follows a successful save. */
export class AscensionRite {
  private readonly hero;
  private readonly promise;
  private readonly path;
  private readonly gain;
  private readonly gate;
  private offering:HTMLElement|null=null;
  private readonly gift;
  private evolved=true;
  private lastSwap=-4;
  private age=0;
  private clock=0;
  private jump=false;
  private sceneRoot?:HTMLElement;
  private count?:PowerDigits;
  private nextTone=0;
  private reduced:boolean;
  private readonly unveiling:boolean;

  constructor(readonly id:string,s:SaveSlotData,readonly mode: Scene,calm:boolean){
    this.hero=DEITIES[id];
    this.promise=deityAspect(id,true);
    this.path=ASCENSIONS[id];
    this.gift=awakeningGift(id,s.roster[id]?.skillLv);
    this.gain=trialPreview(s,id);
    this.gate=trialStatus(s,id);
    this.reduced=calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.unveiling=mode==='earned'||mode==='replay';
    this.jump=this.reduced;
  }

  private costume(gl:GlEngine) {
    const label=(after:boolean)=>after?this.promise:deityAspect(this.id);
    return `<div class="form-switch" aria-label="切换形态">${[false,true].map(after=>{
      const v=label(after);
      return `<button data-form="${after?'new':'old'}" style="--tint:${v.color}" aria-pressed="${after===this.evolved}">
        <span>${portrait(gl,'deity',this.id,'card',after)}</span><b><small>${v.tier} · ${after?'证道':'初相'}</small>${v.title}</b></button>`;
    }).join('')}</div>`;
  }

  private offer(gl:GlEngine,s:SaveSlotData) {
    const {oldStats,newStats,oldPower,newPower}=this.gain;
    const {level,state,cost}=this.gate;
    const owned=s.roster[this.id], ready=state==='ready', done=state==='complete';
    const champion=this.hero.name;
    const objective=(checked:boolean,goal:string)=>`<li class="${checked?'met':''}">${icon(checked?'check':'lock')}${goal}</li>`;
    const campaignId=companionStage(this.id);
    const stageName=campaignId?CAMPAIGN_STAGES.find(v=>v.id===campaignId)?.name:'';
    const button={missing:campaignId?'前往 '+campaignId:'前往启卷',train:'去修行',source:'去寻仙',ready:'消耗 '+cost+' 枚证道',complete:'重温证道'}[state];
    const stats=([['hp','气血'],['atk','攻击'],['def','防御']] as const).map(([key,label])=>
      `<div><span>${label}</span><b>${fmt(oldStats[key])}</b><i>➜</i><strong>${fmt(newStats[key])}</strong></div>`).join('');
    const missingDao=Math.max(0,cost-s.daoSource);
    const training=growthTotalCost('deity',this.id,owned?.level??1,level);
    const target=ORIGIN_TARGETS.find(t=>t.id===this.id);
    const obtain=campaignId?`首通 ${campaignId}${stageName?`「${stageName}」`:''}，免费迎${champion}入册。`
      :target&&s.originProgress<target.goal?`三种神将卷均可收录${champion}，定向进度 ${fmt(s.originProgress)} / ${fmt(target.goal)}，达标必得。`
      :`寻仙启卷有机会收录${champion}。`;
    const footerNote=ready
      ? `持有道源 ${s.daoSource} 枚 · 证道后余 ${s.daoSource-cost} 枚`
      : done
        ? '证道神通常驻生效 · 随时可重温'
        : state==='source'
          ? `还差 ${missingDao} 枚道源（寻仙或首通 4-3 / 5-3 / 无尽每 3 重可得）`
          : state==='train'
            ? `${owned!.level} → ${level} 级需 ${fmt(training)} 修为`
            : campaignId
              ? `首通 ${campaignId} 免费入册 · 需 ${level} 级与 ${cost} 枚道源`
              : `升至 ${level} 级需 ${fmt(training)} 修为 · 证道需 ${cost} 枚道源`;
    return `<div class="destiny-left">${this.costume(gl)}</div>
      <aside class="destiny-record">
        <div class="destiny-leaf" data-scroll="rite-${this.id}" tabindex="0">
          <header><div>${cloud} ${champion} · ${done?'证道圆满':'证道'} ${cloud}</div>
            <h1><span>${this.promise.title}</span>${seal(this.promise.tier)}</h1></header>
          <div class="destiny-count"><small>${owned?owned.level+' 级':'1 级'} · 单卡战力</small>
            <span>${fmt(oldPower)}</span><i>➜</i><strong>${fmt(newPower)}</strong>
            <em>+${fmt(newPower-oldPower)}</em></div>
          <div class="destiny-stats">${stats}</div>
          <article><h2>${icon('spark')}${this.gift.name}<small>${done?'已掌握':'证道神通'}</small></h2>
            <p>${formatSkillText(this.gift.desc)}</p></article>
          ${done?`<p class="achieved">${seal('成')}道成「${this.path.ordeal}」 · 证道神通已生效</p>`:`
          <section class="trial-plan">
            <div class="source-offer"><i class="dao-gem"></i><div>
              <h2>鸿蒙道源 <small>持有 ${s.daoSource} / 需 ${cost} 枚</small></h2>
              <ul>${!owned?objective(false,campaignId?`首通 ${campaignId} 收录`:'寻仙收录'):''}${objective(!!owned&&owned.level>=level,owned?`修行 ${owned.level}/${level} 级`:`修行至 ${level} 级`)}${objective(s.daoSource>=cost,`道源 ${s.daoSource}/${cost} 枚`)}</ul>
            </div></div>
            ${state==='missing'?`<p class="obtain">${obtain}</p>`:''}
            <p>首通 4-3 得 1 枚道源，5-3 得 2 枚。无尽每 3 重首通得 1 枚，寻仙启卷也有机会获赠。</p>
          </section>`}
        </div>
        ${ready?`<section class="rite-pledge" aria-live="polite">
          <header><div>${cloud} ${champion} · 证道 ${cloud}</div>
            <h1><span>${this.promise.title}</span>${seal(this.promise.tier)}</h1></header>
          <div class="pledge-gem"><i class="dao-gem"></i></div>
          <p id="pledge-cost">献上鸿蒙道源 <strong>× ${cost}</strong></p>
          <p>持有 ${s.daoSource} 枚　→　剩余 ${s.daoSource-cost} 枚</p>
          <small>习得证道神通「${this.gift.name}」 · 单卡战力 +${fmt(newPower-oldPower)}</small>
        </section>`:''}
        <footer><span>${footerNote}</span>
          <button data-rite-act="next" class="imperial"><span>${button} ${icon(ready?'campaign':'star')}</span>${ready?`<span class="pledge-label">确认消耗 ${cost} 枚</span>`:''}</button>
          ${ready?'<button class="plain" data-rite-act="cancel" aria-describedby="pledge-cost">再想想</button>':''}</footer>
      </aside>`;
  }

  private ceremony(){
    const [left,right]=verse[this.id],{oldPower,newPower,oldTeam,newTeam}=this.gain;
    const stamp=this.mode==='replay'?'重温':'证道';
    const team=newTeam!==oldTeam;
    const cost=this.gate.cost;
    const points=Array.from({length:cost},(_,i)=>`<i style="--arc:${360*i/cost}deg"></i>`).join('');
    const offering=this.mode==='earned'&&!this.jump?`<div class="offering" aria-hidden="true">
      <div class="orbital">${points}</div><i class="dao-gem"></i></div>`:'';
    return `${offering}<div class="zenith-words"><span>${left}</span><span>${right}</span></div>
      <div class="awakening-seal"><b>${this.hero.name}</b><span>${stamp}</span></div>
      <footer class="ascension-plate">
        <div class="glory-title"><small>${this.promise.tier} <i></i> ${this.hero.name}</small><h1><span>${this.promise.title}</span>${seal(stamp)}</h1></div>
        <div class="heaven-power"><div><small>单卡战力</small><strong data-drums>${fmt(oldPower)}</strong><em>+${fmt(newPower-oldPower)}</em></div>
          <div><b>${this.gift.name}</b>${team?`<span>全阵战力 ${fmt(newTeam)} <b>+${fmt(newTeam-oldTeam)}</b></span>`:''}</div></div>
        <button data-rite-act="accept" class="imperial">${this.mode==='replay'?'返回':'收录神相'}</button>
      </footer>
      <button class="quiet skip-ascension" data-rite-act="skip">跳过演出 ›</button>`;
  }

  render(gl:GlEngine,s:SaveSlotData) {
    const particles=this.reduced?'':Array.from({length:this.unveiling?40:15},(_,i)=>
      `<i style="--a:${(i*137.51).toFixed(2)}deg;--w:${4+i%4*1.6}px;--r:${(18+i%12*3.4).toFixed(1)}vmin;--delay:${i%9*40}ms"></i>`).join('');
    return `<main class="workbench interactive destiny ${this.unveiling?'unveiling':'planning'} ${this.promise.finish} ${this.jump?'settled':''}" style="--tint:${this.promise.color}" aria-label="${this.hero.name}证道">
      <div class="sky-bank" aria-hidden="true"></div><div class="golden-haze" aria-hidden="true"></div>
      <div class="starmotes" aria-hidden="true">${particles}</div>
      ${this.unveiling?this.ceremony():`<button data-rite-act="back" class="quiet destiny-back">${icon('back')} 神将册</button>${this.offer(gl,s)}`}
    </main>`;
  }

  bind(root:HTMLElement,host:MythborneApp) {
    const page=this.sceneRoot=root.querySelector<HTMLElement>('.destiny')!;
    this.offering=page.querySelector('.offering');
    const total=page.querySelector<HTMLElement>('[data-drums]');
    if(total) {
      this.count=new PowerDigits(total,this.gain.oldPower,this.gain.newPower);
      this.count.at(this.jump?1:0);
    }
    page.onclick=e=>{
      const b=(e.target as Element).closest('button')?.dataset;
      if(!b)return;
      if(b.form) {
        this.cancelPledge();
        const next=b.form==='new';
        if(next===this.evolved)return;
        this.evolved=next;
        this.lastSwap=this.clock;
        for(const el of page.querySelectorAll<HTMLElement>('[data-form]')) el.setAttribute('aria-pressed',String(el.dataset.form===b.form));
        host.sound.playCardLift();
        return;
      }
      if(b.riteAct==='skip')return this.skip();
      if(b.riteAct==='cancel')return this.cancelPledge();
      if(b.riteAct==='back'||b.riteAct==='accept')return this.back(host);
      if(b.riteAct==='arrange')return host.rearrange();
      if(b.riteAct!=='next')return;
      const {state}=trialStatus(host.save,this.id);
      const campaignId=companionStage(this.id);
      if(state==='missing') return campaignId?host.seekStage(campaignId):host.seek('deity');
      if(state==='complete')return host.showDestiny(this.id,'replay');
      if(state==='train')return host.navigate('roster',{focus:this.id,grow:true});
      if(state==='source')return host.seek('deity');
      if(!page.classList.contains('pledging')){
        if(!this.evolved)page.querySelector<HTMLButtonElement>('[data-form=new]')!.click();
        page.classList.add('pledging');
        page.querySelector<HTMLButtonElement>('[data-rite-act=cancel]')!.focus({preventScroll:true});
        host.sound.playGuzhengNote(523,.52,.15);
        return;
      }
      if(ascend(host.save,this.id,saveSlot))host.showDestiny(this.id,'earned');
      else host.showToast('未能保存，道源未扣除。请检查存档。');
    };
    if(this.unveiling && this.jump) host.sound.playGrowth(true);
    if(!this.unveiling)host.sound.playCardLift();
  }

  private cancelPledge() {
    if(!this.sceneRoot?.classList.contains('pledging'))return false;
    this.sceneRoot.classList.remove('pledging');
    this.sceneRoot.querySelector<HTMLButtonElement>('[data-rite-act=next]')!.focus({preventScroll:true});
    return true;
  }

  private skip(){
    this.jump=true;
    this.offering=null;
    this.sceneRoot?.classList.add('settled');
    this.count?.at(1);
  }

  setReducedMotion(reduced:boolean) {
    this.reduced=reduced;
    if (reduced && this.unveiling && !this.jump) this.skip();
  }

  back(host:MythborneApp){
    if(this.cancelPledge())return;
    if(this.unveiling&&!this.jump&&this.age<2.76) return this.skip();
    if(this.mode==='replay')return host.showDestiny(this.id);
    if(this.unveiling)return host.navigate('roster',{focus:this.id});
    host.closeDestiny();
  }

  tick(dt:number,host:MythborneApp) {
    this.clock+=dt;
    if(!this.unveiling||this.jump||this.age>3.4)return;
    this.age+=dt;
    if(this.offering){
      const draw=fade(this.age,.08,.49), close=fade(this.age,.62,1.06);
      const style=this.offering.style;
      style.setProperty('--rise',draw.toFixed(3));
      style.setProperty('--join',close.toFixed(3));
      style.setProperty('--spin',(this.age*123+close*131).toFixed(1)+'deg');
      if(this.age>=1.07)this.offering=null;
    }
    const cues=[0,.45,.92,1.19,1.88];
    while(this.nextTone<cues.length && this.age>=cues[this.nextTone]){
      const i=this.nextTone++;
      if(i===0) {host.sound.duckBgm(2.85,.36);host.sound.playWarDrum(.45);}
      if(i===1) host.sound.playOffering(this.gate.cost);
      if(i===2) host.sound.playGuzhengNote(392,.83,.2);
      if(i===3) host.sound.playGrowth(true);
      if(i===4) host.sound.playPower(true,true,true);
    }
    const n=clamp((this.age-1.88)/.81);
    if(n>0 && this.count)this.count.at(1-(1-n)**3*(1+2*n));
    if(n===1) this.count=undefined;
  }

  draw(gl:GlEngine,time:number,px:number,py:number) {
    const ceremonial=this.unveiling;
    const t=ceremonial&&!this.jump?this.age:4;
    const {width:w,height:h}=gl;
    const quiet=this.reduced;
    const vertical=h>=w*1.04;
    const turn=quiet?0:this.clock;
    const width=Math.max(w,h*1.76)*(1.026+.1*(1-fade(t,.9,2.1)));
    const drift=quiet?0:1;
    const awaken=fade(t,.96,1.48);
    const charge=fade(t,.14,1.13);
    const shock=fade(t,1.03,1.26)*(1-fade(t,1.28,1.94));
    const swap=quiet?1:fade(this.clock-this.lastSwap,0,.34);
    const fresh=ceremonial?t>=1.06:this.evolved;
    const entity=deityAspect(this.id,fresh);
    const eyeX=(ceremonial||vertical)?.5:w<=1040?.257:.286;
    const eyeY=ceremonial?(vertical?.367:.47):vertical?.234:.425;
    const size=ceremonial?Math.min(h*(vertical?.77:.954),w*1.099):
      vertical?Math.min(h*.456,w*.93):Math.min(h*.84,w*.62);
    const height=size*(1+.075*(1-swap)+.15*(1-fade(t,1.06,1.82))*Number(fresh) - .12*Number(!fresh&&ceremonial));
    const x=w*eyeX+px*size*.012*drift;
    const y=h*eyeY+(py*.008*drift+.115*(1-fade(t,1.03,1.93))*Number(fresh))*size;
    const ringY=y-height*.15, radius=height*(fresh?1.13:1.01);
    const seal=['sun_wukong','nezha','guanyin','tang_sanzang','nuwa','hong_haier','xifang'].includes(this.id)?'lotus':
      this.hero.element==='water'?'tide':this.hero.path==='martial'?'dragon':'sky';
    gl.drawPanel('ascension',w*.5-px*w*.011*drift,h*.50-py*h*.011*drift,width,width/1.777,
      ceremonial?.4+.6*fade(t,1.05,1.85):1);
    gl.drawAureole('sky',x,ringY,radius*(1.29+.12*shock),-turn*.05+charge*.38,.59);
    gl.drawAureole(seal,x,ringY,radius,turn*.071-.76*charge,.89);
    if(fresh)gl.drawAureole('sky',x,ringY,radius*.80,-turn*.1,.31,true);
    if(shock>0)gl.drawAureole(seal,x,ringY,radius*(.73+.85*fade(t,1.05,1.90)),turn*.1,.71*shock,true);
    const alpha=ceremonial?(fresh?awaken:1-fade(t,.8,1.08)):1;
    if(fresh)riteMantle(gl,this.id,entity.finish,x,y,height,turn,awaken*swap,shock,
      !vertical&&size<(ceremonial?w*.65:w*.404));
    const figure:CardRenderItem={
      id:'ascension-'+this.id,artId:entity.artId,figureOnly:true,finish:entity.finish,
      x,y,w:height*6/7,h:height,rarity:entity.rarity,
      frameColor:rgb(entity.color),elemColor:rgb(ELEMENT_INFO[this.hero.element].color),element:this.hero.element,
      tiltX:drift*(px*.056+Math.sin(turn*.6)*.034),tiltY:drift*(-py*.044+Math.cos(turn*.61)*.019),
      flip:0,roll:0,lift:0,hover:.35,seed:1.7,alpha,
      hitFlash:.44*shock+.16*(1-swap),activeGlow:0,telegraph:0,dim:0,dissolve:0,
    };
    gl.drawCards([figure],quiet?0:time);
  }
}
