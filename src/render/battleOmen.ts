import { add, bearing, Brush, extend, GEMS, GOLD, INK, IVORY, RED, span, TAU } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';

const JADE:RGB=[.25,.99,.79], BLUE:RGB=[.24,.66,1], PURPLE:RGB=[.74,.35,1];

/** Behind the cards, in the same world transform as their shadows. Keep the
 * large composition anchored across a volley, follow only the moving edge. */
export function paintOmen(gl:GlEngine,f:MotionFrame) {
  const {action:a,home,actor,sweepTarget:aim,hand,width,height,windup,recover}=f;
  if(f.reduced || windup<.015 || recover>=.99)return;
  const b=new Brush(gl,f);
  const {color}=a.technique;
  const id=a.cast.deityId, ex=a.cast.skillKind==='exclusive';
  const boss=id.startsWith('boss_');
  const unit=f.arena?.unitH??112*f.scale;
  const k=smooth(f.launch), open=a.index?1:k;
  const land=smooth((a.time-a.contactAt)/.27);
  const echo=a.phase==='approach'||!a.support&&!a.strikesUnit()?0:1-land;
  const pulse=windup*(1-recover);
  const foot=add(aim,0,unit*.39);
  const weight=a.strong?1:.47;
  // A grazing light travels under the card, flattening as the energy lands.
  const glow=lerpPoint(add(actor,0,unit*.41),foot,k);
  b.quad(glow,unit*(1.6+echo*1.9),unit*(.68+echo*.23),color,pulse*weight*(.46+echo*.38),0,1,5);
  if(!a.strong)return;

  const power=a.awakened||boss;
  const r=Math.min(width*.249,height*.257,unit*1.55)*(power?1:.83);
  const alpha=pulse*(power?.92:.71);
  const reach=a.cast.skillKind==='exclusive'?1.12:1;
  const time=a.time-a.windupAt;
  const field=lerpPoint(home,a.scenery(aim),.48);
  const center={x:Math.max(r,Math.min(width-r,field.x)),y:Math.max(r*.99,field.y-r*.47)};
  const sky=add(center,0,-r*.31*windup);
  const base=add(center,0,r*.76);
  const tint=ex?color:IVORY;
  const print=(mode:number,p:Point,w:number,h:number,angle:number,c:RGB,opacity=1,variant=0,phase=open)=>{
    if(opacity*alpha<.016)return;
    gl.pushFxQuad(p.x,p.y,w*r,h*r,[...c,alpha*opacity],angle,mode,phase,variant,false);
  };
  const moon=(p:Point,d:number,c:RGB,cut=0,phase=0)=>{
    const size=d*(.64+.36*windup)*reach;
    b.quad(p,r*size*1.39,r*size*1.39,c,alpha*.33,0,1,5);
    print(50,p,size,size,0,c,1,cut,phase);
  };
  const clouds=(p:Point,n:number,c:RGB)=>{
    for(let i=0;i<n;i++){
      const sign=i%2?1:-1;
      print(54,add(p,sign*r*(.45+open*.37+.14*i),r*(i*.213-.16)),1.41,.27,0,c,.91);
    }
  };
  const lotus=(p:Point,count:number,c:RGB,fan:number)=>{
    for(let i=count;i>=0;i--){
      const q=i/count, angle=q*fan*(.34+.66*open);
      const len=(1.46-.57*q)*(.61+.39*windup);
      for(const side of i?[-1,1]:[1]){
        const tilt=side*angle;
        print(51,extend(p,tilt-Math.PI/2,r*len*.58),.51,len,tilt,c,.93,side);
      }
    }
  };
  const wave=(p:Point,w:number,h:number,side:number,c=BLUE)=>{
    print(57,p,w,h,0,c,.88,side,time);
  };
  const ridge=(p:Point,n:number,c:RGB,fall=0)=>{
    for(let i=-n;i<=n;i++){
      const u=i/n, rise=smooth((windup+open*.63-Math.abs(u)*.56)*1.31);
      const h=(1.43-Math.abs(u)*.75+.13*Math.cos(i*9))*rise*(1-fall*.58);
      print(55,add(p,r*u,r*(.26-h/2)),.69,h,u*.21,c,.95,u);
    }
  };
  const sword=(p:Point,h:number,angle:number,c:RGB)=>{
    print(53,p,h*.183,h,angle,c);
  };
  const chain=(start:Point,end:Point,c:RGB)=>{
    const length=span(start,end);
    print(52,lerpPoint(start,end,.5),length/r,.146,bearing(start,end),c,1,Math.max(2,length/r*2.9),-.71*open);
  };
  const orbit=(p:Point,count:number,radius:number,d:number,c?:RGB)=>{
    for(let i=0;i<count;i++){
      const t=i*TAU/count+time*.78;
      const point=add(p,r*radius*Math.cos(t),r*radius*Math.sin(t)*.56);
      print(50,point,d,d,0,c??GEMS[i%5],1,0,0);
    }
  };
  switch(id){
    case 'hongjun': moon(center,1.72,JADE);orbit(center,8,1.22,.17,GOLD);break;
    case 'luohou': lotus(center,ex?3:6,PURPLE,1.19);break;
    case 'xifang': lotus(center,5,GOLD,.96);clouds(center,2,JADE);break;
    case 'donghuang': moon(sky,1.68,RED);clouds(base,2,GOLD);break;
    case 'yuhuang': clouds(center,4,JADE);break;
    case 'kunpeng': wave(center,2.26,.74,hand);break;
    case 'hou_yi': {
      const sun=add(sky,hand*r*.61,-r*.32);
      moon(sun,ex?1.82:1.42,GOLD,0,smooth((open-.79)*5));
      if(!ex)orbit(sun,8,1.06,.27,GOLD);
      clouds(sun,3,RED);
      const tail=add(sun,-hand*r*1.53,r*.52);
      const tip=lerpPoint(tail,add(sun,hand*r*1.22,-r*.41),open);
      b.beam(tail,tip,INK,alpha,10*f.scale,36,false);
      if(open>.06)sword(tip,.62,bearing(tail,tip)+Math.PI/2,INK);
      break;
    }
    case 'nezha':
      if(ex)moon(sky,1.27,RED,2);
      lotus(base,ex?5:3,RED,ex?1.63:1.22);
      if(power)lotus(add(base,0,r*.11),1,[1,.49,.1],1.53);
      break;
    case 'sun_wukong':
      moon(sky,1.52,GOLD,1,1-open);
      clouds(sky,4,RED);
      if(ex)for(const sign of [-1,1])b.arc(sky,r*(.85+.18*open),time*sign,sign*2.64,GOLD,alpha,5);
      else ridge(base,3,GOLD,open);
      break;
    case 'yang_jian':
      if(ex){
        moon(sky,1.38,BLUE,1,.83);
        ridge(base,3,BLUE);
      }else{
        // Heavenly eye peels open in two strokes.
        const d=r*(.05+.49*windup)*(1-.46*open);
        for(const s of [-1,1])b.ribbon(add(sky,-r,0),add(sky,0,s*d),add(sky,r,0),r*.11,IVORY,alpha);
        moon(sky,.71,BLUE,2);
        b.star(sky,r*.56,IVORY,alpha);
      }
      break;
    case 'pangu':
      moon(center,2,GOLD,0,open);
      for(const side of [-1,1])ridge(add(base,side*r*(.28+.74*open),0),2,side>0?GOLD:BLUE,open);
      break;
    case 'xingtian':
      ridge(base,4,RED,open);
      for(const s of [-1,1])chain(add(center,s*r*1.45,-r*.74),add(base,s*r*open*.7,-r*open),GOLD);
      break;
    case 'ao_bing':
      for(let i=0;i<3;i++)wave(add(center,(open-.5)*hand*r*(1-.4*i),i*.34*r),3-i*.18,ex?1.38:1.05,i%2?-1:1,i===1?JADE:BLUE);
      break;
    case 'niu_mowang':
      ridge(base,5,GOLD,open);
      for(const s of [-1,1])b.ribbon(base,add(center,s*r*.98,r*.32),add(sky,s*r*(1.24-open*.52),-.41*r),r*.32,GOLD,alpha);
      break;
    case 'zhu_bajie':
      wave(base,3,1.64,hand);
      for(let i=-4;i<=4;i++)sword(add(sky,i*r*.213,r*(open-.36+i*i*.016)),.87,Math.PI+i*.071,GOLD);
      break;
    case 'tongtian':
      moon(sky,1.29,PURPLE,2);
      for(let i=0;i<4;i++){
        const t=i*Math.PI/2+open*(ex?1.9:.72)+.52;
        sword(extend(sky,t,r*(1.19-.52*open)),1.49,t-Math.PI/2,i%2?IVORY:PURPLE);
      }
      break;
    case 'yuanshi':
      clouds(center,4,BLUE);
      for(let i=-1;i<=1;i++){
        const high=add(sky,i*r*.67,-r*.85);
        sword(add(high,0,r*(open+.15)),1.37,Math.PI,GOLD);
        if(open>.38)b.lightning(high,base,BLUE,alpha*.79,r*.26);
      }
      break;
    case 'wen_zhong':
      for(const s of [-1,1]){
        const root=add(sky,s*r*(1.17-open*.83),-r*.47);
        chain(root,base,GOLD);
        b.lightning(root,base,color,alpha,r*.33);
      }
      break;
    case 'hong_haier':
      moon(add(sky,0,-r*.31*open),1.38,RED);
      lotus(base,3,ex?GOLD:RED,1.14);
      wave(base,2.64,1,-hand,RED);
      break;
    case 'tieshan':
      for(let i=0;i<9;i++){
        const t=hand*((i-4)*.237*windup+open*.77);
        print(51,extend(base,t-Math.PI/2,r*.78),.49,1.69,t,i%2?JADE:color,1,hand);
      }
      break;
    case 'yunxiao':
      wave(add(sky,hand*r*(open-.5)*.55,r*.35),2.92,1.71,hand,BLUE);
      wave(add(sky,-hand*r*.14,r*.84),2.66,1.34,-hand,GOLD);
      break;
    case 'leizhenzi':
      for(const sign of [-1,1])for(let i=0;i<5;i++){
        const tilt=sign*(.59+i*.236+.34*open);
        print(51,extend(center,tilt-Math.PI/2,r*(.93-.087*i)),.32,1.91-i*.15,tilt,i%2?BLUE:IVORY,1,sign);
      }
      break;
    case 'shen_gongbao':
      moon(sky,1.52,RED,1,open);
      clouds(sky,2,PURPLE);
      chain(add(sky,-r*1.33,-r*.62),add(base,r*1.18,0),PURPLE);
      break;
    case 'nuwa':
      for(let i=4;i>=0;i--)b.arc(base,r*(1.25-i*.092),-.18,2.76*windup,GEMS[i],alpha*.83,.062);
      orbit(center,5,1.04-.63*open,.42);
      break;
    case 'laojun':
      print(56,center,2,2,-time*.58,GOLD);
      for(const s of [-1,1])moon(extend(center,time+s*Math.PI/2,r*.31),.74,s>0?JADE:GOLD,s>0?2:0);
      break;
    case 'fuxi':
      print(56,sky,1.92,1.92,open*.78,BLUE);
      for(let i=-2;i<=2;i++)b.ribbon(add(base,-r,i*r*.062),add(center,0,r*(.47+.15*Math.sin(i+time*12))),add(base,r,i*r*.062),r*.035,IVORY,alpha);
      break;
    case 'zhao_gongming':
      orbit(center,ex?12:7,1.27-.5*open,.35,GOLD);
      if(ex)chain(add(center,-r,.47*r),add(center,r,-.47*r),GOLD);
      else wave(base,2.67,1.36,hand,JADE);
      break;
    case 'guanyin':
      moon(sky,1.41,IVORY);
      lotus(base,4,JADE,1.52);
      break;
    case 'jiang_ziya':
      for(let i=-1;i<=1;i++){
        const peak=add(sky,r*.63*i,r*(Math.abs(i)*.27-.43));
        b.beam(peak,add(peak,0,r*1.56),GOLD,alpha,r*.045);
        for(let j=0;j<3;j++)b.ribbon(add(peak,0,j*r*.13),add(peak,r*.27,j*r*.13+r*.096*Math.sin(time*8+i)),add(peak,r*.69,j*r*.13),r*.2,j===1?GOLD:RED,alpha);
      }
      break;
    case 'tang_sanzang':
      for(let i=0;i<3;i++)print(56,center,1.22+i*.47,1.22+i*.47,(i%2?-1:1)*time*.59,GOLD,.79);
      if(!ex)lotus(base,2,GOLD,1.2);
      break;
    case 'sha_wujing':
      moon(sky,1.64,IVORY,1,.59);
      wave(base,2.84,1.37,hand,GOLD);
      break;
    case 'baize':
      ridge(base,3,JADE);
      for(let i=0;i<5;i++){
        const p=add(sky,(i-2)*r*.44,Math.cos(i*2)*r*.36);
        b.star(p,r*.26,tint,alpha);
        if(i)b.beam(add(sky,(i-3)*r*.44,Math.cos((i-1)*2)*r*.36),p,JADE,alpha*.74,r*.032);
      }
      break;
    case 'boss_luohou':
      moon(sky,2.04,PURPLE,1,windup);
      for(const s of [-1,1])chain(add(center,s*r*1.54,-r*1.32),add(base,-s*r*1.28,0),PURPLE);
      lotus(base,3,PURPLE,1.57);
      break;
    case 'boss_lijing':
      for(let i=0;i<5;i++){
        const y=base.y-r*i*(.35-.076*open);
        const p={x:base.x,y};
        print(58,p,1.84-i*.232,.73-.114*open,0,GOLD,.92);
      }
      break;
    case 'boss_wenzhong':
      moon(sky,1.93,PURPLE,2);
      for(const s of [-1,1])for(let i=0;i<2;i++)b.lightning(add(sky,s*r*(1.42-i*.71),-r*.76),add(base,-s*r*.5,0),i?PURPLE:IVORY,alpha,r*.46);
      break;
    case 'boss_niumowang':
      moon(sky,1.77,RED,2);
      ridge(base,5,RED);
      for(const s of [-1,1])b.ribbon(center,add(sky,s*r,.26*r),add(sky,s*r*1.34,-r*.86),r*.34,RED,alpha);
      break;
    case 'boss_aobing':
      moon(sky,1.42,JADE);
      for(const s of [-1,1])wave(add(center,s*r*(1.32-open),0),2.89,2.37,s,BLUE);
      break;
  }
}
