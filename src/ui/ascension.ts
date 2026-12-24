import { ASCENSIONS, deityAspect } from '../data/apotheosis';
import { AWAKENING_GIFTS } from '../data/ascendantSkills';
import { DEITIES, ELEMENT_INFO } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { trialPreview, trialStage, trialStatus } from '../engine/trials';
import type { GlEngine, CardRenderItem } from '../render/glEngine';
import type { SaveSlotData } from '../types';
import type { MythborneApp } from './app';
import { companionStage, portrait } from './catalogue';
import { fmt, icon, seal } from './insignia';
import { cloud } from './ornament';
import { riteMantle } from '../render/riteMantle';
import { PowerDigits } from './powerDigits';
import './ascension.css';

type Scene = 'preview'|'earned'|'defeat'|'replay';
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
  const label=v.state==='complete'?'已证道':v.state==='ready'||v.state==='deploy'?'可应劫':'证道预览';
  return `<button data-destiny="${id}" class="destiny-link ${tier.finish} ${label==='可应劫'?'attainable':''}" style="--tint:${tier.color}">
    <span class="future-face">${portrait(gl,'deity',id,'card',true)}</span>
    <span><b>${tier.title}</b><small>${ASCENSIONS[id].gift}</small></span><strong>${label} <em>›</em></strong>
  </button>`;
}

/** Both the in-book preview and the award render the real two portraits.
 * Neither writes an unlock. Playback only starts after the trial has settled. */
export class AscensionRite {
  private readonly hero;
  private readonly promise;
  private readonly path;
  private readonly gain;
  private readonly stage;
  private readonly gate;
  private readonly gift;
  private evolved=true;
  private lastSwap=-4;
  private age=0;
  private clock=0;
  private jump=false;
  private sceneRoot?:HTMLElement;
  private count?:PowerDigits;
  private nextTone=0;
  private readonly reduced:boolean;
  private readonly unveiling:boolean;

  constructor(readonly id:string,s:SaveSlotData,readonly mode: Scene,calm:boolean){
    this.hero=DEITIES[id];
    this.promise=deityAspect(id,true);
    this.path=ASCENSIONS[id];
    this.gift=AWAKENING_GIFTS[id];
    this.gain=trialPreview(s,id);
    this.stage=trialStage(id);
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
    const {level,state,gateLabel,cleared,deployed}=this.gate;
    const owned=s.roster[this.id], ready=state==='ready', done=state==='complete';
    const champion=this.hero.name;
    const objective=(checked:boolean,goal:string)=>`<li class="${checked?'met':''}">${icon(checked?'check':'lock')}${goal}</li>`;
    const campaignId=companionStage(this.id);
    const button={missing:campaignId?'前往 '+campaignId:'前往寻仙',train:'去修行',deploy:'安排上阵',gate:'前往挑战',ready:this.mode==='defeat'?'再战':'应劫',complete:'重温证道'}[state];
    const stats=([['hp','气血'],['atk','攻击'],['def','防御']] as const).map(([key,label])=>
      `<div><span>${label}</span><b>${fmt(oldStats[key])}</b><i>➜</i><strong>${fmt(newStats[key])}</strong></div>`).join('');
    const opponents=[...this.stage.enemies].sort((a,b)=>Number(b.isBoss)-Number(a.isBoss));
    return `<div class="destiny-left">${this.costume(gl)}</div>
      <aside class="destiny-record">
        <div class="destiny-leaf" data-scroll="rite-${this.id}" tabindex="0">
          <header><div>${cloud} ${champion} · ${this.mode==='defeat'?'应劫未成':done?'证道圆满':'证道'} ${cloud}</div>
            <h1><span>${this.promise.title}</span>${seal(this.promise.tier)}</h1></header>
          <div class="destiny-count"><small>${owned?owned.level+' 级':'1 级'} · 单卡战力</small>
            <span>${fmt(oldPower)}</span><i>➜</i><strong>${fmt(newPower)}</strong>
            <em>+${fmt(newPower-oldPower)}</em></div>
          <div class="destiny-stats">${stats}</div>
          <article><h2>${icon('spark')}${this.gift.name}<small>${done?'已掌握':'证道神通'}</small></h2>
            <p>${this.gift.desc}</p></article>
          ${done?`<p class="achieved">${seal('成')}已破「${this.path.ordeal}」 · 神通已生效</p>`:`
          <section class="trial-plan">
            <h2>${icon('campaign')}${this.path.ordeal}<small>${SECRET_SCROLLS[this.stage.enemyArrayId!].name}</small></h2>
            <ul>${objective(!!owned&&owned.level>=level,level+' 级')}${objective(cleared,'通关'+gateLabel)}${objective(deployed,champion+'上阵')}</ul>
            <div class="trial-foes">${opponents.map(e=>`<i class="${e.isBoss?'lord':''}" title="${DEITIES[e.deityId].name}" aria-label="${DEITIES[e.deityId].name}">${portrait(gl,'deity',e.deityId)}</i>`).join('')}</div>
            <p>${this.stage.tacticalTip}</p>
            ${state==='missing'?`<p class="obtain">${campaignId?'首通 '+campaignId+' 后，'+champion+' 将加入神将册。':'寻仙开启神将卷，可得'+champion+'。'}</p>`:''}
          </section>`}
        </div>
        <footer>${this.mode==='defeat'?
          '<button class="plain" data-rite-act="arrange">应劫未成 · 调整阵容</button>':`<span>${ready?'沿用当前阵容 · 胜后证道':done?'神通常驻 · 随时重温':'应劫无需消耗修为'}</span>`}
          <button data-rite-act="next" class="imperial">${button} ${icon(ready?'campaign':'star')}</button></footer>
      </aside>`;
  }

  private ceremony(){
    const [left,right]=verse[this.id],{oldPower,newPower,oldTeam,newTeam}=this.gain;
    const stamp=this.mode==='replay'?'重温':'证道';
    const team=newTeam!==oldTeam;
    return `<div class="zenith-words"><span>${left}</span><span>${right}</span></div>
      <div class="awakening-seal"><b>${this.hero.name}</b><span>${stamp}</span></div>
      <footer class="ascension-plate">
        <div class="glory-title"><small>${this.promise.tier} <i></i> ${this.hero.name}</small><h1><span>${this.promise.title}</span>${seal(stamp)}</h1></div>
        <div class="heaven-power"><div><small>单卡战力</small><strong data-drums>${fmt(oldPower)}</strong><em>+${fmt(newPower-oldPower)}</em></div>
          <div><b>${this.gift.name}</b>${team?`<span>全阵 ${fmt(newTeam)} <b>+${fmt(newTeam-oldTeam)}</b></span>`:''}</div></div>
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
    const total=page.querySelector<HTMLElement>('[data-drums]');
    if(total) {
      this.count=new PowerDigits(total,this.gain.oldPower,this.gain.newPower);
      this.count.at(this.jump?1:0);
    }
    page.onclick=e=>{
      const b=(e.target as Element).closest('button')?.dataset;
      if(!b)return;
      if(b.form) {
        const next=b.form==='new';
        if(next===this.evolved)return;
        this.evolved=next;
        this.lastSwap=this.clock;
        for(const el of page.querySelectorAll<HTMLElement>('[data-form]')) el.setAttribute('aria-pressed',String(el.dataset.form===b.form));
        host.sound.playCardLift();
        return;
      }
      if(b.riteAct==='skip')return this.skip();
      if(b.riteAct==='back'||b.riteAct==='accept')return this.back(host);
      if(b.riteAct==='arrange')return host.navigate('campaign');
      if(b.riteAct!=='next')return;
      const {state,gate}=trialStatus(host.save,this.id);
      const campaignId=companionStage(this.id);
      if(state==='missing') return campaignId?host.seekStage(campaignId):host.seek('deity');
      if(state==='complete')return host.showDestiny(this.id,'replay');
      if(state==='train')return host.navigate('roster',{focus:this.id,grow:true});
      if(state==='deploy')return host.navigate('roster',{focus:this.id,equip:true});
      if(state==='gate') {
        const route=gate==='endless-3'?
          (host.save.clearedStages.includes('5-3')?'endless-'+host.save.endlessFloor:'5-3'):gate;
        return host.seekStage(route);
      }
      host.startBattle(this.stage);
    };
    if(this.unveiling && this.jump) host.sound.playGrowth(true);
    if(!this.unveiling)host.sound.playCardLift();
  }

  private skip(){
    this.jump=true;
    this.sceneRoot?.classList.add('settled');
    this.count?.at(1);
  }

  back(host:MythborneApp){
    if(this.unveiling&&!this.jump&&this.age<2.76) return this.skip();
    if(this.mode==='replay')return host.showDestiny(this.id);
    if(this.unveiling||this.mode==='defeat')return host.navigate('roster',{focus:this.id});
    host.closeDestiny();
  }

  tick(dt:number,host:MythborneApp) {
    this.clock+=dt;
    if(!this.unveiling||this.jump||this.age>3.4)return;
    this.age+=dt;
    const cues=[0,.45,.92,1.19,1.88];
    while(this.nextTone<cues.length && this.age>=cues[this.nextTone]){
      const i=this.nextTone++;
      if(i===0) {host.sound.duckBgm(2.85,.36);host.sound.playWarDrum(.45);}
      if(i===1) host.sound.playRevealChargeStep(2,4);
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
    const y=h*eyeY+(Math.sin(turn*1.55)*.008+py*.008*drift+.115*(1-fade(t,1.03,1.93))*Number(fresh))*size;
    const ringY=y-height*.15, radius=height*(fresh?1.13:1.01);
    const seal=this.id==='sun_wukong'||this.id==='nezha'||['guanyin','tang_sanzang','nuwa','hong_haier'].includes(this.id)?'lotus':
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
