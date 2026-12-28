import { describe, expect, it } from 'vitest';
import atlas from '../../../public/assets/cards_atlas.json';
import prime from '../../../public/assets/cards_prime_atlas.json';
import { deityAspect } from '../../data/apotheosis';
import { portrait } from '../../ui/catalogue';
import type { GlEngine } from '../glEngine';
import { eyes, POSE_FLOATS, portraits, poseAt, stillPose } from '../portraitRig';

describe('portrait landmarks shared by cards and cameos', () => {
  it('uses one local frame for the live portrait and static seal, including both new forms',()=>{
    const gl = {cardFrames:{ ...atlas.frames, ...prime.frames }} as unknown as GlEngine;
    for(const id of ['hongjun','luohou','xifang','donghuang','yuhuang','kunpeng','guanyin']) for(const asc of [false,true]){
      const art=deityAspect(id,asc).artId;
      const f=gl.cardFrames[art];
      expect(f.sheet).toBe('cards_prime');
      expect([f.u0*prime.width,f.v0*prime.height,f.u1*prime.width,f.v1*prime.height].map(Math.round))
        .toEqual([f.x,f.y,f.x+f.w,f.y+f.h]);
      expect(f.x).toBeGreaterThan(0); // Sign carries the page in the reflection pass.
      expect(f.x+f.w).toBeLessThan(prime.width);
      expect(f.y+f.h).toBeLessThan(prime.height);
      const seal=portrait(gl,'deity',id,'card',asc);
      expect(seal).toContain('cards_prime_atlas.png');
      expect(seal).toContain('data-portrait="'+art+'"');
    }
    expect(portrait(gl,'deity','boss_luohou')).toContain('cards_atlas.png');
  });
  it('binds every painting with finite joints and nonzero weapon axes', () => {
    const frames = {...atlas.frames, ...prime.frames};
    expect(Object.keys(portraits).sort()).toEqual(Object.keys(frames).sort());
    for (const [key, frame] of Object.entries(frames)) {
      expect([frame.w, frame.h]).toEqual([192, 224]);
      const { head, plume, train, lamp, brace, cycle } = portraits[key];
      expect(Math.min(head[2], plume[2], plume[3], train[2], train[3], lamp[2], cycle), key).toBeGreaterThan(0);
      if (brace) expect(Math.hypot(brace[2]-brace[0], brace[3]-brace[1]), key).toBeGreaterThan(1);
      const pose = poseAt(new Float32Array(POSE_FLOATS).fill(NaN), key, 3, -.7, 1, .8, .2);
      expect(pose.every(Number.isFinite), key).toBe(true);
      expect(poseAt(new Float32Array(POSE_FLOATS), key, 4)[7], key).not.toBe(poseAt(pose,key,3)[7]);
    }
  });

  it('keeps lids on the face and leaves closed eyes or masks alone, even during a hit', () => {
    const pose = new Float32Array(POSE_FLOATS);
    for (const [id, [,left,right]] of Object.entries(eyes)) {
      const [x,y,r] = portraits[id].head;
      for (const eye of [left,right]) {
        if (!eye) continue;
        expect(eye[2], id).toBeGreaterThan(eye[0]);
        expect(Math.abs((eye[0]+eye[2])/2-x), id).toBeLessThan(r);
        expect(Math.max(Math.abs(eye[1]-y),Math.abs(eye[3]-y))+eye[4], id).toBeLessThan(29);
      }
      expect(poseAt(pose, id, 0, 0, 0, 0, 1)[3], id).toBeGreaterThan(.6);
    }
    for (const id of ['sha_wujing_awakened','sun_wukong_awakened','guanyin_awakened','xingtian']) {
      expect(poseAt(pose,id,0,0,0,0,1)[3], id).toBe(0);
      expect(pose[40]+pose[41]).toBe(0);
    }
  });

  it('clears light paths and blink masks when reusing a buffer across different editions', () => {
    const pose = new Float32Array(POSE_FLOATS);
    for (const id of ['hou_yi','enemy_fire_demon','enemy_chaos_fiend']) {
      expect(poseAt(pose,id,1)[42], id).toBeGreaterThan(1);
    }
    expect(poseAt(pose,'hou_yi_awakened',1)[42]).toBe(0);
    expect(poseAt(pose,'absent',1).every(v=>v===0)).toBe(true);
  });

  it('covers the painted pupils and the far corners without shaving the brow',()=>{
    // Native texel landmarks, including the edge of the luminous iris.
    for(const [id,side,x,y] of [
      ['enemy_sky_guard',1,76,72],['enemy_sky_guard',2,92,71],
      ['yunxiao',2,122,82],['yunxiao_awakened',2,123,79],
      ['tieshan',2,136,93.5],['ao_bing',2,151,90.5],['boss_aobing',1,40,98],
      ['niu_mowang',1,113,71],['leizhenzi',1,128,85.5],
    ] as const) {
      const [left,top,right,end,depth]=eyes[id][side]!;
      const f=(x-left)/(right-left);
      const dy=y-top-(end-top)*f;
      expect(f,id).toBeGreaterThan(.05);
      expect(f,id).toBeLessThan(.95);
      expect(dy,id).toBeGreaterThan(-.5);
      expect(dy,id).toBeLessThan(depth+.5);
    }
    for(const [id,y] of [['nezha',86],['hong_haier_awakened',70]] as const){
      const [,start,,end,depth]=eyes[id][1];
      expect((start+end)*.5-depth*.25-.78,id).toBeGreaterThan(y);
    }
  });

  it('keeps cheek material corrections independent of movement and the other editions',()=>{
    const neutral=stillPose('absent');
    expect(neutral.every(v=>v===0)).toBe(true);
    const animated=new Float32Array(POSE_FLOATS);
    for(const id of Object.keys(portraits)){
      const resting=stillPose(id);
      expect(resting,id).toBe(stillPose(id));
      expect(resting[2],id).toBe(0);
      poseAt(animated,id,2);
      if(id==='guanyin'||id==='kunpeng'){
        expect(resting[42],id).toBe(11);
        for(const i of [0,1,42])expect(resting[i],id).toBe(animated[i]);
      }else{
        expect(resting,id).toBe(neutral);
        expect(animated[42],id).not.toBe(11);
      }
    }
  });

  it('covers every playable edition and keeps the two sages on independent rhythms', () => {
    const closed = new Set(['fuxi','laojun','tang_sanzang','zhu_bajie_awakened',
      'sun_wukong_awakened','guanyin_awakened','sha_wujing_awakened']);
    const frames = Object.keys({...atlas.frames, ...prime.frames})
      .filter(key=>!key.startsWith('boss_')&&!key.startsWith('enemy_'));
    const pose=new Float32Array(POSE_FLOATS);
    for(const id of frames){
      const socket=id==='xingtian'||id==='xingtian_awakened';
      const pair=id==='xifang'||id==='xifang_awakened';
      let peak=0,open=0,separation=0;
      for(let tick=0;tick<14*7;tick++){
        poseAt(pose,id,tick/14);
        const closure=socket?pose[59]:pose[3];
        peak=Math.max(peak,closure);
        if(closure===0)open++;
        if(pair)separation=Math.max(separation,Math.abs(pose[59]-pose[5]));
      }
      if(closed.has(id))expect(peak,id).toBe(0);
      else expect(peak,id).toBeGreaterThan(.92);
      expect(open,id).toBeGreaterThan(70);
      if(pair)expect(separation,id).toBeGreaterThan(1);
      if(!pair&&!socket)expect([...pose.slice(56)],id).toEqual([0,0,0,0]);
    }
  });
});
