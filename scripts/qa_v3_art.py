"""Exercise the actual WebGL2 renderer in a running development or preview build."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent / "output" / "v3" / "art"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")


# Check both the actual GPU uniforms and pixels in the framebuffer. A sprite
# and a particle aimed at the same target must land there, even under shake.
PROJECT = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const [x, y, zoom, shakeX, shakeY, offsetX, offsetY] = [300, 265, 1.2, -4, 7, 88, -52];
  const target = [(x-e.width/2)*zoom + e.width/2 + offsetX + shakeX,
                  (y-e.height/2)*zoom + e.height/2 + offsetY + shakeY];
  const read = ([sx, sy]) => {
    const data = new Uint8Array(4);
    gl.readPixels(Math.floor(sx*e.dpr), e.canvas.height-1-Math.floor(sy*e.dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return Array.from(data);
  };
  const uniform = (name) => {
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    return Array.from(gl.getUniform(program, gl.getUniformLocation(program, name)));
  };
  e.beginScenePass();
  e.drawParallaxBattlefield('east_sea', 2.1, shakeX, shakeY, 0, 0, zoom, offsetX, offsetY);
  const natural = read(target);
  e.drawProps([{propId:'prop_jingu_bang',x,y,w:96,h:32,rot:0,tint:[1,1,1,1]}]);
  // The ceremonial shaft has asymmetric margins. Reconstruct the physical
  // handle and tip from the actual GPU quad, independently of weaponMount.
  const prop = read(target), center = uniform('u_pos'), extent = uniform('u_size');
  const [u,v,r,b] = uniform('u_uvRect');
  const point = (sx,sy) => [center[0] + ((sx / 2098-u)/(r-u)-.5)*extent[0],
                           center[1] + ((sy / 749-v)/(b-v)-.5)*extent[1]];
  const grip = point(274,221), tip = point(2081,221);
  // Also test the unmounted pixel atlas, which always uses its native pivot.
  const spear = {propId:'prop_godslayer',x,y,w:96,h:32,rot:0,tint:[1,1,1,1]};
  e.drawProps([spear]);
  const pos = uniform('u_pos'), size = uniform('u_size');
  e.beginFxBatch();
  e.pushFxQuad(x,y,6,6,[0,1,0,1],0,0,0,0,false);
  e.flushFxBatch(0,false);
  const spark = read(target);
  e.drawPostProcess([{x,y,t:0.25,strength:1}],[x,y],0.45,0,[1,1,1]);
  const radial = uniform('u_radialOrigin'), shock = uniform('u_waves[0]');
  const metric = (p) => [p[0]*e.width,(1-p[1])*e.height];
  e.beginScenePass();
  e.drawProps([spear]);
  return {target,natural,pos,size,prop,grip,tip,spark,radial:metric(radial),shock:metric(shock),
          nextFrame:uniform('u_pos'),error:gl.getError()};
}"""

# Compare the stage and collection on the same grey ground. The near foot is
# darker than the far shadow. Projection runs outward from a central source.
CARDS = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const bg=gl.getParameter(gl.COLOR_CLEAR_VALUE), y=325, foot=y+68;
  const read = (x,y) => {
    const data = new Uint8Array(4);
    gl.readPixels(Math.floor(x*e.dpr),e.canvas.height-1-Math.floor(y*e.dpr),1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return Array.from(data.slice(0,3));
  };
  const paint = (scene, right=false, disableLighting=false) => {
    e.beginScenePass();
    gl.clearColor(.62,.62,.62,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const x=right?e.width-340:340, side=right?1:-1;
    e.drawCards([{id:'gpu',artId:'sun_wukong',x,y,w:108,h:136,rarity:4,
      tiltX:0,tiltY:0,flip:0,roll:0,lift:0,hover:0,seed:1,hitFlash:0,activeGlow:0,
      telegraph:0,dim:0,dissolve:0,frameColor:[1,.8,.2],elemColor:[1,.2,.1],disableLighting,
    }],1.7,scene);
    return {rim:read(x+55*side,y),contact:read(x,foot+5)[0],outer:read(x+54*side,foot+20)[0],
            inner:read(x-54*side,foot+20)[0],hue:read(x,foot+6),portrait:read(x-12,y-11)};
  };
  const before=paint(), left=paint('east_sea'), right=paint('east_sea',true), fire=paint('flame_mountain');
  const plain=paint('east_sea',false,true), plainFire=paint('flame_mountain',false,true), after=paint();
  e.beginScenePass();
  gl.clearColor(1,1,1,1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const slots=Array.from({length:6},(_,i)=>({x:540+(i%3)*100,y:86+Math.floor(i/3)*120,
    w:80,h:100,dissolve:0,lift:0}));
  e.shadeBattlefield([...slots,{...slots[1],x:120,alpha:.4}],'heaven_gate',0);
  const shade={ghost:read(120,86)[0],centre:read(640,86)[0],overlap:read(590,146)[0],edge:read(590,420)[0]};
  gl.clearColor(...bg);
  return {before,left,right,fire,plain,plainFire,after,shade,error:gl.getError()};
}"""

# Keep the camera fixed to isolate animated regions and the reflected card.
TIDE = """() => {
  const e=window.__MYTHBORNE__.gl, gl=e.gl, settings=e.settings;
  const read=(x,y,w,h)=>{
    const data=new Uint8Array(w*h*4);
    gl.readPixels(x,e.canvas.height-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
  };
  const count=(a,b)=>a.reduce((n,v,i)=>n+(i%4!==3&&v!==b[i]),0);
  const redBlue=(a,b)=>a.reduce((n,v,i)=>n+((i%4===0?1:i%4===2?-1:0)*(v-b[i])),0);
  const regions={dragon:[716,23,116,56],clouds:[515,107,200,36],
                 surf:[535,166,172,37],cascade:[1,325,52,56],lamp:[149,211,19,17]};
  const paint=(t)=>{
    e.beginScenePass();
    e.drawParallaxBattlefield("east_sea",0,0,0,0,0);
    gl.useProgram(e.progBackdrop);
    gl.uniform1f(e.uBackdrop.u_time,t);
    gl.uniform4f(e.uBackdrop.u_midRect,0,0,1,1);
    gl.uniform4f(e.uBackdrop.u_farRect,0,0,1,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return Object.fromEntries(Object.entries(regions).map(([k,v])=>[k,read(...v)]));
  };
  const mirror=(t,battleTeam,artId='sun_wukong',disableLighting=false)=>{
    e.beginScenePass();
    e.drawParallaxBattlefield("east_sea",0,0,0,0,0);
    e.drawCards([{id:'still',battleTeam,artId,x:452,y:340,w:108,h:136,rarity:4,
      tiltX:0,tiltY:0,flip:0,roll:0,lift:0,hover:0,seed:1,hitFlash:0,
      activeGlow:0,telegraph:0,dim:0,dissolve:0,frameColor:[1,.8,.2],
      elemColor:[1,.2,.1],disableLighting}],t,'east_sea');
    return read(418,424,68,38);
  };
  e.applySettings({...settings,quality:'high',reducedMotion:false});
  const a=paint(.1), b=paint(2.34);
  const changed=Object.fromEntries(Object.keys(regions).map(k=>[k,count(a[k],b[k])]));
  const ally=mirror(.4,'player'), foe=mirror(.4,'enemy');
  const hue=redBlue(foe,ally);
  const identity=count(ally,mirror(.4,'player','yang_jian'));
  const current=count(ally,mirror(2.3,'player'));
  const plain=count(mirror(.4,'player','yang_jian',true),mirror(.4,'enemy','yang_jian',true));
  e.applySettings({...settings,quality:'high',reducedMotion:true});
  const still=count(mirror(.4,'player'),mirror(2.3,'player'));
  e.applySettings(settings);
  return {changed,hue,identity,current,plain,still,error:gl.getError()};
}"""

# Rerender the opaque scenery with its camera frozen. The normal public path
# also pans and draws sprites, so frame differences alone cannot prove the
# mural's material animation works.
COURTS = """() => {
  const e=window.__MYTHBORNE__.gl, gl=e.gl, settings=e.settings;
  const regions={
    flame_mountain:{eyes:[595,110,44,19],volcano:[894,52,70,38],
      ash:[252,142,181,36],lake:[52,242,56,38],seams:[566,232,144,63]},
    heaven_gate:{portal:[598,109,87,45],cloud:[337,140,73,31],
      silk:[272,118,32,60],gilt:[591,364,88,48],jade:[691,409,120,63]},
    sword_array:{moon:[563,47,133,109],storm:[356,47,94,83],
      sword:[474,134,69,66],pool:[531,244,237,52],veil:[328,117,174,42]},
    primordial_chaos:{hart:[266,107,69,34],sphere:[963,77,45,65],
      orbit:[501,73,258,109],wheel:[493,348,239,95],stars:[72,44,174,65]},
  };
  const render=(id,t)=>{
    e.beginScenePass();
    e.drawParallaxBattlefield(id,0,0,0,0,0);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,e.textures.get('scene_'+id+'_far'));
    gl.useProgram(e.progBackdrop);
    gl.uniform1f(e.uBackdrop.u_time,t);
    gl.uniform4f(e.uBackdrop.u_midRect,0,0,1,1);
    gl.uniform4f(e.uBackdrop.u_farRect,0,0,1,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return Object.fromEntries(Object.entries(regions[id]).map(([key,[x,y,w,h]])=>{
      const data=new Uint8Array(w*h*4);
      gl.readPixels(x,e.canvas.height-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return [key,data];
    }));
  };
  e.applySettings({...settings,quality:'high',reducedMotion:false});
  const results={};
  for (const id of Object.keys(regions)) {
    const a=render(id,.13), b=render(id,1.78);
    results[id]=Object.fromEntries(Object.keys(a).map(key=>[key,
      b[key].reduce((n,v,i)=>n+(i%4!==3 && v!==a[key][i]),0)]));
  }
  e.applySettings(settings);
  return {changed:results,error:gl.getError()};
}"""

PACKS = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl, settings=e.settings;
  const bg=gl.getParameter(gl.COLOR_CLEAR_VALUE);
  const keys=['pack','vault'].flatMap(prefix=>['bronze','epic','primordial'].map(t=>prefix+'_'+t));
  const draw = (t,rip,dissolve,reducedMotion=false) => {
    e.applySettings({...settings,reducedMotion});
    e.beginScenePass();
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    e.drawPacks(keys.map((tierKey,i)=>({tierKey,tierNum:i%3,x:92+i*190,y:332,w:128,h:184,
      tiltX:0,tiltY:0,lift:0,roll:0,rip,dissolve,glowCol:[1,.8,.6]})),t);
    return keys.map((_,i)=>{
      const w=128*e.dpr, h=200*e.dpr, data=new Uint8Array(w*h*4);
      gl.readPixels((28+i*190)*e.dpr,e.canvas.height-424*e.dpr,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return data;
    });
  };
  const initial=draw(.9,0,0), after=draw(2.1,0,0), open=draw(2.1,1,0), gone=draw(2.1,1,1);
  const still=draw(.9,0,0,true), still2=draw(2.1,0,0,true);
  const diff=(a,b)=>a.reduce((count,v,i)=>count+(v!==b[i]),0);
  const light=(a,y1,y2)=>a.slice(128*4*y1*e.dpr**2,128*4*y2*e.dpr**2).some((c,i)=>i%4!==3&&c>0);
  const wrappers=keys.map((key,i)=>({key,animated:diff(initial[i],after[i]),still:diff(still[i],still2[i]),
    previous:diff(initial[i],initial[(i+5)%6]),twin:diff(initial[i],initial[(i+3)%6]),
    lifted:light(open[i],184,200),foil:light(open[i],166,184),gone:!light(gone[i],0,200)}));
  gl.clearColor(...bg);
  e.applySettings(settings);
  return {wrappers,error:gl.getError()};
}"""

# A 3-pixel foreground rod must remain one silhouette as it crosses both body and sky.
RELIEF = """() => {
    const app=window.__MYTHBORNE__, e=app.gl, gl=e.gl;

    const saved=e.textures.get('cards_atlas'),mask=e.textures.get('cards_mask_atlas');
    const data = new Uint8Array(96*112*4), material=new Uint8Array(96*112*4);
    for(let y=0;y<112;y++)for(let x=0;x<96;x++){
      const k=4*(96*y+x);
      const rod=x>=22&&x<=24&&y>=7&&y<104;
      const body=x>=16&&x<=78&&y>=32&&y<82;
      data.set(rod?[20,239,63,255]:body?[214,43,40,255]:[31,42,166,255],k);
      material[k+3]=rod?244:body?154:28;
    }
    const add=(name,pixels)=>{
      const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,96,112,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      e.textures.set(name,tex); return tex;
    };
    const a=add('cards_atlas',data), m=add('cards_mask_atlas',material);
    const frame={x:0,y:0,w:96,h:112,u0:0,v0:0,u1:1,v1:1};
    e.cardFrames.__test=frame;
    let rows=[];
    for(const angle of [0,0.015,-0.015,.08,-.08,.16,-.16,.27,-.27,.36,-.36]){
      e.beginScenePass();
      const card=app.makeShowcaseCardItem('deity','fuxi',300,300,432,544,angle,0,0,false);
      card.lift=0; card.rarity=0;card.artId='__test';
      e.drawCards([card],.9);
      const points=[];
      for(const sy of [192,300,420]){
        const d=new Uint8Array(512*4);
        gl.readPixels(0,e.canvas.height-sy,512,1,gl.RGBA,gl.UNSIGNED_BYTE,d);
        const bands=[];
        let on=false;
        for(let i=125;i<340;i++){
          if(d[i*4+1]>180&&d[i*4]<100){
            if(!on){bands.push([i,i]);on=true}else bands.at(-1)[1]=i;
          }else on=false;
        }
        points.push(bands);
      }
      rows.push({angle,points});
    }
    e.textures.set('cards_atlas',saved);e.textures.set('cards_mask_atlas',mask);
    delete e.cardFrames.__test; gl.deleteTexture(a);gl.deleteTexture(m);
    return {rows,error:gl.getError()};
}"""


# Compare the actual GPU portrait against its colour atlas in native, unlit mode.
PIXELS = """() => {
    const app=window.__MYTHBORNE__, e=app.gl, gl=e.gl;
    const sample=(type,frames,w,h)=>{
      const fbo=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,e.textures.get(type),0);
      const atlas=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.deleteFramebuffer(fbo);
      const isGod=type==='cards_atlas';
      const ids=Object.keys(frames).filter(k=>isGod || frames[k].w===96);
      const scale=isGod ? frames[ids[0]].w/96 : 1;
      const cw=(isGod?108:96)*scale,ch=(isGod?136:112)*scale;
      const cols=Math.floor(e.canvas.width/(cw+8)), rows=Math.floor(e.canvas.height/(ch+8));
      if (cols*rows===0)throw new Error('Insufficient FBO size');
      const pix=new Uint8Array(e.canvas.width*e.canvas.height*4);
      const examples=[];
      let total=0,bad=0;
      for(let start=0;start<ids.length;start+=cols*rows){
        const cards=ids.slice(start,start+cols*rows).map((id,i)=>({
          ...app.makeShowcaseCardItem(isGod?'deity':'treasure',id.replace(/_awakened$/,''),
              (i%cols+.5)*(cw+8),(Math.floor(i/cols)+.5)*(ch+8),cw,ch,0,0,0,true),
          artId:id,
        }));
        e.beginScenePass(); e.drawCards(cards,3.54);
        gl.readPixels(0,0,e.canvas.width,e.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);
        for(const card of cards){
          const fr=frames[card.artId];
          for(let j=0;j<fr.h;j++)for(let i=0;i<fr.w;i++){
            const source=((fr.y+j)*w+fr.x+i)*4;
            const dest=((e.canvas.height-1-(card.y-(isGod?62:56)*scale+j))*e.canvas.width+card.x-fr.w/2+i)*4;
            // The lip occupies one logical 96x112 grid cell on each edge.
            if(atlas[source+3]!==255 || (isGod && (i<scale||i>=fr.w-scale||j<scale||j>=fr.h-scale)))continue;
            // Exclude the footprints of the corner plates only. These
            // overlap the painted panel by 13px above and 1px below.
            if(isGod && (i<14*scale||i>=fr.w-14*scale) && (j<14*scale||j>=fr.h-2*scale))continue;
            total++;
            if(pix[dest]!==atlas[source]||pix[dest+1]!==atlas[source+1]||pix[dest+2]!==atlas[source+2]){
              bad++;
              if(examples.length<3)examples.push([card.artId,i,j,Array.from(atlas.slice(source,source+4)),Array.from(pix.slice(dest,dest+4))]);
            }
          }
        }
      }
      return {count:ids.length,total,bad,examples,error:gl.getError()};
    };
    return {gods:sample('cards_atlas',e.cardFrames,e.cardAtlasW,e.cardAtlasH),treasures:sample('treasures_atlas',e.treasureFrames,e.treasureAtlasW,e.treasureAtlasH)};
}"""


# Compare shapes rather than palettes. Every seal uses the same neutral
# pigment in this fixture, so six recolours of one glyph would fail.
MOUNTS = """() => {
  const a=window.__MYTHBORNE__,e=a.gl,gl=e.gl;
  const types=['metal','wood','water','fire','earth','thunder'];
  const cards=types.map((element,i)=>({
    ...a.makeShowcaseCardItem('deity','nezha',100+166*i,200,108,136,0,0,0,true),
    element, elemColor:[1,1,1]
  }));
  e.beginScenePass();
  e.drawCards(cards,1);
  const shapes=[], counts=[];
  for(const c of cards) {
    const d=new Uint8Array(7*7*4);
    gl.readPixels(c.x-34,e.canvas.height-c.y-60,7,7,gl.RGBA,gl.UNSIGNED_BYTE,d);
    let s='';
    for(let j=0;j<49;j++)s+=d[j*4]>137&&d[j*4+1]>137?'1':'0';
    shapes.push(s);counts.push(s.split('1').length-1);
  }
  return {distinct:new Set(shapes).size,counts,error:gl.getError()};
}"""

# Hold the art and underlying rarity constant. Test just the two etched
# coatings, with an independent sample on Wukong's matte face.
FIGURES = """() => {
    const app=window.__MYTHBORNE__,e=app.gl,gl=e.gl,fw=e.canvas.width,fh=e.canvas.height;
    const read=(w,h)=>{
      const bytes=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      return bytes;
    };
    const atlas=key=>{
      const fbo=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,e.textures.get(key),0);
      const bytes=read(e.cardAtlasW,e.cardAtlasH);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.deleteFramebuffer(fbo);
      return bytes;
    };
    const ink=atlas('cards_atlas'),mask=atlas('cards_mask_atlas');
    const ids=Object.keys(e.cardFrames),cw=200,ch=232;
    const cols=Math.floor(fw/cw),rows=Math.floor(fh/ch);
    if(!cols||!rows)throw new Error('Insufficient FBO size');
    e.beginScenePass();
    const blank=read(fw,fh);
    const panel=()=>{e.beginScenePass();e.drawPanel('ascension',fw/2,fh/2,fw,fh,1)};
    panel();
    const scenic=read(fw,fh);
    const diff=(a,b,i)=>a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2];
    let panelInk=0,kept=0,clear=0,bad=0;
    for(let i=0;i<scenic.length;i+=4)if(diff(scenic,blank,i))panelInk++;
    for(let start=0;start<ids.length;start+=cols*rows){
      const cards=ids.slice(start,start+cols*rows).map((id,i)=>({
        ...app.makeShowcaseCardItem('deity',id.replace(/_awakened$/,''),(i%cols+.5)*cw,
            (Math.floor(i/cols)+.5)*ch,192,224,0,0,0,true),
        artId:id,figureOnly:true,lift:0,hover:0,finish:'iridescent',
      }));
      panel();
      e.drawCards(cards,1.73);
      const pix=read(fw,fh);
      for(const c of cards){
        const fr=e.cardFrames[c.artId];
        for(let y=0;y<fr.h;y++)for(let x=0;x<fr.w;x++){
          const a=((fr.y+y)*e.cardAtlasW+fr.x+x)*4;
          const b=((fh-1-(c.y-112+y))*fw+c.x-96+x)*4;
          if(mask[a+3]<90){
            clear++;
            if(diff(pix,scenic,b))bad++;
          }else if(x>=10&&x<182&&y<192){
            kept++;
            if(pix[b]!==ink[a]||pix[b+1]!==ink[a+1]||pix[b+2]!==ink[a+2])bad++;
          }
        }
      }
    }
    return {panelInk,kept,clear,bad,count:ids.length,error:gl.getError()};
}"""

REVEAL = """() => {
  const app=window.__MYTHBORNE__,e=app.gl,gl=e.gl,settings=e.settings;
  const draw=(hitFlash,still=false,plain=false)=>{
    e.applySettings({...settings,reducedMotion:still});
    const c=app.makeShowcaseCardItem('deity','pangu',196,224,192,224,0,0,0,plain);
    Object.assign(c,{artId:'pangu_awakened',figureOnly:true,lift:0,hover:0,finish:'primordial',hitFlash});
    e.beginScenePass();e.drawCards([c],2.4);
    const buf=new Uint8Array(192*224*4);
    gl.readPixels(100,e.canvas.height-336,192,224,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    return buf;
  };
  const diff=(a,b)=>a.reduce((n,v,i)=>n+Number(v!==b[i]),0);
  const result={
    reveal:diff(draw(0),draw(1)),plain:diff(draw(0,false,true),draw(1,false,true)),
    reduced:diff(draw(0,true),draw(1,true)),error:gl.getError()
  };
  e.applySettings(settings);
  return result;
}"""

FINISH = """() => {
  const a=window.__MYTHBORNE__,e=a.gl,gl=e.gl, settings=e.settings;
  const capture=(finish,t,plain=false,still=false)=>{
    e.applySettings({...settings,reducedMotion:still});
    const c=a.makeShowcaseCardItem('deity','sun_wukong',300,280,216,272,0,0,0,plain);
    Object.assign(c,{artId:'sun_wukong_awakened',lift:0,hover:0,rarity:4,finish});
    e.beginScenePass();e.drawCards([c],t);
    const sample=(x,y,w,h)=>{
      const d=new Uint8Array(w*h*4);
      gl.readPixels(204+x,e.canvas.height-(156+y+h),w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);
      return d;
    };
    return {ink:sample(32,30,128,180),skin:sample(87,76,18,21),inlay:sample(45,-12,99,10)};
  };
  const diff=(a,b)=>a.reduce((n,v,i)=>n+Number(Math.abs(v-b[i])>1),0);
  const base=capture('standard',2.4), film=capture('iridescent',2.4),
    red=capture('primordial',2.4), asleep=capture('standard',2.4,true),
    etched=capture('iridescent',2.4,true), ruby=capture('primordial',2.4,true);
  const result={
    ink:diff(film.ink,red.ink),inlay:diff(etched.inlay,ruby.inlay),
    skin:diff(base.skin,film.skin),pure:diff(asleep.ink,etched.ink)+diff(asleep.ink,ruby.ink),
    advance:diff(film.ink,capture('iridescent',4.6).ink),
    repeat:diff(film.ink,capture('iridescent',2.4).ink),error:gl.getError()
  };
  e.applySettings(settings);
  return result;
}"""

ENGRAVING = """() => {
  const app=window.__MYTHBORNE__,e=app.gl,gl=e.gl,settings=e.settings;
  const read=(engraving,reduced=false,plain=false)=>{
    e.applySettings({...settings,reducedMotion:reduced});
    e.beginScenePass();
    const cards=['fuxi','fantian_yin','dinghai_pearls','merit_golden_lotus','chaos_bell'].map((id,i)=>{
      const card=app.makeShowcaseCardItem(i===0?'deity':'treasure',id,120+i*224,300,192,224,0,0,0,plain);
      card.engraving=engraving;
      return card;
    });
    e.drawCards(cards,2.1);
    const data=new Uint8Array(1120*256*4);
    gl.readPixels(0,e.canvas.height-428,1120,256,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
  };
  const equal=(a,b)=>a.every((v,i)=>b[i]===v);
  const base=read(), first=read(.3), second=read(.7);
  const centroid=(data,slot)=>{
    let n=0,sum=0;
    for(let y=0;y<256;y++)for(let x=0;x<224;x++){
      const i=(1120*y+slot*224+x)*4;
      if(data[i]!==base[i]||data[i+1]!==base[i+1]||data[i+2]!==base[i+2]){
        n++;sum+=y;
      }
    }
    return [n,Math.round(sum/Math.max(1,n))];
  };
  const result={startsClean:equal(base,read(0)),endsClean:equal(base,read(1)),
    reduced:equal(read(0,true),read(.5,true)),plain:equal(read(0,false,true),read(.5,false,true)),
    samples:Array.from({length:5},(_,i)=>[centroid(first,i),centroid(second,i)]),error:gl.getError()};
  e.applySettings(settings);
  return result;
}"""

RESTORE = """async () => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const ext = gl.getExtension('WEBGL_lose_context');
  if (!ext) throw Error('WEBGL_lose_context extension unavailable');
  const lost = new Promise(r => e.canvas.addEventListener('webglcontextlost', () => r(!e.isReady()), {once:true}));
  ext.loseContext();
  const suspended = await lost;
  await new Promise(r => setTimeout(r, 200));
  ext.restoreContext();
  return suspended;
}"""


# Synthetic foreground intervals verify counter semantics, not frame rate.
COUNTERS = """() => {
  const e = window.__MYTHBORNE__.gl, settings = e.settings;
  e.applySettings({...settings, quality:'low'});
  e.applySettings({...settings, quality:'auto'});
  const initial = e.qualityTier;
  for (let i=0;i<90;i++) e.recordFrameMs(40);
  e.applySettings({...settings, quality:'auto', muted: !settings.muted});
  const adaptive = e.qualityTier;
  e.applySettings({...settings, quality:'high'});
  e.resetPerfCounters();
  const read = () => {
    const {sampleCount,windowLimit,avgMs,p95Ms,p99Ms,longFrames33,longFrames50} = e.getPerfSnapshot();
    return [sampleCount,windowLimit,avgMs,p95Ms,p99Ms,longFrames33,longFrames50];
  };
  const empty = read();
  document.dispatchEvent(new Event('visibilitychange'));
  e.recordFrameMs(5000);
  for (const ms of [-5,0,NaN,Infinity,500,50,33.4,16.6]) e.recordFrameMs(ms);
  const visible = read();
  for(let i=0;i<599;i++) e.recordFrameMs(16.6);
  const rolling = read();
  e.applySettings(settings);
  e.resetPerfCounters();
  return {initial,adaptive,empty,visible,rolling};
}"""


LANDSCAPES = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl, settings = e.settings;
  const results = {};
  const read = (id,t,px) => {
    e.beginScenePass();
    if(id==='sanctum') e.drawSanctum(t,px,.33);
    else {
      e.drawParallaxBattlefield(id,t,0,0,px,.33);
      e.drawParallaxForeground(id,t,0,0,px,.33);
    }
    const data = new Uint8Array(e.canvas.width*e.canvas.height*4);
    gl.readPixels(0,0,e.canvas.width,e.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
  };
  for (const [mode,quality,reducedMotion] of [
    ['normal','high',false],['reduced','high',true],['low','low',false],
  ]) {
    e.applySettings({...settings,quality,reducedMotion});
    const scenes = results[mode] = {};
    for(const id of ['sanctum','east_sea','flame_mountain','heaven_gate','sword_array','primordial_chaos']) {
      const a = read(id,2.18,-.7), b = read(id,5.73,.7);
      let changed=0, sum=0, squares=0;
      for(let i=0; i<a.length;i+=4) {
        if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) changed++;
        const luma=(a[i]*.21 + a[i+1]*.72 + a[i+2]*.07);
        sum+=luma; squares+=luma*luma;
      }
      const total = a.length/4, mean = sum/total;
      scenes[id] = {pixels:total,changed,mean:Math.round(mean),
                    std:Math.round(Math.sqrt(squares/total-mean*mean)),error:gl.getError()};
    }
  }
  e.applySettings(settings);
  return results;
}"""


def verify_gpu(url: str, out: Path) -> dict:
    if not __debug__:
        raise SystemExit("Enable Python assertions to run this audit.")
    out.mkdir(parents=True, exist_ok=True)
    errors: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=str(CHROME) if CHROME.exists() else None,
            args=["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        # A dev-server editor save must not hot-reload between the before,
        # native-size and context-restored readbacks. The game is offline.
        page.route_web_socket("**/*", lambda route: None)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.goto(url, wait_until="networkidle")
        ready = "window.__MYTHBORNE__?.gl?.isReady()"
        page.wait_for_function(ready)
        results = {"browser": browser.version, "renderer": page.evaluate("window.__MYTHBORNE__.getPerfSnapshot().renderer")}
        results["initial"] = page.evaluate(PROJECT)
        results["counterFixture"] = page.evaluate(COUNTERS)
        results["landscapes"] = page.evaluate(LANDSCAPES)
        results["cards"] = page.evaluate(CARDS)
        results["tide"] = page.evaluate(TIDE)
        results["courts"] = page.evaluate(COURTS)
        results["packs"] = page.evaluate(PACKS)
        results["pixels"] = page.evaluate(PIXELS)
        results["figures"] = page.evaluate(FIGURES)
        results["reveal"] = page.evaluate(REVEAL)
        results["mounts"] = page.evaluate(MOUNTS)
        results["finish"] = page.evaluate(FINISH)
        results["relief"] = page.evaluate(RELIEF)
        results["engraving"] = page.evaluate(ENGRAVING)
        results["suspended"] = page.evaluate(RESTORE)
        page.wait_for_function(ready)
        results["restored"] = page.evaluate(PROJECT)
        results["errors"] = errors
        browser.close()

    report = json.dumps(results, indent=2, ensure_ascii=False)
    (out / "gpu-contracts.json").write_text(report, encoding="utf-8")
    assert results["suspended"] and not errors
    cards = results["cards"]
    assert cards["before"] == cards["after"] and cards["error"] == 0
    for side in ("left", "right"):
        lit = cards[side]
        assert lit["contact"] < lit["outer"] < lit["inner"], (side, lit)
        assert lit["rim"][0] < cards["before"]["rim"][0], (side, lit)
    assert cards["fire"]["hue"][0] > cards["left"]["hue"][0]
    assert cards["plain"]["portrait"] == cards["plainFire"]["portrait"]
    shade = cards["shade"]
    assert shade["ghost"] == shade["edge"] == 255
    assert all(60 < shade[key] < 190 for key in ("centre", "overlap")), shade
    tide = results["tide"]
    assert tide["error"] == tide["plain"] == tide["still"] == 0, tide
    assert tide["hue"] > 0 and tide["identity"] > 100 and tide["current"] > 100, tide
    assert all(n > 0 for n in tide["changed"].values()), tide
    assert results["courts"]["error"] == 0
    for name, counts in results["courts"]["changed"].items():
        assert all(n > 0 for n in counts.values()), (name, counts)
    assert results["packs"]["error"] == 0
    for seal in results["packs"]["wrappers"]:
        assert seal["previous"] and seal["twin"] and seal["animated"] and not seal["still"], seal
        vault = seal["key"].startswith("vault_")
        assert seal["gone"] and seal["foil"] == seal["lifted"] == vault, seal
    for name, frames, samples in (("gods", 63, 188*220-2*26*(26+2)), ("treasures", 24, 96*112)):
        data = results["pixels"][name]
        assert data["count"] == frames and data["total"] == frames*samples, data
        assert data["error"] == data["bad"] == 0, data
    assert results["relief"]["error"] == 0
    mounts = results["mounts"]
    assert mounts["error"] == 0 and mounts["distinct"] == 6 and min(mounts["counts"]) >= 10, mounts
    figures = results["figures"]
    assert figures["error"] == figures["bad"] == 0, figures
    assert min(figures["kept"],figures["clear"],figures["panelInk"]) > 100000, figures
    reveal = results["reveal"]
    assert reveal["error"] == reveal["plain"] == reveal["reduced"] == 0, reveal
    assert reveal["reveal"] > 10000, reveal
    finish = results["finish"]
    assert finish["error"] == finish["skin"] == finish["pure"] == finish["repeat"] == 0, finish
    assert finish["ink"] > 1000 and finish["inlay"] > 100 and finish["advance"] > 1000, finish
    etch = results["engraving"]
    assert etch["error"] == 0 and all(etch[k] for k in ("startsClean", "endsClean", "reduced", "plain"))
    for (low, y1), (high, y2) in etch["samples"]:
        assert 0 < low < 12000 and 0 < high < 12000 and y2 > y1 + 75
    for row in results["relief"]["rows"]:
        a, b, c = row["points"]
        assert a == b == c and len(a) == 1, row
        assert 9 <= a[0][1] - a[0][0] <= 13, row
    counters = results["counterFixture"]
    assert counters["adaptive"] == {"high":"medium", "medium":"low"}[counters["initial"]]
    assert counters["empty"] == [0, 600, 0, 0, 0, 0, 0]
    assert counters["visible"] == [4, 600, 150, 500, 500, 2, 1]
    assert counters["rolling"] == [600, 600, 16.6, 16.6, 16.6, 0, 0]
    for mode, scenes in results["landscapes"].items():
        for name, metrics in scenes.items():
            assert metrics["error"] == 0 and metrics["std"] > 15, (mode, name, metrics)
            if mode == "normal":
                assert metrics["changed"] > 0, (mode, name, metrics)
            else:
                assert metrics["changed"] == 0, (mode, name, metrics)
    for case in ("initial", "restored"):
        r = results[case]
        assert r["error"] == 0 and r["nextFrame"] == [300, 265]
        assert r["prop"] != r["natural"] and r["spark"] == [0, 255, 0, 255]
        assert all(abs(s - expected) < 0.01 for s, expected in zip(r["size"], (115.2, 38.4)))
        for point, shift in (("grip", -36), ("tip", 47)):
            assert abs(r[point][0] - r["target"][0] - 1.2 * shift) < .01, (point, r)
            assert abs(r[point][1] - r["target"][1]) < .01, (point, r)
        for point in ("pos", "radial", "shock"):
            assert all(abs(s - t) < 0.01 for s, t in zip(r[point], r["target"])), point
    return results


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4173/")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    print(json.dumps(verify_gpu(args.url, args.out), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
